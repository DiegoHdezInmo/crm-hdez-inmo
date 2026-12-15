/* Agenda: calendario mensual, citas del día y tareas. */
(function (C) {
  C.views = C.views || {};
  const hoyD = new Date();
  const ui = { anio: hoyD.getFullYear(), mes: hoyD.getMonth(), dia: C.hoy(), verHechas: false, asesor: '' };
  const delAsesor = (r) => !ui.asesor || !C.hayEquipo() || C.asesorDe(r) === ui.asesor;
  const quien = (r) => (C.hayEquipo() ? `<span>${C.esc(C.nombreAsesor(C.asesorDe(r)))}</span>` : '');

  function eventoHTML(e) {
    const l = C.get('leads', e.leadId);
    const p = C.get('propiedades', e.propiedadId);
    return `<div class="event ${e.hecho ? 'done' : ''}" style="--c:${C.colorEvento(e.tipo)}">
      <span class="bar"></span>
      <div class="e-body" data-evento="${e.id}"><div class="e-time">${e.hora}${e.duracion ? ` · ${e.duracion} min` : ''}</div><div class="e-title">${C.esc(e.titulo)}</div>
      <div class="e-meta">${[l && l.nombre, p && p.titulo, C.hayEquipo() && C.nombreAsesor(C.asesorDe(e))].filter(Boolean).map(C.esc).join(' · ') || C.esc(e.tipo)}</div></div>
      <input type="checkbox" data-hecho="${e.id}" ${e.hecho ? 'checked' : ''} title="Marcar como realizada" aria-label="Realizada" style="width:17px;height:17px;accent-color:var(--ok);margin-top:4px">
    </div>`;
  }

  function tareaHTML(t, hoy) {
    const l = C.get('leads', t.leadId);
    return `<div class="task ${t.hecha ? 'done' : ''}"><input type="checkbox" data-tarea="${t.id}" ${t.hecha ? 'checked' : ''} aria-label="Completar">
      <div class="t-body" data-editar-tarea="${t.id}" style="cursor:pointer"><div class="t-title">${C.esc(t.titulo)}</div>
      <div class="t-meta">${t.vence ? `<span class="${!t.hecha && t.vence < hoy ? 'overdue' : ''}">${C.venceTxt(t.vence)}${t.hora ? ' · ' + C.esc(t.hora) : ''}</span>` : ''}${t.hora && !t.hecha ? `<span class="row" style="gap:3px" title="Te llega un aviso a esa hora">${C.icon('bell', 12)}Aviso</span>` : ''}${l ? `<span>${C.esc(l.nombre)}</span>` : ''}${quien(t)}<span class="row" style="gap:4px"><i class="prio prio-${t.prioridad}"></i>${t.prioridad}</span></div></div></div>`;
  }

  C.views.agenda = (el) => {
    const hoy = C.hoy();
    const primero = new Date(ui.anio, ui.mes, 1);
    const offset = (primero.getDay() + 6) % 7; // semana inicia en lunes
    const inicio = C.addDays(-offset, primero);
    const celdas = [];
    for (let i = 0; i < 42; i++) celdas.push(C.addDays(i, inicio));
    const porDia = {};
    C.db.eventos.filter(delAsesor).forEach((e) => { (porDia[e.fecha] = porDia[e.fecha] || []).push(e); });
    Object.values(porDia).forEach((a) => a.sort(C.ordenEventos));

    const cal = celdas.map((d) => {
      const iso = C.isoDate(d);
      const evs = porDia[iso] || [];
      const cls = [d.getMonth() !== ui.mes ? 'out' : '', iso === hoy ? 'today' : '', iso === ui.dia ? 'sel' : ''].join(' ');
      return `<div class="day ${cls}" data-dia="${iso}"><span class="dn">${d.getDate()}</span>
        ${evs.slice(0, 3).map((e) => `<div class="ev-pill ${e.hecho ? 'done' : ''}" style="--c:${C.colorEvento(e.tipo)}">${e.hora} ${C.esc(e.titulo)}</div>`).join('')}
        ${evs.length > 3 ? `<div class="ev-more">+${evs.length - 3} más</div>` : ''}</div>`;
    }).join('');

    const delDia = porDia[ui.dia] || [];
    const tareas = C.db.tareas.filter((t) => delAsesor(t) && (ui.verHechas || !t.hecha)).sort((a, b) => Number(a.hecha) - Number(b.hecha) || (a.vence || '9').localeCompare(b.vence || '9') || (a.hora || '99').localeCompare(b.hora || '99'));
    const nHechas = C.db.tareas.filter((t) => t.hecha && delAsesor(t)).length;
    const mesTxt = primero.toLocaleDateString('es-MX', { month: 'long' });
    const titulo = `${mesTxt.charAt(0).toUpperCase()}${mesTxt.slice(1)} ${ui.anio}`;

    const root = C.mount(el, `
      <div class="agenda-layout">
        <section class="card">
          <div class="cal-head">
            <button class="icon-btn" data-mes="-1" aria-label="Mes anterior">${C.icon('left')}</button>
            <h3>${titulo}</h3>
            <button class="icon-btn" data-mes="1" aria-label="Mes siguiente">${C.icon('right')}</button>
            <button class="btn btn-sm" data-hoy>Hoy</button>
            ${C.hayEquipo() ? `<select data-asesor aria-label="Asesor" style="width:auto"><option value="">Todo el equipo</option>${C.optsAsesores(false).map((o) => `<option value="${o.value}"${ui.asesor === o.value ? ' selected' : ''}>${C.esc(o.label)}</option>`).join('')}</select>` : ''}
            <span class="spacer"></span>
            <div class="legend hide-sm">${C.TIPOS_EVENTO.map((t) => `<span style="--c:${t.color}"><i></i>${t.id}</span>`).join('')}</div>
          </div>
          <div class="cal">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((d) => `<div class="dow">${d}</div>`).join('')}${cal}</div>
        </section>
        <div class="stack">
          <section class="card">
            <div class="card-head"><h3>${ui.dia === hoy ? 'Hoy · ' : ''}${C.fechaLarga(ui.dia)}</h3><span class="spacer"></span><button class="btn btn-sm btn-primary" data-nueva-cita>${C.icon('plus', 14)}Cita</button></div>
            <div class="card-body tight">${delDia.length ? delDia.map(eventoHTML).join('') : C.empty('calendar', 'Sin citas este día')}</div>
          </section>
          <section class="card">
            <div class="card-head"><h3>Tareas</h3><span class="spacer"></span>${nHechas ? `<button class="btn btn-sm btn-ghost" data-ver-hechas>${ui.verHechas ? 'Ocultar' : 'Ver'} completadas (${nHechas})</button>` : ''}<button class="btn btn-sm" data-nueva-tarea>${C.icon('plus', 14)}Tarea</button></div>
            <div class="card-body tight">${tareas.length ? tareas.map((t) => tareaHTML(t, hoy)).join('') : C.empty('check', 'Sin tareas pendientes')}</div>
          </section>
        </div>
      </div>`);

    C.on(root, 'click', '[data-mes]', (e, t) => {
      const d = new Date(ui.anio, ui.mes + Number(t.dataset.mes), 1);
      ui.anio = d.getFullYear(); ui.mes = d.getMonth();
      C.render();
    });
    C.on(root, 'click', '[data-hoy]', () => { const d = new Date(); ui.anio = d.getFullYear(); ui.mes = d.getMonth(); ui.dia = C.hoy(); C.render(); });
    C.on(root, 'click', '[data-dia]', (e, t) => {
      ui.dia = t.dataset.dia;
      const d = C.parseDate(ui.dia);
      ui.anio = d.getFullYear(); ui.mes = d.getMonth();
      C.render();
    });
    C.on(root, 'dblclick', '[data-dia]', (e, t) => C.eventoForm({ fecha: t.dataset.dia }));
    C.on(root, 'click', '[data-nueva-cita]', () => C.eventoForm({ fecha: ui.dia }));
    C.on(root, 'click', '[data-nueva-tarea]', () => C.tareaForm());
    C.on(root, 'change', '[data-asesor]', (e, t) => { ui.asesor = t.value; C.render(); });
    C.on(root, 'click', '[data-ver-hechas]', () => { ui.verHechas = !ui.verHechas; C.render(); });
    C.on(root, 'click', '[data-evento]', (e, t) => C.eventoForm(C.get('eventos', t.dataset.evento)));
    C.on(root, 'click', '[data-editar-tarea]', (e, t) => C.tareaForm(C.get('tareas', t.dataset.editarTarea)));
    C.on(root, 'change', '[data-hecho]', (e, t) => {
      const ev = C.update('eventos', t.dataset.hecho, { hecho: t.checked });
      if (t.checked && ev.leadId) C.logActividad(ev.leadId, ev.tipo === 'Visita' ? 'visita' : ev.tipo === 'Llamada' ? 'llamada' : 'cita', `${ev.tipo} realizada: ${ev.titulo}`);
      C.refresh();
    });
    C.on(root, 'change', '[data-tarea]', (e, t) => { C.update('tareas', t.dataset.tarea, { hecha: t.checked }); C.refresh(); });
  };

  /* ---------- Formulario de cita ---------- */
  C.eventoForm = (ev = {}) => {
    const nuevo = !ev.id;
    C.formModal({
      title: nuevo ? 'Nueva cita' : 'Editar cita',
      submit: nuevo ? 'Agendar' : 'Guardar',
      fields: [
        { name: 'titulo', label: 'Título', value: ev.titulo, required: true, full: true, placeholder: 'Ej. Visita Casa Carrara' },
        { name: 'tipo', label: 'Tipo', type: 'select', options: C.TIPOS_EVENTO.map((t) => t.id), value: ev.tipo || 'Visita' },
        { name: 'fecha', label: 'Fecha', type: 'date', value: ev.fecha || C.hoy(), required: true },
        { name: 'hora', label: 'Hora', type: 'time', value: ev.hora || '10:00', required: true },
        { name: 'duracion', label: 'Duración', type: 'select', options: [{ value: 30, label: '30 min' }, { value: 60, label: '1 hora' }, { value: 90, label: '1 h 30 min' }, { value: 120, label: '2 horas' }], value: ev.duracion || 60 },
        { name: 'leadId', label: 'Cliente', type: 'select', buscar: true, options: C.optsLeads(), empty: '— Ninguno —', value: ev.leadId },
        ...(C.vePropiedades() ? [{ name: 'propiedadId', label: 'Propiedad', type: 'select', options: C.optsProps(), empty: '— Ninguna —', value: ev.propiedadId }] : []),
        ...(C.hayEquipo() ? [{ name: 'asesor', label: 'Asesor (si no hay cliente)', type: 'select', options: C.optsAsesores(false), value: ev.asesor || C.miId(), hint: 'Con cliente, la cita es del asesor del cliente' }] : []),
        { name: 'notas', label: 'Notas', type: 'textarea', value: ev.notas, full: true, rows: 2 },
        ...(nuevo ? [] : [{ name: 'hecho', label: 'Ya se realizó', type: 'checkbox', value: ev.hecho, full: true }]),
      ],
      extraFooter: nuevo ? '' : `<button type="button" class="btn btn-ghost btn-text-danger" data-borrar-ev>${C.icon('trash', 15)}Eliminar</button><button type="button" class="btn btn-ghost" data-ics>${C.icon('download', 15)}A mi calendario</button>`,
      onMount: (m) => {
        const f = m.querySelector('form');
        // Sugiere título al elegir propiedad.
        if (f.propiedadId) f.propiedadId.addEventListener('change', () => {
          const p = C.get('propiedades', f.propiedadId.value);
          if (p && !f.titulo.value) f.titulo.value = `${f.tipo.value} ${p.titulo}`;
        });
        C.on(m, 'click', '[data-borrar-ev]', async () => {
          if (await C.confirm('¿Eliminar esta cita?')) { C.del('eventos', ev.id); C.refresh(); C.toast('Cita eliminada'); }
        });
        C.on(m, 'click', '[data-ics]', () => C.exportarICS(ev));
      },
      onSubmit: (d) => {
        d.leadId = d.leadId || null;
        d.propiedadId = C.vePropiedades() ? d.propiedadId || null : ev.propiedadId || null;
        d.duracion = Number(d.duracion);
        if (!('asesor' in d) && C.nube) d.asesor = ev.asesor || C.miId();
        if (nuevo) {
          const e = C.add('eventos', Object.assign(d, { hecho: false }));
          const l = C.get('leads', d.leadId);
          if (l) {
            C.logActividad(l.id, 'cita', `${d.tipo} agendada: ${C.fechaCorta(d.fecha)} ${d.hora}`);
            if (d.tipo === 'Visita' && ['nuevo', 'contactado'].includes(l.etapa)) {
              const antes = C.etapa(l.etapa).nombre;
              l.etapa = 'visita';
              C.logActividad(l.id, 'etapa', `Etapa: ${antes} → Visita agendada`);
            }
          }
          C.refresh();
          C.toast('Cita agendada', 'ok', { label: 'Agregar a mi calendario', fn: () => C.exportarICS(e) });
        } else {
          C.update('eventos', ev.id, d);
          C.refresh();
          C.toast('Cita actualizada');
        }
      },
    });
  };

  /* Archivo .ics para agregar la cita al calendario del iPhone, Google o Outlook. */
  C.exportarICS = (ev) => {
    const [y, m, d] = ev.fecha.split('-').map(Number);
    const [hh, mm] = (ev.hora || '10:00').split(':').map(Number);
    const ini = new Date(y, m - 1, d, hh, mm);
    const fin = new Date(ini.getTime() + (ev.duracion || 60) * 60000);
    const f = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const l = C.get('leads', ev.leadId);
    const p = C.get('propiedades', ev.propiedadId);
    const limpiar = (s) => String(s || '').replace(/[\\,;]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const desc = [l && `Cliente: ${l.nombre} ${C.tel(l.telefono)}`, p && `Propiedad: ${p.titulo}`, ev.notas].filter(Boolean).join('\n');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', C.sinMarca() ? 'PRODID:-//CRM//ES' : 'PRODID:-//Hernandez Inmobiliaria//CRM//ES', 'BEGIN:VEVENT',
      `UID:${ev.id}@${C.sinMarca() ? 'crm' : 'crm-hdez-inmo'}`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(ini)}`, `DTEND:${f(fin)}`,
      `SUMMARY:${limpiar(ev.titulo)}`, `DESCRIPTION:${limpiar(desc)}`,
      p ? `LOCATION:${limpiar([p.direccion || p.colonia, p.ciudad].filter(Boolean).join(', '))}` : '',
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Recordatorio', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'].filter(Boolean).join('\r\n');
    C.descargar(`cita-${ev.fecha}.ics`, ics, 'text/calendar');
  };

  /* ---------- Formulario de tarea ---------- */
  C.tareaForm = (t = {}) => {
    const nueva = !t.id;
    C.formModal({
      title: nueva ? 'Nueva tarea' : 'Editar tarea',
      submit: nueva ? 'Crear tarea' : 'Guardar',
      fields: [
        { name: 'titulo', label: '¿Qué hay que hacer?', value: t.titulo, required: true, full: true },
        { name: 'vence', label: 'Fecha límite', type: 'date', value: t.vence || C.hoy() },
        { name: 'hora', label: 'Hora (opcional)', type: 'time', value: t.hora || '', hint: 'A esa hora te llega un aviso al teléfono' },
        { name: 'prioridad', label: 'Prioridad', type: 'select', options: C.PRIORIDADES, value: t.prioridad || 'Media' },
        { name: 'leadId', label: 'Cliente relacionado', type: 'select', buscar: true, options: C.optsLeads(), empty: '— Ninguno —', value: t.leadId, full: true },
        ...(C.hayEquipo() ? [{ name: 'asesor', label: 'Asesor (si no hay cliente)', type: 'select', options: C.optsAsesores(false), value: t.asesor || C.miId(), hint: 'Con cliente, la tarea es del asesor del cliente' }] : []),
      ],
      extraFooter: nueva ? '' : `<button type="button" class="btn btn-ghost btn-text-danger" data-borrar-t>${C.icon('trash', 15)}Eliminar</button>`,
      onMount: (m) => C.on(m, 'click', '[data-borrar-t]', async () => {
        if (await C.confirm('¿Eliminar esta tarea?')) { C.del('tareas', t.id); C.refresh(); }
      }),
      onSubmit: (d) => {
        d.leadId = d.leadId || null;
        // Momento exacto del aviso (con la zona horaria de este dispositivo). Sin hora no hay aviso.
        d.hora = d.hora || '';
        d.avisarEn = d.hora && d.vence ? new Date(`${d.vence}T${d.hora}:00`).toISOString() : null;
        if (!('asesor' in d) && C.nube) d.asesor = t.asesor || C.miId();
        if (nueva) C.add('tareas', Object.assign(d, { hecha: false }));
        else C.update('tareas', t.id, d);
        C.refresh();
        C.toast(nueva ? 'Tarea creada' : 'Tarea actualizada');
      },
    });
  };
})(window.CRM);
