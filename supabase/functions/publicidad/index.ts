// CRM Hernández Inmobiliaria · función "publicidad"
// Registra cuánto se ha gastado en cada campaña de Meta Ads y Google Ads, por semana (lunes a domingo).
// · Meta: esta función lo pide a Meta (cada lunes con el reloj de la base de datos, o con el botón
//   "Actualizar gasto" del administrador). Usa META_ADS_TOKEN (o, si no existe, META_SYSTEM_TOKEN).
// Se guarda el gasto por día (gasto_diario) y por semana (gasto_semanal, lunes).
// · Google Ads: un script dentro de Google Ads (ver PASOS-PUBLICIDAD.md) manda aquí el gasto cada semana.
// El reloj y el script se identifican con la clave "publicidad" de la tabla claves; el administrador, con su sesión.
// Se publica con "Verify JWT" apagado. Sin acentos graves ni signos de pesos con llave en este archivo.
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH = "https://graph.facebook.com/v27.0";
// Cuentas publicitarias de Meta que se revisan (elegidas por Diego el 11 dic 2026).
const CUENTAS_META = ["248860203287456", "1128059346186595", "1658394158405472", "662080534888721"];
const SEMANAS = 104; // se revisan los últimos 2 años
const HDEZ = "00000000-0000-0000-0000-000000000001"; // Hernández Inmobiliaria (los clientes del CRM usan su propio Meta y su clave)

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-clave",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Verificación en dos pasos: si la cuenta ya la activó, la sesión debe traer el código (aal2).
// deno-lint-ignore no-explicit-any
const faltaCodigo = async (cliente: any, jwt: string, uid: string) => {
  let aal = "";
  try { aal = JSON.parse(atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal || ""; } catch { /* sin dato */ }
  if (aal === "aal2") return false;
  const { data } = await cliente.auth.admin.mfa.listFactors({ userId: uid });
  // deno-lint-ignore no-explicit-any
  return (data?.factors || []).some((f: any) => f.status === "verified");
};
const SIN_CODIGO = "Falta tu código de verificación en dos pasos: cierra y vuelve a abrir el CRM.";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
// META_ADS_TOKEN: token del usuario del sistema con permiso ads_read (aparte del de leads, para no tocarlo).
const TOKEN = Deno.env.get("META_ADS_TOKEN") || Deno.env.get("META_SYSTEM_TOKEN") || Deno.env.get("META_SISTEM_TOKEN") || "";

const dia = (d: Date) => d.toISOString().slice(0, 10);
function lunesHace(semanas: number) {
  const d = new Date();
  d.setUTCHours(12, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7) - semanas * 7);
  return d;
}

async function graph(url: string) {
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error((j.error && j.error.message) || "Meta respondió " + r.status);
  return j;
}
// deno-lint-ignore no-explicit-any
async function todo(ruta: string, token = TOKEN): Promise<any[]> {
  const sep = ruta.includes("?") ? "&" : "?";
  let url: string | null = GRAPH + ruta + sep + "access_token=" + encodeURIComponent(token);
  const filas = [];
  for (let i = 0; url && i < 50; i++) {
    const j = await graph(url);
    filas.push(...(j.data || []));
    url = (j.paging && j.paging.next) || null;
  }
  return filas;
}

const lunesDe = (d: string) => {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
};
const r2 = (n: number) => Math.round(n * 100) / 100;
async function subir(tabla: string, filas: unknown[]) {
  for (let i = 0; i < filas.length; i += 500) {
    const { error } = await sb.from(tabla).upsert(filas.slice(i, i + 500));
    if (error) throw error;
  }
}

// dias: gasto por día { campana_id, dia, gasto }. semanas (formato viejo del script de Google): { campana_id, semana, gasto }.
// deno-lint-ignore no-explicit-any
async function guardar(plataforma: string, cuenta: string, cuentaNombre: string, campanas: any[], dias: any[] | null, semanasViejas: any[] | null, espacio = HDEZ) {
  const ahora = new Date().toISOString();
  const porSemana = new Map<string, number>();
  const total = new Map<string, number>();
  const sumar = (campana: string, semana: string, gasto: number) => {
    const k = campana + "|" + semana;
    porSemana.set(k, (porSemana.get(k) || 0) + gasto);
    total.set(campana, (total.get(campana) || 0) + gasto);
  };
  if (dias) for (const f of dias) sumar(String(f.campana_id), lunesDe(f.dia), Number(f.gasto) || 0);
  else for (const f of semanasViejas || []) sumar(String(f.campana_id), f.semana, Number(f.gasto) || 0);
  await subir("campanas", campanas.map((c) => ({
    id: plataforma + ":" + c.id, plataforma, cuenta, cuenta_nombre: cuentaNombre, campana_id: String(c.id), espacio,
    nombre: c.nombre || "", estado: c.estado || "", gasto_total: r2(total.get(String(c.id)) || 0), actualizado: ahora,
  })));
  const semanas = [...porSemana.entries()].filter(([, g]) => g > 0).map(([k, g]) => {
    const [id, semana] = k.split("|");
    return { campana: plataforma + ":" + id, semana, gasto: r2(g) };
  });
  await subir("gasto_semanal", semanas);
  const diarias = (dias || []).filter((f) => Number(f.gasto) > 0).map((f) => ({ campana: plataforma + ":" + f.campana_id, dia: f.dia, gasto: r2(Number(f.gasto)) }));
  await subir("gasto_diario", diarias);
  return { campanas: campanas.length, semanas: semanas.length, dias: diarias.length };
}

async function sincronizarMeta(cuentas = CUENTAS_META, token = TOKEN, espacio = HDEZ) {
  if (!token) throw new Error("Falta META_ADS_TOKEN en los secretos.");
  const inicio = lunesHace(SEMANAS);
  const hoy = new Date();
  const resultado = [];
  for (const cuenta of cuentas) {
    try {
      const info = await graph(GRAPH + "/act_" + cuenta + "?fields=name&access_token=" + encodeURIComponent(token));
      const camps = await todo("/act_" + cuenta + "/campaigns?fields=id,name,effective_status&limit=500", token);
      // Gasto por día, en tramos de 90 días (Meta no acepta tanto de golpe).
      const dias = [];
      for (let a = new Date(inicio); a <= hoy; a = new Date(a.getTime() + 90 * 86400000)) {
        const b = new Date(Math.min(a.getTime() + 89 * 86400000, hoy.getTime()));
        const rango = encodeURIComponent(JSON.stringify({ since: dia(a), until: dia(b) }));
        const ins = await todo("/act_" + cuenta + "/insights?level=campaign&fields=campaign_id,spend&time_increment=1&time_range=" + rango + "&limit=500", token);
        for (const r of ins) dias.push({ campana_id: String(r.campaign_id), dia: r.date_start, gasto: Number(r.spend || 0) });
      }
      const conocidas = new Set(camps.map((c) => String(c.id)));
      // Campañas borradas que aún tienen gasto: también se guardan.
      for (const f of dias) if (!conocidas.has(f.campana_id)) { conocidas.add(f.campana_id); camps.push({ id: f.campana_id, name: "Campaña " + f.campana_id, effective_status: "DELETED" }); }
      const r = await guardar("meta", cuenta, info.name || cuenta, camps.map((c) => ({ id: c.id, nombre: c.name, estado: c.effective_status })), dias, null, espacio);
      resultado.push({ cuenta, nombre: info.name, ok: true, ...r });
    } catch (e) {
      resultado.push({ cuenta, ok: false, error: String((e as Error).message || e) });
    }
  }
  return resultado;
}

async function claveValida(clave: string) {
  if (!clave) return false;
  const { data } = await sb.from("claves").select("valor").eq("id", "publicidad").maybeSingle();
  return !!data && data.valor === clave;
}
// Espacio al que pertenece una clave: la de Hernández (tabla claves) o la de un cliente activo (su clave de Google).
async function espacioDeClave(clave: string): Promise<string | null> {
  if (!clave) return null;
  if (await claveValida(clave)) return HDEZ;
  const { data: c } = await sb.from("conexiones").select("espacio").eq("google_clave", clave).maybeSingle();
  if (!c) return null;
  const { data: e } = await sb.from("espacios").select("activo").eq("id", c.espacio).maybeSingle();
  return e && e.activo ? c.espacio : null;
}
// Gasto de Meta de los clientes del CRM, con su propio token (tabla conexiones).
async function sincronizarClientes(soloEspacio?: string) {
  let q = sb.from("conexiones").select("espacio, meta_token, meta_cuentas").not("meta_token", "is", null);
  if (soloEspacio) q = q.eq("espacio", soloEspacio);
  const { data: lista } = await q;
  const { data: activos } = await sb.from("espacios").select("id").eq("activo", true);
  const ok = new Set((activos || []).map((e) => e.id));
  const resultado = [];
  for (const c of lista || []) {
    if (!ok.has(c.espacio) || c.espacio === HDEZ) continue;
    const cuentas = (Array.isArray(c.meta_cuentas) ? c.meta_cuentas : []).map((x: { id: string }) => String(x.id)).filter(Boolean);
    if (!cuentas.length) continue;
    resultado.push({ espacio: c.espacio, meta: await sincronizarMeta(cuentas, c.meta_token, c.espacio) });
  }
  return resultado;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return responder({ error: "Solo POST" }, 405);
  // deno-lint-ignore no-explicit-any
  let b: any = {};
  try { b = await req.json(); } catch { /* cuerpo vacío */ }
  const accion = String(b.accion || "");
  const clave = req.headers.get("x-clave") || String(b.clave || "");

  // Google Ads: el script manda campañas y gasto por semana.
  if (accion === "google") {
    const espacioG = await espacioDeClave(clave);
    if (!espacioG) return responder({ error: "Clave incorrecta" }, 403);
    const cuenta = String(b.cuenta || "").slice(0, 40);
    // deno-lint-ignore no-explicit-any
    const camps = (Array.isArray(b.campanas) ? b.campanas : []).slice(0, 5000).map((c: any) => ({ id: String(c.id), nombre: String(c.nombre || "").slice(0, 200), estado: String(c.estado || "").slice(0, 40) }));
    const fecha = /^\d{4}-\d{2}-\d{2}$/;
    // El script nuevo manda "dias" (gasto por día); el viejo mandaba "filas" (por semana).
    // deno-lint-ignore no-explicit-any
    const dias = Array.isArray(b.dias) ? b.dias.slice(0, 200000).map((f: any) => ({ campana_id: String(f.campana_id), dia: String(f.dia).slice(0, 10), gasto: Number(f.gasto) || 0 })).filter((f: { dia: string }) => fecha.test(f.dia)) : null;
    // deno-lint-ignore no-explicit-any
    const filas = dias ? null : (Array.isArray(b.filas) ? b.filas : []).slice(0, 50000).map((f: any) => ({ campana_id: String(f.campana_id), semana: String(f.semana).slice(0, 10), gasto: Number(f.gasto) || 0 }))
      .filter((f: { semana: string }) => fecha.test(f.semana));
    const conocidas = new Set(camps.map((c: { id: string }) => c.id));
    for (const f of (dias || filas || [])) if (!conocidas.has(f.campana_id)) { conocidas.add(f.campana_id); camps.push({ id: f.campana_id, nombre: "Campaña " + f.campana_id, estado: "REMOVED" }); }
    try {
      return responder({ ok: true, ...(await guardar("google", cuenta, String(b.nombre_cuenta || "Google Ads").slice(0, 120), camps, dias, filas, espacioG)) });
    } catch (e) {
      return responder({ error: String((e as Error).message || e) }, 500);
    }
  }

  // Clave de Google de un cliente del CRM (para sus formularios y su script de gasto). Solo su líder la ve.
  if (accion === "cliente_google") {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: quien } = await sb.auth.getUser(jwt);
    const uid = quien && quien.user && quien.user.id;
    if (!uid) return responder({ error: "Inicia sesión de nuevo." }, 401);
    if (await faltaCodigo(sb, jwt, uid)) return responder({ error: SIN_CODIGO }, 401);
    const { data: yo } = await sb.from("equipo").select("rol, espacio").eq("user_id", uid).maybeSingle();
    if (!yo || yo.rol !== "admin" || !yo.espacio || yo.espacio === HDEZ) return responder({ error: "Solo el líder de tu inmobiliaria." }, 403);
    const { data: e } = await sb.from("espacios").select("activo").eq("id", yo.espacio).maybeSingle();
    if (!e || !e.activo) return responder({ error: "Tu cuenta está suspendida." }, 403);
    const { data: c } = await sb.from("conexiones").select("google_clave").eq("espacio", yo.espacio).maybeSingle();
    let llave = c && c.google_clave;
    if (!llave || b.nueva) {
      llave = Array.from(crypto.getRandomValues(new Uint8Array(20))).map((x) => x.toString(16).padStart(2, "0")).join("");
      const { error } = await sb.from("conexiones").upsert({ espacio: yo.espacio, google_clave: llave, actualizado: new Date().toISOString() });
      if (error) return responder({ error: error.message }, 500);
    }
    return responder({ ok: true, clave: llave });
  }

  if (accion !== "sincronizar") return responder({ error: "Acción desconocida" }, 400);
  // El reloj de la base de datos (con clave): Hernández y todos los clientes conectados.
  if (await claveValida(clave)) {
    try {
      const meta = await sincronizarMeta();
      const clientes = await sincronizarClientes().catch((e) => [{ error: String((e as Error).message || e) }]);
      return responder({ ok: true, meta, clientes });
    } catch (e) {
      return responder({ error: String((e as Error).message || e) }, 500);
    }
  }
  // El líder de un cliente del CRM (con su sesión): solo su espacio.
  {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: quien } = await sb.auth.getUser(jwt);
    const uid = quien && quien.user && quien.user.id;
    if (uid && !(await faltaCodigo(sb, jwt, uid))) {
      const { data: yo } = await sb.from("equipo").select("rol, espacio").eq("user_id", uid).maybeSingle();
      if (yo && yo.rol === "admin" && yo.espacio && yo.espacio !== HDEZ) {
        try {
          const r = await sincronizarClientes(yo.espacio);
          if (!r.length) return responder({ error: "Primero conecta tu Meta en Ajustes (y dale acceso a tu cuenta publicitaria)." }, 400);
          return responder({ ok: true, meta: r[0].meta });
        } catch (e) {
          return responder({ error: String((e as Error).message || e) }, 500);
        }
      }
    }
  }
  let permitido = false;
  {
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: quien } = await sb.auth.getUser(jwt);
    const uid = quien && quien.user && quien.user.id;
    if (uid && !(await faltaCodigo(sb, jwt, uid))) {
      // Las cuentas de publicidad conectadas son de Hernández Inmobiliaria: solo su administrador.
      const { data: yo } = await sb.from("equipo").select("rol, espacio").eq("user_id", uid).maybeSingle();
      permitido = !!yo && yo.rol === "admin" && (yo.espacio || "00000000-0000-0000-0000-000000000001") === "00000000-0000-0000-0000-000000000001";
    }
  }
  if (!permitido) return responder({ error: "Solo el administrador puede actualizar el gasto." }, 403);
  try {
    return responder({ ok: true, meta: await sincronizarMeta() });
  } catch (e) {
    return responder({ error: String((e as Error).message || e) }, 500);
  }
});
