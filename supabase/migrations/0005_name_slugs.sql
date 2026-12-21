-- Enlaces cortos con el nombre: danidad.click/ana (ana-2, ana-3… si ya existe).
create or replace function public.create_tree(p_name text, p_config jsonb, p_tz text)
returns json language plpgsql security definer set search_path = '' as $$
declare v_base text; v_slug text; v_secret text; v_id uuid; v_n int := 1;
begin
  if pg_column_size(p_config) > 4000 then raise exception 'config demasiado grande'; end if;
  v_base := lower(translate(trim(coalesce(p_name, '')), 'ÁÉÍÓÚÜÑáéíóúüñÀÈÌÒÙàèìòùÇç', 'AEIOUUNaeiouunAEIOUaeiouCc'));
  v_base := trim(both '-' from regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'));
  v_base := trim(both '-' from left(v_base, 24));
  if v_base = '' then v_base := 'arbol'; end if;
  -- Rutas de la página que no pueden ser nombres.
  if v_base in ('t', 'creador', 'assets', 'models', 'favicon', 'api', 'index') then v_base := v_base || '-arbol'; end if;
  v_slug := v_base;
  while exists (select 1 from public.trees where slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  v_secret := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.trees (slug, name, config, tz, owner_secret_hash)
  values (v_slug, trim(p_name), coalesce(p_config, '{}'::jsonb), coalesce(nullif(p_tz,''), 'America/Mexico_City'),
          encode(extensions.digest(v_secret, 'sha256'), 'hex'))
  returning id into v_id;
  return json_build_object('id', v_id, 'slug', v_slug, 'secret', v_secret);
end $$;
