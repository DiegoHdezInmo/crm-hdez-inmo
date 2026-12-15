-- Fase 3f · Apellido automático al guardar un lead en Contactos del teléfono
-- Si equipo.apellido_contacto tiene texto, "Agregar a Contactos" lo pone como apellido del contacto.
-- {mes} y {año} se cambian por el mes y el año en que se guarda (ej. "Diciembre 2026").
-- Correr en Supabase → SQL Editor después de fase3e-sin-marca.sql. Se puede volver a correr.

alter table public.equipo add column if not exists apellido_contacto text;

-- Ruben Hernández
update public.equipo set apellido_contacto = 'Prospecto Diego Puerta Norte {mes} {año}'
where user_id = 'b582fcd3-18f8-4570-ae35-120100034337';

select nombre, rol, apellido_contacto from public.equipo order by rol, nombre;
