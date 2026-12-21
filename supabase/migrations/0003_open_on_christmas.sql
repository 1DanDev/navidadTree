-- Los regalos se abren el 25 de diciembre (hora del árbol), también para el dueño.
-- Excepción: árboles marcados "early" por el creador de la app con su clave de creador.
-- El hash de la clave de creador se guarda aparte en settings('creator_key_hash'), no en este archivo.
alter table public.trees add column early boolean not null default false;

create or replace function public.gifts_open(p_tree uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select t.early or (now() at time zone t.tz) >=
    make_timestamp(extract(year from (t.created_at at time zone t.tz))::int, 12, 25, 0, 0, 0)
  from public.trees t where t.id = p_tree
$$;

create or replace function public.owner_gifts(p_slug text, p_secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
declare v_tree uuid; v_open boolean;
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  select id into v_tree from public.trees where slug = p_slug;
  v_open := public.gifts_open(v_tree);
  return coalesce((select json_agg(json_build_object('id', g.id, 'sender_name', g.sender_name, 'kind', g.kind,
      'text_content', case when v_open then g.text_content end,
      'media_path', case when v_open then g.media_path end,
      'locked', not v_open, 'wrap_color', g.wrap_color,
      'wrap_style', g.wrap_style, 'size', g.size, 'shape', g.shape, 'ribbon_color', g.ribbon_color, 'created_at', g.created_at) order by g.created_at)
    from public.gifts g where g.tree_id = v_tree), '[]'::json);
end $$;

-- El creador de la app marca sus propios árboles para verlos antes (necesita ser dueño y tener la clave).
create or replace function public.claim_creator(p_slug text, p_secret text, p_key text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_hash text;
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  select value #>> '{}' into v_hash from public.settings where key = 'creator_key_hash';
  if v_hash is null or v_hash <> encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex') then return false; end if;
  update public.trees set early = true where slug = p_slug;
  return true;
end $$;

revoke all on function public.gifts_open(uuid) from public, anon, authenticated;
revoke all on function public.claim_creator(text, text, text) from public;
grant execute on function public.claim_creator(text, text, text) to anon, authenticated;
