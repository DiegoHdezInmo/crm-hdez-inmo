/* Arranque: navegación, búsqueda global y menú de "Nuevo". */
(function (C) {
  const ROUTES = [
    { id: 'inicio', label: 'Inicio', icon: 'dashboard' },
    { id: 'leads', label: 'Leads', icon: 'users' },
    { id: 'propiedades', label: 'Propiedades', icon: 'home' },
    { id: 'bolsa', label: 'Bolsa inmobiliaria', short: 'Bolsa', icon: 'share' },
    { id: 'agenda', label: 'Agenda', icon: 'calendar' },
    { id: 'expedientes', label: 'Créditos y expedientes', short: 'Créditos', icon: 'folder' },
    { id: 'publicidad', label: 'Publicidad', icon: 'trend' },
    { id: 'clientes', label: 'Clientes del CRM', short: 'Clientes', icon: 'star' },
    { id: 'ajustes', label: 'Ajustes', icon: 'settings' },
  ];
  const ruta = () => (location.hash.replace(/^#\/?/, '') || 'inicio').split('?')[0];
  // Marca de la inmobiliaria, o CRM neutro para un asesor sin marca.
  C.aplicarMarca = () => {
    const sin = !C.marcaHdez();
    document.documentElement.classList.toggle('sin-marca', sin);
    const fav = document.getElementById('favicon');
    if (fav) fav.href = C.logoCliente() || (sin ? 'assets/crmy.svg' : 'assets/logo-dark.svg');
    // Un cliente del CRM ve el nombre y el logo de su inmobiliaria.
    const logo = document.getElementById('brand-logo'), nom = document.getElementById('brand-nombre');
    if (logo) logo.src = C.logoCliente() || 'assets/crmy.svg';
    if (nom) nom.textContent = (C.esCliente() && C.empresa()) || 'CRMy';
  };
  // Publicidad: el administrador siempre; un asesor solo si tiene campañas de una cuenta que se le asignó.
  // (Un cliente del CRM ve el gasto de sus propias cuentas, conectadas en Ajustes.)
  C.vePublicidad = () => !!C.nube && (C.esAdmin() || (C.vePropiedades() && C.nube.pub.campanas.length > 0));
  C.go = (r) => { if (ruta() === r) C.render(); else location.hash = '#/' + r; };

  function contadores() {
    const hoy = C.hoy();
    return {
      leads: C.db.leads.filter((l) => l.etapa === 'nuevo').length,
      agenda: C.db.eventos.filter((e) => e.fecha === hoy && !e.hecho).length,
      expedientes: C.db.expedientes.filter((x) => x.etapa !== 'Cerrado').length,
    };
  }

  C.render = () => {
    const rutas = ROUTES.filter((x) => (!['propiedades', 'bolsa'].includes(x.id) || C.vePropiedades()) && (x.id !== 'bolsa' || !(C.soloSus && C.soloSus())) && (x.id !== 'publicidad' || C.vePublicidad()) && (x.id !== 'clientes' || C.esDueno()));
    const r = rutas.find((x) => x.id === ruta()) || rutas[0];
    const cnt = contadores();
    document.getElementById('nav').innerHTML = rutas.map((x) => `
      <a href="#/${x.id}" class="${x.id === r.id ? 'active' : ''}" ${x.id === r.id ? 'aria-current="page"' : ''}>
        ${C.icon(x.icon)}<span class="lbl">${x.label}</span><span class="short">${x.short || x.label}</span>
        ${cnt[x.id] ? `<span class="count">${cnt[x.id]}</span>` : ''}
      </a>`).join('');
    document.getElementById('page-title').textContent = r.label;
    C.aplicarMarca();
    document.title = C.marcaHdez() ? `${r.label} · CRM Hernández Inmobiliaria` : C.esCliente() && C.empresa() ? `${r.label} · ${C.empresa()} · CRMy` : `${r.label} · CRMy Inmobiliario`;
    const buscar = document.getElementById('global-search');
    if (buscar) buscar.placeholder = C.vePropiedades() ? 'Buscar clientes o propiedades…  ( / )' : 'Buscar clientes…  ( / )';
    const s = C.db.settings;
    const n = C.nube;
    document.getElementById('side-foot').innerHTML = `<b>${C.esc(C.nombreCuenta())}</b>${C.esc(n && n.usuario ? n.usuario.email : C.empresa())}${n && n.usuario ? '<button class="link-btn" data-salir>Cerrar sesión</button>' : ''}`;
    C.views[r.id](document.getElementById('view'));
    if (C.campana) C.campana.pintar();
  };

  /* ---------- Búsqueda global ---------- */
  function initSearch() {
    const input = document.getElementById('global-search');
    const box = document.getElementById('search-results');
    document.getElementById('search-ic').innerHTML = C.icon('search', 16);
    const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

    const pintar = () => {
      const q = norm(input.value.trim());
      if (!q) { box.hidden = true; return; }
      const qd = C.digits(q);
      const leads = C.db.leads.filter((l) => norm(l.nombre).includes(q) || norm(l.email).includes(q) || (qd.length >= 3 && (C.digits(l.telefono) + ' ' + C.digits(l.telefono2)).includes(qd))).slice(0, 6);
      const props = C.db.propiedades.filter((p) => norm(p.titulo).includes(q) || norm(p.colonia).includes(q) || norm(p.ciudad).includes(q)).slice(0, 6);
      let html = '';
      if (leads.length) html += '<div class="sr-group">Clientes</div>' + leads.map((l) => `<button class="sr-item" data-lead="${l.id}">${C.avatar(l.nombre)}<span class="truncate"><b>${C.esc(l.nombre)}</b><br><span class="small muted">${C.esc(C.tel(l.telefono))} · ${C.esc(C.etapa(l.etapa).nombre)}</span></span></button>`).join('');
      if (props.length) html += '<div class="sr-group">Propiedades</div>' + props.map((p) => `<button class="sr-item" data-prop="${p.id}"><span style="width:34px;height:34px;border-radius:8px;overflow:hidden;flex:none">${C.fotoProp(p, 16)}</span><span class="truncate"><b>${C.esc(p.titulo)}</b><br><span class="small muted">${C.esc(C.precioTxt(p))} · ${C.esc(p.colonia)}</span></span></button>`).join('');
      box.innerHTML = html || '<div class="sr-empty">Sin resultados</div>';
      box.hidden = false;
    };
    input.addEventListener('input', pintar);
    input.addEventListener('focus', pintar);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { const first = box.querySelector('.sr-item'); if (first) first.click(); }
      if (e.key === 'Escape') { input.value = ''; box.hidden = true; input.blur(); }
    });
    box.addEventListener('mousedown', (e) => e.preventDefault());
    C.on(box, 'click', '.sr-item', (e, el) => {
      box.hidden = true; input.value = ''; input.blur();
      if (el.dataset.lead) C.openLead(el.dataset.lead);
      else C.openPropiedad(el.dataset.prop);
    });
    input.addEventListener('blur', () => setTimeout(() => { box.hidden = true; }, 120));
    document.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(tag) && !C._modal) { e.preventDefault(); input.focus(); }
    });
  }

  /* ---------- Menú "Nuevo" ---------- */
  function initQuickAdd() {
    const btn = document.getElementById('quick-add');
    const menu = document.getElementById('quick-menu');
    btn.innerHTML = `${C.icon('plus', 16)}<span class="lbl">Nuevo</span>`;
    const items = [
      ['lead', 'users', 'Lead / cliente', () => C.leadForm()],
      ['prop', 'home', 'Propiedad', () => C.propForm()],
      ['cita', 'calendar', 'Cita', () => C.eventoForm({ fecha: C.hoy() })],
      ['tarea', 'check', 'Tarea', () => C.tareaForm()],
      ['exp', 'folder', 'Expediente de crédito', () => C.expedienteForm()],
    ];
    const pintar = () => { menu.innerHTML = items.filter(([k]) => k !== 'prop' || C.esAdmin()).map(([k, ic, t]) => `<button data-k="${k}">${C.icon(ic, 16)}${t}</button>`).join(''); };
    const cerrar = () => { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      pintar();
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    C.on(menu, 'click', 'button', (e, el) => { cerrar(); items.find((i) => i[0] === el.dataset.k)[3](); });
    document.addEventListener('click', cerrar);
  }

  /* App instalable: guarda el aviso de "Instalar" del navegador para usarlo desde Ajustes. */
  C.instalacion = { aviso: null };
  C.appInstalada = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); C.instalacion.aviso = e; if (location.hash.includes('ajustes')) C.render(); });
  window.addEventListener('appinstalled', () => { C.instalacion.aviso = null; C.toast('App instalada', 'ok'); if (location.hash.includes('ajustes')) C.render(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js?v=28', { updateViaCache: 'none' }).then((reg) => reg.update()).catch(() => {}));
  }

  /* Al tocar un aviso de lead nuevo: abre ese lead (si aún no llega, espera unos segundos). */
  const abrirLeadAviso = (id, intentos = 10) => {
    if (C.get('leads', id)) { if (ruta() !== 'leads') location.hash = '#/leads'; setTimeout(() => C.openLead(id), 50); return; }
    if (intentos > 0) setTimeout(() => abrirLeadAviso(id, intentos - 1), 800);
  };
  /* Al tocar el aviso de una tarea: abre la Agenda con esa tarea. */
  const abrirTareaAviso = (id, intentos = 10) => {
    if (ruta() !== 'agenda') location.hash = '#/agenda';
    const t = C.get('tareas', id);
    if (t) { setTimeout(() => C.tareaForm(t), 80); return; }
    if (intentos > 0) setTimeout(() => abrirTareaAviso(id, intentos - 1), 800);
  };
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.abrirLead) abrirLeadAviso(String(e.data.abrirLead));
    if (e.data && e.data.abrirTarea) abrirTareaAviso(String(e.data.abrirTarea));
    if (e.data && e.data.aviso && document.visibilityState === 'visible') C.toast(e.data.aviso.titulo + (e.data.aviso.cuerpo ? ' · ' + e.data.aviso.cuerpo : ''), 'ok');
  });
  window.addEventListener('hashchange', () => { C.closeDrawer(); C.render(); window.scrollTo(0, 0); });
  document.addEventListener('DOMContentLoaded', async () => {
    initSearch();
    initQuickAdd();
    C.campana.init();
    const sim = document.getElementById('simuladores');
    sim.innerHTML = C.icon('calc', 20);
    sim.addEventListener('click', () => C.abrirSimuladores());
    document.getElementById('side-foot').addEventListener('click', (e) => { if (e.target.closest('[data-salir]')) C.nube.salir(); });
    if (C.nube) await C.nube.iniciar();
    C.render();
    const m = location.hash.match(/[?&]lead=([^&]+)/);
    if (m) { history.replaceState(null, '', location.pathname + '#/leads'); C.render(); abrirLeadAviso(decodeURIComponent(m[1])); }
    const mt = location.hash.match(/[?&]tarea=([^&]+)/);
    if (mt) { history.replaceState(null, '', location.pathname + '#/agenda'); C.render(); abrirTareaAviso(decodeURIComponent(mt[1])); }
  });
})(window.CRM);
