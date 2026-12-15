-- Fase 7b · Corrige la bitácora: al guardar una propiedad salía
--   'record "new" has no field "asesor"' (anotar_cambio leía new.asesor en todas las tablas y propiedades no la tiene).
-- Solo cambia esa función; los permisos y los disparadores quedan igual. Se puede volver a correr.

create or replace function public.anotar_cambio()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  yo uuid := auth.uid();
  quien text;
  que text := case tg_table_name when 'leads' then 'Lead' when 'propiedades' then 'Propiedad' when 'expedientes' then 'Expediente'
                                 when 'archivos' then 'Documento' when 'eventos' then 'Cita' when 'tareas' then 'Tarea' else tg_table_name end;
begin
  if yo is null then return null; end if;
  select nombre into quien from public.equipo where user_id = yo;
  if tg_op = 'DELETE' then
    insert into public.bitacora (espacio, user_id, nombre, accion, que, detalle)
    values (old.espacio, yo, quien, 'Borró', que,
            left(coalesce(old.data->>'nombre', old.data->>'titulo', old.data->>'cliente', old.data->>'texto', old.id), 120));
  elsif tg_op = 'UPDATE' and tg_table_name = 'leads' then
    -- new.asesor solo se lee en leads: propiedades no tiene esa columna y Postgres marcaba error al guardar.
    if new.asesor is not distinct from old.asesor then return null; end if;
    insert into public.bitacora (espacio, user_id, nombre, accion, que, detalle)
    values (new.espacio, yo, quien, 'Reasignó', que,
            left(coalesce(new.data->>'nombre', new.id), 80) || ': de '
            || coalesce((select nombre from public.equipo where user_id = old.asesor), 'nadie') || ' a '
            || coalesce((select nombre from public.equipo where user_id = new.asesor), 'nadie'));
  end if;
  return null;
end $$;

select 'bitacora corregida' as resultado;
