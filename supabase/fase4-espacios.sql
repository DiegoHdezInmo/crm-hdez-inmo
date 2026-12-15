-- Fase 4 (14 dic 2026): espacios. El CRM se vende a otras inmobiliarias y asesores independientes.
-- Cada cliente tiene su propio espacio cerrado: nadie ve clientes, propiedades, citas ni archivos de otro espacio.
--  · Espacio "Hernández Inmobiliaria" (fijo, 00000000-0000-0000-0000-000000000001): todo lo que ya existe.
--    Su administrador sigue siendo solo la cuenta master (Diego).
--  · Plan "individual": 1 usuario (el mismo asesor es el líder de su espacio).
--  · Plan "inmobiliaria": 1 líder (administrador de su espacio) + hasta 5 asesores.
-- "Administrador" ahora quiere decir "líder de su propio espacio". La cuenta master es además la dueña del sistema:
-- crea los espacios, pero NO ve los clientes de ellos.
-- Todo va en una sola transacción: si algo no cuadra, no se cambia nada. Se puede volver a correr.
begin;

-- ---------- 1. Espacios ----------
create table if not exists public.espacios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  plan text not null default 'inmobiliaria' check (plan in ('propio', 'individual', 'inmobiliaria')),
  max_usuarios int not null default 6 check (max_usuarios between 1 and 100),
  activo boolean not null default true,
  contacto text,
  notas text,
  created_at timestamptz not null default now()
);
alter table public.espacios enable row level security;
revoke all on public.espacios from anon, authenticated;
grant select on public.espacios to authenticated;
insert into public.espacios (id, nombre, plan, max_usuarios)
values ('00000000-0000-0000-0000-000000000001', 'Hernández Inmobiliaria', 'propio', 100)
on conflict (id) do nothing;

create or replace function public.espacio_hdez()
returns uuid language sql immutable as $$ select '00000000-0000-0000-0000-000000000001'::uuid $$;

-- ---------- 2. Cada persona del equipo pertenece a un espacio ----------
alter table public.equipo add column if not exists espacio uuid not null
  default '00000000-0000-0000-0000-000000000001' references public.espacios(id);
create index if not exists equipo_espacio_idx on public.equipo (espacio);

-- Espacio de quien llama (nada si su espacio está suspendido; el de Hernández nunca se suspende).
create or replace function public.mi_espacio()
returns uuid
language sql stable security definer set search_path = public
as $$
  select e.espacio from public.equipo e join public.espacios s on s.id = e.espacio
  where e.user_id = auth.uid() and (s.activo or s.id = public.espacio_hdez())
$$;

create or replace function public.es_del_equipo()
returns boolean
language sql stable security definer set search_path = public
as $$ select public.mi_espacio() is not null $$;

-- Administrador = líder de su espacio (en Hernández, solo la cuenta master).
create or replace function public.es_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.equipo e join public.espacios s on s.id = e.espacio
    where e.user_id = auth.uid() and e.rol = 'admin' and (s.activo or s.id = public.espacio_hdez()))
$$;

-- Candado: la master siempre es administradora de Hernández; cada espacio tiene a lo más un líder;
-- nadie más es administrador en Hernández; y no se pasa del número de usuarios del plan.
create or replace function public.candado_admin()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  d uuid := (select user_id from public.dueno);
  n int;
  maxu int;
begin
  if tg_op = 'DELETE' then
    if old.user_id = d then raise exception 'La cuenta master no se puede quitar del equipo.'; end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.user_id = d and new.user_id is distinct from d then
    raise exception 'La cuenta master siempre es administrador.';
  end if;
  if new.user_id = d and (new.rol <> 'admin' or new.espacio <> public.espacio_hdez()) then
    raise exception 'La cuenta master siempre es administrador.';
  end if;
  if new.rol = 'admin' and new.user_id is distinct from d then
    if new.espacio = public.espacio_hdez() then
      raise exception 'Solo la cuenta master puede ser administrador.';
    end if;
    if exists (select 1 from public.equipo q where q.espacio = new.espacio and q.rol = 'admin' and q.user_id <> new.user_id) then
      raise exception 'Este espacio ya tiene un líder.';
    end if;
  end if;
  if tg_op = 'INSERT' or new.espacio is distinct from old.espacio then
    select max_usuarios into maxu from public.espacios where id = new.espacio;
    select count(*) into n from public.equipo q where q.espacio = new.espacio and q.user_id <> new.user_id;
    if n >= maxu then
      raise exception 'Ya se llegó al límite de usuarios del plan (%).', maxu using errcode = '42501';
    end if;
  end if;
  return new;
end $$;

-- El administrador ve solo a la gente de su espacio.
drop policy if exists "ver mi fila" on public.equipo;
create policy "ver mi fila" on public.equipo for select to authenticated
  using (user_id = auth.uid() or (public.es_admin() and espacio = public.mi_espacio()));

drop policy if exists "ver" on public.espacios;
create policy "ver" on public.espacios for select to authenticated
  using (id = public.mi_espacio() or public.es_dueno());

-- ---------- 3. Todos los datos llevan su espacio ----------
-- Lo que ya existe queda en Hernández. Lo nuevo toma el espacio de quien lo guarda; lo que guarda el servidor
-- (leads de Facebook y Google) toma Hernández salvo que la función diga otro espacio.
do $$
declare t text;
begin
  foreach t in array array['leads', 'propiedades', 'eventos', 'tareas', 'expedientes', 'archivos', 'ajustes'] loop
    execute format('alter table public.%I add column if not exists espacio uuid not null
      default coalesce(public.mi_espacio(), public.espacio_hdez()) references public.espacios(id)', t);
    execute format('create index if not exists %I on public.%I (espacio)', t || '_espacio_idx', t);
    -- Regla que se suma a todas las demás: solo filas de mi espacio (ver, crear, cambiar y borrar).
    execute format('drop policy if exists "mi espacio" on public.%I', t);
    execute format('create policy "mi espacio" on public.%I as restrictive for all to authenticated
      using (espacio = (select public.mi_espacio())) with check (espacio = (select public.mi_espacio()))', t);
  end loop;
end $$;

-- Ajustes: cada espacio tiene su propia fila "general".
alter table public.ajustes drop constraint if exists ajustes_pkey;
alter table public.ajustes add primary key (espacio, id);

-- Publicidad: cada cuenta publicitaria y sus campañas son de un espacio.
alter table public.cuentas_publicidad add column if not exists espacio uuid not null
  default '00000000-0000-0000-0000-000000000001' references public.espacios(id);
alter table public.campanas add column if not exists espacio uuid not null
  default '00000000-0000-0000-0000-000000000001' references public.espacios(id);
drop policy if exists "mi espacio" on public.cuentas_publicidad;
create policy "mi espacio" on public.cuentas_publicidad as restrictive for all to authenticated
  using (espacio = (select public.mi_espacio())) with check (espacio = (select public.mi_espacio()));
drop policy if exists "mi espacio" on public.campanas;
create policy "mi espacio" on public.campanas as restrictive for select to authenticated
  using (espacio = (select public.mi_espacio()));

-- ---------- 4. Funciones que buscaban en todo el CRM: ahora solo en el espacio ----------
-- Registro de clientes: el celular se aparta dentro de cada espacio (otra inmobiliaria no ve ni aparta los míos).
create or replace function public.reclamos(p text, esp uuid)
returns table(r_id text, r_desde timestamptz, r_vence timestamptz, r_asesor uuid)
language sql stable security definer set search_path = public
as $$
  select l.id,
    case when l.telefono_norm = p then l.registro_valido_en else greatest(l.registro_valido_en, l.telefono2_en) end,
    l.registro_valido_en + interval '3 months',
    l.asesor
  from public.leads l
  where p is not null and l.espacio = esp and l.registro_valido_en is not null and (l.telefono_norm = p or l.telefono2_norm = p)
$$;
revoke execute on function public.reclamos(text, uuid) from public, anon, authenticated;

-- Se corrigen las funciones tal como están hoy en la base (si no se encuentra el texto esperado, no se cambia nada).
do $$
declare d text; antes text;
begin
  d := pg_get_functiondef('public.sellar_registro()'::regprocedure); antes := d;
  d := replace(d, 'public.reclamos(ph.tel)', 'public.reclamos(ph.tel, new.espacio)');
  if d = antes then raise exception 'sellar_registro: no se encontró reclamos(ph.tel)'; end if;
  execute d;

  d := pg_get_functiondef('public.lead_registrado(text, text)'::regprocedure); antes := d;
  d := replace(d, 'public.reclamos(t)', 'public.reclamos(t, public.mi_espacio())');
  if d = antes then raise exception 'lead_registrado: no se encontró reclamos(t)'; end if;
  execute d;

  d := pg_get_functiondef('public.refrescar_duplicados()'::regprocedure); antes := d;
  d := replace(d, 'and id <> yo;', 'and id <> yo and espacio = coalesce(new.espacio, old.espacio);');
  if d = antes then raise exception 'refrescar_duplicados: no se encontró "and id <> yo;"'; end if;
  execute d;

  -- Un lead, cita o tarea nunca queda asignado a alguien de otro espacio.
  d := pg_get_functiondef('public.fijar_asesor()'::regprocedure); antes := d;
  d := replace(d, 'new.asesor := a;', 'if a is not null and exists (select 1 from public.equipo q where q.user_id = a and q.espacio <> new.espacio) then a := null; end if;
  new.asesor := a;');
  if d = antes then raise exception 'fijar_asesor: no se encontró "new.asesor := a;"'; end if;
  execute d;

  -- Hoja de propiedades (Google Sheets de Diego y Miguel): solo Hernández.
  d := pg_get_functiondef('public.propiedades_hoja(text)'::regprocedure); antes := d;
  d := replace(d, 'left join public.equipo ev on ev.user_id::text = p.data->>''vendio'');',
                  'left join public.equipo ev on ev.user_id::text = p.data->>''vendio''
    where p.espacio = public.espacio_hdez());');
  if d = antes then raise exception 'propiedades_hoja: no se encontró el final de la consulta'; end if;
  execute d;
end $$;
drop function if exists public.reclamos(text);

-- Página hernandezinmobiliaria.com: solo propiedades de Hernández.
create or replace function public.propiedades_web()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'titulo', data->>'titulo', 'tipo', data->>'tipo', 'operacion', data->>'operacion',
      'precio', data->'precio', 'colonia', data->>'colonia', 'ciudad', data->>'ciudad',
      'recamaras', data->'recamaras', 'banos', data->'banos', 'mediosBanos', data->'mediosBanos',
      'estacionamientos', data->'estacionamientos', 'm2Construccion', data->'m2Construccion',
      'm2Terreno', data->'m2Terreno', 'medidasTerreno', data->>'medidasTerreno',
      'descripcion', data->>'descripcion', 'fotos', data->'fotos',
      'desarrollo', data->'desarrollo', 'precioHasta', data->'precioHasta', 'recamarasHasta', data->'recamarasHasta',
      'banosHasta', data->'banosHasta', 'mediosBanosHasta', data->'mediosBanosHasta', 'estacionamientosHasta', data->'estacionamientosHasta',
      'm2ConstruccionHasta', data->'m2ConstruccionHasta', 'm2TerrenoHasta', data->'m2TerrenoHasta'
    ) order by created_at desc), '[]'::jsonb)
    from public.propiedades
    where espacio = public.espacio_hdez()
      and data->'publicarWeb' = 'true'::jsonb
      and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')
      and jsonb_typeof(data->'fotos') = 'array' and jsonb_array_length(data->'fotos') > 0
      and id not like 'web\_%')
    ||
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'titulo', data->>'titulo', 'tipo', data->>'tipo', 'operacion', data->>'operacion',
      'precio', data->'precio', 'colonia', data->>'colonia', 'ciudad', data->>'ciudad',
      'recamaras', data->'recamaras', 'banos', data->'banos', 'mediosBanos', data->'mediosBanos',
      'estacionamientos', data->'estacionamientos', 'm2Construccion', data->'m2Construccion',
      'm2Terreno', data->'m2Terreno', 'medidasTerreno', data->>'medidasTerreno',
      'descripcion', data->>'descripcion', 'fotos', data->'fotos',
      'desarrollo', data->'desarrollo', 'precioHasta', data->'precioHasta', 'recamarasHasta', data->'recamarasHasta',
      'banosHasta', data->'banosHasta', 'mediosBanosHasta', data->'mediosBanosHasta', 'estacionamientosHasta', data->'estacionamientosHasta',
      'm2ConstruccionHasta', data->'m2ConstruccionHasta', 'm2TerrenoHasta', data->'m2TerrenoHasta',
      'ocultar', not (coalesce(data->'publicarWeb' = 'true'::jsonb, false)
                      and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')))), '[]'::jsonb)
    from public.propiedades
    where espacio = public.espacio_hdez() and id like 'web\_%')
$$;
revoke all on function public.propiedades_web() from public;
grant execute on function public.propiedades_web() to anon, authenticated;

-- ---------- 5. Fotos y documentos: el líder solo toca los de su espacio ----------
-- Un archivo es del espacio de quien lo subió; los que subió alguien que ya no está en ningún equipo son de Hernández.
create or replace function public.archivo_de_mi_espacio(dueno_archivo text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select case
    when exists (select 1 from public.equipo q where q.user_id::text = dueno_archivo)
      then exists (select 1 from public.equipo q where q.user_id::text = dueno_archivo and q.espacio = public.mi_espacio())
    else public.mi_espacio() = public.espacio_hdez()
  end
$$;

drop policy if exists "fotos cambiar" on storage.objects;
create policy "fotos cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and ((public.es_admin() and public.archivo_de_mi_espacio(owner_id))
                                  or (public.ve_propiedades() and owner_id = auth.uid()::text)));
drop policy if exists "fotos borrar" on storage.objects;
create policy "fotos borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and ((public.es_admin() and public.archivo_de_mi_espacio(owner_id))
                                  or (public.ve_propiedades() and owner_id = auth.uid()::text)));
drop policy if exists "docs ver" on storage.objects;
create policy "docs ver" on storage.objects for select to authenticated
  using (bucket_id = 'documentos' and public.es_del_equipo() and (
    owner_id = auth.uid()::text
    or (public.es_admin() and (public.archivo_de_mi_espacio(owner_id) or exists (select 1 from public.archivos a where a.id = storage.objects.name)))
    or exists (select 1 from public.archivos a where a.id = storage.objects.name and a.asesor = auth.uid())));
drop policy if exists "docs cambiar" on storage.objects;
create policy "docs cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'documentos' and public.es_del_equipo() and (
    owner_id = auth.uid()::text or (public.es_admin() and public.archivo_de_mi_espacio(owner_id))));
drop policy if exists "docs borrar" on storage.objects;
create policy "docs borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'documentos' and public.es_del_equipo() and (
    owner_id = auth.uid()::text
    or (public.es_admin() and (public.archivo_de_mi_espacio(owner_id) or exists (select 1 from public.archivos a where a.id = storage.objects.name)))
    or exists (select 1 from public.archivos a where a.id = storage.objects.name and a.asesor = auth.uid())));

-- ---------- 6. Conexiones propias de cada cliente (Meta y Google) ----------
-- Cada cliente conecta SU Meta (token de su propio usuario del sistema) y SU Google Ads (su clave) desde su CRM.
-- Diego no recibe acceso a sus cuentas. Esta tabla no la lee nadie desde la página (ni el cliente ni la master):
-- solo las funciones del servidor, que nunca regresan el token.
create table if not exists public.conexiones (
  espacio uuid primary key references public.espacios(id) on delete cascade,
  meta_token text,
  meta_nombre text,
  meta_paginas jsonb not null default '[]'::jsonb,
  meta_cuentas jsonb not null default '[]'::jsonb,
  meta_revisado timestamptz,
  meta_error text,
  google_clave text unique,
  actualizado timestamptz not null default now()
);
alter table public.conexiones enable row level security;
revoke all on public.conexiones from anon, authenticated;

-- Reloj: cada 5 minutos se traen los leads nuevos de las páginas de los clientes conectados.
insert into public.claves (id, valor) values ('clientes', encode(extensions.gen_random_bytes(20), 'hex'))
  on conflict (id) do nothing;
create extension if not exists pg_cron;
create extension if not exists pg_net;
do $$ begin perform cron.unschedule('leads-clientes'); exception when others then null; end $$;
select cron.schedule('leads-clientes', '*/5 * * * *', $cron$
  select net.http_post(
    url := 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/meta-leads',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select valor from public.claves where id = 'clientes')),
    body := '{"accion":"clientes"}'::jsonb,
    timeout_milliseconds := 120000
  );
$cron$);

-- ---------- 7. Pantalla "Clientes del CRM" (solo la cuenta master) ----------
-- Solo nombres, plan y usuarios de cada espacio; nunca sus clientes.
create or replace function public.espacios_resumen()
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
begin
  if not public.es_dueno() then raise exception 'Solo la cuenta master.' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object(
      'id', s.id, 'nombre', s.nombre, 'plan', s.plan, 'max_usuarios', s.max_usuarios, 'activo', s.activo,
      'contacto', s.contacto, 'notas', s.notas, 'creado', s.created_at,
      -- Solo si ya conectó (sí/no), nunca sus cuentas ni sus tokens.
      'meta', exists (select 1 from public.conexiones c where c.espacio = s.id and c.meta_token is not null),
      'google', exists (select 1 from public.conexiones c where c.espacio = s.id and c.google_clave is not null),
      'usuarios', (select coalesce(jsonb_agg(jsonb_build_object('user_id', e.user_id, 'nombre', e.nombre, 'email', e.email,
                     'celular', e.celular, 'rol', e.rol) order by e.rol, e.created_at), '[]'::jsonb)
                   from public.equipo e where e.espacio = s.id)
    ) order by s.created_at), '[]'::jsonb)
    from public.espacios s where s.id <> public.espacio_hdez());
end $$;
revoke all on function public.espacios_resumen() from public, anon;
grant execute on function public.espacios_resumen() to authenticated;

commit;

-- Revisión: todo lo de hoy quedó en Hernández.
select 'equipo' as tabla, count(*) filter (where espacio = public.espacio_hdez()) as en_hernandez, count(*) as total from public.equipo
union all select 'leads', count(*) filter (where espacio = public.espacio_hdez()), count(*) from public.leads
union all select 'propiedades', count(*) filter (where espacio = public.espacio_hdez()), count(*) from public.propiedades
union all select 'ajustes', count(*) filter (where espacio = public.espacio_hdez()), count(*) from public.ajustes
union all select 'web', jsonb_array_length(public.propiedades_web()), jsonb_array_length(public.propiedades_web());
