-- Fase 3g · Avisos (notificaciones) de leads nuevos en el teléfono
-- Cada dispositivo donde alguien toca "Activar avisos" queda anotado aquí.
-- Solo la función "avisos" (con la llave secreta de Supabase) agrega, cambia o borra filas;
-- cada usuario puede ver únicamente las suyas.
-- Correr en Supabase → SQL Editor después de fase3f-apellido-contacto.sql. Se puede volver a correr.

create table if not exists public.avisos_push (
  endpoint text primary key,
  usuario uuid not null references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  dispositivo text not null default '',
  creado timestamptz not null default now(),
  usado timestamptz
);
create index if not exists avisos_push_usuario on public.avisos_push (usuario);

alter table public.avisos_push enable row level security;
drop policy if exists "ver mis avisos" on public.avisos_push;
create policy "ver mis avisos" on public.avisos_push for select to authenticated
  using (usuario = auth.uid());

select 'avisos_push lista' as resultado, count(*) as dispositivos from public.avisos_push;
