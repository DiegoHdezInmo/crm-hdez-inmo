# Avisos de leads nuevos en el teléfono

## 1) Secreto en Supabase (solo una vez)
Supabase → Edge Functions → **Secrets** → Add new secret

- **Name:** `VAPID_PRIVATE`
- **Value:** la clave privada que Claude generó (se entregó aparte; no se guarda en este proyecto).

Si algún día se pierde, se generan claves nuevas: hay que cambiar la pública en `js/nube.js` y en la
función `avisos`, poner la privada nueva en el secreto, y volver a tocar "Activar avisos" en cada dispositivo.

## 2) En cada teléfono, tablet o computadora
1. En iPhone/iPad: abre el CRM **desde su ícono** (la app instalada).
2. Ajustes → **Avisos de leads nuevos** → **Activar avisos** → Permitir.
3. Toca **Mandar aviso de prueba** para comprobarlo.

Cada asesor recibe solo sus leads; el administrador recibe todos.
Al cerrar sesión, ese dispositivo deja de recibir avisos de esa cuenta.
