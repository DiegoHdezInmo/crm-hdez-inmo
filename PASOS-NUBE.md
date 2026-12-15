# Pasar el CRM a la nube · lo que haces tú

## 1. Crear la cuenta y el proyecto (5 min)
1. Entra a **supabase.com** → **Start your project** → regístrate con tu correo (o GitHub).
2. **New project**:
   - Nombre: `crm-hdez-inmo`
   - Database password: usa el botón para generarla y **guárdala en tus notas**. No me la mandes.
   - Region: la más cercana a México que aparezca (East US o West US).
3. Espera 1–2 minutos a que el proyecto termine de crearse.

## 2. Crear tu usuario para entrar al CRM
1. Menú izquierdo → **Authentication** → **Users** → **Add user** → **Create new user**.
2. Pon tu correo y la contraseña con la que vas a entrar al CRM. Marca **Auto Confirm User**.

## 3. Cerrar el registro público (seguridad)
1. **Authentication** → **Sign In / Providers** (en algunas versiones: *Settings*).
2. Desactiva **Allow new users to sign up** y guarda.
   Así nadie puede crearse una cuenta; los usuarios los agregas tú.

## 4. Crear las tablas
1. Menú izquierdo → **SQL Editor** → **New query**.
2. Abre el archivo `supabase/esquema.sql` de esta carpeta, copia **todo** y pégalo.
3. Botón **Run**. Abajo debe aparecer tu correo con rol `admin`.

## 5. Mándame dos datos
En **Project Settings** → **API Keys** / **Data API** (o el botón **Connect** arriba):
- **Project URL** — se ve así: `https://abcdefgh.supabase.co`
- La llave **anon public** o **publishable** (empieza con `eyJ…` o `sb_publishable_…`)

> ⚠️ **Nunca** compartas la llave **service_role** o **secret**: esa da acceso total.
> La llave *anon/publishable* sí es seguro ponerla en la página: sin tu usuario y contraseña no deja ver nada.
