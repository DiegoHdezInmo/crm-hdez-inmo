-- Fase 3l · Cada asesor ve solo las campañas de la cuenta publicitaria que el administrador le asigna.
--  · cuentas_publicidad: cuenta (id de Meta o de Google) → asesor. Solo el administrador la cambia.
--  · campanas / gasto_semanal: el administrador ve todo; un asesor solo lo de sus cuentas
--    (y solo si tiene acceso a propiedades: Rubén no ve nada).
-- Correr en Supabase → SQL Editor después de fase3k-publicidad.sql. Se puede volver a correr.

create table if not exists public.cuentas_publicidad (
  cuenta text primary key,
  asesor uuid references auth.users(id) on delete set null,
  actualizado timestamptz not null default now()
);
alter table public.cuentas_publicidad enable row level security;
revoke all on public.cuentas_publicidad from anon, authenticated;
grant select, insert, update, delete on public.cuentas_publicidad to authenticated;
drop policy if exists "ver" on public.cuentas_publicidad;
create policy "ver" on public.cuentas_publicidad for select to authenticated using (public.es_admin() or asesor = auth.uid());
drop policy if exists "admin" on public.cuentas_publicidad;
create policy "admin" on public.cuentas_publicidad for all to authenticated using (public.es_admin()) with check (public.es_admin());

create or replace function public.ve_cuenta_publicidad(c text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.es_admin() or (
    public.ve_propiedades()
    and exists (select 1 from public.cuentas_publicidad where cuenta = c and asesor = auth.uid())
  )
$$;

drop policy if exists "ver" on public.campanas;
create policy "ver" on public.campanas for select to authenticated using (public.ve_cuenta_publicidad(cuenta));
drop policy if exists "ver" on public.gasto_semanal;
create policy "ver" on public.gasto_semanal for select to authenticated
  using (exists (select 1 from public.campanas c where c.id = campana and public.ve_cuenta_publicidad(c.cuenta)));

select count(*) as cuentas_asignadas from public.cuentas_publicidad;
