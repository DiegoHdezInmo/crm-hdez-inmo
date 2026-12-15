// CRM Hernández Inmobiliaria · función "meta-leads"
// 1) Meta (Facebook/Instagram) avisa aquí cada vez que alguien llena un formulario de un anuncio,
//    y el lead entra solo al CRM.
// 2) El administrador, desde Ajustes, revisa la conexión, conecta páginas y trae leads atrasados.
// 3) Cada lead nuevo que llega por el webhook se avisa al teléfono (función "avisos"); los atrasados no.
// Secretos (Supabase → Edge Functions → Secrets): META_APP_SECRET y META_SYSTEM_TOKEN.
// Nunca van en la página ni en este archivo.
import { createClient } from "npm:@supabase/supabase-js@2";

const GRAPH = "https://graph.facebook.com/v27.0";
// Palabra que Meta repite al verificar el webhook. No es secreta: lo que protege es la firma.
const VERIFICACION = "hdez-crm-meta";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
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
const SECRETO = Deno.env.get("META_APP_SECRET") || "";
const TOKEN = Deno.env.get("META_SYSTEM_TOKEN") || Deno.env.get("META_SISTEM_TOKEN") || ""; // también acepta el nombre con el que se guardó

// ---------- Meta Graph API ----------
async function graph(ruta: string, token: string, metodo = "GET") {
  const sep = ruta.includes("?") ? "&" : "?";
  const r = await fetch(GRAPH + ruta + sep + "access_token=" + encodeURIComponent(token), { method: metodo });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error((j.error && j.error.message) || "Meta respondió " + r.status);
  return j;
}
const tokensPagina = new Map<string, { token: string; nombre: string }>();
async function pagina(id: string) {
  if (!tokensPagina.has(id)) {
    const j = await graph("/" + id + "?fields=name,access_token", TOKEN);
    if (!j.access_token) throw new Error("El usuario del sistema no tiene acceso a la página " + id);
    tokensPagina.set(id, { token: j.access_token, nombre: j.name });
  }
  return tokensPagina.get(id)!;
}
const nombresForm = new Map<string, string>();
async function nombreFormulario(id: string, token: string) {
  if (!id) return "";
  if (!nombresForm.has(id)) {
    try { nombresForm.set(id, (await graph("/" + id + "?fields=name", token)).name || ""); } catch { nombresForm.set(id, ""); }
  }
  return nombresForm.get(id)!;
}

// ---------- Firma de Meta ----------
async function firmaValida(cuerpo: string, firma: string) {
  if (!SECRETO || !firma.startsWith("sha256=")) return false;
  const llave = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRETO), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", llave, new TextEncoder().encode(cuerpo)));
  const hex = Array.from(mac).map((b) => b.toString(16).padStart(2, "0")).join("");
  const esperada = firma.slice(7);
  if (hex.length !== esperada.length) return false;
  let dif = 0;
  for (let i = 0; i < hex.length; i++) dif |= hex.charCodeAt(i) ^ esperada.charCodeAt(i);
  return dif === 0;
}

// ---------- Utilidades ----------
const norm = (t: string) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const digitos = (t: string) => String(t || "").replace(/\D/g, "");
// Se guardan 10 dígitos cuando trae la lada de México (52 o 521) o el "1" que a veces agrega Meta antes de un 33.
// Un número de EE. UU./Canadá (+1 de otra zona) se guarda completo para que WhatsApp marque bien; igual cuenta con sus 10 dígitos.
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

const ETIQUETAS: Record<string, string> = {
  full_name: "Nombre", first_name: "Nombre", last_name: "Apellido", phone_number: "Teléfono", email: "Correo",
  city: "Ciudad", state: "Estado", zip_code: "Código postal", street_address: "Dirección", job_title: "Puesto", company_name: "Empresa",
};
const etiqueta = (k: string) => ETIQUETAS[k] || k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

// ---------- Presupuesto a partir de las respuestas del formulario ----------
// "4.5 mdp" -> 4500000 · "de $3,300,000 a $3,700,000" -> el tope (3700000)
// "¿Te interesa entre $3,506,000 y $4,116,000?: sí" -> 4116000 · "¿$16,500 mensuales se ajusta?: sí" -> 16500
const normP = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
function montos(t, compra) {
  const s = String(t || "").toLowerCase().replace(/_/g, " ").replace(/[’´']/g, ",");
  const mill = /(^|[\d\s$])m(dp|illon|illones)?(?![a-z])/.test(s);
  const miles = /\d\s*(mil|k)(?![a-z])/.test(s);
  const out = [];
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
function presupuestoDe(pares) {
  let confirmado = 0, escrito = 0;
  for (const [pregunta, respuesta] of pares) {
    const q = normP(pregunta);
    if (!/presupuesto|precio|monto|rango/.test(q)) continue;
    const compra = !/renta|mensual|arrend/.test(q);
    const minimo = compra ? 300000 : 1000;
    const r = normP(respuesta);
    if (/test lead/.test(r)) continue;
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
// Un monto de renta solo va en un lead de renta, y uno de compra solo desde un millón (lo demás queda en las notas).
const cuadra = (p, operacion) => (p && (operacion === "Renta" ? p < 300000 : p >= 1000000) ? p : null);

// Cada espacio (Hernández y cada cliente del CRM) tiene sus ajustes. El webhook y el token de los secretos son de
// Hernández; cada cliente conecta su propio Meta (tabla conexiones) y sus leads se traen cada 5 minutos.
const HDEZ = "00000000-0000-0000-0000-000000000001";
// deno-lint-ignore no-explicit-any
type Espacio = { espacio: string; conf: any };
async function ajustesDe(espacio: string): Promise<Espacio> {
  const { data } = await sb.from("ajustes").select("data").eq("id", "general").eq("espacio", espacio).maybeSingle();
  return { espacio, conf: (data && data.data) || {} };
}

// ---------- Aviso al teléfono (función "avisos") ----------
// Avisa al asesor del lead y al administrador. Si falla, el lead ya quedó guardado igual.
async function avisar(asesor: string | null, titulo: string, cuerpo: string, lead: string, espacio: string) {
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

// ---------- Guardar un lead de Meta en el CRM ----------
// deno-lint-ignore no-explicit-any
async function guardarLead(lead: any, paginaId: string, esp: Espacio, conAviso = false) {
  const { espacio, conf } = esp;
  const id = "meta_" + lead.id;
  const { data: ya } = await sb.from("leads").select("id").eq("id", id).maybeSingle();
  if (ya) return "repetido";

  const pag = await pagina(paginaId);
  const campos: Record<string, string> = {};
  for (const f of lead.field_data || []) campos[f.name] = (f.values || []).join(", ");
  // Algunos formularios piden nombre, teléfono o correo como preguntas propias ("Nombre completo", "Número de teléfono"...).
  const usados = ["full_name", "first_name", "last_name", "phone_number", "email"];
  const buscar = (re: RegExp) => { const k = Object.keys(campos).find((x) => !usados.includes(x) && re.test(norm(x))); if (k) usados.push(k); return k ? campos[k] : ""; };
  let nombre = campos.full_name || [campos.first_name, campos.last_name].filter(Boolean).join(" ") || buscar(/nombre/) || "Lead de Meta";
  const telefono = telefonoMx(campos.phone_number || buscar(/telefono|celular|whatsapp|movil|phone/) || "");
  const email = (campos.email || buscar(/correo|e.?mail/) || "").trim().toLowerCase();
  const conApellido = apellidoDe(nombre, email, "");
  nombre = conApellido.nombre;
  const extras = Object.keys(campos).filter((k) => !usados.includes(k));
  const respuestas = extras.map((k) => etiqueta(k) + ": " + campos[k]).join("\n");
  const presupuesto = presupuestoDe(extras.map((k) => [etiqueta(k), campos[k]]));
  const formulario = await nombreFormulario(lead.form_id, pag.token);
  const plataforma = lead.platform === "ig" ? "Instagram" : lead.platform === "fb" ? "Facebook" : "";
  const ahora = new Date().toISOString();
  const creado = lead.created_time ? new Date(lead.created_time).toISOString() : ahora;
  const fuente = [formulario && "formulario «" + formulario + "»", lead.campaign_name && "campaña «" + lead.campaign_name + "»", plataforma].filter(Boolean).join(" · ");

  // ¿Ese asesor ya tiene a este cliente vigente? Se anota en su historial en vez de repetirlo.
  // Si lo tiene otro asesor, se registra de nuevo y la base de datos lo marca como duplicado
  // (el cliente es de quien lo registró primero; ver supabase/fase3.sql).
  const regla = (conf.metaPaginas || {})[paginaId] || {};
  const asesor = regla.asesor || null;
  if (telefono.length >= 10) {
    // Busca en los dos celulares. Si el registro de ese asesor ya venció (3 meses), entra como registro nuevo.
    const { data: mismos } = await sb.from("leads").select("id, data, asesor").eq("espacio", espacio).or("telefono_norm.eq." + telefono + ",telefono2_norm.eq." + telefono);
    const vigente = (r) => { const g = (r.data && r.data.registro) || {}; return !g.valido || !g.vence || new Date(g.vence).getTime() > Date.now(); };
    const mismo = (mismos || []).find((r) => (r.asesor || null) === asesor && vigente(r));
    if (mismo) {
      const d = mismo.data;
      // Se recuerda qué envíos de Meta ya se anotaron, para no repetir la nota si se vuelve a sincronizar.
      const ids = Array.isArray(d.metaIds) ? d.metaIds : [];
      if (ids.includes(String(lead.id))) return "repetido";
      d.metaIds = [...ids, String(lead.id)];
      d.actividades = [{ id: "a_meta_" + lead.id, tipo: "nota", texto: "Volvió a dejar sus datos en Meta" + (fuente ? ": " + fuente : "") + (respuestas ? "\n" + respuestas : ""), fecha: creado }, ...(d.actividades || [])];
      if (!d.actualizado || creado > d.actualizado) d.actualizado = creado;
      if (!d.presupuesto && cuadra(presupuesto, d.operacion)) d.presupuesto = presupuesto;
      await sb.from("leads").update({ data: d }).eq("id", mismo.id);
      if (conAviso) await avisar(asesor, "Volvió a escribir · " + (plataforma || "Meta Ads"), d.nombre || nombre, mismo.id, espacio);
      return "actualizado";
    }
  }

  // Propiedad: si el nombre de una propiedad aparece en la campaña, el conjunto, el anuncio o el formulario.
  const texto = " " + norm([lead.campaign_name, lead.adset_name, lead.ad_name, formulario].join(" ")) + " ";
  const { data: props } = await sb.from("propiedades").select("id, data").eq("espacio", espacio);
  let prop: { id: string; titulo: string; operacion: string } | null = null;
  for (const p of props || []) {
    const t = norm(p.data && p.data.titulo);
    if (t.length >= 5 && texto.includes(" " + t + " ") && (!prop || t.length > norm(prop.titulo).length)) {
      prop = { id: p.id, titulo: p.data.titulo, operacion: p.data.operacion };
    }
  }
  const todoTexto = norm(texto + " " + respuestas);
  const operacion = prop ? (prop.operacion === "Renta" ? "Renta" : "Compra") : / rent|arrend|mensual/.test(" " + todoTexto) ? "Renta" : "Compra";
  const r = norm(respuestas);
  const credito = /cofinavit/.test(r) ? "Cofinavit" : /infonavit/.test(r) ? "INFONAVIT" : /fovissste/.test(r) ? "FOVISSSTE" : /bancari|hipotec|banco/.test(r) ? "Bancario" : /contado/.test(r) ? "Contado" : "";

  const data = {
    nombre, telefono, email, origen: "Meta Ads", operacion, presupuesto: cuadra(presupuesto, operacion), credito, zona: campos.city || "",
    propiedadId: prop ? prop.id : null, etapa: "nuevo", prioridad: "Alta", motivoPerdida: "",
    notas: respuestas ? "Respuestas del formulario:\n" + respuestas : "",
    creado, actualizado: creado, asesor,
    meta: {
      leadgenId: lead.id, paginaId, pagina: pag.nombre, formularioId: lead.form_id || "", formulario,
      campana: lead.campaign_name || "", conjunto: lead.adset_name || "", anuncio: lead.ad_name || "", plataforma,
    },
    actividades: [{ id: uid("a"), tipo: "creado", texto: "Lead creado · origen: Meta Ads" + (fuente ? " · " + fuente : "") + (conApellido.deDonde ? " · apellido tomado del " + conApellido.deDonde : ""), fecha: creado }],
  };
  const { error } = await sb.from("leads").insert({ id, espacio, data });
  if (error) {
    if (/duplicate/i.test(error.message)) return "repetido";
    throw new Error(error.message);
  }
  if (conAviso) await avisar(asesor, "Nuevo lead · " + (plataforma || "Meta Ads"), nombre + (prop ? " · " + prop.titulo : ""), id, espacio);
  return "nuevo";
}

const CAMPOS_LEAD = "id,created_time,field_data,form_id,platform,ad_name,adset_name,campaign_name";
async function leerLead(leadgenId: string, token: string) {
  try { return await graph("/" + leadgenId + "?fields=" + CAMPOS_LEAD, token); }
  catch { return await graph("/" + leadgenId + "?fields=id,created_time,field_data,form_id,platform", token); }
}

// ---------- Aviso de Meta (webhook) ----------
async function webhook(req: Request) {
  const cuerpo = await req.text();
  if (!(await firmaValida(cuerpo, req.headers.get("x-hub-signature-256") || ""))) return new Response("firma inválida", { status: 401 });
  const esp = await ajustesDe(HDEZ);
  const aviso = JSON.parse(cuerpo || "{}");
  for (const entrada of aviso.entry || []) {
    for (const cambio of entrada.changes || []) {
      if (cambio.field !== "leadgen") continue;
      const v = cambio.value || {};
      const paginaId = String(v.page_id || entrada.id || "");
      const regla = (esp.conf.metaPaginas || {})[paginaId];
      if (regla && regla.activa === false) continue;
      try {
        const { token } = await pagina(paginaId);
        const lead = await leerLead(String(v.leadgen_id), token);
        console.log("lead", v.leadgen_id, await guardarLead(lead, paginaId, esp, true));
      } catch (e) {
        console.error("No se pudo guardar el lead", v.leadgen_id, String((e as Error).message || e));
      }
    }
  }
  return new Response("ok");
}

// ---------- Clientes del CRM: su propio Meta ----------
// Trae los leads de los formularios de una página desde "desde" (segundos). conAviso: avisar al teléfono los recientes.
// deno-lint-ignore no-explicit-any
async function traerDePagina(pid: string, token: string, desde: number, esp: Espacio, cuenta: Record<string, number>, conAviso: (lead: any) => boolean) {
  const forms = await graph("/" + pid + "/leadgen_forms?fields=id,name&limit=100", token);
  for (const f of forms.data || []) {
    nombresForm.set(f.id, f.name || "");
    const filtro = encodeURIComponent(JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: desde }]));
    let ruta: string | null = "/" + f.id + "/leads?fields=" + CAMPOS_LEAD + "&limit=100&filtering=" + filtro;
    let vueltas = 0;
    while (ruta && vueltas++ < 20) {
      let j;
      try { j = await graph(ruta, token); } catch { j = await graph(ruta.replace(CAMPOS_LEAD, "id,created_time,field_data,form_id,platform"), token); }
      for (const lead of j.data || []) {
        lead.form_id = lead.form_id || f.id;
        try { cuenta[await guardarLead(lead, pid, esp, conAviso(lead))]++; } catch (e) { cuenta.error++; console.error(String((e as Error).message || e)); }
      }
      const sig = j.paging && j.paging.next;
      ruta = sig ? sig.replace(GRAPH, "").replace(/([?&])access_token=[^&]*&?/, "$1") : null;
    }
  }
}

// deno-lint-ignore no-explicit-any
async function revisarCliente(c: any, desde: number) {
  const cuenta: Record<string, number> = { nuevo: 0, actualizado: 0, repetido: 0, error: 0 };
  const esp = await ajustesDe(c.espacio);
  const reglas = esp.conf.metaPaginas || {};
  const reciente = Date.now() - 30 * 60000; // solo se avisa al teléfono lo de la última media hora
  try {
    const j = await graph("/me/accounts?fields=id,name,access_token&limit=100", c.meta_token);
    const paginas = [];
    for (const p of j.data || []) {
      tokensPagina.set(p.id, { token: p.access_token, nombre: p.name });
      paginas.push({ id: p.id, nombre: p.name });
      if (reglas[p.id] && reglas[p.id].activa === false) continue;
      await traerDePagina(p.id, p.access_token, desde, esp, cuenta, (lead) => new Date(lead.created_time || 0).getTime() > reciente);
    }
    await sb.from("conexiones").update({ meta_revisado: new Date().toISOString(), meta_error: null, meta_paginas: paginas }).eq("espacio", c.espacio);
  } catch (e) {
    const msg = String((e as Error).message || e);
    await sb.from("conexiones").update({ meta_error: msg.slice(0, 300) }).eq("espacio", c.espacio);
    throw e;
  }
  return cuenta;
}

// Reloj de la base de datos (cada 5 minutos): todos los clientes conectados y activos.
async function revisarClientes() {
  const { data: activos } = await sb.from("espacios").select("id").eq("activo", true).neq("id", HDEZ);
  const ids = (activos || []).map((e) => e.id);
  if (!ids.length) return { clientes: 0 };
  const { data: lista } = await sb.from("conexiones").select("espacio, meta_token, meta_revisado").in("espacio", ids).not("meta_token", "is", null);
  let ok = 0, nuevos = 0;
  for (const c of lista || []) {
    // Desde la última revisión (con 15 minutos de margen); la primera vez, el último día.
    const ultima = c.meta_revisado ? new Date(c.meta_revisado).getTime() - 15 * 60000 : Date.now() - 86400000;
    try { const r = await revisarCliente(c, Math.floor(Math.max(ultima, Date.now() - 2 * 86400000) / 1000)); ok++; nuevos += r.nuevo; }
    catch (e) { console.error("cliente", c.espacio, String((e as Error).message || e)); }
  }
  return { clientes: (lista || []).length, ok, nuevos };
}

async function claveReloj(clave: string) {
  if (!clave) return false;
  const { data } = await sb.from("claves").select("valor").eq("id", "clientes").maybeSingle();
  return !!data && data.valor === clave;
}

// Acciones del líder de un cliente (nunca regresan el token).
// deno-lint-ignore no-explicit-any
async function accionCliente(uid: string, accion: string, b: any) {
  const { data: yo } = await sb.from("equipo").select("rol, espacio").eq("user_id", uid).maybeSingle();
  if (!yo || yo.rol !== "admin" || !yo.espacio || yo.espacio === HDEZ) return responder({ error: "Solo el líder de tu inmobiliaria puede hacer esto." }, 403);
  const espacio: string = yo.espacio;
  const { data: e } = await sb.from("espacios").select("activo").eq("id", espacio).maybeSingle();
  if (!e || !e.activo) return responder({ error: "Tu cuenta está suspendida." }, 403);
  const { data: c } = await sb.from("conexiones").select("*").eq("espacio", espacio).maybeSingle();

  if (accion === "cliente_estado") {
    if (!c || !c.meta_token) return responder({ ok: true, conectado: false });
    return responder({ ok: true, conectado: true, nombre: c.meta_nombre, paginas: c.meta_paginas, cuentas: c.meta_cuentas, revisado: c.meta_revisado, error: c.meta_error });
  }

  if (accion === "cliente_conectar") {
    const token = String(b.token || "").replace(/\s+/g, "");
    if (token.length < 60) return responder({ error: "Ese token no parece completo. Cópialo otra vez desde Meta (es un texto muy largo)." }, 400);
    let yoMeta;
    try { yoMeta = await graph("/me?fields=id,name", token); }
    catch (err) { return responder({ error: "Meta no aceptó el token: " + String((err as Error).message || err) }, 400); }
    let paginas: { id: string; nombre: string; token: string }[] = [];
    try { paginas = ((await graph("/me/accounts?fields=id,name,access_token&limit=100", token)).data || []).map((p: { id: string; name: string; access_token: string }) => ({ id: p.id, nombre: p.name, token: p.access_token })); } catch { /* sin páginas */ }
    let cuentas: { id: string; nombre: string }[] = [];
    try { cuentas = ((await graph("/me/adaccounts?fields=account_id,name&limit=100", token)).data || []).map((a: { account_id: string; name: string }) => ({ id: String(a.account_id), nombre: a.name })); } catch { /* sin cuentas */ }
    if (!paginas.length && !cuentas.length) return responder({ error: "El token sí funciona, pero no tiene acceso a ninguna página ni cuenta publicitaria. Revisa el paso 4 de la guía (asignar activos)." }, 400);
    // ¿Puede leer formularios? (permiso leads_retrieval y acceso a clientes potenciales de la página)
    const avisos: string[] = [];
    for (const p of paginas) {
      try { await graph("/" + p.id + "/leadgen_forms?limit=1", p.token); }
      catch (err) { avisos.push(p.nombre + ": " + String((err as Error).message || err)); }
    }
    if (!paginas.length) avisos.push("No tiene acceso a ninguna página: los leads no llegarán (solo el gasto).");
    if (!cuentas.length) avisos.push("No tiene acceso a ninguna cuenta publicitaria: el gasto no se verá en Publicidad.");
    const { error } = await sb.from("conexiones").upsert({
      espacio, meta_token: token, meta_nombre: yoMeta.name || "", meta_paginas: paginas.map(({ id, nombre }) => ({ id, nombre })),
      meta_cuentas: cuentas, meta_revisado: null, meta_error: avisos.join(" · ").slice(0, 300) || null, actualizado: new Date().toISOString(),
    });
    if (error) return responder({ error: error.message }, 400);
    return responder({ ok: true, nombre: yoMeta.name, paginas: paginas.map(({ id, nombre }) => ({ id, nombre })), cuentas, avisos });
  }

  if (accion === "cliente_desconectar") {
    await sb.from("conexiones").update({ meta_token: null, meta_nombre: null, meta_paginas: [], meta_cuentas: [], meta_error: null, actualizado: new Date().toISOString() }).eq("espacio", espacio);
    return responder({ ok: true });
  }

  if (accion === "cliente_sincronizar") {
    if (!c || !c.meta_token) return responder({ error: "Primero conecta tu Meta." }, 400);
    const dias = Math.min(Math.max(Number(b.dias) || 7, 1), 90);
    try { return responder({ ok: true, ...(await revisarCliente(c, Math.floor(Date.now() / 1000) - dias * 86400)) }); }
    catch (err) { return responder({ error: "Meta respondió: " + String((err as Error).message || err) }, 400); }
  }

  return responder({ error: "Acción desconocida." }, 400);
}

// ---------- Acciones del administrador ----------
// deno-lint-ignore no-explicit-any
async function accionAdmin(req: Request, b: any) {
  if (String(b.accion || "") === "clientes") {
    if (!(await claveReloj(req.headers.get("x-clave") || String(b.clave || "")))) return responder({ error: "Clave incorrecta" }, 403);
    return responder({ ok: true, ...(await revisarClientes()) });
  }
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: quien } = await sb.auth.getUser(jwt);
  const uidUsuario = quien && quien.user && quien.user.id;
  if (!uidUsuario) return responder({ error: "Inicia sesión de nuevo." }, 401);
  if (await faltaCodigo(sb, jwt, uidUsuario)) return responder({ error: SIN_CODIGO }, 401);
  if (String(b.accion || "").startsWith("cliente_")) return await accionCliente(uidUsuario, String(b.accion), b);
  const { data: dueno } = await sb.from("dueno").select("user_id").maybeSingle();
  if (!dueno || dueno.user_id !== uidUsuario) return responder({ error: "Solo el administrador puede hacer esto." }, 403);
  if (!SECRETO || !TOKEN) return responder({ ok: true, configurado: false, falta: [!SECRETO && "META_APP_SECRET", !TOKEN && "META_SYSTEM_TOKEN"].filter(Boolean) });

  const accion = String(b.accion || "");
  if (accion === "estado") {
    const j = await graph("/me/accounts?fields=id,name,access_token&limit=100", TOKEN);
    const paginas = [];
    for (const p of j.data || []) {
      tokensPagina.set(p.id, { token: p.access_token, nombre: p.name });
      let suscrita = false;
      try {
        const s = await graph("/" + p.id + "/subscribed_apps", p.access_token);
        suscrita = (s.data || []).some((a: { subscribed_fields?: string[] }) => (a.subscribed_fields || []).includes("leadgen"));
      } catch { /* sin permiso para revisar */ }
      paginas.push({ id: p.id, nombre: p.name, suscrita });
    }
    return responder({ ok: true, configurado: true, paginas });
  }

  const paginaId = String(b.pagina_id || "");
  if (accion === "conectar" || accion === "desconectar") {
    if (!paginaId) return responder({ error: "Falta la página." }, 400);
    const { token } = await pagina(paginaId);
    await graph("/" + paginaId + "/subscribed_apps" + (accion === "conectar" ? "?subscribed_fields=leadgen" : ""), token, accion === "conectar" ? "POST" : "DELETE");
    return responder({ ok: true });
  }

  if (accion === "sincronizar") {
    // Trae los leads de los últimos días de las páginas conectadas (por si alguno no llegó).
    const esp = await ajustesDe(HDEZ);
    const conf = esp.conf;
    const dias = Math.min(Math.max(Number(b.dias) || 7, 1), 90);
    const desde = Math.floor(Date.now() / 1000) - dias * 86400;
    const ids = paginaId ? [paginaId] : Object.keys(conf.metaPaginas || {}).filter((k) => conf.metaPaginas[k].activa);
    const cuenta: Record<string, number> = { nuevo: 0, actualizado: 0, repetido: 0, error: 0 };
    for (const pid of ids) {
      const { token } = await pagina(pid);
      const forms = await graph("/" + pid + "/leadgen_forms?fields=id,name&limit=100", token);
      for (const f of forms.data || []) {
        nombresForm.set(f.id, f.name || "");
        const filtro = encodeURIComponent(JSON.stringify([{ field: "time_created", operator: "GREATER_THAN", value: desde }]));
        let ruta: string | null = "/" + f.id + "/leads?fields=" + CAMPOS_LEAD + "&limit=100&filtering=" + filtro;
        let vueltas = 0;
        while (ruta && vueltas++ < 20) {
          let j;
          try { j = await graph(ruta, token); } catch { j = await graph(ruta.replace(CAMPOS_LEAD, "id,created_time,field_data,form_id,platform"), token); }
          for (const lead of j.data || []) {
            lead.form_id = lead.form_id || f.id;
            try { cuenta[await guardarLead(lead, pid, esp)]++; } catch (e) { cuenta.error++; console.error(String((e as Error).message || e)); }
          }
          const sig = j.paging && j.paging.next;
          ruta = sig ? sig.replace(GRAPH, "").replace(/([?&])access_token=[^&]*&?/, "$1") : null;
        }
      }
    }
    return responder({ ok: true, ...cuenta });
  }

  return responder({ error: "Acción desconocida." }, 400);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = new URL(req.url);
    if (req.method === "GET") {
      // Meta verifica la dirección al configurar el webhook.
      if (url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === VERIFICACION) {
        return new Response(url.searchParams.get("hub.challenge") || "", { status: 200 });
      }
      return new Response("CRM Hernández Inmobiliaria", { status: 200 });
    }
    if (req.headers.get("x-hub-signature-256")) return await webhook(req);
    return await accionAdmin(req, await req.json().catch(() => ({})));
  } catch (e) {
    return responder({ error: String((e as Error).message || e) }, 500);
  }
});
