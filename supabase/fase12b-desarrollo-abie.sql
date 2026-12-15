-- Fase 12b · Abie Residencial y sus modelos son el mismo desarrollo (dicho por Diego, 15 dic 2026).
-- Solo agrega dos datos a 5 propiedades de Hernández; no cambia precios, fotos ni textos. Se puede volver a correr.
update public.propiedades
   set data = data || jsonb_build_object('zonaRedes', 'Zapopan Norte')
                   || case when id = 'p_mxnt1lmjmc91e' then '{}'::jsonb else jsonb_build_object('delDesarrollo', 'Abie Residencial') end
 where espacio = '00000000-0000-0000-0000-000000000001'
   and id in ('p_mxnt1lmjmc91e', 'web_3', 'web_4', 'web_5', 'web_6');

select id, data->>'titulo' as titulo, data->>'delDesarrollo' as del_desarrollo, data->>'zonaRedes' as zona
  from public.propiedades
 where espacio = '00000000-0000-0000-0000-000000000001' and data ? 'zonaRedes' order by 2;
