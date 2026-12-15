-- Fase 3p · Avisos de tareas con hora
-- Cada minuto, Supabase llama a la función "avisos" para que mande el aviso de las tareas cuya hora ya llegó.
-- avisos_tareas anota qué tarea ya se avisó (y para qué hora), para no avisar dos veces.
-- Correr en Supabase → SQL Editor después de fase3o-web-completas.sql. Se puede volver a correr.

create table if not exists public.avisos_tareas (
  tarea text not null,
  avisar_en text not null,
  enviado timestamptz not null default now(),
  primary key (tarea, avisar_en)
);
alter table public.avisos_tareas enable row level security; -- solo la función (llave secreta) la usa

create extension if not exists pg_net;
create extension if not exists pg_cron;

do $$ begin
  perform cron.unschedule('avisos-tareas');
exception when others then null;
end $$;

select cron.schedule(
  'avisos-tareas',
  '* * * * *',
  $cron$ select net.http_post(
    url := 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/avisos',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{"accion": "tareas"}'::jsonb
  ) $cron$
);

select 'avisos de tareas listos' as resultado, (select count(*) from cron.job where jobname = 'avisos-tareas') as programado;
