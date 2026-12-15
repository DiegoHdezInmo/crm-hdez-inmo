-- ============================================================
-- CRM Hernández Inmobiliaria · fase 3: registro de clientes (quién llegó primero)
-- Corre esto DESPUÉS de fase2.sql (SQL Editor → New query → pega todo → Run).
-- Se puede correr varias veces sin romper nada.
--
-- Reglas:
--  · Cada lead guarda la fecha y hora de su registro. La pone el servidor, no la computadora
--    del asesor, y nadie la puede cambiar.
--  · Un registro solo cuenta (aparta al cliente) si tiene nombre y apellido y un celular
--    de 10 dígitos. El correo es opcional. Si se registra incompleto, cuenta desde que se completa.
--  · Si después se cambia el celular, cuenta como un registro nuevo (con la hora de ese cambio).
--  · Se puede volver a registrar un cliente que ya existe, pero queda marcado como duplicado
--    con la leyenda de desde cuándo está registrado y quién lo atiende.
--    El cliente es de quien lo registró primero.
-- ============================================================

-- ---------- Validaciones ----------
-- Celular a 10 dígitos (quita +52 y 521).
create or replace function public.tel_mx(t text)
returns text
language sql immutable
as $$
  select case when d ~ '^521[0-9]{10}$' or d ~ '^52[0-9]{10}$' then right(d, 10) else d end
  from (select regexp_replace(coalesce(t, ''), '[^0-9]', '', 'g') as d) x
$$;

-- En México ningún número empieza con 0 o 1; tampoco vale 3333333333.
create or replace function public.celular_valido(t text)
returns boolean
language sql immutable
as $$ select coalesce(t, '') ~ '^[2-9][0-9]{9}$' and coalesce(t, '') !~ '^(.)\1{9}$' $$;

-- Nombre y apellido: al menos dos palabras con dos letras o más.
create or replace function public.nombre_valido(n text)
returns boolean
language sql immutable
as $$
  select count(*) >= 2
  from regexp_split_to_table(btrim(coalesce(n, '')), '\s+') w
  where length(regexp_replace(w, '[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ]', '', 'g')) >= 2
$$;

-- Nombre de un asesor para las leyendas (solo lo usan las funciones de abajo).
create or replace function public.nombre_de(u uuid)
returns text
language sql stable security definer set search_path = public
as $$
  select case when u is null then 'la oficina (sin asignar)'
    else coalesce((select nullif(btrim(e.nombre), '') from public.equipo e where e.user_id = u), 'otro asesor') end
$$;
revoke execute on function public.nombre_de(uuid) from public, anon, authenticated;

-- ---------- Columnas ----------
alter table public.leads add column if not exists telefono_norm text;
alter table public.leads add column if not exists registro_valido_en timestamptz;
alter table public.leads add column if not exists registrado_por uuid references auth.users(id) on delete set null;
create index if not exists leads_telefono_norm_idx on public.leads (telefono_norm);

-- ---------- El asesor de un lead no cambia por accidente ----------
-- Igual que en fase 2, pero al ACTUALIZAR, un asesor conserva el asesor que ya tenía el lead
-- (la regla de permisos ya le impide tocar leads ajenos). Así el servidor puede recalcular
-- las leyendas de duplicado de otros leads sin cambiarles el asesor.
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
    elsif tg_op = 'UPDATE' then a := old.asesor;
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

-- ---------- Sello de registro ----------
-- Corre después de fijar_asesor (los disparadores van en orden alfabético).
create or replace function public.sellar_registro()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  tel text := public.tel_mx(new.data->>'telefono');
  nombre_ok boolean := public.nombre_valido(new.data->>'nombre');
  cel_ok boolean := public.celular_valido(tel);
  falta text[] := '{}';
  p record;
  hay_primero boolean := false;
begin
  new.telefono_norm := nullif(tel, '');
  if tg_op = 'INSERT' then
    new.registro_valido_en := null;
    new.registrado_por := null;
  else
    new.registro_valido_en := old.registro_valido_en;
    new.registrado_por := old.registrado_por;
    if new.telefono_norm is distinct from old.telefono_norm then
      new.registro_valido_en := null;
      new.registrado_por := null;
    end if;
  end if;
  if new.registro_valido_en is null and nombre_ok and cel_ok then
    new.registro_valido_en := now();
    new.registrado_por := new.asesor;
  end if;

  if not nombre_ok then falta := array_append(falta, 'nombre y apellido'); end if;
  if not cel_ok then falta := array_append(falta, 'celular a 10 dígitos'); end if;

  -- ¿Alguien más registró antes este celular?
  if cel_ok then
    select l.id, l.registro_valido_en, l.asesor into p
    from public.leads l
    where l.telefono_norm = new.telefono_norm and l.id <> new.id and l.registro_valido_en is not null
      and (new.registro_valido_en is null or (l.registro_valido_en, l.id) < (new.registro_valido_en, new.id))
    order by l.registro_valido_en, l.id
    limit 1;
    hay_primero := found;
  end if;

  new.data := (new.data - 'registro' - 'duplicado') || jsonb_build_object('registro', jsonb_build_object(
    'fecha', new.registro_valido_en,
    'por', new.registrado_por,
    'porNombre', case when new.registro_valido_en is null then null else public.nombre_de(new.registrado_por) end,
    'valido', new.registro_valido_en is not null,
    'falta', to_jsonb(falta)));
  if hay_primero then
    new.data := new.data || jsonb_build_object('duplicado', jsonb_build_object(
      'leadId', p.id, 'desde', p.registro_valido_en, 'asesor', p.asesor, 'asesorNombre', public.nombre_de(p.asesor)));
  end if;
  return new;
end $$;

-- Si cambia quién fue primero (alta, cambio de celular o borrado), se actualizan las leyendas
-- de los demás leads con ese celular.
create or replace function public.refrescar_duplicados()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  if tg_op <> 'INSERT' and old.telefono_norm is not null
     and (tg_op = 'DELETE' or old.telefono_norm is distinct from new.telefono_norm or old.registro_valido_en is distinct from new.registro_valido_en) then
    update public.leads set data = data where telefono_norm = old.telefono_norm and id <> old.id;
  end if;
  if tg_op <> 'DELETE' and new.telefono_norm is not null
     and (tg_op = 'INSERT' or old.telefono_norm is distinct from new.telefono_norm or old.registro_valido_en is distinct from new.registro_valido_en) then
    update public.leads set data = data where telefono_norm = new.telefono_norm and id <> new.id;
  end if;
  return null;
end $$;

-- ---------- Lo que ya existe ----------
-- Los leads que ya estaban cuentan desde que se dieron de alta en la nube.
update public.leads set
  telefono_norm = nullif(public.tel_mx(data->>'telefono'), ''),
  registro_valido_en = case when public.nombre_valido(data->>'nombre') and public.celular_valido(public.tel_mx(data->>'telefono')) then coalesce(registro_valido_en, created_at) end,
  registrado_por = case when public.nombre_valido(data->>'nombre') and public.celular_valido(public.tel_mx(data->>'telefono')) then coalesce(registrado_por, asesor) end
where registro_valido_en is null;

-- En cualquier cambio (no solo de "data"): así nadie puede escribir a mano la fecha de registro.
drop trigger if exists sellar_registro on public.leads;
create trigger sellar_registro before insert or update on public.leads
  for each row execute procedure public.sellar_registro();
drop trigger if exists refrescar_duplicados on public.leads;
create trigger refrescar_duplicados after insert or update or delete on public.leads
  for each row execute procedure public.refrescar_duplicados();

-- Escribe la fecha de registro y las leyendas en lo que ya existe.
update public.leads set data = data;

-- ---------- Revisión al capturar ----------
-- Mientras alguien escribe un celular, el CRM pregunta si ya está registrado.
-- Solo responde desde cuándo y quién lo atiende; no muestra datos del cliente.
create or replace function public.lead_registrado(tel text, excluir text default null)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  t text := public.tel_mx(tel);
  r record;
begin
  if not public.es_del_equipo() or not public.celular_valido(t) then return null; end if;
  select l.id, l.registro_valido_en, l.asesor into r
  from public.leads l
  where l.telefono_norm = t and l.registro_valido_en is not null and l.id is distinct from excluir
  order by l.registro_valido_en, l.id
  limit 1;
  if not found then return null; end if;
  return jsonb_build_object('leadId', r.id, 'desde', r.registro_valido_en, 'asesor', r.asesor,
    'asesorNombre', public.nombre_de(r.asesor), 'mio', r.asesor is not distinct from auth.uid());
end $$;
revoke execute on function public.lead_registrado(text, text) from public, anon;
grant execute on function public.lead_registrado(text, text) to authenticated;

-- Resumen
select count(*) as leads,
  count(*) filter (where registro_valido_en is not null) as registrados,
  count(*) filter (where data ? 'duplicado') as duplicados
from public.leads;
