// CRM Hernández Inmobiliaria · función "portales"
// Leads de portales inmobiliarios que solo avisan por correo (por ahora Inmuebles24, y Vivanuncios que llega con el
// mismo formato). Los avisos llegan a iCloud, una regla los reenvía al Gmail, y un programa de Google Apps Script
// (publicidad/script-inmuebles24.gs) manda aquí cada correo nuevo. Esta función lee el correo y crea el lead.
// El programa se identifica con la clave "portales" de la tabla claves (supabase/fase9-portales.sql).
// Asignación: todo va a Diego Hernández (asesor) y el aviso llega también a la cuenta master (ver asesorDe).
// Esta función se publica con "Verify JWT" apagado (el programa de Gmail no inicia sesión).
import { createClient } from "npm:@supabase/supabase-js@2";

const HDEZ = "00000000-0000-0000-0000-000000000001";
const ASESOR_PREDETERMINADO = "7765e2a9-1ae4-4572-b122-09d00dfe566f"; // Diego Hernández (asesor)

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const responder = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const norm = (t: string) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const digitos = (t: string) => String(t || "").replace(/\D/g, "");
function telefonoMx(t: string) {
  const d = digitos(t);
  return /^521?\d{10}$/.test(d) || /^133\d{8}$/.test(d) ? d.slice(-10) : d;
}
const uid = (p: string) => p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const corto = (t: unknown, max = 500) => String(t ?? "").replace(/[<>]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
function iguales(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}
// "2.199.990" o "3,871,000" -> número
const cantidad = (t: string) => { const n = Number(String(t || "").replace(/[.,](?=\d{3}(\D|$))/g, "").replace(",", ".")); return isFinite(n) ? n : 0; };

/* ---------- Apellido: si el interesado solo puso su nombre, se busca en su correo o en el remitente ---------- */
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
export function apellidoDe(nombre: string, email: string, remitente: string): { nombre: string; deDonde: string } {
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

/* ---------- Leer el correo de Inmuebles24 ---------- */
export type Aviso = {
  apellidoDe: string;
  ref: string; tipo: string; titulo: string; anunciante: string; codigoAviso: string; nombre: string; telefono: string;
  email: string; mensaje: string; precio: number; busca: string; rangoMin: number; rangoMax: number; zonas: string; operacion: string;
};
export function leerInmuebles24(asunto: string, de: string, cuerpo: string): Aviso {
  // Se respetan los dobles espacios: separan columnas y zonas cuando el correo viene sin saltos de línea.
  const t = String(cuerpo || "").replace(/\r/g, "").replace(/[\t\u00a0]/g, " ");
  const una = (re: RegExp, s = t) => { const m = s.match(re); return m ? corto(m[1], 300) : ""; };
  const ref = una(/REF:\s*#?\s*(\d+)/i, asunto) || una(/REF:\s*#?\s*(\d+)/i);
  const whatsapp = /whats\s*app/i.test(asunto);
  const titulo = una(/aviso\s+(.+?)\s*!?\s*C[ÓO]D:/i, asunto) || una(/aviso\s+(.+?)!/i, asunto);
  const anunciante = (una(/C[oó]digo del anunciante:\s*([A-Za-z0-9_.\-]+)/i) || una(/C[ÓO]D:\s*([A-Za-z0-9_.]+)/i, asunto)).toUpperCase();
  const codigoAviso = una(/C[oó]digo de aviso:\s*(\d+)/i);
  let nombre = una(/Nombre y apellido:\s*([^\n]+?)(?=\s*(?:\n|Tel[eé]fono:|E-?mail:|$))/i);
  if (!nombre) nombre = corto(String(de || "").replace(/<.*>/, "").replace(/"/g, "").replace(/\s*(mediante|via|vía)\s+(inmuebles24|vivanuncios).*/i, ""), 120);
  const telefono = telefonoMx(una(/Tel[eé]fono:\s*([+\d][\d\s().\-]{7,20})/i));
  let email = una(/E-?mail:\s*(?:mailto:)?\s*([^\s<>()\[\]]+@[^\s<>()\[\]]+\.[a-z]{2,})/i).toLowerCase();
  if (!email || /@usuarios\.(inmuebles24|vivanuncios)/.test(email)) {
    const r = una(/respuesta de este email ser[aá] enviada a:?\s*(?:mailto:)?\s*([^\s<>()\[\]]+@[^\s<>()\[\]]+\.[a-z]{2,})/i).toLowerCase();
    if (r && !/@usuarios\.(inmuebles24|vivanuncios)/.test(r)) email = r;
  }
  email = email.replace(/[.,;]+$/, "");
  const completo = apellidoDe(nombre, email, de);
  let mensaje = una(/mensaje que te enviaron:\s*([\s\S]+?)\s*(?=Datos del interesado|$)/i);
  mensaje = mensaje.replace(/^Pregunta:\s*/i, "");
  const precio = cantidad(una(/\bMN\s*\$?\s*([\d.,]{5,})/i));
  const rango = t.match(/MXN\s*\$?\s*([\d.,]+)\s*-\s*MXN\s*\$?\s*([\d.,]+)/i);
  const busca = una(/Tu contacto busca:\s*([^\n]+?)(?=\s*(?:\n|\$|MXN|$))/i);
  const zonasTxt = (t.match(/inmueble en:\s*([\s\S]+?)\s*(?=Ver perfil|Un aviso, el doble|La respuesta de este|$)/i) || [])[1] || "";
  let zonas = zonasTxt.split(/\n|,|\||\s{2,}/).map((z) => corto(z, 80)).filter((z) => z && z.length <= 60).join(", ").slice(0, 200);
  if (!zonas) zonas = corto(zonasTxt, 200);
  const operacion = /\brenta\b|alquiler/i.test(asunto + " " + busca) && !/venta/i.test(asunto) ? "Renta" : "Compra";
  return {
    ref, tipo: whatsapp ? "Consultó tu WhatsApp" : "Hizo una consulta", titulo, anunciante, codigoAviso, nombre: completo.nombre,
    apellidoDe: completo.deDonde, telefono,
    email, mensaje: corto(mensaje, 1500), precio, busca, rangoMin: rango ? cantidad(rango[1]) : 0, rangoMax: rango ? cantidad(rango[2]) : 0,
    zonas, operacion,
  };
}

/* ---------- Aviso al teléfono (función "avisos") ---------- */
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

// A quién va el lead: Diego decidió (14 dic 2026) que todo Inmuebles24 vaya a su cuenta de asesor, aunque el aviso
// diga "CÓD:MIGUEL" (el aviso avisa además a la cuenta master, como todos los leads).
// Se puede cambiar sin tocar código: ajustes.general.portales.asesor (para todos) o .anunciantes { "CODIGO": user_id }.
async function asesorDe(codigo: string, espacio: string) {
  const { data: conf } = await sb.from("ajustes").select("data").eq("id", "general").eq("espacio", espacio).maybeSingle();
  const p = (conf && conf.data && conf.data.portales) || {};
  const mapa = p.anunciantes || {};
  if (codigo && mapa[codigo]) return mapa[codigo] as string;
  if (p.asesor) return p.asesor as string;
  return espacio === HDEZ ? ASESOR_PREDETERMINADO : null;
}

async function guardar(a: Aviso, recibido: string, espacio = HDEZ) {
  const id = "i24_" + (a.ref || digitos(a.telefono) + "_" + recibido.slice(0, 10));
  const { data: ya } = await sb.from("leads").select("id").eq("id", id).maybeSingle();
  if (ya) return { resultado: "repetido", id };
  const asesor = await asesorDe(a.anunciante, espacio);
  const respuestas: [string, string][] = [];
  respuestas.push(["Qué hizo", a.tipo]);
  if (a.titulo) respuestas.push(["Aviso", a.titulo]);
  if (a.codigoAviso) respuestas.push(["Código de aviso", a.codigoAviso]);
  if (a.precio) respuestas.push(["Precio del aviso", "$" + a.precio.toLocaleString("en-US")]);
  if (a.mensaje) respuestas.push(["Mensaje", a.mensaje]);
  if (a.busca) respuestas.push(["Busca", a.busca]);
  if (a.rangoMax) respuestas.push(["Rango de precio", "$" + a.rangoMin.toLocaleString("en-US") + " a $" + a.rangoMax.toLocaleString("en-US")]);
  if (a.zonas) respuestas.push(["Zonas que le interesan", a.zonas]);
  if (a.anunciante) respuestas.push(["Código del anunciante", a.anunciante]);
  const lineas = respuestas.map(([k, v]) => k + ": " + v).join("\n");
  const presupuesto = a.operacion === "Renta" ? (a.rangoMax && a.rangoMax < 300000 ? a.rangoMax : null) : (a.rangoMax >= 300000 ? a.rangoMax : a.precio >= 300000 ? a.precio : null);

  // Si ese asesor ya tiene a este cliente vigente, se anota en su historial en vez de repetirlo.
  if (a.telefono.length >= 10) {
    const { data: mismos } = await sb.from("leads").select("id, data, asesor").eq("espacio", espacio).or("telefono_norm.eq." + a.telefono + ",telefono2_norm.eq." + a.telefono);
    // deno-lint-ignore no-explicit-any
    const vigente = (r: any) => { const g = (r.data && r.data.registro) || {}; return !g.valido || !g.vence || new Date(g.vence).getTime() > Date.now(); };
    const mismo = (mismos || []).find((r) => (r.asesor || null) === asesor && vigente(r));
    if (mismo) {
      const d = mismo.data;
      const refs = Array.isArray(d.portalRefs) ? d.portalRefs : [];
      if (refs.includes(id)) return { resultado: "repetido", id: mismo.id };
      d.portalRefs = [...refs, id];
      d.actividades = [{ id: "a_" + id, tipo: "nota", texto: "Volvió a escribir en Inmuebles24\n" + lineas, fecha: recibido }, ...(d.actividades || [])];
      if (!d.actualizado || recibido > d.actualizado) d.actualizado = recibido;
      if (!d.presupuesto && presupuesto) d.presupuesto = presupuesto;
      if (!d.email && a.email) d.email = a.email;
      await sb.from("leads").update({ data: d }).eq("id", mismo.id);
      await avisar(asesor, "Volvió a escribir · Inmuebles24", d.nombre || a.nombre, mismo.id, espacio);
      return { resultado: "actualizado", id: mismo.id };
    }
  }

  // Propiedad: si el nombre de una propiedad del CRM aparece en el título del aviso.
  const texto = " " + norm(a.titulo + " " + a.mensaje) + " ";
  const { data: props } = await sb.from("propiedades").select("id, data").eq("espacio", espacio);
  let prop: { id: string; titulo: string } | null = null;
  for (const p of props || []) {
    const t = norm(p.data && p.data.titulo);
    if (t.length >= 5 && texto.includes(" " + t + " ") && (!prop || t.length > norm(prop.titulo).length)) prop = { id: p.id, titulo: p.data.titulo };
  }
  const data = {
    nombre: a.nombre || "Lead de Inmuebles24", telefono: a.telefono, email: a.email, origen: "Inmuebles24", operacion: a.operacion,
    presupuesto, credito: "", zona: a.zonas.split(", ").slice(0, 3).join(", "),
    propiedadId: prop ? prop.id : null, etapa: "nuevo", prioridad: "Alta", motivoPerdida: "",
    notas: "Datos de Inmuebles24:\n" + lineas,
    creado: recibido, actualizado: recibido, asesor, portalRefs: [id],
    actividades: [{ id: uid("a"), tipo: "creado", texto: "Lead creado · origen: Inmuebles24 · " + a.tipo.toLowerCase() + (a.titulo ? " · " + a.titulo : "") + (a.apellidoDe ? " · apellido tomado del " + a.apellidoDe : ""), fecha: recibido }],
  };
  const { error } = await sb.from("leads").insert({ id, espacio, data });
  if (error) {
    if (/duplicate/i.test(error.message)) return { resultado: "repetido", id };
    throw new Error(error.message);
  }
  await avisar(asesor, "Nuevo lead · Inmuebles24", (a.nombre || "Sin nombre") + (prop ? " · " + prop.titulo : a.titulo ? " · " + a.titulo : ""), id, espacio);
  return { resultado: "nuevo", id };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("CRM", { status: 200 });
  try {
    const texto = await req.text();
    if (texto.length > 400000) return responder({ error: "demasiado grande" }, 413);
    const b = JSON.parse(texto || "{}");
    const { data: k } = await sb.from("claves").select("valor").eq("id", "portales").maybeSingle();
    if (!k || !iguales(String(req.headers.get("x-clave") || b.clave || ""), k.valor)) return responder({ error: "clave inválida" }, 401);
    if (b.prueba) return responder({ ok: true, prueba: true });
    const asunto = String(b.asunto || "");
    const cuerpo = String(b.texto || "") + "\n" + String(b.html_texto || "");
    const a = leerInmuebles24(asunto, String(b.de || ""), cuerpo);
    if (!a.telefono && !a.email) {
      console.log("Correo sin datos del interesado", corto(asunto, 160));
      return responder({ ok: false, error: "sin datos del interesado" }, 422);
    }
    const recibido = b.fecha && !isNaN(Date.parse(b.fecha)) ? new Date(b.fecha).toISOString() : new Date().toISOString();
    const r = await guardar(a, recibido);
    console.log("lead inmuebles24", a.ref, r.resultado, a.anunciante);
    return responder({ ok: true, ...r });
  } catch (e) {
    console.error(String((e as Error).message || e));
    return responder({ error: "no se pudo guardar" }, 500);
  }
});
