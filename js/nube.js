/* Modo nube (Supabase): inicio de sesión, carga de datos, guardado automático,
   cambios en vivo entre dispositivos, y fotos/documentos en almacenamiento en la nube.
   Las pantallas no cambian: siguen trabajando sobre C.db en memoria; aquí se detecta
   qué registros cambiaron y solo esos se envían a la base de datos. */
(function (C) {
  const cfg = window.CRM_CONFIG || {};
  if (!cfg.SUPABASE_URL || !cfg.SUPABASE_KEY) return; // sin configurar → modo local

  const COLS = ['leads', 'propiedades', 'eventos', 'tareas', 'expedientes', 'archivos'];
  const FOTOS = 'fotos';
  const DOCS = 'documentos';
  const N = (C.nube = { activa: true, usuario: null, rol: null, nombre: '', equipo: [], estado: '' });
  const listo = !!window.supabase;
  const sb = listo ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }) : null;
  N.sb = sb;
  N.url = cfg.SUPABASE_URL; // dirección de las funciones (para las conexiones de cada cliente)

  /* JSON con llaves ordenadas: la base de datos reordena las llaves y así comparamos bien. */
  const canon = (v) => {
    if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
    return JSON.stringify(v === undefined ? null : v);
  };

  /* ---------- Estado de guardado ---------- */
  const TXT = { guardando: 'Guardando…', ok: 'Guardado', error: 'Sin conexión · reintentando' };
  const estado = (e) => {
    N.estado = e;
    window.dispatchEvent(new Event('crm-guardado')); // la promesa de compraventa muestra si ya se guardó
    const el = document.getElementById('sync');
    if (!el) return;
    el.hidden = !e;
    el.className = 'sync ' + e;
    el.innerHTML = `<i></i>${TXT[e] || ''}`;
  };

  /* ---------- Guardado: solo lo que cambió ---------- */
  let snap = null;
  const tomarFoto = () => {
    snap = {};
    COLS.forEach((c) => { snap[c] = new Map(C.db[c].map((r) => [r.id, canon(r)])); });
    snap.ajustes = canon(C.db.settings);
  };

  let timer = null, enCurso = false, otraVez = false, avisado = false;
  const programar = () => { clearTimeout(timer); timer = setTimeout(guardar, 400); };
  N.pendiente = () => !!timer || enCurso;

  async function guardar() {
    timer = null;
    if (!snap) return;
    if (enCurso) { otraVez = true; return; }
    enCurso = true;
    estado('guardando');
    try {
      for (const c of COLS) {
        const ahora = new Map(C.db[c].map((r) => [r.id, canon(r)]));
        const subir = [];
        ahora.forEach((j, id) => { if (snap[c].get(id) !== j) subir.push({ id, data: JSON.parse(j), j }); });
        const borrar = [...snap[c].keys()].filter((id) => !ahora.has(id));
        // Un asesor solo guarda las propiedades que él opcionó; las demás no las puede cambiar.
        if (c === 'propiedades' && !C.esAdmin()) {
          for (const { id, data, j } of subir) {
            if (data.opciono === N.usuario.id) {
              const { error } = await sb.from(c).upsert({ id, data });
              if (error) throw error;
            }
            snap[c].set(id, j);
          }
          continue;
        }
        for (let i = 0; i < subir.length; i += 200) {
          const lote = subir.slice(i, i + 200);
          const { error } = await sb.from(c).upsert(lote.map(({ id, data }) => ({ id, data })));
          if (error) throw error;
          lote.forEach(({ id, j }) => snap[c].set(id, j));
        }
        for (let i = 0; i < borrar.length; i += 200) {
          const lote = borrar.slice(i, i + 200);
          const { error } = await sb.from(c).delete().in('id', lote);
          if (error) throw error;
          lote.forEach((id) => snap[c].delete(id));
        }
      }
      const aj = canon(C.db.settings);
      if (aj !== snap.ajustes) {
        const { error } = C.esAdmin()
          ? await sb.from('ajustes').upsert(N.espacio ? { espacio: N.espacio, id: 'general', data: JSON.parse(aj) } : { id: 'general', data: JSON.parse(aj) })
          : await sb.from('ajustes').update({ data: JSON.parse(aj) }).eq('id', 'general');
        if (error) throw error;
        snap.ajustes = aj;
      }
      estado('ok');
      avisado = false;
    } catch (err) {
      console.error('Error al guardar en la nube', err);
      if (sinPermiso(err)) {
        // No se reintenta: se vuelve a lo que hay en la nube.
        C.toast('No tienes permiso para ese cambio. Se deshizo.', 'err');
        estado('ok');
        setTimeout(() => recargar(true), 0);
        return;
      }
      estado('error');
      if (!avisado && err && err.code) { C.toast('No se pudo guardar en la nube: ' + (err.message || err.code), 'err'); avisado = true; }
      setTimeout(programar, 5000);
    } finally {
      enCurso = false;
      if (otraVez) { otraVez = false; programar(); }
    }
  }

  const sinPermiso = (e) => !!e && (e.code === '42501' || /row-level security|Solo el administrador/i.test(e.message || ''));

  C.save = () => { programar(); return true; };
  N.guardarYa = async () => { clearTimeout(timer); await guardar(); };
  window.addEventListener('online', programar);
  window.addEventListener('beforeunload', (e) => { if (N.pendiente()) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- Carga inicial ---------- */
  async function traer(tabla) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const { data, error } = await sb.from(tabla).select('id,data').order('created_at', { ascending: false }).order('id').range(desde, desde + 999);
      if (error) throw error;
      filas.push(...data);
      if (data.length < 1000) break;
    }
    return filas.map((r) => Object.assign({}, r.data, { id: r.id }));
  }

  async function cargarEquipo() {
    // Nombres del equipo para todos (quién opcionó o vendió una propiedad).
    const nom = await sb.from('equipo').select('user_id,nombre');
    if (!nom.error) N.nombres = Object.fromEntries((nom.data || []).map((e) => [e.user_id, e.nombre]));
    if (N.rol !== 'admin') { N.equipo = [{ user_id: N.usuario.id, nombre: N.nombre, rol: N.rol, email: N.usuario.email }]; return; }
    const { data, error } = await sb.from('equipo').select('user_id,nombre,rol,email,celular').order('created_at');
    if (error) throw error;
    N.equipo = data || [];
  }
  N.cargarEquipo = async () => { await cargarEquipo(); C.refresh(); };

  /* Vuelve a leer todo de la nube (por ejemplo, si te reasignaron o quitaron un lead). */
  let recargando = false;
  async function recargar(descartar = false) {
    if (recargando || !snap) return;
    recargando = true;
    try {
      if (descartar) { clearTimeout(timer); timer = null; otraVez = false; }
      else if (N.pendiente()) await N.guardarYa();
      await cargarEquipo();
      await cargarTodo();
      C.refresh();
      N.cargarPublicidad();
    } catch (e) { console.warn('No se pudo recargar', e); } finally { recargando = false; }
  }
  N.recargar = recargar;
  let ultimaVez = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - ultimaVez < 15000) return;
    ultimaVez = Date.now();
    recargar();
  });

  /* Gestión del equipo (solo el administrador): corre en una función segura de Supabase. */
  const funcion = async (nombre, accion, datos = {}) => {
    const { data, error } = await sb.functions.invoke(nombre, { body: Object.assign({ accion }, datos) });
    if (error) {
      let msg = error.message;
      try { const j = await error.context.json(); if (j && j.error) msg = j.error; } catch { /* sin detalle */ }
      throw new Error(msg);
    }
    if (data && data.error) throw new Error(data.error);
    return data;
  };
  N.admin = (accion, datos) => funcion('equipo-admin', accion, datos);
  N.meta = (accion, datos) => funcion('meta-leads', accion, datos);
  N.publicidad = (accion, datos) => funcion('publicidad', accion, datos);
  N.tiktok = (accion, datos) => funcion('tiktok', accion, datos); // solo Hernández
  /* Publicar en Facebook e Instagram (js/redes.js). Las fotos preparadas las borra la función al terminar. */
  N.redes = (accion, datos) => funcion('redes', accion, datos);
  N.subirFotoRedes = async (blob) => {
    const path = `redes/${C.uid('red')}.jpg`;
    const { error } = await sb.storage.from(FOTOS).upload(path, blob, { contentType: 'image/jpeg' });
    if (error) throw error;
    return path;
  };

  /* Gasto en publicidad (Meta, Google Ads y TikTok): campañas y gasto por semana. Solo se lee; lo escribe la función "publicidad". */
  N.pub = { campanas: [], dias: [], semanas: [], asignadas: {}, cargado: false };
  /* Solo el administrador: a qué asesor le toca cada cuenta publicitaria (null = solo el administrador). */
  N.asignarCuenta = async (cuenta, asesor) => {
    const { error } = asesor
      ? await sb.from('cuentas_publicidad').upsert({ cuenta, asesor, actualizado: new Date().toISOString() })
      : await sb.from('cuentas_publicidad').delete().eq('cuenta', cuenta);
    if (error) throw error;
    N.pub.asignadas[cuenta] = asesor || null;
  };
  async function paginas(tabla, cols, orden) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      let q = sb.from(tabla).select(cols);
      orden.forEach((o) => { q = q.order(o); });
      const { data, error } = await q.range(desde, desde + 999);
      if (error) throw error;
      filas.push(...data);
      if (data.length < 1000) break;
    }
    return filas;
  }
  N.cargarPublicidad = async () => {
    if (N.rol !== 'admin' && !N.vePropiedades) return;
    try {
      const [campanas, dias, asignadas] = await Promise.all([
        paginas('campanas', 'id,plataforma,cuenta,cuenta_nombre,nombre,estado,gasto_total,actualizado', ['id']),
        paginas('gasto_diario', 'campana,dia,gasto', ['campana', 'dia']),
        N.rol === 'admin' ? paginas('cuentas_publicidad', 'cuenta,asesor', ['cuenta']) : Promise.resolve([]),
      ]);
      // Las semanas (lunes) se arman a partir del gasto por día.
      const porSemana = new Map();
      dias.forEach((d) => {
        const x = new Date(d.dia + 'T12:00:00');
        x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
        const k = d.campana + '|' + `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
        porSemana.set(k, (porSemana.get(k) || 0) + Number(d.gasto || 0));
      });
      const semanas = [...porSemana.entries()].map(([k, gasto]) => { const [campana, semana] = k.split('|'); return { campana, semana, gasto: Math.round(gasto * 100) / 100 }; });
      N.pub = { campanas, dias, semanas, asignadas: Object.fromEntries(asignadas.map((a) => [a.cuenta, a.asesor])), cargado: true };
      C.refresh();
    } catch (e) { console.warn('No se pudo leer el gasto en publicidad', e); }
  };

  /* Avisos (notificaciones) de leads nuevos en este dispositivo. La clave pública no es secreta. */
  const VAPID = 'BDZuUmZmyeKWJJGQ327J6_Bb6baCmhQM94mHAaMEem0YdUGO9Jhi9Bmd83MwAishHHu72NxdKVdMFdVmHdpFTwo';
  const aBytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((t.length + 3) % 4)), (c) => c.charCodeAt(0));
  const tipoDispositivo = () => { const u = navigator.userAgent; return /iPhone/.test(u) ? 'iPhone' : C.esIOS() ? 'iPad' : /Android/.test(u) ? 'Android' : /Macintosh/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Otro'; };
  /* Versión del trabajador de avisos que tiene este dispositivo (para revisar fallas). */
  const versionAvisos = async () => {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sw = reg && (reg.active || reg.waiting || reg.installing);
      if (!sw) return 'sin trabajador';
      return await new Promise((listo) => {
        const canal = new MessageChannel();
        const t = setTimeout(() => listo('trabajador anterior'), 4000);
        canal.port1.onmessage = (e) => { clearTimeout(t); listo((e.data && e.data.versionAvisos) || 'trabajador anterior'); };
        sw.postMessage('version-avisos', [canal.port2]);
      });
    } catch (e) { return 'sin trabajador'; }
  };
  /* Espera a que el trabajador recién registrado quede activo. */
  const activo = (reg) => new Promise((listo) => {
    if (reg.active) return listo(reg.active);
    const sw = reg.installing || reg.waiting;
    if (!sw) return listo(null);
    sw.addEventListener('statechange', () => { if (sw.state === 'activated') listo(sw); });
    setTimeout(() => listo(reg.active), 10000);
  });
  const dispositivo = async () => tipoDispositivo() + ' · ' + (await versionAvisos()) + (window.navigator.standalone || window.matchMedia('(display-mode: standalone)').matches ? ' · app' : ' · navegador');
  N.avisos = {
    soportado: () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:',
    actual: async () => {
      if (!N.avisos.soportado()) return null;
      const reg = await navigator.serviceWorker.getRegistration();
      return reg ? reg.pushManager.getSubscription() : null;
    },
    activar: async () => {
      const permiso = await Notification.requestPermission(); // debe ir primero: iPhone solo lo pide al tocar un botón
      if (permiso !== 'granted') throw new Error(permiso === 'denied' ? 'Los avisos están bloqueados en este dispositivo.' : 'No diste permiso para los avisos.');
      const reg = await navigator.serviceWorker.ready;
      const sub = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(VAPID) }));
      await funcion('avisos', 'suscribir', { sub: sub.toJSON(), dispositivo: await dispositivo() });
    },
    desactivar: async () => {
      const sub = await N.avisos.actual();
      if (!sub) return;
      try { await funcion('avisos', 'quitar', { endpoint: sub.endpoint }); } catch (e) { /* se borra solo cuando falle */ }
      await sub.unsubscribe();
    },
    probar: async () => { await N.avisos.refrescar(); return funcion('avisos', 'probar'); },
    version: versionAvisos,
    /* Estado de los avisos en este dispositivo, para encontrar fallas. */
    diagnostico: async () => {
      const regs = await navigator.serviceWorker.getRegistrations();
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      let ultimo = null;
      try { const r = await (await caches.open('crm-diag')).match('/__diag'); if (r) ultimo = await r.json(); } catch (e) { /* sin datos */ }
      return {
        version: await versionAvisos(), registros: regs.length,
        trabajador: reg && reg.active ? reg.active.state : 'ninguno',
        pendiente: !!(reg && (reg.waiting || reg.installing)),
        controla: !!navigator.serviceWorker.controller,
        suscripcion: sub ? sub.endpoint.slice(-10) : 'ninguna',
        permiso: Notification.permission, ultimo,
      };
    },
    /* Muestra un aviso desde el propio teléfono (sin pasar por Apple). */
    local: async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) throw new Error('No hay trabajador de avisos en este dispositivo.');
      await reg.showNotification('Prueba local', { body: 'Si ves esto, el teléfono sí puede mostrar avisos de la app.', icon: 'assets/app/marca-192.png' });
    },
    /* Reparar: borra la suscripción y el trabajador de este dispositivo y los registra desde cero. */
    reparar: async () => {
      const permiso = await Notification.requestPermission(); // debe ir primero: iPhone solo lo pide al tocar un botón
      if (permiso !== 'granted') throw new Error('Los avisos están bloqueados en este dispositivo.');
      const vieja = await N.avisos.actual();
      if (vieja) {
        try { await funcion('avisos', 'quitar', { endpoint: vieja.endpoint }); } catch (e) { /* se limpia sola */ }
        try { await vieja.unsubscribe(); } catch (e) { /* ya no existía */ }
      }
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
      const reg = await navigator.serviceWorker.register('sw.js?v=27', { updateViaCache: 'none' });
      await activo(reg);
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(VAPID) });
      await funcion('avisos', 'suscribir', { sub: sub.toJSON(), dispositivo: await dispositivo() });
    },
    /* Al entrar, vuelve a anotar este dispositivo a nombre de quien inició sesión. */
    refrescar: async () => {
      try {
        if (!N.avisos.soportado() || Notification.permission !== 'granted') return;
        const sub = await N.avisos.actual();
        if (sub) await funcion('avisos', 'suscribir', { sub: sub.toJSON(), dispositivo: await dispositivo() });
      } catch (e) { /* sin conexión: se intenta la próxima vez */ }
    },
  };

  async function cargarTodo() {
    const db = C.vacio();
    const [tablas, aj] = await Promise.all([
      Promise.all(COLS.map(traer)),
      sb.from('ajustes').select('data').eq('id', 'general').maybeSingle(),
    ]);
    COLS.forEach((c, i) => { db[c] = tablas[i]; });
    if (aj.error) throw aj.error;
    // Un cliente del CRM nunca hereda los datos de Hernández: empieza con su nombre y el de su inmobiliaria.
    if (N.espacio && N.espacio !== C.HDEZ) Object.assign(db.settings, { nombre: N.nombre || '', empresa: (N.espacioInfo && N.espacioInfo.nombre) || '', ciudad: '', telefono: '', email: '' });
    if (aj.data) Object.assign(db.settings, aj.data.data);
    C.db = db;
    tomarFoto();
    // Si los ajustes de la inmobiliaria aún no están en la nube, el administrador los sube.
    if (!aj.data && N.rol === 'admin') { snap.ajustes = null; programar(); }
  }

  /* ---------- Cambios en vivo desde otros dispositivos ---------- */
  let refT;
  const refrescar = () => {
    clearTimeout(refT);
    refT = setTimeout(() => {
      const a = document.activeElement;
      const escribiendo = a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.closest('.modal') && a.id !== 'global-search';
      if (escribiendo) { a.addEventListener('blur', refrescar, { once: true }); return; }
      C.refresh();
    }, 250);
  };

  function alCambio(t, p) {
    if (!snap) return;
    if (t === 'ajustes') {
      if (!p.new || p.new.id !== 'general') return;
      const c = canon(p.new.data);
      if (c === snap.ajustes) return;
      Object.assign(C.db.settings, p.new.data);
      snap.ajustes = canon(C.db.settings);
      return refrescar();
    }
    if (p.eventType === 'DELETE') {
      const id = p.old && p.old.id;
      if (!id || !snap[t].has(id)) return;
      C.db[t] = C.db[t].filter((r) => r.id !== id);
      snap[t].delete(id);
      return refrescar();
    }
    const obj = Object.assign({}, p.new.data, { id: p.new.id });
    const c = canon(obj);
    if (snap[t].get(obj.id) === c) return; // es nuestro propio cambio
    const actual = C.db[t].find((r) => r.id === obj.id);
    if (actual) { Object.keys(actual).forEach((k) => delete actual[k]); Object.assign(actual, obj); }
    else {
      C.db[t].unshift(obj);
      if (t === 'leads' && (obj.meta || obj.google || obj.tiktok) && Date.now() - new Date(obj.creado).getTime() < 15 * 60000) C.toast(`Nuevo lead de ${obj.meta ? obj.meta.plataforma || 'Meta' : obj.origen || 'Google'}: ${obj.nombre}`, 'ok', { label: 'Ver', fn: () => C.openLead(obj.id) });
    }
    snap[t].set(obj.id, c);
    refrescar();
  }

  function escuchar() {
    const ch = sb.channel('crm-cambios');
    [...COLS, 'ajustes'].forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => alCambio(t, p)));
    // Si la conexión en vivo se cortó (por ejemplo, el celular estuvo bloqueado), al volver se relee todo.
    let cortada = false;
    ch.subscribe((st) => {
      if (st === 'SUBSCRIBED') { if (cortada) { cortada = false; ultimaVez = Date.now(); recargar(); } }
      else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED') cortada = true;
    });
  }

  /* ---------- Fotos de propiedades (públicas) ---------- */
  const esURL = (f) => /^(data:|https?:|blob:)/.test(f || '');
  C.fotoURL = (f) => (!f || esURL(f) ? f : sb.storage.from(FOTOS).getPublicUrl(f).data.publicUrl);
  C.subirFoto = async (dataURL) => {
    const blob = await (await fetch(dataURL)).blob();
    const path = `propiedades/${C.uid('img')}.jpg`;
    const { error } = await sb.storage.from(FOTOS).upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
    if (error) throw error;
    return path;
  };
  C.borrarFotos = (fotos) => {
    const paths = (fotos || []).filter((f) => f && !esURL(f));
    if (paths.length) sb.storage.from(FOTOS).remove(paths).catch(() => {});
  };
  /* Al restaurar un respaldo del prototipo, sus fotos se suben a la nube. */
  N.prepararImport = async (data) => {
    for (const p of data.propiedades || []) {
      if (!(p.fotos || []).some((f) => String(f).startsWith('data:'))) continue;
      p.fotos = await Promise.all(p.fotos.map((f) => (String(f).startsWith('data:') ? C.subirFoto(f) : f)));
    }
  };

  /* ---------- Documentos de expedientes (privados) ---------- */
  C.blobPut = async (id, blob) => {
    const { error } = await sb.storage.from(DOCS).upload(id, blob, { contentType: blob.type || 'application/octet-stream', upsert: true });
    if (error) throw error;
  };
  C.blobGet = async (id) => {
    const { data, error } = await sb.storage.from(DOCS).download(id);
    return error ? null : data;
  };
  C.blobDel = async (id) => { await sb.storage.from(DOCS).remove([id]); };
  // Liga temporal (10 minutos) a un archivo privado, para que la app Excel lo abra directo.
  C.ligaTemporal = async (id, nombre) => {
    const { data, error } = await sb.storage.from(DOCS).createSignedUrl(id, 600, { download: nombre || true });
    if (error) throw error;
    return data.signedUrl;
  };
  C.blobClear = async () => {
    const ids = (C.db.archivos || []).map((a) => a.id); // se toma la lista antes de cualquier espera
    for (let i = 0; i < ids.length; i += 100) await sb.storage.from(DOCS).remove(ids.slice(i, i + 100));
  };

  /* ---------- Pantalla de acceso ---------- */
  // La pantalla de acceso de un cliente (o de un asesor sin marca) no lleva la marca de Hernández.
  const sinMarcaAqui = () => { if (/crmyinmobiliario\./.test(location.hostname)) return true; try { return !!(localStorage.getItem('crm-sin-marca') || localStorage.getItem('crm-cliente')); } catch (e) { return false; } };
  const pantalla = (html) => {
    let w = document.getElementById('acceso');
    if (!w) {
      w = document.createElement('div');
      w.id = 'acceso';
      w.className = 'login-wrap';
      document.body.appendChild(w);
    }
    w.innerHTML = sinMarcaAqui()
      ? `<div class="login-card login-crmy"><img src="assets/crmy.svg" alt="" class="login-logo"><h1>CRMy <span>Inmobiliario</span></h1><p class="login-lema">El CRM para asesores e inmobiliarias</p>${html}</div>`
      : `<div class="login-card"><img src="assets/logo.svg" alt="" class="login-logo"><h1>Hernández Inmobiliaria</h1>${html}</div>`;
    return w;
  };
  const cerrarPantalla = () => { const w = document.getElementById('acceso'); if (w) w.remove(); };
  const mensajeError = (e) => {
    const m = (e && e.message) || '';
    if (/invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/failed to send a request|edge function/i.test(m)) return 'Sin conexión a internet.';
    if (/email not confirmed/i.test(m)) return 'Tu correo aún no está confirmado.';
    if (/fetch|network/i.test(m)) return 'Sin conexión a internet.';
    return m || 'Algo salió mal. Intenta de nuevo.';
  };

  function pedirAcceso(aviso = '') {
    return new Promise((resolve) => {
      const w = pantalla(`<p class="muted">Inicia sesión para entrar a tu CRM</p>
        <form class="login-form">
          ${C.field({ name: 'email', label: 'Correo o celular', type: 'text', required: true, placeholder: 'tucorreo@… o 33 1234 5678' })}
          ${C.field({ name: 'password', label: 'Contraseña', type: 'password', required: true })}
          <div class="login-msg ${aviso ? 'err' : ''}" ${aviso ? '' : 'hidden'}>${C.esc(aviso)}</div>
          <button class="btn btn-primary" type="submit">Entrar</button>
          <button class="btn btn-ghost btn-sm" type="button" data-olvide>¿Olvidaste tu contraseña?</button>
          <a class="btn btn-ghost btn-sm" href="guia-instalar.html" target="_blank" rel="noopener">¿Cómo instalar la app?</a>
        </form>`);
      const f = w.querySelector('form');
      f.email.autocomplete = 'username';
      f.email.autocapitalize = 'none';
      f.email.spellcheck = false;
      // Celular: solo números (10 dígitos); si trae @ es correo.
      const celularDe = (v) => (/@/.test(v) ? '' : v.replace(/\D/g, '').slice(-10));
      const accesoCelular = async (accion, datos) => {
        const { data, error } = await sb.functions.invoke('acceso', { body: Object.assign({ accion }, datos) });
        if (error) {
          let m = error.message;
          try { const j = await error.context.json(); if (j && j.error) m = j.error; } catch { /* sin detalle */ }
          throw new Error(m);
        }
        if (data && data.error) throw new Error(data.error);
        return data;
      };
      f.password.autocomplete = 'current-password';
      const msg = w.querySelector('.login-msg');
      const decir = (t, err = true) => { msg.hidden = false; msg.textContent = t; msg.className = 'login-msg' + (err ? ' err' : ''); };
      setTimeout(() => f.email.focus(), 50);
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!f.reportValidity()) return;
        const b = f.querySelector('[type=submit]');
        b.disabled = true; b.textContent = 'Entrando…';
        const usuario = f.email.value.trim();
        const cel = celularDe(usuario);
        if (!/@/.test(usuario) && cel.length !== 10) { b.disabled = false; b.textContent = 'Entrar'; f.email.focus(); return decir('Escribe tu correo o tu celular a 10 dígitos.'); }
        let sesion = null, fallo = null;
        if (cel) {
          try {
            const r = await accesoCelular('entrar', { celular: cel, password: f.password.value });
            const { data, error } = await sb.auth.setSession(r.session);
            if (error) throw error;
            sesion = data.session;
          } catch (err) { fallo = err; }
        } else {
          const { data, error } = await sb.auth.signInWithPassword({ email: usuario, password: f.password.value });
          if (error) fallo = error; else sesion = data.session;
        }
        b.disabled = false; b.textContent = 'Entrar';
        if (fallo) return decir(mensajeError(fallo));
        resolve(sesion);
      });
      w.querySelector('[data-olvide]').addEventListener('click', async () => {
        const email = f.email.value.trim();
        if (!email) { decir('Escribe tu correo o tu celular y vuelve a dar clic aquí.'); f.email.focus(); return; }
        const cel = celularDe(email);
        if (cel) {
          if (cel.length !== 10) { decir('Escribe tu celular a 10 dígitos.'); return; }
          try { await accesoCelular('recuperar', { celular: cel, redirectTo: location.origin + location.pathname }); }
          catch (err) { decir(mensajeError(err)); return; }
          decir('Si ese celular está registrado, te enviamos al correo de tu cuenta un enlace para crear una contraseña nueva.', false);
          return;
        }
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
        if (error) decir(mensajeError(error));
        else decir('Te enviamos un correo con un enlace para crear una contraseña nueva.', false);
      });
    });
  }

  async function verificarEquipo(user) {
    // select('*'): funciona antes y después de que existan los espacios (columna equipo.espacio).
    const { data, error } = await sb.from('equipo').select('*').eq('user_id', user.id).maybeSingle();
    if (error) throw error;
    return data;
  }

  function pedirNuevaContrasena() {
    C.formModal({
      title: 'Crea tu nueva contraseña', submit: 'Guardar contraseña',
      fields: [{ name: 'p1', label: 'Contraseña nueva (mínimo 8 caracteres)', type: 'password', required: true, full: true }, { name: 'p2', label: 'Repítela', type: 'password', required: true, full: true }],
      onSubmit: (d) => {
        if (d.p1.length < 8) { C.toast('Usa al menos 8 caracteres', 'err'); return false; }
        if (d.p1 !== d.p2) { C.toast('Las contraseñas no coinciden', 'err'); return false; }
        sb.auth.updateUser({ password: d.p1 }).then(({ error }) => C.toast(error ? mensajeError(error) : 'Contraseña actualizada', error ? 'err' : 'ok'));
      },
    });
  }

  /* ---------- Verificación en dos pasos (ver supabase/fase7-seguridad.sql) ----------
     Además de la contraseña, un código de 6 dígitos que genera una app del teléfono (Contraseñas del iPhone,
     Google Authenticator…). Quien la activó, sin el código no ve nada del CRM: lo bloquea la base de datos. */
  const factoresListos = async () => {
    const { data, error } = await sb.auth.mfa.listFactors();
    if (error) throw error;
    return (data && data.totp) || []; // solo los ya verificados
  };
  const campoCodigo = (f) => {
    const c = f.codigo;
    c.inputMode = 'numeric'; c.autocomplete = 'one-time-code'; c.maxLength = 7; c.style.cssText = 'font-size:22px;letter-spacing:6px;text-align:center';
    setTimeout(() => c.focus(), 50);
    return () => c.value.replace(/\D/g, '');
  };
  const errorCodigo = (e) => (/invalid|expired|code/i.test((e && e.message) || '') ? 'Código incorrecto o vencido. Escribe el que aparece ahora en tu app.' : mensajeError(e));

  // La cuenta ya la tiene: pide el código antes de cargar nada. false = quiso entrar con otra cuenta.
  function pedirCodigo() {
    return new Promise((resolve) => {
      const w = pantalla(`<p class="muted">Verificación en dos pasos</p>
        <form class="login-form">
          <p class="small" style="margin:0">Abre tu app de códigos (<b>Contraseñas</b> del iPhone, <b>Google Authenticator</b>…) y escribe el código de 6 números de este CRM.</p>
          ${C.field({ name: 'codigo', label: 'Código', type: 'text', required: true, placeholder: '000000' })}
          <div class="login-msg err" hidden></div>
          <button class="btn btn-primary" type="submit">Verificar</button>
          <button class="btn btn-ghost btn-sm" type="button" data-otra>Entrar con otra cuenta</button>
          <p class="small muted" style="margin:0">¿Perdiste tu teléfono? Pide al administrador que te quite la verificación; la vuelves a activar al entrar.</p>
        </form>`);
      const f = w.querySelector('form');
      const codigo = campoCodigo(f);
      const msg = w.querySelector('.login-msg');
      const decir = (t) => { msg.hidden = false; msg.textContent = t; };
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = codigo();
        if (code.length !== 6) return decir('Escribe los 6 números del código.');
        const b = f.querySelector('[type=submit]');
        b.disabled = true; b.textContent = 'Verificando…';
        try {
          const [factor] = await factoresListos();
          const { error } = await sb.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
          if (error) throw error;
          resolve(true);
        } catch (err) {
          b.disabled = false; b.textContent = 'Verificar';
          f.codigo.value = '';
          decir(errorCodigo(err));
        }
      });
      w.querySelector('[data-otra]').addEventListener('click', async () => {
        await sb.auth.signOut({ scope: 'local' });
        resolve(false);
      });
    });
  }

  async function codigoSiFalta() {
    const { data, error } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error) throw error;
    if (data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2') return pedirCodigo();
    return true;
  }

  // Activarla: obligatoria (al entrar, sin poder saltarla) o desde Ajustes (se puede cancelar).
  async function activarDosPasos(obligatoria) {
    const { data: l } = await sb.auth.mfa.listFactors();
    for (const x of (l && l.all) || []) if (x.status !== 'verified') await sb.auth.mfa.unenroll({ factorId: x.id }); // intentos a medias
    const { data, error } = await sb.auth.mfa.enroll({
      factorType: 'totp', issuer: sinMarcaAqui() ? 'CRMy' : 'Hernández CRM', friendlyName: 'Teléfono ' + new Date().toISOString().slice(0, 16),
    });
    if (error) throw error;
    const t = data.totp || {};
    const secreto = String(t.secret || '').replace(/(.{4})/g, '$1 ').trim();
    return new Promise((resolve) => {
      const w = pantalla(`<p class="muted">${obligatoria ? 'Un paso más para proteger a tus clientes' : 'Verificación en dos pasos'}</p>
        <form class="login-form">
          <p class="small" style="margin:0">Además de tu contraseña, al entrar te pediremos un <b>código de 6 números</b> que genera tu teléfono. Así, aunque alguien sepa tu contraseña, no puede ver tus clientes.</p>
          <ol class="pasos small">
            <li><b>Si estás en tu teléfono:</b> toca este botón y guarda el código.<br><a class="btn btn-sm" style="margin-top:6px" href="${C.esc(t.uri || '')}">${C.icon('key', 14)}Agregar a mi app de códigos</a></li>
            <li><b>Si estás en una computadora:</b> apunta la cámara de tu teléfono a este cuadro.<br><img data-qr alt="Código QR" style="width:168px;height:168px;background:#fff;border-radius:8px;margin-top:6px"></li>
            <li><b>¿No se abre?</b> En tu app de códigos agrega una cuenta a mano con esta clave:<br><code style="user-select:all;font-size:13px">${C.esc(secreto)}</code> <a href="#" data-copiar-clave>Copiar</a></li>
            <li>Escribe aquí el código de 6 números que te muestra la app.</li>
          </ol>
          ${C.field({ name: 'codigo', label: 'Código', type: 'text', required: true, placeholder: '000000' })}
          <div class="login-msg err" hidden></div>
          <button class="btn btn-primary" type="submit">Activar</button>
          <button class="btn btn-ghost btn-sm" type="button" data-cancelar>${obligatoria ? 'Salir' : 'Ahora no'}</button>
          <p class="small muted" style="margin:0">En iPhone usa la app <b>Contraseñas</b>: el código se guarda en tu iCloud y no se pierde si cambias de teléfono. En Android usa <b>Google Authenticator</b>.</p>
        </form>`);
      const img = w.querySelector('[data-qr]');
      if (t.qr_code) img.src = t.qr_code; else img.remove();
      w.querySelector('[data-copiar-clave]').addEventListener('click', (e) => { e.preventDefault(); C.copiar(String(t.secret || '')); });
      const f = w.querySelector('form');
      const codigo = campoCodigo(f);
      setTimeout(() => w.scrollTo && w.scrollTo(0, 0), 60);
      const msg = w.querySelector('.login-msg');
      const decir = (txt) => { msg.hidden = false; msg.textContent = txt; };
      f.addEventListener('submit', async (e) => {
        e.preventDefault();
        const code = codigo();
        if (code.length !== 6) return decir('Escribe los 6 números del código.');
        const b = f.querySelector('[type=submit]');
        b.disabled = true; b.textContent = 'Activando…';
        const { error: e2 } = await sb.auth.mfa.challengeAndVerify({ factorId: data.id, code });
        if (e2) { b.disabled = false; b.textContent = 'Activar'; f.codigo.value = ''; return decir(errorCodigo(e2)); }
        resolve(true);
      });
      w.querySelector('[data-cancelar]').addEventListener('click', async () => {
        try { await sb.auth.mfa.unenroll({ factorId: data.id }); } catch (e) { /* se limpia la próxima vez */ }
        resolve(false);
      });
    });
  }

  // Registro de actividad: la app anota entradas, descargas y cambios de seguridad (lo ve el administrador).
  N.anotar = (accion, detalle) => sb.rpc('anotar_evento', { accion, detalle: detalle || null }).then(() => {}, () => {});
  N.bitacora = async () => {
    const { data, error } = await sb.from('bitacora').select('*').order('creado', { ascending: false }).limit(500);
    if (error) throw error;
    return data || [];
  };
  N.equipo2fa = async () => {
    const { data, error } = await sb.rpc('equipo_2fa');
    if (error) throw error;
    return Object.fromEntries((data || []).map((r) => [r.user_id, r.activa]));
  };
  N.tengo2fa = async () => (await factoresListos()).length > 0;
  N.activarDosPasos = async () => {
    try {
      const ok = await activarDosPasos(false);
      cerrarPantalla();
      if (ok) { N.anotar('Activó la verificación en dos pasos'); C.toast('Listo: verificación en dos pasos activada', 'ok'); }
      return ok;
    } catch (err) { cerrarPantalla(); throw err; }
  };
  N.salirTodos = async () => {
    if (N.pendiente()) await N.guardarYa();
    await N.anotar('Cerró sesión en todos sus dispositivos');
    try { await N.avisos.desactivar(); } catch (e) { /* sin avisos en este dispositivo */ }
    await sb.auth.signOut({ scope: 'global' });
    location.reload();
  };

  /* ---------- Face ID / huella al abrir (cada dispositivo) ----------
     Candado del dispositivo con la llave de acceso del teléfono o la computadora (Face ID, Touch ID, huella o
     Windows Hello). Se pide cada vez que se abre el CRM y al volver después de unos minutos sin usarlo.
     Si el dispositivo no tiene Face ID ni huella, no se pide. "Entrar con mi contraseña" siempre funciona. */
  const BIO_MINUTOS = 5;
  const bioClave = (uid) => 'crm-bio-' + uid;
  const bioId = (uid) => { try { return localStorage.getItem(bioClave(uid)); } catch (e) { return null; } };
  const bioQuitar = (uid) => { try { localStorage.removeItem(bioClave(uid)); } catch (e) { /* sin almacenamiento */ } };
  const aB64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const deB64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const bioNombre = () => {
    const u = navigator.userAgent;
    return C.esIOS() ? 'Face ID o huella' : /Macintosh/.test(u) ? 'Touch ID' : /Android/.test(u) ? 'tu huella o rostro' : /Windows/.test(u) ? 'Windows Hello' : 'tu huella';
  };
  let bioHay = null;
  const bioPuede = async () => {
    if (bioHay === null) {
      try { bioHay = !!(window.PublicKeyCredential && window.isSecureContext && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()); } catch (e) { bioHay = false; }
    }
    return bioHay;
  };
  const bioCancelo = (e) => e && (e.name === 'NotAllowedError' || e.name === 'AbortError');

  async function bioRegistrar(user) {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: sinMarcaAqui() ? 'CRMy' : 'Hernández CRM', id: location.hostname },
      user: { id: new TextEncoder().encode(user.id), name: user.email || user.id, displayName: N.nombre || user.email || 'CRM' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000, attestation: 'none',
    } });
    localStorage.setItem(bioClave(user.id), aB64(cred.rawId));
  }
  async function bioVerificar(uid) {
    await navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)), rpId: location.hostname,
      allowCredentials: [{ type: 'public-key', id: deB64(bioId(uid)) }], userVerification: 'required', timeout: 60000,
    } });
  }

  // Pantalla de bloqueo: 'ok' = verificado; 'salir' = quiere entrar con su contraseña.
  function bioBloqueo(uid) {
    const nombre = bioNombre();
    return new Promise((resolve) => {
      const w = pantalla(`<p class="muted">Tu CRM está protegido</p>
        <div class="login-form">
          <button class="btn btn-primary" type="button" data-bio>${C.icon('key', 16)}Entrar con ${C.esc(nombre)}</button>
          <div class="login-msg err" hidden></div>
          <button class="btn btn-ghost btn-sm" type="button" data-con-clave>Entrar con mi contraseña</button>
        </div>`);
      const msg = w.querySelector('.login-msg');
      const b = w.querySelector('[data-bio]');
      let fallos = 0;
      b.addEventListener('click', async () => {
        b.disabled = true;
        try { await bioVerificar(uid); resolve('ok'); } catch (e) {
          b.disabled = false; fallos++;
          msg.hidden = false;
          msg.textContent = bioCancelo(e) && fallos < 3 ? 'No se pudo verificar. Toca el botón y vuelve a intentarlo.' : 'No se pudo verificar en este dispositivo. Entra con tu contraseña.';
        }
      });
      w.querySelector('[data-con-clave]').addEventListener('click', () => resolve('salir'));
    });
  }

  // Activarlo en este dispositivo: true = listo; false = el dispositivo no pudo (se vuelve a pedir la próxima vez); 'salir'.
  function bioActivar(user) {
    const nombre = bioNombre();
    return new Promise((resolve) => {
      const w = pantalla(`<p class="muted">Protege tu CRM en este dispositivo</p>
        <div class="login-form">
          <p class="small" style="margin:0">Cada vez que abras el CRM te pediremos <b>${C.esc(nombre)}</b>. Así, si alguien toma tu teléfono o tu computadora, no puede ver tus clientes.</p>
          <button class="btn btn-primary" type="button" data-bio>${C.icon('key', 16)}Activar ${C.esc(nombre)}</button>
          <div class="login-msg err" hidden></div>
          <button class="btn btn-ghost btn-sm" type="button" data-salir>Salir</button>
          <p class="small muted" style="margin:0">Se guarda como una llave de acceso en tu dispositivo (en iPhone, en la app Contraseñas). No se guarda tu rostro ni tu huella: eso nunca sale de tu teléfono.</p>
        </div>`);
      const msg = w.querySelector('.login-msg');
      const b = w.querySelector('[data-bio]');
      b.addEventListener('click', async () => {
        b.disabled = true;
        try { await bioRegistrar(user); resolve(true); } catch (e) {
          b.disabled = false;
          if (!bioCancelo(e)) { console.error(e); resolve(false); return; }
          msg.hidden = false; msg.textContent = `Toca «Activar» y confirma con ${nombre}.`;
        }
      });
      w.querySelector('[data-salir]').addEventListener('click', () => resolve('salir'));
    });
  }

  // Al volver al CRM después de unos minutos en otra app: se vuelve a pedir.
  let ocultoDesde = 0, bioPidiendo = false;
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { ocultoDesde = Date.now(); return; }
    if (!N.usuario || bioPidiendo || !ocultoDesde || Date.now() - ocultoDesde < BIO_MINUTOS * 60000) return;
    const uid = N.usuario.id;
    if (!bioId(uid) || !(await bioPuede())) return;
    bioPidiendo = true;
    const r = await bioBloqueo(uid);
    bioPidiendo = false;
    ocultoDesde = 0;
    if (r === 'ok') { cerrarPantalla(); return; }
    if (N.pendiente()) { try { await N.guardarYa(); } catch (e) { /* se guarda al volver a entrar */ } }
    bioQuitar(uid);
    await sb.auth.signOut({ scope: 'local' });
    location.reload();
  });
  N.bioEstado = async () => ({ puede: await bioPuede(), activa: !!(N.usuario && bioId(N.usuario.id)), nombre: bioNombre() });

  N.iniciar = async () => {
    if (!listo) {
      pantalla('<p class="login-msg err">No se pudo conectar. Revisa tu internet y recarga la página.</p><button class="btn btn-primary" onclick="location.reload()">Recargar</button>');
      return new Promise(() => {});
    }
    let recuperando = false;
    sb.auth.onAuthStateChange((evento) => {
      if (evento === 'PASSWORD_RECOVERY') { recuperando = true; if (snap) pedirNuevaContrasena(); }
      if (evento === 'SIGNED_OUT' && snap) location.reload();
    });
    let { data: { session } } = await sb.auth.getSession();
    let aviso = '';
    let conClave = false, activoAhora = false;
    for (;;) {
      if (!session) { session = await pedirAcceso(aviso); conClave = true; }
      pantalla('<p class="muted"><span class="spinner"></span> Cargando tu información…</p>');
      try {
        // Face ID / huella: al abrir el CRM con la sesión ya guardada (si acaba de escribir su contraseña, no).
        if (!conClave && bioId(session.user.id) && await bioPuede()) {
          if ((await bioBloqueo(session.user.id)) === 'salir') { bioQuitar(session.user.id); await sb.auth.signOut({ scope: 'local' }); session = null; aviso = ''; continue; }
          pantalla('<p class="muted"><span class="spinner"></span> Cargando tu información…</p>');
        }
        // Verificación en dos pasos: si la cuenta la tiene, primero el código (sin él la base no entrega nada).
        if (!(await codigoSiFalta())) { session = null; aviso = ''; continue; }
        const miembro = await verificarEquipo(session.user);
        if (!miembro) {
          await sb.auth.signOut({ scope: 'local' });
          session = null;
          aviso = 'Tu usuario no tiene acceso a este CRM. Pide al administrador que te agregue.';
          continue;
        }
        // Cliente del CRM: su espacio debe estar activo (la cuenta master lo suspende si deja de pagar).
        N.espacio = miembro.espacio || null;
        N.espacioInfo = null;
        if (N.espacio && N.espacio !== C.HDEZ) {
          const { data: esp } = await sb.from('espacios').select('id,nombre,plan,max_usuarios,activo').eq('id', N.espacio).maybeSingle();
          if (!esp || !esp.activo) {
            await sb.auth.signOut({ scope: 'local' });
            session = null;
            aviso = 'Tu cuenta del CRM está suspendida. Comunícate con quien te la dio.';
            continue;
          }
          N.espacioInfo = esp;
        }
        // Le toca activarla (equipo.pedir_2fa) y aún no la tiene: no entra sin activarla.
        if (miembro.pedir_2fa) {
          let falta = false;
          try { falta = !(await factoresListos()).length; } catch (e) { console.error(e); }
          if (falta) {
            let ok = true;
            try { ok = await activarDosPasos(true); activoAhora = ok; } catch (e) { console.error(e); setTimeout(() => C.toast('No se pudo activar la verificación en dos pasos: ' + mensajeError(e), 'err'), 1500); }
            if (!ok) { await sb.auth.signOut({ scope: 'local' }); session = null; aviso = ''; continue; }
            pantalla('<p class="muted"><span class="spinner"></span> Cargando tu información…</p>');
          }
        }
        try { if (N.espacio && N.espacio !== C.HDEZ) localStorage.setItem('crm-cliente', '1'); else localStorage.removeItem('crm-cliente'); } catch (e) { /* sin almacenamiento */ }
        // Cliente del CRM que entró por primera vez en este equipo: la app instalada sale sin la marca de Hernández.
        if (N.espacio && N.espacio !== C.HDEZ && !document.documentElement.classList.contains('sin-marca')) {
          const poner = (id, attr, v) => { const el = document.getElementById(id); if (el) el.setAttribute(attr, v); };
          poner('manifest', 'href', 'manifest-crm.json'); poner('apple-icon', 'href', 'icono.php?n=crmy');
          poner('apple-title', 'content', 'CRMy'); poner('favicon', 'href', 'assets/crmy.svg');
        }
        N.usuario = session.user;
        N.rol = miembro.rol;
        N.vePropiedades = miembro.ve_propiedades !== false;
        N.sinMarca = miembro.rol !== 'admin' && !!miembro.sin_marca;
        N.soloSus = miembro.rol !== 'admin' && !!miembro.solo_sus_propiedades; // ver supabase/fase6-solo-sus-propiedades.sql
        N.apellidoContacto = miembro.apellido_contacto || '';
        try { if (N.sinMarca) localStorage.setItem('crm-sin-marca', '1'); else localStorage.removeItem('crm-sin-marca'); } catch (e) { /* sin almacenamiento */ }
        if (C.aplicarMarca) C.aplicarMarca();
        N.nombre = miembro.nombre || session.user.email;
        N.celular = miembro.celular || ''; // va en la ficha técnica en PDF
        // Face ID / huella en este dispositivo: se activa una vez (si el dispositivo lo tiene).
        if (!bioId(session.user.id) && await bioPuede()) {
          N.nombre = miembro.nombre || session.user.email;
          const r = await bioActivar(session.user);
          if (r === 'salir') { await sb.auth.signOut({ scope: 'local' }); session = null; aviso = ''; continue; }
          if (r === true) setTimeout(() => C.toast(`Listo: ${bioNombre()} activado en este dispositivo`, 'ok'), 900);
          pantalla('<p class="muted"><span class="spinner"></span> Cargando tu información…</p>');
        }
        await cargarEquipo();
        await cargarTodo();
        break;
      } catch (err) {
        console.error(err);
        session = (await sb.auth.getSession()).data.session;
        aviso = mensajeError(err);
        if (!session) continue;
        pantalla(`<p class="login-msg err">${C.esc(aviso)}</p><button class="btn btn-primary" onclick="location.reload()">Reintentar</button>`);
        return new Promise(() => {});
      }
    }
    cerrarPantalla();
    if (conClave) N.anotar('Inició sesión', tipoDispositivo());
    if (activoAhora) { N.anotar('Activó la verificación en dos pasos'); setTimeout(() => C.toast('Listo: verificación en dos pasos activada', 'ok'), 800); }
    escuchar();
    N.avisos.refrescar();
    N.cargarPublicidad();
    if (recuperando || /type=recovery/.test(location.hash)) setTimeout(pedirNuevaContrasena, 300);
    if (/access_token|type=recovery|code=/.test(location.hash + location.search)) history.replaceState(null, '', location.pathname + '#/inicio');
  };

  N.salir = async () => {
    if (N.pendiente()) await N.guardarYa();
    try { await N.avisos.desactivar(); } catch (e) { /* este dispositivo deja de recibir avisos de esta cuenta */ }
    await sb.auth.signOut();
    location.reload();
  };
})(window.CRM);
