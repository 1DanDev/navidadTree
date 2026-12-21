-- TreePass: esquema inicial
create extension if not exists pgcrypto with schema extensions;

create table public.trees (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null check (char_length(name) between 1 and 40),
  config jsonb not null default '{}'::jsonb,
  tz text not null default 'America/Mexico_City',
  owner_secret_hash text not null,
  created_at timestamptz not null default now()
);

create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  sender_name text not null check (char_length(sender_name) between 1 and 30),
  visitor_id text not null check (char_length(visitor_id) between 8 and 64),
  kind text not null check (kind in ('message','photo','drawing','voice','preset')),
  text_content text check (char_length(text_content) <= 500),
  media_path text,
  wrap_color text not null default '#c0392b' check (wrap_color ~ '^#[0-9a-fA-F]{6}$'),
  created_at timestamptz not null default now()
);
create index gifts_tree_idx on public.gifts(tree_id);

create table public.settings (
  key text primary key,
  value jsonb not null
);
insert into public.settings values
  ('max_gifts_per_tree', '50'), ('max_gifts_per_visitor', '3'),
  ('media_cap_bytes', '943718400'); -- 900 MB

-- Nadie accede a las tablas directo: todo pasa por funciones.
alter table public.trees enable row level security;
alter table public.gifts enable row level security;
alter table public.settings enable row level security;

-- Bucket privado para fotos, dibujos y audios (máx. 500 KB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gifts', 'gifts', false, 512000,
  array['image/webp','image/jpeg','image/png','audio/webm','audio/ogg','audio/mp4','audio/mpeg']);

create or replace function public.tree_id_exists(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trees t where t.id::text = p)
$$;
grant execute on function public.tree_id_exists to anon, authenticated;

-- Los visitantes pueden subir (no leer, no reemplazar) dentro de la carpeta de un árbol existente.
create policy "subir regalos" on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'gifts'
  and public.tree_id_exists((storage.foldername(name))[1])
);

create or replace function public.setting_int(k text) returns bigint
language sql stable security definer set search_path = '' as $$
  select (value #>> '{}')::bigint from public.settings where key = k
$$;

create or replace function public.media_used_bytes() returns bigint
language sql stable security definer set search_path = '' as $$
  select coalesce(sum((metadata->>'size')::bigint), 0) from storage.objects where bucket_id = 'gifts'
$$;

-- Crear árbol: devuelve slug y la clave secreta del dueño (solo esta vez).
create or replace function public.create_tree(p_name text, p_config jsonb, p_tz text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_slug text; v_secret text; v_id uuid;
begin
  if pg_column_size(p_config) > 4000 then raise exception 'config demasiado grande'; end if;
  loop
    v_slug := lower(substr(translate(encode(extensions.gen_random_bytes(6), 'base64'), '+/=', 'xyz'), 1, 7));
    exit when not exists (select 1 from public.trees where slug = v_slug);
  end loop;
  v_secret := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.trees (slug, name, config, tz, owner_secret_hash)
  values (v_slug, trim(p_name), coalesce(p_config, '{}'::jsonb), coalesce(nullif(p_tz,''), 'America/Mexico_City'),
          encode(extensions.digest(v_secret, 'sha256'), 'hex'))
  returning id into v_id;
  return json_build_object('id', v_id, 'slug', v_slug, 'secret', v_secret);
end $$;

create or replace function public.is_owner(p_slug text, p_secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trees where slug = p_slug
    and owner_secret_hash = encode(extensions.digest(coalesce(p_secret,''), 'sha256'), 'hex'))
$$;

create or replace function public.update_tree(p_slug text, p_secret text, p_name text, p_config jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  if pg_column_size(p_config) > 4000 then raise exception 'config demasiado grande'; end if;
  update public.trees set name = trim(p_name), config = p_config where slug = p_slug;
end $$;

-- Vista pública: árbol + regalos envueltos (sin contenido).
create or replace function public.get_tree(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', t.id, 'slug', t.slug, 'name', t.name, 'config', t.config, 'tz', t.tz,
    'media_open', public.media_used_bytes() < public.setting_int('media_cap_bytes'),
    'gifts', coalesce((select json_agg(json_build_object('id', g.id, 'sender_name', g.sender_name,
        'kind', g.kind, 'wrap_color', g.wrap_color, 'created_at', g.created_at) order by g.created_at)
      from public.gifts g where g.tree_id = t.id), '[]'::json))
  from public.trees t where t.slug = p_slug
$$;

create or replace function public.add_gift(p_slug text, p_sender text, p_visitor text, p_kind text,
  p_text text, p_media_path text, p_wrap text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid; v_id uuid;
begin
  select id into v_tree from public.trees where slug = p_slug;
  if v_tree is null then raise exception 'árbol no encontrado'; end if;
  if (select count(*) from public.gifts where tree_id = v_tree) >= public.setting_int('max_gifts_per_tree') then
    raise exception 'Este árbol ya está lleno de regalos'; end if;
  if (select count(*) from public.gifts where tree_id = v_tree and visitor_id = p_visitor) >= public.setting_int('max_gifts_per_visitor') then
    raise exception 'Ya dejaste el máximo de regalos en este árbol'; end if;
  if p_kind in ('photo','drawing','voice') then
    if p_media_path is null or split_part(p_media_path, '/', 1) <> v_tree::text
       or not exists (select 1 from storage.objects where bucket_id = 'gifts' and name = p_media_path) then
      raise exception 'archivo no encontrado'; end if;
    if exists (select 1 from public.gifts where media_path = p_media_path) then raise exception 'archivo repetido'; end if;
  elsif p_kind in ('message','preset') then
    if coalesce(trim(p_text), '') = '' then raise exception 'mensaje vacío'; end if;
    p_media_path := null;
  else raise exception 'tipo inválido'; end if;
  insert into public.gifts (tree_id, sender_name, visitor_id, kind, text_content, media_path, wrap_color)
  values (v_tree, trim(p_sender), p_visitor, p_kind, nullif(trim(coalesce(p_text,'')), ''), p_media_path, coalesce(p_wrap, '#c0392b'))
  returning id into v_id;
  return v_id;
end $$;

-- Solo el dueño: contenido de los regalos (las URLs de archivos las firma la función owner-gifts).
create or replace function public.owner_gifts(p_slug text, p_secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  return coalesce((select json_agg(json_build_object('id', g.id, 'sender_name', g.sender_name, 'kind', g.kind,
      'text_content', g.text_content, 'media_path', g.media_path, 'wrap_color', g.wrap_color,
      'created_at', g.created_at) order by g.created_at)
    from public.gifts g join public.trees t on t.id = g.tree_id where t.slug = p_slug), '[]'::json);
end $$;

create or replace function public.delete_gift(p_slug text, p_secret text, p_gift uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare v_path text;
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  delete from public.gifts g using public.trees t
   where g.id = p_gift and g.tree_id = t.id and t.slug = p_slug returning g.media_path into v_path;
  return v_path;
end $$;

revoke all on function public.setting_int, public.media_used_bytes, public.is_owner from public, anon, authenticated;
grant execute on function public.create_tree, public.update_tree, public.get_tree, public.add_gift,
  public.owner_gifts, public.delete_gift to anon, authenticated;
