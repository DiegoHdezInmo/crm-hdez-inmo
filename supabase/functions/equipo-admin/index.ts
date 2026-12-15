// CRM · función "equipo-admin"
// La usan los administradores: la cuenta master (Diego) para su equipo de Hernández Inmobiliaria y para dar de alta
// clientes del CRM; y el líder de cada espacio (cliente) para su propio equipo, sin pasar del límite de su plan.
// Da de alta, desactiva y reactiva asesores, y les pone una contraseña nueva. La llave secreta vive aquí, en Supabase.
import { createClient } from "npm:@supabase/supabase-js@2";

const HDEZ = "00000000-0000-0000-0000-000000000001"; // espacio de Hernández Inmobiliaria
const PLANES: Record<string, number> = { individual: 1, inmobiliaria: 6 }; // usuarios incluidos (líder + 5 asesores)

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
const celularDe = (v: unknown) => String(v || "").replace(/\D/g, "").slice(-10);
// Mensajes de la base de datos que el usuario sí debe ver (límite del plan, candados).
const limpio = (m: string) => m.replace(/^.*?(Ya se llegó|Este espacio|Solo la cuenta|La cuenta master)/, "$1");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    // ¿Quién llama? Debe ser administrador: la master o el líder de un espacio activo.
    const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: quien } = await sb.auth.getUser(jwt);
    const uid = quien?.user?.id;
    if (!uid) return responder({ error: "Inicia sesión de nuevo." }, 401);
    if (await faltaCodigo(sb, jwt, uid)) return responder({ error: SIN_CODIGO }, 401);
    const { data: dueno } = await sb.from("dueno").select("user_id").maybeSingle();
    const esDueno = !!dueno && dueno.user_id === uid;
    const { data: yo } = await sb.from("equipo").select("rol, espacio, nombre").eq("user_id", uid).maybeSingle();
    if (!yo || yo.rol !== "admin") return responder({ error: "Solo el administrador puede hacer esto." }, 403);
    const miEspacio: string = yo.espacio || HDEZ;
    if (!esDueno) {
      const { data: e } = await sb.from("espacios").select("activo").eq("id", miEspacio).maybeSingle();
      if (!e || !e.activo) return responder({ error: "Tu cuenta está suspendida. Comunícate con quien te dio el CRM." }, 403);
    }

    const b = await req.json();
    const accion = String(b.accion || "");

    // Crea la cuenta de acceso y la agrega al espacio. Si la base la rechaza (límite del plan), se borra la cuenta.
    const nuevaCuenta = async (email: string, nombre: string, password: string, celular: string, rol: string, espacio: string) => {
      if (!email || !nombre) return { error: "Falta el nombre o el correo." };
      if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres." };
      if (celular && celular.length !== 10) return { error: "El celular debe tener 10 dígitos." };
      if (celular) {
        const { data: otro } = await sb.from("equipo").select("nombre").eq("celular", celular).maybeSingle();
        if (otro) return { error: "Ese celular ya lo usa otra cuenta del CRM." };
      }
      const { data, error } = await sb.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: nombre, espacio } });
      if (error) {
        const ya = /already|registered|exists/i.test(error.message);
        return { error: ya ? "Ya existe una cuenta con ese correo." : error.message };
      }
      const { error: e2 } = await sb.from("equipo").insert({ user_id: data.user.id, nombre, rol, email, celular: celular || null, espacio });
      if (e2) {
        await sb.auth.admin.deleteUser(data.user.id);
        return { error: limpio(e2.message) };
      }
      return { ok: true, user_id: data.user.id };
    };

    // ---------- Clientes del CRM (solo la cuenta master) ----------
    if (accion === "crear_espacio") {
      if (!esDueno) return responder({ error: "Solo la cuenta master." }, 403);
      const plan = String(b.plan || "");
      if (!PLANES[plan]) return responder({ error: "Elige el plan." }, 400);
      const nombreEsp = String(b.nombre_espacio || "").trim().slice(0, 120);
      if (!nombreEsp) return responder({ error: "Falta el nombre de la inmobiliaria o del asesor." }, 400);
      const { data: esp, error } = await sb.from("espacios").insert({
        nombre: nombreEsp, plan, max_usuarios: Number(b.max_usuarios) || PLANES[plan],
        contacto: String(b.contacto || "").slice(0, 200) || null, notas: String(b.notas || "").slice(0, 1000) || null,
      }).select("id").single();
      if (error) return responder({ error: error.message }, 400);
      const r = await nuevaCuenta(String(b.email || "").trim().toLowerCase(), String(b.nombre || "").trim(), String(b.password || ""), celularDe(b.celular), "admin", esp.id);
      if (r.error) {
        await sb.from("espacios").delete().eq("id", esp.id);
        return responder({ error: r.error }, 400);
      }
      // Sus ajustes empiezan con su nombre (después el líder pone su logo y datos).
      await sb.from("ajustes").insert({ id: "general", espacio: esp.id, data: {
        empresa: nombreEsp, nombre: String(b.nombre || "").trim(), telefono: celularDe(b.celular), email: String(b.email || "").trim().toLowerCase(),
        ciudad: "", comisionDefault: 4, folioSiguiente: 1,
      } });
      return responder({ ok: true, espacio: esp.id, user_id: r.user_id });
    }

    if (accion === "editar_espacio") {
      if (!esDueno) return responder({ error: "Solo la cuenta master." }, 403);
      const id = String(b.espacio || "");
      if (!id || id === HDEZ) return responder({ error: "Ese espacio no se puede cambiar aquí." }, 400);
      const cambios: Record<string, unknown> = {};
      if (b.nombre_espacio != null) cambios.nombre = String(b.nombre_espacio).trim().slice(0, 120);
      if (b.plan != null) { if (!PLANES[b.plan]) return responder({ error: "Plan desconocido." }, 400); cambios.plan = b.plan; }
      if (b.max_usuarios != null) cambios.max_usuarios = Math.min(Math.max(Number(b.max_usuarios) || 1, 1), 100);
      if (b.activo != null) cambios.activo = !!b.activo;
      if (b.contacto != null) cambios.contacto = String(b.contacto).slice(0, 200);
      if (b.notas != null) cambios.notas = String(b.notas).slice(0, 1000);
      if (cambios.max_usuarios != null) {
        const { count } = await sb.from("equipo").select("user_id", { count: "exact", head: true }).eq("espacio", id);
        if ((count || 0) > (cambios.max_usuarios as number)) return responder({ error: "Ya tiene " + count + " usuarios; primero desactiva a alguien." }, 400);
      }
      const { error } = await sb.from("espacios").update(cambios).eq("id", id);
      if (error) return responder({ error: error.message }, 400);
      return responder({ ok: true });
    }

    // Borra para siempre un cliente del CRM: sus cuentas, todos sus datos y sus fotos y documentos.
    // Para confirmar hay que escribir su nombre tal cual. Hernández nunca se puede borrar.
    if (accion === "eliminar_espacio") {
      if (!esDueno) return responder({ error: "Solo la cuenta master." }, 403);
      const id = String(b.espacio || "");
      if (!id || id === HDEZ) return responder({ error: "Ese espacio no se puede borrar." }, 400);
      const { data: esp } = await sb.from("espacios").select("id, nombre").eq("id", id).maybeSingle();
      if (!esp) return responder({ error: "Ese cliente ya no existe." }, 404);
      const norm = (s: unknown) => String(s || "").trim().replace(/\s+/g, " ").toLowerCase();
      if (norm(b.confirmar) !== norm(esp.nombre)) return responder({ error: "El nombre no coincide; no se borró nada." }, 400);

      // Sus cuentas: las activas (equipo) y las que se desactivaron antes (solo viven en Auth).
      const { data: gente } = await sb.from("equipo").select("user_id").eq("espacio", id);
      const cuentas = new Set((gente || []).map((r) => r.user_id as string));
      const { data: todas } = await sb.auth.admin.listUsers({ perPage: 1000 });
      for (const u of todas?.users || []) if (String(u.user_metadata?.espacio || "") === id) cuentas.add(u.id);
      cuentas.delete(String(dueno?.user_id || "")); cuentas.delete(uid); // nunca la master

      // Archivos guardados: fotos de sus propiedades y sus documentos.
      const esRuta = (f: unknown) => typeof f === "string" && !!f && !/^(data:|https?:|blob:)/.test(f);
      const { data: props } = await sb.from("propiedades").select("data").eq("espacio", id);
      // deno-lint-ignore no-explicit-any
      const fotos = (props || []).flatMap((p: any) => (Array.isArray(p.data?.fotos) ? p.data.fotos : []).filter(esRuta));
      const { data: docs } = await sb.from("archivos").select("id").eq("espacio", id);
      const docIds = (docs || []).map((d) => String(d.id));
      for (let i = 0; i < fotos.length; i += 100) await sb.storage.from("fotos").remove(fotos.slice(i, i + 100));
      for (let i = 0; i < docIds.length; i += 100) await sb.storage.from("documentos").remove(docIds.slice(i, i + 100));

      // Sus datos (las campañas se llevan su gasto; el espacio se lleva sus conexiones).
      const conteo: Record<string, number> = {};
      const { data: tareas } = await sb.from("tareas").select("id").eq("espacio", id);
      const tareaIds = (tareas || []).map((t) => String(t.id));
      for (let i = 0; i < tareaIds.length; i += 200) await sb.from("avisos_tareas").delete().in("tarea", tareaIds.slice(i, i + 200));
      for (const t of ["leads", "propiedades", "eventos", "tareas", "expedientes", "archivos", "ajustes", "campanas", "cuentas_publicidad", "bitacora", "equipo"]) {
        const { error, count } = await sb.from(t).delete({ count: "exact" }).eq("espacio", id);
        if (error) return responder({ error: "No se pudo borrar " + t + ": " + error.message + ". Vuelve a intentarlo." }, 500);
        conteo[t] = count || 0;
      }
      const { error: eEsp } = await sb.from("espacios").delete().eq("id", id);
      if (eEsp) return responder({ error: "No se pudo borrar el espacio: " + eEsp.message }, 500);
      let sinBorrar = 0;
      for (const c of cuentas) { const { error } = await sb.auth.admin.deleteUser(c); if (error) sinBorrar++; }

      await sb.from("bitacora").insert({ espacio: HDEZ, user_id: uid, nombre: yo.nombre || null, accion: "Eliminó el cliente del CRM", que: "Clientes",
        detalle: (esp.nombre + " · " + cuentas.size + " cuentas, " + conteo.leads + " leads, " + conteo.propiedades + " propiedades").slice(0, 200) });
      return responder({ ok: true, cuentas: cuentas.size - sinBorrar, sinBorrar, fotos: fotos.length, documentos: docIds.length, ...conteo });
    }

    // ---------- Equipo ----------
    // El espacio donde se trabaja: el propio, o (solo la master) el de un cliente para ayudarle con su líder.
    let espacio = miEspacio;
    if (esDueno && b.espacio && String(b.espacio) !== HDEZ) espacio = String(b.espacio);

    // Registro de actividad del espacio (ver supabase/fase7-seguridad.sql).
    const anotar = async (que: string, detalle: string) => {
      await sb.from("bitacora").insert({ espacio, user_id: uid, nombre: yo.nombre || null, accion: que, que: "Equipo", detalle: detalle.slice(0, 200) });
    };

    if (accion === "crear") {
      const r = await nuevaCuenta(String(b.email || "").trim().toLowerCase(), String(b.nombre || "").trim(), String(b.password || ""), celularDe(b.celular), "asesor", espacio);
      if (!r.error) await anotar("Dio de alta una cuenta", String(b.nombre || "") + " · " + String(b.email || ""));
      return r.error ? responder({ error: r.error }, 400) : responder(r);
    }

    if (accion === "inactivos") {
      // Cuentas desactivadas de este espacio (las de antes de los espacios son de Hernández).
      const { data: equipo } = await sb.from("equipo").select("user_id");
      const activos = new Set((equipo || []).map((r) => r.user_id));
      const { data: lista } = await sb.auth.admin.listUsers({ perPage: 1000 });
      const fuera = (lista?.users || [])
        .filter((u) => !activos.has(u.id) && String(u.user_metadata?.espacio || HDEZ) === espacio)
        .map((u) => ({ user_id: u.id, email: u.email, nombre: u.user_metadata?.name || u.email }));
      return responder({ ok: true, inactivos: fuera });
    }

    const id = String(b.user_id || "");
    if (!id) return responder({ error: "Falta el asesor." }, 400);
    // Solo gente del espacio (la master también puede ayudar con la cuenta de un líder).
    const { data: suyo } = await sb.from("equipo").select("espacio, rol").eq("user_id", id).maybeSingle();
    const { data: cuenta } = await sb.auth.admin.getUserById(id);
    const espacioDe = suyo ? suyo.espacio : String(cuenta?.user?.user_metadata?.espacio || HDEZ);
    if (espacioDe !== espacio && !(esDueno && espacioDe !== HDEZ)) return responder({ error: "Esa persona no es de tu equipo." }, 403);
    const nombreDe = String(cuenta?.user?.user_metadata?.name || cuenta?.user?.email || "");

    // Celular para iniciar sesión (también el del administrador). Vacío = quitarlo.
    if (accion === "celular") {
      const celular = celularDe(b.celular);
      if (celular && celular.length !== 10) return responder({ error: "El celular debe tener 10 dígitos." }, 400);
      if (celular) {
        const { data: otro } = await sb.from("equipo").select("nombre").eq("celular", celular).neq("user_id", id).maybeSingle();
        if (otro) return responder({ error: "Ese celular ya lo usa otra cuenta del CRM." }, 400);
      }
      const { error } = await sb.from("equipo").update({ celular: celular || null }).eq("user_id", id);
      if (error) return responder({ error: error.message }, 400);
      return responder({ ok: true });
    }

    if (accion === "contrasena") {
      if (id === dueno?.user_id || id === uid) return responder({ error: "Esta cuenta no se puede modificar aquí." }, 400);
      if (suyo && suyo.rol === "admin" && !esDueno) return responder({ error: "El líder no se puede modificar aquí." }, 400);
      const password = String(b.password || "");
      if (password.length < 8) return responder({ error: "La contraseña debe tener al menos 8 caracteres." }, 400);
      const { error } = await sb.auth.admin.updateUserById(id, { password });
      if (error) return responder({ error: error.message }, 400);
      await anotar("Cambió la contraseña de", nombreDe);
      return responder({ ok: true });
    }

    if (id === dueno?.user_id || id === uid) return responder({ error: "Esta cuenta no se puede modificar aquí." }, 400);
    if (suyo && suyo.rol === "admin" && !esDueno) return responder({ error: "El líder no se puede modificar aquí." }, 400);

    // Perdió su teléfono: se le quita la verificación en dos pasos y la vuelve a activar al entrar.
    if (accion === "quitar_2fa") {
      const { data: fs, error: e1 } = await sb.auth.admin.mfa.listFactors({ userId: id });
      if (e1) return responder({ error: e1.message }, 400);
      for (const f of fs?.factors || []) {
        const { error } = await sb.auth.admin.mfa.deleteFactor({ userId: id, id: f.id });
        if (error) return responder({ error: error.message }, 400);
      }
      await anotar("Quitó la verificación en dos pasos de", nombreDe);
      return responder({ ok: true });
    }

    if (accion === "desactivar") {
      const { error } = await sb.from("equipo").delete().eq("user_id", id);
      if (error) return responder({ error: error.message }, 400);
      await sb.auth.admin.updateUserById(id, { ban_duration: "876000h", user_metadata: { ...(cuenta?.user?.user_metadata || {}), espacio: espacioDe } });
      await anotar("Desactivó a", nombreDe);
      return responder({ ok: true });
    }

    if (accion === "reactivar") {
      if (!cuenta?.user) return responder({ error: "No se encontró la cuenta." }, 404);
      const nombre = String(b.nombre || cuenta.user.user_metadata?.name || cuenta.user.email);
      const { error: e2 } = await sb.from("equipo").upsert({ user_id: id, nombre, rol: "asesor", email: cuenta.user.email, espacio: espacioDe });
      if (e2) return responder({ error: limpio(e2.message) }, 400);
      await sb.auth.admin.updateUserById(id, { ban_duration: "none" });
      await anotar("Reactivó a", nombre);
      return responder({ ok: true });
    }

    return responder({ error: "Acción desconocida." }, 400);
  } catch (e) {
    return responder({ error: String((e as Error)?.message || e) }, 500);
  }
});
