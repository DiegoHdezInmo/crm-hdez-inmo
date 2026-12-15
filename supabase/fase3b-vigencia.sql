-- ============================================================
-- CRM Hernández Inmobiliaria · fase 3b: segundo celular y vigencia de 3 meses
-- Corre esto DESPUÉS de fase3.sql (SQL Editor → New query → pega todo → Run).
-- Se puede correr varias veces sin romper nada.
--
-- Reglas:
--  · Cada cliente puede tener dos celulares. Cualquiera de los dos sirve para detectar duplicados.
--  · El celular principal es el que cuenta para el registro (nombre y apellido + celular principal).
--    El otro celular aparta al cliente desde que se agrega, no desde antes.
--  · Un registro está vigente 3 meses desde su fecha y hora. Mientras esté vigente, el cliente es
--    de quien lo registró primero. Al vencer, pasa al siguiente registro que siga vigente;
--    si no hay ninguno, queda libre y el siguiente que lo registre se lo queda.
--  · Vencer no borra ni reasigna nada: el lead se queda con su asesor.
-- ============================================================

-- ---------- Columnas ----------
alter table public.leads add column if not exists telefono2_norm text;
alter table public.leads add column if not exists telefono2_en timestamptz;
create index if not exists leads_telefono2_norm_idx on public.leads (telefono2_norm);

-- ---------- El asesor de un lead solo cambia cuando alguien lo cambia ----------
-- Igual que en fase 3, pero al ACTUALIZAR, si no cambió el asesor escrito en el lead, se conserva
-- el que ya tenía (también para el administrador y para Meta). Así, cuando el servidor recalcula
-- duplicados y vigencias de otros leads, nunca les cambia el asesor.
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
    if tg_op = 'UPDATE' and (new.data->>'asesor') is not distinct from (old.data->>'asesor') then a := old.asesor;
    -- El administrador asigna; un asesor solo puede tener leads suyos.
    elsif admin or auth.uid() is null then a := public.a_uuid(new.data->>'asesor');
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

-- ---------- Quién tiene apartado un celular ----------
-- Todos los registros válidos que incluyen ese celular, con desde cuándo lo apartan y hasta cuándo.
create or replace function public.reclamos(p text)
returns table(r_id text, r_desde timestamptz, r_vence timestamptz, r_asesor uuid)
language sql stable security definer set search_path = public
as $$
  select l.id,
    case when l.telefono_norm = p then l.registro_valido_en else greatest(l.registro_valido_en, l.telefono2_en) end,
    l.registro_valido_en + interval '3 months',
    l.asesor
  from public.leads l
  where p is not null and l.registro_valido_en is not null and (l.telefono_norm = p or l.telefono2_norm = p)
$$;
revoke execute on function public.reclamos(text) from public, anon, authenticated;

-- ---------- Sello de registro (reemplaza el de fase 3) ----------
create or replace function public.sellar_registro()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  tel text := public.tel_mx(new.data->>'telefono');
  tel2 text := public.tel_mx(new.data->>'telefono2');
  nombre_ok boolean := public.nombre_valido(new.data->>'nombre');
  cel_ok boolean := public.celular_valido(tel);
  falta text[] := '{}';
  prev jsonb;
begin
  new.telefono_norm := nullif(tel, '');
  new.telefono2_norm := case when public.celular_valido(tel2) and tel2 is distinct from tel then tel2 end;
  if tg_op = 'INSERT' then
    new.registro_valido_en := null;
    new.registrado_por := null;
    new.telefono2_en := case when new.telefono2_norm is not null then now() end;
  else
    new.registro_valido_en := old.registro_valido_en;
    new.registrado_por := old.registrado_por;
    new.telefono2_en := old.telefono2_en;
    if new.telefono_norm is distinct from old.telefono_norm then
      new.registro_valido_en := null;
      new.registrado_por := null;
    end if;
    if new.telefono2_norm is distinct from old.telefono2_norm then
      new.telefono2_en := case when new.telefono2_norm is not null then now() end;
    end if;
  end if;
  if new.registro_valido_en is null and nombre_ok and cel_ok then
    new.registro_valido_en := now();
    -- Los leads que llegan de Meta (los guarda el servidor) cuentan desde que el cliente llenó el formulario.
    if tg_op = 'INSERT' and auth.uid() is null and new.data ? 'meta' then
      begin
        new.registro_valido_en := least(now(), (new.data->>'creado')::timestamptz);
      exception when others then null;
      end;
    end if;
    new.registrado_por := new.asesor;
  end if;

  if not nombre_ok then falta := array_append(falta, 'nombre y apellido'); end if;
  if not cel_ok then falta := array_append(falta, 'celular a 10 dígitos'); end if;

  -- Registros anteriores de cualquiera de sus celulares que siguen vigentes, del más antiguo al más nuevo.
  -- El primero es quien tiene al cliente hoy; cuando vence, lo tiene el siguiente.
  select coalesce(jsonb_agg(jsonb_build_object('leadId', x.r_id, 'desde', x.r_desde, 'vence', x.r_vence,
           'asesor', x.r_asesor, 'asesorNombre', public.nombre_de(x.r_asesor)) order by x.r_desde, x.r_id), '[]'::jsonb)
    into prev
  from (
    select distinct on (c.r_id) c.*
    from (values
      (case when cel_ok then new.telefono_norm end, new.registro_valido_en),
      (new.telefono2_norm, case when new.registro_valido_en is not null then greatest(new.registro_valido_en, new.telefono2_en) end)
    ) as ph(tel, yo_desde)
    cross join lateral public.reclamos(ph.tel) c
    where ph.tel is not null and c.r_id <> new.id and c.r_vence > now()
      and (ph.yo_desde is null or (c.r_desde, c.r_id) < (ph.yo_desde, new.id))
    order by c.r_id, c.r_desde
  ) x;

  new.data := (new.data - 'registro' - 'duplicado' - 'previos') || jsonb_build_object('registro', jsonb_build_object(
    'fecha', new.registro_valido_en,
    'vence', new.registro_valido_en + interval '3 months',
    'por', new.registrado_por,
    'porNombre', case when new.registro_valido_en is null then null else public.nombre_de(new.registrado_por) end,
    'valido', new.registro_valido_en is not null,
    'falta', to_jsonb(falta)));
  if jsonb_array_length(prev) > 0 then
    new.data := new.data || jsonb_build_object('previos', prev, 'duplicado', prev->0);
  end if;
  return new;
end $$;

-- Si cambia quién tiene apartado un celular, se actualizan las leyendas de los demás leads con ese celular.
create or replace function public.refrescar_duplicados()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  tels text[] := '{}';
  yo text;
begin
  if tg_op = 'DELETE' then
    yo := old.id;
    tels := array[old.telefono_norm, old.telefono2_norm];
  elsif tg_op = 'INSERT' then
    yo := new.id;
    tels := array[new.telefono_norm, new.telefono2_norm];
  else
    yo := new.id;
    if old.telefono_norm is distinct from new.telefono_norm or old.telefono2_norm is distinct from new.telefono2_norm
       or old.registro_valido_en is distinct from new.registro_valido_en or old.telefono2_en is distinct from new.telefono2_en
       or old.asesor is distinct from new.asesor then
      tels := array[old.telefono_norm, old.telefono2_norm, new.telefono_norm, new.telefono2_norm];
    end if;
  end if;
  tels := array_remove(tels, null);
  if coalesce(array_length(tels, 1), 0) > 0 then
    update public.leads set data = data
    where (telefono_norm = any(tels) or telefono2_norm = any(tels)) and id <> yo;
  end if;
  return null;
end $$;

drop trigger if exists sellar_registro on public.leads;
create trigger sellar_registro before insert or update on public.leads
  for each row execute procedure public.sellar_registro();
drop trigger if exists refrescar_duplicados on public.leads;
create trigger refrescar_duplicados after insert or update or delete on public.leads
  for each row execute procedure public.refrescar_duplicados();

-- Escribe la vigencia y las leyendas en lo que ya existe.
update public.leads set data = data;

-- ---------- Revisión al capturar ----------
-- Responde quién tiene apartado ese celular hoy y hasta cuándo. Si nadie lo tiene vigente,
-- dice quién lo tuvo por última vez (vencido = true). No muestra datos del cliente.
create or replace function public.lead_registrado(tel text, excluir text default null)
returns jsonb
language plpgsql stable security definer set search_path = public
as $$
declare
  t text := public.tel_mx(tel);
  r record;
begin
  if not public.es_del_equipo() or not public.celular_valido(t) then return null; end if;
  select c.r_id, c.r_desde, c.r_vence, c.r_asesor into r
  from public.reclamos(t) c
  where c.r_id is distinct from excluir
  order by (c.r_vence > now()) desc,
    case when c.r_vence > now() then c.r_desde end asc,
    c.r_vence desc, c.r_id
  limit 1;
  if not found then return null; end if;
  return jsonb_build_object('leadId', r.r_id, 'desde', r.r_desde, 'vence', r.r_vence, 'vencido', r.r_vence <= now(),
    'asesor', r.r_asesor, 'asesorNombre', public.nombre_de(r.r_asesor), 'mio', r.r_asesor is not distinct from auth.uid());
end $$;
revoke execute on function public.lead_registrado(text, text) from public, anon;
grant execute on function public.lead_registrado(text, text) to authenticated;

-- Resumen
select count(*) as leads,
  count(*) filter (where registro_valido_en is not null) as registrados,
  count(*) filter (where registro_valido_en + interval '3 months' > now()) as vigentes,
  count(*) filter (where data ? 'duplicado') as duplicados,
  count(*) filter (where telefono2_norm is not null) as con_dos_celulares
from public.leads;
