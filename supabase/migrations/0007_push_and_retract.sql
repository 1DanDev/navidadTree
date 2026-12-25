-- Avisos (web push) al dueño cuando le llega un regalo, y que quien dejó un regalo pueda verlo y borrarlo.
-- Las claves VAPID se guardan aparte en settings (vapid_public / vapid_private), no en el repo.

-- Suscripciones de notificaciones por árbol (una por navegador/celular del dueño).
create table if not exists public.push_subs (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 1000 and endpoint like 'https://%'),
  p256dh text not null check (char_length(p256dh) between 40 and 200),
  auth text not null check (char_length(auth) between 10 and 100),
  created_at timestamptz not null default now()
);
create index if not exists push_subs_tree_idx on public.push_subs(tree_id);
alter table public.push_subs enable row level security;

-- Cada regalo se avisa una sola vez (evita que alguien mande avisos repetidos).
alter table public.gifts add column if not exists notified boolean not null default false;

-- Guarda la suscripción si la clave es del dueño. Máximo 5 por árbol (se reemplaza la más vieja).
create or replace function public.save_push_sub(p_slug text, p_secret text, p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_tree uuid;
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  select id into v_tree from public.trees where slug = p_slug;
  insert into public.push_subs (tree_id, endpoint, p256dh, auth) values (v_tree, p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set tree_id = excluded.tree_id, p256dh = excluded.p256dh, auth = excluded.auth;
  delete from public.push_subs where id in (
    select id from public.push_subs where tree_id = v_tree order by created_at desc offset 5);
end $$;

create or replace function public.drop_push_sub(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = p_endpoint
$$;

-- Marca el regalo como avisado y devuelve a quién avisar (solo la primera vez).
create or replace function public.gift_notice(p_gift uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  update public.gifts set notified = true where id = p_gift and not notified
    and created_at > now() - interval '10 minutes'
  returning tree_id, sender_name, kind into r;
  if not found then return null; end if;
  return (select json_build_object('slug', t.slug, 'name', t.name, 'sender', r.sender_name, 'kind', r.kind,
      'open', public.gifts_open(t.id),
      'subs', coalesce((select json_agg(json_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
        from public.push_subs s where s.tree_id = t.id), '[]'::json))
    from public.trees t where t.id = r.tree_id);
end $$;

-- Quien dejó el regalo lo borra con su identificador de visitante (nunca se muestra en público).
create or replace function public.retract_gift(p_gift uuid, p_visitor text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_path text;
begin
  delete from public.gifts where id = p_gift and visitor_id = p_visitor returning media_path into v_path;
  if not found then raise exception 'no encontramos tu regalo'; end if;
  return v_path;
end $$;

-- Quien dejó el regalo puede volver a ver lo que mandó.
create or replace function public.my_gift(p_gift uuid, p_visitor text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', g.id, 'sender_name', g.sender_name, 'kind', g.kind, 'text_content', g.text_content,
    'media_path', g.media_path, 'wrap_color', g.wrap_color, 'created_at', g.created_at)
  from public.gifts g where g.id = p_gift and g.visitor_id = p_visitor
$$;

-- Ids de los regalos que este visitante dejó en un árbol (incluye los de antes de esta versión).
create or replace function public.my_gift_ids(p_slug text, p_visitor text) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(g.id), '[]'::json) from public.gifts g join public.trees t on t.id = g.tree_id
  where t.slug = p_slug and g.visitor_id = p_visitor
$$;

-- Todo esto lo llaman solo las funciones del servidor.
revoke all on function public.save_push_sub(text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.drop_push_sub(text) from public, anon, authenticated;
revoke all on function public.gift_notice(uuid) from public, anon, authenticated;
revoke all on function public.retract_gift(uuid, text) from public, anon, authenticated;
revoke all on function public.my_gift(uuid, text) from public, anon, authenticated;
revoke all on function public.my_gift_ids(text, text) from public, anon, authenticated;
