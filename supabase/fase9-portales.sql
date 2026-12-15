-- Fase 9 · Leads de Inmuebles24 por correo
-- Clave con la que el programa de Gmail (publicidad/script-inmuebles24.gs) se identifica ante la función "portales".
-- Nadie la lee desde la página (tabla claves cerrada). Se puede volver a correr: no cambia la clave si ya existe.
insert into public.claves (id, valor) values ('portales', 'PEGAR_AQUI_LA_CLAVE')
on conflict (id) do nothing;
select id, length(valor) as largo from public.claves where id = 'portales';
