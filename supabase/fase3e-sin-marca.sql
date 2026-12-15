-- Fase 3e · CRM sin marca para algunos asesores
-- Con equipo.sin_marca = true el asesor ve el CRM sin el nombre ni el logo de la inmobiliaria
-- (menú, pestaña, pantalla de acceso, mensajes de WhatsApp, recibos y fichas). Todas sus funciones siguen igual.
-- Correr en Supabase → SQL Editor después de fase3d-propiedades.sql. Se puede volver a correr.

alter table public.equipo add column if not exists sin_marca boolean not null default false;

-- Ruben Hernández: CRM sin marca.
update public.equipo set sin_marca = true where user_id = 'b582fcd3-18f8-4570-ae35-120100034337' and rol <> 'admin';

select nombre, rol, ve_propiedades, sin_marca from public.equipo order by rol, nombre;
