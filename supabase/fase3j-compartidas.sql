-- Fase 3j · Propiedades compartidas (otra inmobiliaria o asesor tiene la exclusiva y nos da la mitad de su comisión)
--  · data.compartida = true, data.compartidaPor = quién la comparte; data.comision = lo que cobran ellos.
--  · Publicar una compartida en hernandezinmobiliaria.com solo lo decide el administrador.
--  · La hoja recibe si es compartida y quién la comparte.
-- Correr en Supabase → SQL Editor después de fase3i-propiedades-asesores.sql. Se puede volver a correr.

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
  -- Compartida en la página web: solo si el administrador ya la había publicado así.
  if new.data->'compartida' = 'true'::jsonb and new.data->'publicarWeb' = 'true'::jsonb
     and (tg_op = 'INSERT' or old.data->'compartida' is distinct from 'true'::jsonb or old.data->'publicarWeb' is distinct from 'true'::jsonb) then
    raise exception 'Las propiedades compartidas solo las publica en la página el administrador.' using errcode = '42501';
  end if;
  return new;
end $$;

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
      'compartida', p.data->'compartida', 'compartidaPor', p.data->>'compartidaPor',
      'opciono', p.data->>'opciono', 'opcionoNombre', eo.nombre,
      'vendio', p.data->>'vendio', 'vendioNombre', ev.nombre
    ) order by p.created_at desc), '[]'::jsonb)
    from public.propiedades p
    left join public.equipo eo on eo.user_id::text = p.data->>'opciono'
    left join public.equipo ev on ev.user_id::text = p.data->>'vendio');
end $$;

select 'listo' as resultado;
