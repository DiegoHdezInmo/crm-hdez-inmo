// CRM Hernández Inmobiliaria · función "tiktok"
// Conecta la cuenta publicitaria de TikTok de Hernández Inmobiliaria con el CRM:
// 1) Conexión: el administrador toca "Conectar TikTok" en Ajustes, autoriza en TikTok y TikTok regresa aquí con un
//    código de un solo uso. El permiso se guarda en la tabla claves (id "tiktok"), que nadie puede leer desde el CRM.
// 2) Leads: cada vez que alguien llena el formulario de un anuncio de TikTok, TikTok lo manda aquí firmado con el
//    secreto de la app (cabecera X-Open-Signature). Sin firma correcta no se guarda nada.
// 3) Gasto: trae el gasto por día de cada campaña a las tablas de Publicidad (cada lunes con el reloj de la base,
//    ver supabase/fase13-tiktok.sql, o con el botón "Actualizar gasto").
// Secreto: TIKTOK_APP_SECRET (Supabase → Edge Functions → Secrets). Nunca va en la página ni en este archivo.
// Se publica con "Verify JWT" apagado, porque TikTok no inicia sesión. Sin acentos graves ni signos de pesos con llave.
import { createClient } from "npm:@supabase/supabase-js@2";

const API = "https://business-api.tiktok.com/open_api/v1.3";
const APP_ID = Deno.env.get("TIKTOK_APP_ID") || "7719475977985720327"; // app "CRM Hernandez Inmobiliaria"
const SECRETO = (Deno.env.get("TIKTOK_APP_SECRET") || "").trim();
const CALLBACK = "https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/tiktok"; // registrada en la app de TikTok
const CRM = "https://app.hernandezinmobiliaria.com/#/ajustes";
const HDEZ = "00000000-0000-0000-0000-000000000001";
const ASESOR_PREDETERMINADO = "7765e2a9-1ae4-4572-b122-09d00dfe566f"; // Diego Hernández (asesor)
const DIA = 86400000;
const SEMANAS = 104; // se revisan como máximo los últimos 2 años

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-clave",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cors, "Content-Type": "application/json" } });
// Mensaje de un error sin la clave de la app (algunas llamadas a TikTok la llevan en la dirección).
const mensaje = (e: unknown) => {
  const t = String((e as Error).message || e);
  return (SECRETO ? t.split(SECRETO).join("***") : t).replace(/https?:\/\/\S+/g, "TikTok").slice(0, 400);
};

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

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

// ---------- Utilidades (las mismas reglas que los leads de Meta) ----------
const norm = (t: string) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const digitos = (t: string) => String(t || "").replace(/\D/g, "");
function telefonoMx(t: string) {
  const d = digitos(t);
  return /^521?\d{10}$/.test(d) || /^133\d{8}$/.test(d) ? d.slice(-10) : d;
}
const uid = (p: string) => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Apellido: si el lead solo trae su nombre, se busca en su correo (misma regla en portales, meta-leads y google-leads) ---------- */
// "karla.ruiz@…", "ruiz_karla@…", "karlaruiz94@…" o "Karla Ruiz mediante Inmuebles24" -> "Karla Ruiz".
const TITULOS = new Set(["lic", "ing", "arq", "dr", "dra", "mtro", "mtra", "c", "sr", "sra", "srita", "cp", "abog"]);
const NO_APELLIDO = new Set([
  "casa", "casas", "inmuebles", "inmobiliaria", "ventas", "venta", "bienes", "raices", "love", "bebe", "baby", "linda", "lindo",
  "bonita", "bonito", "hermosa", "hermoso", "oficial", "contacto", "info", "mail", "correo", "personal", "trabajo", "negocio",
  "admin", "nena", "nene", "chula", "chulo", "guapa", "guapo", "boy", "girl", "real", "the", "mx", "gmail", "hotmail", "outlook",
  "yahoo", "icloud", "live", "jal", "gdl", "zapopan", "mexico", "asesor", "asesora", "agente", "empresa", "familia", "fam",
]);
// Segundos nombres comunes: "anamaria@" no dice el apellido.
const NOMBRES = new Set(("maria jose luis juan carlos jesus angel miguel antonio manuel francisco fernanda fernando guadalupe alejandra " +
  "alejandro gabriela gabriel daniela daniel andrea isabel elena eugenia teresa rosa laura paola patricia carmen lucia sofia " +
  "valeria camila victoria del de la los alberto enrique eduardo ricardo javier david pablo pedro arturo rafael ramon diego").split(" "));
// Abreviaturas comunes de apellidos en correos ("aharhel.glez@" -> González).
const ABREV: Record<string, string> = {
  glez: "gonzález", gzz: "gonzález", gonz: "gonzález", hdez: "hernández", hdz: "hernández", hndz: "hernández",
  rdz: "rodríguez", rdgz: "rodríguez", rguez: "rodríguez", rodz: "rodríguez", mtz: "martínez", mtnz: "martínez",
  fdz: "fernández", fdez: "fernández", fnz: "fernández", gtz: "gutiérrez", gtrz: "gutiérrez", lpz: "lópez",
  rmz: "ramírez", ramz: "ramírez", snz: "sánchez", schz: "sánchez", dmz: "domínguez", dguez: "domínguez", jmz: "jiménez",
};
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
// Una palabra del correo sirve como apellido si parece palabra (con vocal, sin números) y no es "bonita", "casa", etc.
const pareceApellido = (t: string) => !!ABREV[t] || (/^[a-zñ]{3,14}$/.test(t) && /[aeiouy]/.test(t) && !NO_APELLIDO.has(t) && !TITULOS.has(t));
const comoApellido = (t: string) => capital(ABREV[t] || t);
// "augusto" o "AHARHEL" -> "Augusto", "Aharhel" (si ya viene con mayúsculas y minúsculas, se respeta).
const comoNombre = (t: string) => (t === t.toLowerCase() || t === t.toUpperCase() ? capital(t.toLowerCase()) : t);
function apellidoDe(nombre: string, email: string, remitente: string): { nombre: string; deDonde: string } {
  const palabras = String(nombre || "").trim().split(/\s+/).filter(Boolean);
  if (palabras.length !== 1) return { nombre, deDonde: "" };
  const primero = norm(palabras[0]);
  if (primero.length < 3) return { nombre, deDonde: "" };
  // 1) El remitente del aviso ("Karla Ruiz mediante Inmuebles24") a veces trae el nombre completo.
  const remOriginal = String(remitente || "").replace(/<.*>/, "").replace(/"/g, "").replace(/\s*(mediante|via|vía)\s+(inmuebles24|vivanuncios).*/i, "").trim().split(/\s+/).filter(Boolean);
  const rem = remOriginal.map((w) => norm(w));
  if (rem.length >= 2 && rem.length <= 4 && rem[0] === primero && rem.slice(1).every(pareceApellido) && !rem.slice(1).every((w) => NOMBRES.has(w))) {
    return { nombre: comoNombre(palabras[0]) + " " + remOriginal.slice(1).map(capital).join(" "), deDonde: "remitente" };
  }
  // 2) El correo: partes separadas por punto, guion o números.
  const local = norm(String(email || "").split("@")[0].replace(/[._\-+0-9]+/g, " ")).split(" ").filter((t) => t && !TITULOS.has(t));
  const i = local.findIndex((t) => t === primero || t.startsWith(primero));
  if (i < 0) return { nombre, deDonde: "" };
  const extra: string[] = [];
  // "Dani" + "danielajerezano@": se quita el nombre completo (daniela), no solo "dani".
  const largo = [...NOMBRES].filter((n) => n.length > primero.length && n.startsWith(primero) && local[i].startsWith(n)).sort((a, b) => b.length - a.length)[0];
  const resto = local[i].slice((largo || primero).length).replace(/^(cito|cita|ito|ita)$/, "");
  if (resto) { if (!pareceApellido(resto) || (resto.length < 4 && !ABREV[resto])) return { nombre, deDonde: "" }; extra.push(resto); }
  for (const t of local.slice(i + 1, i + 3)) { if (pareceApellido(t)) extra.push(t); else break; }
  if (!extra.length && i === 1 && pareceApellido(local[0])) extra.push(local[0]); // "ruiz.karla@"
  if (!extra.length || extra.every((t) => NOMBRES.has(t))) return { nombre, deDonde: "" };
  return { nombre: comoNombre(palabras[0]) + " " + extra.slice(0, 2).map(comoApellido).join(" "), deDonde: "correo" };
}

const corto = (t: unknown, max = 500) => String(t ?? "").replace(/[<>]/g, "").trim().slice(0, max);
function iguales(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}

// Presupuesto a partir de las respuestas ("4.5 mdp", "de $3,300,000 a $3,700,000" -> el tope)
function montos(t: string, compra: boolean) {
  const s = String(t || "").toLowerCase().replace(/_/g, " ").replace(/[’´']/g, ",");
  const mill = /(^|[\d\s$])m(dp|illon|illones)?(?![a-z])/.test(s);
  const miles = /\d\s*(mil|k)(?![a-z])/.test(s);
  const out: number[] = [];
  for (const tok of s.match(/\d+(?:[.,]\d+)*/g) || []) {
    const dec = tok.match(/^(.*)[.,](\d{1,2})$/);
    let n = dec ? Number(dec[1].replace(/[.,]/g, "") + "." + dec[2]) : Number(tok.replace(/[.,]/g, ""));
    if (!isFinite(n) || n <= 0) continue;
    if (mill && n < 1000) n = n * 1e6;
    else if (miles && n < 100000) n = n * 1e3;
    else if (compra && n < 100) n = n * 1e6;
    else if (compra && n >= 1000 && n < 100000) n = n * 1e3;
    out.push(Math.round(n));
  }
  return out;
}
function presupuestoDe(pares: [string, string][]) {
  let confirmado = 0, escrito = 0;
  for (const [pregunta, respuesta] of pares) {
    const q = norm(pregunta);
    if (!/presupuesto|precio|monto|rango|budget/.test(q)) continue;
    const compra = !/renta|mensual|arrend/.test(q);
    const minimo = compra ? 300000 : 1000;
    const r = norm(respuesta);
    if (/^(si|s|yes|ok|claro)( |$)/.test(r)) {
      const m = montos(pregunta, compra).filter((n) => n >= minimo);
      if (m.length && !confirmado) confirmado = Math.max(...m);
      continue;
    }
    if (/^(no|n)( |$)/.test(r) && !/\d/.test(r)) continue;
    const m = montos(respuesta, compra).filter((n) => n >= minimo);
    if (m.length && !escrito) escrito = Math.max(...m);
  }
  return escrito || confirmado || null;
}
const cuadra = (p: number | null, operacion: string) => (p && (operacion === "Renta" ? p < 300000 : p >= 1000000) ? p : null);

async function ajustes(espacio: string) {
  const { data } = await sb.from("ajustes").select("data").eq("id", "general").eq("espacio", espacio).maybeSingle();
  return (data && data.data) || {};
}

// ---------- Guardar en el CRM ----------
type Entrada = {
  id: string; nombre: string; telefono: string; email: string; respuestas: [string, string][];
  origen: string; fuente: string; creado: string; texto: string; tiktok: Record<string, string>; aviso: string;
};
// ---------- Aviso al teléfono (función "avisos") ----------
// Avisa al asesor del lead y al administrador. Si falla, el lead ya quedó guardado igual.
async function avisar(asesor: string | null, titulo: string, cuerpo: string, lead: string, espacio = HDEZ) {
  try {
    const llave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const r = await fetch(Deno.env.get("SUPABASE_URL") + "/functions/v1/avisos", {
      method: "POST",
      headers: { "Authorization": "Bearer " + llave, "apikey": llave, "Content-Type": "application/json" },
      body: JSON.stringify({ accion: "lead", asesor: asesor || "", titulo, cuerpo, lead, espacio }),
    });
    if (!r.ok) console.error("Aviso no enviado", r.status);
  } catch (e) {
    console.error("Aviso no enviado", String((e as Error).message || e));
  }
}

async function guardar(e: Entrada, espacio = HDEZ) {
  const { data: ya } = await sb.from("leads").select("id").eq("id", e.id).maybeSingle();
  if (ya) return "repetido";
  const conApellido = apellidoDe(e.nombre, e.email, "");
  e.nombre = conApellido.nombre;
  const conf = await ajustes(espacio);
  const asesor = (conf.tiktokLeads && conf.tiktokLeads.asesor) || (espacio === HDEZ ? ASESOR_PREDETERMINADO : null);
  const respuestas = e.respuestas.map(([k, v]) => k + ": " + v).join("\n");
  const presupuesto = presupuestoDe(e.respuestas);

  // Si ese asesor ya tiene a este cliente vigente, se anota en su historial en vez de repetirlo.
  if (e.telefono.length >= 10) {
    const { data: mismos } = await sb.from("leads").select("id, data, asesor").eq("espacio", espacio).or("telefono_norm.eq." + e.telefono + ",telefono2_norm.eq." + e.telefono);
    // deno-lint-ignore no-explicit-any
    const vigente = (r: any) => { const g = (r.data && r.data.registro) || {}; return !g.valido || !g.vence || new Date(g.vence).getTime() > Date.now(); };
    const mismo = (mismos || []).find((r) => (r.asesor || null) === asesor && vigente(r));
    if (mismo) {
      const d = mismo.data;
      const ids = Array.isArray(d.tiktokIds) ? d.tiktokIds : [];
      if (ids.includes(e.id)) return "repetido";
      d.tiktokIds = [...ids, e.id];
      d.actividades = [{ id: "a_" + e.id, tipo: "nota", texto: e.aviso + (e.fuente ? ": " + e.fuente : "") + (respuestas ? "\n" + respuestas : ""), fecha: e.creado }, ...(d.actividades || [])];
      if (!d.actualizado || e.creado > d.actualizado) d.actualizado = e.creado;
      if (!d.presupuesto && cuadra(presupuesto, d.operacion)) d.presupuesto = presupuesto;
      if (!d.email && e.email) d.email = e.email;
      if (!d.tiktok) d.tiktok = e.tiktok; // para avisar a TikTok si llega a visita
      const { error: falla } = await sb.from("leads").update({ data: d }).eq("id", mismo.id);
      if (falla) throw new Error(falla.message);
      await avisar(asesor, "Volvió a escribir · " + e.origen, d.nombre || e.nombre, mismo.id, espacio);
      return "actualizado";
    }
  }

  // Propiedad: si el nombre de una propiedad aparece en la propiedad que pidió o en sus respuestas.
  const texto = " " + norm(e.texto + " " + respuestas) + " ";
  const { data: props } = await sb.from("propiedades").select("id, data").eq("espacio", espacio);
  let prop: { id: string; titulo: string; operacion: string } | null = null;
  for (const p of props || []) {
    const t = norm(p.data && p.data.titulo);
    if (t.length >= 5 && texto.includes(" " + t + " ") && (!prop || t.length > norm(prop.titulo).length)) {
      prop = { id: p.id, titulo: p.data.titulo, operacion: p.data.operacion };
    }
  }
  const operacion = prop ? (prop.operacion === "Renta" ? "Renta" : "Compra") : / rent|arrend|mensual/.test(texto) ? "Renta" : "Compra";
  const r = norm(respuestas);
  const credito = /cofinavit/.test(r) ? "Cofinavit" : /infonavit/.test(r) ? "INFONAVIT" : /fovissste/.test(r) ? "FOVISSSTE" : /bancari|hipotec|banco/.test(r) ? "Bancario" : /contado/.test(r) ? "Contado" : "";

  const data = {
    nombre: e.nombre, telefono: e.telefono, email: e.email, origen: e.origen, operacion,
    presupuesto: cuadra(presupuesto, operacion), credito, zona: "",
    propiedadId: prop ? prop.id : null, etapa: "nuevo", prioridad: "Alta", motivoPerdida: "",
    notas: respuestas ? "Respuestas del formulario:\n" + respuestas : "",
    creado: e.creado, actualizado: e.creado, asesor,
    tiktok: e.tiktok,
    actividades: [{ id: uid("a"), tipo: "creado", texto: "Lead creado · origen: " + e.origen + (e.fuente ? " · " + e.fuente : "") + (conApellido.deDonde ? " · apellido tomado del " + conApellido.deDonde : ""), fecha: e.creado }],
  };
  const { error } = await sb.from("leads").insert({ id: e.id, espacio, data });
  if (error) {
    if (/duplicate/i.test(error.message)) return "repetido";
    throw new Error(error.message);
  }
  await avisar(asesor, "Nuevo lead · " + e.origen, e.nombre + (prop ? " · " + prop.titulo : ""), e.id, espacio);
  return "nuevo";
}

// ---------- Conexión guardada (tabla claves: solo la leen las funciones) ----------
type Cuenta = { id: string; nombre: string };
type Conexion = { token: string; cuentas: Cuenta[]; conectado: string; error?: string };
async function leerClave(id: string): Promise<string> {
  const { data, error } = await sb.from("claves").select("valor").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return (data && data.valor) || "";
}
async function guardarClave(id: string, valor: string) {
  const { error } = await sb.from("claves").upsert({ id, valor });
  if (error) throw new Error(error.message);
}
async function conexion(): Promise<Conexion | null> {
  try { const c = JSON.parse(await leerClave("tiktok") || "null"); return c && c.token ? c : null; } catch { return null; }
}

// ---------- Llamadas a TikTok ----------
// deno-lint-ignore no-explicit-any
async function tiktok(ruta: string, opciones: { token?: string; cuerpo?: unknown; params?: Record<string, any> } = {}): Promise<any> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(opciones.params || {})) q.set(k, typeof v === "string" ? v : JSON.stringify(v));
  const h: Record<string, string> = {};
  if (opciones.token) h["Access-Token"] = opciones.token;
  if (opciones.cuerpo) h["Content-Type"] = "application/json";
  const r = await fetch(API + ruta + (q.toString() ? "?" + q.toString() : ""), {
    method: opciones.cuerpo ? "POST" : "GET", headers: h, body: opciones.cuerpo ? JSON.stringify(opciones.cuerpo) : undefined,
  });
  const j = leerJson(await r.text());
  if (!r.ok || !j || j.code !== 0) throw new Error("TikTok: " + ((j && j.message) || "respondió " + r.status) + (j && j.code ? " (" + j.code + ")" : ""));
  return j.data || {};
}
// Los identificadores de TikTok tienen 19 dígitos y a veces vienen como número: JavaScript los redondearía.
// Se ponen entre comillas antes de leerlos (sin tocar lo que ya está dentro de un texto).
// deno-lint-ignore no-explicit-any
function leerJson(texto: string): any {
  try { return JSON.parse(texto.replace(/"(?:[^"\\]|\\.)*"|(?<![-.\d])\d{16,}(?![.\d])/g, (t) => (t[0] === '"' ? t : '"' + t + '"'))); } catch { return null; }
}

// ---------- 1) Conexión ----------
const APP = () => ({ app_id: APP_ID, secret: SECRETO });
async function suscripciones() {
  const d = await tiktok("/subscription/get/", { params: { app_id: APP_ID, secret: SECRETO, subscribe_entity: "LEAD", page_size: 100 } });
  // deno-lint-ignore no-explicit-any
  return (d.subscriptions || []).filter((s: any) => s.callback_url === CALLBACK).map((s: any) => ({
    id: String(s.subscription_id), cuenta: String((s.subscription_detail && s.subscription_detail.advertiser_id) || s.advertiser_id || ""),
  }));
}
// Pide a TikTok que mande los leads de todos los formularios de cada cuenta. Las suscripciones viejas se quitan
// (dejan de servir si se volvió a autorizar).
async function suscribir(c: Conexion) {
  for (const s of await suscripciones()) await tiktok("/subscription/unsubscribe/", { cuerpo: { ...APP(), subscription_id: s.id } });
  for (const cuenta of c.cuentas) {
    await tiktok("/subscription/subscribe/", {
      cuerpo: { ...APP(), subscribe_entity: "LEAD", callback_url: CALLBACK, subscription_detail: { access_token: c.token, advertiser_id: cuenta.id } },
    });
  }
}
async function guardarConexion(c: Conexion) { await guardarClave("tiktok", JSON.stringify(c)); }

// El administrador toca "Conectar": se crea una contraseña de un solo uso para que nadie más pueda conectar otra cuenta.
async function direccionConectar() {
  if (!SECRETO) return responder({ error: "Falta guardar TIKTOK_APP_SECRET en los secretos de Supabase." }, 400);
  const pase = Array.from(crypto.getRandomValues(new Uint8Array(24))).map((x) => x.toString(16).padStart(2, "0")).join("");
  await guardarClave("tiktok_pase", JSON.stringify({ pase, vence: Date.now() + 60 * 60000 }));
  const q = new URLSearchParams({ app_id: APP_ID, state: pase, redirect_uri: CALLBACK });
  return responder({ ok: true, url: "https://business-api.tiktok.com/portal/auth?" + q.toString() });
}
// TikTok regresa aquí con el código. Siempre se termina en Ajustes del CRM, que muestra cómo quedó.
async function regreso(url: URL) {
  const volver = () => new Response(null, { status: 302, headers: { Location: CRM } });
  const codigo = url.searchParams.get("auth_code") || "";
  const estado = url.searchParams.get("state") || "";
  let guardado: { pase?: string; vence?: number } = {};
  try { guardado = JSON.parse(await leerClave("tiktok_pase") || "{}"); } catch { /* sin pase */ }
  if (!codigo || !guardado.pase || !iguales(estado, guardado.pase) || Number(guardado.vence) < Date.now()) {
    console.error("Regreso de TikTok sin pase válido");
    return volver();
  }
  await sb.from("claves").delete().eq("id", "tiktok_pase");
  try {
    const d = await tiktok("/oauth2/access_token/", { cuerpo: { ...APP(), auth_code: codigo } });
    const ids: string[] = (d.advertiser_ids || []).map(String);
    if (!d.access_token || !ids.length) throw new Error("TikTok no entregó ninguna cuenta publicitaria.");
    const c: Conexion = { token: d.access_token, cuentas: ids.map((id) => ({ id, nombre: id })), conectado: new Date().toISOString() };
    await guardarConexion(c);
    try {
      const info = await tiktok("/advertiser/info/", { token: c.token, params: { advertiser_ids: ids, fields: ["advertiser_id", "name"] } });
      // deno-lint-ignore no-explicit-any
      const nombres = new Map((info.list || []).map((x: any) => [String(x.advertiser_id), corto(x.name, 120)]));
      c.cuentas = ids.map((id) => ({ id, nombre: String(nombres.get(id) || id) }));
      await suscribir(c);
    } catch (e) {
      c.error = mensaje(e);
      console.error("Conexión de TikTok incompleta", c.error);
    }
    await guardarConexion(c);
  } catch (e) {
    console.error("No se pudo conectar TikTok", mensaje(e));
    const antes = await conexion();
    if (antes) await guardarConexion({ ...antes, error: mensaje(e) });
    else await guardarClave("tiktok", JSON.stringify({ error: mensaje(e) }));
  }
  return volver();
}
async function estado() {
  if (!SECRETO) return responder({ ok: true, conectado: false, falta: "TIKTOK_APP_SECRET" });
  const c = await conexion();
  if (!c) {
    let error = "";
    try { error = JSON.parse(await leerClave("tiktok") || "{}").error || ""; } catch { /* nada */ }
    return responder({ ok: true, conectado: false, error });
  }
  let error = c.error || "";
  let activas: { cuenta: string }[] = [];
  try { activas = await suscripciones(); } catch (e) { error = mensaje(e); }
  const cuentas = c.cuentas.map((x) => ({ id: x.id, nombre: x.nombre, leads: activas.some((s) => s.cuenta === x.id) }));
  const conf = await ajustes(HDEZ);
  return responder({ ok: true, conectado: true, desde: c.conectado, cuentas, error, asesor: (conf.tiktokLeads && conf.tiktokLeads.asesor) || ASESOR_PREDETERMINADO });
}

// ---------- 2) Leads ----------
async function firma(texto: string) {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRETO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const f = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(texto));
  return [...new Uint8Array(f)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// TikTok firma el contenido con los acentos escritos como á; se acepta también tal como llegó.
async function firmaValida(texto: string, recibida: string) {
  const r = recibida.trim().toLowerCase().replace(/^sha256=/, "");
  if (!SECRETO || !r) return false;
  if (iguales(r, await firma(texto))) return true;
  let escapado = "";
  for (let i = 0; i < texto.length; i++) {
    const n = texto.charCodeAt(i);
    escapado += n > 126 ? "\\u" + n.toString(16).padStart(4, "0") : texto[i];
  }
  return iguales(r, await firma(escapado));
}
const valorTexto = (v: unknown): string => corto(Array.isArray(v) ? v.map(valorTexto).join(", ") : v && typeof v === "object" ? JSON.stringify(v) : v);
// A qué dato del contacto corresponde cada campo del formulario (en inglés o en español).
function tipoCampo(campo: string) {
  const c = norm(campo);
  if (/^(full name|name|nombre|nombre completo|nombre y apellidos?)$/.test(c)) return "nombre";
  if (/^(first name|primer nombre|nombres|nombre s|given name)$/.test(c)) return "primero";
  if (/^(last name|surname|family name|apellidos?)$/.test(c)) return "apellido";
  if (/^(phone|phone number|mobile|mobile number|telefono|numero de telefono|celular|numero de celular|whatsapp|numero de whatsapp)$/.test(c)) return "telefono";
  if (/^(email|e mail|email address|correo|correo electronico)$/.test(c)) return "email";
  return "";
}
const ESTANDAR: Record<string, string> = {
  gender: "Género", birthday: "Cumpleaños", address: "Dirección", city: "Ciudad", country: "País", state: "Estado", province: "Estado",
  "province state": "Estado", "zip code": "Código postal", "postal code": "Código postal", "scheduled time": "Horario preferido",
  "company name": "Empresa", "job title": "Puesto", "work email": "Correo del trabajo", "work phone number": "Teléfono del trabajo",
};
// deno-lint-ignore no-explicit-any
async function recibirLead(e: any) {
  const leadId = String(e.id || "").replace(/[^A-Za-z0-9_-]/g, "");
  if (!leadId) return "sin id";
  const campos: Record<string, string> = {};
  const respuestas: [string, string][] = [];
  for (const c of Array.isArray(e.changes) ? e.changes : []) {
    const valor = valorTexto(c && c.value);
    if (!valor) continue;
    const campo = corto(c.field, 200);
    const tipo = tipoCampo(campo);
    if (tipo && !campos[tipo]) campos[tipo] = valor;
    else respuestas.push([ESTANDAR[norm(campo)] || campo.replace(/_/g, " "), valor]);
  }
  const nombre = campos.nombre || [campos.primero, campos.apellido].filter(Boolean).join(" ") || "Lead de TikTok";
  const seg = Number(e.create_time);
  const creado = new Date(seg > 1500000000 && seg * 1000 < Date.now() + DIA ? seg * 1000 : Date.now()).toISOString();
  const id = (v: unknown) => { const t = corto(v, 40); return t === "0" ? "" : t; };
  const datos = {
    leadId, formulario: corto(e.page_name, 200), formularioId: id(e.page_id), campana: corto(e.campaign_name, 200), campanaId: id(e.campaign_id),
    grupo: corto(e.adgroup_name, 200), anuncio: corto(e.ad_name, 200), anuncioId: id(e.ad_id), cuenta: id(e.advertiser_id),
  };
  const fuente = datos.campana ? "campaña «" + datos.campana + "»" : datos.formulario ? "formulario «" + datos.formulario + "»" : "formulario del anuncio";
  return await guardar({
    id: "tiktok_" + leadId, nombre, telefono: telefonoMx(campos.telefono || ""), email: (campos.email || "").toLowerCase(), respuestas,
    origen: "TikTok Ads", fuente, creado, tiktok: datos, aviso: "Volvió a dejar sus datos en TikTok",
    texto: [datos.campana, datos.grupo, datos.anuncio, datos.formulario].join(" "),
  });
}
async function webhook(texto: string, recibida: string) {
  if (!(await firmaValida(texto, recibida))) {
    console.error("Aviso de TikTok con firma incorrecta", recibida ? "firma distinta" : "sin firma", texto.length);
    return responder({ error: "firma inválida" }, 401);
  }
  const b = leerJson(texto);
  if (!b) return responder({ error: "contenido inválido" }, 400);
  if (Number(b.object) !== 1) return responder({ ok: true, omitido: true }); // 1 = leads
  const c = await conexion();
  let fallas = 0;
  for (const e of Array.isArray(b.entry) ? b.entry : []) {
    const cuenta = String(e.advertiser_id || "");
    if (c && cuenta && !c.cuentas.some((x) => x.id === cuenta)) { console.error("Lead de otra cuenta, no se guarda", cuenta); continue; }
    try { console.log("lead tiktok", String(e.id), await recibirLead(e)); } catch (err) { fallas++; console.error("lead tiktok", String(e.id), mensaje(err)); }
  }
  // Si algo falló, TikTok lo vuelve a mandar durante 24 horas (los que sí entraron no se repiten).
  return responder({ ok: !fallas }, fallas ? 500 : 200);
}
// Lead de prueba: TikTok crea uno en ese formulario y lo manda como si fuera real. Solo permite uno por formulario.
async function prueba(pagina: string) {
  const c = await conexion();
  if (!c) return responder({ error: "Primero conecta TikTok." }, 400);
  if (!/^\d{10,25}$/.test(pagina)) return responder({ error: "Escribe el número (ID) del formulario de TikTok." }, 400);
  let ultimo = "";
  for (const cuenta of c.cuentas) {
    const base = { advertiser_id: cuenta.id, page_id: pagina };
    try {
      try {
        const v = await tiktok("/page/lead/mock/get/", { token: c.token, params: base });
        const viejo = v.meta_data && v.meta_data.lead_id || v.lead_data && v.lead_data.lead_id || v.lead_id;
        if (viejo) await tiktok("/page/lead/mock/delete/", { token: c.token, cuerpo: { advertiser_id: cuenta.id, lead_id: String(viejo) } });
      } catch { /* todavía no había lead de prueba */ }
      await tiktok("/page/lead/mock/create/", { token: c.token, cuerpo: base });
      return responder({ ok: true });
    } catch (e) { ultimo = mensaje(e); }
  }
  return responder({ error: ultimo || "TikTok no creó el lead de prueba." }, 502);
}

// ---------- 3) Gasto ----------
const r2 = (n: number) => Math.round(n * 100) / 100;
const dia = (d: Date) => d.toISOString().slice(0, 10);
const lunesDe = (d: string) => {
  const x = new Date(d + "T12:00:00Z");
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return dia(x);
};
async function subir(tabla: string, filas: unknown[]) {
  for (let i = 0; i < filas.length; i += 500) {
    const { error } = await sb.from(tabla).upsert(filas.slice(i, i + 500));
    if (error) throw new Error(error.message);
  }
}
async function gastoCuenta(token: string, cuenta: Cuenta) {
  const info = await tiktok("/advertiser/info/", { token, params: { advertiser_ids: [cuenta.id], fields: ["advertiser_id", "name", "currency", "create_time"] } });
  const datos = (info.list || [])[0] || {};
  // El CRM suma pesos: si la cuenta cobra en otra moneda, no se mezcla.
  if (datos.currency && datos.currency !== "MXN") throw new Error("La cuenta de TikTok está en " + datos.currency + " y Publicidad lleva pesos mexicanos.");
  const hoy = Date.now() - 6 * 3600000; // el día de hoy en Guadalajara
  const creada = Number(datos.create_time) > 0 ? Number(datos.create_time) * 1000 - DIA : 0;
  const nombres = new Map<string, string>();
  const dias: { campana_id: string; dia: string; gasto: number }[] = [];
  // Gasto por día, en tramos de 30 días (TikTok no acepta más). Incluye campañas ya borradas.
  for (let a = Math.max(creada, hoy - SEMANAS * 7 * DIA); a <= hoy; a += 30 * DIA) {
    for (let pagina = 1; pagina < 100; pagina++) {
      const d = await tiktok("/report/integrated/get/", { token, params: {
        advertiser_id: cuenta.id, report_type: "BASIC", service_type: "AUCTION", data_level: "AUCTION_CAMPAIGN",
        dimensions: ["campaign_id", "stat_time_day"], metrics: ["spend", "campaign_name"],
        filtering: [{ field_name: "campaign_status", filter_type: "IN", filter_value: JSON.stringify(["STATUS_ALL"]) }],
        start_date: dia(new Date(a)), end_date: dia(new Date(Math.min(a + 29 * DIA, hoy))), page: pagina, page_size: 1000,
      } });
      for (const f of d.list || []) {
        const id = String((f.dimensions && f.dimensions.campaign_id) || "");
        const gasto = Number(f.metrics && f.metrics.spend) || 0;
        if (!id) continue;
        nombres.set(id, corto(f.metrics.campaign_name, 200) || "Campaña " + id);
        if (gasto > 0) dias.push({ campana_id: id, dia: String(f.dimensions.stat_time_day).slice(0, 10), gasto });
      }
      if (pagina >= Number((d.page_info && d.page_info.total_page) || 1)) break;
    }
  }
  const total = new Map<string, number>();
  const semana = new Map<string, number>();
  for (const f of dias) {
    total.set(f.campana_id, (total.get(f.campana_id) || 0) + f.gasto);
    const k = f.campana_id + "|" + lunesDe(f.dia);
    semana.set(k, (semana.get(k) || 0) + f.gasto);
  }
  const ahora = new Date().toISOString();
  await subir("campanas", [...nombres].map(([id, nombre]) => ({
    id: "tiktok:" + id, plataforma: "tiktok", cuenta: cuenta.id, cuenta_nombre: "TikTok Ads", campana_id: id, espacio: HDEZ,
    nombre, estado: "", gasto_total: r2(total.get(id) || 0), actualizado: ahora,
  })));
  await subir("gasto_semanal", [...semana].map(([k, g]) => ({ campana: "tiktok:" + k.split("|")[0], semana: k.split("|")[1], gasto: r2(g) })));
  await subir("gasto_diario", dias.map((f) => ({ campana: "tiktok:" + f.campana_id, dia: f.dia, gasto: r2(f.gasto) })));
  return { campanas: nombres.size, dias: dias.length };
}
async function sincronizar() {
  const c = await conexion();
  if (!c) return { ok: true, conectado: false, cuentas: [] };
  const cuentas = [];
  for (const cuenta of c.cuentas) {
    try { cuentas.push({ cuenta: cuenta.id, ok: true, ...(await gastoCuenta(c.token, cuenta)) }); }
    catch (e) { cuentas.push({ cuenta: cuenta.id, ok: false, error: mensaje(e) }); console.error("gasto tiktok", cuenta.id, mensaje(e)); }
  }
  return { ok: true, conectado: true, cuentas };
}

// ---------- Entrada ----------
// Solo el administrador de Hernández Inmobiliaria (con su código de dos pasos).
async function esAdministrador(req: Request) {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: quien } = await sb.auth.getUser(jwt);
  const uidUsuario = quien && quien.user && quien.user.id;
  if (!uidUsuario) return "Inicia sesión de nuevo.";
  if (await faltaCodigo(sb, jwt, uidUsuario)) return "Falta tu código de verificación en dos pasos: cierra y vuelve a abrir el CRM.";
  const { data: yo } = await sb.from("equipo").select("rol, espacio").eq("user_id", uidUsuario).maybeSingle();
  return yo && yo.rol === "admin" && yo.espacio === HDEZ ? "" : "Solo el administrador puede hacer esto.";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    if (req.method === "GET") {
      const url = new URL(req.url);
      return url.searchParams.has("auth_code") || url.searchParams.has("state") ? await regreso(url) : new Response("CRM", { status: 200 });
    }
    if (req.method !== "POST") return responder({ error: "Solo POST" }, 405);
    const texto = await req.text();
    if (texto.length > 3000000) return responder({ error: "demasiado grande" }, 413);
    const recibida = req.headers.get("x-open-signature") || "";
    const leido = leerJson(texto || "{}");
    const b = leido && typeof leido === "object" ? leido : {};
    if (recibida || "entry" in b) return await webhook(texto, recibida);
    const accion = String(b.accion || "");
    if (!accion) return new Response("CRM", { status: 200 });
    // El reloj de la base (con la clave de publicidad) solo puede actualizar el gasto.
    if (accion === "sincronizar" && iguales(req.headers.get("x-clave") || "", await leerClave("publicidad"))) return responder(await sincronizar());
    const no = await esAdministrador(req);
    if (no) return responder({ error: no }, 403);
    if (accion === "estado") return await estado();
    if (accion === "conectar") return await direccionConectar();
    if (accion === "sincronizar") return responder(await sincronizar());
    if (accion === "prueba") return await prueba(String(b.formulario || "").trim());
    if (accion === "suscribir") {
      const c = await conexion();
      if (!c) return responder({ error: "Primero conecta TikTok." }, 400);
      await suscribir(c);
      delete c.error;
      await guardarConexion(c);
      return await estado();
    }
    return responder({ error: "Acción desconocida" }, 400);
  } catch (e) {
    console.error(mensaje(e));
    return responder({ error: mensaje(e) }, 500);
  }
});
