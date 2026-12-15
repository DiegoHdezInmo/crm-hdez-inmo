/* Publicidad: gasto de las campañas de Meta, Google Ads y TikTok por cuenta, por semana o por mes.
   El administrador ve todas las cuentas (incluida la de Rubén, aunque no tenga propiedades);
   cada asesor solo las de la cuenta que se le asignó (la base de datos no le manda las demás). */
(function (C) {
  C.views = C.views || {};
  const ui = { cuenta: '', modo: 'semana', periodo: '' };
  /* TikTok conectado pero sin campañas: se muestra en $0 (solo la cuenta master de Hernández). */
  const TIKTOK = 'TikTok Ads';
  const tk = { conectado: false, preguntado: false };
  const revisarTiktok = async () => {
    if (tk.preguntado) return;
    tk.preguntado = true;
    try { tk.conectado = !!(await C.nube.tiktok('estado')).conectado; }
    catch { tk.preguntado = false; return; } // se vuelve a intentar la próxima vez que se abra
    if (tk.conectado && location.hash.startsWith('#/publicidad')) C.render();
  };

  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const lunes = (d) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const masDias = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const redondo = (n) => Math.round(n * 100) / 100;
  const nombreCuenta = (n) => (n === '840-526-2329' ? 'Google Ads' : n || '');
  const MODOS = {
    semana: {
      clave: (dia) => iso(lunes(new Date(dia + 'T12:00:00'))),
      lista: () => Array.from({ length: 104 }, (_, i) => iso(masDias(lunes(new Date()), -7 * i))),
      etiqueta: (k) => {
        const a = new Date(k + 'T12:00:00');
        const b = masDias(a, 6);
        const f = (d, anio) => d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', ...(anio ? { year: 'numeric' } : {}) });
        return `${f(a)} – ${f(b, true)}`;
      },
      corta: (k) => new Date(k + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }),
      actual: 'Esta semana', anterior: 'Semana anterior', titulo: 'Gasto por semana', unidad: 'semana', ese: 'esa semana', en: 'la semana', detalle: 'semana por semana',
    },
    mes: {
      clave: (dia) => dia.slice(0, 7),
      lista: () => { const h = new Date(); return Array.from({ length: 24 }, (_, i) => iso(new Date(h.getFullYear(), h.getMonth() - i, 1)).slice(0, 7)); },
      etiqueta: (k) => { const t = new Date(k + '-01T12:00:00').toLocaleDateString('es-MX', { month: 'long', year: 'numeric' }); return t.charAt(0).toUpperCase() + t.slice(1); },
      corta: (k) => new Date(k + '-01T12:00:00').toLocaleDateString('es-MX', { month: 'short', year: '2-digit' }),
      actual: 'Este mes', anterior: 'Mes anterior', titulo: 'Gasto por mes', unidad: 'mes', ese: 'ese mes', en: 'el mes', detalle: 'mes por mes',
    },
    anio: {
      clave: (dia) => dia.slice(0, 4),
      lista: () => { const y = new Date().getFullYear(); return [y, y - 1, y - 2].map(String); },
      etiqueta: (k) => k,
      actual: 'Este año', anterior: 'Año anterior', titulo: 'Gasto por mes', unidad: 'año', ese: 'ese año', en: 'el año', detalle: 'mes por mes',
    },
  };

  C.views.publicidad = (el) => {
    if (!C.vePublicidad()) { C.go('inicio'); return; }
    const admin = C.esAdmin();
    const U = C.pubUtil;
    const { campanas, dias, cargado, asignadas } = C.nube.pub;
    const M = MODOS[ui.modo];
    const periodos = M.lista();
    if (!periodos.includes(ui.periodo)) ui.periodo = periodos[0];
    const idx = periodos.indexOf(ui.periodo);
    const anterior = periodos[idx + 1];

    // Con la primera campaña de TikTok la cuenta ya sale sola, como las demás.
    const faltaTiktok = cargado && C.esDueno() && !campanas.some((c) => c.plataforma === 'tiktok');
    const tiktokEnCero = faltaTiktok && tk.conectado;
    const cuentas = [...new Set([...campanas.map((c) => c.cuenta_nombre || ''), ...(tiktokEnCero ? [TIKTOK] : [])])].sort((a, b) => a.localeCompare(b));
    if (ui.cuenta && !cuentas.includes(ui.cuenta)) ui.cuenta = '';
    const camps = campanas.filter((c) => !ui.cuenta || c.cuenta_nombre === ui.cuenta);
    const porId = new Map(camps.map((c) => [c.id, c]));

    // Suma por periodo (para la gráfica) y por campaña en el periodo elegido.
    const porPeriodo = new Map();
    const porMes = new Map();
    const porCamp = new Map();
    dias.forEach((d) => {
      if (!porId.has(d.campana)) return;
      const k = M.clave(d.dia);
      const g = Number(d.gasto) || 0;
      porPeriodo.set(k, (porPeriodo.get(k) || 0) + g);
      const km = d.dia.slice(0, 7);
      porMes.set(km, (porMes.get(km) || 0) + g);
      if (k === ui.periodo) porCamp.set(d.campana, (porCamp.get(d.campana) || 0) + g);
    });
    const gasto = (k) => redondo(porPeriodo.get(k) || 0);
    const actual = gasto(ui.periodo);
    const previo = anterior ? gasto(anterior) : 0;
    const cambio = previo ? Math.round(((actual - previo) / previo) * 100) : null;
    const totalHistorico = camps.reduce((t, c) => t + Number(c.gasto_total || 0), 0);
    const ligadaA = (id) => C.db.propiedades.filter((p) => (p.campanas || []).includes(id));
    const filasCamp = camps.filter((c) => porCamp.get(c.id) > 0).sort((a, b) => porCamp.get(b.id) - porCamp.get(a.id));
    // Gráfica: por semana o por mes, los periodos alrededor del elegido; por año, los meses de ese año.
    const esAnio = ui.modo === 'anio';
    const mesHoy = iso(new Date()).slice(0, 7);
    const inicio = Math.max(0, idx - 3);
    const ventana = esAnio
      ? Array.from({ length: 12 }, (_, i) => `${ui.periodo}-${String(i + 1).padStart(2, '0')}`).filter((k) => k <= mesHoy).reverse()
      : periodos.slice(inicio, inicio + 12);
    const gV = (k) => (esAnio ? redondo(porMes.get(k) || 0) : gasto(k));
    const etV = esAnio ? MODOS.mes.etiqueta : M.etiqueta;
    const maxV = Math.max(1, ...ventana.map(gV));
    const ultima = campanas.reduce((m, c) => (c.actualizado > m ? c.actualizado : m), '');
    const enCurso = idx === 0;

    const root = C.mount(el, `
      <div class="toolbar">
        <div class="filters">
          <button class="fchip ${ui.modo === 'semana' ? 'on' : ''}" data-modo="semana">Por semana</button>
          <button class="fchip ${ui.modo === 'mes' ? 'on' : ''}" data-modo="mes">Por mes</button>
          <button class="fchip ${ui.modo === 'anio' ? 'on' : ''}" data-modo="anio">Por año</button>
        </div>
        <select data-periodo aria-label="${M.unidad}" style="width:auto">${periodos.map((k, i) => `<option value="${k}"${k === ui.periodo ? ' selected' : ''}>${M.etiqueta(k)}${i === 0 ? ` (${M.actual.toLowerCase()})` : ''}</option>`).join('')}</select>
        <span class="spacer"></span>
        ${admin ? `<button class="btn" data-cuentas>Cuentas y asesores</button><button class="btn" data-actualizar>Actualizar gasto</button>` : ''}
      </div>
      <div class="toolbar">
        <div class="filters">
          <button class="fchip ${!ui.cuenta ? 'on' : ''}" data-cuenta="">${admin ? 'Todas las cuentas' : 'Todas'}</button>
          ${cuentas.map((c) => `<button class="fchip ${ui.cuenta === c ? 'on' : ''}" data-cuenta="${C.esc(c)}">${C.esc(nombreCuenta(c))}</button>`).join('')}
        </div>
      </div>
      <div class="kpis">
        <div class="card kpi"><div class="lbl">${C.icon('trend', 15)}${enCurso ? M.actual : 'Gastado'}</div><div class="val">${C.money(actual)}</div><div class="sub">${M.etiqueta(ui.periodo)}${enCurso ? ' · en curso' : cambio != null ? ` · ${cambio >= 0 ? '+' : ''}${cambio}% vs. ${M.anterior.toLowerCase()}` : ''}</div></div>
        <div class="card kpi"><div class="lbl">${C.icon('calendar', 15)}${M.anterior}</div><div class="val">${C.money(previo)}</div><div class="sub">${anterior ? M.etiqueta(anterior) : ''}</div></div>
        <div class="card kpi"><div class="lbl">${C.icon('flag', 15)}Campañas con gasto</div><div class="val">${filasCamp.length}</div><div class="sub">en ${M.ese}</div></div>
        <div class="card kpi"><div class="lbl">${C.icon('dollar', 15)}Histórico (2 años)</div><div class="val">${C.moneyShort(totalHistorico)}</div><div class="sub">${camps.length} campaña${camps.length === 1 ? '' : 's'}</div></div>
      </div>
      ${!cargado ? `<section class="card"><div class="card-body"><p class="muted" style="margin:0"><span class="spinner"></span> Cargando campañas…</p></div></section>` : ''}
      <section class="card"><div class="card-head"><h3>${M.titulo}${esAnio ? ' de ' + ui.periodo : ''}</h3><span class="spacer"></span><span class="muted small">${ui.cuenta ? C.esc(nombreCuenta(ui.cuenta)) : (admin ? 'Todas las cuentas' : 'Tus cuentas')} · toca uno para verlo</span></div><div class="card-body">
        ${ventana.map((k) => { const g = gV(k); const on = !esAnio && k === ui.periodo; return `<div class="row" data-ir="${k}" style="gap:10px;padding:5px 6px;margin:0 -6px;border-radius:8px;cursor:pointer;${on ? 'background:var(--brand-50)' : ''}">
          <span class="small" style="width:180px;flex:none;${on ? 'font-weight:700' : ''}">${etV(k)}${k === (esAnio ? mesHoy : periodos[0]) ? ' <span class="muted">(en curso)</span>' : ''}</span>
          <span style="flex:1;min-width:40px"><span class="progress" style="display:block"><i style="width:${(g / maxV) * 100}%;${on ? 'background:var(--brand)' : ''}"></i></span></span>
          <b class="num" style="width:110px;text-align:right">${C.money(g)}</b></div>`; }).join('')}
      </div></section>
      <section class="card"><div class="card-head"><h3>Campañas con gasto</h3><span class="spacer"></span><span class="muted small">${M.etiqueta(ui.periodo)}</span></div>
        ${filasCamp.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Campaña</th><th class="hide-sm">Cuenta</th><th class="hide-sm">Estado</th><th class="hide-sm">Propiedad</th><th style="text-align:right">En ${M.en}</th><th class="hide-sm" style="text-align:right">Total</th></tr></thead><tbody>
          ${filasCamp.map((c) => { const props = ligadaA(c.id); return `<tr data-camp="${C.esc(c.id)}" style="cursor:pointer">
            <td><b>${C.esc(c.nombre)}</b><div class="small muted">${U.nombrePlataforma(c)}</div></td>
            <td class="hide-sm">${C.esc(nombreCuenta(c.cuenta_nombre))}</td>
            <td class="hide-sm">${C.esc(U.ESTADO_CAMP[c.estado] || c.estado || '')}</td>
            <td class="hide-sm">${props.length ? props.map((p) => C.esc(p.titulo)).join(', ') : '<span class="muted">—</span>'}</td>
            <td style="text-align:right"><b>${C.money(redondo(porCamp.get(c.id)))}</b></td>
            <td class="hide-sm" style="text-align:right">${C.money(c.gasto_total)}</td></tr>`; }).join('')}
        </tbody></table></div>` : C.empty('trend', tiktokEnCero && ui.cuenta === TIKTOK ? 'Conectada, sin campañas todavía' : `Ninguna campaña gastó en ${M.ese}`)}
      </section>
      <p class="small muted">Se actualiza solo cada lunes${ultima ? ' · última vez ' + C.esc(C.hace(ultima)) : ''}. Toca una campaña para ver su gasto ${M.detalle}.</p>`);

    if (faltaTiktok) revisarTiktok();

    C.on(root, 'click', '[data-modo]', (e, t) => { if (ui.modo !== t.dataset.modo) { ui.modo = t.dataset.modo; ui.periodo = ''; C.render(); } });
    C.on(root, 'change', '[data-periodo]', (e, t) => { ui.periodo = t.value; C.render(); });
    C.on(root, 'click', '[data-ir]', (e, t) => { if (esAnio) ui.modo = 'mes'; ui.periodo = t.dataset.ir; C.render(); });
    C.on(root, 'click', '[data-cuenta]', (e, t) => { ui.cuenta = t.dataset.cuenta; C.render(); });
    C.on(root, 'click', '[data-actualizar]', (e, t) => admin && U.actualizarGasto(t));
    C.on(root, 'click', '[data-cuentas]', () => {
      if (!admin) return;
      const lista = [];
      campanas.forEach((c) => { if (c.cuenta && !lista.some((x) => x.cuenta === c.cuenta)) lista.push({ cuenta: c.cuenta, nombre: nombreCuenta(c.cuenta_nombre), plataforma: U.nombrePlataforma(c) }); });
      lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
      const asesores = C.equipo().filter((e) => e.rol !== 'admin');
      const m = C.modal({
        title: 'Cuentas y asesores',
        body: `<p class="small muted" style="margin-top:0">Cada asesor ve en su menú Publicidad (y en sus propiedades) solo las campañas de la cuenta que le asignes. Las cuentas sin asesor solo las ves tú. Un asesor sin acceso a propiedades (Rubén) no ve nada aunque se le asigne.</p>
          ${lista.map((x) => `<div class="row" style="gap:10px;padding:8px 0;border-bottom:1px solid var(--line-2)"><span style="flex:1;min-width:0"><b>${C.esc(x.nombre)}</b><div class="small muted">${x.plataforma}</div></span>
            <select data-asignar="${C.esc(x.cuenta)}" style="width:auto"><option value="">Solo yo</option>${asesores.map((e) => `<option value="${e.user_id}"${asignadas[x.cuenta] === e.user_id ? ' selected' : ''}>${C.esc(e.nombre)}</option>`).join('')}</select></div>`).join('')}`,
        footer: '<button class="btn btn-primary" data-close>Listo</button>',
      });
      C.on(m, 'change', '[data-asignar]', async (e, t) => {
        t.disabled = true;
        try { await C.nube.asignarCuenta(t.dataset.asignar, t.value || null); C.toast('Guardado'); C.render(); }
        catch (err) { C.toast(err.message || 'No se pudo guardar', 'err'); }
        finally { t.disabled = false; }
      });
    });

    C.on(root, 'click', '[data-camp]', (e, t) => {
      const c = porId.get(t.dataset.camp);
      if (!c) return;
      const suma = new Map();
      dias.forEach((d) => { if (d.campana === c.id && Number(d.gasto) > 0) { const k = (esAnio ? MODOS.mes : M).clave(d.dia); suma.set(k, (suma.get(k) || 0) + Number(d.gasto)); } });
      const filas = [...suma.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
      C.modal({
        title: c.nombre,
        body: `<p class="small muted" style="margin-top:0">${U.nombrePlataforma(c)} · ${C.esc(nombreCuenta(c.cuenta_nombre))} · ${C.esc(U.ESTADO_CAMP[c.estado] || c.estado || '')} · Total ${C.money(c.gasto_total)}</p>
          ${filas.length ? filas.map(([k, g]) => `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid var(--line-2)"><span class="small">${etV(k)}</span><b>${C.money(redondo(g))}</b></div>`).join('') : '<p class="muted">Sin gasto registrado.</p>'}`,
        footer: '<button class="btn btn-primary" data-close>Listo</button>',
      });
    });
  };
})(window.CRM);
