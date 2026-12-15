-- Fase 3k · Gasto en publicidad por propiedad (Meta Ads y Google Ads)
--  · campanas: cada campaña con su gasto total; gasto_semanal: gasto por semana (lunes).
--  · Solo la función "publicidad" (con la llave de servicio) escribe; el equipo con acceso a propiedades lee.
--  · Qué campañas son de qué propiedad lo elige el administrador en la propiedad (data.campanas = ['meta:123', 'google:456']).
--  · Reloj: cada lunes 7:00 a. m. (hora de Guadalajara) se actualiza el gasto de Meta.
-- Correr en Supabase → SQL Editor después de fase3j-compartidas.sql. Se puede volver a correr.

create table if not exists public.campanas (
  id text primary key,                 -- 'meta:<id>' o 'google:<id>'
  plataforma text not null,
  cuenta text,
  cuenta_nombre text,
  campana_id text not null,
  nombre text,
  estado text,
  gasto_total numeric not null default 0,
  actualizado timestamptz not null default now()
);
create table if not exists public.gasto_semanal (
  campana text not null references public.campanas(id) on delete cascade,
  semana date not null,
  gasto numeric not null default 0,
  primary key (campana, semana)
);
alter table public.campanas enable row level security;
alter table public.gasto_semanal enable row level security;
revoke all on public.campanas, public.gasto_semanal from anon, authenticated;
grant select on public.campanas, public.gasto_semanal to authenticated;
drop policy if exists "ver" on public.campanas;
create policy "ver" on public.campanas for select to authenticated using (public.ve_propiedades());
drop policy if exists "ver" on public.gasto_semanal;
create policy "ver" on public.gasto_semanal for select to authenticated using (public.ve_propiedades());

-- Clave con la que el reloj y el script de Google Ads llaman a la función.
insert into public.claves (id, valor) values ('publicidad', encode(extensions.gen_random_bytes(20), 'hex'))
  on conflict (id) do nothing;

-- Reloj semanal (lunes 13:00 UTC = 7:00 a. m. en Guadalajara).
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
select cron.unschedule('publicidad-semanal') where exists (select 1 from cron.job where jobname = 'publicidad-semanal');
select cron.schedule('publicidad-semanal', '0 13 * * 1', $cron$
  select net.http_post(
    url := 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/publicidad',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select valor from public.claves where id = 'publicidad')),
    body := '{"accion":"sincronizar"}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);

select jobname, schedule from cron.job where jobname = 'publicidad-semanal';
