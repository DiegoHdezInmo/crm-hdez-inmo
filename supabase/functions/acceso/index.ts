// CRM Hernández Inmobiliaria · función "acceso"
// Permite entrar al CRM con el celular en lugar del correo.
// Recibe celular y contraseña, busca la cuenta de ese celular (tabla equipo) y entra con su correo.
// Nunca regresa el correo: solo la sesión, y solo si la contraseña es correcta.
// También manda el enlace para crear contraseña nueva a quien escribe su celular (sin decir si existe).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, "Content-Type": "application/json" } });
const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));
const opciones = { auth: { persistSession: false, autoRefreshToken: false } };
const APP = "https://app.hernandezinmobiliaria.com/";
// Clientes del CRM: entran por crmyinmobiliario.com; el enlace para cambiar contraseña regresa a donde lo pidieron.
const APPS = [APP, "https://crmyinmobiliario.com/", "https://www.crmyinmobiliario.com/"];
const INCORRECTO = "Celular o contraseña incorrectos.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return responder({ error: "Método no permitido." }, 405);
  try {
    const b = await req.json();
    const accion = String(b.accion || "entrar");
    const celular = String(b.celular || "").replace(/\D/g, "").slice(-10);
    if (celular.length !== 10) return responder({ error: "Escribe tu celular a 10 dígitos." }, 400);

    const url = Deno.env.get("SUPABASE_URL")!;
    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opciones);
    const publico = createClient(url, Deno.env.get("SUPABASE_ANON_KEY") || req.headers.get("apikey") || "", opciones);

    const { data: m } = await admin.from("equipo").select("user_id,email").eq("celular", celular).maybeSingle();
    let email = m?.email || "";
    if (m && !email) {
      const { data: u } = await admin.auth.admin.getUserById(m.user_id);
      email = u?.user?.email || "";
    }

    if (accion === "recuperar") {
      const destino = String(b.redirectTo || "");
      if (email) await publico.auth.resetPasswordForEmail(email, { redirectTo: APPS.some((u) => destino.startsWith(u)) ? destino : APP });
      return responder({ ok: true });
    }

    const password = String(b.password || "");
    if (!email || !password) { await esperar(900); return responder({ error: INCORRECTO }, 400); }
    const { data, error } = await publico.auth.signInWithPassword({ email, password });
    if (error || !data.session) {
      await esperar(900);
      const msg = !error || /invalid/i.test(error.message) ? INCORRECTO : /banned/i.test(error.message) ? "Esta cuenta está desactivada." : error.message;
      return responder({ error: msg }, 400);
    }
    return responder({ ok: true, session: { access_token: data.session.access_token, refresh_token: data.session.refresh_token } });
  } catch (e) {
    return responder({ error: String((e as Error)?.message || e) }, 500);
  }
});
