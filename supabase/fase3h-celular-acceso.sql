-- Fase 3h · Iniciar sesión con correo o con celular
-- Cada integrante del equipo puede tener un celular (10 dígitos) para entrar al CRM.
-- La función "acceso" busca a quién pertenece el celular y entra con su contraseña.
alter table public.equipo add column if not exists celular text;
alter table public.equipo drop constraint if exists equipo_celular_10;
alter table public.equipo add constraint equipo_celular_10 check (celular is null or celular ~ '^[0-9]{10}$');
create unique index if not exists equipo_celular_unico on public.equipo (celular) where celular is not null;

update public.equipo set celular = '3331748942' where user_id = '7765e2a9-1ae4-4572-b122-09d00dfe566f';
update public.equipo set celular = '3326833126' where user_id = '13012545-ba4a-49e8-a1eb-f4ce6d1a8704';

select nombre, rol, celular from public.equipo order by created_at;
