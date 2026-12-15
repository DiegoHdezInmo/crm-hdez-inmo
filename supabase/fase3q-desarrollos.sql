-- Fase 3q (14 dic 2026): propiedades de desarrollador (un fraccionamiento con varios modelos).
-- La página web recibe también "desarrollo" y los datos "hasta" (precioHasta, recamarasHasta…) para mostrar rangos.
-- Solo reemplaza la función propiedades_web(); no cambia ni borra datos. Se puede volver a correr.
create or replace function public.propiedades_web()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'titulo', data->>'titulo', 'tipo', data->>'tipo', 'operacion', data->>'operacion',
      'precio', data->'precio', 'colonia', data->>'colonia', 'ciudad', data->>'ciudad',
      'recamaras', data->'recamaras', 'banos', data->'banos', 'mediosBanos', data->'mediosBanos',
      'estacionamientos', data->'estacionamientos', 'm2Construccion', data->'m2Construccion',
      'm2Terreno', data->'m2Terreno', 'medidasTerreno', data->>'medidasTerreno',
      'descripcion', data->>'descripcion', 'fotos', data->'fotos',
      'desarrollo', data->'desarrollo', 'precioHasta', data->'precioHasta', 'recamarasHasta', data->'recamarasHasta',
      'banosHasta', data->'banosHasta', 'mediosBanosHasta', data->'mediosBanosHasta', 'estacionamientosHasta', data->'estacionamientosHasta',
      'm2ConstruccionHasta', data->'m2ConstruccionHasta', 'm2TerrenoHasta', data->'m2TerrenoHasta'
    ) order by created_at desc), '[]'::jsonb)
    from public.propiedades
    where data->'publicarWeb' = 'true'::jsonb
      and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')
      and jsonb_typeof(data->'fotos') = 'array' and jsonb_array_length(data->'fotos') > 0
      and id not like 'web\_%')
    ||
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'titulo', data->>'titulo', 'tipo', data->>'tipo', 'operacion', data->>'operacion',
      'precio', data->'precio', 'colonia', data->>'colonia', 'ciudad', data->>'ciudad',
      'recamaras', data->'recamaras', 'banos', data->'banos', 'mediosBanos', data->'mediosBanos',
      'estacionamientos', data->'estacionamientos', 'm2Construccion', data->'m2Construccion',
      'm2Terreno', data->'m2Terreno', 'medidasTerreno', data->>'medidasTerreno',
      'descripcion', data->>'descripcion', 'fotos', data->'fotos',
      'desarrollo', data->'desarrollo', 'precioHasta', data->'precioHasta', 'recamarasHasta', data->'recamarasHasta',
      'banosHasta', data->'banosHasta', 'mediosBanosHasta', data->'mediosBanosHasta', 'estacionamientosHasta', data->'estacionamientosHasta',
      'm2ConstruccionHasta', data->'m2ConstruccionHasta', 'm2TerrenoHasta', data->'m2TerrenoHasta',
      'ocultar', not (coalesce(data->'publicarWeb' = 'true'::jsonb, false)
                      and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')))), '[]'::jsonb)
    from public.propiedades
    where id like 'web\_%')
$$;
revoke all on function public.propiedades_web() from public;
grant execute on function public.propiedades_web() to anon, authenticated;
select jsonb_array_length(public.propiedades_web()) as propiedades_en_la_web;
