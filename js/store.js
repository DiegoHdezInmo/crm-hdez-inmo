/* Datos del CRM: catálogos, almacenamiento local y utilidades de formato.
   En el prototipo todo se guarda en este navegador (localStorage).
   En la versión en la nube este archivo se reemplaza por la base de datos. */
window.CRM = window.CRM || {};
(function (C) {
  const KEY = 'hdezinmo_crm_v1';

  /* ---------- Catálogos ---------- */
  C.ETAPAS = [
    { id: 'nuevo', nombre: 'Nuevo', color: '#64748b' },
    { id: 'contactado', nombre: 'Contactado', color: '#0ea5e9' },
    { id: 'visita', nombre: 'Visita agendada', corto: 'Visita', color: '#8b5cf6' },
    { id: 'negociacion', nombre: 'Negociación', color: '#d97706' },
    { id: 'apartado', nombre: 'Apartado', color: '#0089df' },
    { id: 'ganado', nombre: 'Cerrado', color: '#16a34a' },
    { id: 'perdido', nombre: 'Perdido', color: '#dc2626' },
  ];
  C.ORIGENES = ['Meta Ads', 'Google Ads', 'TikTok Ads', 'WhatsApp', 'Página web', 'Inmuebles24', 'Lamudi', 'Vivanuncios', 'Referido', 'Lona / letrero', 'Llamada directa', 'Visita a oficina', 'Otro'];
  C.CREDITOS = ['Contado', 'INFONAVIT', 'Cofinavit', 'FOVISSSTE', 'Bancario', 'Unamos Crédito', 'Otro'];
  C.INSTITUCIONES = ['INFONAVIT', 'FOVISSSTE', 'BBVA', 'Banorte', 'Santander', 'HSBC', 'Scotiabank', 'Banamex', 'Banregio', 'Otro'];
  C.PRIORIDADES = ['Alta', 'Media', 'Baja'];
  C.MOTIVOS_PERDIDA = ['Precio fuera de presupuesto', 'No calificó para crédito', 'Compró con otra inmobiliaria', 'Dejó de responder', 'No le convenció la zona', 'Pospuso la compra', 'Otro'];
  C.TIPOS_PROP = ['Casa', 'Departamento', 'Terreno', 'Local comercial', 'Oficina', 'Cabaña', 'Bodega'];
  C.ESTATUS_PROP = [
    { id: 'Disponible', color: '#16a34a' },
    { id: 'Apartada', color: '#0089df' },
    { id: 'Vendida', color: '#7c3aed' },
    { id: 'Rentada', color: '#7c3aed' },
    { id: 'Pausada', color: '#64748b' },
  ];
  C.TIPOS_EVENTO = [
    { id: 'Visita', color: '#8b5cf6' },
    { id: 'Llamada', color: '#0ea5e9' },
    { id: 'Seguimiento', color: '#64748b' },
    { id: 'Reunión', color: '#d97706' },
    { id: 'Avalúo', color: '#0d9488' },
    { id: 'Firma', color: '#16a34a' },
  ];
  C.ETAPAS_EXP = ['Precalificación', 'Integración de expediente', 'Avalúo', 'Autorización', 'Firma', 'Cerrado'];
  C.DOCUMENTOS = ['INE', 'CURP', 'Constancia de situación fiscal', 'Acta de nacimiento', 'Comprobante de domicilio', 'Recibos de nómina / estados de cuenta', 'Precalificación', 'Acta de matrimonio', 'Avalúo'];

  /* ---------- Fechas ---------- */
  const z = (n) => String(n).padStart(2, '0');
  C.isoDate = (d = new Date()) => `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
  C.hoy = () => C.isoDate();
  C.addDays = (n, base = new Date()) => { const d = new Date(base); d.setDate(d.getDate() + n); return d; };
  C.parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  C.toDate = (s) => (s && s.length === 10 ? C.parseDate(s) : new Date(s));
  C.fecha = (s) => (s ? C.toDate(s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  C.fechaLarga = (s) => { const t = C.toDate(s).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }); return t.charAt(0).toUpperCase() + t.slice(1); };
  C.fechaCorta = (s) => C.toDate(s).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' });
  C.diasDesde = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  C.diasHasta = (fecha) => Math.round((C.parseDate(fecha) - C.parseDate(C.hoy())) / 86400000);
  C.hace = (iso) => {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'hace un momento';
    if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
    if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
    const d = Math.floor(s / 86400);
    if (d === 1) return 'ayer';
    if (d < 30) return `hace ${d} días`;
    return C.fecha(iso);
  };
  C.venceTxt = (fecha) => {
    const d = C.diasHasta(fecha);
    if (d === 0) return 'Hoy';
    if (d === 1) return 'Mañana';
    if (d === -1) return 'Ayer';
    if (d < 0) return `Venció hace ${-d} días`;
    if (d < 7) return C.fechaCorta(fecha);
    return C.fecha(fecha);
  };

  /* ---------- Formato ---------- */
  const MXN = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
  const MXN2 = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });
  C.money = (n) => (n == null || n === '' || isNaN(n) ? '—' : MXN.format(n));
  C.money2 = (n) => MXN2.format(n || 0);
  C.moneyShort = (n) => {
    if (!n) return '$0';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(/\.0$/, '') + ' M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3) + ' k';
    return '$' + Math.round(n);
  };
  C.digits = (t) => String(t || '').replace(/\D/g, '');
  C.tel = (t) => {
    const d = C.digits(t).slice(-10);
    return d.length === 10 ? `${d.slice(0, 2)} ${d.slice(2, 6)} ${d.slice(6)}` : t || '';
  };
  /* WhatsApp: cada dispositivo elige con qué app se abren los chats (Ajustes → WhatsApp).
     'business' en iPhone usa whatsapp:// (wa.me lo abre siempre WhatsApp normal) y en Android manda directo
     a la app WhatsApp Business (com.whatsapp.w4b), con wa.me de respaldo si no está instalada. */
  C.waApp = () => { try { return localStorage.getItem('crm-wa-app') || ''; } catch (e) { return ''; } };
  C.setWaApp = (v) => { try { v ? localStorage.setItem('crm-wa-app', v) : localStorage.removeItem('crm-wa-app'); } catch (e) { /* sin almacenamiento */ } };
  C.waUrl = (num, texto = '') => {
    const web = `https://wa.me/${num || ''}${texto ? '?text=' + encodeURIComponent(texto) : ''}`;
    if (C.waApp() !== 'business') return web;
    const q = [num ? 'phone=' + num : '', texto ? 'text=' + encodeURIComponent(texto) : ''].filter(Boolean).join('&');
    if (/Android/i.test(navigator.userAgent)) return `intent://send/?${q}#Intent;scheme=whatsapp;package=com.whatsapp.w4b;S.browser_fallback_url=${encodeURIComponent(web)};end`;
    if (C.esIOS()) return `whatsapp://send?${q}`;
    return web;
  };
  C.waLink = (t, texto = '') => {
    const d = C.digits(C.telLimpio(t));
    return C.waUrl(d.length === 10 ? '52' + d : d, texto);
  };
  // Abre un chat (para botones que no son enlaces).
  C.abrirWA = (url) => { if (/^https?:/.test(url)) window.open(url, '_blank', 'noopener'); else location.href = url; };
  // Enlaces whatsapp:// o intent:// en la misma pestaña: en una pestaña nueva el iPhone deja una página en blanco.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="whatsapp:"], a[href^="intent:"]');
    if (!a) return;
    e.preventDefault();
    location.href = a.getAttribute('href');
  }, true);
  /* Tarjeta de contacto (.vcf) con nombre, celulares y correo, para guardarla en el teléfono. */
  C.telInternacional = (t) => { const d = C.digits(C.telLimpio(t)); return d.length === 10 ? '+52' + d : d ? '+' + d : ''; };
  C.vcard = (l) => {
    const e = (s) => String(s || '').replace(/[<>\r]/g, '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1').trim();
    const nombre = e(l.nombre) || 'Cliente';
    const apellido = e(C.apellidoContacto());
    const tels = [l.telefono, l.telefono2].map(C.telInternacional).filter((t, i, a) => t && a.indexOf(t) === i);
    const lineas = ['BEGIN:VCARD', 'VERSION:3.0', `N:${apellido};${nombre};;;`, `FN:${apellido ? nombre + ' ' + apellido : nombre}`, ...tels.map((t) => `TEL;TYPE=CELL:${t}`)];
    if (l.email) lineas.push(`EMAIL;TYPE=INTERNET:${e(l.email)}`);
    lineas.push('END:VCARD');
    return lineas.join('\r\n') + '\r\n';
  };
  /* Apellido que se pone al guardar en Contactos (equipo.apellido_contacto); {mes} y {año} = cuándo se guarda */
  C.apellidoContacto = (fecha = new Date()) => {
    const mes = fecha.toLocaleDateString('es-MX', { month: 'long' });
    return String((C.nube && C.nube.apellidoContacto) || '').replace(/\{mes\}/gi, mes.charAt(0).toUpperCase() + mes.slice(1)).replace(/\{a[ñn]o\}/gi, String(fecha.getFullYear())).replace(/\s+/g, ' ').trim();
  };
  C.esIOS = () => !/Android/i.test(navigator.userAgent) && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  /* En iPhone el servidor regresa la tarjeta para que aparezca "Crear contacto nuevo"; en lo demás se descarga.
     Primero se deja la tarjeta en el servidor (clave de 10 min) y luego se abre contacto.php?t=…:
     así funciona también en la app instalada, que abre los enlaces en una ventana aparte. */
  const archivoContacto = (l) => (String(l.nombre || 'contacto').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'contacto').slice(0, 60);
  C.prepararContacto = async (l) => {
    const r = await fetch('contacto.php', { method: 'POST', body: new URLSearchParams({ vcf: C.vcard(l), archivo: archivoContacto(l), modo: 'guardar' }) });
    if (!r.ok) throw new Error('No se pudo preparar el contacto');
    const { t } = await r.json();
    return new URL('contacto.php?t=' + t, location.href).href;
  };
  C.guardarContacto = async (l, url) => {
    if (!C.esIOS()) return C.descargar(archivoContacto(l) + '.vcf', C.vcard(l), 'text/vcard');
    try { location.href = url || (await C.prepararContacto(l)); } catch (e) { C.toast('No se pudo abrir el contacto. Revisa tu conexión.', 'err'); }
  };
  C.m2 = (n) => (n ? `${Number(n).toLocaleString('es-MX', { maximumFractionDigits: 2 })} m²` : '');

  /* Desarrollos (fraccionamiento con varios modelos): cada dato puede ir "desde … hasta …".
     El "desde" va en el campo de siempre (precio, recamaras…) y el "hasta" en precioHasta, recamarasHasta… */
  C.RANGOS = ['precio', 'recamaras', 'banos', 'mediosBanos', 'estacionamientos', 'm2Construccion', 'm2Terreno'];
  C.hasta = (p, k) => {
    if (!p || !p.desarrollo) return null;
    const b = Number(p[k + 'Hasta']) || 0;
    return b && b !== (Number(p[k]) || 0) ? b : null;
  };
  // "3 a 4", "hasta 1" o solo "3" (fmt da formato a cada número).
  C.rango = (p, k, fmt = (n) => String(n)) => {
    const a = Number(p[k]) || 0, b = C.hasta(p, k);
    if (b) return a ? `${fmt(Math.min(a, b))} a ${fmt(Math.max(a, b))}` : `hasta ${fmt(b)}`;
    return a ? fmt(a) : '';
  };
  C.mayor = (p, k) => Math.max(Number(p[k]) || 0, C.hasta(p, k) || 0); // para decir "recámara" o "recámaras"
  C.m2Rango = (p, k) => { const t = C.rango(p, k, (n) => n.toLocaleString('es-MX', { maximumFractionDigits: 2 })); return t ? `${t} m²` : ''; };
  // Precio: "$3,552,340" · en desarrollo "$3,552,340 – $4,241,240" (o, con largo, "Desde $3,552,340 hasta $4,241,240").
  C.precioTxt = (p, largo) => {
    if (!p || !p.desarrollo) return C.money(p && p.precio);
    const a = Number(p.precio) || 0, b = C.hasta(p, 'precio');
    if (a && b) return largo ? `Desde ${C.money(Math.min(a, b))} hasta ${C.money(Math.max(a, b))}` : `${C.money(Math.min(a, b))} – ${C.money(Math.max(a, b))}`;
    return a ? `Desde ${C.money(a)}` : b ? `Hasta ${C.money(b)}` : '—';
  };
  C.fechaHora = (iso) => (iso ? new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }) : '—');

  /* ---------- Registro de clientes: el cliente es de quien lo registró primero ----------
     Un registro cuenta si tiene nombre y apellido y celular a 10 dígitos (el correo es opcional).
     En la nube, la fecha y hora las pone el servidor (supabase/fase3.sql); aquí solo se revisa. */
  // Para apartar al cliente cuentan sus 10 dígitos: sin la lada del país (52, 521 o +1) ni el "1" que a veces agrega Meta.
  C.telMx = (t) => { const d = C.digits(t); return /^(521?|1)\d{10}$/.test(d) ? d.slice(-10) : d; };
  // Cómo se guarda: 10 dígitos si es de México; un +1 de otra zona (EE. UU./Canadá) se queda completo para WhatsApp.
  C.telLimpio = (t) => { const d = C.digits(t); return /^521?\d{10}$/.test(d) || /^133\d{8}$/.test(d) ? d.slice(-10) : t; };
  C.celularValido = (t) => { const d = C.telMx(t); return /^[2-9]\d{9}$/.test(d) && !/^(\d)\1{9}$/.test(d); };
  C.nombreValido = (n) => String(n || '').trim().split(/\s+/).filter((w) => (w.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g) || []).length >= 2).length >= 2;
  C.faltaRegistro = (d) => [!C.nombreValido(d.nombre) && 'nombre y apellido', !C.celularValido(d.telefono) && 'celular a 10 dígitos'].filter(Boolean);
  C.quienAtiende = (uid, nombre) => (uid && uid === C.miId() ? 'tú' : nombre || C.nombreAsesor(uid));
  // Vigencia: un registro aparta al cliente 3 meses (igual que en supabase/fase3b-vigencia.sql).
  C.VIGENCIA_MESES = 3;
  C.masMeses = (iso, n) => {
    const d = new Date(iso); const dia = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    d.setDate(Math.min(dia, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return d.toISOString();
  };
  C.vigencia = (l) => {
    const r = l && l.registro;
    if (!r || !r.valido || !r.fecha) return null;
    const vence = r.vence || C.masMeses(r.fecha, C.VIGENCIA_MESES);
    const ms = new Date(vence) - Date.now();
    return { vence, vencido: ms <= 0, dias: Math.ceil(ms / 864e5) };
  };
  // Quién tiene al cliente hoy si este lead es duplicado: el registro anterior más antiguo que siga vigente.
  C.dupActual = (l) => {
    if (!l) return null;
    const lista = l.previos || (l.duplicado ? [l.duplicado] : []);
    return lista.find((p) => !p.vence || new Date(p.vence) > Date.now()) || null;
  };
  C.telefonosDe = (l) => [l.telefono, l.telefono2].map(C.telMx).filter((t, i, a) => C.celularValido(t) && a.indexOf(t) === i);
  // ¿Quién tiene apartado ese celular? { leadId, desde, vence, vencido, asesor, asesorNombre, mio } o null.
  C.yaRegistrado = async (tel, excluir = null) => {
    if (!C.celularValido(tel)) return null;
    if (C.nube && C.nube.sb) {
      const { data, error } = await C.nube.sb.rpc('lead_registrado', { tel, excluir });
      if (error) throw error;
      return data || null;
    }
    const t = C.telMx(tel), ahora = Date.now();
    const rs = C.db.leads.filter((l) => l.id !== excluir && C.vigencia(l) && C.telefonosDe(l).includes(t))
      .map((l) => ({ l, desde: l.registro.fecha, vence: C.vigencia(l).vence }));
    const vig = rs.filter((r) => new Date(r.vence) > ahora).sort((a, b) => new Date(a.desde) - new Date(b.desde));
    const r = vig[0] || rs.sort((a, b) => new Date(b.vence) - new Date(a.vence))[0];
    return r ? { leadId: r.l.id, desde: r.desde, vence: r.vence, vencido: !vig.length, asesor: r.l.asesor || null, asesorNombre: C.nombreAsesor(r.l.asesor), mio: true } : null;
  };
  // Sin nube (modo local) el sello lo pone el navegador, con las mismas reglas.
  C.sellarLocal = (l, antes) => {
    if (C.nube) return;
    const falta = C.faltaRegistro(l);
    let fecha = antes && antes.registro && antes.registro.valido && C.telMx(antes.telefono) === C.telMx(l.telefono) ? antes.registro.fecha : null;
    if (!fecha && !falta.length) fecha = new Date().toISOString();
    l.registro = { fecha, vence: fecha ? C.masMeses(fecha, C.VIGENCIA_MESES) : null, por: fecha ? l.asesor || null : null, porNombre: fecha ? C.nombreAsesor(l.asesor) : null, valido: !!fecha, falta };
    delete l.duplicado; delete l.previos;
    const mios = C.telefonosDe(l);
    const previos = C.db.leads.filter((x) => x.id !== l.id && C.vigencia(x) && !C.vigencia(x).vencido && C.telefonosDe(x).some((t) => mios.includes(t)) && (!fecha || new Date(x.registro.fecha) < new Date(fecha)))
      .sort((a, b) => new Date(a.registro.fecha) - new Date(b.registro.fecha))
      .map((x) => ({ leadId: x.id, desde: x.registro.fecha, vence: C.vigencia(x).vence, asesor: x.asesor || null, asesorNombre: C.nombreAsesor(x.asesor) }));
    if (previos.length) { l.previos = previos; l.duplicado = previos[0]; }
  };

  /* ---------- Plantillas de WhatsApp ----------
     {variable} se llena con datos del lead. Lo que va entre [corchetes] solo aparece si hay datos. */
  C.PLANTILLAS_WA = [
    { id: 'saludo', nombre: 'Saludo', texto: 'Hola {nombre}, soy {asesor} de {empresa}.[ Te escribo sobre {propiedad}.] ¿En qué horario te puedo llamar?' },
    { id: 'anuncio', nombre: 'Respuesta a anuncio', texto: 'Hola {nombre}, gracias por tu interés[ en {propiedad}][ ({precio})]. Soy {asesor} de {empresa}. ¿Te gustaría agendar una visita? Tengo horarios esta semana.' },
    { id: 'cita', nombre: 'Confirmar cita', texto: 'Hola {nombre}, te confirmo nuestra cita {cita}. ¿Sigue en pie? Cualquier cambio me avisas por aquí.' },
    { id: 'seguimiento', nombre: 'Seguimiento', texto: 'Hola {nombre}, ¿cómo vas? Quedé pendiente de tus comentarios[ sobre {propiedad}]. ¿Te gustaría verla en persona o te busco otras opciones?' },
    { id: 'documentos', nombre: 'Documentos para crédito', texto: 'Hola {nombre}, para avanzar con tu crédito[ {credito}] necesito estos documentos:\n• INE\n• CURP\n• Acta de nacimiento\n• Comprobante de domicilio\n• Constancia de situación fiscal\n• Recibos de nómina o estados de cuenta (3 meses)\nMe los puedes mandar por aquí en foto o PDF.' },
    { id: 'ficha', nombre: 'Ficha de la propiedad', texto: 'Hola {nombre}, te comparto la información:\n\n{ficha}' },
  ];
  C.VARIABLES_WA = {
    nombre: 'primer nombre del cliente', nombre_completo: 'nombre completo', asesor: 'tu nombre', empresa: 'la inmobiliaria',
    propiedad: 'propiedad de interés', precio: 'precio de la propiedad', zona: 'colonia de la propiedad', ficha: 'ficha completa de la propiedad',
    cita: 'próxima cita (día, hora y lugar)', credito: 'tipo de crédito', telefono: 'teléfono de la oficina',
  };
  C.plantillasWA = () => (Array.isArray(C.db.settings.plantillasWA) ? C.db.settings.plantillasWA : C.PLANTILLAS_WA);
  C.datosWA = (l) => {
    const s = C.db.settings;
    const p = C.get('propiedades', l.propiedadId);
    const cita = C.db.eventos.filter((e) => e.leadId === l.id && !e.hecho && e.fecha >= C.hoy()).sort(C.ordenEventos)[0];
    const pc = cita && C.get('propiedades', cita.propiedadId);
    const dia = cita ? C.toDate(cita.fecha).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '') : '';
    return {
      nombre: (l.nombre || '').split(' ')[0], nombre_completo: l.nombre || '', asesor: C.miNombre() || '', empresa: C.empresa(),
      propiedad: p ? p.titulo : '', precio: p && p.precio ? C.precioTxt(p, true) + (p.operacion === 'Renta' ? ' al mes' : '') : '',
      zona: p ? p.colonia || '' : '', ficha: p && C.fichaTexto ? C.fichaTexto(p) : '',
      cita: cita ? `el ${dia} a las ${cita.hora}${pc ? ' en ' + pc.titulo : ''}` : '',
      credito: l.credito && l.credito !== 'Contado' && l.credito !== 'Otro' ? l.credito : '', telefono: C.telOficina() ? C.tel(C.telOficina()) : '',
    };
  };
  /* Devuelve { texto, falta: [variables sin dato] } */
  C.llenarPlantilla = (texto, datos) => {
    const val = (k) => (k in datos ? String(datos[k] || '') : null);
    const falta = [];
    // Sin nombre de la inmobiliaria: «soy Ana de {empresa}» queda «soy Ana».
    if ('empresa' in datos && !datos.empresa) texto = String(texto || '').replace(/\s+(de|en)\s+\{empresa\}/gi, '');
    let t = String(texto || '').replace(/\[([^\]]*)\]/g, (m, seg) => {
      const vars = [...seg.matchAll(/\{(\w+)\}/g)].map((x) => x[1]);
      return vars.some((k) => val(k) === '') ? '' : seg;
    });
    t = t.replace(/\{(\w+)\}/g, (m, k) => {
      const v = val(k);
      if (v === null) return m;
      if (!v) falta.push(k);
      return v;
    });
    return { texto: t.replace(/ {2,}/g, ' ').trim(), falta };
  };

  /* Número a letras (para recibos): 50000 -> CINCUENTA MIL */
  C.numeroALetras = (num) => {
    const U = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE', 'DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE', 'VEINTE', 'VEINTIÚN', 'VEINTIDÓS', 'VEINTITRÉS', 'VEINTICUATRO', 'VEINTICINCO', 'VEINTISÉIS', 'VEINTISIETE', 'VEINTIOCHO', 'VEINTINUEVE'];
    const D = ['', '', '', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
    const CE = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];
    const cientos = (n) => {
      if (n === 100) return 'CIEN';
      const c = Math.floor(n / 100), r = n % 100;
      let s = CE[c];
      if (r) s += (s ? ' ' : '') + (r < 30 ? U[r] : D[Math.floor(r / 10)] + (r % 10 ? ' Y ' + U[r % 10] : ''));
      return s;
    };
    const entero = Math.floor(num);
    const cent = Math.round((num - entero) * 100);
    let txt;
    if (entero === 0) txt = 'CERO';
    else {
      const mill = Math.floor(entero / 1e6), miles = Math.floor((entero % 1e6) / 1000), resto = entero % 1000;
      const out = [];
      if (mill) out.push(mill === 1 ? 'UN MILLÓN' : cientos(mill) + ' MILLONES');
      if (miles) out.push(miles === 1 ? 'MIL' : cientos(miles) + ' MIL');
      if (resto) out.push(cientos(resto));
      txt = out.join(' ');
      if (mill && !miles && !resto) txt += ' DE';
    }
    return `${txt} ${entero === 1 ? 'PESO' : 'PESOS'} ${z(cent)}/100 M.N.`;
  };

  /* ---------- Machote del recibo de apartado ----------
     Texto con datos entre llaves que se llenan solos. **texto** va en negritas, "# " es el título
     y las líneas que empiezan con "1. ", "2. "… se acomodan como lista numerada. */
  C.RECIBO_APARTADO = [
    'ASESOR: **{asesor}**',
    'TELÉFONO: **{telefono_asesor}**',
    '',
    '# RECIBO DE APARTADO',
    '',
    'Fecha: **{fecha}**',
    'Zapopan, Jalisco, México.',
    'BUENO POR: **{monto}** MXN ({monto_letras})',
    '1. Yo **{asesor}**, recibí de **{cliente}** la cantidad de **{monto}** MXN en concepto de apartado y garantía de intención de compra por la propiedad ubicada en la dirección: **{direccion}**; Como lo indica en el pago predial de la propiedad.',
    '2. La propuesta de compra se ofrece por un valor total de **{precio}**.',
    '3. A partir de la firma de este recibo, la parte vendedora se compromete a retirar la propiedad del mercado y no recibir otras ofertas por un periodo de 20 días naturales, mientras se formaliza el contrato de promesa de compraventa.',
    '**Cláusulas de Devolución y Penalización:**',
    '**1.1** Si la operación no se concreta por causas de fuerza mayor relacionadas con la institución financiera, tales como la negativa por parte del instituto, se le realizará la devolución íntegra del apartado.',
    '**2.1** Si el comprador **{cliente}**, decide desistir de la compra por voluntad propia o causas ajenas a la aprobación del crédito, una vez que la oferta ha sido aceptada o concluya con el lapso de vigencia indicado en el punto número 3, quedará penalizado con el apartado.',
  ].join('\n');
  C.DATOS_RECIBO = {
    asesor: 'Nombre del asesor', telefono_asesor: 'Teléfono del asesor', fecha: 'Fecha del apartado', monto: 'Monto del apartado',
    monto_letras: 'Monto en letras', cliente: 'Nombre del comprador', direccion: 'Dirección del inmueble (escritura o predial)',
    precio: 'Valor de la compraventa', propiedad: 'Nombre de la propiedad', folio: 'Folio', credito: 'Tipo de crédito',
  };
  C.reciboApartado = () => (typeof C.db.settings.reciboApartado === 'string' && C.db.settings.reciboApartado.trim() ? C.db.settings.reciboApartado : C.RECIBO_APARTADO);

  C.uid = (p = 'x') => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Datos de ejemplo ---------- */
  function seed() {
    const now = new Date();
    const D = (n) => C.isoDate(C.addDays(n, now));
    const T = (n, h = 10) => { const d = C.addDays(n, now); d.setHours(h, 15, 0, 0); return d.toISOString(); };
    const prop = (o) => Object.assign({ direccion: '', ciudad: 'Zapopan', recamaras: null, banos: null, m2Construccion: null, m2Terreno: null, propietario: '', telPropietario: '', comision: 4, exclusiva: false, descripcion: '', fotos: [], creado: T(-40) }, o);

    const propiedades = [
      prop({ id: 'p1', titulo: 'Casa Carrara', tipo: 'Casa', operacion: 'Venta', precio: 5535000, colonia: 'Capital Norte', direccion: 'Coto Carrara, Capital Norte', recamaras: 3, banos: 2, m2Construccion: 200.34, estatus: 'Disponible', exclusiva: true, descripcion: 'Casa de 3 recámaras con terraza, cocina con isla, vestidor en recámara principal y patio.', creado: T(-75) }),
      prop({ id: 'p2', titulo: 'Casa Solares', tipo: 'Casa', operacion: 'Venta', precio: 8334000, colonia: 'Coto Altanza', recamaras: 4, banos: 4, m2Construccion: 208, estatus: 'Disponible', descripcion: 'Casa en coto con alberca, gimnasio, salón de usos múltiples y terraza con jardín.', creado: T(-50) }),
      prop({ id: 'p3', titulo: 'Depa Torre Cibeles 1', tipo: 'Departamento', operacion: 'Venta', precio: 5094000, colonia: 'Torre Cibeles 1', recamaras: 3, banos: 2, m2Construccion: 140, estatus: 'Apartada', descripcion: 'Departamento de 3 recámaras con amenidades.', creado: T(-45) }),
      prop({ id: 'p4', titulo: 'Modelo Cobalto', tipo: 'Casa', operacion: 'Venta', precio: 3992170, colonia: 'Zapopan Norte', recamaras: 3, banos: 3, m2Construccion: 114.69, estatus: 'Disponible', comision: 3, descripcion: 'Casa nueva en coto con alberca y casa club. Ubicación exacta solo con asesor.' }),
      prop({ id: 'p5', titulo: 'Modelo Cygnus 3', tipo: 'Casa', operacion: 'Venta', precio: 3552340, colonia: 'Zapopan Norte', recamaras: 3, banos: 3, m2Construccion: 103.91, estatus: 'Disponible', comision: 3, descripcion: 'Casa nueva con recámara en planta baja. Coto con amenidades.' }),
      prop({ id: 'p6', titulo: 'Modelo Adhara', tipo: 'Casa', operacion: 'Venta', precio: 3805140, colonia: 'Zapopan Norte', recamaras: 3, banos: 3, m2Construccion: 108, estatus: 'Disponible', comision: 3 }),
      prop({ id: 'p7', titulo: 'Modelo Andrómeda', tipo: 'Casa', operacion: 'Venta', precio: 4241240, colonia: 'Zapopan Norte', recamaras: 3, banos: 2, m2Construccion: 128.11, estatus: 'Vendida', comision: 3 }),
      prop({ id: 'p8', titulo: 'Casa La Moraleja', tipo: 'Casa', operacion: 'Renta', precio: 32000, colonia: 'La Moraleja', recamaras: 3, banos: 3, m2Construccion: 250, estatus: 'Disponible', comision: 100, propietario: 'Propietario (ejemplo)', telPropietario: '3310000101' }),
      prop({ id: 'p9', titulo: 'Cabaña Tamayón', tipo: 'Cabaña', operacion: 'Renta', precio: 18000, colonia: 'Tamayón', ciudad: 'Jalisco', recamaras: 2, banos: 1, m2Construccion: 90, estatus: 'Disponible', comision: 100 }),
      prop({ id: 'p10', titulo: 'Casa 264 Puerta Norte', tipo: 'Casa', operacion: 'Renta', precio: 22000, colonia: 'Puerta Norte', recamaras: 3, banos: 2, m2Construccion: 160, estatus: 'Rentada', comision: 100 }),
      prop({ id: 'p11', titulo: 'Local para restaurante', tipo: 'Local comercial', operacion: 'Renta', precio: 45000, colonia: 'Zapopan', recamaras: 0, banos: 2, m2Construccion: 180, estatus: 'Disponible', comision: 100 }),
    ];

    let n = 0;
    const lead = (o) => {
      n++;
      const creado = T(-o.dias, 9 + (n % 8));
      const actualizado = T(-(o.sinActividad ?? Math.min(o.dias, 1)), 12);
      const acts = [{ id: C.uid('a'), tipo: 'creado', texto: `Lead creado · origen: ${o.origen}`, fecha: creado }];
      (o.acts || []).forEach((t, i) => acts.unshift({ id: C.uid('a'), tipo: t[0], texto: t[1], fecha: T(-(o.dias - i - 1 > 0 ? o.dias - i - 1 : 0), 11 + i) }));
      return Object.assign({ telefono: '33100000' + z(n), email: '', zona: '', propiedadId: null, prioridad: 'Media', notas: '', motivoPerdida: '' }, o, { id: 'l' + n, creado, actualizado, actividades: acts, acts: undefined, dias: undefined, sinActividad: undefined });
    };

    const leads = [
      lead({ nombre: 'Mariana López Ruiz', origen: 'Meta Ads', operacion: 'Compra', presupuesto: 3700000, credito: 'INFONAVIT', zona: 'Zapopan Norte', propiedadId: 'p5', etapa: 'visita', prioridad: 'Alta', email: 'mariana.lopez@ejemplo.com', dias: 6, acts: [['whatsapp', 'Le envié fotos de Cygnus 3 y la ficha técnica.'], ['llamada', 'Precalificada en INFONAVIT por ~$1.9 M. Completa con ahorro.']] }),
      lead({ nombre: 'Jorge Ramírez Torres', origen: 'WhatsApp', operacion: 'Compra', presupuesto: 5600000, credito: 'Bancario', zona: 'Capital Norte', propiedadId: 'p1', etapa: 'negociacion', prioridad: 'Alta', dias: 18, acts: [['visita', 'Visitó Casa Carrara con su esposa. Les encantó la terraza.'], ['nota', 'Ofrece $5.3 M. Propietario contesta el viernes.']] }),
      lead({ nombre: 'Ana Sofía Castillo', origen: 'Página web', operacion: 'Compra', presupuesto: 5100000, credito: 'Bancario', zona: 'Zapopan', propiedadId: 'p3', etapa: 'apartado', prioridad: 'Alta', email: 'anasofia@ejemplo.com', dias: 25, acts: [['visita', 'Segunda visita al depa, decidió apartar.'], ['nota', 'Apartó con $50,000. Crédito BBVA en proceso.']] }),
      lead({ nombre: 'Luis Fernando Gómez', origen: 'Referido', operacion: 'Compra', presupuesto: 4300000, credito: 'Contado', propiedadId: 'p7', etapa: 'ganado', dias: 40, sinActividad: 2, acts: [['nota', 'Pago de contado. Firma en notaría programada.']] }),
      lead({ nombre: 'Paola Medina', origen: 'Meta Ads', operacion: 'Renta', presupuesto: 30000, credito: 'Contado', zona: 'La Moraleja', propiedadId: 'p8', etapa: 'contactado', dias: 4, acts: [['visita', 'Vio Casa La Moraleja. Pregunta si aceptan mascotas.']] }),
      lead({ nombre: 'Ricardo Navarro', origen: 'Inmuebles24', operacion: 'Compra', presupuesto: 3800000, credito: 'INFONAVIT', zona: 'Zapopan Norte', propiedadId: 'p6', etapa: 'nuevo', dias: 2 }),
      lead({ nombre: 'Daniela Herrera', origen: 'Meta Ads', operacion: 'Compra', presupuesto: 3600000, credito: 'Cofinavit', propiedadId: 'p5', etapa: 'nuevo', prioridad: 'Media', dias: 1 }),
      lead({ nombre: 'Héctor Salazar', origen: 'Lona / letrero', operacion: 'Renta', presupuesto: 45000, credito: 'Contado', propiedadId: 'p11', etapa: 'visita', notas: 'Quiere abrir una taquería. Necesita salida de humo.', dias: 5 }),
      lead({ nombre: 'Valeria Ortiz', origen: 'WhatsApp', operacion: 'Compra', presupuesto: 8000000, credito: 'Bancario', zona: 'Coto Altanza', propiedadId: 'p2', etapa: 'contactado', prioridad: 'Alta', dias: 3 }),
      lead({ nombre: 'Miguel Ángel Flores', origen: 'Lamudi', operacion: 'Compra', presupuesto: 4000000, credito: 'FOVISSSTE', propiedadId: 'p4', etapa: 'negociacion', dias: 21, acts: [['llamada', 'Ya tiene su precalificación FOVISSSTE. Falta integrar expediente.']] }),
      lead({ nombre: 'Karla Jiménez', origen: 'Meta Ads', operacion: 'Compra', presupuesto: 3500000, credito: 'INFONAVIT', etapa: 'perdido', motivoPerdida: 'No calificó para crédito', prioridad: 'Baja', dias: 30, sinActividad: 12 }),
      lead({ nombre: 'Roberto Aguilar', origen: 'Llamada directa', operacion: 'Renta', presupuesto: 22000, credito: 'Contado', propiedadId: 'p10', etapa: 'ganado', dias: 35, sinActividad: 9 }),
      lead({ nombre: 'Fernanda Rivas', origen: 'Meta Ads', operacion: 'Compra', presupuesto: 4500000, credito: 'Bancario', zona: 'Zapopan', etapa: 'nuevo', dias: 0 }),
      lead({ nombre: 'Emilio Cárdenas', origen: 'Referido', operacion: 'Compra', presupuesto: 5000000, credito: 'Bancario', propiedadId: 'p1', etapa: 'contactado', prioridad: 'Media', dias: 14, sinActividad: 6, acts: [['llamada', 'Interesado, pero quiere ver opciones con 4 recámaras.']] }),
    ];

    const ev = (o) => Object.assign({ id: C.uid('e'), hora: '10:00', duracion: 60, leadId: null, propiedadId: null, notas: '', hecho: false }, o);
    const eventos = [
      ev({ titulo: 'Visita Modelo Cygnus 3', tipo: 'Visita', fecha: D(0), hora: '11:00', leadId: 'l1', propiedadId: 'p5' }),
      ev({ titulo: 'Respuesta del propietario a oferta', tipo: 'Llamada', fecha: D(0), hora: '17:00', leadId: 'l2', propiedadId: 'p1' }),
      ev({ titulo: 'Visita local comercial', tipo: 'Visita', fecha: D(1), hora: '10:00', leadId: 'l8', propiedadId: 'p11' }),
      ev({ titulo: 'Avalúo Torre Cibeles', tipo: 'Avalúo', fecha: D(1), hora: '13:00', leadId: 'l3', propiedadId: 'p3' }),
      ev({ titulo: 'Visita Casa Solares', tipo: 'Visita', fecha: D(2), hora: '12:00', leadId: 'l9', propiedadId: 'p2' }),
      ev({ titulo: 'Reunión para cerrar precio', tipo: 'Reunión', fecha: D(3), hora: '16:00', leadId: 'l10', propiedadId: 'p4' }),
      ev({ titulo: 'Firma de escrituras Andrómeda', tipo: 'Firma', fecha: D(5), hora: '11:00', leadId: 'l4', propiedadId: 'p7', notas: 'Notaría — confirmar dirección.' }),
      ev({ titulo: 'Seguimiento Emilio (4 recámaras)', tipo: 'Seguimiento', fecha: D(8), hora: '10:30', leadId: 'l14' }),
      ev({ titulo: 'Visita Casa La Moraleja', tipo: 'Visita', fecha: D(-1), hora: '10:00', leadId: 'l5', propiedadId: 'p8', hecho: true }),
      ev({ titulo: 'Primera llamada', tipo: 'Llamada', fecha: D(-3), hora: '13:00', leadId: 'l6', hecho: true }),
    ];

    const ta = (o) => Object.assign({ id: C.uid('t'), prioridad: 'Media', leadId: null, hecha: false }, o);
    const tareas = [
      ta({ titulo: 'Enviar ficha de Casa Solares', vence: D(0), prioridad: 'Alta', leadId: 'l9' }),
      ta({ titulo: 'Pedir recibos de nómina', vence: D(-1), prioridad: 'Alta', leadId: 'l10' }),
      ta({ titulo: 'Confirmar cita con valuador', vence: D(1), prioridad: 'Alta', leadId: 'l3' }),
      ta({ titulo: 'Subir fotos nuevas de Casa La Moraleja', vence: D(2) }),
      ta({ titulo: 'Renovar campaña de Meta Ads de Cygnus 3', vence: D(3) }),
      ta({ titulo: 'Llamar a Emilio con opciones de 4 recámaras', vence: D(-2), leadId: 'l14' }),
      ta({ titulo: 'Preguntar al propietario si acepta mascotas', vence: D(-1), leadId: 'l5', hecha: true }),
    ];

    const docs = (lista) => Object.fromEntries(C.DOCUMENTOS.map((d) => [d, lista.includes(d)]));
    const expedientes = [
      { id: 'x1', leadId: 'l3', propiedadId: 'p3', tipoCredito: 'Bancario', institucion: 'BBVA', montoCredito: 4075000, precioOperacion: 5094000, etapa: 'Avalúo', documentos: docs(['INE', 'CURP', 'Constancia de situación fiscal', 'Acta de nacimiento', 'Comprobante de domicilio', 'Recibos de nómina / estados de cuenta', 'Precalificación', 'Recibo de apartado firmado']), apartadoMonto: 50000, apartadoFecha: D(-4), folio: 'A-0003', comisionPct: 4, comisionEstatus: 'Pendiente', comisionFecha: '', notas: 'Ejecutivo BBVA: pedir avance cada lunes.', creado: T(-4) },
      { id: 'x2', leadId: 'l4', propiedadId: 'p7', tipoCredito: 'Contado', institucion: '', montoCredito: 0, precioOperacion: 4241240, etapa: 'Firma', documentos: docs(['INE', 'CURP', 'Constancia de situación fiscal', 'Acta de nacimiento', 'Comprobante de domicilio', 'Recibo de apartado firmado']), apartadoMonto: 30000, apartadoFecha: D(-20), folio: 'A-0002', comisionPct: 3, comisionEstatus: 'Pendiente', comisionFecha: '', notas: '', creado: T(-20) },
      { id: 'x3', leadId: 'l10', propiedadId: 'p4', tipoCredito: 'FOVISSSTE', institucion: 'FOVISSSTE', montoCredito: 2100000, precioOperacion: 3992170, etapa: 'Integración de expediente', documentos: docs(['INE', 'CURP', 'Precalificación']), apartadoMonto: null, apartadoFecha: '', folio: '', comisionPct: 3, comisionEstatus: 'Pendiente', comisionFecha: '', notas: '', creado: T(-6) },
      { id: 'x4', leadId: 'l12', propiedadId: 'p10', tipoCredito: 'Contado', institucion: '', montoCredito: 0, precioOperacion: 22000, etapa: 'Cerrado', documentos: docs(['INE', 'Comprobante de domicilio', 'Recibos de nómina / estados de cuenta']), apartadoMonto: 22000, apartadoFecha: D(-30), folio: 'A-0001', comisionPct: 100, comisionEstatus: 'Cobrada', comisionFecha: D(-26), notas: 'Renta: comisión = un mes.', creado: T(-30) },
    ];

    return {
      version: 1,
      demo: true,
      settings: { nombre: 'Diego Hernández', empresa: 'Hernández Inmobiliaria', telefono: '', email: '', ciudad: 'Zapopan, Jalisco', comisionDefault: 4, folioSiguiente: 4 },
      leads, propiedades, eventos, tareas, expedientes, archivos: [],
    };
  }

  function vacio() {
    const s = seed();
    return { version: 1, demo: false, settings: Object.assign(s.settings, { folioSiguiente: 1 }), leads: [], propiedades: [], eventos: [], tareas: [], expedientes: [], archivos: [] };
  }

  /* ---------- Almacenamiento ---------- */
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { console.warn('No se pudieron leer los datos guardados', e); }
    return seed();
  }
  C.db = load();
  C.db.archivos = C.db.archivos || [];

  C.save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(C.db));
      return true;
    } catch (e) {
      C.toast && C.toast('No hay espacio para guardar. Quita algunas fotos o exporta un respaldo.', 'err');
      return false;
    }
  };
  C.storageBytes = () => (localStorage.getItem(KEY) || '').length * 2;
  /* Primero se borran los archivos (con la lista actual) y luego los datos. */
  const limpiarArchivos = () => {
    if (C.blobClear) C.blobClear();
    if (C.borrarFotos) C.borrarFotos(C.db.propiedades.flatMap((p) => p.fotos || []));
  };
  C.vacio = vacio;
  C.resetDemo = () => { limpiarArchivos(); C.db = seed(); C.save(); };
  C.resetEmpty = () => { limpiarArchivos(); C.db = vacio(); C.save(); };
  C.importData = (obj) => {
    if (!obj || !Array.isArray(obj.leads) || !Array.isArray(obj.propiedades)) throw new Error('El archivo no parece un respaldo de este CRM.');
    const base = vacio();
    const { blobs, ...datos } = obj;
    C.db = Object.assign(base, datos, { settings: Object.assign(base.settings, obj.settings || {}) });
    C.db.archivos = C.db.archivos || [];
    C.save();
  };

  /* ---------- CRUD ---------- */
  C.get = (col, id) => (id ? C.db[col].find((x) => x.id === id) : undefined);
  C.add = (col, obj) => { obj.id = obj.id || C.uid(col[0]); C.db[col].unshift(obj); C.save(); return obj; };
  C.update = (col, id, patch) => { const o = C.get(col, id); if (o) { Object.assign(o, patch); C.save(); } return o; };
  C.del = (col, id) => { C.db[col] = C.db[col].filter((x) => x.id !== id); C.save(); };

  C.eliminarLead = (id) => {
    C.db.leads = C.db.leads.filter((l) => l.id !== id);
    C.db.tareas = C.db.tareas.filter((t) => t.leadId !== id);
    if (C.borrarArchivosExp) C.borrarArchivosExp(C.db.expedientes.filter((x) => x.leadId === id).map((x) => x.id));
    C.db.expedientes = C.db.expedientes.filter((x) => x.leadId !== id);
    C.db.eventos.forEach((e) => { if (e.leadId === id) e.leadId = null; });
    C.save();
  };
  C.eliminarPropiedad = (id) => {
    const prop = C.get('propiedades', id);
    if (prop && C.borrarFotos) C.borrarFotos(prop.fotos);
    const docs = (C.db.archivos || []).filter((a) => a.propId === id);
    if (docs.length) { C.db.archivos = C.db.archivos.filter((a) => a.propId !== id); docs.forEach((a) => C.blobDel(a.id).catch(() => {})); }
    C.db.propiedades = C.db.propiedades.filter((p) => p.id !== id);
    C.db.leads.forEach((l) => { if (l.propiedadId === id) l.propiedadId = null; });
    C.db.eventos.forEach((e) => { if (e.propiedadId === id) e.propiedadId = null; });
    C.db.expedientes.forEach((x) => { if (x.propiedadId === id) x.propiedadId = null; });
    C.save();
  };

  C.eliminarExpediente = (id) => {
    if (C.borrarArchivosExp) C.borrarArchivosExp([id]);
    C.db.expedientes = C.db.expedientes.filter((x) => x.id !== id);
    C.save();
  };

  C.logActividad = (leadId, tipo, texto) => {
    const l = C.get('leads', leadId);
    if (!l) return;
    const fecha = new Date().toISOString();
    l.actividades.unshift({ id: C.uid('a'), tipo, texto, fecha });
    l.actualizado = fecha;
    C.save();
  };

  /* ---------- Reglas de negocio ---------- */
  C.etapa = (id) => C.ETAPAS.find((e) => e.id === id) || C.ETAPAS[0];
  C.activo = (l) => l.etapa !== 'ganado' && l.etapa !== 'perdido';
  C.colorEstatus = (s) => (C.ESTATUS_PROP.find((x) => x.id === s) || {}).color || '#64748b';
  C.colorEvento = (t) => (C.TIPOS_EVENTO.find((x) => x.id === t) || {}).color || '#64748b';
  C.valorLead = (l) => {
    const p = C.get('propiedades', l.propiedadId);
    if (p && p.operacion === (l.operacion === 'Renta' ? 'Renta' : 'Venta')) return p.precio || 0;
    return l.presupuesto || 0;
  };
  C.comisionExp = (x) => Math.round(((x.precioOperacion || 0) * (x.comisionPct || 0)) / 100);
  C.docsCompletos = (x) => C.DOCUMENTOS.filter((d) => (x.documentos || {})[d]).length;
  C.nuevoFolio = () => {
    const n = C.db.settings.folioSiguiente || 1;
    C.db.settings.folioSiguiente = n + 1;
    return 'A-' + String(n).padStart(4, '0');
  };
  C.ordenEventos = (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);

  /* ---------- Equipo y permisos ----------
     En modo local (sin nube) eres el administrador. En la nube, la base de datos
     ya filtra lo que ve cada asesor; aquí solo se ajusta la pantalla. */
  C.esAdmin = () => !C.nube || C.nube.rol === 'admin';
  // Algunos asesores solo trabajan leads: no ven propiedades (equipo.ve_propiedades, ver supabase/fase3d-propiedades.sql).
  C.vePropiedades = () => C.esAdmin() || C.nube.vePropiedades !== false;
  // CRM sin marca (equipo.sin_marca, ver supabase/fase3e-sin-marca.sql): sin nombre ni datos de la inmobiliaria.
  C.sinMarca = () => !C.esAdmin() && !!C.nube.sinMarca;
  // Asesor de "solo sus propiedades": ve únicamente las que él da de alta; sin bolsa ni página web.
  C.soloSus = () => !C.esAdmin() && !!(C.nube && C.nube.soloSus);
  /* Espacios (ver supabase/fase4-espacios.sql): Hernández Inmobiliaria y cada cliente que compra el CRM
     tienen su propio espacio; nadie ve los datos de otro. La cuenta master es la única administradora de Hernández. */
  C.HDEZ = '00000000-0000-0000-0000-000000000001';
  C.esCliente = () => !!(C.nube && C.nube.espacio && C.nube.espacio !== C.HDEZ);
  C.esDueno = () => !!C.nube && !C.esCliente() && C.nube.rol === 'admin';
  // Marca de Hernández (logo, nombre, machote del contrato): nunca a un cliente ni a un asesor sin marca.
  C.marcaHdez = () => !C.esCliente() && !C.sinMarca();
  // Logo de la inmobiliaria del cliente (lo sube su líder en Ajustes).
  C.logoCliente = () => (C.esCliente() && C.db.settings.logo) || '';
  C.empresa = () => (C.sinMarca() ? '' : C.db.settings.empresa || '');
  C.telOficina = () => (C.sinMarca() ? '' : C.db.settings.telefono || '');
  C.miId = () => (C.nube && C.nube.usuario ? C.nube.usuario.id : null);
  C.equipo = () => (C.nube && C.nube.equipo) || [];
  C.hayEquipo = () => C.esAdmin() && C.equipo().length > 1; // ¿mostrar columnas y filtros de asesor?
  C.miNombre = () => (C.nube && !C.esAdmin() && C.nube.nombre) || C.db.settings.nombre;
  // Nombre de la cuenta dentro del CRM (puede decir "Admin"); a los clientes siempre se les muestra C.miNombre().
  C.nombreCuenta = () => {
    const m = C.equipo().find((e) => e.user_id === C.miId());
    return (m && m.nombre) || C.miNombre();
  };
  C.nombreAsesor = (uid) => {
    if (!uid) return 'Sin asignar';
    const m = C.equipo().find((e) => e.user_id === uid);
    if (m) return m.nombre;
    const n = C.nube && C.nube.nombres && C.nube.nombres[uid]; // un asesor conoce el nombre de sus compañeros
    return n || 'Ex asesor';
  };

  /* ---------- Propiedades opcionadas por asesores (ver supabase/fase3i-propiedades-asesores.sql) ----------
     Un asesor da de alta las propiedades que opciona y solo edita esas; el administrador edita todas. */
  C.puedeAltaProp = () => C.esAdmin() || C.vePropiedades();
  C.puedeEditarProp = (p) => C.esAdmin() || (!!p && C.vePropiedades() && !!C.miId() && p.opciono === C.miId());
  // Reparto de la nota de Diego, solo entre Diego Hernández Romo y Miguel Quintero:
  // del 5% se aparta 1% de publicidad; si vende quien la opcionó: 3% para él y 1% para el otro;
  // si vende el otro: 2% y 2%. Con otra comisión total se reparte en la misma proporción.
  C.PAR_REPARTO = ['7765e2a9-1ae4-4572-b122-09d00dfe566f', '13012545-ba4a-49e8-a1eb-f4ce6d1a8704'];
  // Propiedad compartida: otra inmobiliaria o asesor tiene la exclusiva y nos da la mitad de su comisión.
  // p.comision es lo que cobran ellos; C.comisionNuestra es lo que nos toca.
  C.PARTE_COMPARTIDA = 0.5;
  C.comisionNuestra = (p) => {
    const c = Number(p && p.comision) || 0;
    return p && p.compartida ? Math.round(c * C.PARTE_COMPARTIDA * 100) / 100 : c;
  };
  C.repartoProp = (p) => {
    if (!p || !C.PAR_REPARTO.includes(p.opciono)) return null;
    const T = C.comisionNuestra(p); // compartida: la misma regla sobre la mitad que nos toca
    const base = ((Number(p.precio) || 0) * T) / 100;
    const parte = (f) => ({ pct: Math.round(T * f * 100) / 100, monto: Math.round(base * f) });
    const companero = C.PAR_REPARTO.find((u) => u !== p.opciono);
    return {
      total: parte(1), publicidad: parte(0.2), opciono: p.opciono, companero, vendio: p.vendio || '',
      vendeEl: { opciono: parte(0.6), otro: parte(0.2) }, // vende quien la opcionó
      vendeOtro: { opciono: parte(0.4), otro: parte(0.4) }, // vende otro asesor
    };
  };
  // Las citas, tareas y expedientes pertenecen al asesor de su lead.
  C.asesorDe = (r) => {
    const l = r && r.leadId && C.get('leads', r.leadId);
    if (l) return l.asesor || null;
    if (r && r.expId) return C.asesorDe(C.get('expedientes', r.expId));
    return (r && r.asesor) || null;
  };
  C.optsAsesores = (vacio = true) => [
    ...(vacio ? [{ value: '', label: 'Sin asignar' }] : []),
    ...C.equipo().slice().sort((a, b) => (a.rol === 'admin' ? -1 : b.rol === 'admin' ? 1 : a.nombre.localeCompare(b.nombre)))
      .map((e) => ({ value: e.user_id, label: e.rol === 'admin' ? `${e.nombre} (tú)` : e.nombre })),
  ];
})(window.CRM);
