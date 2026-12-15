// CRM Hernández Inmobiliaria · función "avisos"
// Manda notificaciones (avisos) de leads nuevos y de tareas con hora a los teléfonos, tablets y computadoras donde
// alguien tocó "Activar avisos" en Ajustes. Funciona aunque la app esté cerrada.
//  - Desde la app (con la sesión del usuario): suscribir, quitar y probar.
//  - Desde las funciones meta-leads y google-leads (con la llave secreta de Supabase): avisar de un lead.
// Avisa al asesor del lead y al administrador.
// Secreto (Supabase → Edge Functions → Secrets): VAPID_PRIVATE. Nunca va en la página ni en este archivo.
// Se publica con "Verify JWT" apagado: la función revisa por sí misma quién la llama.
import { createClient } from "npm:@supabase/supabase-js@2";

// Clave pública de los avisos (no es secreta; la misma está en js/nube.js).
const VAPID_PUBLICA = "BDZuUmZmyeKWJJGQ327J6_Bb6baCmhQM94mHAaMEem0YdUGO9Jhi9Bmd83MwAishHHu72NxdKVdMFdVmHdpFTwo";
const VAPID_PRIVADA = Deno.env.get("VAPID_PRIVATE") || "";
const CONTACTO = "https://app.hernandezinmobiliaria.com";
const LLAVE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const HDEZ = "00000000-0000-0000-0000-000000000001"; // espacio de Hernández Inmobiliaria

const sb = createClient(Deno.env.get("SUPABASE_URL")!, LLAVE, { auth: { persistSession: false, autoRefreshToken: false } });

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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

// ---------- Utilidades ----------
const te = new TextEncoder();
function b64u(bytes: Uint8Array) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deB64u(t: string) {
  const s = atob(t.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((t.length + 3) % 4));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
function unir(...partes: Uint8Array[]) {
  const out = new Uint8Array(partes.reduce((n, p) => n + p.length, 0));
  let i = 0;
  for (const p of partes) { out.set(p, i); i += p.length; }
  return out;
}
function iguales(a: string, b: string) {
  if (!a || !b || a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}
async function hkdf(sal: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const k = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: sal, info }, k, bytes * 8));
}

// ---------- Firma VAPID (quién manda el aviso) ----------
let firmaCache: { aud: string; token: string; vence: number }[] = [];
async function firmaVapid(aud: string) {
  const ahora = Math.floor(Date.now() / 1000);
  const previa = firmaCache.find((f) => f.aud === aud && f.vence - ahora > 3600);
  if (previa) return previa.token;
  const pub = deB64u(VAPID_PUBLICA);
  const llave = await crypto.subtle.importKey(
    "jwk",
    { kty: "EC", crv: "P-256", x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), d: VAPID_PRIVADA, ext: true },
    { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"],
  );
  const vence = ahora + 12 * 3600;
  const parte = b64u(te.encode(JSON.stringify({ typ: "JWT", alg: "ES256" }))) + "." + b64u(te.encode(JSON.stringify({ aud, exp: vence, sub: CONTACTO })));
  const firma = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, llave, te.encode(parte)));
  const token = parte + "." + b64u(firma);
  firmaCache = [...firmaCache.filter((f) => f.aud !== aud), { aud, token, vence }];
  return token;
}

// ---------- Cifrado del aviso (RFC 8291, aes128gcm) ----------
export async function cifrar(texto: Uint8Array, p256dh: string, auth: string, fijo?: { privada: CryptoKeyPair; sal: Uint8Array }) {
  const uaPub = deB64u(p256dh);
  const secreto = deB64u(auth);
  const par = fijo ? fijo.privada : (await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"])) as CryptoKeyPair;
  const asPub = new Uint8Array(await crypto.subtle.exportKey("raw", par.publicKey));
  const uaLlave = await crypto.subtle.importKey("raw", uaPub, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const compartido = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: uaLlave }, par.privateKey, 256));
  const ikm = await hkdf(secreto, compartido, unir(te.encode("WebPush: info\0"), uaPub, asPub), 32);
  const sal = fijo ? fijo.sal : crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(sal, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(sal, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const llave = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const cifrado = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, llave, unir(texto, new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // 4096
  return unir(sal, rs, new Uint8Array([asPub.length]), asPub, cifrado);
}

// deno-lint-ignore no-explicit-any
async function enviarA(s: any, datos: Record<string, unknown>) {
  const cuerpo = await cifrar(te.encode(JSON.stringify(datos)), s.p256dh, s.auth);
  const aud = new URL(s.endpoint).origin;
  const res = await fetch(s.endpoint, {
    method: "POST",
    headers: {
      "Authorization": "vapid t=" + (await firmaVapid(aud)) + ", k=" + VAPID_PUBLICA,
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      "TTL": "86400",
      "Urgency": "high",
    },
    body: cuerpo,
  });
  if (res.status === 404 || res.status === 410) {
    await sb.from("avisos_push").delete().eq("endpoint", s.endpoint);
    return "caducado";
  }
  if (!res.ok) {
    console.error("Aviso rechazado", res.status, aud, (await res.text()).slice(0, 200));
    return "error";
  }
  await sb.from("avisos_push").update({ usado: new Date().toISOString() }).eq("endpoint", s.endpoint);
  return "ok";
}

async function avisarUsuarios(usuarios: string[], datos: Record<string, unknown>) {
  if (!VAPID_PRIVADA) { console.error("Falta el secreto VAPID_PRIVATE"); return { enviados: 0, fallidos: 0 }; }
  const ids = [...new Set(usuarios.filter(Boolean))];
  if (!ids.length) return { enviados: 0, fallidos: 0 };
  const { data: subs } = await sb.from("avisos_push").select("endpoint, usuario, p256dh, auth").in("usuario", ids);
  const { data: equipo } = await sb.from("equipo").select("user_id, sin_marca, rol").in("user_id", ids);
  const sinMarca = new Set((equipo || []).filter((e) => e.sin_marca && e.rol !== "admin").map((e) => e.user_id));
  let enviados = 0, fallidos = 0;
  await Promise.all((subs || []).map(async (s) => {
    try {
      const r = await enviarA(s, { ...datos, icono: sinMarca.has(s.usuario) ? "assets/app/neutro-192.png" : "assets/app/marca-192.png" });
      if (r === "ok") enviados++; else fallidos++;
    } catch (e) {
      fallidos++;
      console.error("No se pudo mandar el aviso", String((e as Error).message || e));
    }
  }));
  return { enviados, fallidos };
}

// Administradores (líder) del espacio de un usuario: cada inmobiliaria solo avisa a su propio líder.
async function adminsDe(usuario: string | null, espacio?: string | null) {
  let esp = espacio || null;
  if (!esp && usuario) {
    const { data: e } = await sb.from("equipo").select("espacio").eq("user_id", usuario).maybeSingle();
    esp = e ? e.espacio : null;
  }
  const { data } = await sb.from("equipo").select("user_id").eq("rol", "admin").eq("espacio", esp || HDEZ);
  return (data || []).map((a) => a.user_id);
}

// ---------- Tareas con hora ----------
// La app guarda en cada tarea "avisarEn" (fecha y hora exactas, en UTC). Se avisa al asesor de la tarea
// (o a quien la creó; si no hay nadie, a los administradores). La tabla avisos_tareas evita avisar dos veces.
async function avisarTareas() {
  const ahora = new Date();
  const desde = new Date(ahora.getTime() - 6 * 3600 * 1000).toISOString(); // si algo se atrasó, aún avisa hasta 6 h después
  const { data: tareas, error } = await sb.from("tareas").select("id, data, asesor, creado_por, espacio")
    .gte("data->>avisarEn", desde).lte("data->>avisarEn", ahora.toISOString());
  if (error) throw new Error(error.message);
  let avisadas = 0;
  for (const t of tareas || []) {
    const d = t.data || {};
    if (d.hecha === true || !d.avisarEn) continue;
    const { data: nueva } = await sb.from("avisos_tareas")
      .upsert({ tarea: t.id, avisar_en: d.avisarEn }, { onConflict: "tarea,avisar_en", ignoreDuplicates: true }).select("tarea");
    if (!nueva || !nueva.length) continue; // ya se había avisado
    let cliente = "";
    if (d.leadId) {
      const { data: l } = await sb.from("leads").select("data").eq("id", String(d.leadId)).eq("espacio", t.espacio).maybeSingle();
      cliente = (l && l.data && l.data.nombre) || "";
    }
    const quien = t.asesor || t.creado_por;
    const usuarios = quien ? [quien] : await adminsDe(null, t.espacio);
    await avisarUsuarios(usuarios, {
      titulo: ("Tarea: " + String(d.titulo || "")).slice(0, 80),
      cuerpo: [d.hora ? "Hoy a las " + d.hora : "", cliente].filter(Boolean).join(" · ").slice(0, 200),
      tarea: t.id, lead: "",
    });
    avisadas++;
  }
  if (avisadas) console.log("avisos de tareas", avisadas);
  return { avisadas };
}

// ---------- Entrada ----------
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("CRM", { status: 200 });
  try {
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const b = await req.json();
    const accion = String(b.accion || "");

    // Desde meta-leads / google-leads: avisar de un lead al asesor y a los administradores.
    if (accion === "lead") {
      if (!iguales(token, LLAVE)) return responder({ error: "no autorizado" }, 401);
      const asesor = String(b.asesor || "");
      const usuarios = [asesor, ...(await adminsDe(asesor || null, b.espacio ? String(b.espacio) : null))];
      const r = await avisarUsuarios(usuarios, {
        titulo: String(b.titulo || "Nuevo lead").slice(0, 80),
        cuerpo: String(b.cuerpo || "").slice(0, 200),
        lead: String(b.lead || ""),
      });
      console.log("aviso de lead", b.lead, JSON.stringify(r));
      return responder(r);
    }

    // Cada minuto (pg_cron en Supabase): avisa de las tareas cuya hora ya llegó.
    // No necesita llave: solo manda los avisos que ya tocan y cada tarea se avisa una sola vez por hora elegida.
    if (accion === "tareas") return responder(await avisarTareas());

    // Desde el trabajador del dispositivo: confirma que el aviso llegó (solo se anota en los registros).
    if (accion === "recibido") {
      const endpoint = String(b.endpoint || "");
      const { data: s } = await sb.from("avisos_push").select("dispositivo").eq("endpoint", endpoint).maybeSingle();
      if (s) console.log("Aviso recibido en", s.dispositivo, "·", String(b.version || "").slice(0, 30), "·", String(b.resultado || "").slice(0, 200));
      return responder({ ok: true });
    }

    // Desde la app: debe haber una sesión iniciada.
    const { data: quien } = await sb.auth.getUser(token);
    const uid = quien && quien.user && quien.user.id;
    if (!uid) return responder({ error: "Inicia sesión de nuevo." }, 401);
    if (await faltaCodigo(sb, token, uid)) return responder({ error: SIN_CODIGO }, 401);
    const { data: miembro } = await sb.from("equipo").select("rol").eq("user_id", uid).maybeSingle();
    if (!miembro) return responder({ error: "Tu cuenta no está en el equipo." }, 403);

    if (accion === "suscribir") {
      const s = b.sub || {};
      const keys = s.keys || {};
      const endpoint = String(s.endpoint || "");
      if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !keys.p256dh || !keys.auth) return responder({ error: "Suscripción inválida." }, 400);
      const { error } = await sb.from("avisos_push").upsert({
        endpoint, usuario: uid, p256dh: String(keys.p256dh).slice(0, 200), auth: String(keys.auth).slice(0, 100),
        dispositivo: String(b.dispositivo || "").slice(0, 80),
      }, { onConflict: "endpoint" });
      if (error) throw new Error(error.message);
      return responder({ ok: true });
    }
    if (accion === "quitar") {
      await sb.from("avisos_push").delete().eq("endpoint", String(b.endpoint || "")).eq("usuario", uid);
      return responder({ ok: true });
    }
    if (accion === "probar") {
      if (!VAPID_PRIVADA) return responder({ error: "Falta configurar el secreto VAPID_PRIVATE en Supabase." }, 500);
      // Se espera unos segundos para que dé tiempo de salir de la app o bloquear el teléfono
      // (con la app abierta en pantalla, el iPhone no siempre muestra el aviso).
      await new Promise((r) => setTimeout(r, 8000));
      const r = await avisarUsuarios([uid], { titulo: "Avisos activados", cuerpo: "Así te llegará cada lead nuevo.", lead: "" });
      return responder(r);
    }
    return responder({ error: "Acción desconocida." }, 400);
  } catch (e) {
    console.error(String((e as Error).message || e));
    return responder({ error: "No se pudo completar." }, 500);
  }
});
