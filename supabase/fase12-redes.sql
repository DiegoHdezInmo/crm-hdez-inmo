-- Fase 12 · Publicar propiedades en Facebook e Instagram desde el CRM (función "redes")
-- Aquí queda anotado qué se publicó, en qué página y con qué texto. Sirve para no publicar dos veces por accidente.
-- Solo la función la usa (llave secreta): nadie la lee ni la escribe desde la página.
-- Correr en Supabase → SQL Editor. Se puede volver a correr.

create table if not exists public.publicaciones_redes (
  id uuid primary key default gen_random_uuid(),
  espacio uuid not null,
  propiedad_id text not null,
  pagina_id text not null,
  pagina text not null default '',
  texto text not null default '',
  fotos int not null default 0,
  estado text not null default 'publicando' check (estado in ('publicando', 'publicado', 'parcial', 'error')),
  fb_id text,
  fb_url text,
  fb_error text,
  ig_id text,
  ig_url text,
  ig_error text,
  publicado_por uuid references auth.users(id) on delete set null,
  creado timestamptz not null default now(),
  terminado timestamptz
);
create index if not exists publicaciones_redes_propiedad on public.publicaciones_redes (propiedad_id, creado desc);
-- Una propiedad no se puede estar publicando dos veces al mismo tiempo (doble toque, dos dispositivos).
create unique index if not exists publicaciones_redes_en_curso on public.publicaciones_redes (propiedad_id) where estado = 'publicando';

alter table public.publicaciones_redes enable row level security;
revoke all on public.publicaciones_redes from anon, authenticated;

select (select relrowsecurity from pg_class where oid = 'public.publicaciones_redes'::regclass) as protegida,
       has_table_privilege('authenticated', 'public.publicaciones_redes', 'select') as asesores_leen,
       has_table_privilege('anon', 'public.publicaciones_redes', 'select') as publico_lee;
