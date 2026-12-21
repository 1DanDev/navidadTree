-- El dueño elige qué regalos pueden ver sus visitantes (por defecto, ninguno).
alter table public.gifts add column shown boolean not null default false;

create or replace function public.set_gift_shown(p_slug text, p_secret text, p_gift uuid, p_shown boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid;
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  select id into v_tree from public.trees where slug = p_slug;
  if not public.gifts_open(v_tree) then raise exception 'Podrás mostrar tus regalos cuando se abran el 25'; end if;
  update public.gifts set shown = coalesce(p_shown, false) where id = p_gift and tree_id = v_tree;
end $$;

-- Contenido de un regalo que el dueño decidió mostrar (lo usa la función owner-gifts para firmar archivos).
create or replace function public.shown_gift(p_slug text, p_gift uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('id', g.id, 'sender_name', g.sender_name, 'kind', g.kind, 'text_content', g.text_content,
    'media_path', g.media_path, 'wrap_color', g.wrap_color, 'created_at', g.created_at)
  from public.gifts g join public.trees t on t.id = g.tree_id
  where t.slug = p_slug and g.id = p_gift and g.shown and public.gifts_open(t.id)
$$;

create or replace function public.get_tree(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', t.id, 'slug', t.slug, 'name', t.name, 'config', t.config, 'tz', t.tz,
    'media_open', public.media_used_bytes() < public.setting_int('media_cap_bytes'),
    'gifts', coalesce((select json_agg(json_build_object('id', g.id, 'sender_name', g.sender_name,
        'kind', g.kind, 'wrap_color', g.wrap_color, 'wrap_style', g.wrap_style, 'size', g.size, 'shape', g.shape, 'ribbon_color', g.ribbon_color,
        'shown', g.shown and public.gifts_open(t.id), 'created_at', g.created_at) order by g.created_at)
      from public.gifts g where g.tree_id = t.id), '[]'::json))
  from public.trees t where t.slug = p_slug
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
      'locked', not v_open, 'shown', g.shown, 'wrap_color', g.wrap_color,
      'wrap_style', g.wrap_style, 'size', g.size, 'shape', g.shape, 'ribbon_color', g.ribbon_color, 'created_at', g.created_at) order by g.created_at)
    from public.gifts g where g.tree_id = v_tree), '[]'::json);
end $$;

revoke all on function public.set_gift_shown(text, text, uuid, boolean) from public;
grant execute on function public.set_gift_shown(text, text, uuid, boolean) to anon, authenticated;
revoke all on function public.shown_gift(text, uuid) from public, anon, authenticated;
