/* Bolsa inmobiliaria: propiedades que comparten todas las inmobiliarias y asesores activos del CRM.
   Se llena con "Compartir propiedad" (ver propiedades.js) y se lee con bolsa() (supabase/fase5-bolsa.sql),
   que nunca entrega el propietario, la dirección exacta ni la comisión interna. */
(function (C) {
  const ui = { q: '', operacion: '', tipo: '', de: '', vista: 'lista' };
  let lista = null, error = '';
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const enVenta = (p) => ['Disponible', 'Apartada'].includes(p.estatus || 'Disponible');

  C.bolsaRecargar = () => { lista = null; error = ''; };

  const cargar = async () => {
    if (!C.nube) { // prototipo sin nube: solo las propias
      lista = C.db.propiedades.filter((p) => p.bolsa && enVenta(p)).map((p) => ({
        ...p, mia: true, pct: p.compartirPct, exclusiva: !!p.compartirExclusiva, desde: p.bolsaDesde,
        zona: C.zonaDe(p.mapa), inmobiliaria: C.empresa(), contacto: { nombre: C.miNombre(), celular: C.telOficina(), email: '' },
      }));
      return;
    }
    const { data, error: e } = await C.nube.sb.rpc('bolsa');
    if (e) throw e;
    lista = data || [];
  };

  /* Pestañas arriba de Propiedades y de la Bolsa (en el celular la Bolsa se abre desde aquí). */
  C.pestanasProp = (actual) => (C.soloSus && C.soloSus()) ? '' : `<nav class="pestanas" aria-label="Propiedades">
    <a href="#/propiedades" class="${actual === 'propiedades' ? 'on' : ''}">Mis propiedades</a>
    <a href="#/bolsa" class="${actual === 'bolsa' ? 'on' : ''}">Bolsa inmobiliaria${lista && lista.filter((x) => !x.mia).length ? ` (${lista.filter((x) => !x.mia).length})` : ''}</a></nav>`;

  const comision = (x) => {
    const pct = Number(x.pct) || 0;
    if (!pct) return 'Comisión a convenir';
    const monto = x.operacion === 'Renta' ? 0 : Math.round(((Number(x.precio) || 0) * pct) / 100);
    return `Comparte ${pct}%${x.operacion === 'Renta' ? ' de un mes de renta' : ''}${monto ? ` · ${x.desarrollo ? 'desde ' : ''}${C.money(monto)}` : ''}`;
  };
  const quien = (x) => [x.contacto && x.contacto.nombre, x.inmobiliaria || 'Asesor independiente'].filter(Boolean).join(' · ');
  const celWA = (cel) => { const d = C.digits(cel || ''); return d.length === 10 ? '52' + d : d; };

  C.views.bolsa = (el) => {
    if (!C.vePropiedades() || (C.soloSus && C.soloSus())) { C.mount(el, C.empty('home', 'La Bolsa inmobiliaria no está disponible en tu cuenta.')); return; }
    if (lista == null) {
      C.mount(el, `${C.pestanasProp('bolsa')}<div class="card"><div class="card-body">${error ? `<p class="err">${C.esc(error)}</p>` : '<p class="muted"><span class="spinner"></span> Cargando la bolsa…</p>'}</div></div>`);
      if (!error) cargar().then(() => C.render()).catch((e) => {
        error = /bolsa/.test((e && e.message) || '') ? 'Falta aplicar la bolsa en la base de datos (supabase/fase5-bolsa.sql).' : 'No se pudo cargar la bolsa. Revisa tu internet.';
        C.render();
      });
      return;
    }
    const q = norm(ui.q);
    const filtrada = lista.filter((x) =>
      (!q || norm(x.titulo).includes(q) || norm(x.colonia).includes(q) || norm(x.ciudad).includes(q) || norm(x.inmobiliaria).includes(q)) &&
      (!ui.operacion || x.operacion === ui.operacion) && (!ui.tipo || x.tipo === ui.tipo) &&
      (!ui.de || (ui.de === 'otros' ? !x.mia : x.mia)));
    const sel = (k, label, opts) => `<select data-f="${k}" aria-label="${label}"><option value="">${label}</option>${opts.map(([v, t]) => `<option value="${v}"${ui[k] === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`;

    const cards = filtrada.map((x) => `<article class="card pcard" data-bolsa="${C.esc(x.id)}">
        <div class="ph">${C.fotoProp(x)}<div class="tags">${C.badge(x.operacion, '#0f172a')}${x.exclusiva ? C.badge('Exclusiva', '#d97706') : ''}${x.estatus === 'Apartada' ? C.badge('Apartada', C.colorEstatus('Apartada')) : ''}${x.mia ? C.badge('Tuya', '#0891b2') : ''}</div></div>
        <div class="pb"><div class="price">${C.precioTxt(x)}${x.operacion === 'Renta' ? '<small> /mes</small>' : ''}</div><div class="title truncate">${C.esc(x.titulo)}</div>
        <div class="loc">${C.icon('pin', 13)}<span class="truncate">${C.esc([x.colonia, x.ciudad].filter(Boolean).join(', '))}</span></div>
        ${C.specsProp(x)}
        <div class="bolsa-com">${C.icon('share', 13)} ${C.esc(comision(x))}</div>
        <div class="bolsa-quien muted truncate">${C.esc(quien(x))}</div></div>
      </article>`).join('');

    const root = C.mount(el, `
      ${C.pestanasProp('bolsa')}
      <p class="muted bolsa-intro">Propiedades que comparten las inmobiliarias y asesores del CRM. Si tienes al cliente, contacta a quien la comparte: te toca la comisión que indica. Para compartir una tuya: ábrela y toca <b>Compartir propiedad</b>.</p>
      <div class="toolbar">
        <input type="search" class="grow" placeholder="Buscar por nombre, colonia o inmobiliaria" value="${C.esc(ui.q)}" data-q>
        ${sel('operacion', 'Venta y renta', [['Venta', 'Venta'], ['Renta', 'Renta']])}
        ${sel('tipo', 'Todos los tipos', C.TIPOS_PROP.map((t) => [t, t]))}
        ${sel('de', 'De todos', [['otros', 'De otros'], ['mias', 'Las que compartí']])}
        <div class="seg" role="tablist" aria-label="Ver como"><button type="button" data-vista="lista" class="${ui.vista === 'lista' ? 'on' : ''}">${C.icon('list', 14)}Lista</button><button type="button" data-vista="mapa" class="${ui.vista === 'mapa' ? 'on' : ''}">${C.icon('pin', 14)}Mapa</button></div>
        <span class="spacer"></span><span class="muted small">${filtrada.length} ${filtrada.length === 1 ? 'propiedad' : 'propiedades'}</span>
        <button class="btn" data-recargar title="Ver lo más nuevo">Actualizar</button>
      </div>
      ${filtrada.length && ui.vista === 'mapa' ? `<div class="card bolsa-mapa"><div class="mapa-caja mapa-grande" data-bolsa-mapa></div>
          <div class="card-body small muted" data-mapa-nota>Cada círculo es la zona aproximada de una propiedad (no el punto exacto). Toca el precio para ver la ficha.</div></div>`
        : filtrada.length ? `<div class="prop-grid">${cards}</div>` : `<div class="card">${C.empty('home', lista.length ? 'No hay propiedades con estos filtros' : 'Todavía nadie ha compartido propiedades. Sé el primero: abre una propiedad y toca Compartir propiedad.')}</div>`}`);

    C.on(root, 'change', '[data-f]', (e, t) => { ui[t.dataset.f] = t.value; C.render(); });
    const qi = root.querySelector('[data-q]');
    let tmr;
    qi.addEventListener('input', () => {
      clearTimeout(tmr);
      tmr = setTimeout(() => {
        ui.q = qi.value; C.render();
        const n = C.$('#view [data-q]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length);
      }, 180);
    });
    C.on(root, 'click', '[data-vista]', (e, t) => { ui.vista = t.dataset.vista; C.render(); });
    if (filtrada.length && ui.vista === 'mapa') pintarMapa(root, filtrada);
    C.on(root, 'click', '[data-recargar]', () => { C.bolsaRecargar(); C.render(); });
    C.on(root, 'click', '[data-bolsa]', (e, t) => abrir(lista.find((x) => x.id === t.dataset.bolsa)));
  };

  /* Mapa de la bolsa: un círculo por propiedad en su zona aproximada, con el precio; al tocarlo se abre la ficha.
     Las que no tienen ubicación se buscan por su colonia en OpenStreetMap. */
  let mapaActual = null;
  async function pintarMapa(root, filtrada) {
    const caja = root.querySelector('[data-bolsa-mapa]');
    let L;
    try { L = await C.cargarMapa(); } catch (e) { caja.innerHTML = `<p class="err" style="padding:16px">${C.esc(e.message)}</p>`; return; }
    if (!document.body.contains(caja)) return;
    if (mapaActual) { try { mapaActual.remove(); } catch { /* ya no existe */ } }
    const mapa = C.mapaBase(L, caja);
    mapaActual = mapa;
    const zonas = L.featureGroup().addTo(mapa); // círculos de zona
    const etiquetas = L.layerGroup().addTo(mapa); // precios (se agrupan si se enciman)
    const puestos = []; // { x, z, porColonia }
    const circulos = {};
    const colorDe = (x) => (x.mia ? '#0891b2' : x.operacion === 'Renta' ? '#7c3aed' : '#2563eb');
    const etiqueta = (x) => C.esc(C.precioCorto(x.precio)) + (x.operacion === 'Renta' ? '/mes' : '');
    // Agrupa las etiquetas que quedarían a menos de 46 px en el zoom actual.
    const pintarEtiquetas = () => {
      etiquetas.clearLayers();
      const grupos = [];
      puestos.forEach((it) => {
        const pt = mapa.latLngToLayerPoint([it.z.lat, it.z.lng]);
        const g = grupos.find((gr) => gr.pt.distanceTo(pt) < 46);
        if (g) g.items.push(it); else grupos.push({ pt, items: [it] });
      });
      grupos.forEach((g) => {
        const lat = g.items.reduce((a, it) => a + it.z.lat, 0) / g.items.length;
        const lng = g.items.reduce((a, it) => a + it.z.lng, 0) / g.items.length;
        const uno = g.items.length === 1 ? g.items[0].x : null;
        const html = uno ? `<span style="background:${colorDe(uno)}">${etiqueta(uno)}</span>` : `<span style="background:#0f172a">${g.items.length} propiedades</span>`;
        const mk = L.marker([lat, lng], { icon: L.divIcon({ className: 'mapa-precio', html, iconSize: null }), title: uno ? uno.titulo || '' : '' }).addTo(etiquetas);
        if (uno) {
          mk.bindTooltip(`<b>${C.esc(uno.titulo || '')}</b><br>${C.esc([uno.colonia, uno.ciudad].filter(Boolean).join(', '))}${g.items[0].porColonia ? '<br><i>Ubicación por colonia</i>' : ''}`, { direction: 'top', offset: [0, -14] });
          mk.on('click', () => abrir(uno));
        } else {
          const div = document.createElement('div');
          div.className = 'mapa-lista';
          div.innerHTML = g.items.map((it) => `<a href="#" data-id="${C.esc(it.x.id)}"><b>${etiqueta(it.x)}</b> ${C.esc(it.x.titulo || '')}<small>${C.esc([it.x.colonia, it.x.ciudad].filter(Boolean).join(', '))}</small></a>`).join('');
          div.addEventListener('click', (e) => { const a = e.target.closest('[data-id]'); if (!a) return; e.preventDefault(); mapa.closePopup(); abrir(lista.find((y) => y.id === a.dataset.id)); });
          mk.bindPopup(div, { maxWidth: 280 });
        }
      });
    };
    mapa.on('zoomend', pintarEtiquetas);
    const poner = (x, z, porColonia) => {
      puestos.push({ x, z, porColonia });
      const k = z.lat.toFixed(3) + ',' + z.lng.toFixed(3);
      if (!circulos[k]) circulos[k] = L.circle([z.lat, z.lng], { radius: porColonia ? C.ZONA_RADIO * 1.5 : C.ZONA_RADIO, color: colorDe(x), weight: 1, fillOpacity: 0.12, dashArray: porColonia ? '4 4' : null, interactive: false }).addTo(zonas);
    };
    const ajustar = () => { if (zonas.getLayers().length) mapa.fitBounds(zonas.getBounds().pad(0.15), { maxZoom: 14 }); pintarEtiquetas(); };
    const faltan = [];
    filtrada.forEach((x) => { if (x.zona && isFinite(x.zona.lat)) poner(x, x.zona, false); else faltan.push(x); });
    ajustar();
    const nota = root.querySelector('[data-mapa-nota]');
    const sinLugar = [];
    for (const x of faltan) {
      const g = await C.geoColonia(x.colonia, x.ciudad);
      if (mapaActual !== mapa) return; // ya se cambió de vista
      if (g) { poner(x, C.zonaDe(g), true); ajustar(); } else sinLugar.push(x);
    }
    if (nota && sinLugar.length) nota.innerHTML += ` <br>Sin ubicación en el mapa: ${sinLugar.map((x) => `<a href="#" data-bolsa-sin="${C.esc(x.id)}">${C.esc(x.titulo || 'Propiedad')}</a>`).join(', ')}.`;
    if (nota) C.on(nota, 'click', '[data-bolsa-sin]', (e, t) => { e.preventDefault(); abrir(lista.find((y) => y.id === t.dataset.bolsaSin)); });
    setTimeout(() => mapa.invalidateSize(), 60);
  }

  /* Ficha de una propiedad de la bolsa: fotos, datos, comisión y contacto de quien la comparte. */
  function abrir(x) {
    if (!x) return;
    const fotos = x.fotos || [];
    const c = x.contacto || {};
    const cel = celWA(c.celular);
    const saludo = `Hola${c.nombre ? ' ' + String(c.nombre).split(' ')[0] : ''}, vi tu propiedad "${x.titulo}" en la Bolsa de CRMy Inmobiliario. ¿Sigue disponible? Tengo un cliente interesado.`;
    C.modal({
      title: x.titulo || 'Propiedad', size: 'lg',
      body: `
        <div class="gallery"><div class="main-ph" data-main>${C.fotoProp(x, 48)}</div>
          ${fotos.length > 1 ? `<div class="thumbs">${fotos.map((f, i) => `<img src="${C.esc(C.fotoURL(f))}" data-i="${i}" class="${i === 0 ? 'on' : ''}" alt="Foto ${i + 1}">`).join('')}</div>` : ''}</div>
        <section class="card" style="margin-top:14px"><div class="card-body">
          <div class="row wrap"><div class="money-big">${C.precioTxt(x)}${x.operacion === 'Renta' ? '<span class="muted small"> /mes</span>' : ''}</div><span class="spacer"></span>
            ${C.badge(x.operacion, '#0f172a')} ${x.estatus === 'Apartada' ? C.badge('Apartada', C.colorEstatus('Apartada'), true) : ''} ${x.desarrollo ? C.badge('Desarrollo', '#7c3aed') : ''} ${x.exclusiva ? C.badge('Con exclusiva', '#d97706') : C.badge('Sin exclusiva', '#64748b')}</div>
          <div class="muted small row" style="gap:4px;margin-top:6px">${C.icon('pin', 13)}${C.esc([x.colonia, x.ciudad].filter(Boolean).join(', '))}${x.tipo ? ' · ' + C.esc(x.tipo) : ''}</div>
          ${(() => { const u = C.googleMapsUrl(x.zona, C.lugarMaps(x)); return u ? `<div style="margin-top:8px"><a class="btn btn-sm" target="_blank" rel="noopener" href="${C.esc(u)}">${C.icon('pin', 14)}Ver zona en Google Maps</a></div>` : ''; })()}
          ${C.specsProp(x)}
          ${x.descripcion ? `<p style="margin-top:12px;white-space:pre-wrap">${C.esc(x.descripcion)}</p>` : ''}
        </div></section>
        <section class="card" style="margin-top:14px"><div class="card-body stack">
          <div class="bolsa-com" style="margin:0;font-size:15px">${C.icon('share', 15)} ${C.esc(comision(x))}</div>
          <div class="bolsa-contacto">${C.avatar(c.nombre || '?')}<div class="main-txt"><b>${C.esc(c.nombre || 'Sin nombre')}</b><div class="small muted">${C.esc(x.inmobiliaria || 'Asesor independiente')}${c.celular ? ' · ' + C.esc(C.tel(c.celular)) : ''}</div></div></div>
          ${x.mia
            ? `<p class="small muted" style="margin:0">Esta la compartiste tú (o tu equipo).</p>${C.get('propiedades', x.id) ? '<div><button class="btn" data-mia>Abrir en mis propiedades</button></div>' : ''}`
            : `<div class="row wrap" style="gap:8px">
                ${cel ? `<a class="btn" style="background:#25D366;border-color:#25D366;color:#fff" target="_blank" rel="noopener" href="${C.esc(C.waUrl(cel, saludo))}">${C.icon('chat', 16)}WhatsApp</a>
                <a class="btn" href="tel:${C.esc(C.digits(c.celular))}">${C.icon('phone', 16)}Llamar</a>` : ''}
                ${c.email ? `<a class="btn" href="mailto:${C.esc(c.email)}?subject=${encodeURIComponent('Propiedad en la bolsa: ' + (x.titulo || ''))}&body=${encodeURIComponent(saludo)}">${C.icon('mail', 16)}Correo</a>` : ''}
                <button class="btn" data-ficha-cliente>${C.icon('copy', 16)}Copiar ficha para tu cliente</button></div>
              <p class="small muted" style="margin:0">La ficha sale con tu nombre y tu teléfono, sin datos de quien la comparte.</p>`}
        </div></section>`,
      onMount: (w) => {
        C.on(w, 'click', '.thumbs img', (e, t) => {
          w.querySelector('[data-main]').innerHTML = `<img class="photo" src="${C.esc(C.fotoURL(fotos[+t.dataset.i]))}" alt="">`;
          C.$$('.thumbs img', w).forEach((i) => i.classList.toggle('on', i === t));
        });
        C.on(w, 'click', '[data-mia]', () => { C.closeModal(); C.openPropiedad(x.id); });
        C.on(w, 'click', '[data-ficha-cliente]', async () => { await C.copiar(C.fichaTexto(x)); C.toast('Ficha copiada: pégala en el WhatsApp de tu cliente.'); });
      },
    });
  }
})(window.CRM);
