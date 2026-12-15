/* Ficha técnica en PDF, igual al machote de Diego ("FT Solares Altanza 235.docx"):
   - Letra Calibri (o Carlito, que mide igual); títulos y etiquetas en turquesa #58ACB3, descripción en gris #595959,
     datos en negro, líneas punteadas #231F20.
   - Hoja 1: foto de 10.2 × 9.5 cm, nombre a 53 pt, descripción a 19 pt ("Etiqueta:" en negritas) y columna de datos a 12 pt.
   - Hojas siguientes: una foto por hoja, lo más grande que cabe (la de portada también).
   "Con datos": nombre y celular del asesor arriba (16 pt, negro) y el logo abajo a la derecha en cada hoja.
   "Sin datos": la pura ficha, sin asesor ni logo. En las dos se elige si lleva el precio.
   Calidad: las fotos JPG van tal cual al PDF (sin volver a comprimirlas); los textos se dibujan a 300 por pulgada. */
(function (C) {
  // Medidas en centímetros, como en Word. Hoja A4.
  const AN = 21, AL = 29.7, DPI = 300;
  const PX = DPI / 2.54; // pixeles por cm en el lienzo
  const cm = (v) => v * PX;
  const pt = (v) => (v * DPI) / 72; // tamaño de letra en pixeles del lienzo
  const LETRA = 'Calibri, Carlito, "Helvetica Neue", Arial, sans-serif';
  const TURQUESA = '#58ACB3', GRIS = '#595959', NEGRO = '#000000', LINEA = '#231F20';
  const LOGO = 'assets/app/marca-512.png';
  // Logo del pie (3.68 cm, abajo a la derecha, como en el machote).
  const LOGO_CM = 3.68, LOGO_X = 16.2, LOGO_Y = 25.8;

  /* ---------- Letra: Carlito de Google Fonts (mide igual que Calibri) ---------- */
  let letraLista = null;
  const cargarLetra = () => letraLista || (letraLista = (async () => {
    if (!document.querySelector('link[data-carlito]')) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.dataset.carlito = '1';
      l.href = 'https://fonts.googleapis.com/css2?family=Carlito:wght@400;700&display=swap';
      const cargo = new Promise((ok) => { l.onload = ok; l.onerror = ok; });
      document.head.appendChild(l);
      await Promise.race([cargo, new Promise((ok) => setTimeout(ok, 4000))]);
    }
    if (document.fonts && document.fonts.load) {
      await Promise.race([
        Promise.all(['400', '700'].map((w) => document.fonts.load(`${w} 40px Carlito`, 'Recámaras áéíóúñ'))).catch(() => {}),
        new Promise((ok) => setTimeout(ok, 4000)),
      ]);
    }
  })());

  const fuente = (ctx, tam, negrita) => { ctx.font = `${negrita ? 700 : 400} ${pt(tam)}px ${LETRA}`; };

  /* ---------- Fotos: se bajan tal cual; si no son JPG comunes se convierten sin bajar calidad ---------- */
  // Lee del JPG su tamaño, canales y la orientación de la cámara (EXIF).
  const leerJPG = (b) => {
    if (b[0] !== 0xff || b[1] !== 0xd8) return null;
    let i = 2, info = null, orient = 1;
    while (i + 4 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      const len = (b[i + 2] << 8) | b[i + 3];
      if (m === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
        const t = i + 10, le = b[t] === 0x49;
        const u16 = (o) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
        const u32 = (o) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0);
        const ifd = t + u32(t + 4), n = u16(ifd);
        for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (u16(e) === 0x0112) orient = u16(e + 8); }
      }
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(m)) {
        info = { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], comp: b[i + 9] };
        break;
      }
      i += 2 + len;
    }
    return info && { ...info, orient };
  };

  const aJPG = (canvas, q) => new Promise((ok, mal) => canvas.toBlob(async (b) => {
    if (!b) return mal(new Error('jpeg'));
    ok({ bytes: new Uint8Array(await b.arrayBuffer()), w: canvas.width, h: canvas.height, gris: false });
  }, 'image/jpeg', q));

  // Devuelve { bytes, w, h, gris } listo para el PDF.
  const bajarFoto = async (url) => {
    let r = await fetch(url, { mode: 'cors' }).catch(() => null);
    if (!r || !r.ok) r = await fetch(url + (url.includes('?') ? '&' : '?') + 'ficha=' + Date.now(), { mode: 'cors' });
    if (!r.ok) throw new Error('foto');
    const blob = await r.blob();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const j = leerJPG(bytes);
    if (j && (j.comp === 3 || j.comp === 1) && j.orient === 1) return { bytes, w: j.w, h: j.h, gris: j.comp === 1 };
    // PNG, foto girada por la cámara o CMYK: se dibuja derecha y se guarda como JPG en calidad muy alta.
    const bmp = await createImageBitmap(blob);
    const s = Math.min(1, 4000 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    if (bmp.close) bmp.close();
    return aJPG(c, 0.95);
  };

  const cargarImagen = (src) => new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => ok(img); img.onerror = () => mal(new Error('img')); img.src = src;
  });

  /* ---------- Texto ---------- */
  // Parte un texto con partes en negritas en renglones que quepan en "ancho" (pixeles).
  const renglones = (ctx, partes, tam, ancho) => {
    const palabras = [];
    partes.forEach((p) => String(p.t).split(/(\s+)/).forEach((w) => { if (w) palabras.push({ t: w, b: !!p.b }); }));
    const lineas = [];
    let linea = [], x = 0;
    for (const w of palabras) {
      fuente(ctx, tam, w.b);
      const esp = /^\s+$/.test(w.t);
      const wd = ctx.measureText(esp ? ' ' : w.t).width;
      if (esp) { if (linea.length) { linea.push({ t: ' ', b: w.b, w: wd }); x += wd; } continue; }
      if (x + wd > ancho && linea.length) {
        while (linea.length && linea[linea.length - 1].t === ' ') x -= linea.pop().w;
        lineas.push(linea); linea = []; x = 0;
      }
      linea.push({ t: w.t, b: w.b, w: wd }); x += wd;
    }
    if (linea.length) lineas.push(linea);
    return lineas;
  };
  const pintarRenglon = (ctx, linea, tam, x, y, centrar, ancho) => {
    let total = 0; linea.forEach((w) => { total += w.w; });
    let cx = centrar ? x + (ancho - total) / 2 : x;
    linea.forEach((w) => { fuente(ctx, tam, w.b); ctx.fillText(w.t, cx, y); cx += w.w; });
  };

  const telefonoFicha = (t) => {
    const d = C.telMx(t);
    return d.length === 10 ? `${d.slice(0, 2)}.${d.slice(2, 6)}.${d.slice(6)}` : String(t || '');
  };

  // Párrafos de la descripción, como en el machote: "Etiqueta:" en negritas y lo demás normal;
  // un renglón sin etiqueta (por ejemplo "Casa de 2 niveles.") va todo en negritas.
  const parrafos = (txt) => String(txt || '').split(/\r?\n/).map((l) => l.trim())
    .filter((l) => l && !/^tomado de la página web/i.test(l))
    .map((l) => {
      const m = l.match(/^([^:]{1,40}:)(\s*.*)$/);
      return m ? [{ t: m[1], b: true }, { t: m[2] }] : [{ t: l, b: true }];
    });

  const amenidadesDe = (txt) => {
    const l = String(txt || '').split(/\r?\n/).find((x) => /^\s*amenidades\s*:/i.test(x));
    return l ? l.replace(/^\s*amenidades\s*:/i, '').split(/,|;/).map((a) => a.trim().replace(/\.$/, '')).filter(Boolean) : [];
  };

  const banos = (p) => {
    const completos = Math.floor(Number(p.banos) || 0);
    const medios = p.mediosBanos != null ? Number(p.mediosBanos) || 0 : (Number(p.banos) || 0) - completos >= 0.5 ? 1 : 0;
    if (!completos && !medios) return '';
    return medios ? `${completos || 0} y ${medios} medio${medios === 1 ? '' : 's'}` : String(completos);
  };
  const m2 = (n) => (n ? `${Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 })} m2` : '');
  const m2r = (p, k) => C.m2Rango(p, k).replace('m²', 'm2'); // desarrollos: "103.91 a 128.11 m2"

  /* ---------- Hojas (capa de textos a 300 por pulgada) ---------- */
  const lienzo = () => {
    const c = document.createElement('canvas');
    c.width = Math.round(cm(AN)); c.height = Math.round(cm(AL));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.textBaseline = 'alphabetic';
    return { c, ctx };
  };

  // Encabezado (nombre y celular, 16 pt negro en negritas) y logo del pie. Devuelve dónde empieza el cuerpo.
  const marcar = (ctx, d) => {
    if (!d.conDatos) return { arriba: 1.27, logo: false };
    ctx.fillStyle = NEGRO;
    fuente(ctx, 16, true);
    const linea = [d.asesor, d.celular].filter(Boolean).join('      ');
    ctx.fillText(linea, cm(1.27), cm(1.85));
    if (d.logo) ctx.drawImage(d.logo, cm(LOGO_X), cm(LOGO_Y), cm(LOGO_CM), cm(LOGO_CM));
    return { arriba: 2.55, logo: !!d.logo };
  };

  // Hoja 1. Devuelve el lienzo y dónde va la foto de portada (en cm).
  const portada = (d) => {
    const { c, ctx } = lienzo();
    const z = marcar(ctx, d);
    const p = d.p;
    const IZQ = 1.3, ANCHO_IZQ = 13.95; // columna izquierda (foto, nombre y descripción)
    const DER = 15.97, ANCHO_DER = 3.56; // columna de datos
    const foto = { x: IZQ, y: z.arriba, w: 10.2, h: 9.5 };
    if (!d.portada) { ctx.fillStyle = '#f1f5f9'; ctx.fillRect(cm(foto.x), cm(foto.y), cm(foto.w), cm(foto.h)); }

    // Nombre: 53 pt turquesa en negritas; si no cabe en un renglón, se achica (y hasta 2 renglones).
    let tam = 53, tl;
    for (; tam >= 30; tam -= 2) { tl = renglones(ctx, [{ t: p.titulo || 'Propiedad', b: true }], tam, cm(ANCHO_IZQ)); if (tl.length === 1) break; }
    if (tl.length > 2) tl = tl.slice(0, 2);
    ctx.fillStyle = TURQUESA;
    let y = foto.y + foto.h + 1.06 + (tam * 0.75) / 28.35 * 0.92;
    tl.forEach((l, i) => { if (i) y += (tam * 0.92) / 28.35; pintarRenglon(ctx, l, tam, cm(IZQ), cm(y)); });

    // Descripción: 19 pt gris; si no cabe hasta abajo, se achica.
    const pars = parrafos(p.descripcion);
    // Precio (si se eligió): más grande que la descripción; la cantidad en negritas y resaltada en amarillo.
    if (d.conPrecio && (Number(p.precio) > 0 || C.hasta(p, 'precio'))) {
      // En desarrollos va "Desde … hasta …"; si no cabe en el renglón, se achica.
      const etiqueta = 'Precio: ', cantidad = `${C.precioTxt(p, true)} MXN`, extra = p.operacion === 'Renta' ? ' al mes' : '';
      let TP = 26;
      for (; TP > 14; TP -= 1) { fuente(ctx, TP, true); if (ctx.measureText(etiqueta + cantidad + extra).width + pt(8) <= cm(ANCHO_IZQ)) break; }
      const base = y + 0.5 + TP / 28.35;
      fuente(ctx, TP, true);
      const x1 = cm(IZQ) + ctx.measureText(etiqueta).width, w1 = ctx.measureText(cantidad).width;
      ctx.fillStyle = '#FFFF00'; // marcatextos
      ctx.fillRect(x1 - pt(2), cm(base) - pt(TP * 0.82), w1 + pt(4), pt(TP * 1.08));
      ctx.fillStyle = GRIS; ctx.fillText(etiqueta, cm(IZQ), cm(base));
      ctx.fillStyle = NEGRO; ctx.fillText(cantidad, x1, cm(base));
      if (extra) { ctx.fillStyle = GRIS; ctx.fillText(extra, x1 + w1 + pt(4), cm(base)); }
      y = base + 0.1;
    }
    const inicio = y + 0.35, limite = AL - 1.0;
    const medir = (s) => {
      const bl = pars.map((pa) => renglones(ctx, pa, s, cm(ANCHO_IZQ)));
      const paso = (s * 1.22) / 28.35, sep = (s * 0.6) / 28.35;
      let alto = 0; bl.forEach((r) => { alto += sep + r.length * paso; });
      return { bl, paso, sep, alto };
    };
    let s = 19, m;
    for (; s >= 10; s -= 0.5) { m = medir(s); if (inicio + m.alto <= limite) break; }
    ctx.fillStyle = GRIS;
    y = inicio;
    for (const r of m.bl) {
      y += m.sep;
      for (const l of r) { if (y + m.paso > limite + 0.3) break; y += m.paso; pintarRenglon(ctx, l, s, cm(IZQ), cm(y - m.paso * 0.2)); }
    }

    // Columna de datos (12 pt): etiqueta turquesa, dato negro, entre líneas punteadas.
    const datos = [
      ['Recámaras', C.rango(p, 'recamaras')],
      ...(p.desarrollo ? [['Baños', C.rango(p, 'banos')], ['Medios baños', C.rango(p, 'mediosBanos')]] : [['Baños', banos(p)]]),
      ['Estacionamientos', C.rango(p, 'estacionamientos')],
      ['Construcción', p.desarrollo ? m2r(p, 'm2Construccion') : m2(p.m2Construccion)],
      ['Terreno', [p.desarrollo ? m2r(p, 'm2Terreno') : m2(p.m2Terreno), p.medidasTerreno || ''].filter(Boolean).join('\n')],
      ['Antigüedad', p.antiguedad || ''],
    ].filter((x) => x[1]);
    const amen = amenidadesDe(p.descripcion);
    const fin = z.logo ? LOGO_Y - 0.3 : AL - 1.0;
    const T = 12, PASO = 0.63;
    let yy = z.arriba;
    const punteada = (yl) => {
      ctx.save(); ctx.strokeStyle = LINEA; ctx.lineWidth = pt(1); ctx.setLineDash([pt(3), pt(2)]);
      ctx.beginPath(); ctx.moveTo(cm(DER), cm(yl)); ctx.lineTo(cm(DER + ANCHO_DER), cm(yl)); ctx.stroke(); ctx.restore();
    };
    const texto = (t, color) => {
      const ls = [];
      String(t).split('\n').forEach((parte) => renglones(ctx, [{ t: parte, b: true }], T, cm(ANCHO_DER)).forEach((l) => ls.push({ l, color })));
      return ls;
    };
    const fila = (lineas) => {
      const h = 0.55 + (lineas.length - 1) * PASO + 0.59;
      if (yy + h > fin) return false;
      let ly = yy + 0.55;
      lineas.forEach((x, i) => { if (i) ly += PASO; ctx.fillStyle = x.color; pintarRenglon(ctx, x.l, T, cm(DER), cm(ly), true, cm(ANCHO_DER)); });
      yy += h; punteada(yy);
      return true;
    };
    punteada(yy);
    let cabe = true;
    for (const [k, v] of datos) if (!(cabe = fila([...texto(k, TURQUESA), ...texto(v, NEGRO)]))) break;
    if (cabe && amen.length) {
      // Como en el machote: "Amenidades" con la primera, y luego de dos en dos.
      const grupos = [[amen[0]]];
      for (let i = 1; i < amen.length; i += 2) grupos.push(amen.slice(i, i + 2));
      grupos.every((g, i) => fila([...(i === 0 ? texto('Amenidades', TURQUESA) : []), ...g.flatMap((a) => texto(a, NEGRO))]));
    }
    return { c, foto };
  };

  // Hojas de fotos: una por hoja, lo más grande que cabe (sin tapar el encabezado ni el logo).
  const zonaFotos = (d) => (d.conDatos
    ? { x: 1.27, y: 2.55, w: AN - 2.54, h: (d.logo ? LOGO_Y - 0.3 : AL - 1.27) - 2.55 }
    : { x: 1.27, y: 1.27, w: AN - 2.54, h: AL - 2.54 });

  /* ---------- PDF ---------- */
  const textoPDF = (t) => '<FEFF' + [...String(t)].map((ch) => {
    const u = ch.codePointAt(0);
    if (u > 0xffff) { const v = u - 0x10000; return ((0xd800 + (v >> 10)).toString(16) + (0xdc00 + (v & 0x3ff)).toString(16)).toUpperCase(); }
    return u.toString(16).padStart(4, '0').toUpperCase();
  }).join('') + '>';

  // hojas: [[{ img, x, y, w, h, recorte }]] en cm desde arriba a la izquierda; img se puede repetir entre hojas.
  const armarPDF = (hojas, titulo) => {
    const enc = new TextEncoder();
    const partes = [];
    let largo = 0;
    const offs = [];
    const add = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; partes.push(b); largo += b.length; };
    const K = 72 / 2.54, PW = AN * K, PH = AL * K;
    const f = (n) => (Math.round(n * 1000) / 1000).toString();
    // Números de objeto: 1 catálogo, 2 páginas, luego imágenes (una vez cada una), luego cada hoja y su contenido.
    const imgs = [];
    hojas.forEach((h) => h.forEach((it) => { if (!imgs.includes(it.img)) imgs.push(it.img); }));
    const numImg = new Map(imgs.map((im, i) => [im, 3 + i]));
    const base = 3 + imgs.length;
    const obj = (num, cuerpo) => { offs[num] = largo; add(`${num} 0 obj\n`); cuerpo(); add('\nendobj\n'); };
    add('%PDF-1.4\n%âãÏÓ\n');
    obj(1, () => add('<< /Type /Catalog /Pages 2 0 R >>'));
    obj(2, () => add(`<< /Type /Pages /Kids [${hojas.map((_, i) => `${base + i * 2} 0 R`).join(' ')}] /Count ${hojas.length} >>`));
    imgs.forEach((im) => obj(numImg.get(im), () => {
      add(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /${im.gris ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`);
      add(im.bytes); add('\nendstream');
    }));
    hojas.forEach((h, i) => {
      const pg = base + i * 2;
      const usadas = [...new Set(h.map((it) => it.img))];
      let cs = '';
      h.forEach((it) => {
        const X = it.x * K, Y = PH - (it.y + it.h) * K, Wd = it.w * K, Ht = it.h * K;
        cs += 'q ';
        if (it.recorte) { const r = it.recorte; cs += `${f(r.x * K)} ${f(PH - (r.y + r.h) * K)} ${f(r.w * K)} ${f(r.h * K)} re W n `; }
        cs += `${f(Wd)} 0 0 ${f(Ht)} ${f(X)} ${f(Y)} cm /Im${numImg.get(it.img)} Do Q\n`;
      });
      obj(pg, () => add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(PW)} ${f(PH)}] /Resources << /XObject << ${usadas.map((im) => `/Im${numImg.get(im)} ${numImg.get(im)} 0 R`).join(' ')} >> >> /Contents ${pg + 1} 0 R >>`));
      obj(pg + 1, () => add(`<< /Length ${enc.encode(cs).length} >>\nstream\n${cs}\nendstream`));
    });
    const info = base + hojas.length * 2;
    obj(info, () => add(`<< /Title ${textoPDF(titulo)} /Producer (${C.marcaHdez() ? 'CRM Hernandez Inmobiliaria' : 'CRMy Inmobiliario'}) >>`));
    const xref = largo;
    let tabla = `xref\n0 ${info + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= info; i++) tabla += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    add(tabla);
    add(`trailer\n<< /Size ${info + 1} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(partes, { type: 'application/pdf' });
  };

  // Coloca una foto dentro de un recuadro: completa (contain) o cubriéndolo y recortada (cover).
  const colocar = (img, z, cubrir) => {
    const r = cubrir ? Math.max(z.w / img.w, z.h / img.h) : Math.min(z.w / img.w, z.h / img.h);
    const w = img.w * r, h = img.h * r;
    return { img, x: z.x + (z.w - w) / 2, y: z.y + (cubrir ? (z.h - h) / 2 : 0), w, h, recorte: cubrir ? z : null };
  };

  /* ---------- Lo que usa la ficha de la propiedad ---------- */
  // Arma el PDF. conDatos: nombre y celular del asesor + logo. conPrecio: agrega el precio. avance(n, total) informa las fotos.
  C.fichaTecnicaPDF = async (p, { conDatos = true, conPrecio = false, avance } = {}) => {
    const letra = cargarLetra();
    const urls = (p.fotos || []).map(C.fotoURL).filter(Boolean);
    const fotos = [];
    let hechas = 0;
    // Se bajan de 3 en 3 y en orden; una foto que no carga se salta.
    for (let i = 0; i < urls.length; i += 3) {
      const lote = await Promise.all(urls.slice(i, i + 3).map((u) => bajarFoto(u).catch(() => null)));
      lote.forEach((im) => { if (im) fotos.push(im); });
      hechas += lote.length; if (avance) avance(hechas, urls.length);
    }
    if (avance) avance(-1);
    const d = {
      p, conDatos, conPrecio, portada: fotos[0] || null,
      asesor: C.miNombre() || '',
      celular: telefonoFicha((C.nube && C.nube.celular) || C.db.settings.telefono || ''),
      logo: !conDatos || C.sinMarca() ? null
        : C.esCliente() ? (C.logoCliente() ? await cargarImagen(C.logoCliente()).catch(() => null) : null)
        : await cargarImagen(LOGO).catch(() => null),
    };
    await letra;
    // Hoja 1: capa de textos y encima la foto de portada (recortada a 10.2 × 9.5 cm).
    const h1 = portada(d);
    const capa1 = await aJPG(h1.c, 0.92);
    const hojas = [[{ img: capa1, x: 0, y: 0, w: AN, h: AL }, ...(d.portada ? [colocar(d.portada, h1.foto, true)] : [])]];
    // Hojas de fotos: la capa con encabezado y logo es la misma para todas.
    let capaFotos = null;
    if (conDatos) { const { c, ctx } = lienzo(); marcar(ctx, d); capaFotos = await aJPG(c, 0.92); }
    const zona = zonaFotos(d);
    // Todas las fotos en grande, empezando por la de portada (que en la hoja 1 sale chica).
    fotos.forEach((im) => {
      const pos = colocar(im, zona, false);
      pos.y = zona.y + (zona.h - pos.h) / 2; // centrada
      hojas.push([...(capaFotos ? [{ img: capaFotos, x: 0, y: 0, w: AN, h: AL }] : []), pos]);
    });
    return { blob: armarPDF(hojas, `Ficha técnica · ${p.titulo || ''}`), faltaron: urls.length - fotos.length };
  };

  const nombreArchivo = (p, conDatos) =>
    `Ficha técnica ${String(p.titulo || 'propiedad').replace(/[\\/:*?"<>|]+/g, ' ').trim()}${conDatos ? '' : ' (sin datos)'}.pdf`;

  // Ventana: elegir con o sin datos → se prepara → Descargar (y Compartir en el celular).
  // La casilla "Incluir el precio" recuerda lo último que se eligió en este equipo.
  const precioAntes = () => { try { return !!localStorage.getItem('crm-ficha-precio'); } catch (e) { return false; } };
  C.fichaTecnica = (p) => {
    const conMarca = !C.sinMarca();
    const m = C.modal({
      title: 'Ficha técnica en PDF', size: 'sm',
      body: `<p class="muted small" style="margin:0 0 12px">Hoja con foto, descripción y datos, y después una hoja por foto.</p>
        <div class="stack" style="display:grid;gap:8px" data-opciones>
          <label class="row" style="gap:8px;margin-bottom:4px;cursor:pointer"><input type="checkbox" data-precio style="width:18px;height:18px"${precioAntes() ? ' checked' : ''}><span>Incluir el precio <span class="muted small">(${C.esc(C.precioTxt(p))})</span></span></label>
          <button class="btn" data-con style="justify-content:flex-start;height:auto;padding:12px;text-align:left">${C.icon('users', 18)}<span><b>Con mis datos${conMarca ? ' y logo' : ''}</b><br><span class="small muted">${C.esc(C.miNombre() || '')}${conMarca ? ' · logo de la inmobiliaria' : ''}</span></span></button>
          <button class="btn" data-sin style="justify-content:flex-start;height:auto;padding:12px;text-align:left">${C.icon('file', 18)}<span><b>Sin datos ni logo</b><br><span class="small muted">La pura ficha técnica</span></span></button>
        </div><div data-estado></div>`,
      onMount: (w) => {
        const ir = async (conDatos) => {
          const conPrecio = !!w.querySelector('[data-precio]').checked;
          try { localStorage.setItem('crm-ficha-precio', conPrecio ? '1' : ''); } catch (e) { /* sin almacenamiento */ }
          w.querySelector('[data-opciones]').hidden = true;
          const est = w.querySelector('[data-estado]');
          est.innerHTML = '<p class="muted"><span class="spinner"></span><span data-txt>Preparando la ficha…</span></p>';
          try {
            const { blob, faltaron } = await C.fichaTecnicaPDF(p, {
              conDatos, conPrecio, avance: (n, t) => { const x = est.querySelector('[data-txt]'); if (x) x.textContent = n < 0 ? 'Armando el PDF…' : `Cargando fotos ${n} de ${t}…`; },
            });
            if (C._modal !== w) return; // la cerraron mientras se preparaba
            const nombre = nombreArchivo(p, conDatos);
            const archivo = new File([blob], nombre, { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            let compartir = false; // en celular y en computadora (Chrome, Safari, Edge); si el navegador no puede, solo se descarga
            try { compartir = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [archivo] })); } catch (e) { /* no se puede */ }
            est.innerHTML = `<p style="margin:0 0 12px">Tu ficha está lista (${C.tamano ? C.tamano(blob.size) : Math.round(blob.size / 1024) + ' KB'}).${faltaron ? ` <span class="muted small">No se pudieron cargar ${faltaron} foto${faltaron === 1 ? '' : 's'}.</span>` : ''}</p>
              <div class="row" style="gap:8px;flex-wrap:wrap">
                <a class="btn btn-primary" href="${url}" download="${C.esc(nombre)}" data-bajar>${C.icon('download', 16)}Descargar PDF</a>
                <button class="btn" data-wa style="background:#25D366;border-color:#25D366;color:#fff">${C.icon('chat', 16)}WhatsApp Business</button>
                ${compartir ? `<button class="btn" data-compartir>${C.icon('upload', 16)}Compartir</button>` : ''}
              </div><div data-wa-ayuda></div>${compartir ? '' : '<p class="muted small" style="margin:10px 0 0">Este navegador no permite compartir directo: descárgala y adjúntala en WhatsApp o en el correo.</p>'}`;
            // WhatsApp Business: en el celular abre el menú de compartir (ahí sale WhatsApp Business y el PDF va adjunto).
            // En la computadora no hay forma de adjuntar desde una página: se guarda el PDF en Descargas y se abre
            // la app de WhatsApp (con liga a WhatsApp Web por si no se abre) para arrastrarlo al chat.
            const celular = matchMedia('(pointer: coarse)').matches;
            C.on(w, 'click', '[data-wa]', async () => {
              if (celular && compartir) {
                try { await navigator.share({ files: [archivo], title: nombre }); } catch (e) { /* canceló */ }
                return;
              }
              const a = document.createElement('a');
              a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
              setTimeout(() => { location.href = 'whatsapp://send?text=' + encodeURIComponent(nombre.replace(/\.pdf$/, '')); }, 400);
              const ayuda = w.querySelector('[data-wa-ayuda]');
              if (ayuda) ayuda.innerHTML = `<p class="small" style="margin:12px 0 0;padding:10px;border-radius:8px;background:#e9fbe9">La ficha se guardó en <b>Descargas</b>. En WhatsApp elige el chat y <b>arrastra el archivo</b> «${C.esc(nombre)}» (o usa el clip 📎). ¿No se abrió? <a href="https://web.whatsapp.com/" target="_blank" rel="noopener">Abrir WhatsApp Web</a>.<br><span class="muted">Para que sea tu número de WhatsApp Business, la app de WhatsApp de la Mac debe estar vinculada a ese número.</span></p>`;
            });
            C.on(w, 'click', '[data-compartir]', async () => {
              try { await navigator.share({ files: [archivo], title: nombre }); } catch (e) {
                if (e && e.name !== 'AbortError') C.toast('No se pudo compartir desde aquí. Descárgala y adjúntala.', 'err');
              }
            });
          } catch (err) {
            console.error(err);
            est.innerHTML = '<p>No se pudo preparar la ficha. Revisa tu conexión e intenta de nuevo.</p>';
          }
        };
        C.on(w, 'click', '[data-con]', () => ir(true));
        C.on(w, 'click', '[data-sin]', () => ir(false));
      },
    });
    return m;
  };
})(window.CRM);
