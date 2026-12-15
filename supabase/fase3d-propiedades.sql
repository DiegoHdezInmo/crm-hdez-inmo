-- Fase 3d · Permisos de propiedades
--  · Solo el administrador cambia algo de una propiedad, incluido el estatus (Disponible, Apartada, Vendida…).
--  · Un asesor puede quedar sin acceso a propiedades (equipo.ve_propiedades = false): no ve ninguna.
-- Correr en Supabase → SQL Editor después de fase3c-diez-digitos.sql. Se puede volver a correr.

alter table public.equipo add column if not exists ve_propiedades boolean not null default true;

create or replace function public.ve_propiedades()
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.es_admin() or exists (select 1 from public.equipo where user_id = auth.uid() and ve_propiedades)
$$;

drop policy if exists "ver" on public.propiedades;
create policy "ver" on public.propiedades for select to authenticated using (public.ve_propiedades());
drop policy if exists "cambiar" on public.propiedades;
create policy "cambiar" on public.propiedades for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- Un asesor ya no toca propiedades; en ajustes solo puede mover el contador de folios de recibos.
create or replace function public.limitar_asesor()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if public.es_admin() or auth.uid() is null then return new; end if;
  if tg_table_name = 'propiedades'
     or (new.data - 'folioSiguiente') is distinct from (old.data - 'folioSiguiente') or new.id <> old.id then
    raise exception 'Solo el administrador puede hacer este cambio.' using errcode = '42501';
  end if;
  return new;
end $$;

-- Ruben Hernández: solo trabaja leads.
update public.equipo set ve_propiedades = false where user_id = 'b582fcd3-18f8-4570-ae35-120100034337';

select nombre, rol, ve_propiedades from public.equipo order by rol, nombre;
