-- Fase 5 · Bolsa inmobiliaria (propiedades compartidas entre todos los espacios del CRM)
--  · Una propiedad entra a la bolsa cuando quien puede editarla toca "Compartir propiedad" y la publica:
--    data.bolsa = true, data.compartirExclusiva, data.compartirPct, data.bolsaPor (quién la compartió), data.bolsaDesde.
--  · bolsa() la muestra a todas las inmobiliarias y asesores ACTIVOS del CRM (con acceso a propiedades),
--    solo con datos de ficha: NUNCA el propietario, la dirección exacta, documentos ni la comisión interna.
--  · El contacto es quien la compartió (si ya no está en ese espacio, el líder del espacio).
--    Si es un asesor "sin marca" no se dice de qué inmobiliaria es.
--  · No cambia ningún permiso: cada quien sigue viendo y editando solo lo de su espacio.
-- Correr en Supabase → SQL Editor después de fase4-espacios.sql. Se puede volver a correr.

create or replace function public.bolsa()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select coalesce(jsonb_agg(x order by x->>'desde' desc nulls last), '[]'::jsonb)
  from (
    select jsonb_build_object(
      'id', p.id,
      'mia', p.espacio = public.mi_espacio(),
      'inmobiliaria', case when coalesce(q.sin_marca, false) then null else s.nombre end,
      'contacto', jsonb_build_object('nombre', q.nombre, 'celular', q.celular, 'email', q.email),
      'exclusiva', coalesce(p.data->'compartirExclusiva', 'false'::jsonb),
      'pct', p.data->'compartirPct',
      'desde', coalesce(p.data->>'bolsaDesde', p.updated_at::text),
      'titulo', p.data->>'titulo', 'tipo', p.data->>'tipo', 'operacion', p.data->>'operacion',
      'estatus', coalesce(p.data->>'estatus', 'Disponible'), 'desarrollo', p.data->'desarrollo',
      'precio', p.data->'precio', 'colonia', p.data->>'colonia', 'ciudad', p.data->>'ciudad',
      'recamaras', p.data->'recamaras', 'banos', p.data->'banos', 'mediosBanos', p.data->'mediosBanos',
      'estacionamientos', p.data->'estacionamientos', 'm2Construccion', p.data->'m2Construccion',
      'm2Terreno', p.data->'m2Terreno', 'medidasTerreno', p.data->>'medidasTerreno',
      'descripcion', p.data->>'descripcion', 'fotos', p.data->'fotos',
      -- Desarrollos: rangos "desde … hasta …"
      'precioHasta', p.data->'precioHasta', 'recamarasHasta', p.data->'recamarasHasta', 'banosHasta', p.data->'banosHasta',
      'mediosBanosHasta', p.data->'mediosBanosHasta', 'estacionamientosHasta', p.data->'estacionamientosHasta',
      'm2ConstruccionHasta', p.data->'m2ConstruccionHasta', 'm2TerrenoHasta', p.data->'m2TerrenoHasta'
    ) as x
    from public.propiedades p
    join public.espacios s on s.id = p.espacio and (s.activo or s.id = public.espacio_hdez())
    left join lateral (
      select e.nombre, e.celular, e.email, e.sin_marca from public.equipo e
      where e.espacio = p.espacio and (e.user_id::text = p.data->>'bolsaPor' or e.rol = 'admin')
      order by (e.user_id::text = coalesce(p.data->>'bolsaPor', '')) desc
      limit 1
    ) q on true
    where public.mi_espacio() is not null
      and public.ve_propiedades()
      and p.data->'bolsa' = 'true'::jsonb
      and coalesce(p.data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')
  ) t
$$;
revoke all on function public.bolsa() from public, anon;
grant execute on function public.bolsa() to authenticated;
