-- ============================================================
-- CRM Hernández Inmobiliaria · base de datos en Supabase (fase 1)
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede correr varias veces sin romper nada.
-- IMPORTANTE: crea primero tu usuario (Authentication → Users → Add user);
-- al final de este archivo ese usuario queda como administrador.
-- ============================================================

create extension if not exists moddatetime schema extensions;

-- ---------- Equipo: quién puede entrar al CRM ----------
create table if not exists public.equipo (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nombre text,
  rol text not null default 'asesor' check (rol in ('admin', 'asesor')),
  created_at timestamptz not null default now()
);
alter table public.equipo enable row level security;
grant select on public.equipo to authenticated;

-- ¿El usuario que hace la consulta es parte del equipo?
create or replace function public.es_del_equipo()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.equipo where user_id = auth.uid()) $$;

drop policy if exists "ver mi fila" on public.equipo;
create policy "ver mi fila" on public.equipo for select to authenticated
  using (user_id = auth.uid() or public.es_del_equipo());

-- ---------- Tablas del CRM ----------
-- Cada registro guarda sus campos en "data" (JSON), igual que el prototipo.
do $$
declare t text;
begin
  foreach t in array array['leads', 'propiedades', 'eventos', 'tareas', 'expedientes', 'archivos', 'ajustes'] loop
    execute format('create table if not exists public.%I (
      id text primary key,
      data jsonb not null default ''{}''::jsonb,
      creado_por uuid default auth.uid() references auth.users(id) on delete set null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "solo equipo" on public.%I', t);
    execute format('create policy "solo equipo" on public.%I for all to authenticated
      using (public.es_del_equipo()) with check (public.es_del_equipo())', t);
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I
      for each row execute procedure extensions.moddatetime(updated_at)', t);
    -- Cambios en vivo entre computadoras y celulares
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;

-- ---------- Archivos ----------
-- "fotos": fotos de propiedades (públicas, como en tu página web).
-- "documentos": INE, CURP, recibos… (privados, solo el equipo).
insert into storage.buckets (id, name, public, file_size_limit)
values ('fotos', 'fotos', true, 10485760)
on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit)
values ('documentos', 'documentos', false, 20971520)
on conflict (id) do nothing;

drop policy if exists "crm leer archivos" on storage.objects;
create policy "crm leer archivos" on storage.objects for select to authenticated
  using (bucket_id in ('fotos', 'documentos') and public.es_del_equipo());
drop policy if exists "crm subir archivos" on storage.objects;
create policy "crm subir archivos" on storage.objects for insert to authenticated
  with check (bucket_id in ('fotos', 'documentos') and public.es_del_equipo());
drop policy if exists "crm cambiar archivos" on storage.objects;
create policy "crm cambiar archivos" on storage.objects for update to authenticated
  using (bucket_id in ('fotos', 'documentos') and public.es_del_equipo());
drop policy if exists "crm borrar archivos" on storage.objects;
create policy "crm borrar archivos" on storage.objects for delete to authenticated
  using (bucket_id in ('fotos', 'documentos') and public.es_del_equipo());

-- ---------- Cuenta master: el único administrador ----------
-- Solo la cuenta del dueño puede tener rol 'admin'. Nadie más, nunca.
-- La tabla "dueno" no tiene permisos para la página: solo se cambia desde este SQL Editor.
create table if not exists public.dueno (
  unico boolean primary key default true check (unico),
  user_id uuid not null references auth.users(id)
);
alter table public.dueno enable row level security;
revoke all on public.dueno from anon, authenticated;

insert into public.dueno (user_id)
select id from auth.users where lower(email) = 'diegoinmo23@icloud.com'
on conflict (unico) do nothing;

create or replace function public.es_dueno()
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.dueno where user_id = auth.uid()) $$;

create or replace function public.candado_admin()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare d uuid := (select user_id from public.dueno);
begin
  if tg_op = 'DELETE' then
    if old.user_id = d then raise exception 'La cuenta master no se puede quitar del equipo.'; end if;
    return old;
  end if;
  if new.rol = 'admin' and new.user_id is distinct from d then
    raise exception 'Solo la cuenta master puede ser administrador.';
  end if;
  if tg_op = 'UPDATE' and old.user_id = d and (new.rol <> 'admin' or new.user_id <> d) then
    raise exception 'La cuenta master siempre es administrador.';
  end if;
  return new;
end $$;

drop trigger if exists candado_admin on public.equipo;
create trigger candado_admin before insert or update or delete on public.equipo
  for each row execute procedure public.candado_admin();

-- El dueño entra al equipo como administrador
insert into public.equipo (user_id, nombre, rol)
select user_id, 'Diego Hernández', 'admin' from public.dueno
on conflict (user_id) do update set rol = 'admin';

select u.email, e.rol, (e.user_id = (select user_id from public.dueno)) as es_master
from public.equipo e join auth.users u on u.id = e.user_id;
