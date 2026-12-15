# Gasto en publicidad automático (Meta Ads y Google Ads)

Cada propiedad tiene una tarjeta **Publicidad**. Ahí ligas sus campañas (botón **Ligar campañas**) y el CRM muestra:
- cuánto se lleva gastado, por campaña y por semana;
- el presupuesto de publicidad (20% de la comisión, o sea 1% del precio si cobras 5%);
- cuánto queda, o por cuánto se pasó.

El gasto se actualiza solo **cada lunes a las 7:00 a. m.** También puedes tocar **Actualizar gasto** cuando quieras (solo el administrador).

## Permiso de Meta (hecho el 11 dic 2026)

Al usuario del sistema **CRM Leads** se le asignaron, con "Ver rendimiento", tres cuentas: HERNANDEZ INMOBILIARIA, DIEGO ABIE y RUBEN HDEZ. Bastó con el token que ya tenía; no hizo falta uno nuevo.

- **Cuenta de Miguel** ("Hernandez Inmobiliaria Miguel Quintero Asesor", 1128059346186595): conectada el 11 dic 2026. Desde el portafolio "Miguel Quintero Asesor" se compartió como socio con Hernández Inmobiliaria (111971998055382, "Ver rendimiento") y luego se asignó a CRM Leads con "Ver rendimiento". En el CRM está asignada a Miguel.
- **Si Meta algún día pide un token aparte**, se guarda en Supabase Secrets como `META_ADS_TOKEN`. La función lo usa antes que el de leads.

## Script de Google Ads (instalado el 11 dic 2026)

El script "Gasto al CRM" está en la cuenta 840-526-2329, autorizado con diegoinmo23@gmail.com y programado cada lunes de 6 a 7 a. m. Si hubiera que reinstalarlo:

1. Entra a Google Ads (cuenta 840-526-2329) → **Herramientas** → **Acciones masivas** → **Secuencias de comandos** → botón **+** → **Nueva secuencia de comandos**.
2. Nómbralo "Gasto al CRM".
3. Borra lo que trae y pega el contenido de `publicidad/script-google-ads.js`, que ya trae la clave.
4. Toca **Autorizar** y acepta con tu cuenta de Google.
5. Toca **Ejecutar**. En el registro debe decir `CRM respondió 200`.
6. Guarda y, en **Frecuencia**, elige **Semanal · lunes · 6:00**.

## Cómo funciona por dentro

- Función de Supabase `publicidad`, publicada con Verify JWT apagado. Hace dos cosas:
  - `sincronizar`: lee de Meta las campañas y el gasto semanal (`time_increment=7`, últimos 2 años) de las 4 cuentas en `CUENTAS_META`.
  - `google`: recibe lo que manda el script de Google Ads.
- Tablas:
  - `campanas`: id `meta:<id>` o `google:<id>`, con su gasto total.
  - `gasto_semanal`: gasto por campaña y por semana (lunes).
  - Solo la función escribe. Lee el equipo que ve propiedades.
- El reloj semanal es `cron` `publicidad-semanal` (lunes 13:00 UTC). La clave está en `claves` con id `publicidad`; la usan el reloj y el script.
- Las campañas ligadas se guardan en la propiedad como `data.campanas`.
- SQL: `supabase/fase3k-publicidad.sql`.
