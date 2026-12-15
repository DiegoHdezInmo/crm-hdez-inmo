-- Fase 6 · Asesor con "solo sus propiedades" (primero: Rubén Hernández)
--  · equipo.solo_sus_propiedades = true: el asesor ve el menú Propiedades, pero SOLO las que él da de alta (opciono = él).
--    No ve las de Hernández ni la Bolsa inmobiliaria, no publica en hernandezinmobiliaria.com ni comparte en la bolsa.
--  · Sus propiedades son privadas: solo las ven él y el administrador (no los demás asesores, ni la hoja de Google, ni la bolsa).
--  · El administrador sigue viendo y pudiendo todo.
-- Correr en Supabase → SQL Editor después de fase5-bolsa.sql. Se puede volver a correr.

alter table public.equipo add column if not exists solo_sus_propiedades boolean not null default false;

-- ¿Quien llama es un asesor de "solo sus propiedades"?
create or replace function public.solo_sus_propiedades()
returns boolean
language sql stable security definer set search_path = public
as $$ select coalesce((select solo_sus_propiedades from public.equipo where user_id = auth.uid()), false) $$;

-- ¿La propiedad es de un asesor de "solo sus propiedades"? (entonces es privada)
create or replace function public.prop_privada(opciono text)
returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from public.equipo where user_id::text = opciono and solo_sus_propiedades) $$;

-- Ver: el administrador todo; el asesor de "solo sus" únicamente las suyas; los demás, todas menos las privadas.
drop policy if exists "ver" on public.propiedades;
create policy "ver" on public.propiedades for select to authenticated
  using (public.ve_propiedades() and (
    public.es_admin()
    or (public.solo_sus_propiedades() and data->>'opciono' = auth.uid()::text)
    or (not public.solo_sus_propiedades() and not public.prop_privada(data->>'opciono'))));

-- Candado: el asesor de "solo sus" no publica en la página ni en la bolsa.
create or replace function public.limitar_solo_sus()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null or public.es_admin() or not public.solo_sus_propiedades() then return new; end if;
  if new.data->'publicarWeb' = 'true'::jsonb then
    raise exception 'Tus propiedades no se publican en la página de Hernández Inmobiliaria.' using errcode = '42501';
  end if;
  if new.data->'bolsa' = 'true'::jsonb then
    raise exception 'Tu cuenta no comparte en la Bolsa inmobiliaria.' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists limitar_solo_sus on public.propiedades;
create trigger limitar_solo_sus before insert or update on public.propiedades
  for each row execute procedure public.limitar_solo_sus();

-- Bolsa: el asesor de "solo sus" no la ve, y las propiedades privadas no salen en ella.
do $$
declare d text; antes text;
begin
  d := pg_get_functiondef('public.bolsa()'::regprocedure); antes := d;
  d := replace(d, 'and public.ve_propiedades()',
                  'and public.ve_propiedades() and not public.solo_sus_propiedades() and not public.prop_privada(p.data->>''opciono'')');
  if d = antes then raise exception 'bolsa: no se encontró "and public.ve_propiedades()"'; end if;
  execute d;

  -- Hoja de propiedades (Google Sheets de Diego y Miguel): sin las privadas.
  d := pg_get_functiondef('public.propiedades_hoja(text)'::regprocedure); antes := d;
  d := replace(d, 'where p.espacio = public.espacio_hdez());',
                  'where p.espacio = public.espacio_hdez() and not public.prop_privada(p.data->>''opciono''));');
  if d = antes then raise exception 'propiedades_hoja: no se encontró el final de la consulta'; end if;
  execute d;
end $$;

-- Rubén: ve Propiedades, solo las suyas.
update public.equipo set ve_propiedades = true, solo_sus_propiedades = true
where user_id = 'b582fcd3-18f8-4570-ae35-120100034337';

select nombre, rol, ve_propiedades, sin_marca, solo_sus_propiedades from public.equipo
where espacio = public.espacio_hdez() order by rol, nombre;
