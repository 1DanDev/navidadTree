-- Código corto de dueño (12 letras/números, ~59 bits): es la llave del árbol y basta para encontrarlo.
-- Se guarda solo su hash; los árboles viejos conservan su clave larga.
create or replace function public.normalize_code(p text) returns text
language sql immutable set search_path = '' as $$
  select upper(regexp_replace(coalesce(p, ''), '[^0-9A-Za-z]', '', 'g'))
$$;

create or replace function public.create_tree(p_name text, p_config jsonb, p_tz text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_base text; v_slug text; v_secret text := ''; v_id uuid; v_n int := 1;
  v_abc text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; v_bytes bytea; i int;
begin
  if pg_column_size(p_config) > 4000 then raise exception 'config demasiado grande'; end if;
  v_base := lower(translate(trim(coalesce(p_name, '')), 'ÁÉÍÓÚÜÑáéíóúüñÀÈÌÒÙàèìòùÇç', 'AEIOUUNaeiouunAEIOUaeiouCc'));
  v_base := trim(both '-' from regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'));
  v_base := trim(both '-' from left(v_base, 24));
  if v_base = '' then v_base := 'arbol'; end if;
  if v_base in ('t', 'creador', 'assets', 'models', 'favicon', 'api', 'index') then v_base := v_base || '-arbol'; end if;
  v_slug := v_base;
  while exists (select 1 from public.trees where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  loop
    v_secret := ''; v_bytes := extensions.gen_random_bytes(12);
    for i in 0..11 loop v_secret := v_secret || substr(v_abc, (get_byte(v_bytes, i) % 31) + 1, 1); end loop;
    exit when not exists (select 1 from public.trees where owner_secret_hash = encode(extensions.digest(v_secret, 'sha256'), 'hex'));
  end loop;
  insert into public.trees (slug, name, config, tz, owner_secret_hash)
  values (v_slug, trim(p_name), coalesce(p_config, '{}'::jsonb), coalesce(nullif(p_tz,''), 'America/Mexico_City'),
          encode(extensions.digest(v_secret, 'sha256'), 'hex'))
  returning id into v_id;
  return json_build_object('id', v_id, 'slug', v_slug, 'secret', v_secret);
end $$;

-- Con solo el código, devuelve el árbol (slug) y la clave normalizada para guardarla en el navegador.
create or replace function public.find_tree_by_code(p_code text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('slug', t.slug, 'secret', public.normalize_code(p_code))
  from public.trees t
  where length(public.normalize_code(p_code)) = 12
    and t.owner_secret_hash = encode(extensions.digest(public.normalize_code(p_code), 'sha256'), 'hex')
$$;

create index if not exists trees_secret_idx on public.trees(owner_secret_hash);

revoke all on function public.find_tree_by_code(text) from public;
grant execute on function public.find_tree_by_code(text) to anon, authenticated;
