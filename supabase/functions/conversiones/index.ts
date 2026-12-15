// CRM Hernández Inmobiliaria · función "conversiones"
// Avisa a las plataformas de anuncios cuando un lead llega a "Visita agendada", para que aprendan qué anuncios
// traen gente que de verdad visita (reemplaza a Zapier). La base anota los avisos en la tabla conversiones
// (ver supabase/fase10-conversiones.sql) y esta función los manda:
// · Meta: por la API de conversiones (Conversions API) al conjunto de datos de Hernández, con el id del lead de Meta.
//   Lo llama el reloj de la base cada 10 minutos (accion "enviar").
// · Google Ads: el script publicidad/script-conversiones-google.js pide los pendientes ("google_pendientes"),
//   los sube dentro de Google Ads y avisa cuáles subió ("google_listo").
// · TikTok: se quedan anotados hasta que TikTok apruebe la app.
// Todos se identifican con la clave "conversiones" de la tabla claves. Se publica con "Verify JWT" apagado.
// Secretos: META_SYSTEM_TOKEN (ya existe; o META_CAPI_TOKEN si se crea uno solo para esto).
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH = "https://graph.facebook.com/v27.0";
const DATASET_META = Deno.env.get("META_DATASET_ID") || "468286885072996"; // "Hernandez Inmobiliaria Wordpress"
const TOKEN_META = Deno.env.get("META_CAPI_TOKEN") || Deno.env.get("META_SYSTEM_TOKEN") || Deno.env.get("META_SISTEM_TOKEN") || "";
const EVENTO_META = "Visita agendada";
const CONVERSION_GOOGLE = "Lead calificado - Visita agendada"; // acción de conversión de la cuenta 840-526-2329
const MAX_INTENTOS = 5;
const DIA = 86400000;

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

function iguales(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}
async function sha256(t: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const digitos = (t: unknown) => String(t || "").replace(/\D/g, "");
// Teléfono como lo pide Meta: con lada de país (52) y sin signos.
function telefonoIntl(t: unknown) {
  const d = digitos(t);
  if (d.length === 10) return "52" + d;
  if (/^521\d{10}$/.test(d)) return "52" + d.slice(3);
  if (/^52\d{10}$/.test(d)) return d;
  return "";
}
// Fecha y hora de Guadalajara (formato que pide Google: aaaa-mm-dd hh:mm:ss).
function horaMx(iso: string) {
  const f = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Mexico_City", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  });
  return f.format(new Date(iso));
}
// deno-lint-ignore no-explicit-any
type Fila = { lead_id: string; plataforma: string; evento: string; fecha: string; datos: any; intentos: number };

async function marcar(f: Fila, estado: string, respuesta: string) {
  await sb.from("conversiones").update({
    estado, respuesta: respuesta.slice(0, 500), intentos: f.intentos + (estado === "omitido" ? 0 : 1),
    enviado: estado === "enviado" ? new Date().toISOString() : null,
  }).eq("lead_id", f.lead_id).eq("plataforma", f.plataforma).eq("evento", f.evento);
}

// ---------- Meta ----------
// deno-lint-ignore no-explicit-any
async function eventoMeta(f: Fila, prueba = "") {
  const d = f.datos || {};
  // deno-lint-ignore no-explicit-any
  const usuario: any = { lead_id: String(d.leadgenId) };
  const email = String(d.email || "").trim().toLowerCase();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) usuario.em = [await sha256(email)];
  const tel = telefonoIntl(d.telefono);
  if (tel) usuario.ph = [await sha256(tel)];
  // deno-lint-ignore no-explicit-any
  const cuerpo: any = {
    data: [{
      event_name: EVENTO_META,
      event_time: Math.floor(new Date(f.fecha).getTime() / 1000),
      action_source: "system_generated",
      event_id: "visita_" + f.lead_id,
      user_data: usuario,
      custom_data: { event_source: "crm", lead_event_source: "CRM Hernandez Inmobiliaria" },
    }],
  };
  if (prueba) cuerpo.test_event_code = prueba;
  const r = await fetch(GRAPH + "/" + DATASET_META + "/events?access_token=" + encodeURIComponent(TOKEN_META), {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error((j.error && (j.error.error_user_msg || j.error.message)) || "Meta respondió " + r.status);
  return j;
}

async function enviarMeta() {
  const { data, error } = await sb.from("conversiones").select("lead_id, plataforma, evento, fecha, datos, intentos")
    .eq("plataforma", "meta").eq("estado", "pendiente").order("fecha").limit(50);
  if (error) throw error;
  const res = { enviados: 0, errores: 0, omitidos: 0 };
  if (!(data || []).length) return res;
  if (!TOKEN_META) return Object.assign(res, { falta: "META_SYSTEM_TOKEN" });
  for (const f of data as Fila[]) {
    // Meta solo acepta eventos de los últimos 7 días.
    if (Date.now() - new Date(f.fecha).getTime() > 7 * DIA) { await marcar(f, "omitido", "más de 7 días"); res.omitidos++; continue; }
    try {
      const j = await eventoMeta(f);
      await marcar(f, "enviado", "recibidos " + (j.events_received ?? "?") + (j.fbtrace_id ? " · " + j.fbtrace_id : ""));
      res.enviados++;
    } catch (e) {
      const msg = String((e as Error).message || e);
      await marcar(Object.assign({}, f), f.intentos + 1 >= MAX_INTENTOS ? "error" : "pendiente", msg);
      res.errores++;
      console.error("meta", f.lead_id, msg);
    }
  }
  return res;
}

// ---------- Google Ads (el script de Google Ads los recoge) ----------
async function pendientesGoogle() {
  const { data, error } = await sb.from("conversiones").select("lead_id, plataforma, evento, fecha, datos, intentos")
    .eq("plataforma", "google").eq("estado", "pendiente").order("fecha").limit(200);
  if (error) throw error;
  const filas: { lead_id: string; gclid: string; hora: string }[] = [];
  for (const f of (data || []) as Fila[]) {
    const gclid = String(f.datos?.gclid || "").trim();
    // Google acepta clics de hasta 90 días; los de iPhone (gbraid/wbraid, empiezan con 0AAAA) no van en esta carga.
    if (!gclid || /^0AAAA/.test(gclid)) { await marcar(f, "omitido", "sin gclid válido"); continue; }
    if (Date.now() - new Date(f.fecha).getTime() > 89 * DIA) { await marcar(f, "omitido", "más de 90 días"); continue; }
    filas.push({ lead_id: f.lead_id, gclid, hora: horaMx(f.fecha) });
  }
  return { conversion: CONVERSION_GOOGLE, zona: "America/Mexico_City", filas };
}

// deno-lint-ignore no-explicit-any
async function listoGoogle(b: any) {
  const subidos = (Array.isArray(b.subidos) ? b.subidos : []).map(String).slice(0, 500);
  if (!subidos.length) return { ok: true, marcados: 0 };
  const { error, count } = await sb.from("conversiones").update({
    estado: "enviado", enviado: new Date().toISOString(), respuesta: String(b.nota || "subido por el script de Google Ads").slice(0, 300),
  }, { count: "exact" }).eq("plataforma", "google").eq("estado", "pendiente").in("lead_id", subidos);
  if (error) throw error;
  return { ok: true, marcados: count || 0 };
}

async function resumen() {
  const { data } = await sb.from("conversiones").select("plataforma, estado, fecha, respuesta").order("fecha", { ascending: false }).limit(1000);
  const cuenta: Record<string, Record<string, number>> = {};
  for (const r of data || []) {
    cuenta[r.plataforma] = cuenta[r.plataforma] || {};
    cuenta[r.plataforma][r.estado] = (cuenta[r.plataforma][r.estado] || 0) + 1;
  }
  const ultimoError = (data || []).find((r) => r.estado !== "enviado" && r.respuesta);
  return { ok: true, cuenta, ultimo_mensaje: ultimoError ? ultimoError.respuesta : null };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("CRM", { status: 200 });
  try {
    const texto = await req.text();
    if (texto.length > 200000) return responder({ error: "demasiado grande" }, 413);
    const b = JSON.parse(texto || "{}");
    const { data: k } = await sb.from("claves").select("valor").eq("id", "conversiones").maybeSingle();
    if (!k || !iguales(String(req.headers.get("x-clave") || ""), k.valor)) return responder({ error: "clave inválida" }, 401);
    const accion = String(b.accion || "");
    if (accion === "enviar") return responder({ ok: true, meta: await enviarMeta() });
    if (accion === "google_pendientes") return responder({ ok: true, ...(await pendientesGoogle()) });
    if (accion === "google_listo") return responder(await listoGoogle(b));
    if (accion === "estado") return responder(await resumen());
    if (accion === "prueba_meta") {
      // Manda un evento de PRUEBA (solo aparece en "Probar eventos" del administrador de eventos de Meta) con el lead de Meta más reciente.
      const codigo = String(b.test_event_code || "").trim();
      if (!/^TEST\w+$/.test(codigo)) return responder({ error: "falta el código de prueba (TEST...)" }, 400);
      const { data: l } = await sb.from("leads").select("id, data").eq("espacio", "00000000-0000-0000-0000-000000000001")
        .not("data->meta->>leadgenId", "is", null).order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!l) return responder({ error: "no hay leads de Meta" }, 404);
      const d = l.data || {};
      const j = await eventoMeta({ lead_id: l.id, plataforma: "meta", evento: "visita", fecha: new Date().toISOString(), intentos: 0,
        datos: { leadgenId: d.meta?.leadgenId, email: d.email, telefono: d.telefono } }, codigo);
      return responder({ ok: true, prueba: true, meta: j });
    }
    return responder({ error: "acción desconocida" }, 400);
  } catch (e) {
    console.error(String((e as Error).message || e));
    return responder({ error: String((e as Error).message || e) }, 500);
  }
});
