/* CRM · trabajador de la app instalada.
   Siempre pide la versión más nueva a internet; si no hay conexión, abre la última copia guardada.
   Solo guarda archivos del propio CRM (nunca los datos de Supabase ni los formularios). */
const CACHE = 'crm-app-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nombres = await caches.keys();
    await Promise.all(nombres.filter((n) => n !== CACHE && n !== 'crm-diag').map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('.php')) return;
  // Solo la app se guarda como página principal; otras páginas (como la guía de conexiones) van directo a internet.
  if (req.mode === 'navigate' && url.pathname !== '/' && !url.pathname.endsWith('/index.html')) return;
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const copia = res.clone();
        caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? '/' : req, copia)).catch(() => {});
      }
      return res;
    } catch (err) {
      const guardada = await caches.match(req.mode === 'navigate' ? '/' : req, { ignoreSearch: req.mode === 'navigate' });
      if (guardada) return guardada;
      throw err;
    }
  })());
});

/* Avisos de leads nuevos: llegan aunque la app esté cerrada. */
const VERSION_AVISOS = 'avisos-8';

/* Diagnóstico: anota en este dispositivo cuándo llegó el último aviso (la app lo muestra en Ajustes). */
const anotar = async (datos) => {
  try {
    const c = await caches.open('crm-diag');
    const previo = await c.match('/__diag');
    const antes = previo ? await previo.json() : {};
    await c.put('/__diag', new Response(JSON.stringify({ ...antes, ...datos })));
  } catch (err) { /* sin espacio */ }
};
const FUNCION_AVISOS = 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/avisos';

/* Número rojo en el ícono de la app: avisos de leads sin leer.
   La app lo iguala con la campana cada vez que se abre; aquí solo se suma uno por cada aviso nuevo. */
const sumarInsignia = async () => {
  try {
    const c = await caches.open('crm-diag');
    const r = await c.match('/__insignia');
    const n = (r ? Number(await r.text()) || 0 : 0) + 1;
    await c.put('/__insignia', new Response(String(n)));
    if (self.navigator.setAppBadge) await self.navigator.setAppBadge(n);
  } catch (err) { /* este dispositivo no muestra números en el ícono */ }
};

/* La app pregunta qué versión del trabajador tiene este dispositivo. */
self.addEventListener('message', (e) => {
  if (e.data !== 'version-avisos') return;
  if (e.ports && e.ports[0]) e.ports[0].postMessage({ versionAvisos: VERSION_AVISOS });
  else if (e.source) e.source.postMessage({ versionAvisos: VERSION_AVISOS });
});

/* Confirma al CRM que el aviso llegó al dispositivo (solo para revisar fallas; no manda datos del lead). */
const confirmarRecibido = async (resultado) => {
  try {
    const sub = await self.registration.pushManager.getSubscription();
    await fetch(FUNCION_AVISOS, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ accion: 'recibido', endpoint: sub ? sub.endpoint : '', version: VERSION_AVISOS, resultado: String(resultado).slice(0, 200) }),
    });
  } catch (err) { /* sin conexión */ }
};

self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    const anotado = anotar({ llego: new Date().toISOString(), resultado: 'leyendo' });
    let d = {};
    let lectura = 'ok';
    try { d = e.data ? e.data.json() : {}; if (!e.data) lectura = 'sin datos'; } catch (err) { lectura = 'no se pudo leer'; try { d = { cuerpo: e.data.text() }; } catch (err2) { d = {}; } }
    const opciones = { body: d.cuerpo || '', icon: d.icono || 'assets/app/marca-192.png', data: { lead: d.lead || '', tarea: d.tarea || '' } };
    if (d.lead) opciones.tag = 'lead-' + d.lead;
    if (d.tarea) { opciones.tag = 'tarea-' + d.tarea; opciones.requireInteraction = true; }
    let resultado = 'mostrado';
    try {
      await self.registration.showNotification(d.titulo || 'Nuevo lead', opciones);
    } catch (err) {
      resultado = 'error al mostrar: ' + (err && err.message ? err.message : err);
      await self.registration.showNotification(d.titulo || 'Nuevo lead', { body: d.cuerpo || '' });
    }
    if (d.lead) await sumarInsignia();
    // Si el CRM está abierto en pantalla, también se muestra dentro de la app.
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    ventanas.forEach((v) => v.postMessage({ aviso: { titulo: d.titulo || 'Nuevo lead', cuerpo: d.cuerpo || '', lead: d.lead || '', tarea: d.tarea || '' } }));
    await anotado;
    await anotar({ resultado: resultado + ' · ' + (d.titulo || '') });
    await confirmarRecibido(resultado + ' · lectura ' + lectura);
  })());
});

/* Al tocar el aviso se abre el CRM en ese lead. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const lead = (e.notification.data && e.notification.data.lead) || '';
  const tarea = (e.notification.data && e.notification.data.tarea) || '';
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const abierta = ventanas.find((v) => new URL(v.url).origin === self.location.origin);
    if (abierta) {
      await abierta.focus();
      if (lead) abierta.postMessage({ abrirLead: lead });
      if (tarea) abierta.postMessage({ abrirTarea: tarea });
      return;
    }
    await self.clients.openWindow(lead ? '/#/leads?lead=' + encodeURIComponent(lead) : tarea ? '/#/agenda?tarea=' + encodeURIComponent(tarea) : '/');
  })());
});
