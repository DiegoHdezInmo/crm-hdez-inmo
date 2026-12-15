/* Créditos y expedientes: trámite, documentos, apartado y comisión. */
(function (C) {
  C.views = C.views || {};
  const ui = { etapa: '', asesor: '' };
  const CORTO = { 'Precalificación': 'Precalif.', 'Integración de expediente': 'Expediente' };

  C.views.expedientes = (el) => {
    const todos = C.db.expedientes.filter((x) => !ui.asesor || !C.hayEquipo() || C.asesorDe(x) === ui.asesor);
    const lista = todos.filter((x) => !ui.etapa || x.etapa === ui.etapa)
      .sort((a, b) => C.ETAPAS_EXP.indexOf(a.etapa) - C.ETAPAS_EXP.indexOf(b.etapa) || new Date(b.creado) - new Date(a.creado));
    const activos = todos.filter((x) => x.etapa !== 'Cerrado');
    const montoCreditos = activos.reduce((s, x) => s + (x.montoCredito || 0), 0);
    const pend = todos.filter((x) => x.comisionEstatus !== 'Cobrada');
    const cobr = todos.filter((x) => x.comisionEstatus === 'Cobrada' && (x.comisionFecha || '').slice(0, 4) === String(new Date().getFullYear()));

    const filas = lista.map((x) => {
      const l = C.get('leads', x.leadId);
      const p = C.get('propiedades', x.propiedadId);
      const i = C.ETAPAS_EXP.indexOf(x.etapa);
      const docs = C.docsCompletos(x);
      return `<div class="exp-row" data-id="${x.id}">
        <div class="row" style="min-width:0">${C.avatar(l ? l.nombre : '?')}<div style="min-width:0"><b class="truncate" style="display:block">${C.esc(l ? l.nombre : 'Cliente eliminado')}</b><span class="small muted truncate" style="display:block">${C.esc(p ? p.titulo : 'Sin propiedad')}${C.hayEquipo() ? ' · ' + C.esc(C.nombreAsesor(C.asesorDe(x))) : ''}</span></div></div>
        <div><b>${C.esc(x.tipoCredito)}</b><div class="small muted">${C.esc(x.institucion && x.institucion !== x.tipoCredito ? x.institucion : '')}${x.montoCredito ? ' ' + C.moneyShort(x.montoCredito) : ''}</div></div>
        <div><div class="small" style="font-weight:600;margin-bottom:5px">${C.esc(x.etapa)}</div><div class="steps ${x.etapa === 'Cerrado' ? 'closed' : ''}">${C.ETAPAS_EXP.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div></div>
        <div class="hide-md"><div class="small muted" style="margin-bottom:5px">${docs}/${C.DOCUMENTOS.length} docs${C.archivosDe(x.id).length ? ` · 📎 ${C.archivosDe(x.id).length}` : ''}</div><div class="progress"><i style="width:${(docs / C.DOCUMENTOS.length) * 100}%"></i></div></div>
        <div class="hide-md" style="text-align:right"><b class="num">${C.money(C.comisionExp(x))}</b><div>${C.badge(x.comisionEstatus, x.comisionEstatus === 'Cobrada' ? '#16a34a' : '#d97706')}</div></div>
      </div>`;
    }).join('');

    const root = C.mount(el, `
      <div class="kpis">
        <div class="card kpi"><div class="lbl">${C.icon('folder', 15)}Expedientes activos</div><div class="val">${activos.length}</div><div class="sub">${todos.length - activos.length} cerrados</div></div>
        <div class="card kpi"><div class="lbl">${C.icon('key', 15)}Créditos en trámite</div><div class="val">${C.moneyShort(montoCreditos)}</div><div class="sub">monto solicitado</div></div>
        <div class="card kpi"><div class="lbl">${C.icon('dollar', 15)}Comisiones por cobrar</div><div class="val">${C.moneyShort(pend.reduce((s, x) => s + C.comisionExp(x), 0))}</div><div class="sub">${pend.length} operaciones</div></div>
        <div class="card kpi"><div class="lbl">${C.icon('check', 15)}Cobrado en ${new Date().getFullYear()}</div><div class="val">${C.moneyShort(cobr.reduce((s, x) => s + C.comisionExp(x), 0))}</div><div class="sub">${cobr.length} operaciones</div></div>
      </div>
      <div class="toolbar">
        <div class="filters">
          <button class="fchip ${!ui.etapa ? 'on' : ''}" data-etapa="">Todos <span>${todos.length}</span></button>
          ${C.ETAPAS_EXP.map((e) => `<button class="fchip ${ui.etapa === e ? 'on' : ''}" data-etapa="${e}">${e} <span>${todos.filter((x) => x.etapa === e).length}</span></button>`).join('')}
        </div>
        <span class="spacer"></span>
        ${C.hayEquipo() ? `<select data-asesor aria-label="Asesor" style="width:auto"><option value="">Todo el equipo</option>${C.optsAsesores(false).map((o) => `<option value="${o.value}"${ui.asesor === o.value ? ' selected' : ''}>${C.esc(o.label)}</option>`).join('')}</select>` : ''}
        <button class="btn btn-primary" data-nuevo>${C.icon('plus', 16)}Nuevo expediente</button>
      </div>
      <section class="card">
        <div class="exp-row exp-head"><div>Cliente</div><div>Crédito</div><div>Etapa</div><div class="hide-md">Documentos</div><div class="hide-md" style="text-align:right">Comisión</div></div>
        ${lista.length ? filas : C.empty('folder', 'No hay expedientes en esta etapa')}
      </section>`);

    C.on(root, 'click', '[data-etapa]', (e, t) => { ui.etapa = t.dataset.etapa; C.render(); });
    C.on(root, 'click', '[data-nuevo]', () => C.expedienteForm());
    C.on(root, 'change', '[data-asesor]', (e, t) => { ui.asesor = t.value; C.render(); });
    C.on(root, 'click', '.exp-row[data-id]', (e, t) => C.openExpediente(t.dataset.id));
  };

  /* ---------- Ficha del expediente ---------- */
  C.openExpediente = (id) => C.drawer(() => {
    const x = C.get('expedientes', id);
    if (!x) return null;
    const l = C.get('leads', x.leadId);
    const p = C.get('propiedades', x.propiedadId);
    const i = C.ETAPAS_EXP.indexOf(x.etapa);
    const docs = C.docsCompletos(x);
    const comision = C.comisionExp(x);
    const enganche = (x.precioOperacion || 0) - (x.montoCredito || 0);
    const nArch = C.archivosDe(id).length;
    const filaDoc = (d) => {
      const arch = C.archivosDe(id, d);
      const otros = d === C.DOC_OTROS;
      return `<div class="doc-row" data-drop="${C.esc(d)}">
        <div class="doc-main">
          ${otros ? '<span class="doc-check"><b>Otros documentos</b></span>'
            : C.DOCS_APARTADO.includes(d) ? `<span class="doc-check"><span class="doc-ok ${arch.length || x.documentos?.[d] ? 'si' : ''}">${arch.length || x.documentos?.[d] ? C.icon('check', 12) : ''}</span><span>${C.esc(d)}</span></span>`
            : `<label class="doc-check"><input type="checkbox" data-doc="${C.esc(d)}" ${x.documentos?.[d] ? 'checked' : ''}><span>${C.esc(d)}</span></label>`}
          <label class="btn btn-sm doc-up" title="Subir archivo a ${C.esc(otros ? 'Otros documentos' : d)}">${C.icon('upload', 14)}<span>Subir</span><input type="file" hidden multiple accept="${C.ACEPTA_DOCS}" data-subir="${C.esc(d)}"></label>
        </div>
        ${arch.length ? `<div class="doc-files">${arch.map((a) => `<span class="file-chip">
          <button type="button" data-ver="${a.id}" title="Ver ${C.esc(a.nombre)}">${C.icon(a.tipo.startsWith('image/') ? 'image' : 'file', 13)}<span class="truncate">${C.esc(a.nombre)}</span></button>
          <small>${C.tamano(a.tamano)}</small>
          <button type="button" class="x" data-quitar-archivo="${a.id}" aria-label="Eliminar ${C.esc(a.nombre)}" title="Eliminar">${C.icon('x', 12)}</button></span>`).join('')}</div>` : ''}
      </div>`;
    };
    return {
      key: 'exp:' + id,
      head: `<div style="min-width:0"><div class="muted small">Expediente ${C.esc(x.tipoCredito)}</div><h2 class="truncate">${C.esc(l ? l.nombre : 'Cliente eliminado')}</h2><div class="muted small truncate">${C.esc(p ? p.titulo : 'Sin propiedad')}</div></div>`,
      headExtra: `<div class="actions-row">
        <button class="btn btn-sm" data-recibo ${x.apartadoMonto ? '' : 'disabled title="Captura primero el monto del apartado"'}>${C.icon('printer', 15)}Recibo de apartado</button>
        ${l ? `<button class="btn btn-sm" data-lead="${l.id}">${C.icon('users', 15)}Ver cliente</button>` : ''}
        <span class="spacer"></span>
        <button class="icon-btn" data-editar title="Editar" aria-label="Editar">${C.icon('edit', 17)}</button>
        ${C.esAdmin() ? `<button class="icon-btn" data-borrar title="Eliminar" aria-label="Eliminar">${C.icon('trash', 17)}</button>` : ''}</div>
        <div class="path">${C.ETAPAS_EXP.map((e, j) => `<button data-etapa-exp="${e}" class="${j === i ? 'current' : j < i ? 'done' : ''}" title="${e}">${CORTO[e] || e}</button>`).join('')}</div>`,
      body: `
        <section class="card"><div class="card-head"><h3>Crédito</h3></div><div class="card-body"><div class="info-grid">
          <div><div class="k">Tipo</div><div class="v">${C.esc(x.tipoCredito)}</div></div>
          <div><div class="k">Institución</div><div class="v">${C.esc(x.institucion) || '—'}</div></div>
          <div><div class="k">Precio de la operación</div><div class="v num">${C.money(x.precioOperacion)}</div></div>
          <div><div class="k">Monto del crédito</div><div class="v num">${x.montoCredito ? C.money(x.montoCredito) : '—'}</div></div>
          <div><div class="k">${x.tipoCredito === 'Contado' ? 'Pago de contado' : 'Enganche / diferencia'}</div><div class="v num">${C.money(enganche)}</div></div>
          <div><div class="k">Abierto</div><div class="v">${C.fecha(x.creado)}</div></div>
        </div></div></section>

        <section class="card"><div class="card-head"><h3>Documentos</h3><span class="spacer"></span><span class="small muted">${docs} de ${C.DOCUMENTOS.length} entregados${nArch ? ` · ${nArch} ${nArch === 1 ? 'archivo' : 'archivos'}` : ''}</span></div><div class="card-body">
          <div class="progress"><i style="width:${(docs / C.DOCUMENTOS.length) * 100}%"></i></div>
          <p class="small muted" style="margin:8px 0 4px">Sube PDF, fotos o Word con <b>Subir</b>, o arrastra los archivos sobre el documento. Al subir uno se marca como entregado.</p>
          <div class="doc-rows">${C.DOCUMENTOS.map(filaDoc).join('')}${filaDoc(C.DOC_OTROS)}</div>
        </div></section>

        <section class="card"><div class="card-head"><h3>Apartado</h3></div><div class="card-body">
          ${x.apartadoMonto ? `<div class="info-grid">
            <div><div class="k">Monto</div><div class="v money-big" style="font-size:18px">${C.money(x.apartadoMonto)}</div></div>
            <div><div class="k">Fecha · Folio</div><div class="v">${C.fecha(x.apartadoFecha)} · ${C.esc(x.folio || '—')}</div></div>
            <div style="grid-column:1/-1"><div class="k">Dirección para el recibo</div><div class="v">${C.esc(C.direccionExp(x)) || '<span class="muted">Falta: edita el expediente para capturarla</span>'}</div></div></div>`
          : '<div class="muted small">Sin apartado registrado. Edita el expediente para capturarlo.</div>'}
          <div class="doc-grupo">Comprobantes del apartado</div>
          <div class="doc-rows">${C.DOCS_APARTADO.map(filaDoc).join('')}</div>
        </div></section>

        <section class="card"><div class="card-head"><h3>Comisión</h3><span class="spacer"></span>${C.badge(x.comisionEstatus, x.comisionEstatus === 'Cobrada' ? '#16a34a' : '#d97706', true)}</div><div class="card-body">
          <div class="row wrap"><div><div class="money-big">${C.money(comision)}</div><div class="small muted">${x.comisionPct || 0}% de ${C.money(x.precioOperacion)}${x.comisionFecha ? ` · cobrada el ${C.fecha(x.comisionFecha)}` : ''}</div></div><span class="spacer"></span>
          ${!C.esAdmin() ? '' : x.comisionEstatus === 'Cobrada' ? '<button class="btn btn-sm" data-cobro="0">Marcar pendiente</button>' : `<button class="btn btn-sm btn-primary" data-cobro="1">${C.icon('check', 14)}Marcar cobrada</button>`}</div>
        </div></section>

        ${x.notas ? `<section class="card"><div class="card-head"><h3>Notas</h3></div><div class="card-body" style="white-space:pre-wrap">${C.esc(x.notas)}</div></section>` : ''}`,
      onMount: (root) => {
        C.on(root, 'click', '[data-etapa-exp]', (e, t) => {
          C.update('expedientes', id, { etapa: t.dataset.etapaExp });
          if (l) C.logActividad(l.id, 'expediente', `Expediente: ${t.dataset.etapaExp}`);
          C.refresh();
        });
        C.on(root, 'change', '[data-doc]', (e, t) => {
          x.documentos = Object.assign({}, x.documentos, { [t.dataset.doc]: t.checked });
          C.save();
          C.refresh();
        });
        C.on(root, 'change', '[data-subir]', async (e, t) => {
          const files = [...t.files];
          t.value = '';
          if (files.length && await C.subirArchivos(id, t.dataset.subir, files)) C.refresh();
        });
        C.on(root, 'click', '[data-ver]', (e, t) => C.verArchivo(t.dataset.ver));
        C.on(root, 'click', '[data-quitar-archivo]', async (e, t) => {
          const a = C.db.archivos.find((z) => z.id === t.dataset.quitarArchivo);
          if (!a || !(await C.confirm(`¿Eliminar el archivo "${a.nombre}"? No se puede recuperar.`))) return;
          await C.eliminarArchivo(a.id);
          C.refresh();
          C.toast('Archivo eliminado');
        });
        C.on(root, 'dragover', '[data-drop]', (e, t) => {
          if (![...e.dataTransfer.types].includes('Files')) return;
          e.preventDefault();
          C.$$('.doc-row.drop-over', root).forEach((r) => r !== t && r.classList.remove('drop-over'));
          t.classList.add('drop-over');
        });
        C.on(root, 'dragleave', '[data-drop]', (e, t) => { if (!t.contains(e.relatedTarget)) t.classList.remove('drop-over'); });
        C.on(root, 'drop', '[data-drop]', async (e, t) => {
          e.preventDefault();
          t.classList.remove('drop-over');
          const files = [...e.dataTransfer.files];
          if (files.length && await C.subirArchivos(id, t.dataset.drop, files)) C.refresh();
        });
        C.on(root, 'click', '[data-cobro]', (e, t) => {
          const cobrada = t.dataset.cobro === '1';
          C.update('expedientes', id, { comisionEstatus: cobrada ? 'Cobrada' : 'Pendiente', comisionFecha: cobrada ? C.hoy() : '' });
          C.refresh();
          if (cobrada) C.toast(`Comisión de ${C.money(comision)} marcada como cobrada`);
        });
        C.on(root, 'click', '[data-recibo]', () => C.imprimirRecibo(x));
        C.on(root, 'click', '[data-lead]', (e, t) => C.openLead(t.dataset.lead));
        C.on(root, 'click', '[data-editar]', () => C.expedienteForm(x));
        C.on(root, 'click', '[data-borrar]', async () => {
          if (await C.confirm(`¿Eliminar este expediente?${nArch ? ` También se borran sus ${nArch} archivos.` : ''}`)) { C.eliminarExpediente(id); C.closeDrawer(); C.render(); C.toast('Expediente eliminado'); }
        });
      },
    };
  });

  /* ---------- Formulario ---------- */
  C.expedienteForm = (x = {}) => {
    const nuevo = !x.id;
    const lead = C.get('leads', x.leadId);
    const prop = C.get('propiedades', x.propiedadId);
    const tipoIni = x.tipoCredito || (lead && lead.credito) || 'Bancario';
    C.formModal({
      title: nuevo ? 'Nuevo expediente' : 'Editar expediente',
      submit: nuevo ? 'Crear expediente' : 'Guardar',
      fields: [
        { name: 'leadId', label: 'Cliente', type: 'select', buscar: true, options: C.optsLeads(), empty: '— Elige un cliente —', value: x.leadId, required: true },
        ...(C.vePropiedades() ? [{ name: 'propiedadId', label: 'Propiedad', type: 'select', options: C.optsProps(), empty: '— Ninguna —', value: x.propiedadId }] : []),
        { name: 'tipoCredito', label: 'Tipo de crédito', type: 'select', options: C.CREDITOS, value: tipoIni },
        { name: 'institucion', label: 'Institución', type: 'select', options: C.INSTITUCIONES, empty: '— —', value: x.institucion ?? (['INFONAVIT', 'FOVISSSTE'].includes(tipoIni) ? tipoIni : '') },
        { name: 'precioOperacion', label: 'Precio de la operación', type: 'number', value: x.precioOperacion ?? (prop ? prop.precio : null), step: 1000 },
        { name: 'montoCredito', label: 'Monto del crédito', type: 'number', value: x.montoCredito, step: 1000 },
        { name: 'etapa', label: 'Etapa del trámite', type: 'select', options: C.ETAPAS_EXP, value: x.etapa || 'Precalificación' },
        ...(C.esAdmin() ? [{ name: 'comisionPct', label: 'Comisión (%)', type: 'number', value: x.comisionPct ?? (prop && prop.comision != null ? C.comisionNuestra(prop) : C.db.settings.comisionDefault), step: 0.5 }] : []),
        '<div class="form-section">Apartado</div>',
        { name: 'apartadoMonto', label: 'Monto del apartado', type: 'number', value: x.apartadoMonto, step: 500 },
        { name: 'apartadoFecha', label: 'Fecha del apartado', type: 'date', value: x.apartadoFecha || (nuevo ? C.hoy() : '') },
        { name: 'apartadoDireccion', label: 'Dirección del inmueble (escritura o predial)', value: x.apartadoDireccion, full: true, placeholder: prop ? [prop.direccion, prop.colonia, prop.ciudad].filter(Boolean).join(', ') || 'Como aparece en la escritura o el predial' : 'Como aparece en la escritura o el predial', hint: 'Sale en el recibo de apartado. Si la dejas vacía se usa la dirección de la propiedad.' },
        { name: 'notas', label: 'Notas', type: 'textarea', value: x.notas, full: true, rows: 2 },
      ],
      onMount: (m) => {
        const f = m.querySelector('form');
        if (f.propiedadId) f.propiedadId.addEventListener('change', () => {
          const p = C.get('propiedades', f.propiedadId.value);
          if (p) { f.precioOperacion.value = p.precio; if (f.comisionPct && p.comision != null) f.comisionPct.value = C.comisionNuestra(p); }
        });
        f.leadId.addEventListener('change', () => {
          const l = C.get('leads', f.leadId.value);
          if (!l) return;
          if (l.credito) f.tipoCredito.value = l.credito;
          if (f.propiedadId && l.propiedadId && !f.propiedadId.value) { f.propiedadId.value = l.propiedadId; f.propiedadId.dispatchEvent(new Event('change')); }
        });
        f.tipoCredito.addEventListener('change', () => {
          if (['INFONAVIT', 'FOVISSSTE'].includes(f.tipoCredito.value)) f.institucion.value = f.tipoCredito.value;
        });
      },
      onSubmit: (d) => {
        if (!d.leadId) { C.toast('Elige un cliente', 'err'); return false; }
        d.propiedadId = C.vePropiedades() ? d.propiedadId || null : x.propiedadId || null;
        if (!('comisionPct' in d) && nuevo) { const pp = C.get('propiedades', d.propiedadId); d.comisionPct = pp && pp.comision != null ? C.comisionNuestra(pp) : C.db.settings.comisionDefault; }
        if (d.apartadoMonto && !x.folio) d.folio = C.nuevoFolio();
        if (nuevo) {
          const exp = C.add('expedientes', Object.assign(d, {
            documentos: Object.fromEntries(C.DOCUMENTOS.map((k) => [k, false])),
            comisionEstatus: 'Pendiente', comisionFecha: '', creado: new Date().toISOString(),
          }));
          C.logActividad(d.leadId, 'expediente', `Expediente abierto: ${d.tipoCredito}${d.institucion ? ' · ' + d.institucion : ''}`);
          C.toast('Expediente creado');
          C.render();
          C.openExpediente(exp.id);
        } else {
          C.update('expedientes', x.id, d);
          C.refresh();
          C.toast('Cambios guardados');
        }
      },
    });
  };

  /* ---------- Recibo de apartado imprimible (machote editable en Ajustes) ---------- */
  const FALTA = '____________________';
  C.direccionExp = (x) => {
    const p = C.get('propiedades', x.propiedadId);
    return (x.apartadoDireccion || '').trim() || (p ? [p.direccion, p.colonia, p.ciudad].filter(Boolean).join(', ') : '');
  };
  C.datosRecibo = (x) => {
    const s = C.db.settings;
    const l = C.get('leads', x.leadId);
    const p = C.get('propiedades', x.propiedadId);
    const uid = C.asesorDe(x);
    const m = uid && C.equipo().find((e) => e.user_id === uid);
    // Al cliente se le muestra el nombre del perfil (la cuenta del administrador puede llamarse "… Admin" dentro del CRM).
    const asesor = m && m.rol !== 'admin' ? m.nombre : C.db.settings.nombre || (m ? m.nombre : C.miNombre());
    const esAdmin = !uid || (m && m.rol === 'admin');
    const tel = (s.telefonosAsesores || {})[uid] || (esAdmin && !C.sinMarca() ? s.telefono : '');
    return {
      asesor, telefono_asesor: tel ? C.tel(tel) : '',
      fecha: x.apartadoFecha ? C.toDate(x.apartadoFecha).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '',
      monto: x.apartadoMonto ? C.money2(x.apartadoMonto) : '', monto_letras: x.apartadoMonto ? C.numeroALetras(x.apartadoMonto) : '',
      cliente: l ? l.nombre : '', direccion: C.direccionExp(x), precio: x.precioOperacion ? C.money2(x.precioOperacion) : '',
      propiedad: p ? p.titulo : '', folio: x.folio || '', credito: x.tipoCredito || '',
    };
  };
  C.llenarRecibo = (texto, datos) => String(texto || '').replace(/\{(\w+)\}/g, (t, k) => (k in datos ? datos[k] || FALTA : t));

  /* Convierte el texto del machote en el HTML del recibo. */
  const cuerpoRecibo = (texto) => String(texto || '').split('\n').map((linea) => {
    const t = linea.trim();
    const neg = (x) => C.esc(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (!t) return '<div class="sp"></div>';
    if (t.startsWith('# ')) return `<h1>${neg(t.slice(2))}</h1>`;
    const n = t.match(/^(\d+)\.\s+(.*)$/);
    if (n) return `<div class="num"><b>${n[1]}.</b><span>${neg(n[2])}</span></div>`;
    return `<p>${neg(t)}</p>`;
  }).join('');

  C.htmlRecibo = (texto, titulo = 'Recibo de apartado') => {
    const marca = !C.sinMarca();
    const logo = C.esCliente() ? C.logoCliente() : new URL('assets/logo-dark.svg', location.href).href; // cliente: su logo
    const emp = (C.empresa() || '').toUpperCase().split(' ');
    const nombreEmp = emp.length > 1 ? C.esc(emp[0]) + '<br>' + C.esc(emp.slice(1).join(' ')) : C.esc(emp[0] || '');
    return `<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><title>${C.esc(titulo)}</title>
      <style>
        @page{size:letter;margin:16mm 20mm 14mm}
        *{box-sizing:border-box}
        body{font:15px/1.45 Calibri,Carlito,"Segoe UI",-apple-system,Arial,sans-serif;color:#111;max-width:720px;margin:28px auto;padding:0 28px;position:relative;min-height:900px}
        .marca{display:flex;align-items:center;gap:22px;margin:8px 0 34px}
        .marca img{width:118px;height:118px}
        .marca span{font-size:17px;line-height:1.35;letter-spacing:.02em}
        .agua{position:absolute;left:50%;top:420px;transform:translateX(-50%);text-align:center;opacity:.13;pointer-events:none;z-index:-1}
        .agua img{width:250px;height:250px;display:block;margin:0 auto}
        .agua span{display:block;font-size:30px;letter-spacing:.25em;color:#555;margin-top:-6px}
        p{margin:0} .sp{height:14px}
        h1{font-weight:400;font-size:24px;text-align:center;margin:4px 0 6px;letter-spacing:.01em}
        .num{display:grid;grid-template-columns:24px 1fr;margin:0} .num b{font-weight:700}
        .firmas{display:grid;grid-template-columns:1fr 1fr;gap:110px;margin-top:100px;text-align:center;break-inside:avoid}
        .firmas div{border-top:1px solid #111;padding-top:4px}
        .pie{font:12px Arial,sans-serif;color:#111;margin-top:80px}
        @media print{body{margin:0 auto;padding:0;min-height:0}.agua{position:fixed;top:44%;transform:translate(-50%,-50%)}.pie{position:fixed;left:0;bottom:0;margin:0}}
      </style></head><body>
      ${marca ? `<div class="marca">${logo ? `<img src="${logo}" alt="">` : ''}<span>${nombreEmp}</span></div><div class="agua">${logo ? `<img src="${logo}" alt="">` : ''}<span>${C.esc(C.empresa().toUpperCase())}</span></div>` : '<div style="height:24px"></div>'}
      ${cuerpoRecibo(texto)}
      <div class="firmas"><div>Nombre y firma<br>Cliente</div><div>Nombre y firma<br>Asesor</div></div>
      ${marca ? '<div class="pie">Información de Uso Interno</div>' : ''}
      </body></html>`;
  };

  C.imprimirRecibo = (x) => {
    const titulo = `Recibo de apartado ${x.folio || ''}`.trim();
    let texto = C.llenarRecibo(C.reciboApartado(), C.datosRecibo(x));
    // Vista previa dentro del CRM: no depende de ventanas emergentes.
    const m = C.modal({
      title: titulo,
      body: `<div class="recibo-edita" hidden><label class="small"><b>Modificar este recibo</b> · los cambios solo aplican a esta impresión (el machote se cambia en Ajustes). **texto** = negritas.</label><textarea rows="9" spellcheck="true"></textarea></div>
        <iframe title="Recibo" style="width:100%;height:62vh;border:1px solid var(--line);border-radius:8px;background:#fff"></iframe>`,
      footer: `<button class="btn" data-modificar>${C.icon('edit', 15)}Modificar</button><span class="spacer"></span><button class="btn" data-close>Cerrar</button><button class="btn btn-primary" data-print>${C.icon('printer', 15)}Imprimir / Guardar PDF</button>`,
    });
    m.querySelector('.modal').style.width = 'min(860px, 100%)';
    const frame = m.querySelector('iframe');
    const caja = m.querySelector('.recibo-edita');
    const ta = caja.querySelector('textarea');
    const pintar = () => { frame.srcdoc = C.htmlRecibo(texto, titulo); };
    pintar();
    let t;
    ta.addEventListener('input', () => { texto = ta.value; clearTimeout(t); t = setTimeout(pintar, 350); });
    m.querySelector('[data-modificar]').onclick = () => {
      caja.hidden = !caja.hidden;
      if (!caja.hidden) { ta.value = texto; frame.style.height = '40vh'; ta.focus(); } else frame.style.height = '62vh';
    };
    m.querySelector('[data-print]').onclick = () => frame.contentWindow.print();
  };
})(window.CRM);
