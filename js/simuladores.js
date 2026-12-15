/* Simuladores de bancos: ligas a la página del banco o archivos (Excel, PDF) que da el ejecutivo.
   Se abren desde el botón de la calculadora (arriba, en todas las pantallas) para tenerlos a la mano en una cita.
   Viven en C.db.archivos con simulador: true; en la nube los ve todo el equipo (fase8-simuladores.sql). */
(function (C) {
  C.simuladores = () => (C.db.archivos || []).filter((a) => a.simulador)
    .sort((a, b) => (a.banco || '').localeCompare(b.banco || '', 'es') || (a.nombre || '').localeCompare(b.nombre || '', 'es'));
  C.esExcel = (nombre) => /\.(xlsx|xlsm|xlsb|xls|csv)$/i.test(nombre || '');
  const puedoBorrar = (a) => !C.nube || C.esAdmin() || a.subio === C.nube.usuario.id;
  const BANCOS = () => C.INSTITUCIONES.filter((b) => b !== 'Otro').concat(['Otro banco']);
  const VE = (t) => /^image\//.test(t) || t === 'application/pdf';
  const icono = (a) => (a.url ? 'share' : /sheet|excel|\.xls/i.test(a.tipo + a.nombre) ? 'list' : 'file');
  const conLiga = (u) => { const s = String(u || '').trim(); return !s ? '' : /^https?:\/\//i.test(s) ? s : 'https://' + s; };

  async function abrir(a) {
    if (a.url) { window.open(a.url, '_blank', 'noopener'); return; }
    if (VE(a.tipo)) { C.verArchivo(a.id); return; }
    // Excel: se abre tal cual en la app Microsoft Excel (sin descargarlo), con una liga temporal de 10 minutos.
    if (C.esExcel(a.nombre) && C.ligaTemporal) { abrirEnExcel(a); return; }
    C.toast('Abriendo…');
    let blob;
    try { blob = await C.blobGet(a.id); } catch (e) { blob = null; }
    if (!blob) return C.toast('No se pudo abrir el archivo. Revisa tu conexión.', 'err');
    fuera(a, blob);
  }
  async function abrirEnExcel(a) {
    let liga;
    try { liga = await C.ligaTemporal(a.id, a.nombre); } catch (e) { return C.toast('No se pudo abrir el archivo. Revisa tu conexión.', 'err'); }
    let salio = false;
    const marca = () => { if (document.hidden || !document.hasFocus()) salio = true; };
    document.addEventListener('visibilitychange', marca);
    window.addEventListener('blur', marca);
    C.toast('Abriendo en Excel…');
    location.href = 'ms-excel:ofe|u|' + liga;
    // Si en 3 segundos no se abrió la app, probablemente no está instalada.
    setTimeout(() => {
      document.removeEventListener('visibilitychange', marca);
      window.removeEventListener('blur', marca);
      if (salio) return;
      const tienda = C.esIOS() ? 'https://apps.apple.com/app/microsoft-excel/id586683407' : /Android/i.test(navigator.userAgent) ? 'https://play.google.com/store/apps/details?id=com.microsoft.office.excel' : 'https://www.microsoft.com/microsoft-365/excel';
      C.modal({
        title: '¿No se abrió Excel?',
        size: 'sm',
        body: `<p>Para abrir los simuladores tal cual, necesitas la app <b>Microsoft Excel</b> en este dispositivo (en el teléfono es gratis).</p><p class="small muted" style="margin:0">Si ya la tienes, vuelve a tocar el simulador.</p>`,
        footer: `<button class="btn" data-otra>Abrir de otra forma</button><a class="btn btn-primary" href="${tienda}" target="_blank" rel="noopener" data-close>Instalar Excel</a>`,
        onMount: (m) => m.querySelector('[data-otra]').addEventListener('click', async () => {
          C.closeModal();
          let blob;
          try { blob = await C.blobGet(a.id); } catch (e) { blob = null; }
          if (!blob) return C.toast('No se pudo abrir el archivo. Revisa tu conexión.', 'err');
          fuera(a, blob);
        }),
      });
    }, 3000);
  }

  // En el celular: menú para elegir Excel o Numbers. En la computadora: se descarga.
  async function fuera(a, blob) {
    const archivo = new File([blob], a.nombre, { type: a.tipo || blob.type });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [archivo] })) {
      try { await navigator.share({ files: [archivo], title: a.nombre }); } catch (e) { /* canceló */ }
      return;
    }
    const url = URL.createObjectURL(blob);
    const ln = document.createElement('a');
    ln.href = url; ln.download = a.nombre; document.body.appendChild(ln); ln.click(); ln.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  C.abrirSimuladores = (filtro = '') => {
    const todos = C.simuladores();
    const bancos = [...new Set(todos.map((a) => a.banco))];
    const fila = (a) => `<div class="sim-row">
        <button class="sim-abrir" data-sim="${a.id}">${C.icon(icono(a), 18)}<span><b>${C.esc(a.nombre)}</b>
          <small class="muted">${a.url ? 'Página del banco' : C.esc(a.nombre.split('.').pop().toUpperCase()) + ' · ' + C.tamano(a.tamano || 0)}${a.subioNombre ? ' · ' + C.esc(a.subioNombre) : ''}</small></span></button>
        ${puedoBorrar(a) ? `<button class="icon-btn" data-sim-quitar="${a.id}" aria-label="Eliminar ${C.esc(a.nombre)}">${C.icon('trash', 16)}</button>` : ''}
      </div>`;
    const lista = todos.length
      ? `${bancos.length > 1 ? `<div class="filters" style="margin-bottom:10px"><button class="fchip ${!filtro ? 'on' : ''}" data-sim-banco="">Todos <span>${todos.length}</span></button>${bancos.map((b) => `<button class="fchip ${filtro === b ? 'on' : ''}" data-sim-banco="${C.esc(b)}">${C.esc(b)} <span>${todos.filter((a) => a.banco === b).length}</span></button>`).join('')}</div>` : ''}
        ${bancos.filter((b) => !filtro || b === filtro).map((b) => `<div class="sim-banco">${C.esc(b)}</div>${todos.filter((a) => a.banco === b).map(fila).join('')}`).join('')}`
      : C.empty('dollar', 'Aún no hay simuladores. Agrega la liga del simulador de cada banco o el Excel que te dio el ejecutivo, y tenlos a la mano en tus citas.');
    C.modal({
      title: 'Simuladores de bancos',
      body: `<div data-sim-lista>${lista}</div>
        <form class="sim-form stack" data-sim-form hidden>
          <div class="field"><label for="sim-banco">Banco</label><select id="sim-banco" name="banco" required>${BANCOS().map((b) => `<option${b === filtro ? ' selected' : ''}>${C.esc(b)}</option>`).join('')}</select></div>
          <div class="field" data-otro-banco hidden><label for="sim-otro">¿Cuál banco?</label><input id="sim-otro" name="otro" maxlength="40"></div>
          <div class="field"><label for="sim-nombre">Nombre</label><input id="sim-nombre" name="nombre" maxlength="80" placeholder="Ej. Simulador hipotecario, Cofinavit, Tabla de pagos 2027"></div>
          <div class="row wrap" style="gap:14px"><label class="row" style="gap:6px"><input type="radio" name="clase" value="liga" checked>Liga a la página del banco</label>
            <label class="row" style="gap:6px"><input type="radio" name="clase" value="archivo">Archivo (Excel o PDF)</label></div>
          <div class="field" data-clase="liga"><label for="sim-url">Liga</label><input id="sim-url" name="url" type="url" inputmode="url" placeholder="https://… (cópiala del navegador)"></div>
          <div class="field" data-clase="archivo" hidden><label for="sim-archivo">Archivo</label><input id="sim-archivo" name="archivo" type="file" accept=".xls,.xlsx,.xlsm,.numbers,.csv,application/pdf,image/*"><small>Hasta 20 MB.</small></div>
          <p class="small muted" style="margin:0">${C.nube ? 'Lo verá todo tu equipo.' : 'Se guarda en este navegador.'}</p>
        </form>`,
      footer: `<button class="btn" data-sim-cancelar hidden>Cancelar</button><button class="btn btn-primary" data-sim-guardar hidden>${C.icon('check', 15)}Guardar</button>
        <button class="btn btn-primary" data-sim-nuevo>${C.icon('plus', 15)}Agregar simulador</button>`,
      onMount: (m) => {
        const f = m.querySelector('[data-sim-form]');
        const modo = (nuevo) => {
          f.hidden = !nuevo; m.querySelector('[data-sim-lista]').hidden = nuevo;
          m.querySelector('[data-sim-nuevo]').hidden = nuevo;
          m.querySelector('[data-sim-guardar]').hidden = !nuevo; m.querySelector('[data-sim-cancelar]').hidden = !nuevo;
          if (nuevo) setTimeout(() => f.nombre.focus(), 30);
        };
        C.on(m, 'click', '[data-sim-nuevo]', () => modo(true));
        C.on(m, 'click', '[data-sim-cancelar]', () => modo(false));
        C.on(m, 'click', '[data-sim-banco]', (e, t) => C.abrirSimuladores(t.dataset.simBanco));
        C.on(m, 'click', '[data-sim]', (e, t) => { const a = todos.find((z) => z.id === t.dataset.sim); if (a) abrir(a); });
        C.on(m, 'click', '[data-sim-quitar]', async (e, t) => {
          const a = todos.find((z) => z.id === t.dataset.simQuitar);
          if (!a) return;
          const ok = await C.confirm(`¿Eliminar "${a.nombre}" de ${a.banco}?${C.nube ? ' Se quita para todo tu equipo.' : ''}`);
          if (ok) { a.url ? (C.db.archivos = C.db.archivos.filter((z) => z.id !== a.id), C.save()) : await C.eliminarArchivo(a.id); C.toast('Simulador eliminado'); }
          C.abrirSimuladores(filtro);
        });
        f.banco.addEventListener('change', () => { m.querySelector('[data-otro-banco]').hidden = f.banco.value !== 'Otro banco'; });
        f.addEventListener('change', (e) => {
          if (e.target.name !== 'clase') return;
          C.$$('[data-clase]', f).forEach((d) => { d.hidden = d.dataset.clase !== f.clase.value; });
        });
        f.addEventListener('submit', (e) => { e.preventDefault(); m.querySelector('[data-sim-guardar]').click(); });
        C.on(m, 'click', '[data-sim-guardar]', async (e, b) => {
          const banco = f.banco.value === 'Otro banco' ? (f.otro.value.trim() || 'Otro banco') : f.banco.value;
          const archivo = f.clase.value === 'archivo' ? f.archivo.files[0] : null;
          const url = f.clase.value === 'liga' ? conLiga(f.url.value) : '';
          if (f.clase.value === 'liga' && !/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(url)) return C.toast('Pega la liga completa del simulador', 'err');
          if (f.clase.value === 'archivo' && !archivo) return C.toast('Elige el archivo del simulador', 'err');
          if (archivo && archivo.size > C.MAX_ARCHIVO) return C.toast(`${archivo.name} pesa más de 20 MB`, 'err');
          const nombre = f.nombre.value.trim() || (archivo ? archivo.name : 'Simulador ' + banco);
          const meta = { id: C.uid('f'), simulador: true, banco, doc: banco, nombre, fecha: new Date().toISOString(),
            subio: C.nube ? C.nube.usuario.id : '', subioNombre: C.nube ? C.miNombre() || '' : '' };
          if (url) Object.assign(meta, { url, tipo: 'text/uri-list', tamano: 0 });
          else {
            Object.assign(meta, { tipo: archivo.type || 'application/octet-stream', tamano: archivo.size });
            if (!/\.[a-z0-9]{2,5}$/i.test(meta.nombre)) meta.nombre += '.' + archivo.name.split('.').pop();
            b.disabled = true; b.textContent = 'Subiendo…';
            try { await C.blobPut(meta.id, archivo); } catch (err) { b.disabled = false; b.textContent = 'Guardar'; return C.toast('No se pudo subir el archivo. Revisa tu conexión.', 'err'); }
          }
          C.db.archivos.push(meta);
          C.save();
          C.toast(`Simulador agregado · ${banco}`, 'ok');
          C.abrirSimuladores(banco);
        });
      },
    });
  };
})(window.CRM);
