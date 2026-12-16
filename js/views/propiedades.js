/* Propiedades: inventario, ficha y formulario con fotos. */
(function (C) {
  C.views = C.views || {};
  const ui = { q: '', operacion: '', tipo: '', estatus: '' };
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const sufijo = (p) => (p.operacion === 'Renta' ? '<small> /mes</small>' : '');
  // Igual que propiedades_web() en la base de datos: marcada, con foto, Disponible o Apartada.
  const enWeb = (p) => !!p.publicarWeb && (p.fotos || []).length > 0 && ['Disponible', 'Apartada'].includes(p.estatus || 'Disponible');
  // Baños: "banos" son los completos; "mediosBanos" los medios (antes se anotaban como .5).
  const textoBanos = (p) => {
    if (p.desarrollo) {
      const b = C.rango(p, 'banos'), m = C.rango(p, 'mediosBanos'), nb = C.mayor(p, 'banos'), nm = C.mayor(p, 'mediosBanos');
      return [b ? `${b} baño${nb === 1 ? '' : 's'}` : '', m ? `${m} medio${nm === 1 ? '' : 's'} baño${nm === 1 ? '' : 's'}` : ''].filter(Boolean).join(' y ');
    }
    const completos = Math.floor(Number(p.banos) || 0);
    const medios = p.mediosBanos != null ? Number(p.mediosBanos) || 0 : (Number(p.banos) || 0) - completos >= 0.5 ? 1 : 0;
    return [completos ? `${completos} baño${completos === 1 ? '' : 's'}` : '', medios ? `${medios} medio${medios === 1 ? '' : 's'} baño${medios === 1 ? '' : 's'}` : ''].filter(Boolean).join(' y ');
  };

  const specs = (p) => `<div class="specs">
    ${C.rango(p, 'recamaras') ? `<span>${C.icon('bed', 14)}${C.rango(p, 'recamaras')} rec.</span>` : ''}
    ${textoBanos(p) ? `<span>${C.icon('bath', 14)}${textoBanos(p)}</span>` : ''}
    ${C.m2Rango(p, 'm2Construccion') ? `<span>${C.icon('area', 14)}${C.m2Rango(p, 'm2Construccion')}</span>` : ''}
    ${!C.m2Rango(p, 'm2Construccion') && C.m2Rango(p, 'm2Terreno') ? `<span>${C.icon('area', 14)}${C.m2Rango(p, 'm2Terreno')} terreno</span>` : ''}
  </div>`;

  C.specsProp = specs;
  C.textoBanos = textoBanos;

  C.views.propiedades = (el) => {
    const q = norm(ui.q);
    const lista = C.db.propiedades.filter((p) =>
      (!q || norm(p.titulo).includes(q) || norm(p.colonia).includes(q) || norm(p.ciudad).includes(q)) &&
      (!ui.operacion || p.operacion === ui.operacion) && (!ui.tipo || p.tipo === ui.tipo) && (!ui.estatus || p.estatus === ui.estatus));
    const interesados = (id) => C.db.leads.filter((l) => l.propiedadId === id && C.activo(l)).length;
    const sel = (k, label, opts) => `<select data-f="${k}" aria-label="${label}"><option value="">${label}</option>${opts.map((o) => `<option${ui[k] === o ? ' selected' : ''}>${o}</option>`).join('')}</select>`;

    const cards = lista.map((p) => {
      const n = interesados(p.id);
      return `<article class="card pcard" data-id="${p.id}">
        <div class="ph">${C.fotoProp(p)}<div class="tags">${C.badge(p.estatus, C.colorEstatus(p.estatus), true)}${C.badge(p.operacion, '#0f172a')}${p.compartida ? C.badge('Compartida', '#d97706') : ''}${C.enBolsa(p) ? C.badge('En la bolsa', '#0891b2') : ''}${p.desarrollo ? C.badge('Desarrollo', '#7c3aed') : ''}${p.opciono && p.opciono === C.miId() && !C.esAdmin() ? C.badge('Tuya', '#0089df') : ''}</div></div>
        <div class="pb"><div class="price">${C.precioTxt(p)}${sufijo(p)}</div><div class="title truncate">${C.esc(p.titulo)}</div>
        <div class="loc">${C.icon('pin', 13)}<span class="truncate">${C.esc([p.colonia, p.ciudad].filter(Boolean).join(', '))}</span></div>
        ${specs(p)}
        ${n ? `<div class="small" style="margin-top:10px;color:var(--brand-600);font-weight:600">${n} ${n === 1 ? 'cliente interesado' : 'clientes interesados'}</div>` : ''}</div>
      </article>`;
    }).join('');

    const root = C.mount(el, `
      ${C.pestanasProp('propiedades')}
      <div class="toolbar">
        <input type="search" class="grow" placeholder="Buscar por nombre o colonia" value="${C.esc(ui.q)}" data-q>
        ${sel('operacion', 'Venta y renta', ['Venta', 'Renta'])}
        ${sel('tipo', 'Todos los tipos', C.TIPOS_PROP)}
        ${sel('estatus', 'Todos los estatus', C.ESTATUS_PROP.map((e) => e.id))}
        <span class="spacer"></span><span class="muted small">${lista.length} propiedades</span>
        ${C.puedeAltaProp() ? `<button class="btn btn-primary" data-nueva>${C.icon('plus', 16)}Nueva propiedad</button>` : ''}
      </div>
      ${lista.length ? `<div class="prop-grid">${cards}</div>` : `<div class="card">${C.empty('home', 'No hay propiedades con estos filtros')}</div>`}`);

    C.on(root, 'change', '[data-f]', (e, t) => { ui[t.dataset.f] = t.value; C.render(); });
    const qi = root.querySelector('[data-q]');
    let tmr;
    qi.addEventListener('input', () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        ui.q = qi.value;
        C.render();
        const n = C.$('#view [data-q]');
        n.focus();
        n.setSelectionRange(n.value.length, n.value.length);
      }, 180);
    });
    C.on(root, 'click', '[data-nueva]', () => C.propForm());
    C.on(root, 'click', '.pcard', (e, t) => C.openPropiedad(t.dataset.id));
  };

  /* Texto listo para pegar en WhatsApp o redes. */
  C.fichaTexto = (p) => {
    const s = C.db.settings;
    const lineas = [
      `🏡 *${p.titulo}*`,
      `📍 ${[p.colonia, p.ciudad].filter(Boolean).join(', ')}`,
      `💰 ${C.precioTxt(p, true)} MXN${p.operacion === 'Renta' ? ' mensuales' : ''} · ${p.operacion}`,
      p.desarrollo ? '🏘 Desarrollo con varios modelos' : '',
      [C.rango(p, 'recamaras') ? `🛏 ${C.rango(p, 'recamaras')} recámara${C.mayor(p, 'recamaras') === 1 ? '' : 's'}` : '', textoBanos(p) ? `🛁 ${textoBanos(p)}` : '', C.rango(p, 'estacionamientos') ? `🚗 ${C.rango(p, 'estacionamientos')} estacionamiento${C.mayor(p, 'estacionamientos') === 1 ? '' : 's'}` : '', C.m2Rango(p, 'm2Construccion') ? `📐 ${C.m2Rango(p, 'm2Construccion')} de construcción` : '', C.m2Rango(p, 'm2Terreno') ? `🌳 ${C.m2Rango(p, 'm2Terreno')} de terreno${p.medidasTerreno ? ` (${p.medidasTerreno})` : ''}` : ''].filter(Boolean).join(' · '),
      p.descripcion ? `\n${p.descripcion}` : '',
      `\n${[C.empresa(), C.miNombre(), C.telOficina() && C.tel(C.telOficina())].filter(Boolean).join(' · ')}`,
    ];
    return lineas.filter(Boolean).join('\n');
  };

  /* ---------- Compartir en la Bolsa inmobiliaria ----------
     Al compartirla, la propiedad aparece en la Bolsa de todas las inmobiliarias y asesores activos del CRM
     (supabase/fase5-bolsa.sql), con quién la compartió, si hay exclusiva y cuánta comisión se comparte.
     Nunca se muestran el propietario ni la dirección exacta. También se puede mandar directo por WhatsApp. */
  const numPct = (v) => Math.round((Number(String(v).replace(',', '.')) || 0) * 100) / 100;
  C.enBolsa = (p) => !!(p && p.bolsa) && ['Disponible', 'Apartada'].includes(p.estatus || 'Disponible');
  C.mensajeCompartir = (p, exclusiva, pct) => {
    const renta = p.operacion === 'Renta';
    const monto = renta ? 0 : Math.round(((Number(p.precio) || 0) * pct) / 100);
    return [
      '🤝 *Propiedad para compartir*',
      exclusiva ? '✅ Cuento con la exclusiva' : 'ℹ️ No cuento con la exclusiva',
      pct > 0 ? `💼 Comparto ${pct}% de comisión${renta ? ' (sobre un mes de renta)' : ''}${monto ? ` · ${p.desarrollo ? 'desde ' : ''}${C.money(monto)}` : ''}` : '',
      '',
      C.fichaTexto(p),
    ].join('\n').replace(/\n{3,}/g, '\n\n');
  };
  C.compartirProp = (p0) => {
    const id = p0.id;
    const p = () => C.get('propiedades', id) || p0;
    const sinBolsa = !!(C.soloSus && C.soloSus()); // su cuenta no comparte en la bolsa: solo directo
    const editable = C.puedeEditarProp(p0) && !sinBolsa;
    const tuya = C.comisionNuestra(p0);
    let exclusiva = p0.compartirExclusiva ?? !!p0.exclusiva;
    const pctInicial = p0.compartirPct ?? (tuya ? Math.round((tuya / 2) * 100) / 100 : '');
    const renta = p0.operacion === 'Renta';
    const ya = !!p0.bolsa;
    const fueraDeVenta = !['Disponible', 'Apartada'].includes(p0.estatus || 'Disponible');
    const opcion = (v, txt) => `<button type="button" class="btn" data-excl="${v ? 1 : 0}" style="flex:1">${txt}</button>`;
    return C.modal({
      title: 'Compartir propiedad', size: 'sm',
      body: `${sinBolsa ? '<p class="muted small" style="margin:0 0 12px">Arma un mensaje con los datos de la propiedad, si tienes la exclusiva y cuánta comisión compartes. <b>No incluye</b> los datos del propietario ni la dirección exacta.</p>' : `<p class="muted small" style="margin:0 0 12px">Al compartirla aparece en la <b>Bolsa inmobiliaria</b> de todas las inmobiliarias y asesores activos del CRM, con tu nombre y tu WhatsApp para que te contacten si tienen un cliente. <b>Nunca</b> se muestran el propietario ni la dirección exacta.</p>`}
        ${ya ? `<div class="small" style="background:#ecfeff;border:1px solid #a5f3fc;border-radius:10px;padding:8px 10px;margin-bottom:12px">${C.icon('check', 14)} Ya está en la bolsa${p0.bolsaDesde ? ' desde el ' + C.esc(C.fecha(String(p0.bolsaDesde).slice(0, 10))) : ''}.${fueraDeVenta ? ` <b>No se ve</b> mientras esté ${C.esc(p0.estatus)}.` : ''}</div>` : ''}
        <div style="margin-bottom:14px"><div style="font-weight:600;margin-bottom:6px">¿Cuentas con la exclusiva?</div>
          <div class="row" style="gap:8px">${opcion(true, 'Sí')}${opcion(false, 'No')}</div></div>
        <label style="display:block;margin-bottom:14px"><span style="font-weight:600;display:block;margin-bottom:6px">¿Cuánto % de comisión compartes?</span>
          <span class="row" style="gap:8px"><input type="number" inputmode="decimal" name="pct" min="0" max="100" step="0.5" value="${C.esc(pctInicial)}" style="max-width:120px"><span class="muted">%${renta ? ' de un mes de renta' : ' del precio'}</span></span>
          <span class="small muted" data-calc style="display:block;margin-top:6px"></span></label>
        ${editable
          ? `<div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn btn-primary" data-bolsa-si style="flex:1">${C.icon('share', 16)}${ya ? 'Guardar cambios' : 'Compartir en la bolsa'}</button>
              ${ya ? '<button type="button" class="btn btn-ghost btn-text-danger" data-bolsa-no>Quitar de la bolsa</button>' : ''}</div>
             ${fueraDeVenta && !ya ? `<p class="small" style="color:#b45309;margin:8px 0 0">Está ${C.esc(p0.estatus)}: no se verá en la bolsa hasta que vuelva a estar Disponible.</p>` : ''}`
          : `<p class="small muted" style="margin:0">${sinBolsa ? 'Mándala tú directo a otras inmobiliarias o asesores:' : 'Solo quien la opcionó o el administrador puede compartirla en la bolsa. Puedes mandarla tú directo:'}</p>`}
        <details style="margin-top:14px"${editable ? '' : ' open'}><summary class="small" style="cursor:pointer;font-weight:600">Mandarla tú directo a un colega</summary>
          <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">
            <button type="button" class="btn btn-sm" data-wa-colega style="background:#25D366;border-color:#25D366;color:#fff">${C.icon('chat', 15)}WhatsApp</button>
            <button type="button" class="btn btn-sm" data-copiar-colega>${C.icon('copy', 15)}Copiar mensaje</button>
            <button type="button" class="btn btn-sm" data-pdf-colega>${C.icon('download', 15)}Ficha PDF</button>
          </div></details>`,
      onMount: (w) => {
        const inp = w.querySelector('[name=pct]');
        const pintar = () => {
          C.$$('[data-excl]', w).forEach((b) => b.classList.toggle('btn-primary', (b.dataset.excl === '1') === exclusiva));
          const pct = numPct(inp.value);
          const precio = Number(p().precio) || 0;
          const calc = w.querySelector('[data-calc]');
          if (!(pct > 0)) { calc.innerHTML = 'Escribe el porcentaje que le tocaría a quien traiga al cliente.'; return; }
          const partes = [];
          if (!renta && precio) partes.push(`Le tocarían ${p().desarrollo ? 'desde ' : ''}<b>${C.money(Math.round((precio * pct) / 100))}</b> a quien la venda.`);
          if (tuya) partes.push(pct > tuya ? `<span style="color:#dc2626">Es más que tu comisión (${tuya}%).</span>` : `Tu comisión es ${tuya}%: te quedarían ${Math.round((tuya - pct) * 100) / 100}%.`);
          calc.innerHTML = partes.join(' ');
        };
        const leerPct = () => {
          const pct = numPct(inp.value);
          if (!(pct > 0)) { C.toast('Escribe cuánto % de comisión compartes.', 'err'); inp.focus(); return null; }
          return pct;
        };
        const listo = () => {
          const pct = leerPct(); if (pct == null) return null;
          const actual = p();
          if (editable && (actual.compartirPct !== pct || actual.compartirExclusiva !== exclusiva)) {
            C.update('propiedades', id, { compartirPct: pct, compartirExclusiva: exclusiva });
          }
          return C.mensajeCompartir(p(), exclusiva, pct);
        };
        C.on(w, 'click', '[data-excl]', (e, t) => { exclusiva = t.dataset.excl === '1'; pintar(); });
        inp.addEventListener('input', pintar);
        C.on(w, 'click', '[data-bolsa-si]', () => {
          const pct = leerPct(); if (pct == null) return;
          const actual = p();
          C.update('propiedades', id, {
            bolsa: true, compartirPct: pct, compartirExclusiva: exclusiva,
            // El contacto es quien la compartió primero (si el administrador solo cambia el %, no se vuelve él el contacto).
            bolsaPor: (actual.bolsa && actual.bolsaPor) || C.miId() || '',
            bolsaDesde: (actual.bolsa && actual.bolsaDesde) || new Date().toISOString(),
          });
          if (C.bolsaRecargar) C.bolsaRecargar();
          C.closeModal();
          C.toast(ya ? 'Listo, se actualizó en la bolsa.' : 'Listo: ya la ven todas las inmobiliarias y asesores del CRM en la Bolsa inmobiliaria.');
          C.render();
        });
        C.on(w, 'click', '[data-bolsa-no]', () => {
          C.update('propiedades', id, { bolsa: false });
          if (C.bolsaRecargar) C.bolsaRecargar();
          C.closeModal();
          C.toast('Se quitó de la bolsa.');
          C.render();
        });
        C.on(w, 'click', '[data-copiar-colega]', async () => {
          const txt = listo(); if (!txt) return;
          await C.copiar(txt); C.toast('Mensaje copiado. Pégalo en WhatsApp o donde lo compartas.');
        });
        C.on(w, 'click', '[data-wa-colega]', () => {
          const txt = listo(); if (!txt) return;
          C.abrirWA(C.waUrl('', txt));
        });
        C.on(w, 'click', '[data-pdf-colega]', () => { if (listo()) C.fichaTecnica(p()); });
        pintar();
      },
    });
  };

  /* ---------- Expediente del vendedor (solo administrador) ---------- */
  const filaDocProp = (p, d) => {
    const arch = C.archivosProp(p.id, d);
    const otros = d === C.DOC_OTROS;
    return `<div class="doc-row" data-drop-prop="${C.esc(d)}">
      <div class="doc-main">
        <span class="doc-check"><span class="doc-ok ${arch.length ? 'si' : ''}">${arch.length ? C.icon('check', 12) : ''}</span><span>${C.esc(otros ? 'Otros documentos' : d)}</span></span>
        <label class="btn btn-sm doc-up" title="Subir archivo a ${C.esc(otros ? 'Otros documentos' : d)}">${C.icon('upload', 14)}<span>Subir</span><input type="file" hidden multiple accept="${C.ACEPTA_DOCS}" data-subir-prop="${C.esc(d)}"></label>
      </div>
      ${arch.length ? `<div class="doc-files">${arch.map((a) => `<span class="file-chip">
        <button type="button" data-ver="${a.id}" title="Ver ${C.esc(a.nombre)}">${C.icon(a.tipo.startsWith('image/') ? 'image' : 'file', 13)}<span class="truncate">${C.esc(a.nombre)}</span></button>
        <small>${C.tamano(a.tamano)}</small>
        <button type="button" class="x" data-quitar-archivo="${a.id}" aria-label="Eliminar ${C.esc(a.nombre)}" title="Eliminar">${C.icon('x', 12)}</button></span>`).join('')}</div>` : ''}
    </div>`;
  };
  const conyugeAbierto = (p) => !!p.vendedorCasado || C.DOCS_CONYUGE.some((d) => C.archivosProp(p.id, d).length);
  const expVendedor = (p) => {
    const lista = C.DOCS_VENDEDOR.concat(C.DOCS_INMUEBLE, conyugeAbierto(p) ? C.DOCS_CONYUGE : []);
    const listos = lista.filter((d) => C.archivosProp(p.id, d).length).length;
    const nArch = C.archivosProp(p.id).length;
    const conyFiles = C.DOCS_CONYUGE.some((d) => C.archivosProp(p.id, d).length);
    return `<section class="card exp-vendedor"><div class="card-head"><h3>Expediente del vendedor</h3><span class="spacer"></span><span class="small muted">${listos} de ${lista.length}${nArch ? ` · ${nArch} ${nArch === 1 ? 'archivo' : 'archivos'}` : ''}</span></div><div class="card-body">
      <div class="progress"><i style="width:${(listos / lista.length) * 100}%"></i></div>
      <p class="small muted" style="margin:8px 0 4px">Solo tú como administrador ves y subes estos documentos. Sube PDF o fotos con <b>Subir</b>, o arrástralos sobre el documento.</p>
      <div class="doc-grupo">Vendedor</div>
      <div class="doc-rows">${C.DOCS_VENDEDOR.map((d) => filaDocProp(p, d)).join('')}</div>
      <div class="doc-grupo">Inmueble</div>
      <div class="doc-rows">${C.DOCS_INMUEBLE.map((d) => filaDocProp(p, d)).join('')}</div>
      ${conyugeAbierto(p) ? `<div class="doc-grupo row">Cónyuge<span class="spacer"></span>${conyFiles ? '' : `<button type="button" class="btn btn-sm" data-conyuge="0">Ocultar</button>`}</div>
        <div class="doc-rows">${C.DOCS_CONYUGE.map((d) => filaDocProp(p, d)).join('')}</div>`
        : `<button type="button" class="btn btn-sm" data-conyuge="1" style="margin:10px 0 2px">${C.icon('plus', 14)}El vendedor es casado: agregar documentos del cónyuge</button>`}
      <div class="doc-grupo">Otros</div>
      <div class="doc-rows">${filaDocProp(p, C.DOC_OTROS)}</div>
    </div></section>`;
  };

  /* ---------- Publicidad (gasto de Meta y Google Ads ligado a la propiedad) ---------- */
  const PALABRAS_COMUNES = new Set(['casa', 'depa', 'departamento', 'venta', 'renta', 'campana', 'clientes', 'potenciales', 'interaccion', 'trafico', 'copia', 'para', 'con', 'del', 'las', 'los', 'en', 'de', 'la', 'el', 'y', 'terreno', 'local', 'oficina', 'oficinas', 'bodega', 'amueblado', 'nueva']);
  const normal = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const palabrasProp = (p) => [...new Set(normal([p.titulo, p.colonia].join(' ')).split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !PALABRAS_COMUNES.has(w)))];
  const parecido = (p, c) => { const n = normal(c.nombre); return palabrasProp(p).filter((w) => n.includes(w)).length; };
  const ESTADO_CAMP = { ACTIVE: 'Activa', ENABLED: 'Activa', PAUSED: 'Pausada', CAMPAIGN_PAUSED: 'Pausada', ADSET_PAUSED: 'Pausada', ARCHIVED: 'Archivada', DELETED: 'Eliminada', REMOVED: 'Eliminada', IN_PROCESS: 'En revisión', WITH_ISSUES: 'Con problemas' };
  const nombrePlataforma = (c) => (c.plataforma === 'google' ? 'Google Ads' : c.plataforma === 'tiktok' ? 'TikTok Ads' : 'Meta');
  const presupuestoPub = (p) => {
    const pct = Math.round(C.comisionNuestra(p) * 0.2 * 100) / 100;
    return { pct, monto: Math.round(((Number(p.precio) || 0) * pct) / 100) };
  };
  const tarjetaPublicidad = (p) => {
    const N = C.nube;
    if (!N || (!C.esAdmin() && !N.vePropiedades)) return '';
    // Un asesor solo ve las campañas de sus cuentas (las demás no le llegan de la base).
    const visibles = new Set(N.pub.campanas.map((c) => c.id));
    const ligadas = (p.campanas || []).filter((id) => C.esAdmin() || visibles.has(id));
    if (!ligadas.length && !C.esAdmin()) return '';
    const camps = N.pub.campanas.filter((c) => ligadas.includes(c.id));
    const gastado = Math.round(camps.reduce((t, c) => t + Number(c.gasto_total || 0), 0) * 100) / 100;
    const pres = presupuestoPub(p);
    const porSemana = new Map();
    N.pub.semanas.forEach((s) => { if (ligadas.includes(s.campana)) porSemana.set(s.semana, (porSemana.get(s.semana) || 0) + Number(s.gasto || 0)); });
    const semanas = [...porSemana.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
    const ultima = camps.reduce((m, c) => (c.actualizado > m ? c.actualizado : m), '');
    const resta = pres.monto - gastado;
    const pct = pres.monto ? Math.min(100, (gastado / pres.monto) * 100) : 0;
    const fechaSemana = (d) => 'Semana del ' + new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
    const botones = C.esAdmin() ? `<div class="row" style="gap:6px;margin-top:12px;flex-wrap:wrap">
        <button class="btn btn-sm" data-ligar-camp>${C.icon('plus', 14)}${ligadas.length ? 'Cambiar campañas' : 'Ligar campañas'}</button>
        <button class="btn btn-sm btn-ghost" data-actualizar-gasto>Actualizar gasto</button></div>` : '';
    if (!ligadas.length) {
      return `<section class="card"><div class="card-head"><h3>Publicidad</h3><span class="spacer"></span><span class="muted small">Presupuesto ${C.money(pres.monto)}</span></div><div class="card-body">
        <p class="small muted" style="margin:0">Liga las campañas de Meta Ads, Google Ads o TikTok Ads de esta propiedad y su gasto se registrará solo cada semana.</p>${botones}</div></section>`;
    }
    return `<section class="card"><div class="card-head"><h3>Publicidad</h3><span class="spacer"></span><span class="muted small">${C.money(gastado)} gastado</span></div><div class="card-body">
      <div class="row" style="justify-content:space-between;gap:8px;padding:2px 0"><span>Presupuesto (${pres.pct}% del precio)</span><b>${C.money(pres.monto)}</b></div>
      <div class="row" style="justify-content:space-between;gap:8px;padding:2px 0"><span>Gastado en anuncios</span><b>${C.money(gastado)}</b></div>
      <div class="progress" style="margin:8px 0 6px"><i style="width:${pct}%;${resta < 0 ? 'background:var(--bad)' : ''}"></i></div>
      <div class="small" style="color:${resta < 0 ? 'var(--bad)' : 'inherit'}">${resta < 0 ? 'Se pasó del presupuesto por <b>' + C.money(-resta) + '</b>' : 'Quedan <b>' + C.money(resta) + '</b> del presupuesto'}</div>
      <div class="doc-grupo">Campañas</div>
      ${ligadas.map((id) => {
        const c = camps.find((z) => z.id === id);
        return c ? `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0"><span style="min-width:0"><span class="truncate" style="display:block">${C.esc(c.nombre)}</span><span class="muted small">${nombrePlataforma(c)} · ${C.esc(c.cuenta_nombre || '')} · ${ESTADO_CAMP[c.estado] || C.esc(c.estado || '')}</span></span><b>${C.money(c.gasto_total)}</b></div>`
          : `<div class="muted small" style="padding:4px 0">Campaña ${C.esc(id)} (aún sin datos)</div>`;
      }).join('')}
      ${semanas.length ? `<div class="doc-grupo">Por semana</div>${semanas.slice(0, 8).map(([d, g]) => `<div class="row" style="justify-content:space-between;gap:8px;padding:3px 0"><span class="small">${fechaSemana(d)}</span><span>${C.money(Math.round(g * 100) / 100)}</span></div>`).join('')}${semanas.length > 8 ? `<div class="muted small">… y ${semanas.length - 8} semanas antes</div>` : ''}` : ''}
      <p class="small muted" style="margin:10px 0 0">Se actualiza solo cada lunes${ultima ? ' · última vez ' + C.esc(C.hace(ultima)) : ''}.</p>
      ${botones}</div></section>`;
  };
  const ligarCampanas = (p) => {
    const N = C.nube;
    const elegidas = new Set(p.campanas || []);
    const lista = N.pub.campanas.map((c) => ({ c, s: parecido(p, c) }))
      .sort((a, b) => (elegidas.has(b.c.id) - elegidas.has(a.c.id)) || (b.s - a.s) || (Number(b.c.gasto_total) - Number(a.c.gasto_total)) || a.c.nombre.localeCompare(b.c.nombre));
    const fila = ({ c, s }) => `<label class="row" data-camp-fila data-texto="${C.esc(normal(c.nombre + ' ' + c.cuenta_nombre))}" style="gap:10px;padding:7px 2px;border-bottom:1px solid var(--line-2);cursor:pointer">
        <input type="checkbox" value="${C.esc(c.id)}"${elegidas.has(c.id) ? ' checked' : ''} style="width:auto">
        <span style="min-width:0;flex:1"><span style="display:block">${C.esc(c.nombre)}${s && !elegidas.has(c.id) ? ' <span class="muted small">· sugerida</span>' : ''}</span>
        <span class="muted small">${nombrePlataforma(c)} · ${C.esc(c.cuenta_nombre || '')} · ${ESTADO_CAMP[c.estado] || C.esc(c.estado || '')}</span></span>
        <span class="small">${C.money(c.gasto_total)}</span></label>`;
    const m = C.modal({
      title: 'Campañas de ' + p.titulo,
      body: lista.length ? `<p class="small muted" style="margin-top:0">Marca las campañas que anuncian esta propiedad. Arriba están las que se parecen por nombre.</p>
          <input type="search" data-camp-buscar placeholder="Buscar campaña…" style="margin-bottom:8px">
          <div style="max-height:52vh;overflow:auto">${lista.map(fila).join('')}</div>`
        : '<p>Todavía no hay campañas en el CRM. Toca "Actualizar gasto" en la propiedad para traerlas de Meta; las de Google llegan con el script semanal.</p>',
      footer: lista.length ? '<button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" data-camp-guardar>Guardar</button>' : '<button class="btn btn-primary" data-close>Entendido</button>',
    });
    C.on(m, 'input', '[data-camp-buscar]', (e, t) => {
      const q = normal(t.value).trim();
      C.$$('[data-camp-fila]', m).forEach((f) => { f.style.display = !q || f.dataset.texto.includes(q) ? '' : 'none'; });
    });
    C.on(m, 'click', '[data-camp-guardar]', () => {
      const ids = C.$$('input[type=checkbox]:checked', m).map((i) => i.value);
      C.update('propiedades', p.id, { campanas: ids });
      C.closeModal();
      C.refresh();
      C.toast(ids.length ? `${ids.length} campaña${ids.length > 1 ? 's' : ''} ligada${ids.length > 1 ? 's' : ''}` : 'Sin campañas ligadas');
    });
  };
  const actualizarGasto = async (b) => {
    b.disabled = true;
    const txt = b.textContent;
    b.innerHTML = '<span class="spinner"></span> Actualizando…';
    try {
      const r = await C.nube.publicidad('sincronizar');
      const fallas = (r.meta || []).filter((x) => !x.ok);
      // TikTok (solo Hernández): si falla, lo de Meta ya quedó actualizado.
      let tiktok = '';
      if (C.esDueno()) {
        try { const t = await C.nube.tiktok('sincronizar'); tiktok = ((t.cuentas || []).find((x) => !x.ok) || {}).error || ''; } catch (err) { tiktok = err.message || 'TikTok no respondió'; }
      }
      await C.nube.cargarPublicidad();
      if (fallas.length === (r.meta || []).length && fallas.length) C.toast('Meta no dio permiso para leer el gasto. Falta darle "ads_read" al usuario del sistema.', 'err');
      else if (tiktok && !fallas.length) C.toast('Meta quedó actualizado, pero TikTok no: ' + tiktok, 'err');
      else C.toast(fallas.length ? `Gasto actualizado (${fallas.length} cuenta${fallas.length > 1 ? 's' : ''} sin permiso)` : 'Gasto actualizado', fallas.length ? 'err' : 'ok');
    } catch (e) {
      C.toast(e.message || 'No se pudo actualizar', 'err');
    } finally {
      if (b.isConnected) { b.disabled = false; b.textContent = txt; }
    }
  };

  C.pubUtil = { ESTADO_CAMP, nombrePlataforma, actualizarGasto, normal };

  /* ---------- Ficha ---------- */
  C.openPropiedad = (id) => C.drawer(() => {
    const p = C.get('propiedades', id);
    if (!p) return null;
    const leads = C.db.leads.filter((l) => l.propiedadId === id);
    const visitas = C.db.eventos.filter((e) => e.propiedadId === id).sort(C.ordenEventos).reverse().slice(0, 5);
    const comision = Math.round((p.precio * C.comisionNuestra(p)) / 100);
    const fotos = p.fotos || [];
    const editable = C.puedeEditarProp(p);
    const rp = C.repartoProp(p);
    const nom = (uid) => (uid === C.miId() ? 'Tú' : C.nombreAsesor(uid));
    const siVende = (uid) => (uid === C.miId() ? 'Si la vendes tú' : 'Si la vende ' + C.esc(nom(uid)));
    const linea = (quien, x) => `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0"><span>${quien}</span><span><b>${x.pct}%</b> · ${C.money(x.monto)}</span></div>`;
    const reparto = !rp ? '' : `<section class="card"><div class="card-head"><h3>Reparto de comisión</h3><span class="spacer"></span><span class="muted small">${rp.total.pct}% · ${C.money(rp.total.monto)}</span></div><div class="card-body">
        ${linea('Publicidad', rp.publicidad)}
        ${rp.vendio ? `<div class="small muted" style="margin:8px 0 2px">${rp.vendio === C.miId() ? 'La vendiste tú' : 'La vendió ' + C.esc(nom(rp.vendio))}</div>
          ${rp.vendio === rp.opciono
            ? linea(`${C.esc(nom(rp.opciono))} (opcionó y vendió)`, rp.vendeEl.opciono) + linea(C.esc(nom(rp.companero)), rp.vendeEl.otro)
            : linea(`${C.esc(nom(rp.opciono))} (opcionó)`, rp.vendeOtro.opciono) + linea(`${C.esc(nom(rp.vendio))} (vendió)`, rp.vendeOtro.otro)}`
        : `<div class="small muted" style="margin:8px 0 2px">${siVende(rp.opciono)}, ${rp.opciono === C.miId() ? 'que la opcionaste' : 'que la opcionó'}</div>
          ${linea(C.esc(nom(rp.opciono)), rp.vendeEl.opciono)}${linea(C.esc(nom(rp.companero)), rp.vendeEl.otro)}
          <div class="small muted" style="margin:8px 0 2px">${siVende(rp.companero)}</div>
          ${linea(C.esc(nom(rp.opciono)), rp.vendeOtro.opciono)}${linea(C.esc(nom(rp.companero)), rp.vendeOtro.otro)}`}
      </div></section>`;
    return {
      key: 'prop:' + id,
      head: `<div style="min-width:0"><h2 class="truncate">${C.esc(p.titulo)}</h2><div class="muted small row" style="gap:4px">${C.icon('pin', 13)}${C.esc([p.direccion || p.colonia, p.ciudad].filter(Boolean).join(', '))}</div></div>`,
      headExtra: `<div class="actions-row">
        ${C.puedeRedes && C.puedeRedes(p) ? `<button class="btn btn-sm${p.redes ? '' : ' btn-primary'}" data-redes>${C.icon('share', 15)}Publicar en Facebook e Instagram</button>` : ''}
        <button class="btn btn-sm" data-ficha>${C.icon('copy', 15)}Copiar ficha</button>
        <button class="btn btn-sm" data-ficha-pdf>${C.icon('download', 15)}Ficha técnica PDF</button>
        <button class="btn btn-sm" data-compartir-prop>${C.icon('share', 15)}Compartir propiedad</button>
        ${editable ? `<button class="btn btn-sm" data-contrato>${C.icon('file', 15)}Contrato de exclusiva</button>` : ''}
        ${C.puedePromesa(p) ? `<button class="btn btn-sm" data-promesa="">${C.icon('file', 15)}Promesa de compraventa</button>` : ''}
        <button class="btn btn-sm" data-cita>${C.icon('calendar', 15)}Agendar visita</button>
        ${(() => { const u = C.googleMapsUrl(p.mapa, C.lugarMaps(p, true)); return u ? `<a class="btn btn-sm" target="_blank" rel="noopener" href="${C.esc(u)}">${C.icon('pin', 15)}Google Maps</a>` : ''; })()}
        <span class="spacer"></span>
        ${editable ? `<button class="icon-btn" data-editar title="Editar" aria-label="Editar">${C.icon('edit', 17)}</button>` : ''}
        ${C.esAdmin() ? `<button class="icon-btn" data-borrar title="Eliminar" aria-label="Eliminar">${C.icon('trash', 17)}</button>` : ''}</div>`,
      body: `
        <div class="gallery"><div class="main-ph" data-main>${C.fotoProp(p, 48)}</div>
          ${fotos.length > 1 ? `<div class="thumbs">${fotos.map((f, i) => `<img src="${C.esc(C.fotoURL(f))}" data-i="${i}" class="${i === 0 ? 'on' : ''}" alt="Foto ${i + 1}">`).join('')}</div>` : ''}</div>
        <section class="card" style="margin-top:14px"><div class="card-body">
          <div class="row wrap"><div class="money-big">${C.precioTxt(p)}${p.operacion === 'Renta' ? '<span class="muted small"> /mes</span>' : ''}</div><span class="spacer"></span>
          ${C.badge(p.estatus, C.colorEstatus(p.estatus), true)} ${C.badge(p.operacion, '#0f172a')} ${p.desarrollo ? C.badge('Desarrollo', '#7c3aed') : ''} ${p.exclusiva ? C.badge('Exclusiva', '#d97706') : ''} ${p.compartida ? C.badge('Compartida', '#d97706') : ''} ${C.enBolsa(p) ? C.badge('En la bolsa', '#0891b2') : ''} ${p.redes ? C.badge('En redes', '#db2777') : ''} ${p.publicarWeb && !C.esCliente() ? C.badge(enWeb(p) ? 'En la página web' : 'Web: falta foto o estatus', enWeb(p) ? '#16a34a' : '#64748b') : ''}</div>
          ${specs(p)}
          ${editable ? `<div class="row" style="margin-top:12px;gap:6px"><span class="muted small">Cambiar estatus:</span>
            <select data-estatus style="width:auto;height:32px">${C.ESTATUS_PROP.map((e) => `<option${e.id === p.estatus ? ' selected' : ''}>${e.id}</option>`).join('')}</select></div>` : ''}
          ${p.descripcion ? `<p style="margin-top:12px;white-space:pre-wrap">${C.esc(p.descripcion)}</p>` : ''}
        </div></section>
        <section class="card"><div class="card-body"><div class="info-grid">
          <div><div class="k">Tipo</div><div class="v">${C.esc(p.tipo)}</div></div>
          <div><div class="k">Colonia</div><div class="v">${C.esc(p.colonia) || '—'}</div></div>
          <div><div class="k">Construcción</div><div class="v">${C.m2Rango(p, 'm2Construccion') || '—'}</div></div>
          <div><div class="k">Terreno</div><div class="v">${C.m2Rango(p, 'm2Terreno') || '—'}</div></div>
          <div><div class="k">Propietario</div><div class="v">${C.esc(p.propietario) || '—'}${p.telPropietario ? ` · <a href="${C.waLink(p.telPropietario)}" target="_blank" rel="noopener">${C.esc(C.tel(p.telPropietario))}</a>` : ''}</div></div>
          ${p.compartida
            ? `<div><div class="k">Comisión (compartida)</div><div class="v">Cobran ${p.comision || 0}% · nos toca ${C.comisionNuestra(p)}% · ${p.desarrollo ? 'desde ' : ''}<b>${C.money(comision)}</b></div></div>
          <div><div class="k">Nos la comparte</div><div class="v">${C.esc(p.compartidaPor) || '—'}</div></div>`
            : `<div><div class="k">Comisión</div><div class="v">${p.comision || 0}% · ${p.desarrollo ? 'desde ' : ''}<b>${C.money(comision)}</b></div></div>`}
          <div><div class="k">Opcionó</div><div class="v">${p.opciono ? C.esc(nom(p.opciono)) : 'La oficina'}</div></div>
          ${p.vendio ? `<div><div class="k">La vendió</div><div class="v">${C.esc(nom(p.vendio))}</div></div>` : ''}
          <div><div class="k">En inventario desde</div><div class="v">${C.fecha(p.creado)}</div></div>
        </div></div></section>
        ${reparto}
        ${tarjetaPublicidad(p)}
        ${C.puedePromesa(p) ? C.tarjetaPromesa(p) : ''}
        ${C.esAdmin() ? expVendedor(p) : ''}
        <section class="card"><div class="card-head"><h3>Clientes interesados</h3><span class="muted small">${leads.length}</span></div><div class="card-body tight">
          ${leads.length ? leads.map((l) => `<div class="list-item" data-lead="${l.id}">${C.avatar(l.nombre)}<div class="main-txt"><b class="truncate">${C.esc(l.nombre)}</b><span>${C.esc(l.credito || '')} · ${C.hace(l.actualizado)}</span></div>${C.etapaBadge(l.etapa)}</div>`).join('') : '<div class="muted small" style="padding:8px">Nadie la tiene asignada todavía.</div>'}
        </div></section>
        <section class="card"><div class="card-head"><h3>Visitas y citas</h3></div><div class="card-body tight">
          ${visitas.length ? visitas.map((e) => { const l = C.get('leads', e.leadId); return `<div class="event ${e.hecho ? 'done' : ''}" style="--c:${C.colorEvento(e.tipo)}"><span class="bar"></span><div class="e-body" data-evento="${e.id}"><div class="e-time">${C.fechaCorta(e.fecha)} · ${e.hora}</div><div class="e-title">${C.esc(e.titulo)}</div>${l ? `<div class="e-meta">${C.esc(l.nombre)}</div>` : ''}</div></div>`; }).join('') : '<div class="muted small" style="padding:8px">Sin visitas registradas.</div>'}
        </div></section>`,
      onMount: (root) => {
        C.on(root, 'click', '.thumbs img', (e, t) => {
          root.querySelector('[data-main]').innerHTML = `<img class="photo" src="${C.esc(C.fotoURL(fotos[+t.dataset.i]))}" alt="">`;
          C.$$('.thumbs img', root).forEach((i) => i.classList.toggle('on', i === t));
        });
        C.on(root, 'change', '[data-estatus]', (e, t) => {
          if (!editable) return; C.update('propiedades', id, { estatus: t.value }); C.refresh(); C.toast(`Estatus: ${t.value}`); });
        C.on(root, 'click', '[data-redes]', () => C.publicarRedes(C.get('propiedades', id) || p));
        C.on(root, 'click', '[data-ficha]', async () => { await C.copiar(C.fichaTexto(p)); C.toast('Ficha copiada. Pégala en WhatsApp.'); });
        C.on(root, 'click', '[data-ficha-pdf]', () => C.fichaTecnica(C.get('propiedades', id) || p));
        C.on(root, 'click', '[data-compartir-prop]', () => C.compartirProp(C.get('propiedades', id) || p));
        C.on(root, 'click', '[data-contrato]', () => editable && C.contratoExclusiva(C.get('propiedades', id) || p));
        C.on(root, 'click', '[data-promesa]', (e, t) => C.promesa(C.get('propiedades', id) || p, t.dataset.promesa));
        C.on(root, 'click', '[data-cita]', () => C.eventoForm({ propiedadId: id, tipo: 'Visita', titulo: `Visita ${p.titulo}`, fecha: C.isoDate(C.addDays(1)) }));
        C.on(root, 'click', '[data-editar]', () => editable && C.propForm(p));
        if (C.esAdmin() && C.nube) {
          C.on(root, 'click', '[data-ligar-camp]', () => ligarCampanas(C.get('propiedades', id) || p));
          C.on(root, 'click', '[data-actualizar-gasto]', (e, t) => actualizarGasto(t));
        }
        C.on(root, 'click', '[data-lead]', (e, t) => C.openLead(t.dataset.lead));
        C.on(root, 'click', '[data-evento]', (e, t) => C.eventoForm(C.get('eventos', t.dataset.evento)));
        if (C.esAdmin()) {
          C.on(root, 'click', '[data-conyuge]', (e, t) => { C.update('propiedades', id, { vendedorCasado: t.dataset.conyuge === '1' }); C.refresh(); });
          C.on(root, 'change', '[data-subir-prop]', async (e, t) => {
            const files = [...t.files];
            t.value = '';
            if (files.length && await C.subirArchivosProp(id, t.dataset.subirProp, files)) C.refresh();
          });
          C.on(root, 'click', '[data-ver]', (e, t) => C.verArchivo(t.dataset.ver));
          C.on(root, 'click', '[data-quitar-archivo]', async (e, t) => {
            const a = C.db.archivos.find((z) => z.id === t.dataset.quitarArchivo);
            if (!a || !(await C.confirm(`¿Eliminar el archivo "${a.nombre}"? No se puede recuperar.`))) return;
            await C.eliminarArchivo(a.id);
            C.refresh();
            C.toast('Archivo eliminado');
          });
          C.on(root, 'dragover', '[data-drop-prop]', (e, t) => {
            if (![...e.dataTransfer.types].includes('Files')) return;
            e.preventDefault();
            C.$$('.doc-row.drop-over', root).forEach((r) => r !== t && r.classList.toggle('drop-over', false));
            t.classList.add('drop-over');
          });
          C.on(root, 'dragleave', '[data-drop-prop]', (e, t) => { if (!t.contains(e.relatedTarget)) t.classList.toggle('drop-over', false); });
          C.on(root, 'drop', '[data-drop-prop]', async (e, t) => {
            e.preventDefault();
            t.classList.toggle('drop-over', false);
            const files = [...e.dataTransfer.files];
            if (files.length && await C.subirArchivosProp(id, t.dataset.dropProp, files)) C.refresh();
          });
        }
        C.on(root, 'click', '[data-borrar]', async () => {
          const nDocs = C.archivosProp(id).length;
          if (await C.confirm(`¿Eliminar ${p.titulo} del inventario?${nDocs ? ` También se borran los ${nDocs} documentos de su expediente.` : ''}`)) { C.eliminarPropiedad(id); C.closeDrawer(); C.render(); C.toast('Propiedad eliminada'); }
        });
      },
    };
  });

  /* ---------- Formulario ---------- */
  // Si ya se vendió y hay expediente, se sugiere su asesor como quien la vendió.
  const vendioSugerido = (p) => {
    if (!p.id || !['Vendida', 'Rentada'].includes(p.estatus)) return '';
    const x = C.db.expedientes.find((e) => e.propiedadId === p.id);
    return (x && C.asesorDe(x)) || '';
  };
  C.propForm = (p = {}) => {
    if (p.id ? !C.puedeEditarProp(p) : !C.puedeAltaProp()) return;
    const nueva = !p.id;
    let fotos = (p.fotos || []).slice();
    const MAX = 20;
    // Cada foto es la ruta ya subida, o {sube, vista} mientras se sube (así cada una conserva su lugar).
    const listas = () => fotos.filter((f) => typeof f === 'string');
    const pintarFotos = (m) => {
      m.querySelector('[data-fotos]').innerHTML = fotos.map((f, i) => (typeof f === 'string'
        ? `<div class="th" data-i="${i}" title="Arrastra para cambiar el orden"><img src="${C.esc(C.fotoURL(f))}" alt="" draggable="false">${i === 0 ? '<span class="portada">Portada</span>' : `<span class="num">${i + 1}</span>`}<button type="button" data-quitar="${i}" aria-label="Quitar foto">${C.icon('x', 12)}</button></div>`
        : `<div class="th subiendo"><img src="${f.vista}" alt="" draggable="false"><span class="cargando">Subiendo…</span></div>`)).join('') +
        (fotos.length < MAX ? `<label class="add">${C.icon('upload', 18)}Agregar<input type="file" accept="image/*" multiple hidden data-subir></label>` : '');
      const ayuda = m.querySelector('[data-fotos-ayuda]');
      if (ayuda) ayuda.hidden = listas().length < 2;
    };
    // Orden "natural" por nombre (IMG_2 antes que IMG_10); si los nombres no dicen nada, queda el orden en que llegaron.
    const ordenNatural = (files) => files.map((f, i) => ({ f, i })).sort((a, b) => a.f.name.localeCompare(b.f.name, 'es', { numeric: true, sensitivity: 'base' }) || a.i - b.i).map((x) => x.f);
    C.formModal({
      title: nueva ? 'Nueva propiedad' : 'Editar propiedad',
      submit: nueva ? 'Agregar al inventario' : 'Guardar',
      fields: [
        `<div class="field full"><label>¿Qué vas a subir?</label><div class="seg seg-alta" data-modo>
          <button type="button" data-v="">${C.icon('home', 15)}Una propiedad</button>
          <button type="button" data-v="1">${C.icon('kanban', 15)}Desarrollo con varios modelos</button></div>
          <small data-modo-ayuda hidden>Para un fraccionamiento o torre con varios modelos: pon cada dato desde el modelo más chico hasta el más grande. Si un dato es igual en todos, deja vacío el "hasta".</small>
          <input type="hidden" name="desarrollo" value="${p.desarrollo ? '1' : ''}"></div>`,
        { name: 'titulo', label: 'Nombre de la propiedad', value: p.titulo, required: true, full: true, placeholder: 'Ej. Casa Carrara' },
        { name: 'tipo', label: 'Tipo', type: 'select', options: C.TIPOS_PROP, value: p.tipo || 'Casa' },
        { name: 'operacion', label: 'Operación', type: 'select', options: ['Venta', 'Renta'], value: p.operacion || 'Venta' },
        { name: 'precio', label: 'Precio (MXN)', type: 'number', value: p.precio, required: true, step: 1000, hint: 'En rentas: renta mensual' },
        { name: 'precioHasta', label: 'Precio hasta (MXN)', type: 'number', value: p.precioHasta, step: 1000 },
        { name: 'estatus', label: 'Estatus', type: 'select', options: C.ESTATUS_PROP.map((e) => e.id), value: p.estatus || 'Disponible' },
        { name: 'direccion', label: 'Dirección', value: p.direccion, full: true },
        { name: 'colonia', label: 'Colonia / fraccionamiento', value: p.colonia },
        { name: 'ciudad', label: 'Municipio', value: p.ciudad ?? 'Zapopan' },
        // Solo en Hernández (publicar en redes): con esto no sale el nombre del desarrollo ni el de sus otros modelos.
        ...(C.esCliente() ? [] : [
          { name: 'delDesarrollo', label: 'Desarrollo al que pertenece', value: p.delDesarrollo, placeholder: 'Ej. Abie Residencial', hint: 'Solo si es de un desarrollo. En Facebook e Instagram no saldrá el nombre ni la ubicación.' },
          { name: 'zonaRedes', label: 'Zona para Facebook e Instagram', value: p.zonaRedes, placeholder: 'Ej. Zapopan Norte', hint: 'Lo que se dice en lugar del nombre.' }]),
        `<div class="field full mapa-campo"><label>Ubicación en el mapa</label>
          <div class="row wrap" style="gap:8px;align-items:center"><button type="button" class="btn btn-sm" data-mapa-abrir>${C.icon('pin', 14)}<span data-mapa-btn>${p.mapa ? 'Cambiar en el mapa' : 'Marcar en el mapa'}</span></button>
            <span class="small muted" data-mapa-txt>${p.mapa ? 'Ubicación guardada' : 'Sin ubicación'}</span>
            <button type="button" class="btn btn-sm btn-ghost" data-mapa-quitar${p.mapa ? '' : ' hidden'}>Quitar</button></div>
          <div data-mapa-panel hidden style="margin-top:8px">
            <input type="text" data-mapa-pegar placeholder="Pega aquí un enlace de Google Maps o coordenadas (opcional)" style="width:100%;margin-bottom:8px">
            <div class="mapa-caja mapa-chico" data-mapa-caja></div></div>
          <small>Toca el mapa donde está la propiedad. En la Bolsa inmobiliaria solo se ve la zona aproximada (unos 500 m), nunca el punto exacto.</small>
          <input type="hidden" name="mapa" value="${C.esc(p.mapa ? JSON.stringify(p.mapa) : '')}"></div>`,
        { name: 'recamaras', label: 'Recámaras', type: 'number', value: p.recamaras, step: 1 },
        { name: 'recamarasHasta', label: 'Recámaras hasta', type: 'number', value: p.recamarasHasta, step: 1 },
        { name: 'banos', label: 'Baños completos', type: 'number', value: p.banos != null ? Math.floor(Number(p.banos)) : p.banos, step: 1 },
        { name: 'banosHasta', label: 'Baños completos hasta', type: 'number', value: p.banosHasta, step: 1 },
        { name: 'mediosBanos', label: 'Medios baños', type: 'number', value: p.mediosBanos ?? (p.banos != null && Number(p.banos) % 1 >= 0.5 ? 1 : null), step: 1 },
        { name: 'mediosBanosHasta', label: 'Medios baños hasta', type: 'number', value: p.mediosBanosHasta, step: 1 },
        { name: 'estacionamientos', label: 'Estacionamientos', type: 'number', value: p.estacionamientos, step: 1 },
        { name: 'estacionamientosHasta', label: 'Estacionamientos hasta', type: 'number', value: p.estacionamientosHasta, step: 1 },
        { name: 'm2Construccion', label: 'm² de construcción', type: 'number', value: p.m2Construccion },
        { name: 'm2ConstruccionHasta', label: 'm² de construcción hasta', type: 'number', value: p.m2ConstruccionHasta },
        { name: 'm2Terreno', label: 'm² de terreno', type: 'number', value: p.m2Terreno },
        { name: 'm2TerrenoHasta', label: 'm² de terreno hasta', type: 'number', value: p.m2TerrenoHasta },
        { name: 'medidasTerreno', label: 'Medidas del terreno', value: p.medidasTerreno, placeholder: 'Ej. 8 × 18.75 m' },
        { name: 'antiguedad', label: 'Antigüedad', value: p.antiguedad, placeholder: 'Ej. A estrenar o 5 años' },
        '<div class="form-section">Propietario y comisión</div>',
        { name: 'propietario', label: 'Propietario', value: p.propietario },
        { name: 'telPropietario', label: 'Teléfono del propietario', type: 'tel', value: p.telPropietario },
        { name: 'comision', label: 'Comisión (%)', type: 'number', value: p.comision ?? (C.esAdmin() ? C.db.settings.comisionDefault : 5), step: 0.5, hint: 'En rentas, 100% = un mes de renta. Si es compartida, pon la que cobran ellos.' },
        { name: 'compartida', label: 'Nos la comparte otra inmobiliaria o asesor con la exclusiva (nos toca la mitad de su comisión)', type: 'checkbox', value: !!p.compartida, full: true },
        { name: 'compartidaPor', label: '¿Quién nos la comparte?', value: p.compartidaPor, placeholder: 'Inmobiliaria o asesor y su teléfono' },
        { name: 'exclusiva', label: 'Tengo la exclusiva', type: 'checkbox', value: p.exclusiva },
        ...(C.esAdmin() ? [
          { name: 'opciono', label: '¿Quién la opcionó?', type: 'select', options: [{ value: '', label: 'La oficina' }, ...C.optsAsesores(false)], value: p.opciono || '' },
          { name: 'vendio', label: '¿Quién la vendió?', type: 'select', options: [{ value: '', label: 'Nadie todavía' }, ...C.optsAsesores(false)], value: p.vendio || vendioSugerido(p), hint: 'Con esto se calcula el reparto de la comisión' },
        ] : []),
        // La página web es la de Hernández: un cliente del CRM no ve esta casilla.
        ...(C.esCliente() || (C.soloSus && C.soloSus()) ? [] : [{ name: 'publicarWeb', label: 'Publicar en hernandezinmobiliaria.com', type: 'checkbox', value: nueva ? true : !!p.publicarWeb, full: true, hint: 'Necesita al menos una foto. Sale de la página si pasa a Vendida, Rentada o Pausada. No se publican la dirección ni los datos del propietario.' }]),
        { name: 'descripcion', label: 'Descripción', type: 'textarea', value: p.descripcion, full: true, rows: 6, hint: C.esCliente() ? 'Sale en la ficha técnica y en el texto para WhatsApp.' : 'En la página web: el primer párrafo es el resumen; cada renglón como "Primer nivel: …" sale como apartado, y "Amenidades: Alberca, Gimnasio" como lista.' },
        `<div class="field full"><label>Fotos <span class="muted" style="font-weight:400">(la primera es la portada · máx. ${MAX})</span></label><div class="uploader" data-fotos></div><small data-fotos-ayuda hidden>Arrastra una foto para cambiarla de lugar. La que quede primero es la portada.</small></div>`,
      ],
      onMount: (m) => {
        pintarFotos(m);
        // Ubicación en el mapa: se marca tocando el mapa o pegando un enlace de Google Maps.
        (() => {
          const campo = m.querySelector('input[name=mapa]');
          const leer = () => { try { return campo.value ? JSON.parse(campo.value) : null; } catch { return null; } };
          let mapa = null, pin = null;
          const pintar = () => {
            const v = leer();
            m.querySelector('[data-mapa-txt]').textContent = v ? 'Ubicación marcada' : 'Sin ubicación';
            m.querySelector('[data-mapa-btn]').textContent = v ? 'Cambiar en el mapa' : 'Marcar en el mapa';
            m.querySelector('[data-mapa-quitar]').hidden = !v;
          };
          const poner = (L, v, centrar) => {
            campo.value = v ? JSON.stringify(v) : '';
            if (pin) { pin.remove(); pin = null; }
            if (v && mapa) {
              pin = L.marker([v.lat, v.lng], { icon: L.divIcon({ className: 'mapa-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 22] }) }).addTo(mapa);
              if (centrar) mapa.setView([v.lat, v.lng], Math.max(mapa.getZoom(), 15));
            }
            pintar();
          };
          C.on(m, 'click', '[data-mapa-quitar]', () => { if (window.L) poner(window.L, null); else { campo.value = ''; pintar(); } });
          C.on(m, 'click', '[data-mapa-abrir]', async () => {
            const panel = m.querySelector('[data-mapa-panel]');
            panel.hidden = !panel.hidden;
            if (panel.hidden || mapa) { if (mapa) setTimeout(() => mapa.invalidateSize(), 50); return; }
            let L;
            try { L = await C.cargarMapa(); } catch (e) { C.toast(e.message, 'err'); panel.hidden = true; return; }
            const v = leer();
            const f = m.querySelector('form');
            const cerca = v || await C.geoColonia(f.colonia.value, f.ciudad.value);
            mapa = C.mapaBase(L, m.querySelector('[data-mapa-caja]'), cerca ? [cerca.lat, cerca.lng] : null, cerca ? (v ? 16 : 14) : 11);
            if (v) poner(L, v);
            mapa.on('click', (ev) => poner(L, { lat: +ev.latlng.lat.toFixed(6), lng: +ev.latlng.lng.toFixed(6) }));
            m.querySelector('[data-mapa-pegar]').addEventListener('input', (ev) => {
              const c = C.coordsDeTexto(ev.target.value);
              if (c) { poner(L, c, true); ev.target.value = ''; C.toast('Ubicación tomada del enlace'); }
              else if (/maps\.app\.goo\.gl|goo\.gl\/maps/.test(ev.target.value)) C.toast('Ese enlace corto no trae las coordenadas: ábrelo y copia la dirección larga de la barra, o toca el mapa.', 'err');
            });
            setTimeout(() => mapa.invalidateSize(), 80);
          });
        })();
        // Una propiedad o un desarrollo: en desarrollo se piden los datos "desde" y "hasta".
        const fm = m.querySelector('form');
        const DESDE = { precio: 'Precio desde (MXN)', recamaras: 'Recámaras desde', banos: 'Baños completos desde', mediosBanos: 'Medios baños desde', estacionamientos: 'Estacionamientos desde', m2Construccion: 'm² de construcción desde', m2Terreno: 'm² de terreno desde' };
        const normales = {};
        C.RANGOS.forEach((k) => { const lb = m.querySelector(`label[for="f_${k}"]`); if (lb) normales[k] = lb.textContent; });
        const ajustarModo = () => {
          const des = fm.desarrollo.value === '1';
          m.querySelectorAll('[data-modo] button').forEach((b) => b.classList.toggle('on', b.dataset.v === fm.desarrollo.value));
          m.querySelector('[data-modo-ayuda]').hidden = !des;
          if (fm.delDesarrollo) fm.delDesarrollo.closest('.field').hidden = des; // ahí el nombre del desarrollo ya es el título
          fm.titulo.placeholder = des ? 'Ej. Fraccionamiento Los Robles' : 'Ej. Casa Carrara';
          C.RANGOS.forEach((k) => {
            const cj = fm[k + 'Hasta'] && fm[k + 'Hasta'].closest('.field');
            if (cj) cj.hidden = !des;
            const lb = m.querySelector(`label[for="f_${k}"]`);
            if (lb) lb.textContent = des ? DESDE[k] + (k === 'precio' ? ' *' : '') : normales[k];
          });
        };
        C.on(m, 'click', '[data-modo] button', (e, t) => { fm.desarrollo.value = t.dataset.v; ajustarModo(); });
        ajustarModo();
        // Compartida: se pide quién la comparte; la casilla de la página web en compartidas solo la decide el administrador.
        const f = m.querySelector('form');
        const caja = (el) => el && el.closest('.field, .check-field');
        const ajustar = () => {
          caja(f.compartidaPor).hidden = !f.compartida.checked;
          if (!C.esAdmin() && f.publicarWeb) {
            caja(f.publicarWeb).hidden = f.compartida.checked;
            if (f.compartida.checked) f.publicarWeb.checked = false;
          }
        };
        f.compartida.addEventListener('change', ajustar);
        ajustar();
        C.on(m, 'click', '[data-quitar]', (e, t) => { fotos.splice(+t.dataset.quitar, 1); pintarFotos(m); });
        C.on(m, 'change', '[data-subir]', async (e, t) => {
          const files = ordenNatural([...t.files]).slice(0, MAX - fotos.length);
          t.value = '';
          // Se aparta el lugar de cada foto en el orden elegido y se suben de 3 en 3; cada una cae en su lugar.
          const huecos = files.map((f) => ({ sube: true, f, vista: URL.createObjectURL(f) }));
          fotos.push(...huecos);
          pintarFotos(m);
          const una = async (h) => {
            let img;
            try { img = await C.comprimirImagen(h.f, C.nube ? 2560 : 1100, C.nube ? 0.9 : 0.72); } /* en la nube, en alta calidad (para la ficha técnica) */
            catch { C.toast(`No se pudo leer ${h.f.name}. Usa JPG o PNG.`, 'err'); }
            let ruta = null;
            if (img) { try { ruta = await C.subirFoto(img); } catch { C.toast(`No se pudo subir ${h.f.name}. Revisa tu conexión.`, 'err'); } }
            const i = fotos.indexOf(h);
            if (i >= 0) { if (ruta) fotos[i] = ruta; else fotos.splice(i, 1); }
            URL.revokeObjectURL(h.vista);
            if (document.body.contains(m)) pintarFotos(m);
          };
          const cola = huecos.slice();
          await Promise.all([0, 1, 2].map(async () => { while (cola.length) await una(cola.shift()); }));
        });
        // Arrastrar para cambiar el orden (con el mouse o con el dedo).
        const zonaFotos = m.querySelector('[data-fotos]');
        zonaFotos.addEventListener('pointerdown', (e) => {
          const th = e.target.closest('.th[data-i]');
          if (!th || e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
          let desde = +th.dataset.i, moviendo = false;
          const x0 = e.clientX, y0 = e.clientY;
          const marcar = () => { const el = zonaFotos.querySelector(`.th[data-i="${desde}"]`); if (el) el.classList.add('moviendo'); };
          const mover = (ev) => {
            if (!moviendo) {
              if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
              moviendo = true; zonaFotos.classList.add('ordenando'); marcar();
            }
            ev.preventDefault();
            const sobre = document.elementFromPoint(ev.clientX, ev.clientY);
            const otro = sobre && sobre.closest && sobre.closest('.th[data-i]');
            if (!otro || !zonaFotos.contains(otro)) return;
            const a = +otro.dataset.i;
            if (a === desde) return;
            const [f] = fotos.splice(desde, 1); fotos.splice(a, 0, f); desde = a;
            pintarFotos(m); marcar();
          };
          const soltar = () => {
            window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); window.removeEventListener('pointercancel', soltar);
            if (moviendo) { zonaFotos.classList.remove('ordenando'); pintarFotos(m); }
          };
          window.addEventListener('pointermove', mover, { passive: false });
          window.addEventListener('pointerup', soltar); window.addEventListener('pointercancel', soltar);
        });
      },
      onSubmit: (d) => {
        if (fotos.some((f) => typeof f !== 'string')) { C.toast('Espera a que terminen de subir las fotos.', 'err'); return false; }
        d.fotos = listas();
        try { d.mapa = d.mapa ? JSON.parse(d.mapa) : null; } catch { d.mapa = null; }
        d.desarrollo = d.desarrollo === '1';
        if (d.desarrollo && d.delDesarrollo) d.delDesarrollo = '';
        C.RANGOS.forEach((k) => {
          const h = k + 'Hasta';
          if (!d.desarrollo || d[h] == null || d[h] === d[k]) d[h] = null;
          else if (d[k] != null && d[h] < d[k]) [d[k], d[h]] = [d[h], d[k]]; // si los pusieron al revés
        });
        if (!C.esAdmin()) {
          d.opciono = nueva ? C.miId() : p.opciono;
          delete d.vendio;
          if (d.compartida) d.publicarWeb = nueva ? false : !!(p.compartida && p.publicarWeb); // en compartidas lo decide el administrador
        }
        if (!d.compartida) d.compartidaPor = '';
        else { d.opciono = d.opciono || ''; d.vendio = d.vendio || ''; }
        if (C.esCliente() || (C.soloSus && C.soloSus())) d.publicarWeb = false;
        if (d.publicarWeb && !d.fotos.length) C.toast('Para que salga en la página web, agrégale al menos una foto.');
        const quitadas = (p.fotos || []).filter((f) => !d.fotos.includes(f));
        if (nueva) {
          const np = C.add('propiedades', Object.assign(d, { creado: new Date().toISOString() }));
          if (!C.save()) { C.del('propiedades', np.id); return false; }
          C.toast('Propiedad agregada');
          C.render();
          C.openPropiedad(np.id);
        } else {
          const antes = Object.assign({}, p);
          C.borrarFotos(quitadas);
          C.update('propiedades', p.id, d);
          if (!C.save()) { C.update('propiedades', p.id, antes); return false; }
          // La comisión nueva también llega a los expedientes abiertos de esta propiedad (los cobrados no se tocan).
          let exps = 0;
          const nuestra = C.comisionNuestra(p); // p ya tiene los cambios
          if (p.comision != null && nuestra !== C.comisionNuestra(antes)) {
            C.db.expedientes.filter((x) => x.propiedadId === p.id && x.comisionEstatus !== 'Cobrada' && x.comisionPct !== nuestra)
              .forEach((x) => { C.update('expedientes', x.id, { comisionPct: nuestra }); exps++; });
          }
          C.refresh();
          C.toast(exps ? `Cambios guardados · comisión actualizada en ${exps} expediente${exps === 1 ? '' : 's'}` : 'Cambios guardados');
        }
      },
    });
  };
})(window.CRM);
