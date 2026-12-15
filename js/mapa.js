/* Mapas del CRM (Bolsa inmobiliaria y ubicación de cada propiedad).
   · Usa Leaflet con el mapa libre de OpenStreetMap; se carga solo cuando alguien abre un mapa.
   · La ubicación exacta (p.mapa = {lat, lng}) la pone quien sube la propiedad y solo la ve su espacio.
     En la Bolsa se muestra únicamente la ZONA (redondeada a ~500 m), nunca el punto exacto.
   · Si una propiedad no tiene ubicación, se busca su colonia en OpenStreetMap (se guarda en este dispositivo). */
(function (C) {
  const LEAFLET = 'https://unpkg.com/leaflet@1.9.4/dist/';
  const SRI_JS = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
  const SRI_CSS = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
  C.MAPA_CENTRO = [20.69, -103.39]; // Guadalajara / Zapopan
  C.ZONA_RADIO = 600; // metros del círculo de zona aproximada

  let cargando = null;
  C.cargarMapa = () => {
    if (window.L) return Promise.resolve(window.L);
    if (cargando) return cargando;
    cargando = new Promise((ok, mal) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = LEAFLET + 'leaflet.css'; css.integrity = SRI_CSS; css.crossOrigin = '';
      document.head.appendChild(css);
      const s = document.createElement('script');
      s.src = LEAFLET + 'leaflet.js'; s.integrity = SRI_JS; s.crossOrigin = '';
      s.onload = () => ok(window.L);
      s.onerror = () => { cargando = null; mal(new Error('No se pudo cargar el mapa. Revisa tu internet.')); };
      document.head.appendChild(s);
    });
    return cargando;
  };

  C.mapaBase = (L, caja, centro, zoom) => {
    const m = L.map(caja, { scrollWheelZoom: true, zoomControl: true }).setView(centro || C.MAPA_CENTRO, zoom || 11);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(m);
    return m;
  };

  /* Zona aproximada: se redondea a una cuadrícula de ~550 m para no revelar el punto exacto. */
  const PASO = 0.005;
  C.zonaDe = (mapa) => {
    if (!mapa || !isFinite(mapa.lat) || !isFinite(mapa.lng)) return null;
    const r = (v) => Math.round(v / PASO) * PASO;
    return { lat: +r(+mapa.lat).toFixed(3), lng: +r(+mapa.lng).toFixed(3) };
  };

  /* Coordenadas desde un enlace de Google Maps o un texto "20.67, -103.35". */
  C.coordsDeTexto = (txt) => {
    const t = decodeURIComponent(String(txt || ''));
    const pats = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /@(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /[?&](?:q|query|ll|destination)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/, /^\s*(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/];
    for (const p of pats) {
      const m = t.match(p);
      if (m) {
        const lat = +m[1], lng = +m[2];
        if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) return { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
      }
    }
    return null;
  };

  /* Busca una colonia en OpenStreetMap (una búsqueda por segundo; el resultado se guarda en este dispositivo). */
  const CLAVE_GEO = 'crm-geo-colonias';
  let geoCache;
  try { geoCache = JSON.parse(localStorage.getItem(CLAVE_GEO) || '{}'); } catch { geoCache = {}; }
  let ultimaBusqueda = 0;
  C.geoColonia = async (colonia, ciudad) => {
    const partes = [colonia, ciudad].map((s) => String(s || '').trim()).filter(Boolean);
    if (!partes.length) return null;
    const q = partes.join(', ') + (/jalisco/i.test(partes.join(' ')) ? '' : ', Jalisco') + ', México';
    const k = q.toLowerCase();
    if (k in geoCache) return geoCache[k];
    const espera = 1100 - (Date.now() - ultimaBusqueda);
    if (espera > 0) await new Promise((r) => setTimeout(r, espera));
    ultimaBusqueda = Date.now();
    let res = null;
    try {
      const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=mx&accept-language=es&q=' + encodeURIComponent(q));
      const j = await r.json();
      if (j && j[0]) res = { lat: +(+j[0].lat).toFixed(5), lng: +(+j[0].lon).toFixed(5) };
    } catch { return null; } // sin internet: no se guarda, se reintenta después
    geoCache[k] = res;
    try { localStorage.setItem(CLAVE_GEO, JSON.stringify(geoCache)); } catch { /* lleno */ }
    return res;
  };

  /* Enlace para abrir un punto o una búsqueda en Google Maps (app del celular o página web). */
  C.googleMapsUrl = (punto, texto) => {
    if (punto && isFinite(punto.lat) && isFinite(punto.lng)) return 'https://www.google.com/maps/search/?api=1&query=' + punto.lat + ',' + punto.lng;
    const t = String(texto || '').trim();
    if (!t) return '';
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(t + (/jalisco/i.test(t) ? '' : ', Jalisco') + (/m[eé]xico/i.test(t) ? '' : ', México'));
  };

  /* Qué buscar en Google Maps cuando la propiedad no tiene ubicación marcada:
     la colonia o fraccionamiento; si la colonia solo repite el municipio ("Zapopan, Jalisco." o "Zapopan Norte"),
     el nombre de la propiedad (suele ser el del desarrollo, p. ej. "Casa Argenta Mirador Residencial").
     conDireccion: solo para las propiedades propias (en la Bolsa nunca se usa la dirección). */
  const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  C.lugarMaps = (x, conDireccion) => {
    const ciudad = String(x.ciudad || '').trim();
    const col = String(x.colonia || '').trim();
    const sobra = new Set(['jalisco', 'jal', 'mexico', 'mx', 'norte', 'sur', 'oriente', 'poniente', 'centro', 'zona', ...sinAcentos(ciudad).split(/[^a-z0-9]+/)]);
    const generica = !sinAcentos(col).split(/[^a-z0-9]+/).filter((w) => w && !sobra.has(w)).length;
    const lugar = conDireccion && x.direccion ? [x.direccion, col] : [generica ? x.titulo : col];
    const partes = lugar.map((s) => String(s || '').trim().replace(/[.,\s]+$/, '')).filter(Boolean);
    if (ciudad && !partes.some((s) => sinAcentos(s).includes(sinAcentos(ciudad)))) partes.push(ciudad);
    return partes.join(', ');
  };

  /* Precio corto para la etiqueta del mapa: $3.6 M, $850 k, $18 k */
  C.precioCorto = (n) => {
    n = Number(n) || 0;
    if (!n) return '—';
    if (n >= 1e6) return '$' + (Math.round(n / 1e5) / 10).toString() + ' M';
    if (n >= 1e3) return '$' + Math.round(n / 1e3) + ' k';
    return '$' + n;
  };
})(window.CRM);
