/* Contrato de exclusividad, igual al machote de Diego
   ("Machote CONTRATO DE EXCLUSIVIDAD HERNANDEZ INMOBILIARIA.docx").
   - Se llena solo con los datos de la propiedad (propietario, asesor, domicilio, precio, comisión…).
   - Todo se puede cambiar: primero los datos y, si hace falta, el texto completo ("Modificar texto").
   - Sale en Word (.docx, armado sobre el machote original: mismo logo, títulos, letra Tahoma y firmas)
     y se puede imprimir o guardar en PDF.
   - Lo que se cambió queda guardado en la propiedad para la próxima vez. */
(function (C) {
  const PLANTILLA = 'assets/contratos/exclusiva-plantilla.docx';
  const LOGO = 'assets/contratos/logo-exclusiva.png';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  /* Texto del machote: {dato} se llena solo y **texto** va en negritas (como en el Word). */
  C.CONTRATO_EXCLUSIVA = [
    'Por este medio yo **S. {propietario}** quien suscribo y en lo sucesivo **"EL PROPIETARIO"** contrato los servicios del **S. {mediador}** en lo sucesivo **"EL MEDIADOR"** por el período de **{plazo} meses**, contados a partir de la fecha en que se emite este contrato de la {operacion} de su **{tipo}**, para asistirme e intermediar en la {operacion} del inmueble que a continuación se describe:',
    '',
    '**Descripción y ubicación del inmueble:**',
    '**{domicilio}**',
    'Cuenta predial: **{cuenta_predial}**',
    'Clave catastral: **{clave_catastral}**',
    '',
    '**El suscrito** manifiesta ser único y legítimo dueño del inmueble antes mencionado, y está de acuerdo en que se promueva para su “{Operacion}” por la cantidad de **{precio}** o la que se acuerde por todas las partes “Vendedor, comprador y asesor” en la negociación.',
    '',
    '**Por la prestación de sus servicios** cubriré a **"EL MEDIADOR"** {momento_comision}, la siguiente comisión; será del **{comision}%** {base_comision}**.**',
    '',
    '**La forma del pago** será {forma_pago}.',
    '',
    '**En caso de morosidad** del pago de la comisión, después del tercer día, el suscrito, conviene en pagar a **"EL MEDIADOR"** intereses por la cantidad de {penalizacion} MXN pesos diarios, como penalización, además de cubrir la suma comisionable.',
    '',
    '**El presente** contrato será automáticamente renovado por las partes por un plazo de {plazo} meses, y así sucesivamente, hasta que **"EL PROPIETARIO"** del inmueble indique a **"EL MEDIADOR"** la no renovación del mismo, mediante aviso por escrito dado con cinco días de anticipación, antes de terminar el plazo.',
    '',
    'La obligación del pago de la comisión subsistirá por el plazo de {plazo} meses terminado la vigencia del convenio, solamente para los prospectos registrados en el periodo de vigencia del mismo.',
    '',
    '**"LOS PROPIETARIOS"** se compromete a presentar y tener en regla toda la documentación necesaria para llevar a cabo la operación de {operacion}. En caso de que le faltase algún documento, será su responsabilidad gestionarlo. Si requiere que **"EL MEDIADOR"** realice los trámites, estos llevarán un costo adicional que deberá ser cubierto por el propietario en el instante.',
    '',
    '',
    '**Competencia y jurisdicción**',
    'En caso de controversia con motivo de la interpretación, ejecución y cumplimiento del presente contrato, las partes se someten expresamente a la jurisdicción y competencia de los tribunales ubicados en la ciudad de Zapopan, Jalisco, renunciando expresamente al fuero que pudiera corresponderles por razón de sus domicilios presentes o futuros.',
    '',
    'Leído que fue por las partes el presente, manifestando que están debidamente enteradas de su contenido y alcance legal, lo ratifican y firman al calce de conformidad por duplicado, en la ciudad de {ciudad_firma} a los **{dia}** días del mes de **{mes}** del año **{anio}**.',
  ].join('\n');

  const esRenta = (op) => /renta/i.test(op || '');
  const porOperacion = (op) => esRenta(op)
    ? { momento: 'a la firma del contrato privado de arrendamiento', base: 'de un mes de renta', forma: 'el 100% a la firma del contrato de arrendamiento' }
    : { momento: 'a la firma del contrato privado de compraventa', base: 'del valor final del inmueble', forma: 'el 100% a la firma de la escritura' };

  // Nombre del asesor que la opcionó (al propietario se le muestra el nombre del perfil, no "… Admin").
  const nombreMediador = (p) => {
    const m = p.opciono && C.equipo().find((e) => e.user_id === p.opciono);
    if (m && m.rol !== 'admin') return m.nombre || '';
    if (p.opciono && !m && p.opciono !== C.miId()) return C.nombreAsesor(p.opciono) || '';
    return C.db.settings.nombre || C.miNombre() || '';
  };

  /* Datos con los que se llena el machote (lo guardado en la propiedad tiene prioridad). */
  const datosIniciales = (p) => {
    const op = esRenta(p.operacion) ? 'Renta' : 'Venta';
    const x = porOperacion(op);
    const base = {
      propietario: p.propietario || '', mediador: nombreMediador(p), plazo: 3, tipo: (p.tipo || 'Casa').toLowerCase(), operacion: op,
      domicilio: [p.direccion, p.colonia, p.ciudad].filter(Boolean).join(', '), cuenta_predial: p.cuentaPredial || '', clave_catastral: p.claveCatastral || '',
      precio: Number(p.precio) || null, comision: p.comision ?? 5, momento_comision: x.momento, base_comision: x.base, forma_pago: x.forma,
      penalizacion: 500, ciudad_firma: 'Zapopan, Jalisco', fecha: C.hoy(),
    };
    const g = (p.contratoExclusiva && p.contratoExclusiva.datos) || {};
    return Object.assign(base, g, { fecha: g.fecha || base.fecha });
  };

  const FALTA = '________________';
  const pesos = (n) => (n ? `${C.money2(n)} MXN (${C.numeroALetras(n)})` : FALTA);
  const valores = (d) => {
    const f = C.toDate(d.fecha || C.hoy());
    const op = (d.operacion || 'Venta');
    return {
      propietario: d.propietario || FALTA, mediador: d.mediador || FALTA, plazo: d.plazo || 3, tipo: d.tipo || 'inmueble',
      operacion: op.toLowerCase(), Operacion: op, domicilio: d.domicilio || FALTA, cuenta_predial: d.cuenta_predial || FALTA,
      clave_catastral: d.clave_catastral || FALTA, precio: pesos(Number(d.precio) || 0), comision: d.comision ?? FALTA,
      momento_comision: d.momento_comision || '', base_comision: d.base_comision || '', forma_pago: d.forma_pago || FALTA,
      penalizacion: C.money2(Number(d.penalizacion) || 0), ciudad_firma: d.ciudad_firma || 'Zapopan, Jalisco',
      dia: f.getDate(), mes: MESES[f.getMonth()], anio: f.getFullYear(),
    };
  };
  const llenar = (texto, d) => { const v = valores(d); return texto.replace(/\{(\w+)\}/g, (t, k) => (k in v ? String(v[k]) : t)); };

  /* Renglones del texto → párrafos con partes en negritas. Dos renglones van a doble espacio, como en el machote. */
  const partes = (linea) => linea.split(/(\*\*[\s\S]*?\*\*)/).filter((s) => s !== '').map((s) => (s.startsWith('**') && s.endsWith('**') && s.length >= 4 ? { b: true, t: s.slice(2, -2) } : { b: false, t: s }));
  const parrafos = (texto) => {
    const L = String(texto || '').replace(/\r/g, '').split('\n');
    return L.map((linea, i) => {
      const limpio = (s) => (s || '').replace(/\*\*/g, '').trim();
      const doble = /^cuenta predial/i.test(limpio(linea)) || /^descripción y ubicación/i.test(limpio(L[i - 1]));
      return { doble, partes: partes(linea) };
    });
  };

  /* ---------- Vista previa / impresión (A4, Tahoma 12, como el Word) ---------- */
  const htmlContrato = (texto, titulo) => {
    // Un cliente del CRM: su logo (si lo subió) y el nombre de su inmobiliaria, nunca los de Hernández.
    const logo = C.esCliente() ? C.logoCliente() : new URL(LOGO, location.href).href;
    const marca = C.esCliente() ? C.esc((C.empresa() || '').toUpperCase()) : 'HERNÁNDEZ INMOBILIARIA';
    const cuerpo = parrafos(texto).map((p) => {
      const html = p.partes.map((x) => (x.b ? `<b>${C.esc(x.t)}</b>` : C.esc(x.t))).join('');
      return `<p${p.doble ? ' class="doble"' : ''}>${html || '&nbsp;'}</p>`;
    }).join('');
    const firma = (quien) => `<td><div class="hueco"></div><b>___________________________<br>“NOMBRE Y FIRMA”<br><br>${quien}</b></td>`;
    return `<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><title>${C.esc(titulo)}</title><style>
      @page{size:A4;margin:2cm 2cm 1.5cm;@bottom-right{content:"Página " counter(page) " de " counter(pages);font:9pt Tahoma,Verdana,sans-serif}}
      *{box-sizing:border-box}
      html{background:#e5e7eb}
      body{font:12pt/1.21 Tahoma,Verdana,"Segoe UI",sans-serif;color:#000;background:#fff;width:21cm;min-height:29.7cm;margin:12px auto;padding:2cm 2cm 1cm;box-shadow:0 1px 6px rgba(0,0,0,.15)}
      .cab{display:flex;align-items:flex-start;border-bottom:1.5pt solid #000;padding-bottom:4px;margin-bottom:16pt}
      .cab img{width:3.51cm;height:3.51cm;margin-top:.15cm}
      .cab div{flex:1;text-align:right;font-weight:700;font-size:22pt;line-height:1.21;padding-top:1.9cm}
      p{margin:0;text-align:justify} p.doble{line-height:2.42}
      table{width:100%;border-collapse:collapse;margin-top:44pt;break-inside:avoid}
      td{width:50%;border:.5pt solid #000;text-align:center;vertical-align:bottom;padding:0 6px 6px;font-size:12pt}
      .hueco{height:150pt}
      @media print{html{background:none}body{width:auto;min-height:0;margin:0;padding:0;box-shadow:none}}
    </style></head><body>
      <div class="cab">${logo ? `<img src="${logo}" alt="">` : ''}<div${logo ? '' : ' style="padding-top:0"'}>CONTRATO DE EXCLUSIVIDAD${marca ? `<br>${marca}` : ''}</div></div>
      ${cuerpo}
      <table><tr>${firma('EL PROPIETARIO')}${firma('EL MEDIADOR')}</tr></table>
    </body></html>`;
  };

  /* ---------- Word (.docx) sobre el machote original ---------- */
  const xmlEsc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const RF = '<w:rFonts w:ascii="Tahoma" w:hAnsi="Tahoma" w:cs="Tahoma"/>';
  const xmlCuerpo = (texto) => parrafos(texto).map((p) => {
    const ppr = `<w:pPr>${p.doble ? '<w:spacing w:line="480" w:lineRule="auto"/>' : ''}<w:jc w:val="both"/><w:rPr>${RF}</w:rPr></w:pPr>`;
    const runs = p.partes.map((x) => `<w:r><w:rPr>${RF}${x.b ? '<w:b/><w:bCs/>' : ''}</w:rPr><w:t xml:space="preserve">${xmlEsc(x.t)}</w:t></w:r>`).join('');
    return `<w:p>${ppr}${runs}</w:p>`;
  }).join('');

  // ZIP sin compresión (es lo que necesita un .docx; no hace falta ninguna librería).
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (u) => { let c = 0xffffffff; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const leerZip = (buf) => {
    const v = new DataView(buf), u = new Uint8Array(buf);
    let e = u.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('Plantilla dañada');
    const n = v.getUint16(e + 10, true); let o = v.getUint32(e + 16, true);
    const td = new TextDecoder(), archivos = [];
    for (let i = 0; i < n; i++) {
      const metodo = v.getUint16(o + 10, true), tam = v.getUint32(o + 20, true);
      const ln = v.getUint16(o + 28, true), lx = v.getUint16(o + 30, true), lc = v.getUint16(o + 32, true), loc = v.getUint32(o + 42, true);
      const nombre = td.decode(u.subarray(o + 46, o + 46 + ln));
      if (metodo !== 0) throw new Error('Plantilla comprimida');
      const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
      archivos.push({ nombre, datos: u.slice(ini, ini + tam) });
      o += 46 + ln + lx + lc;
    }
    return archivos;
  };
  const armarZip = (archivos) => {
    const te = new TextEncoder(), partesZip = [], central = [];
    let off = 0;
    const d = new Date(), hora = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dia = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    for (const a of archivos) {
      const nom = te.encode(a.nombre), crc = crc32(a.datos), n = a.datos.length;
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, hora, true); h.setUint16(12, dia, true); h.setUint32(14, crc, true); h.setUint32(18, n, true); h.setUint32(22, n, true);
      h.setUint16(26, nom.length, true); h.setUint16(28, 0, true);
      partesZip.push(new Uint8Array(h.buffer), nom, a.datos);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, hora, true); c.setUint16(14, dia, true); c.setUint32(16, crc, true); c.setUint32(20, n, true); c.setUint32(24, n, true);
      c.setUint16(28, nom.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nom);
      off += 30 + nom.length + n;
    }
    const tamC = central.reduce((s, x) => s + x.length, 0);
    const fin = new DataView(new ArrayBuffer(22));
    fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
    fin.setUint32(12, tamC, true); fin.setUint32(16, off, true);
    return new Blob([...partesZip, ...central, new Uint8Array(fin.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  };
  let plantilla = null;
  const traerPlantilla = async () => {
    if (!plantilla) {
      const r = await fetch(PLANTILLA + '?v=1');
      if (!r.ok) throw new Error('No se pudo cargar el machote');
      plantilla = await r.arrayBuffer();
    }
    return plantilla.slice(0);
  };
  C.docx = { plantilla: traerPlantilla, leer: leerZip, armar: armarZip, esc: xmlEsc }; // también lo usa js/promesa.js
  C.contratoWord = async (texto) => {
    const archivos = leerZip(await traerPlantilla());
    const doc = archivos.find((a) => a.nombre === 'word/document.xml');
    const xml = new TextDecoder().decode(doc.datos);
    if (!xml.includes('<!--CUERPO-->')) throw new Error('Plantilla sin marca');
    doc.datos = new TextEncoder().encode(xml.replace('<!--CUERPO-->', xmlCuerpo(texto)));
    return armarZip(archivos);
  };

  /* ---------- Ventana del contrato ---------- */
  C.contratoExclusiva = (p) => {
    const titulo = `Contrato de exclusividad ${p.titulo || ''}`.trim();
    const nombreArchivo = `${titulo.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()}.docx`;
    let d = datosIniciales(p);
    let textoPropio = (p.contratoExclusiva && p.contratoExclusiva.texto) || null; // texto modificado a mano
    // El machote puede ser el propio de la inmobiliaria (Ajustes → Contrato de exclusiva).
    const machote = () => (typeof C.db.settings.contratoExclusiva === 'string' && C.db.settings.contratoExclusiva.trim()) || C.CONTRATO_EXCLUSIVA;
    const texto = () => textoPropio != null ? textoPropio : llenar(machote(), d);

    const f = (o) => C.field(Object.assign({ value: d[o.name] }, o));
    const campos = [
      f({ name: 'propietario', label: 'Propietario (nombre completo)', placeholder: 'Como aparece en su INE' }),
      f({ name: 'mediador', label: 'El mediador (asesor)' }),
      f({ name: 'tipo', label: 'Tipo de inmueble', placeholder: 'casa, departamento, local…' }),
      f({ name: 'operacion', label: 'Operación', type: 'select', options: ['Venta', 'Renta'] }),
      f({ name: 'domicilio', label: 'Domicilio del inmueble (según escritura o predial)', full: true }),
      f({ name: 'cuenta_predial', label: 'Cuenta predial', placeholder: 'Si la tienes' }),
      f({ name: 'clave_catastral', label: 'Clave catastral', placeholder: 'Si la tienes' }),
      f({ name: 'precio', label: 'Precio (MXN)', type: 'number' }),
      f({ name: 'comision', label: 'Comisión (%)', type: 'number', step: 0.5 }),
      f({ name: 'plazo', label: 'Plazo de la exclusiva (meses)', type: 'number' }),
      f({ name: 'fecha', label: 'Fecha del contrato', type: 'date' }),
      f({ name: 'momento_comision', label: 'La comisión se cubre…', full: true }),
      f({ name: 'base_comision', label: 'La comisión se calcula sobre…' }),
      f({ name: 'forma_pago', label: 'Forma de pago' }),
      f({ name: 'penalizacion', label: 'Penalización diaria por morosidad ($)', type: 'number' }),
      f({ name: 'ciudad_firma', label: 'Ciudad donde se firma' }),
    ].join('');

    const m = C.modal({
      title: 'Contrato de exclusividad',
      body: `<form class="form-grid" data-datos onsubmit="return false" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">${campos}</form>
        <div class="aviso-reg inc" data-aviso hidden style="margin:14px 0 0"><span>Modificaste el texto a mano, así que los datos de arriba ya no lo cambian. <a href="#" data-rehacer>Volver a llenarlo con los datos</a> (se pierden tus cambios al texto).</span></div>
        <div data-edita hidden style="margin-top:14px"><label class="small"><b>Texto del contrato</b> · escribe lo que quieras cambiar. **texto** = negritas.</label><textarea rows="12" spellcheck="true" style="width:100%;margin-top:6px;font:13px/1.45 ui-monospace,Menlo,monospace"></textarea></div>
        <iframe title="Contrato" style="width:100%;height:60vh;border:1px solid var(--line);border-radius:8px;background:#e5e7eb;margin-top:14px"></iframe>`,
      footer: `<button class="btn" data-modificar>${C.icon('edit', 15)}Modificar texto</button><span class="spacer"></span>
        <button class="btn" data-print>${C.icon('printer', 15)}Imprimir / PDF</button>
        ${C.esCliente() ? '' : `<button class="btn btn-primary" data-word>${C.icon('download', 15)}Descargar Word</button>`}`,
    });
    m.querySelector('.modal').style.width = 'min(980px, 100%)';
    const form = m.querySelector('[data-datos]'), frame = m.querySelector('iframe'), aviso = m.querySelector('[data-aviso]');
    const caja = m.querySelector('[data-edita]'), ta = caja.querySelector('textarea');
    const pintar = () => { frame.srcdoc = htmlContrato(texto(), titulo); };
    const bloquear = () => {
      const propio = textoPropio != null;
      aviso.hidden = !propio;
      [...form.elements].forEach((el) => { el.disabled = propio; });
    };
    let t;
    form.addEventListener('input', (e) => {
      const antes = d.operacion;
      d = Object.assign(d, C.readForm(form));
      // Al cambiar de venta a renta (o al revés) se ajustan las frases de la comisión que no se hayan tocado.
      if (e.target.name === 'operacion' && d.operacion !== antes) {
        const a = porOperacion(antes), b = porOperacion(d.operacion);
        [['momento_comision', 'momento'], ['base_comision', 'base'], ['forma_pago', 'forma']].forEach(([k, j]) => {
          if (d[k] === a[j]) { d[k] = b[j]; form.elements[k].value = b[j]; }
        });
      }
      clearTimeout(t); t = setTimeout(pintar, 300);
    });
    ta.addEventListener('input', () => { textoPropio = ta.value; bloquear(); clearTimeout(t); t = setTimeout(pintar, 300); });
    m.querySelector('[data-rehacer]').onclick = (e) => {
      e.preventDefault(); textoPropio = null; bloquear(); ta.value = texto(); pintar();
    };
    m.querySelector('[data-modificar]').onclick = () => {
      caja.hidden = !caja.hidden;
      if (!caja.hidden) { ta.value = texto(); frame.style.height = '42vh'; ta.focus(); } else frame.style.height = '60vh';
    };

    // Lo que se cambió se guarda en la propiedad (y la cuenta predial / clave catastral quedan en sus datos).
    const guardar = () => {
      const actual = C.get('propiedades', p.id);
      if (!actual || !C.puedeEditarProp(actual)) return;
      C.update('propiedades', p.id, {
        contratoExclusiva: { datos: Object.assign({}, d), texto: textoPropio, actualizado: new Date().toISOString() },
        cuentaPredial: d.cuenta_predial || actual.cuentaPredial || '', claveCatastral: d.clave_catastral || actual.claveCatastral || '',
      });
    };
    m.querySelector('[data-print]').onclick = () => { guardar(); frame.contentWindow.print(); };
    // El Word sale sobre el machote original de Hernández (con su logo): solo para Hernández.
    if (m.querySelector('[data-word]')) m.querySelector('[data-word]').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        const blob = await C.contratoWord(texto());
        guardar();
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = nombreArchivo; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        C.toast('Contrato descargado en Word');
      } catch (err) {
        console.error(err); C.toast('No se pudo armar el Word. Revisa tu conexión e intenta de nuevo.', 'err');
      } finally { b.disabled = false; }
    };
    bloquear();
    pintar();
    return m;
  };
})(window.CRM);
