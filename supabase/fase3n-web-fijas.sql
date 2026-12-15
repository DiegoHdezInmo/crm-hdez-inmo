-- Fase 3n (12 dic 2026): las 7 propiedades fijas de hernandezinmobiliaria.com (ids web_1 … web_7,
-- iguales a los id 1 … 7 de la página) quedan ligadas a la casilla "Publicar en hernandezinmobiliaria.com".
-- propiedades_web() ahora también avisa cuáles de esas 7 se deben quitar de la página:
-- { "id": "web_3", "ocultar": true } si no está marcada o está Vendida, Rentada o Pausada.
-- (12 dic, después) También manda su precio y su descripción del CRM, que la página usa en lugar de los suyos.
create or replace function public.propiedades_web()
returns jsonb
language sql stable security definer set search_path = public
as $$
  select
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'titulo', data->>'titulo', 'tipo', data->>'tipo', 'operacion', data->>'operacion',
      'precio', data->'precio', 'colonia', data->>'colonia', 'ciudad', data->>'ciudad',
      'recamaras', data->'recamaras', 'banos', data->'banos', 'm2Construccion', data->'m2Construccion',
      'm2Terreno', data->'m2Terreno', 'descripcion', data->>'descripcion', 'fotos', data->'fotos'
    ) order by created_at desc), '[]'::jsonb)
    from public.propiedades
    where data->'publicarWeb' = 'true'::jsonb
      and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')
      and jsonb_typeof(data->'fotos') = 'array' and jsonb_array_length(data->'fotos') > 0
      and id not like 'web\_%')
    ||
    (select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'precio', data->'precio', 'descripcion', data->>'descripcion',
      'ocultar', not (coalesce(data->'publicarWeb' = 'true'::jsonb, false)
                      and coalesce(data->>'estatus', 'Disponible') in ('Disponible', 'Apartada')))), '[]'::jsonb)
    from public.propiedades
    where id like 'web\_%')
$$;
revoke all on function public.propiedades_web() from public;
grant execute on function public.propiedades_web() to anon, authenticated;

-- Hoy las 7 están en la página: se marcan como publicadas.
update public.propiedades set data = data || '{"publicarWeb": true}'::jsonb
  where id like 'web\_%' and coalesce(data->'publicarWeb', 'false'::jsonb) <> 'true'::jsonb;

select id, data->>'titulo' titulo, data->'publicarWeb' web from public.propiedades where id like 'web\_%' order by id;
