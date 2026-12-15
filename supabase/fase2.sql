-- ============================================================
-- CRM Hernández Inmobiliaria · fase 2: asesores
-- Corre esto DESPUÉS de esquema.sql (SQL Editor → New query → pega todo → Run).
-- Se puede correr varias veces sin romper nada.
--
-- Reglas:
--  · El administrador (cuenta master) ve y hace todo.
--  · Cada asesor ve solo sus leads, y las citas, tareas, expedientes y documentos de esos leads.
--  · Los leads sin asesor solo los ve el administrador.
--  · Propiedades: todos las ven; solo el administrador las da de alta, edita o borra.
--    (El asesor puede cambiar el estatus al apartar o cerrar desde el embudo.)
--  · Solo el administrador borra leads y expedientes.
-- ============================================================

-- ---------- ¿Quién soy? ----------
create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.equipo e join public.dueno d on d.user_id = e.user_id
    where e.user_id = auth.uid() and e.rol = 'admin')
$$;

create or replace function public.a_uuid(t text)
returns uuid
language plpgsql immutable
as $$ begin return nullif(t, '')::uuid; exception when others then return null; end $$;

-- El equipo guarda también el correo, para la pantalla "Tu equipo".
alter table public.equipo add column if not exists email text;
update public.equipo e set email = u.email from auth.users u where u.id = e.user_id and e.email is distinct from u.email;

-- Cada asesor solo ve su propia fila del equipo; el administrador ve a todos.
drop policy if exists "ver mi fila" on public.equipo;
create policy "ver mi fila" on public.equipo for select to authenticated
  using (user_id = auth.uid() or public.es_admin());

-- ---------- Columna "asesor" ----------
do $$
declare t text;
begin
  foreach t in array array['leads', 'eventos', 'tareas', 'expedientes', 'archivos'] loop
    execute format('alter table public.%I add column if not exists asesor uuid references auth.users(id) on delete set null', t);
    execute format('create index if not exists %I on public.%I (asesor)', t || '_asesor_idx', t);
  end loop;
end $$;

-- La base de datos decide el asesor de cada registro (la página no puede falsearlo).
create or replace function public.fijar_asesor()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  admin boolean := public.es_admin();
  a uuid;
  ref text;
begin
  if tg_table_name = 'leads' then
    -- El administrador asigna; un asesor solo puede tener leads suyos.
    if admin or auth.uid() is null then a := public.a_uuid(new.data->>'asesor');
    else a := auth.uid();
    end if;
  elsif tg_table_name = 'archivos' then
    ref := new.data->>'expId';
    select x.asesor into a from public.expedientes x where x.id = ref;
    if not found then a := case when admin then null else auth.uid() end; end if;
  else
    -- citas, tareas y expedientes siguen al lead
    ref := nullif(new.data->>'leadId', '');
    if ref is not null then
      select l.asesor into a from public.leads l where l.id = ref;
      if not found then ref := null; end if;
    end if;
    if ref is null then
      a := case when admin or auth.uid() is null then coalesce(public.a_uuid(new.data->>'asesor'), auth.uid()) else auth.uid() end;
    end if;
  end if;
  new.asesor := a;
  return new;
end $$;

-- Al reasignar un lead, todo lo suyo se va con él.
create or replace function public.propagar_asesor()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op = 'UPDATE' and new.asesor is not distinct from old.asesor then return null; end if;
  if tg_table_name = 'leads' then
    update public.eventos set asesor = new.asesor where data->>'leadId' = new.id and asesor is distinct from new.asesor;
    update public.tareas set asesor = new.asesor where data->>'leadId' = new.id and asesor is distinct from new.asesor;
    update public.expedientes set asesor = new.asesor where data->>'leadId' = new.id and asesor is distinct from new.asesor;
  else
    update public.archivos set asesor = new.asesor where data->>'expId' = new.id and asesor is distinct from new.asesor;
  end if;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['leads', 'eventos', 'tareas', 'expedientes', 'archivos'] loop
    execute format('drop trigger if exists fijar_asesor on public.%I', t);
    execute format('create trigger fijar_asesor before insert or update of data on public.%I
      for each row execute procedure public.fijar_asesor()', t);
  end loop;
  foreach t in array array['leads', 'expedientes'] loop
    execute format('drop trigger if exists propagar_asesor on public.%I', t);
    execute format('create trigger propagar_asesor after insert or update on public.%I
      for each row execute procedure public.propagar_asesor()', t);
  end loop;
end $$;

-- Rellena la columna en lo que ya existe (leads sin asesor quedan para el administrador).
update public.leads set data = data;
update public.expedientes set data = data;
update public.eventos set data = data;
update public.tareas set data = data;
update public.archivos set data = data;

-- ---------- Permisos por registro ----------
do $$
declare t text;
begin
  foreach t in array array['leads', 'eventos', 'tareas', 'expedientes', 'archivos'] loop
    execute format('drop policy if exists "solo equipo" on public.%I', t);
    execute format('drop policy if exists "ver" on public.%I', t);
    execute format('drop policy if exists "crear" on public.%I', t);
    execute format('drop policy if exists "cambiar" on public.%I', t);
    execute format('drop policy if exists "borrar" on public.%I', t);
    execute format('create policy "ver" on public.%I for select to authenticated
      using (public.es_admin() or (public.es_del_equipo() and asesor = auth.uid()))', t);
    execute format('create policy "crear" on public.%I for insert to authenticated
      with check (public.es_admin() or (public.es_del_equipo() and asesor = auth.uid()))', t);
    execute format('create policy "cambiar" on public.%I for update to authenticated
      using (public.es_admin() or (public.es_del_equipo() and asesor = auth.uid()))
      with check (public.es_admin() or (public.es_del_equipo() and asesor = auth.uid()))', t);
  end loop;
  -- Solo el administrador borra leads y expedientes; citas, tareas y documentos los borra su asesor.
  foreach t in array array['leads', 'expedientes'] loop
    execute format('create policy "borrar" on public.%I for delete to authenticated using (public.es_admin())', t);
  end loop;
  foreach t in array array['eventos', 'tareas', 'archivos'] loop
    execute format('create policy "borrar" on public.%I for delete to authenticated
      using (public.es_admin() or (public.es_del_equipo() and asesor = auth.uid()))', t);
  end loop;
end $$;

-- ---------- Propiedades y ajustes: todos ven, el administrador edita ----------
drop policy if exists "solo equipo" on public.propiedades;
drop policy if exists "ver" on public.propiedades;
drop policy if exists "crear" on public.propiedades;
drop policy if exists "cambiar" on public.propiedades;
drop policy if exists "borrar" on public.propiedades;
create policy "ver" on public.propiedades for select to authenticated using (public.es_del_equipo());
create policy "crear" on public.propiedades for insert to authenticated with check (public.es_admin());
create policy "cambiar" on public.propiedades for update to authenticated using (public.es_del_equipo()) with check (public.es_del_equipo());
create policy "borrar" on public.propiedades for delete to authenticated using (public.es_admin());

drop policy if exists "solo equipo" on public.ajustes;
drop policy if exists "ver" on public.ajustes;
drop policy if exists "crear" on public.ajustes;
drop policy if exists "cambiar" on public.ajustes;
drop policy if exists "borrar" on public.ajustes;
create policy "ver" on public.ajustes for select to authenticated using (public.es_del_equipo());
create policy "crear" on public.ajustes for insert to authenticated with check (public.es_admin());
create policy "cambiar" on public.ajustes for update to authenticated using (public.es_del_equipo()) with check (public.es_del_equipo());
create policy "borrar" on public.ajustes for delete to authenticated using (public.es_admin());

-- Un asesor solo puede tocar el estatus de una propiedad (apartada, vendida…)
-- y el contador de folios de recibos; lo demás es del administrador.
create or replace function public.limitar_asesor()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare libre text := case when tg_table_name = 'propiedades' then 'estatus' else 'folioSiguiente' end;
begin
  if public.es_admin() or auth.uid() is null then return new; end if;
  if (new.data - libre) is distinct from (old.data - libre) or new.id <> old.id then
    raise exception 'Solo el administrador puede hacer este cambio.' using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists limitar_asesor on public.propiedades;
create trigger limitar_asesor before update on public.propiedades for each row execute procedure public.limitar_asesor();
drop trigger if exists limitar_asesor on public.ajustes;
create trigger limitar_asesor before update on public.ajustes for each row execute procedure public.limitar_asesor();

-- ---------- Archivos en la nube ----------
-- Fotos: solo el administrador sube o borra.
-- Documentos: cada asesor ve los de sus expedientes; el administrador ve todos.
drop policy if exists "crm leer archivos" on storage.objects;
drop policy if exists "crm subir archivos" on storage.objects;
drop policy if exists "crm cambiar archivos" on storage.objects;
drop policy if exists "crm borrar archivos" on storage.objects;

drop policy if exists "fotos ver" on storage.objects;
create policy "fotos ver" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and public.es_del_equipo());
drop policy if exists "fotos subir" on storage.objects;
create policy "fotos subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and public.es_admin());
drop policy if exists "fotos cambiar" on storage.objects;
create policy "fotos cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and public.es_admin());
drop policy if exists "fotos borrar" on storage.objects;
create policy "fotos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and public.es_admin());

drop policy if exists "docs ver" on storage.objects;
create policy "docs ver" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and (public.es_admin() or (public.es_del_equipo() and (
    owner_id = auth.uid()::text
    or exists (select 1 from public.archivos a where a.id = storage.objects.name and a.asesor = auth.uid())))));
drop policy if exists "docs subir" on storage.objects;
create policy "docs subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'documentos' and public.es_del_equipo());
drop policy if exists "docs cambiar" on storage.objects;
create policy "docs cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'documentos' and (public.es_admin() or (public.es_del_equipo() and owner_id = auth.uid()::text)));
drop policy if exists "docs borrar" on storage.objects;
create policy "docs borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and (public.es_admin() or (public.es_del_equipo() and (
    owner_id = auth.uid()::text
    or exists (select 1 from public.archivos a where a.id = storage.objects.name and a.asesor = auth.uid())))));

-- ---------- Resultado ----------
select u.email, e.rol, (e.user_id = (select user_id from public.dueno)) as es_master,
  (select count(*) from public.leads l where l.asesor = e.user_id) as leads,
  (select count(*) from public.leads l where l.asesor is null) as sin_asignar
from public.equipo e join auth.users u on u.id = e.user_id order by e.rol;
