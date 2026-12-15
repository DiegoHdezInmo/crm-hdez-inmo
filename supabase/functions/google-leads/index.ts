// CRM Hernández Inmobiliaria · función "google-leads"
// 1) Google Ads: cada vez que alguien llena el formulario de un anuncio (formulario de clientes potenciales),
//    Google lo manda aquí y el lead entra solo al CRM. Google manda una clave que debe coincidir con el
//    secreto GOOGLE_ADS_KEY (Supabase → Edge Functions → Secrets). Nunca va en la página ni en este archivo.
// 2) Página web: los formularios de contacto y de "me interesa esta propiedad" también mandan aquí sus datos.
//    Si la persona llegó desde un anuncio de Google (gclid), el lead queda con origen "Google Ads".
// Los leads se asignan al asesor de ajustes.general.googleLeads.asesor (si no hay, a Diego asesor).
// Esta función se publica con "Verify JWT" apagado, porque Google y la página web no inician sesión.
import { createClient } from "npm:@supabase/supabase-js@2";

const ASESOR_PREDETERMINADO = "7765e2a9-1ae4-4572-b122-09d00dfe566f"; // Diego Hernández (asesor)
const ORIGENES_WEB = ["https://hernandezinmobiliaria.com", "https://www.hernandezinmobiliaria.com"];

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const CLAVE = Deno.env.get("GOOGLE_ADS_KEY") || "";

const cabeceras = (origen: string) => ({
  "Access-Control-Allow-Origin": ORIGENES_WEB.includes(origen) ? origen : ORIGENES_WEB[0],
  "Access-Control-Allow-Headers": "content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
});
const responder = (cuerpo: unknown, status = 200, origen = "") =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...cabeceras(origen), "Content-Type": "application/json" } });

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

// La clave GOOGLE_ADS_KEY y la página web son de Hernández Inmobiliaria. Cada cliente del CRM pone en sus formularios
// de Google Ads su propia clave (tabla conexiones), y sus leads entran a su espacio.
const HDEZ = "00000000-0000-0000-0000-000000000001";
async function espacioDeClave(clave: string): Promise<string | null> {
  if (CLAVE && iguales(clave, CLAVE)) return HDEZ;
  if (clave.length < 20) return null;
  const { data: c } = await sb.from("conexiones").select("espacio").eq("google_clave", clave).maybeSingle();
  if (!c) return null;
  const { data: e } = await sb.from("espacios").select("activo").eq("id", c.espacio).maybeSingle();
  return e && e.activo ? c.espacio : null;
}
async function ajustes(espacio: string) {
  const { data } = await sb.from("ajustes").select("data").eq("id", "general").eq("espacio", espacio).maybeSingle();
  return (data && data.data) || {};
}

// ---------- Guardar en el CRM ----------
type Entrada = {
  id: string; nombre: string; telefono: string; email: string; respuestas: [string, string][];
  origen: string; fuente: string; creado: string; texto: string; google: Record<string, string>; aviso: string;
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
  const asesor = (conf.googleLeads && conf.googleLeads.asesor) || (espacio === HDEZ ? ASESOR_PREDETERMINADO : null);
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
      const ids = Array.isArray(d.googleIds) ? d.googleIds : [];
      if (ids.includes(e.id)) return "repetido";
      d.googleIds = [...ids, e.id];
      d.actividades = [{ id: "a_" + e.id, tipo: "nota", texto: e.aviso + (e.fuente ? ": " + e.fuente : "") + (respuestas ? "\n" + respuestas : ""), fecha: e.creado }, ...(d.actividades || [])];
      if (!d.actualizado || e.creado > d.actualizado) d.actualizado = e.creado;
      if (!d.presupuesto && cuadra(presupuesto, d.operacion)) d.presupuesto = presupuesto;
      if (!d.email && e.email) d.email = e.email;
      await sb.from("leads").update({ data: d }).eq("id", mismo.id);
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
    google: e.google,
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

// ---------- 1) Formulario de un anuncio de Google Ads (webhook) ----------
const ESTANDAR: Record<string, string> = {
  FULL_NAME: "Nombre", FIRST_NAME: "Nombre", LAST_NAME: "Apellido", PHONE_NUMBER: "Teléfono", EMAIL: "Correo",
  WORK_EMAIL: "Correo del trabajo", WORK_PHONE: "Teléfono del trabajo", CITY: "Ciudad", REGION: "Estado",
  POSTAL_CODE: "Código postal", COUNTRY: "País", STREET_ADDRESS: "Dirección", COMPANY_NAME: "Empresa", JOB_TITLE: "Puesto",
};
// deno-lint-ignore no-explicit-any
async function googleAds(b: any) {
  // La clave dice de quién es el formulario: Hernández (GOOGLE_ADS_KEY) o un cliente del CRM (su clave).
  const espacio = await espacioDeClave(String(b.google_key || ""));
  if (!espacio) return responder({ error: "clave inválida" }, 401);
  const campos: Record<string, string> = {};
  const respuestas: [string, string][] = [];
  for (const c of Array.isArray(b.user_column_data) ? b.user_column_data : []) {
    const id = String(c.column_id || "").toUpperCase();
    const valor = corto(c.string_value);
    if (!valor) continue;
    if (["FULL_NAME", "FIRST_NAME", "LAST_NAME", "PHONE_NUMBER", "EMAIL"].includes(id)) campos[id] = valor;
    else respuestas.push([corto(c.column_name, 200) || ESTANDAR[id] || id.replace(/_/g, " ").toLowerCase(), valor]);
  }
  if (b.is_test) {
    // "Enviar datos de prueba" desde Google Ads: se confirma que la conexión funciona, sin crear un lead.
    console.log("Prueba de Google Ads recibida", JSON.stringify({ campos: Object.keys(campos), preguntas: respuestas.length }));
    return responder({ ok: true, prueba: true });
  }
  const leadId = corto(b.lead_id, 120);
  if (!leadId) return responder({ error: "falta lead_id" }, 400);
  const nombre = campos.FULL_NAME || [campos.FIRST_NAME, campos.LAST_NAME].filter(Boolean).join(" ") || "Lead de Google Ads";
  const creado = b.lead_submit_time && !isNaN(Date.parse(b.lead_submit_time)) ? new Date(b.lead_submit_time).toISOString() : new Date().toISOString();
  const google = {
    tipo: "Formulario del anuncio", leadId, formularioId: corto(b.form_id, 40), campanaId: corto(b.campaign_id, 40),
    grupoId: corto(b.adgroup_id, 40), anuncioId: corto(b.creative_id, 40), gclid: corto(b.gcl_id, 200),
  };
  const fuente = "formulario del anuncio" + (google.campanaId ? " · campaña " + google.campanaId : "");
  const r = await guardar({
    id: "google_" + leadId.replace(/[^A-Za-z0-9_-]/g, ""), nombre, telefono: telefonoMx(campos.PHONE_NUMBER || ""),
    email: (campos.EMAIL || "").toLowerCase(), respuestas, origen: "Google Ads", fuente, creado,
    texto: respuestas.map((x) => x.join(" ")).join(" "), google, aviso: "Volvió a dejar sus datos en Google Ads",
  }, espacio);
  console.log("lead google", leadId, r);
  return responder({ ok: true, resultado: r });
}

// ---------- 2) Formularios de la página web ----------
// deno-lint-ignore no-explicit-any
async function paginaWeb(b: any, origen: string) {
  if (!ORIGENES_WEB.includes(origen)) return responder({ error: "origen no permitido" }, 403, origen);
  if (b.botcheck) return responder({ ok: true }, 200, origen); // trampa para robots
  const nombre = corto(b.nombre, 120);
  const telefono = telefonoMx(corto(b.telefono, 40));
  const email = corto(b.email, 160).toLowerCase();
  if (nombre.length < 2 || digitos(telefono).length < 10) return responder({ error: "datos incompletos" }, 400, origen);
  const propiedad = corto(b.propiedad, 200);
  const interes = corto(b.interes, 120);
  // Propietarios que quieren vender su casa: solo llegan por correo (no son clientes compradores).
  if (/vender mi|rentar mi|mi propiedad/.test(norm(interes))) return responder({ ok: true, omitido: true }, 200, origen);
  const mensaje = corto(b.mensaje, 1500);
  const respuestas: [string, string][] = [];
  if (propiedad) respuestas.push(["Propiedad que le interesa", propiedad]);
  if (interes) respuestas.push(["Interés", interes]);
  if (mensaje) respuestas.push(["Mensaje", mensaje]);
  const pagina = corto(b.pagina, 300);
  if (pagina) respuestas.push(["Enviado desde", pagina]);
  // ¿Llegó por un anuncio de Google? (la página guarda el gclid o utm_source=google al entrar)
  const gclid = corto(b.gclid, 200);
  const utm = corto(b.utm_source, 60).toLowerCase();
  const campana = corto(b.utm_campaign, 120);
  const deGoogle = !!gclid || /google|adwords/.test(utm);
  const google = { tipo: "Formulario de la página web", gclid, utmSource: utm, campana, pagina };
  const fuente = "formulario de la página web" + (deGoogle ? " (llegó por un anuncio de Google" + (campana ? " · campaña «" + campana + "»" : "") + ")" : "");
  const r = await guardar({
    id: uid("web"), nombre, telefono, email, respuestas, origen: deGoogle ? "Google Ads" : "Página web", fuente,
    creado: new Date().toISOString(), texto: propiedad + " " + interes + " " + mensaje, google,
    aviso: "Volvió a escribir desde la página web",
  });
  console.log("lead web", r, deGoogle ? "google" : "");
  return responder({ ok: true }, 200, origen);
}

Deno.serve(async (req) => {
  const origen = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response("ok", { headers: cabeceras(origen) });
  if (req.method !== "POST") return new Response("CRM", { status: 200 });
  try {
    const texto = await req.text();
    if (texto.length > 20000) return responder({ error: "demasiado grande" }, 413, origen);
    const b = JSON.parse(texto || "{}");
    if ("google_key" in b || "user_column_data" in b) return await googleAds(b);
    return await paginaWeb(b, origen);
  } catch (e) {
    console.error(String((e as Error).message || e));
    return responder({ error: "no se pudo guardar" }, 500, origen);
  }
});
