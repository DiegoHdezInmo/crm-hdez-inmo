-- Fase 13 · TikTok Ads
--  · La función "tiktok" recibe los leads de los formularios y guarda el permiso de la cuenta en la tabla claves
--    (id 'tiktok'), que nadie puede leer desde el CRM.
--  · Reloj: cada lunes 7:10 a. m. (hora de Guadalajara) trae el gasto de TikTok, después del de Meta.
-- Correr en Supabase → SQL Editor después de publicar la función "tiktok". Se puede volver a correr.

select cron.unschedule('tiktok-semanal') where exists (select 1 from cron.job where jobname = 'tiktok-semanal');
select cron.schedule('tiktok-semanal', '10 13 * * 1', $cron$
  select net.http_post(
    url := 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/tiktok',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select valor from public.claves where id = 'publicidad')),
    body := '{"accion":"sincronizar"}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);

select 'tiktok listo' as resultado,
  (select count(*) from cron.job where jobname = 'tiktok-semanal') as reloj,
  has_table_privilege('authenticated', 'public.claves', 'select') as asesores_leen_claves,
  has_table_privilege('anon', 'public.claves', 'select') as publico_lee_claves;
