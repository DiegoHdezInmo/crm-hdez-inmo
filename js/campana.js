/* CRM · Campana de notificaciones (barra superior).
   Muestra lo mismo que los avisos del teléfono: leads nuevos de Facebook/Instagram, Google Ads y la página web,
   y los clientes que volvieron a dejar sus datos. El asesor ve los suyos; el administrador, todos.
   Lo leído se recuerda en este dispositivo. */
(function (C) {
  const DIAS = 30;
  const MAX = 40;
  const claveVisto = () => 'crm-avisos-visto-' + (C.miId() || 'local');
  const visto = () => {
    const v = Number(localStorage.getItem(claveVisto()));
    return v || Date.now() - 24 * 3600 * 1000; // la primera vez, lo de las últimas 24 h cuenta como nuevo
  };
  const tiempo = (iso) => new Date(iso).getTime() || 0;

  const origenDe = (l) => (l.meta ? l.meta.plataforma || 'Meta Ads' : l.origen || 'Página web');
  const colorDe = (texto) => (/facebook|instagram|meta/i.test(texto) ? '#1877f2' : /google/i.test(texto) ? '#ea4335' : /tiktok/i.test(texto) ? '#111827' : '#0089df');

  C.notificaciones = () => {
    const yo = C.miId();
    const admin = C.esAdmin();
    const desde = Date.now() - DIAS * 864e5;
    const out = [];
    for (const l of C.db.leads) {
      if (!admin && l.asesor !== yo) continue;
      if ((l.meta || l.google || l.tiktok) && tiempo(l.creado) > desde) {
        out.push({ fecha: l.creado, lead: l, titulo: 'Nuevo lead · ' + origenDe(l) });
      }
      for (const a of l.actividades || []) {
        if (a.tipo === 'nota' && /^Volvió a /.test(a.texto || '') && tiempo(a.fecha) > desde) {
          out.push({ fecha: a.fecha, lead: l, titulo: String(a.texto).split('\n')[0].split(':')[0] });
        }
      }
    }
    return out.sort((a, b) => tiempo(b.fecha) - tiempo(a.fecha)).slice(0, MAX);
  };

  let abierta = false;
  let vistoAlAbrir = 0;

  const pintarPanel = () => {
    const panel = document.getElementById('panel-avisos');
    if (!panel) return;
    const lista = C.notificaciones();
    const filas = lista.map((n) => {
      const l = n.lead;
      const p = l.propiedadId ? C.get('propiedades', l.propiedadId) : null;
      const detalle = [l.nombre, p && p.titulo].filter(Boolean).join(' · ');
      const nueva = tiempo(n.fecha) > vistoAlAbrir;
      return `<button class="aviso-item${nueva ? ' nueva' : ''}" data-aviso-lead="${C.esc(l.id)}">
        <span class="aviso-ic" style="--c:${colorDe(n.titulo)}">${C.icon(/^Volvió/.test(n.titulo) ? 'chat' : 'userAdd', 16)}</span>
        <span class="aviso-txt"><b>${C.esc(n.titulo)}</b><span>${C.esc(detalle)}</span><small>${C.hace(n.fecha)}</small></span>
      </button>`;
    }).join('');
    panel.innerHTML = `<div class="avisos-head"><b>Notificaciones</b><small>últimos ${DIAS} días</small></div>
      <div class="avisos-lista">${filas || `<p class="avisos-vacio">Aquí verás los leads nuevos de Facebook, Instagram, TikTok, Google Ads y tu página web${C.esAdmin() ? '' : ' que te asignen'}.</p>`}</div>
      <a class="avisos-pie" href="#/leads" data-avisos-todos>Ver todos los leads</a>`;
  };

  const pintarContador = () => {
    const btn = document.getElementById('campana');
    if (!btn) return;
    const limite = abierta ? Date.now() : visto();
    const n = C.notificaciones().filter((x) => tiempo(x.fecha) > limite).length;
    btn.innerHTML = C.icon('bell', 19) + (n ? `<span class="campana-n">${n > 99 ? '99+' : n}</span>` : '');
    btn.setAttribute('aria-label', n ? `Notificaciones: ${n} sin leer` : 'Notificaciones');
    insignia(n);
  };

  /* Número rojo en el ícono de la app instalada: el mismo de la campana. */
  let ultimaInsignia = -1;
  const insignia = (n) => {
    if (n === ultimaInsignia || document.visibilityState !== 'visible') return;
    ultimaInsignia = n;
    try {
      if (navigator.setAppBadge) (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
      if (window.caches) caches.open('crm-diag').then((c) => c.put('/__insignia', new Response(String(n)))).catch(() => {});
    } catch (e) { /* este dispositivo no muestra números en el ícono */ }
  };
  // Al volver a la app se recalcula (mientras estaba cerrada pudo llegar algo).
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { ultimaInsignia = -1; pintarContador(); } });

  C.campana = {
    pintar: () => { pintarContador(); if (abierta) pintarPanel(); },
    init: () => {
      const btn = document.getElementById('campana');
      const panel = document.getElementById('panel-avisos');
      if (!btn || !panel) return;
      const cerrar = () => {
        if (!abierta) return;
        abierta = false;
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
        pintarContador();
      };
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (abierta) return cerrar();
        abierta = true;
        vistoAlAbrir = visto();
        localStorage.setItem(claveVisto(), String(Date.now())); // al abrir, todo queda como leído
        pintarPanel();
        panel.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        pintarContador();
      });
      panel.addEventListener('click', (e) => {
        e.stopPropagation();
        const item = e.target.closest('[data-aviso-lead]');
        if (item) {
          cerrar();
          const id = item.dataset.avisoLead;
          if (!location.hash.startsWith('#/leads')) location.hash = '#/leads';
          setTimeout(() => C.openLead(id), 60);
          return;
        }
        if (e.target.closest('[data-avisos-todos]')) cerrar();
      });
      document.addEventListener('click', cerrar);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrar(); });
      pintarContador();
    },
  };
})(window.CRM);
