/* Inicio: resumen del día y del negocio. */
(function (C) {
  C.views = C.views || {};

  C.views.inicio = (el) => {
    const db = C.db;
    const hoy = C.hoy();
    const en7 = C.isoDate(C.addDays(7));
    const activos = db.leads.filter(C.activo);
    const nuevos7 = db.leads.filter((l) => C.diasDesde(l.creado) <= 7).length;
    const visitas = db.eventos.filter((e) => e.tipo === 'Visita' && !e.hecho && e.fecha >= hoy && e.fecha <= en7).length;
    const disponibles = db.propiedades.filter((p) => p.estatus === 'Disponible');
    const embudoCompra = activos.filter((l) => l.operacion !== 'Renta').reduce((s, l) => s + C.valorLead(l), 0);
    const porCobrar = db.expedientes.filter((x) => x.comisionEstatus !== 'Cobrada');
    const montoPorCobrar = porCobrar.reduce((s, x) => s + C.comisionExp(x), 0);

    const h = new Date().getHours();
    const saludo = h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches';
    const nombre = (C.miNombre() || '').split(' ')[0];

    // Tu equipo (solo el administrador, cuando hay asesores)
    const sinAsignar = db.leads.filter((l) => !l.asesor && C.activo(l));
    const mes = hoy.slice(0, 7);
    const equipo = C.hayEquipo() ? C.equipo().map((m) => {
      const ls = db.leads.filter((l) => l.asesor === m.user_id);
      const xs = db.expedientes.filter((x) => C.asesorDe(x) === m.user_id);
      return {
        m,
        activos: ls.filter(C.activo).length,
        frios: ls.filter((l) => C.activo(l) && C.diasDesde(l.actualizado) >= 3).length,
        visitas: db.eventos.filter((e) => e.tipo === 'Visita' && !e.hecho && e.fecha >= hoy && e.fecha <= en7 && C.asesorDe(e) === m.user_id).length,
        cierres: ls.filter((l) => (l.etapa === 'apartado' || l.etapa === 'ganado') && (l.actualizado || '').slice(0, 7) === mes).length,
        porCobrar: xs.filter((x) => x.comisionEstatus !== 'Cobrada').reduce((t, x) => t + C.comisionExp(x), 0),
      };
    }) : [];
    const tablaEquipo = equipo.length ? `<section class="card span-12"><div class="card-head"><h3>Tu equipo</h3><span class="muted small">cierres = apartados o cerrados este mes</span><span class="spacer"></span><button class="btn btn-sm btn-ghost" data-go="ajustes">Administrar</button></div>
      <div class="table-wrap"><table class="tbl tbl-team"><thead><tr><th>Asesor</th><th class="num">Leads activos</th><th class="num">Sin seguimiento</th><th class="num">Visitas 7 días</th><th class="num">Cierres del mes</th><th class="num">Comisión por cobrar</th></tr></thead><tbody>
      ${equipo.map((r) => `<tr data-asesor="${r.m.user_id}"><td><div class="name-cell">${C.avatar(r.m.nombre)}<div>${C.esc(r.m.nombre)}${r.m.rol === 'admin' ? ' <span class="small muted">(tú)</span>' : ''}</div></div></td><td class="num">${r.activos}</td><td class="num ${r.frios ? 'warn' : ''}">${r.frios}</td><td class="num">${r.visitas}</td><td class="num">${r.cierres}</td><td class="num">${C.money(r.porCobrar)}</td></tr>`).join('')}
      </tbody></table></div></section>` : '';

    const kpi = (icon, lbl, val, sub, go) => `<div class="card kpi" ${go ? `data-go="${go}" style="cursor:pointer"` : ''}><div class="lbl">${C.icon(icon, 15)}${lbl}</div><div class="val">${val}</div><div class="sub">${sub}</div></div>`;

    // Embudo
    const etapasEmbudo = C.ETAPAS.filter((e) => e.id !== 'perdido');
    const cuenta = Object.fromEntries(C.ETAPAS.map((e) => [e.id, db.leads.filter((l) => l.etapa === e.id).length]));
    const maxE = Math.max(1, ...etapasEmbudo.map((e) => cuenta[e.id]));
    const embudo = etapasEmbudo.map((e) => `<div class="bar-row" data-go="leads"><span class="bar-label">${e.nombre}</span><div class="bar-track"><div class="bar-fill" style="width:${(cuenta[e.id] / maxE) * 100}%;--c:${e.color}"></div></div><span class="bar-val">${cuenta[e.id]}</span></div>`).join('');

    // Próximas citas
    const proximas = db.eventos.filter((e) => !e.hecho && e.fecha >= hoy).sort(C.ordenEventos).slice(0, 6);
    const citas = proximas.length ? proximas.map((e) => {
      const d = C.parseDate(e.fecha);
      const lead = C.get('leads', e.leadId);
      return `<div class="list-item" data-evento="${e.id}">
        <div class="datebox ${e.fecha === hoy ? 'today' : ''}"><b>${d.getDate()}</b><span>${d.toLocaleDateString('es-MX', { month: 'short' }).replace('.', '')}</span></div>
        <div class="main-txt"><b class="truncate">${C.esc(e.titulo)}</b><span>${e.hora} · ${C.esc(lead ? lead.nombre : e.tipo)}</span></div>
        ${C.badge(e.tipo, C.colorEvento(e.tipo))}</div>`;
    }).join('') : C.empty('calendar', 'No tienes citas próximas');

    // Tareas
    const pendientes = db.tareas.filter((t) => !t.hecha).sort((a, b) => (a.vence || '9').localeCompare(b.vence || '9')).slice(0, 7);
    const tareas = pendientes.length ? pendientes.map((t) => {
      const lead = C.get('leads', t.leadId);
      const vencida = t.vence && t.vence < hoy;
      return `<div class="task"><input type="checkbox" data-tarea="${t.id}" aria-label="Completar"><div class="t-body"><div class="t-title">${C.esc(t.titulo)}</div>
        <div class="t-meta">${t.vence ? `<span class="${vencida ? 'overdue' : ''}">${C.venceTxt(t.vence)}</span>` : ''}${lead ? `<a href="#" data-lead="${lead.id}">${C.esc(lead.nombre)}</a>` : ''}<span class="row" style="gap:4px"><i class="prio prio-${t.prioridad}"></i>${t.prioridad}</span></div></div></div>`;
    }).join('') : C.empty('check', '¡Todo al día!');

    // Requieren seguimiento
    const frios = activos.filter((l) => C.diasDesde(l.actualizado) >= 3).sort((a, b) => new Date(a.actualizado) - new Date(b.actualizado)).slice(0, 6);
    const seguimiento = frios.length ? frios.map((l) => `<div class="list-item" data-lead="${l.id}">${C.avatar(l.nombre)}<div class="main-txt"><b class="truncate">${C.esc(l.nombre)}</b><span>Sin actividad ${C.hace(l.actualizado)} · ${C.esc(C.etapa(l.etapa).nombre)}</span></div>
      ${l.telefono ? `<a class="btn btn-sm btn-wa" href="${C.waLink(l.telefono)}" target="_blank" rel="noopener" data-wa="${l.id}">${C.icon('chat', 14)}WhatsApp</a>` : ''}</div>`).join('') : C.empty('star', 'Todos tus leads tienen seguimiento reciente');

    // Origen
    const porOrigen = C.ORIGENES.map((o) => {
      const ls = db.leads.filter((l) => l.origen === o);
      return { o, n: ls.length, g: ls.filter((l) => l.etapa === 'ganado' || l.etapa === 'apartado').length };
    }).filter((x) => x.n).sort((a, b) => b.n - a.n);
    const maxO = Math.max(1, ...porOrigen.map((x) => x.n));
    const origen = porOrigen.length ? porOrigen.map((x) => `<div class="bar-row" data-go="leads"><span class="bar-label">${x.o}</span><div class="bar-track"><div class="bar-fill" style="width:${(x.n / maxO) * 100}%"></div></div><span class="bar-val">${x.n}${x.g ? ` · <span style="color:var(--ok)">${x.g}✓</span>` : ''}</span></div>`).join('') : C.empty('target', 'Aún no hay leads');

    const root = C.mount(el, `
      ${db.demo ? `<div class="demo-banner">${C.icon('alert', 16)}<span><b>Estás viendo datos de ejemplo.</b> Las propiedades vienen de tu página web; los clientes son ficticios. Cuando quieras, empieza en limpio.</span><span class="spacer"></span><button class="btn btn-sm" data-go="ajustes">Ir a Ajustes</button></div>` : ''}
      ${C.nube && !db.leads.length && !db.propiedades.length ? `<div class="demo-banner" style="background:var(--brand-50);border-color:#b9dcf5;color:var(--brand-600)">${C.icon('spark', 16)}<span><b>Tu CRM en la nube está listo.</b> Captura tu primer lead o propiedad con <b>+ Nuevo</b>. Si tenías datos en el prototipo, descárgalos ahí en Ajustes › Descargar respaldo y aquí usa Ajustes › Restaurar respaldo.</span></div>` : ''}
      ${C.hayEquipo() && sinAsignar.length ? `<div class="demo-banner">${C.icon('alert', 16)}<span><b>${sinAsignar.length} ${sinAsignar.length === 1 ? 'lead sin asignar' : 'leads sin asignar'}.</b> Solo tú los ves; asígnalos a un asesor para que les dé seguimiento.</span><span class="spacer"></span><button class="btn btn-sm" data-sin-asignar>Asignar</button></div>` : ''}
      <div class="hello"><div><h2>${saludo}${nombre ? ', ' + C.esc(nombre) : ''}</h2><p>${C.fechaLarga(hoy)}</p></div></div>
      <div class="kpis">
        ${kpi('users', 'Leads activos', activos.length, `${nuevos7} nuevos en 7 días`, 'leads')}
        ${kpi('calendar', 'Visitas esta semana', visitas, 'próximos 7 días', 'agenda')}
        ${C.vePropiedades() ? kpi('home', 'Propiedades disponibles', disponibles.length, `de ${db.propiedades.length} en inventario`, 'propiedades') : ''}
        ${kpi('trend', 'Embudo de compra', C.moneyShort(embudoCompra), 'valor de leads activos', 'leads')}
        ${kpi('dollar', 'Comisiones por cobrar', C.moneyShort(montoPorCobrar), `${porCobrar.length} operaciones`, 'expedientes')}
      </div>
      <div class="grid12">
        ${tablaEquipo}
        <section class="card span-7"><div class="card-head"><h3>Próximas citas</h3><span class="spacer"></span><button class="btn btn-sm btn-ghost" data-go="agenda">Ver agenda</button></div><div class="card-body tight">${citas}</div></section>
        <section class="card span-5"><div class="card-head"><h3>Tareas pendientes</h3><span class="spacer"></span><button class="btn btn-sm" data-nueva-tarea>${C.icon('plus', 14)}Tarea</button></div><div class="card-body tight">${tareas}</div></section>
        <section class="card span-7"><div class="card-head"><h3>Requieren seguimiento</h3><span class="muted small">3+ días sin actividad</span></div><div class="card-body tight">${seguimiento}</div></section>
        <section class="card span-5"><div class="card-head"><h3>Embudo de ventas</h3></div><div class="card-body bars">${embudo}</div></section>
        <section class="card span-12"><div class="card-head"><h3>¿De dónde llegan tus clientes?</h3><span class="muted small">total de leads · ✓ apartados o cerrados</span></div><div class="card-body bars">${origen}</div></section>
      </div>`);

    C.on(root, 'click', '[data-go]', (e, t) => C.go(t.dataset.go));
    C.on(root, 'click', '[data-sin-asignar]', () => { C.verLeadsDe('_'); });
    C.on(root, 'click', 'tr[data-asesor]', (e, t) => C.verLeadsDe(t.dataset.asesor));
    C.on(root, 'click', '[data-lead]', (e, t) => { if (e.target.closest('[data-wa]')) return; e.preventDefault(); C.openLead(t.dataset.lead); });
    C.on(root, 'click', '[data-wa]', (e, t) => C.logActividad(t.dataset.wa, 'whatsapp', 'Abrió conversación de WhatsApp'));
    C.on(root, 'click', '[data-evento]', (e, t) => C.eventoForm(C.get('eventos', t.dataset.evento)));
    C.on(root, 'click', '[data-nueva-tarea]', () => C.tareaForm());
    C.on(root, 'change', '[data-tarea]', (e, t) => {
      C.update('tareas', t.dataset.tarea, { hecha: true });
      C.toast('Tarea completada', 'ok', { label: 'Deshacer', fn: () => { C.update('tareas', t.dataset.tarea, { hecha: false }); C.refresh(); } });
      setTimeout(C.refresh, 250);
    });
  };
})(window.CRM);
