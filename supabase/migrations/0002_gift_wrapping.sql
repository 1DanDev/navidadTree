-- Envoltura (lisa, rayas, lunares, kraft, mal envuelto), tamaño según el contenido, forma y color del listón.
alter table public.gifts
  add column wrap_style text not null default 'solid' check (wrap_style in ('solid','stripes','dots','kraft','ugly')),
  add column size real not null default 0.5 check (size between 0 and 1),
  add column shape text not null default 'box' check (shape in ('box','tall','flat','round','fancy','heart','bag','guitar','bear','ball')),
  add column ribbon_color text check (ribbon_color ~ '^#[0-9a-fA-F]{6}$');

drop function public.add_gift(text, text, text, text, text, text, text);

create or replace function public.add_gift(p_slug text, p_sender text, p_visitor text, p_kind text,
  p_text text, p_media_path text, p_wrap text, p_style text default 'solid', p_size real default 0.5,
  p_shape text default 'box', p_ribbon text default null) returns uuid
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
    if public.media_used_bytes() >= public.setting_int('media_cap_bytes') then
      raise exception 'Por hoy solo se pueden mandar mensajes y frases'; end if;
    if p_media_path is null or split_part(p_media_path, '/', 1) <> v_tree::text
       or not exists (select 1 from storage.objects where bucket_id = 'gifts' and name = p_media_path) then
      raise exception 'archivo no encontrado'; end if;
    if exists (select 1 from public.gifts where media_path = p_media_path) then raise exception 'archivo repetido'; end if;
  elsif p_kind in ('message','preset') then
    if coalesce(trim(p_text), '') = '' then raise exception 'mensaje vacío'; end if;
    p_media_path := null;
  else raise exception 'tipo inválido'; end if;
  insert into public.gifts (tree_id, sender_name, visitor_id, kind, text_content, media_path, wrap_color, wrap_style, size, shape, ribbon_color)
  values (v_tree, trim(p_sender), p_visitor, p_kind, nullif(trim(coalesce(p_text,'')), ''), p_media_path,
          coalesce(p_wrap, '#c0392b'), coalesce(p_style, 'solid'), least(1, greatest(0, coalesce(p_size, 0.5))),
          coalesce(p_shape, 'box'), p_ribbon)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.add_gift(text, text, text, text, text, text, text, text, real, text, text) from public;
grant execute on function public.add_gift(text, text, text, text, text, text, text, text, real, text, text) to anon, authenticated;

create or replace function public.get_tree(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', t.id, 'slug', t.slug, 'name', t.name, 'config', t.config, 'tz', t.tz,
    'media_open', public.media_used_bytes() < public.setting_int('media_cap_bytes'),
    'gifts', coalesce((select json_agg(json_build_object('id', g.id, 'sender_name', g.sender_name,
        'kind', g.kind, 'wrap_color', g.wrap_color, 'wrap_style', g.wrap_style, 'size', g.size, 'shape', g.shape, 'ribbon_color', g.ribbon_color,
        'created_at', g.created_at) order by g.created_at)
      from public.gifts g where g.tree_id = t.id), '[]'::json))
  from public.trees t where t.slug = p_slug
$$;

create or replace function public.owner_gifts(p_slug text, p_secret text) returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner(p_slug, p_secret) then raise exception 'no autorizado'; end if;
  return coalesce((select json_agg(json_build_object('id', g.id, 'sender_name', g.sender_name, 'kind', g.kind,
      'text_content', g.text_content, 'media_path', g.media_path, 'wrap_color', g.wrap_color,
      'wrap_style', g.wrap_style, 'size', g.size, 'shape', g.shape, 'ribbon_color', g.ribbon_color, 'created_at', g.created_at) order by g.created_at)
    from public.gifts g join public.trees t on t.id = g.tree_id where t.slug = p_slug), '[]'::json);
end $$;
