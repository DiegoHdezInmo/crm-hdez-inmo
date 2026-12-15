-- Fase 11 · Mapa en la Bolsa inmobiliaria
-- Cada propiedad puede guardar su ubicación (data.mapa = {lat, lng}) desde "Editar propiedad" → "Ubicación en el mapa".
-- bolsa() ahora entrega también "zona": esa ubicación redondeada a una cuadrícula de ~550 m (0.005°),
-- para ubicar la propiedad por zona sin revelar el punto exacto ni la dirección.
-- Se agrega sobre la versión VIGENTE de bolsa() (no la reescribe), así se conservan los cambios de otras fases.
-- Correr en Supabase → SQL Editor. Se puede volver a correr (si ya tiene "zona", no hace nada).

do $$
declare
  d text := pg_get_functiondef('public.bolsa()'::regprocedure);
  ancla text := 'p.data->''m2TerrenoHasta''';
begin
  if position('''zona''' in d) > 0 then
    raise notice 'bolsa() ya entrega la zona';
    return;
  end if;
  if (length(d) - length(replace(d, ancla, ''))) / length(ancla) <> 1 then
    raise exception 'No encontré el lugar para agregar la zona en bolsa(); no se cambió nada.';
  end if;
  d := replace(d, ancla, ancla || ',
      -- Mapa: solo la ZONA (cuadrícula de 0.005° ≈ 550 m), nunca el punto exacto que guardó quien la sube.
      ''zona'', case when jsonb_typeof(p.data->''mapa''->''lat'') = ''number'' and jsonb_typeof(p.data->''mapa''->''lng'') = ''number''
        then jsonb_build_object(''lat'', round(round((p.data->''mapa''->>''lat'')::numeric / 0.005) * 0.005, 3),
                                ''lng'', round(round((p.data->''mapa''->>''lng'')::numeric / 0.005) * 0.005, 3)) end');
  execute d;
end $$;

select position('''zona''' in pg_get_functiondef('public.bolsa()'::regprocedure)) > 0 as zona_lista,
       has_function_privilege('anon', 'public.bolsa()', 'execute') as anon_puede,
       has_function_privilege('authenticated', 'public.bolsa()', 'execute') as asesores_pueden;
