/* Publicar una propiedad en Facebook e Instagram (función "redes" de Supabase).
   Publicación normal, no anuncio. El texto lo escribe Claude y siempre se revisa aquí antes de publicar.
   La función decide a qué página va, según quién subió la propiedad al CRM. */
(function (C) {
  const MAX = 10; // fotos por publicación
  const LARGO = 2200; // letras que acepta Instagram
  // Quién ve el botón además del administrador: Miguel y Rubén (cada uno tiene su página).
  const CON_PAGINA = ['13012545-ba4a-49e8-a1eb-f4ce6d1a8704', 'b582fcd3-18f8-4570-ae35-120100034337'];
  const ESTILOS = [['llamativo', 'Llamativo'], ['emocional', 'Emocional'], ['familia', 'Para familias'], ['inversion', 'Para inversión']];
  const borradores = {}; // texto por propiedad mientras el CRM está abierto: reabrir la ventana no vuelve a pedirlo
  const lugares = {}; // por propiedad: si se oculta el nombre y qué zona se muestra
  let publicando = false;

  C.puedeRedes = (p) => !!C.nube && !!C.nube.redes && !C.esCliente()
    && (C.esDueno() || (CON_PAGINA.includes(C.miId()) && C.puedeEditarProp(p) && !p.compartida));

  /* ---------- Fotos: todas con la proporción de la portada, como las pide Instagram ---------- */
  const abrirFoto = async (url) => {
    let r = await fetch(url, { mode: 'cors' }).catch(() => null);
    if (!r || !r.ok) r = await fetch(url + (url.includes('?') ? '&' : '?') + 'redes=' + Date.now(), { mode: 'cors' });
    if (!r.ok) throw new Error('foto');
    return createImageBitmap(await r.blob());
  };
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const prepararFoto = (bmp, razon) => {
    const W = 1440, H = Math.round(W / razon);
    const c = lienzo(W, H);
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    const cubrir = Math.max(W / bmp.width, H / bmp.height);
    const caber = Math.min(W / bmp.width, H / bmp.height);
    const poner = (img, s, iw, ih) => x.drawImage(img, (W - iw * s) / 2, (H - ih * s) / 2, iw * s, ih * s);
    if (caber / cubrir >= 0.7) poner(bmp, cubrir, bmp.width, bmp.height); // se recorta poco: llena el cuadro
    else { // vertical entre horizontales (o al revés): completa, sobre su propio fondo borroso
      const mini = lienzo(24, Math.max(1, Math.round((24 * bmp.height) / bmp.width)));
      mini.getContext('2d').drawImage(bmp, 0, 0, mini.width, mini.height);
      poner(mini, Math.max(W / mini.width, H / mini.height), mini.width, mini.height);
      x.fillStyle = 'rgba(15,23,42,.25)'; x.fillRect(0, 0, W, H);
      poner(bmp, caber, bmp.width, bmp.height);
    }
    return new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('jpeg'))), 'image/jpeg', 0.9));
  };
  C.fotosParaRedes = async (fotos, avance = () => {}) => {
    const blobs = [];
    let razon = 0;
    for (const f of fotos) {
      avance(blobs.length + 1);
      const bmp = await abrirFoto(C.fotoURL(f));
      if (!razon) razon = Math.min(1.91, Math.max(0.8, bmp.width / bmp.height));
      blobs.push(await prepararFoto(bmp, razon));
      if (bmp.close) bmp.close();
    }
    return blobs;
  };

  /* ---------- Ventana ---------- */
  C.publicarRedes = (p) => {
    if (!C.puedeRedes(p)) return;
    if (publicando) { C.toast('Hay una publicación en curso. Espera a que termine.', 'err'); return; }
    const id = p.id;
    const fotos = p.fotos || [];
    if (!fotos.length) { C.toast('Agrégale al menos una foto a la propiedad para poder publicarla.', 'err'); return; }
    if ((p.estatus || 'Disponible') !== 'Disponible') { C.toast('Solo se publican propiedades con estatus Disponible.', 'err'); return; }
    let elegidas = fotos.slice(0, MAX).map((_, i) => i);
    let info = null, escribiendo = false;

    const m = C.modal({
      title: 'Publicar en Facebook e Instagram',
      body: `
        <div data-red-destino class="small muted" style="margin-bottom:12px">Revisando la página…</div>
        <div data-red-antes hidden></div>
        <div class="redes-donde"><label><input type="checkbox" data-red-fb checked> Facebook</label><label><input type="checkbox" data-red-ig checked> Instagram</label></div>
        <div class="field"><label>Fotos <span class="muted" style="font-weight:400" data-red-cuantas></span></label><div class="redes-fotos" data-red-fotos></div>
          <small>Toca una foto para quitarla o ponerla. La 1 es la portada.</small></div>
        <div class="redes-oculta"><label><input type="checkbox" data-red-ocultar> Ocultar el nombre y la ubicación exacta</label>
          <div data-red-zona-caja hidden><label for="red-zona">Zona que se muestra</label><input type="text" id="red-zona" data-red-zona maxlength="60" autocomplete="off" placeholder="Zapopan Norte">
            <small>Revisa que el nombre del desarrollo tampoco se vea en las fotos.</small></div></div>
        <div class="field" style="margin-top:14px"><label for="red-texto">Texto de la publicación</label>
          <div class="row wrap" style="gap:8px;margin-bottom:8px"><select data-red-estilo aria-label="Estilo del texto" style="width:auto;height:34px">${ESTILOS.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select>
            <button type="button" class="btn btn-sm" data-red-escribir>${C.icon('spark', 15)}<span>Escribir con IA</span></button></div>
          <textarea id="red-texto" data-red-texto rows="13" placeholder="Aquí sale el texto. Puedes corregirlo o escribir el tuyo."></textarea>
          <small data-red-largo></small></div>`,
      footer: `<button class="btn btn-ghost" data-close>Cancelar</button><button class="btn btn-primary" data-red-publicar disabled>${C.icon('share', 16)}<span>Publicar</span></button>`,
    });
    const q = (s) => m.querySelector(s);
    const texto = q('[data-red-texto]'), btn = q('[data-red-publicar]'), btnIA = q('[data-red-escribir]');
    const ocultar = q('[data-red-ocultar]'), zona = q('[data-red-zona]');
    const lugar = () => ({ ocultar: ocultar.checked, zona: zona.value.trim() });
    const vivo = () => document.body.contains(m);

    const ajustar = () => {
      const n = texto.value.trim().length;
      q('[data-red-largo]').textContent = n ? `${n} de ${LARGO} letras` : '';
      q('[data-red-largo]').style.color = n > LARGO ? 'var(--danger, #dc2626)' : '';
      q('[data-red-cuantas]').textContent = `(${elegidas.length} de ${Math.min(MAX, fotos.length)})`;
      const donde = q('[data-red-fb]').checked || q('[data-red-ig]').checked;
      btn.disabled = publicando || escribiendo || !info || !!info.aviso || !n || n > LARGO || !elegidas.length || !donde;
      btnIA.disabled = publicando || escribiendo || !info;
      btnIA.querySelector('span').textContent = escribiendo ? 'Escribiendo…' : n ? 'Otra versión' : 'Escribir con IA';
      texto.readOnly = publicando || escribiendo;
      ocultar.disabled = zona.disabled = publicando || escribiendo || !info;
      q('[data-red-zona-caja]').hidden = !ocultar.checked;
    };
    const pintarFotos = () => {
      q('[data-red-fotos]').innerHTML = fotos.map((f, i) => {
        const n = elegidas.indexOf(i);
        return `<button type="button" data-red-foto="${i}" class="${n >= 0 ? 'on' : ''}" aria-pressed="${n >= 0}" aria-label="Foto ${i + 1}"><img src="${C.esc(C.fotoURL(f))}" alt="" loading="lazy">${n >= 0 ? `<b>${n + 1}</b>` : ''}</button>`;
      }).join('');
      ajustar();
    };
    const escribir = async (deCero) => {
      if (escribiendo || publicando) return;
      const anterior = deCero ? '' : texto.value.trim();
      escribiendo = true; ajustar();
      try {
        const r = await C.nube.redes('redactar', { propiedad: id, estilo: q('[data-red-estilo]').value, anterior, ...lugar() });
        texto.value = borradores[id] = r.texto;
      } catch (err) { C.toast(err.message, 'err'); }
      escribiendo = false;
      if (vivo()) ajustar();
    };

    C.on(m, 'click', '[data-red-foto]', (e, t) => {
      if (publicando) return;
      const i = +t.dataset.redFoto;
      if (elegidas.includes(i)) elegidas = elegidas.filter((x) => x !== i);
      else if (elegidas.length >= MAX) { C.toast(`Máximo ${MAX} fotos por publicación.`, 'err'); return; }
      else elegidas.push(i);
      pintarFotos();
    });
    C.on(m, 'change', '[data-red-fb], [data-red-ig]', ajustar);
    texto.addEventListener('input', () => { borradores[id] = texto.value; ajustar(); });
    btnIA.onclick = () => escribir();
    // Al cambiar lo que se oculta, el texto anterior ya no sirve: se escribe de nuevo.
    C.on(m, 'change', '[data-red-ocultar], [data-red-zona]', () => {
      lugares[id] = lugar(); ajustar();
      if (info && info.claude) escribir(true);
      else if (ocultar.checked) C.toast('Revisa que el texto no diga el nombre del desarrollo.');
    });

    btn.onclick = async () => {
      if (btn.disabled) return;
      const datos = { propiedad: id, texto: texto.value.trim(), facebook: q('[data-red-fb]').checked, instagram: q('[data-red-ig]').checked, ...lugar() };
      const decir = (t) => { btn.querySelector('span').textContent = t; };
      publicando = true; ajustar();
      let res = null, fallo = '';
      try {
        const blobs = await C.fotosParaRedes(elegidas.map((i) => fotos[i]), (n) => decir(`Preparando foto ${n} de ${elegidas.length}…`));
        decir('Subiendo fotos…');
        datos.fotos = await Promise.all(blobs.map((b) => C.nube.subirFotoRedes(b)));
        decir('Publicando… (hasta 2 minutos)');
        res = await C.nube.redes('publicar', datos);
      } catch (err) {
        fallo = err.message === 'foto' ? 'No pude abrir una de las fotos. Quítala de la selección e inténtalo otra vez.'
          : /fetch|network|failed to send/i.test(err.message) ? 'Se cortó la conexión. Revisa la página antes de volver a intentar: puede que sí se haya publicado.' : err.message;
      }
      publicando = false;
      if (res && res.ok) {
        delete borradores[id];
        const prop = C.get('propiedades', id);
        if (prop) {
          const previo = prop.redes || {};
          C.update('propiedades', id, { redes: { fecha: new Date().toISOString(), pagina: res.pagina, fb: (res.facebook && res.facebook.url) || previo.fb || '', ig: (res.instagram && res.instagram.url) || previo.ig || '', ocultar: datos.ocultar, zona: datos.ocultar ? datos.zona : '' } });
          C.refresh();
        }
      }
      if (!vivo()) { // cerró la ventana mientras se publicaba
        if (res && res.ok) C.toast(`Publicada en ${res.pagina}.`); else C.toast(fallo || 'No se pudo publicar.', 'err');
        return;
      }
      if (!res) { decir('Publicar'); ajustar(); C.toast(fallo, 'err'); return; }
      resultado(res);
    };

    const resultado = (r) => {
      const linea = (nombre, x) => (!x ? '' : `<div class="redes-res ${x.ok ? 'ok' : 'mal'}">${C.icon(x.ok ? 'check' : 'alert', 18)}<div><b>${nombre}</b><div class="small">${x.ok
        ? `Publicada.${x.url ? ` <a href="${C.esc(x.url)}" target="_blank" rel="noopener">Ver publicación</a>` : ''}` : C.esc(x.error || 'No se pudo publicar.')}</div></div></div>`);
      const mal = [r.facebook, r.instagram].some((x) => x && !x.ok);
      m.querySelector('.modal-body').innerHTML = `<p style="margin:0 0 12px">Página: <b>${C.esc(r.pagina)}</b></p>${linea('Facebook', r.facebook)}${linea('Instagram', r.instagram)}${mal && r.ok ? '<p class="small muted" style="margin:12px 0 0">Para intentarlo de nuevo, vuelve a abrir esta ventana y deja marcada solo la que faltó.</p>' : ''}`;
      m.querySelector('.modal-foot').innerHTML = '<button class="btn btn-primary" data-close>Listo</button>';
    };

    if (borradores[id]) texto.value = borradores[id];
    pintarFotos();
    (async () => {
      try { info = await C.nube.redes('preparar', { propiedad: id }); }
      catch (err) { if (vivo()) q('[data-red-destino]').innerHTML = `<span style="color:#b91c1c">${C.esc(err.message)}</span>`; return; }
      if (!vivo()) return;
      q('[data-red-destino]').innerHTML = `Se publica en <b style="color:var(--ink, #0f172a)">${C.esc(info.pagina)}</b>${info.instagram ? ` y en Instagram <b style="color:var(--ink, #0f172a)">@${C.esc(info.instagram)}</b>` : ''}. Es una publicación normal, sin costo.${info.aviso ? `<div style="color:#b91c1c;margin-top:6px">${C.esc(info.aviso)} Puedes preparar el texto, pero todavía no publicar.</div>` : ''}`;
      const a = (info.anteriores || [])[0];
      if (a) {
        const links = [a.fb_url && `<a href="${C.esc(a.fb_url)}" target="_blank" rel="noopener">Facebook</a>`, a.ig_url && `<a href="${C.esc(a.ig_url)}" target="_blank" rel="noopener">Instagram</a>`].filter(Boolean).join(' · ');
        const caja = q('[data-red-antes]');
        caja.hidden = false; caja.className = 'redes-antes';
        caja.innerHTML = a.estado === 'publicando' ? 'Esta propiedad se está publicando en este momento. Espera a que termine.' : `Ya se publicó el ${C.fecha(a.creado)}. ${links}<br>Si publicas, saldrá otra vez.`;
        btn.querySelector('span').textContent = 'Publicar otra vez';
        // Si una red falló la vez pasada, se deja marcada solo esa.
        if (a.estado === 'parcial') { q('[data-red-fb]').checked = !a.fb_url; q('[data-red-ig]').checked = !a.ig_url; }
      }
      // En desarrollos se oculta de entrada; si ya se eligió algo para esta propiedad, se respeta.
      const antes = lugares[id], previa = p.redes || {};
      ocultar.checked = antes ? antes.ocultar : !!(info.desarrollo || previa.ocultar);
      zona.value = (antes && antes.zona) || p.zonaRedes || previa.zona || info.zona || '';
      ajustar();
      if (!texto.value.trim()) {
        if (info.claude) escribir();
        else C.toast('Falta conectar la inteligencia artificial. Mientras, puedes escribir el texto tú.', 'err');
      }
    })();
  };
})(window.CRM);
