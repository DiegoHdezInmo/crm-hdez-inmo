-- Fase 3c · El celular cuenta con sus 10 dígitos.
-- Se quita la lada del país (52 o 521) o el "1" que a veces agrega Meta (+1 33…).
-- Correr en Supabase → SQL Editor después de fase3b-vigencia.sql. Se puede volver a correr.

create or replace function public.tel_mx(t text)
returns text
language sql immutable
as $$
  select case when d ~ '^(521?|1)[0-9]{10}$' then right(d, 10) else d end
  from (select regexp_replace(coalesce(t, ''), '[^0-9]', '', 'g') as d) x
$$;

-- Leads que ahora sí tienen un celular válido.
create temp table if not exists _diez (id text primary key, antes text);
truncate _diez;

do $f$
begin
  insert into _diez
  select id, data->>'telefono' from public.leads
   where registro_valido_en is null
     and public.tel_mx(data->>'telefono') is distinct from coalesce(telefono_norm, '');

  -- Se guardan los 10 dígitos si es de México; un +1 de otra zona se queda completo para que WhatsApp marque bien.
  update public.leads l set data = jsonb_set(
      case when regexp_replace(z.antes, '[^0-9]', '', 'g') ~ '^(521?[0-9]{10}|133[0-9]{8})$'
           then jsonb_set(l.data, '{telefono}', to_jsonb(right(regexp_replace(z.antes, '[^0-9]', '', 'g'), 10)))
           else l.data end,
      '{actividades}',
      jsonb_build_array(jsonb_build_object(
        'id', 'a_tel10_' || l.id, 'tipo', 'nota',
        'texto', 'El celular ahora cuenta con sus 10 dígitos (venía como ' || z.antes || ').',
        'fecha', to_char(now() at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')))
      || coalesce(l.data->'actividades', '[]'::jsonb))
    from _diez z
   where z.id = l.id and not (coalesce(l.data->'actividades', '[]'::jsonb) @> jsonb_build_array(jsonb_build_object('id', 'a_tel10_' || l.id)));

  -- El registro cuenta desde que se dio de alta el lead (formulario de Meta, fecha de ABIÉ o captura).
  alter table public.leads disable trigger sellar_registro;
  update public.leads l set registro_valido_en = least(now(), (l.data->>'creado')::timestamptz), registrado_por = l.asesor
   where l.id in (select id from _diez) and l.registro_valido_en is not null;
  alter table public.leads enable trigger sellar_registro;
  -- Recalcula duplicados y vigencia.
  update public.leads set data = data where id in (select id from _diez);
end $f$;

select l.data->>'nombre' as nombre, z.antes, l.data->>'telefono' as ahora, l.telefono_norm,
       left(l.registro_valido_en::text, 10) as registrado, l.data->'duplicado'->>'asesorNombre' as duplicado_de
  from _diez z join public.leads l on l.id = z.id
 order by 1;
