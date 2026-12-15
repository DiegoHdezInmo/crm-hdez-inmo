-- Fase 7 · Seguridad: verificación en dos pasos y registro de actividad
--  · Verificación en dos pasos (código de 6 dígitos de una app del teléfono). Quien ya la activó, sin el código no ve
--    NADA: ni clientes, ni propiedades, ni documentos, ni la bolsa (aunque alguien tenga su contraseña).
--  · equipo.pedir_2fa: a quién le pide la app activarla al entrar. Empieza solo con la cuenta master; después se prende
--    para todos (ver al final). Las cuentas nuevas la piden desde el primer día.
--  · Registro de actividad (tabla bitacora): quién borró o reasignó, quién descargó respaldos o Excel, quién inició
--    sesión. Solo lo ve el administrador de cada espacio y nadie lo puede cambiar ni borrar.
-- Correr en Supabase → SQL Editor después de fase6-solo-sus-propiedades.sql. Se puede volver a correr.

-- ---------- Verificación en dos pasos ----------
-- ¿La sesión cumple? Si la cuenta tiene la verificación activada, la sesión debe venir con el código (aal2).
create or replace function public.mfa_ok()
returns boolean
language sql stable security definer set search_path = public, auth
as $$
  select auth.uid() is null
      or coalesce(auth.jwt()->>'aal', '') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;

-- Todo el CRM pasa por mi_espacio(): sin el código no tienes espacio, y no ves nada.
create or replace function public.mi_espacio()
returns uuid
language sql stable security definer set search_path = public
as $$ select e.espacio from public.equipo e join public.espacios s on s.id = e.espacio
      where e.user_id = auth.uid() and (s.activo or s.id = public.espacio_hdez()) and public.mfa_ok() $$;

create or replace function public.es_dueno()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.dueno where user_id = auth.uid()) and public.mfa_ok() $$;

-- A quién le pide la app activarla. Al crear la columna: solo a la cuenta master (para probarla primero).
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'equipo' and column_name = 'pedir_2fa') then
    alter table public.equipo add column pedir_2fa boolean not null default true;
    update public.equipo set pedir_2fa = (user_id = (select user_id from public.dueno limit 1));
  end if;
end $$;

-- Quién de mi equipo ya la activó (para el administrador, en Ajustes → Tu equipo).
create or replace function public.equipo_2fa()
returns table (user_id uuid, activa boolean)
language sql stable security definer set search_path = public, auth
as $$
  select e.user_id, exists (select 1 from auth.mfa_factors f where f.user_id = e.user_id and f.status = 'verified')
  from public.equipo e
  where public.es_admin() and e.espacio = public.mi_espacio()
$$;
revoke all on function public.equipo_2fa() from public, anon;
grant execute on function public.equipo_2fa() to authenticated;

-- ---------- Registro de actividad ----------
create table if not exists public.bitacora (
  id bigint generated always as identity primary key,
  espacio uuid,
  user_id uuid,
  nombre text,
  accion text not null,
  que text,
  detalle text,
  creado timestamptz not null default now()
);
create index if not exists bitacora_espacio_creado on public.bitacora (espacio, creado desc);
alter table public.bitacora enable row level security;
drop policy if exists "ver" on public.bitacora;
create policy "ver" on public.bitacora for select to authenticated
  using (public.es_admin() and espacio = public.mi_espacio());
-- Nadie escribe, cambia ni borra a mano: solo los candados de abajo.
revoke insert, update, delete, truncate on public.bitacora from anon, authenticated;

-- Borrados y reasignaciones (los hace una persona; lo que hace el sistema solo no se anota).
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

do $$
declare t text;
begin
  foreach t in array array['leads', 'propiedades', 'expedientes', 'archivos', 'eventos', 'tareas'] loop
    execute format('drop trigger if exists anotar_bitacora on public.%I', t);
    execute format('create trigger anotar_bitacora after delete or update on public.%I for each row execute procedure public.anotar_cambio()', t);
  end loop;
end $$;

-- Lo que la app anota: entradas, descargas y cambios de seguridad.
create or replace function public.anotar_evento(accion text, detalle text default null)
returns void
language plpgsql security definer set search_path = public
as $$
declare e uuid := public.mi_espacio();
begin
  if e is null then return; end if;
  if accion not in ('Inició sesión', 'Descargó respaldo', 'Descargó Excel de leads', 'Descargó Excel de propiedades',
                    'Activó la verificación en dos pasos', 'Cerró sesión en todos sus dispositivos') then
    raise exception 'Acción no válida' using errcode = '22023';
  end if;
  insert into public.bitacora (espacio, user_id, nombre, accion, detalle)
  values (e, auth.uid(), (select nombre from public.equipo where user_id = auth.uid()), accion, left(detalle, 200));
end $$;
revoke all on function public.anotar_evento(text, text) from public, anon;
grant execute on function public.anotar_evento(text, text) to authenticated;

-- ---------- Candado en todas las tablas y en los documentos ----------
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity loop
    execute format('drop policy if exists "2 pasos" on public.%I', t);
    execute format('create policy "2 pasos" on public.%I as restrictive for all to authenticated using (public.mfa_ok()) with check (public.mfa_ok())', t);
  end loop;
end $$;
drop policy if exists "2 pasos" on storage.objects;
create policy "2 pasos" on storage.objects as restrictive for all to authenticated
  using (public.mfa_ok()) with check (public.mfa_ok());

select nombre, rol, pedir_2fa from public.equipo where espacio = public.espacio_hdez() order by rol, nombre;

-- Cuando la cuenta master ya la tenga funcionando, para pedírsela a TODOS (correr aparte):
--   update public.equipo set pedir_2fa = true;
