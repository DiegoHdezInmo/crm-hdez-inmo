-- Fase 3m · Gasto en publicidad por día (para ver por semana o por mes exacto).
-- La función "publicidad" llena gasto_diario y, a partir de él, gasto_semanal.
-- Correr en Supabase → SQL Editor después de fase3l-publicidad-asesores.sql. Se puede volver a correr.

create table if not exists public.gasto_diario (
  campana text not null references public.campanas(id) on delete cascade,
  dia date not null,
  gasto numeric not null default 0,
  primary key (campana, dia)
);
alter table public.gasto_diario enable row level security;
revoke all on public.gasto_diario from anon, authenticated;
grant select on public.gasto_diario to authenticated;
drop policy if exists "ver" on public.gasto_diario;
create policy "ver" on public.gasto_diario for select to authenticated
  using (exists (select 1 from public.campanas c where c.id = campana and public.ve_cuenta_publicidad(c.cuenta)));

select count(*) as dias from public.gasto_diario;
