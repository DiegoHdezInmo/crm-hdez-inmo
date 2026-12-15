# Publicar propiedades en Facebook e Instagram desde el CRM

Publicación normal, no anuncio: no gasta dinero. El texto lo escribe Claude y siempre se revisa antes de publicar.

## A qué página va (según quién SUBIÓ la propiedad)

| La subió | Se publica en |
|---|---|
| Cuenta master | Hernández Inmobiliaria · @hernandez_inmobiliaria1 |
| Miguel | Miguel Quintero Asesor · @miguel_quintero_asesor |
| Rubén | Venta de inmuebles/casas Zapopan · @ventade_inmuebles_zapopan |
| Diego (cuenta de asesor) | Solo la cuenta master puede publicarla, en Hernández Inmobiliaria |

La página **Diego Hernández Asesor no se usa**: es solo para contenido orgánico.

## Lo que hace Diego (una sola vez)

### 1. Llave de Claude (HECHO el 15 dic 2026)
1. Crear cuenta en https://platform.claude.com y ponerle saldo. Es aparte de la suscripción de Claude.
2. Poner ahí mismo un límite de gasto mensual.
3. API Keys → crear una llave llamada `CRM redes`.
4. Pegarla en Supabase → Edge Functions → Secrets con el nombre `ANTHROPIC_API_KEY`.

### 2. Permiso de Meta para publicar
1. ~~En la app **CRM Hernández Inmobiliaria**: casos de uso de página y de Instagram, con `pages_manage_posts`, `instagram_basic` e `instagram_content_publish`.~~ Hecho el 15 dic 2026.
2. ~~Permiso de **Contenido** a **CRM Leads** en Hernández Inmobiliaria y Venta de inmuebles/casas Zapopan, y en sus dos Instagram.~~ Hecho el 15 dic 2026. A Diego Hernández Asesor no se le da.
   - **Falta Miguel**: Meta no dejó activarlo desde Hernández Inmobiliaria, ni en su página ni en su Instagram. Desde su propio portfolio comercial, Miguel tiene que compartir los dos con Hernández Inmobiliaria (socio, ID 111971998055382) con el permiso **Contenido**. Después se activa en CRM Leads.
   - Con el token nuevo, `estado` ya ve las tres páginas y sus tres Instagram (incluido el de Miguel), sin permisos faltantes. Publicar en las de Miguel no está probado.
3. (HECHO el 15 dic 2026) Generar un token nuevo para la app del CRM, sin vencimiento, con: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish` (y `business_management` / `ads_read` si Meta los pide).
4. Pegarlo en Supabase → Secrets como `META_PAGES_TOKEN`. El de leads (`META_SYSTEM_TOKEN`) no se toca.

## Orden para instalar
1. ~~`supabase/fase12-redes.sql` en el SQL Editor.~~ Hecho el 15 dic 2026.
2. ~~Función `redes` con **Verify JWT apagado**.~~ Hecho el 15 dic 2026.
3. ~~Los dos secretos.~~ Hechos el 15 dic 2026.
4. ~~Acción `estado` de la función: dice qué permisos faltan y a qué páginas llega.~~ Revisada el 15 dic 2026: no falta ninguno.
5. ~~Subir la v74.~~ Hecho el 15 dic 2026.
6. ~~Primera publicación real.~~ Casa Carrara, 15 dic 2026: pública en Facebook y publicada en Instagram.
7. Probar con Rubén (Venta de inmuebles/casas Zapopan).
8. Que Miguel comparta su página y su Instagram con permiso **Contenido**, y probar con su cuenta.

Opcional: quitar la edad mínima de @hernandez_inmobiliaria1 para que se vea sin iniciar sesión. En Instagram: perfil → Menú → Tipo de cuenta y herramientas → Otras → Edad mínima.
