-- Fase 8 · Simuladores de bancos
--  · Los simuladores (ligas a la página del banco o archivos de Excel/PDF que da el ejecutivo) se guardan como
--    archivos con data.simulador = true y los ve TODO el equipo de ese espacio (los demás documentos siguen como
--    estaban: cada asesor ve solo los de sus clientes).
--  · Cualquiera del equipo puede agregar uno; lo borra quien lo subió o el administrador (reglas que ya existían).
--  · Siguen aplicando "mi espacio" y "2 pasos": nadie ve simuladores de otra inmobiliaria ni sin su código.
-- Correr en Supabase → SQL Editor después de fase7-seguridad.sql. Se puede volver a correr.

drop policy if exists "ver simuladores" on public.archivos;
create policy "ver simuladores" on public.archivos for select to authenticated
  using (public.es_del_equipo() and data->>'simulador' = 'true');

-- El archivo en sí (Excel o PDF): lo puede abrir todo el equipo si su fila es un simulador que puede ver.
drop policy if exists "simuladores ver" on storage.objects;
create policy "simuladores ver" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and public.es_del_equipo()
         and exists (select 1 from public.archivos a where a.id = storage.objects.name and a.data->>'simulador' = 'true'));
