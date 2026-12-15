# Conectar Google Ads al CRM

## 1. Guardar la clave en Supabase (una sola vez)
Supabase → Edge Functions → **Secrets** → **Add new secret**
- Name: `GOOGLE_ADS_KEY`
- Value: `EkvuMncwVNAWMC25GnyetqsnAVubUL14`

## 2. Pegar la dirección y la clave en Google Ads (en cada formulario de clientes potenciales)
Google Ads → **Recursos** (Assets) → **Formularios de clientes potenciales** → abre el formulario →
**Entrega de clientes potenciales** → **Integración de webhook**
- URL del webhook: `https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/google-leads`
- Clave: `EkvuMncwVNAWMC25GnyetqsnAVubUL14` (la misma de arriba)
- Pulsa **Enviar datos de prueba**: debe salir que la prueba fue correcta (la prueba no crea un lead en el CRM).
- Guarda el formulario.

## Qué pasa después
- Cada lead del formulario del anuncio entra solo al CRM con origen **Google Ads**, asignado a Diego (asesor).
- Los formularios de la página web (contacto y "me interesa esta propiedad") también entran al CRM:
  con origen **Google Ads** si la persona llegó por un anuncio de Google, o **Página web** si no.
- Quien elige "Vender mi propiedad" y el formulario "Vende o renta" siguen llegando solo por correo.
- Esta clave es privada: no la compartas. Si se filtra, cambia el secreto en Supabase y en Google Ads.
