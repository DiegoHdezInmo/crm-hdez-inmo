/* Documentos del expediente (INE, CURP, recibos…).
   Los datos de cada archivo (nombre, tamaño) viven en C.db.archivos; el archivo en sí
   se guarda en IndexedDB del navegador, que admite cientos de MB.
   En la versión en la nube esto se reemplaza por almacenamiento en la nube. */
(function (C) {
  const DBN = 'hdezinmo_archivos';
  const ST = 'blobs';
  C.MAX_ARCHIVO = 20 * 1024 * 1024; // 20 MB por archivo
  C.ACEPTA_DOCS = 'image/*,application/pdf,.doc,.docx,.xls,.xlsx';
  C.DOC_OTROS = 'Otros';
  // Comprobantes del apartado: se suben en la sección Apartado del expediente y no cuentan en la lista de documentos del crédito.
  C.DOCS_APARTADO = ['Recibo de apartado firmado', 'Comprobante del apartado (transferencia o recibo de efectivo)'];

  let dbp;
  const idb = () => {
    if (!dbp) {
      dbp = new Promise((res, rej) => {
        const r = indexedDB.open(DBN, 1);
        r.onupgradeneeded = () => r.result.createObjectStore(ST);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
    }
    return dbp;
  };
  const tx = (mode, fn) => idb().then((db) => new Promise((res, rej) => {
    const t = db.transaction(ST, mode);
    const req = fn(t.objectStore(ST));
    t.oncomplete = () => res(req && req.result);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
  C.blobPut = (id, blob) => tx('readwrite', (s) => s.put(blob, id));
  C.blobGet = (id) => tx('readonly', (s) => s.get(id));
  C.blobDel = (id) => tx('readwrite', (s) => s.delete(id));
  C.blobClear = () => tx('readwrite', (s) => s.clear()).catch(() => {});

  C.tamano = (b) => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  C.archivosDe = (expId, doc) => (C.db.archivos || []).filter((a) => a.expId === expId && (doc === undefined || a.doc === doc));

  /* Sube uno o varios archivos a un documento del expediente y lo marca como entregado. */
  C.subirArchivos = async (expId, doc, files) => {
    const x = C.get('expedientes', expId);
    if (!x) return 0;
    let n = 0;
    for (const f of files) {
      if (f.size > C.MAX_ARCHIVO) { C.toast(`${f.name} pesa más de 20 MB`, 'err'); continue; }
      const meta = { id: C.uid('f'), expId, doc, nombre: f.name, tipo: f.type || 'application/octet-stream', tamano: f.size, fecha: new Date().toISOString() };
      try {
        await C.blobPut(meta.id, f);
      } catch (e) {
        C.toast(`No se pudo guardar ${f.name}`, 'err');
        continue;
      }
      C.db.archivos.push(meta);
      n++;
    }
    if (n) {
      if (C.DOCUMENTOS.includes(doc)) x.documentos = Object.assign({}, x.documentos, { [doc]: true });
      C.save();
      C.logActividad(x.leadId, 'expediente', `Documento subido: ${doc === C.DOC_OTROS ? 'Otros' : doc} (${n} ${n === 1 ? 'archivo' : 'archivos'})`);
      C.toast(`${n} ${n === 1 ? 'archivo subido' : 'archivos subidos'} · ${doc}`);
    }
    return n;
  };

  /* Expediente del vendedor de una propiedad (exclusivas). Solo el administrador los sube y los ve:
     en la nube un archivo sin expediente queda sin asesor, y así ningún asesor tiene permiso de verlo. */
  C.DOCS_VENDEDOR = ['INE', 'CURP', 'Constancia de situación fiscal', 'Acta de nacimiento', 'Acta de matrimonio (en su caso)', 'Comprobante de domicilio'];
  C.DOCS_INMUEBLE = ['Escritura original o segundo testimonio', 'Predial de la propiedad', 'Opinión de valor o estudio de mercado'];
  C.DOCS_CONYUGE = ['INE del cónyuge', 'CURP del cónyuge', 'Constancia de situación fiscal del cónyuge', 'Acta de nacimiento del cónyuge', 'Comprobante de domicilio del cónyuge'];
  C.archivosProp = (propId, doc) => (C.db.archivos || []).filter((a) => a.propId === propId && !a.promesa && (doc === undefined || a.doc === doc));
  C.subirArchivosProp = async (propId, doc, files) => {
    if (!C.get('propiedades', propId)) return 0;
    let n = 0;
    for (const f of files) {
      if (f.size > C.MAX_ARCHIVO) { C.toast(`${f.name} pesa más de 20 MB`, 'err'); continue; }
      const meta = { id: C.uid('f'), propId, doc, nombre: f.name, tipo: f.type || 'application/octet-stream', tamano: f.size, fecha: new Date().toISOString() };
      try { await C.blobPut(meta.id, f); } catch (e) { C.toast(`No se pudo subir ${f.name}. Revisa tu conexión.`, 'err'); continue; }
      C.db.archivos.push(meta);
      n++;
    }
    if (n) { C.save(); C.toast(`${n} ${n === 1 ? 'archivo subido' : 'archivos subidos'} · ${doc}`); }
    return n;
  };

  C.eliminarArchivo = async (id) => {
    C.db.archivos = C.db.archivos.filter((a) => a.id !== id);
    C.save();
    try { await C.blobDel(id); } catch { /* ya no existía */ }
  };

  C.borrarArchivosExp = (expIds) => {
    const ids = new Set(expIds);
    const fuera = (C.db.archivos || []).filter((a) => ids.has(a.expId));
    if (!fuera.length) return;
    C.db.archivos = C.db.archivos.filter((a) => !ids.has(a.expId));
    fuera.forEach((a) => C.blobDel(a.id).catch(() => {}));
  };

  /* Vista previa: fotos y PDF dentro del CRM; otros formatos se descargan. */
  C.verArchivo = async (id) => {
    const a = (C.db.archivos || []).find((z) => z.id === id);
    if (!a) return;
    let blob;
    try { blob = await C.blobGet(id); } catch { blob = null; }
    if (!blob) return C.toast('Este archivo no está guardado en este navegador', 'err');
    const url = URL.createObjectURL(blob);
    let body;
    if (a.tipo.startsWith('image/')) body = `<img src="${url}" alt="${C.esc(a.nombre)}" style="max-width:100%;max-height:68vh;display:block;margin:0 auto;border-radius:8px">`;
    else if (a.tipo === 'application/pdf') body = `<iframe src="${url}" title="${C.esc(a.nombre)}" style="width:100%;height:68vh;border:1px solid var(--line);border-radius:8px"></iframe>`;
    else body = C.empty('file', 'Este tipo de archivo no se puede mostrar aquí. Descárgalo para abrirlo.');
    const m = C.modal({
      title: a.nombre,
      body: `${body}<div class="small muted" style="margin-top:8px">${C.esc(a.doc)} · ${C.tamano(a.tamano)} · subido ${C.hace(a.fecha)}</div>`,
      footer: `<a class="btn" href="${url}" download="${C.esc(a.nombre)}">${C.icon('download', 15)}Descargar</a><button class="btn btn-primary" data-close>Cerrar</button>`,
    });
    m.querySelector('.modal').style.width = 'min(900px, 100%)';
  };

  /* Respaldos: los archivos viajan dentro del JSON como texto (base64). */
  const aDataURL = (blob) => new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
  C.exportarBlobs = async () => {
    const out = {};
    for (const a of C.db.archivos || []) {
      try { const b = await C.blobGet(a.id); if (b) out[a.id] = await aDataURL(b); } catch { /* se omite */ }
    }
    return out;
  };
  C.importarBlobs = async (blobs) => {
    await C.blobClear();
    for (const [id, dataURL] of Object.entries(blobs || {})) {
      const blob = await (await fetch(dataURL)).blob();
      await C.blobPut(id, blob);
    }
  };

  // Si sueltas un archivo fuera de un documento, el navegador no abandona el CRM.
  ['dragover', 'drop'].forEach((t) => window.addEventListener(t, (e) => {
    if (e.dataTransfer && [...e.dataTransfer.types].includes('Files') && !(e.target.closest && e.target.closest('[data-drop]'))) e.preventDefault();
  }));
})(window.CRM);
