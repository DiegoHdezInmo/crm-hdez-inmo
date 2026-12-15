-- Fase 3i · Propiedades que opcionan los asesores, página web y hoja compartida
--  · Un asesor (con acceso a propiedades) puede dar de alta propiedades y editar SOLO las que él opcionó
--    (data.opciono = su user_id). No puede cambiar quién la opcionó ni marcar quién la vendió.
--  · El administrador sigue pudiendo todo; solo él borra propiedades.
--  · Fotos: el asesor puede subir fotos y borrar las que él subió.
--  · propiedades_web(): lo que ve la página hernandezinmobiliaria.com (sin dirección ni propietario).
--  · propiedades_hoja(k): registro para la hoja de Google, solo con la clave de la hoja.
-- Correr en Supabase → SQL Editor después de fase3h-celular-acceso.sql. Se puede volver a correr.

-- ---------- Permisos de propiedades ----------
drop policy if exists "crear" on public.propiedades;
create policy "crear" on public.propiedades for insert to authenticated
  with check (public.es_admin() or (public.ve_propiedades() and data->>'opciono' = auth.uid()::text));
drop policy if exists "cambiar" on public.propiedades;
create policy "cambiar" on public.propiedades for update to authenticated
  using (public.es_admin() or (public.ve_propiedades() and data->>'opciono' = auth.uid()::text))
  with check (public.es_admin() or (public.ve_propiedades() and data->>'opciono' = auth.uid()::text));

create or replace function public.limitar_propiedad()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare yo text := auth.uid()::text;
begin
  if public.es_admin() or auth.uid() is null then return new; end if;
  if coalesce(new.data->>'opciono', '') <> yo then
    raise exception 'Solo puedes guardar propiedades que tú opcionaste.' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' then
    if coalesce(old.data->>'opciono', '') <> yo or new.id <> old.id then
      raise exception 'Solo puedes cambiar propiedades que tú opcionaste.' using errcode = '42501';
    end if;
    if (new.data->'vendio') is distinct from (old.data->'vendio') then
      raise exception 'Solo el administrador marca quién la vendió.' using errcode = '42501';
    end if;
  elsif coalesce(new.data->>'vendio', '') <> '' then
    raise exception 'Solo el administrador marca quién la vendió.' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists limitar_asesor on public.propiedades;
drop trigger if exists limitar_propiedad on public.propiedades;
create trigger limitar_propiedad before insert or update on public.propiedades
  for each row execute procedure public.limitar_propiedad();

-- ---------- Fotos ----------
drop policy if exists "fotos subir" on storage.objects;
create policy "fotos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.ve_propiedades());
drop policy if exists "fotos cambiar" on storage.objects;
create policy "fotos cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (public.es_admin() or (public.ve_propiedades() and owner_id = auth.uid()::text)));
drop policy if exists "fotos borrar" on storage.objects;
create policy "fotos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (public.es_admin() or (public.ve_propiedades() and owner_id = auth.uid()::text)));

-- ---------- Página web ----------
-- Solo las marcadas "Publicar en hernandezinmobiliaria.com", con foto, Disponibles o Apartadas.
-- Las 7 que ya están fijas en la página (ids web_…) no se repiten.
create or replace function public.propiedades_web()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'titulo', data->>'titulo', 'tipo', data->>'tipo', 'operacion', data->>'operacion',
    'precio', data->'precio', 'colonia', data->>'colonia', 'ciudad', data->>'ciudad',
    'recamaras', data->'recamaras', 'banos', data->'banos', 'm2Construccion', data->'m2Construccion',
    'm2Terreno', data->'m2Terreno', 'descripcion', data->>'descripcion', 'fotos', data->'fotos'
  ) order by created_at desc), '[]'::jsonb)
  from public.propiedades
  where data->'publicarWeb' = 'true'::jsonb
    and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')
    and jsonb_typeof(data->'fotos') = 'array' and jsonb_array_length(data->'fotos') > 0
    and id not like 'web\_%'
$$;
revoke all on function public.propiedades_web() from public;
grant execute on function public.propiedades_web() to anon, authenticated;

-- ---------- Hoja compartida ----------
create table if not exists public.claves (id text primary key, valor text not null);
alter table public.claves enable row level security;
revoke all on public.claves from anon, authenticated;
-- Clave que ya trae la fórmula de la hoja "Registro de propiedades opcionadas".
-- El valor real está en privado/CLAVES-PRIVADAS.md (no va en GitHub). Si ya existe, no se toca.
insert into public.claves (id, valor) values ('hoja', 'PEGAR_AQUI_LA_CLAVE')
  on conflict (id) do nothing;

create or replace function public.propiedades_hoja(k text)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if k is null or k is distinct from (select valor from public.claves where id = 'hoja') then
    raise exception 'Clave incorrecta' using errcode = '42501';
  end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', p.id, 'alta', coalesce(p.data->>'creado', p.created_at::text), 'titulo', p.data->>'titulo',
      'operacion', p.data->>'operacion', 'tipo', p.data->>'tipo', 'colonia', p.data->>'colonia',
      'ciudad', p.data->>'ciudad', 'precio', p.data->'precio', 'estatus', p.data->>'estatus',
      'comision', p.data->'comision', 'publicarWeb', p.data->'publicarWeb', 'fotos', p.data->'fotos',
      'opciono', p.data->>'opciono', 'opcionoNombre', eo.nombre,
      'vendio', p.data->>'vendio', 'vendioNombre', ev.nombre
    ) order by p.created_at desc), '[]'::jsonb)
    from public.propiedades p
    left join public.equipo eo on eo.user_id::text = p.data->>'opciono'
    left join public.equipo ev on ev.user_id::text = p.data->>'vendio');
end $$;
revoke all on function public.propiedades_hoja(text) from public;
grant execute on function public.propiedades_hoja(text) to anon, authenticated;

select 'listo' as resultado;
