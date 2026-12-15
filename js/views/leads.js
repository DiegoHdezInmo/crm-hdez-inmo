/* Leads: embudo tipo Kanban, lista, ficha del cliente y formularios. */
(function (C) {
  C.views = C.views || {};
  const ui = { modo: localStorage.getItem('crm_leads_modo') || 'kanban', q: '', origen: '', credito: '', operacion: '', asesor: '' };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  function filtrados() {
    const q = norm(ui.q);
    return C.db.leads.filter((l) =>
      (!q || norm(l.nombre).includes(q) || (C.digits(l.telefono) + ' ' + C.digits(l.telefono2)).includes(C.digits(q) || '#') || norm(l.zona).includes(q)) &&
      (!ui.origen || l.origen === ui.origen) &&
      (!ui.credito || l.credito === ui.credito) &&
      (!ui.operacion || l.operacion === ui.operacion) &&
      (!ui.asesor || !C.hayEquipo() || (ui.asesor === '_' ? !l.asesor : l.asesor === ui.asesor)));
  }

  // Duplicado (alguien más lo tiene apartado), vencido o por vencer.
  function etiqueta(l, extra = '') {
    const dup = C.dupActual(l);
    if (dup) return `<span class="tag-dup${extra}" title="Lo atiende ${C.esc(C.quienAtiende(dup.asesor, dup.asesorNombre))} desde el ${C.esc(C.fechaHora(dup.desde))}">Duplicado</span>`;
    const v = C.activo(l) && C.vigencia(l);
    if (v && v.vencido) return `<span class="tag-dup venc${extra}" title="La vigencia venció el ${C.esc(C.fecha(v.vence))}">Vencido</span>`;
    if (v && v.dias <= 15) return `<span class="tag-dup pronto${extra}" title="Vigente hasta el ${C.esc(C.fecha(v.vence))}">Vence en ${v.dias} d</span>`;
    return '';
  }

  function tarjeta(l) {
    const p = C.get('propiedades', l.propiedadId);
    const dias = C.diasDesde(l.actualizado);
    const frio = C.activo(l) && dias >= 3;
    return `<div class="kcard" draggable="true" data-id="${l.id}">
      <div class="k-top"><i class="prio prio-${l.prioridad}" title="Prioridad ${l.prioridad}"></i><b class="truncate">${C.esc(l.nombre)}</b>${etiqueta(l)}</div>
      <div class="k-prop truncate">${p ? C.esc(p.titulo) : C.esc(l.zona || (C.vePropiedades() ? 'Sin propiedad asignada' : ''))}</div>
      <div class="k-meta"><span class="k-money">${C.moneyShort(l.presupuesto)}${l.operacion === 'Renta' ? '/mes' : ''}</span>${l.credito ? C.badge(l.credito, '#0072bb') : ''}</div>
      ${C.hayEquipo() ? `<div class="k-asesor ${l.asesor ? '' : 'sin'}">${C.icon('users', 12)}<span class="truncate">${C.esc(C.nombreAsesor(l.asesor))}</span></div>` : ''}
      <div class="k-foot"><span class="truncate">${C.esc(l.origen)}</span><span class="${frio ? 'warn' : ''}">${frio ? '⚠ ' : ''}${C.hace(l.actualizado)}</span></div>
    </div>`;
  }

  // Orden en que llegaron (el más reciente arriba); para Meta es la fecha real del formulario
  const porLlegada = (a, b) => (new Date(b.creado || 0) - new Date(a.creado || 0)) || String(b.id).localeCompare(String(a.id));

  function kanban(lista) {
    return `<div class="kanban">${C.ETAPAS.map((e) => {
      const ls = lista.filter((l) => l.etapa === e.id).sort(porLlegada);
      const total = ls.filter((l) => l.operacion !== 'Renta').reduce((s, l) => s + C.valorLead(l), 0);
      return `<div class="kcol" data-etapa="${e.id}">
        <div class="kcol-head" style="--c:${e.color}"><div class="t">${e.nombre}<span class="n">${ls.length}</span></div><div class="s">${total ? C.moneyShort(total) + ' en compra' : '&nbsp;'}</div></div>
        <div class="kcol-body">${ls.map(tarjeta).join('')}</div></div>`;
    }).join('')}</div>`;
  }

  function tabla(lista) {
    if (!lista.length) return `<div class="card">${C.empty('users', 'No hay leads con estos filtros')}</div>`;
    const filas = lista.slice().sort(porLlegada).map((l) => {
      const p = C.get('propiedades', l.propiedadId);
      return `<tr data-id="${l.id}">
        <td><div class="name-cell">${C.avatar(l.nombre)}<div><div>${C.esc(l.nombre)} ${etiqueta(l)}</div><div class="small muted" style="font-weight:400">${C.esc(C.tel(l.telefono))}${l.telefono2 ? ' · ' + C.esc(C.tel(l.telefono2)) : ''}</div></div></div></td>
        <td>${C.etapaBadge(l.etapa)}</td>
        <td class="hide-sm">${C.esc(p ? p.titulo : l.zona || '—')}</td>
        <td class="num">${C.money(l.presupuesto)}${l.operacion === 'Renta' ? '<span class="muted small">/mes</span>' : ''}</td>
        <td class="hide-sm">${C.esc(l.credito || '—')}</td>
        <td class="hide-sm">${C.esc(l.origen)}</td>
        ${C.hayEquipo() ? `<td class="hide-sm ${l.asesor ? '' : 'warn'}">${C.esc(C.nombreAsesor(l.asesor))}</td>` : ''}
        <td class="hide-sm muted" title="${C.esc(C.fechaHora(l.creado))}">${C.fecha(l.creado)}</td>
        <td class="hide-sm muted">${C.hace(l.actualizado)}</td></tr>`;
    }).join('');
    return `<div class="card table-wrap"><table class="tbl"><thead><tr><th>Cliente</th><th>Etapa</th><th class="hide-sm">Interés</th><th>Presupuesto</th><th class="hide-sm">Crédito</th><th class="hide-sm">Origen</th>${C.hayEquipo() ? '<th class="hide-sm">Asesor</th>' : ''}<th class="hide-sm">Llegó</th><th class="hide-sm">Última actividad</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  }

  C.verLeadsDe = (uid) => { ui.asesor = uid; ui.modo = 'lista'; C.go('leads'); };

  C.views.leads = (el) => {
    const lista = filtrados();
    const sel = (k, label, opts) => `<select data-f="${k}" aria-label="${label}"><option value="">${label}</option>${opts.map((o) => `<option${ui[k] === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
    const root = C.mount(el, `
      <div class="toolbar">
        <div class="seg"><button data-modo="kanban" class="${ui.modo === 'kanban' ? 'on' : ''}">${C.icon('kanban', 15)}Embudo</button><button data-modo="lista" class="${ui.modo === 'lista' ? 'on' : ''}">${C.icon('list', 15)}Lista</button></div>
        <input type="search" class="grow" placeholder="Filtrar por nombre, teléfono o zona" value="${C.esc(ui.q)}" data-q>
        ${sel('operacion', 'Compra y renta', ['Compra', 'Renta'])}
        ${sel('origen', 'Todos los orígenes', C.ORIGENES)}
        ${sel('credito', 'Todo tipo de pago', C.CREDITOS)}
        ${C.hayEquipo() ? `<select data-f="asesor" aria-label="Asesor"><option value="">Todos los asesores</option><option value="_"${ui.asesor === '_' ? ' selected' : ''}>Sin asignar (${C.db.leads.filter((l) => !l.asesor).length})</option>${C.optsAsesores(false).map((o) => `<option value="${o.value}"${ui.asesor === o.value ? ' selected' : ''}>${C.esc(o.label)}</option>`).join('')}</select>` : ''}
        <span class="spacer"></span>
        <span class="muted small">${lista.length} leads</span>
        <button class="btn btn-primary" data-nuevo>${C.icon('plus', 16)}Nuevo lead</button>
      </div>
      <div data-zona>${ui.modo === 'kanban' ? kanban(lista) : tabla(lista)}</div>`);

    C.on(root, 'click', '[data-modo]', (e, t) => { ui.modo = t.dataset.modo; localStorage.setItem('crm_leads_modo', ui.modo); C.render(); });
    C.on(root, 'change', '[data-f]', (e, t) => { ui[t.dataset.f] = t.value; C.render(); });
    const q = root.querySelector('[data-q]');
    q.addEventListener('input', () => {
      ui.q = q.value;
      root.querySelector('[data-zona]').innerHTML = ui.modo === 'kanban' ? kanban(filtrados()) : tabla(filtrados());
    });
    C.on(root, 'click', '[data-nuevo]', () => C.leadForm());
    C.on(root, 'click', '.kcard, tr[data-id]', (e, t) => C.openLead(t.dataset.id));

    // Arrastrar y soltar entre etapas
    C.on(root, 'dragstart', '.kcard', (e, t) => { e.dataTransfer.setData('text/plain', t.dataset.id); e.dataTransfer.effectAllowed = 'move'; t.classList.add('dragging'); });
    C.on(root, 'dragend', '.kcard', (e, t) => t.classList.remove('dragging'));
    C.on(root, 'dragover', '.kcol', (e, t) => { e.preventDefault(); C.$$('.kcol.over', root).forEach((c) => c !== t && c.classList.remove('over')); t.classList.add('over'); });
    C.on(root, 'dragleave', '.kcol', (e, t) => { if (!t.contains(e.relatedTarget)) t.classList.remove('over'); });
    C.on(root, 'drop', '.kcol', (e, t) => { e.preventDefault(); t.classList.remove('over'); C.moverLead(e.dataTransfer.getData('text/plain'), t.dataset.etapa); });
  };

  /* ---------- Cambio de etapa con reglas automáticas ---------- */
  function pedirMotivo() {
    return new Promise((res) => {
      let listo = false;
      const m = C.formModal({
        title: 'Marcar como perdido', submit: 'Marcar perdido',
        fields: [{ name: 'motivo', label: '¿Por qué se perdió?', type: 'select', options: C.MOTIVOS_PERDIDA, full: true }, { name: 'detalle', label: 'Detalle (opcional)', full: true }],
        onSubmit: (d) => { listo = true; res(d.detalle ? `${d.motivo}: ${d.detalle}` : d.motivo); },
      });
      new MutationObserver((_, obs) => { if (!document.body.contains(m)) { obs.disconnect(); if (!listo) res(null); } }).observe(document.body, { childList: true });
    });
  }

  C.moverLead = async (id, etapa) => {
    const l = C.get('leads', id);
    if (!l || l.etapa === etapa) return;
    let motivo = '';
    if (etapa === 'perdido') {
      motivo = await pedirMotivo();
      if (motivo === null) return C.refresh();
    }
    const antes = C.etapa(l.etapa).nombre;
    l.etapa = etapa;
    l.motivoPerdida = etapa === 'perdido' ? motivo : '';
    C.logActividad(id, 'etapa', `Etapa: ${antes} → ${C.etapa(etapa).nombre}${motivo ? ` (${motivo})` : ''}`);

    // La propiedad sigue al cliente cuando aparta o cierra.
    const p = C.get('propiedades', l.propiedadId);
    let nota = '';
    // Solo el administrador cambia el estatus de una propiedad; al asesor se le recuerda avisarle.
    const nuevoEst = p && etapa === 'apartado' && p.estatus === 'Disponible' ? 'Apartada'
      : p && etapa === 'ganado' && ['Disponible', 'Apartada'].includes(p.estatus) ? (p.operacion === 'Renta' ? 'Rentada' : 'Vendida') : '';
    if (nuevoEst && C.esAdmin()) { p.estatus = nuevoEst; nota = ` ${p.titulo} quedó como ${nuevoEst}.`; }
    else if (nuevoEst) nota = ` Avisa al administrador para marcar ${p.titulo} como ${nuevoEst}.`;
    C.save();
    C.refresh();

    const sinExp = !C.db.expedientes.some((x) => x.leadId === id);
    if ((etapa === 'apartado' || etapa === 'ganado') && sinExp) {
      C.toast(`${l.nombre} → ${C.etapa(etapa).nombre}.${nota}`, 'ok', { label: 'Abrir expediente', fn: () => C.expedienteForm({ leadId: id, propiedadId: l.propiedadId }) });
    } else {
      C.toast(`${l.nombre} → ${C.etapa(etapa).nombre}.${nota}`);
    }
  };

  /* ---------- Formulario ---------- */
  const avisoDup = (dup, cual = '') => dup.mio && C.hayEquipo()
    ? `<b>Ya tienes registrado este celular${cual}</b> desde el ${C.esc(C.fechaHora(dup.desde))}, vigente hasta el ${C.esc(C.fecha(dup.vence))}. Si lo registras otra vez, quedará como duplicado.`
    : `<b>Este celular${cual} ya está registrado</b> desde el ${C.esc(C.fechaHora(dup.desde))} y lo atiende ${C.esc(C.quienAtiende(dup.asesor, dup.asesorNombre))} (vigente hasta el ${C.esc(C.fecha(dup.vence))}). Puedes registrarlo, pero quedará como duplicado: el cliente es de quien lo registró primero mientras su registro siga vigente.`;
  const avisoVencido = (r, cual = '') => `<b>Este celular${cual} ya estuvo registrado</b> desde el ${C.esc(C.fechaHora(r.desde))} (lo atiende ${C.esc(C.quienAtiende(r.asesor, r.asesorNombre))}), pero su vigencia de ${C.VIGENCIA_MESES} meses venció el ${C.esc(C.fecha(r.vence))}. Si lo registras ahora, el cliente es de quien lo registre.`;

  C.leadForm = (l = {}) => {
    const nuevo = !l.id;
    const yaValido = !nuevo && l.registro && l.registro.valido;
    let dup = null;
    const m = C.formModal({
      title: nuevo ? 'Nuevo lead' : 'Editar lead',
      submit: nuevo ? 'Crear lead' : 'Guardar',
      fields: [
        { name: 'nombre', label: 'Nombre y apellido', value: l.nombre, required: true, full: true, placeholder: 'Ej. Juan Pérez' },
        { name: 'telefono', label: 'Celular / WhatsApp (10 dígitos)', type: 'tel', value: l.telefono, placeholder: '33 1234 5678' },
        { name: 'telefono2', label: 'Otro celular (opcional)', type: 'tel', value: l.telefono2, placeholder: 'Si tiene otro número' },
        { name: 'email', label: 'Correo (opcional)', type: 'email', value: l.email },
        '<div class="aviso-reg full" data-aviso-registro hidden></div>',
        { name: 'origen', label: '¿Cómo llegó?', type: 'select', options: C.ORIGENES, value: l.origen || 'Meta Ads' },
        { name: 'operacion', label: 'Busca', type: 'select', options: ['Compra', 'Renta'], value: l.operacion || 'Compra' },
        { name: 'presupuesto', label: 'Presupuesto (MXN)', type: 'number', value: l.presupuesto, step: 1000, hint: 'En rentas: renta mensual' },
        { name: 'credito', label: 'Forma de pago', type: 'select', options: C.CREDITOS, value: l.credito || 'Contado' },
        { name: 'zona', label: 'Zona de interés', value: l.zona, placeholder: 'Ej. Zapopan Norte' },
        ...(C.vePropiedades() ? [{ name: 'propiedadId', label: 'Propiedad de interés', type: 'select', options: C.optsProps(), empty: '— Ninguna —', value: l.propiedadId }] : []),
        { name: 'etapa', label: 'Etapa', type: 'select', options: C.ETAPAS.filter((e) => e.id !== 'perdido').map((e) => ({ value: e.id, label: e.nombre })), value: l.etapa || 'nuevo' },
        { name: 'prioridad', label: 'Prioridad', type: 'select', options: C.PRIORIDADES, value: l.prioridad || 'Media' },
        ...(C.hayEquipo() ? [{ name: 'asesor', label: 'Asesor', type: 'select', options: C.optsAsesores(), value: nuevo ? C.miId() : l.asesor || '' }] : []),
        { name: 'notas', label: 'Notas', type: 'textarea', value: l.notas, full: true },
      ],
      onSubmit: (d, f) => {
        // Para apartar al cliente hacen falta nombre, apellido y celular. Se puede guardar así, pero avisando.
        ['telefono', 'telefono2'].forEach((k) => { if (d[k]) d[k] = C.telLimpio(d[k]); });
        const falta = C.faltaRegistro(d);
        if (!yaValido && falta.length && !f.dataset.aunAsi) {
          f.dataset.aunAsi = '1';
          pintar(`<b>Así no aparta al cliente:</b> falta ${C.esc(falta.join(' y '))}. Corrígelo, o vuelve a dar clic en «${nuevo ? 'Crear lead' : 'Guardar'}» para guardarlo incompleto.`, 'inc');
          return false;
        }
        if (C.telMx(d.telefono2) === C.telMx(d.telefono)) d.telefono2 = '';
        if (d.telefono2 && !C.celularValido(d.telefono2) && !f.dataset.aunAsi2) {
          f.dataset.aunAsi2 = '1';
          pintar(`<b>El otro celular no es válido</b> (deben ser 10 dígitos). Corrígelo, o vuelve a dar clic para guardarlo así; no contará para apartar al cliente.`, 'inc');
          return false;
        }
        // Quien no ve propiedades no puede cambiarla; se conserva la que ya tenía.
        d.propiedadId = C.vePropiedades() ? d.propiedadId || null : l.propiedadId || null;
        // Un asesor siempre es dueño de sus leads; el administrador elige.
        if (C.nube && !C.hayEquipo()) d.asesor = nuevo ? C.miId() : l.asesor || (C.esAdmin() ? null : C.miId());
        if ('asesor' in d) d.asesor = d.asesor || null;
        const cambioAsesor = !nuevo && C.hayEquipo() && (d.asesor || null) !== (l.asesor || null);
        const ahora = new Date().toISOString();
        const avisar = (texto) => (dup ? C.toast(`${texto}. Ojo: ese celular ya estaba registrado desde el ${C.fechaHora(dup.desde)} y lo atiende ${C.quienAtiende(dup.asesor, dup.asesorNombre)} hasta el ${C.fecha(dup.vence)}. Quedó como duplicado.`, 'err', { label: 'Entendido', fn: () => {} }) : C.toast(texto));
        if (nuevo) {
          const lead = Object.assign(d, { creado: ahora, actualizado: ahora, motivoPerdida: '', actividades: [{ id: C.uid('a'), tipo: 'creado', texto: `Lead creado · origen: ${d.origen}`, fecha: ahora }] });
          C.sellarLocal(lead, null);
          C.add('leads', lead);
          avisar('Lead creado');
          C.render();
          C.openLead(lead.id);
        } else {
          const cambioEtapa = d.etapa !== l.etapa && l.etapa !== 'perdido';
          const etapaNueva = d.etapa;
          const cambioTel = C.telMx(d.telefono) !== C.telMx(l.telefono);
          const cambioTel2 = C.telMx(d.telefono2) !== C.telMx(l.telefono2);
          if (l.etapa === 'perdido') delete d.etapa;
          else if (cambioEtapa) delete d.etapa;
          const antes = { telefono: l.telefono, telefono2: l.telefono2, registro: l.registro };
          C.update('leads', l.id, Object.assign(d, { actualizado: ahora }));
          C.sellarLocal(C.get('leads', l.id), antes);
          if (cambioAsesor) C.logActividad(l.id, 'nota', `Asignado a ${C.nombreAsesor(d.asesor)}`);
          if (cambioTel && l.telefono) C.logActividad(l.id, 'nota', `Celular cambiado: ${C.tel(l.telefono)} → ${C.tel(d.telefono) || '—'}`);
          if (cambioTel2) C.logActividad(l.id, 'nota', l.telefono2 ? `Otro celular cambiado: ${C.tel(l.telefono2)} → ${C.tel(d.telefono2) || '—'}` : `Otro celular agregado: ${C.tel(d.telefono2)}`);
          if (cambioEtapa) C.moverLead(l.id, etapaNueva); else C.refresh();
          if (cambioTel || cambioTel2) avisar('Cambios guardados'); else C.toast('Cambios guardados');
        }
      },
    });

    // Aviso en vivo mientras se escribe el celular.
    const f = m.querySelector('form');
    const aviso = f.querySelector('[data-aviso-registro]');
    function pintar(html, tipo) {
      aviso.hidden = !html;
      aviso.className = `aviso-reg full ${tipo || ''}`;
      aviso.innerHTML = html ? `${C.icon('alert', 16)}<div>${html}</div>` : '';
    }
    const res = { telefono: null, telefono2: null };
    const actualizar = () => {
      const t1 = C.telMx(f.telefono.value), t2 = C.telMx(f.telefono2.value);
      const cambio1 = !nuevo && t1 !== C.telMx(l.telefono);
      const cambio2 = !nuevo && t2 !== C.telMx(l.telefono2);
      const casos = [[nuevo || cambio1 ? res.telefono : null, ''], [(nuevo || cambio2) && t2 !== t1 ? res.telefono2 : null, ' (otro celular)']];
      const activo = casos.find(([r]) => r && !r.vencido);
      dup = activo ? activo[0] : null;
      if (activo) return pintar(avisoDup(...activo), 'dup');
      if (yaValido && cambio1) return pintar(`Si cambias el celular, el registro de este cliente <b>cuenta desde ahora</b> y no desde el ${C.esc(C.fechaHora(l.registro.fecha))}.`, 'inc');
      if (f.telefono2.value.trim() && !C.celularValido(f.telefono2.value)) return pintar('El otro celular debe tener 10 dígitos.', 'inc');
      const vencido = casos.find(([r]) => r && r.vencido);
      if (vencido) return pintar(avisoVencido(...vencido));
      pintar('');
    };
    const t = {}, vuelta = { telefono: 0, telefono2: 0 };
    const revisar = (campo) => {
      clearTimeout(t[campo]);
      delete f.dataset.aunAsi; delete f.dataset.aunAsi2;
      t[campo] = setTimeout(async () => {
        const n = ++vuelta[campo];
        let r = null;
        try { r = await C.yaRegistrado(f[campo].value, l.id || null); } catch (e) { console.warn('No se pudo revisar el celular', e); }
        if (n !== vuelta[campo]) return;
        res[campo] = r;
        actualizar();
      }, 350);
    };
    f.telefono.addEventListener('input', () => revisar('telefono'));
    f.telefono2.addEventListener('input', () => revisar('telefono2'));
    f.nombre.addEventListener('input', () => { delete f.dataset.aunAsi; if (!dup) actualizar(); });
    if (nuevo && l.telefono) revisar('telefono');
  };

  /* ---------- Ficha del cliente ---------- */
  const TL = {
    creado: ['star', '#0089df', 'Creado'], nota: ['note', '#64748b', 'Nota'], llamada: ['phone', '#0ea5e9', 'Llamada'],
    whatsapp: ['chat', '#1fae54', 'WhatsApp'], correo: ['mail', '#7c3aed', 'Correo'], visita: ['home', '#8b5cf6', 'Visita'],
    etapa: ['flag', '#d97706', 'Etapa'], cita: ['calendar', '#0d9488', 'Cita'], expediente: ['folder', '#0072bb', 'Expediente'],
  };
  let tipoComposer = 'nota';

  C.openLead = (id) => C.drawer(() => {
    const l = C.get('leads', id);
    if (!l) return null;
    const s = C.db.settings;
    const p = C.get('propiedades', l.propiedadId);
    const hoy = C.hoy();
    const exp = C.db.expedientes.find((x) => x.leadId === id);
    const eventos = C.db.eventos.filter((e) => e.leadId === id).sort(C.ordenEventos);
    const prox = eventos.filter((e) => e.fecha >= hoy && !e.hecho);
    const pasadas = eventos.filter((e) => e.fecha < hoy || e.hecho).slice(-3).reverse();
    const tareas = C.db.tareas.filter((t) => t.leadId === id).sort((a, b) => Number(a.hecha) - Number(b.hecha) || (a.vence || '').localeCompare(b.vence || ''));
    const nombre1 = l.nombre.split(' ')[0];
    const datosWA = C.datosWA(l);
    const menuWA = C.plantillasWA().map((pl, i) => {
      const r = C.llenarPlantilla(pl.texto, datosWA);
      return r.falta.length
        ? `<span class="dd-item dis" title="Falta: ${C.esc(r.falta.map((k) => C.VARIABLES_WA[k] || k).join(', '))}">${C.icon('chat', 15)}${C.esc(pl.nombre)}<small>falta ${C.esc(C.VARIABLES_WA[r.falta[0]] || r.falta[0])}</small></span>`
        : `<a class="dd-item" href="${C.waLink(l.telefono, r.texto)}" target="_blank" rel="noopener" data-wa-pl="${i}">${C.icon('chat', 15)}${C.esc(pl.nombre)}</a>`;
    }).join('') + `<a class="dd-item" href="${C.waLink(l.telefono)}" target="_blank" rel="noopener" data-wa-pl="libre">${C.icon('edit', 15)}Mensaje en blanco</a>`;
    const perdido = l.etapa === 'perdido';
    const idx = C.ETAPAS.findIndex((e) => e.id === l.etapa);
    const reg = l.registro || null;
    const falta = reg ? reg.falta || [] : C.faltaRegistro(l);
    const dupA = C.dupActual(l);
    const vig = C.vigencia(l);
    const avisos = (dupA
      ? `<div class="aviso-reg dup">${C.icon('alert', 16)}<div><b>Ya estaba registrado.</b> Este cliente está registrado desde el ${C.esc(C.fechaHora(dupA.desde))} y lo atiende ${C.esc(C.quienAtiende(dupA.asesor, dupA.asesorNombre))}, vigente hasta el ${C.esc(C.fecha(dupA.vence))}. El cliente es de quien lo registró primero mientras su registro siga vigente.${C.esAdmin() && C.get('leads', dupA.leadId) ? ` <a href="#" data-ver-primero="${C.esc(dupA.leadId)}">Ver el primer registro</a>` : ''}</div></div>`
      : vig && vig.vencido && C.activo(l)
      ? `<div class="aviso-reg inc">${C.icon('alert', 16)}<div><b>Vigencia vencida:</b> este registro apartó al cliente ${C.VIGENCIA_MESES} meses, hasta el ${C.esc(C.fecha(vig.vence))}. El lead no se borra ni cambia de asesor, pero ya no aparta al cliente: si otro asesor lo registra, se lo queda.</div></div>`
      : '') + (reg && !reg.valido
      ? `<div class="aviso-reg inc">${C.icon('alert', 16)}<div><b>Registro incompleto:</b> falta ${C.esc(falta.join(' y ') || 'nombre, apellido y celular')}. Mientras falte, este registro no aparta al cliente. <a href="#" data-editar>Completar</a></div></div>`
      : '');
    const regTxt = reg && reg.valido ? `${C.fechaHora(reg.fecha)}${C.hayEquipo() && reg.porNombre ? ' · ' + reg.porNombre : ''}` : reg ? 'Incompleto' : C.nube ? 'Guardando…' : '—';
    const vigTxt = !vig ? 'Empieza cuando el registro esté completo' : vig.vencido ? `Venció el ${C.fecha(vig.vence)}` : `Hasta el ${C.fecha(vig.vence)} · ${vig.dias === 1 ? 'queda 1 día' : `quedan ${vig.dias} días`}`;

    const path = `<div class="path ${perdido ? 'lost' : ''}">${C.ETAPAS.filter((e) => e.id !== 'perdido').map((e, i) =>
      `<button data-etapa="${e.id}" class="${e.id === l.etapa ? 'current' : !perdido && i < idx ? 'done' : ''}" title="${e.nombre}">${e.corto || e.nombre}</button>`).join('')}</div>
      <div class="row small" style="justify-content:flex-end">${perdido ? `<span class="overdue">Perdido: ${C.esc(l.motivoPerdida)}</span><span class="spacer"></span><button class="btn btn-sm btn-ghost" data-etapa="contactado">Reactivar</button>` : `<button class="btn btn-sm btn-ghost btn-text-danger" data-etapa="perdido">Marcar como perdido</button>`}</div>`;

    const evHTML = (e) => `<div class="event ${e.hecho ? 'done' : ''}" style="--c:${C.colorEvento(e.tipo)}"><span class="bar"></span><div class="e-body" data-evento="${e.id}"><div class="e-time">${C.fechaCorta(e.fecha)} · ${e.hora}</div><div class="e-title">${C.esc(e.titulo)}</div></div>${C.badge(e.tipo, C.colorEvento(e.tipo))}</div>`;

    const tl = l.actividades.map((a) => {
      const [ic, col] = TL[a.tipo] || TL.nota;
      return `<div class="tl"><span class="tl-ic" style="--c:${col}">${C.icon(ic, 14)}</span><div class="tl-body"><div class="tl-text">${C.esc(a.texto)}</div><div class="tl-meta">${(TL[a.tipo] || TL.nota)[2]} · ${C.hace(a.fecha)}</div></div></div>`;
    }).join('');

    return {
      key: 'lead:' + id,
      head: `${C.avatar(l.nombre, 'lg')}<div style="min-width:0"><h2 class="truncate">${C.esc(l.nombre)}</h2><div class="muted small">${C.esc(l.origen)}${l.meta && l.meta.plataforma ? ' · ' + C.esc(l.meta.plataforma) : ''} · ${reg && reg.valido ? 'registrado el ' + C.esc(C.fechaHora(reg.fecha)) : 'desde ' + C.fecha(l.creado)}${dupA ? ' · ' + C.badge('Duplicado', '#dc2626') : vig && vig.vencido && C.activo(l) ? ' · ' + C.badge('Vencido', '#64748b') : ''}</div></div>`,
      headExtra: `<div class="actions-row">
          ${l.telefono ? `<span class="menu-wrap"><button type="button" class="btn btn-sm btn-wa" data-wa-menu aria-haspopup="true" aria-expanded="false">${C.icon('chat', 15)}WhatsApp ▾</button><div class="dropdown left" data-wa-lista hidden>${menuWA}</div></span><a class="btn btn-sm" href="tel:${C.digits(l.telefono)}" data-llamar>${C.icon('phone', 15)}Llamar</a>` : ''}
          ${l.email ? `<a class="btn btn-sm" href="mailto:${C.esc(l.email)}">${C.icon('mail', 15)}Correo</a>` : ''}
          <button class="btn btn-sm" data-cita>${C.icon('calendar', 15)}Agendar</button>
          <span class="spacer"></span>
          <button class="icon-btn" data-editar title="Editar" aria-label="Editar">${C.icon('edit', 17)}</button>
          ${C.esAdmin() ? `<button class="icon-btn" data-borrar title="Eliminar" aria-label="Eliminar">${C.icon('trash', 17)}</button>` : ''}
        </div>${path}`,
      body: `${avisos}
        <section class="card"><div class="card-body"><div class="info-grid">
          <div><div class="k">Registro del cliente (fecha y hora)</div><div class="v ${reg && !reg.valido ? 'warn' : ''}">${C.esc(regTxt)}</div></div>
          <div><div class="k">Vigencia (${C.VIGENCIA_MESES} meses)</div><div class="v ${vig && (vig.vencido || vig.dias <= 15) ? 'warn' : ''}">${C.esc(vigTxt)}</div></div>
          <div><div class="k">Celular</div><div class="v">${l.telefono ? `<span class="contacto" data-contacto="telefono" role="button" tabindex="0" title="Toca o deja presionado para ver opciones">${C.esc(C.tel(l.telefono))}</span>` : '—'}</div></div>
          ${l.telefono2 ? `<div><div class="k">Otro celular</div><div class="v"><span class="contacto" data-contacto="telefono2" role="button" tabindex="0" title="Toca o deja presionado para ver opciones">${C.esc(C.tel(l.telefono2))}</span> · <a href="${C.waLink(l.telefono2)}" target="_blank" rel="noopener">WhatsApp</a></div></div>` : ''}
          <div><div class="k">Correo</div><div class="v">${l.email ? `<span class="contacto" data-contacto="email" role="button" tabindex="0" title="Toca o deja presionado para ver opciones">${C.esc(l.email)}</span>` : '—'}</div></div>
          <div><div class="k">Busca</div><div class="v">${C.esc(l.operacion)}</div></div>
          <div><div class="k">Presupuesto</div><div class="v num">${C.money(l.presupuesto)}${l.operacion === 'Renta' ? ' /mes' : ''}</div></div>
          <div><div class="k">Forma de pago</div><div class="v">${C.esc(l.credito || '—')}</div></div>
          <div><div class="k">Zona de interés</div><div class="v">${C.esc(l.zona) || '—'}</div></div>
          <div><div class="k">Prioridad</div><div class="v row" style="gap:6px"><i class="prio prio-${l.prioridad}"></i>${l.prioridad}</div></div>
          <div><div class="k">Última actividad</div><div class="v">${C.hace(l.actualizado)}</div></div>
          ${C.hayEquipo() ? `<div><div class="k">Asesor</div><div class="v ${l.asesor ? '' : 'warn'}">${C.esc(C.nombreAsesor(l.asesor))} · <a href="#" data-editar>cambiar</a></div></div>` : ''}
          ${l.meta ? `<div style="grid-column:1/-1"><div class="k">Anuncio de Meta</div><div class="v small">${[l.meta.campana && 'Campaña: ' + C.esc(l.meta.campana), l.meta.anuncio && 'Anuncio: ' + C.esc(l.meta.anuncio), l.meta.formulario && 'Formulario: ' + C.esc(l.meta.formulario), l.meta.pagina && 'Página: ' + C.esc(l.meta.pagina)].filter(Boolean).join('<br>') || '—'}</div></div>` : ''}
          ${l.tiktok ? `<div style="grid-column:1/-1"><div class="k">Anuncio de TikTok</div><div class="v small">${[l.tiktok.campana && 'Campaña: ' + C.esc(l.tiktok.campana), l.tiktok.anuncio && 'Anuncio: ' + C.esc(l.tiktok.anuncio), l.tiktok.formulario && 'Formulario: ' + C.esc(l.tiktok.formulario)].filter(Boolean).join('<br>') || '—'}</div></div>` : ''}
          ${l.notas ? `<div style="grid-column:1/-1"><div class="k">Notas</div><div class="v" style="white-space:pre-wrap">${C.esc(l.notas)}</div></div>` : ''}
        </div></div></section>

        ${!C.vePropiedades() ? '' : `<section class="card"><div class="card-head"><h3>Propiedad de interés</h3></div><div class="card-body">
          ${p ? `<div class="prop-mini" data-prop="${p.id}"><div class="ph">${C.fotoProp(p, 20)}</div><div style="min-width:0"><b class="truncate" style="display:block">${C.esc(p.titulo)}</b><div class="small muted">${C.esc(p.colonia)} · ${C.esc(C.precioTxt(p))}${p.operacion === 'Renta' ? '/mes' : ''}</div><div style="margin-top:4px">${C.badge(p.estatus, C.colorEstatus(p.estatus), true)}</div></div></div>`
            : `<div class="muted small">Sin propiedad asignada. <a href="#" data-editar>Asignar una</a></div>`}
        </div></section>`}

        <section class="card"><div class="card-head"><h3>Crédito y expediente</h3></div><div class="card-body">
          ${exp ? `<div class="prop-mini" data-exp="${exp.id}"><div style="flex:1;min-width:0"><div class="row"><b>${C.esc(exp.tipoCredito)}${exp.institucion && exp.institucion !== exp.tipoCredito ? ' · ' + C.esc(exp.institucion) : ''}</b><span class="spacer"></span>${C.badge(exp.etapa, exp.etapa === 'Cerrado' ? '#16a34a' : '#0089df')}</div>
              <div class="steps ${exp.etapa === 'Cerrado' ? 'closed' : ''}" style="margin:8px 0 4px">${C.ETAPAS_EXP.map((e, i) => `<i class="${i <= C.ETAPAS_EXP.indexOf(exp.etapa) ? 'on' : ''}"></i>`).join('')}</div>
              <div class="small muted">${C.docsCompletos(exp)}/${C.DOCUMENTOS.length} documentos · comisión ${C.money(C.comisionExp(exp))}</div></div></div>`
            : `<div class="row"><span class="muted small">Aún no hay expediente.</span><span class="spacer"></span><button class="btn btn-sm" data-nuevo-exp>${C.icon('folder', 14)}Crear expediente</button></div>`}
        </div></section>

        <section class="card"><div class="card-head"><h3>Citas</h3><span class="spacer"></span><button class="btn btn-sm" data-cita>${C.icon('plus', 14)}Agendar</button></div><div class="card-body tight">
          ${prox.length || pasadas.length ? prox.map(evHTML).join('') + (pasadas.length ? `<div class="sr-group">Anteriores</div>${pasadas.map(evHTML).join('')}` : '') : '<div class="muted small" style="padding:8px">Sin citas.</div>'}
        </div></section>

        <section class="card"><div class="card-head"><h3>Tareas</h3></div><div class="card-body tight">
          ${tareas.map((t) => `<div class="task ${t.hecha ? 'done' : ''}"><input type="checkbox" data-tarea="${t.id}" ${t.hecha ? 'checked' : ''} aria-label="Completar"><div class="t-body"><div class="t-title">${C.esc(t.titulo)}</div>${t.vence ? `<div class="t-meta"><span class="${!t.hecha && t.vence < hoy ? 'overdue' : ''}">${C.venceTxt(t.vence)}</span></div>` : ''}</div></div>`).join('')}
          <form class="row" data-add-tarea style="padding:8px 6px"><input type="text" name="titulo" placeholder="Nueva tarea para ${C.esc(nombre1)}…" required><input type="date" name="vence" value="${C.isoDate(C.addDays(1))}" style="width:150px"><button class="btn btn-sm" type="submit">${C.icon('plus', 14)}</button></form>
        </div></section>

        <section class="card"><div class="card-head"><h3>Actividad</h3></div><div class="card-body">
          <form class="composer" data-composer>
            <div class="seg types">${['nota', 'llamada', 'whatsapp', 'visita', 'correo'].map((t) => `<button type="button" data-tipo="${t}" class="${t === tipoComposer ? 'on' : ''}">${C.icon(TL[t][0], 13)}${TL[t][2]}</button>`).join('')}</div>
            <textarea name="texto" rows="2" placeholder="¿Qué pasó? Ej. Le mandé la ficha, quiere visitar el sábado…" required></textarea>
            <div class="row" style="justify-content:flex-end;margin-top:8px"><button class="btn btn-primary btn-sm" type="submit">Registrar</button></div>
          </form>
          <div class="timeline">${tl}</div>
        </div></section>`,
      onMount: (root) => {
        C.on(root, 'click', '[data-etapa]', (e, t) => C.moverLead(id, t.dataset.etapa));
        C.on(root, 'click', '[data-editar]', (e) => { e.preventDefault(); C.leadForm(C.get('leads', id)); });
        C.on(root, 'click', '[data-ver-primero]', (e, a) => { e.preventDefault(); C.openLead(a.dataset.verPrimero); });
        C.on(root, 'click', '[data-borrar]', async () => {
          if (await C.confirm(`¿Eliminar a ${l.nombre}? También se borran sus tareas y su expediente.`)) { C.eliminarLead(id); C.closeDrawer(); C.render(); C.toast('Lead eliminado'); }
        });
        C.on(root, 'click', '[data-wa-menu]', (e, b) => {
          const lista = root.querySelector('[data-wa-lista]');
          lista.hidden = !lista.hidden;
          b.setAttribute('aria-expanded', String(!lista.hidden));
          if (!lista.hidden) setTimeout(() => document.addEventListener('click', (ev) => { if (!ev.target.closest('[data-wa-menu]')) { lista.hidden = true; b.setAttribute('aria-expanded', 'false'); } }, { once: true }), 0);
        });
        C.on(root, 'click', '[data-wa-pl]', (e, a) => {
          const pl = C.plantillasWA()[a.dataset.waPl];
          C.logActividad(id, 'whatsapp', pl ? `Mensaje de WhatsApp: ${pl.nombre}` : 'Abrió conversación de WhatsApp');
          setTimeout(C.refresh, 300);
        });
        /* Celular o correo: al tocarlo o dejarlo presionado sale el menú para llamar, escribir o guardar el contacto */
        const menuContacto = (campo) => {
          const lead = C.get('leads', id);
          if (!lead) return;
          const valor = lead[campo] || '';
          const esCorreo = campo === 'email';
          const op = (attrs, icono, texto, sub = '') => `<a class="dd-item" ${attrs}>${C.icon(icono, 18)}<span><b>${texto}</b>${sub ? `<small>${sub}</small>` : ''}</span></a>`;
          const items = (esCorreo
            ? op(`href="mailto:${C.esc(valor)}"`, 'mail', 'Enviar correo', C.esc(valor))
            : op(`href="tel:${C.digits(C.telLimpio(valor))}" data-c-llamar`, 'phone', 'Llamar', C.esc(C.tel(valor)))
              + op(`href="${C.waLink(valor)}" target="_blank" rel="noopener" data-c-wa`, 'chat', 'WhatsApp', C.esc(C.tel(valor))))
            + op('href="#" data-c-guardar', 'userAdd', 'Agregar a Contactos', [C.apellidoContacto() && `${lead.nombre} ${C.apellidoContacto()}`, C.tel(lead.telefono), C.tel(lead.telefono2), lead.email].filter(Boolean).map(C.esc).join(' · '))
            + op('href="#" data-c-copiar', 'copy', 'Copiar', C.esc(esCorreo ? valor : C.tel(valor)));
          const m = C.modal({ title: lead.nombre, size: 'sm', body: `<div class="menu-contacto">${items}</div>` });
          m.classList.add('hoja');
          C.on(m, 'click', '[data-c-llamar]', () => { C.logActividad(id, 'llamada', 'Llamada saliente'); C.closeModal(); setTimeout(C.refresh, 300); });
          C.on(m, 'click', '[data-c-wa]', () => { C.logActividad(id, 'whatsapp', 'Abrió conversación de WhatsApp'); C.closeModal(); setTimeout(C.refresh, 300); });
          // En iPhone la tarjeta se prepara al abrir el menú, para que el toque abra el contacto directo.
          const ligaGuardar = m.querySelector('[data-c-guardar]');
          let urlContacto = null;
          // En la app instalada se abre en la misma pantalla (una ventana aparte no muestra la tarjeta); en Safari, en otra pestaña.
          const listo = C.esIOS() ? C.prepararContacto(lead).then((u) => { urlContacto = u; ligaGuardar.href = u; if (!C.appInstalada()) ligaGuardar.target = '_blank'; }).catch(() => {}) : null;
          C.on(m, 'click', '[data-c-guardar]', async (e) => {
            if (C.esIOS() && urlContacto) { setTimeout(C.closeModal, 100); return; } // el enlace ya apunta a la tarjeta
            e.preventDefault();
            if (listo) await listo;
            C.guardarContacto(lead, urlContacto);
            C.closeModal();
          });
          C.on(m, 'click', '[data-c-copiar]', async (e) => { e.preventDefault(); await C.copiar(esCorreo ? valor : C.digits(C.telLimpio(valor))); C.closeModal(); C.toast('Copiado'); });
        };
        let presion = null, ignorarClick = false;
        const abrirContacto = (t) => { if (!C._modal) menuContacto(t.dataset.contacto); };
        C.on(root, 'click', '[data-contacto]', (e, t) => { if (ignorarClick) { ignorarClick = false; return; } abrirContacto(t); });
        C.on(root, 'keydown', '[data-contacto]', (e, t) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirContacto(t); } });
        C.on(root, 'contextmenu', '[data-contacto]', (e, t) => { e.preventDefault(); abrirContacto(t); });
        C.on(root, 'touchstart', '[data-contacto]', (e, t) => {
          clearTimeout(presion); t.classList.add('presionado');
          presion = setTimeout(() => { t.classList.remove('presionado'); ignorarClick = true; setTimeout(() => { ignorarClick = false; }, 1000); if (navigator.vibrate) navigator.vibrate(15); abrirContacto(t); }, 450);
        });
        ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => C.on(root, ev, '[data-contacto]', (e, t) => { clearTimeout(presion); t.classList.remove('presionado'); }));
        C.on(root, 'click', '[data-llamar]', () => { C.logActividad(id, 'llamada', 'Llamada saliente'); setTimeout(C.refresh, 300); });
        C.on(root, 'click', '[data-cita]', () => C.eventoForm({ leadId: id, propiedadId: l.propiedadId, tipo: 'Visita', fecha: C.isoDate(C.addDays(1)), titulo: p ? `Visita ${p.titulo}` : '' }));
        C.on(root, 'click', '[data-evento]', (e, t) => C.eventoForm(C.get('eventos', t.dataset.evento)));
        C.on(root, 'click', '[data-prop]', (e, t) => C.openPropiedad(t.dataset.prop));
        C.on(root, 'click', '[data-exp]', (e, t) => C.openExpediente(t.dataset.exp));
        C.on(root, 'click', '[data-nuevo-exp]', () => C.expedienteForm({ leadId: id, propiedadId: l.propiedadId }));
        C.on(root, 'change', '[data-tarea]', (e, t) => { C.update('tareas', t.dataset.tarea, { hecha: t.checked }); C.refresh(); });
        C.on(root, 'submit', '[data-add-tarea]', (e, f) => {
          e.preventDefault();
          const d = C.readForm(f);
          if (!d.titulo) return;
          C.add('tareas', { titulo: d.titulo, vence: d.vence, prioridad: 'Media', leadId: id, hecha: false });
          C.refresh();
        });
        C.on(root, 'click', '[data-tipo]', (e, t) => { tipoComposer = t.dataset.tipo; C.$$('[data-tipo]', root).forEach((b) => b.classList.toggle('on', b === t)); });
        C.on(root, 'submit', '[data-composer]', (e, f) => {
          e.preventDefault();
          const texto = f.texto.value.trim();
          if (!texto) return;
          C.logActividad(id, tipoComposer, texto);
          C.refresh();
        });
      },
    };
  });
})(window.CRM);
