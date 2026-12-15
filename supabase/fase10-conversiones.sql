-- Fase 10 · Avisar a Meta, Google Ads y TikTok cuando un lead llega a "Visita agendada" (sin Zapier)
-- Así cada plataforma aprende qué anuncios traen gente que de verdad agenda visita y busca más gente así.
-- · Cuando un lead de Hernández llega por PRIMERA vez a Visita (o más adelante: negociación, apartado, ganado),
--   la base anota un aviso por plataforma en "conversiones" (Meta si trae su id de Meta, Google si trae gclid,
--   TikTok si trae su id de TikTok). Nunca se repite: un lead manda un solo aviso de visita por plataforma.
-- · Cada 10 minutos el reloj llama a la función "conversiones", que manda los avisos de Meta.
-- · Google Ads los recoge solo, con el script publicidad/script-conversiones-google.js (cada hora).
-- · TikTok: se anotan, y se mandarán cuando TikTok apruebe la app.
-- Correr en Supabase → SQL Editor. Se puede volver a correr.

create table if not exists public.conversiones (
  lead_id text not null,
  plataforma text not null check (plataforma in ('meta', 'google', 'tiktok')),
  evento text not null default 'visita',
  espacio uuid not null,
  fecha timestamptz not null default now(),       -- cuándo llegó a la etapa
  datos jsonb not null default '{}'::jsonb,        -- ids de la plataforma y contacto para que la reconozca
  estado text not null default 'pendiente' check (estado in ('pendiente', 'enviado', 'error', 'omitido')),
  intentos int not null default 0,
  respuesta text,
  enviado timestamptz,
  primary key (lead_id, plataforma, evento)
);
create index if not exists conversiones_pendientes on public.conversiones (plataforma, estado, fecha);
alter table public.conversiones enable row level security; -- solo las funciones (llave secreta) la usan
revoke all on public.conversiones from anon, authenticated;

create or replace function public.anotar_conversion()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  avanzadas text[] := array['visita', 'negociacion', 'apartado', 'ganado'];
  d jsonb := new.data;
  contacto jsonb;
begin
  if new.espacio is distinct from public.espacio_hdez() then return null; end if;
  if not (coalesce(d->>'etapa', '') = any(avanzadas)) then return null; end if;
  if tg_op = 'UPDATE' and coalesce(old.data->>'etapa', '') = any(avanzadas) then return null; end if;
  contacto := jsonb_build_object('nombre', d->>'nombre', 'email', coalesce(d->>'email', ''), 'telefono', coalesce(d->>'telefono', ''));
  if coalesce(d->'meta'->>'leadgenId', '') <> '' then
    insert into public.conversiones (lead_id, plataforma, espacio, datos)
    values (new.id, 'meta', new.espacio, contacto || jsonb_build_object('leadgenId', d->'meta'->>'leadgenId'))
    on conflict do nothing;
  end if;
  if coalesce(d->'google'->>'gclid', '') <> '' then
    insert into public.conversiones (lead_id, plataforma, espacio, datos)
    values (new.id, 'google', new.espacio, contacto || jsonb_build_object('gclid', d->'google'->>'gclid'))
    on conflict do nothing;
  end if;
  if coalesce(d->'tiktok'->>'leadId', '') <> '' then
    insert into public.conversiones (lead_id, plataforma, espacio, datos)
    values (new.id, 'tiktok', new.espacio, contacto || jsonb_build_object('leadId', d->'tiktok'->>'leadId'))
    on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function public.anotar_conversion() from public, anon, authenticated;

drop trigger if exists anotar_conversion on public.leads;
create trigger anotar_conversion after insert or update of data on public.leads
  for each row execute procedure public.anotar_conversion();

-- Clave con la que el reloj y el script de Google Ads se identifican ante la función.
insert into public.claves (id, valor) values ('conversiones', replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

-- Reloj: cada 10 minutos manda los avisos pendientes.
do $$ begin
  perform cron.unschedule('conversiones');
exception when others then null;
end $$;
select cron.schedule('conversiones', '*/10 * * * *', $cron$
  select net.http_post(
    url := 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/conversiones',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select valor from public.claves where id = 'conversiones')),
    body := '{"accion":"enviar"}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);

select 'conversiones listas' as resultado,
  (select count(*) from cron.job where jobname = 'conversiones') as reloj,
  (select count(*) from public.claves where id = 'conversiones') as clave,
  (select count(*) from pg_trigger where tgname = 'anotar_conversion') as candado;
