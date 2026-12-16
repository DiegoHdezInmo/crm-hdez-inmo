<?php
/* Entrega cada sección de hernandezinmobiliaria.com ya con su título, su texto y sus datos para buscadores.
   La página se ve igual: al terminar de cargar, la aplicación (assets/index-crm….js) toma su lugar.
   · Las secciones fijas salen de api/partes/*.php (copia de cómo se ven; ver seo-2026-12-15/LEEME.txt).
   · Las propiedades salen del CRM, con los mismos datos públicos que api/propiedades.php.
   · Lo que no existe responde 404. Si algo falla, se entrega index.html como antes. */
define('HDEZ', 1);
const WEB = 'https://hernandezinmobiliaria.com';
// Las 7 fijas conservan su dirección aunque cambie su nombre en el CRM (igual que src/data/properties.js).
const FIJAS = [1 => 'casa-carrara', 2 => 'casa-solares', 3 => 'cobalto', 4 => 'cygnus-3', 5 => 'adhara', 6 => 'andromeda', 7 => 'depa-torre-cibeles-1'];
const OG = ['casa-carrara' => 'casa-carrara', 'casa-solares' => 'casa-solares', 'cobalto' => 'modelo-cobalto', 'cygnus-3' => 'modelo-cygnus-3',
  'adhara' => 'modelo-adhara', 'andromeda' => 'modelo-andromeda', 'depa-torre-cibeles-1' => 'depa-torre-cibeles-1'];
const SECCIONES = [
  '' => ['inicio', 'Casas en venta en Zapopan y Guadalajara | Hernández Inmobiliaria', 'Encuentra tu propiedad ideal en venta o renta con Hernández Inmobiliaria. Más de 5 años de experiencia en el mercado inmobiliario de Guadalajara.', 'Inicio'],
  'servicios' => ['servicios', 'Servicios - Hernández Inmobiliaria', 'Descubre nuestros servicios integrales de compra, venta y renta de propiedades. Asesoría profesional en cada paso del proceso.', 'Servicios'],
  'propiedades' => ['', 'Casas y departamentos en Zapopan y Guadalajara | Hernández Inmobiliaria', 'Explora nuestro catálogo de propiedades en venta y renta. Encuentra tu hogar ideal en Guadalajara con Hernández Inmobiliaria.', 'Propiedades'],
  'vende-o-renta-tu-propiedad' => ['vende', 'Vende o renta tu propiedad - Hernández Inmobiliaria', '¿Quieres vender o rentar tu casa, departamento o terreno en Guadalajara o Zapopan? Déjanos tus datos y un asesor te contacta para valuarla y promoverla.', 'Vende o renta'],
  'nosotros' => ['nosotros', 'Nosotros - Hernández Inmobiliaria', 'Conoce la historia de Hernández Inmobiliaria. Más de 5 años de experiencia ayudando a familias a encontrar su hogar ideal en Guadalajara.', 'Nosotros'],
  'contacto' => ['contacto', 'Contacto - Hernández Inmobiliaria', 'Contáctanos para recibir asesoría personalizada. Estamos listos para ayudarte a encontrar tu propiedad ideal.', 'Contacto'],
  'aviso-de-privacidad' => ['aviso', 'Aviso de Privacidad - Hernández Inmobiliaria', 'Aviso de Privacidad de Hernández Inmobiliaria: qué datos personales recabamos, para qué los usamos y cómo ejercer tus derechos.', 'Aviso de Privacidad'],
];

function e($t) { return htmlspecialchars((string) $t, ENT_QUOTES, 'UTF-8'); }
function direccion($t) {
  $t = strtr(mb_strtolower((string) $t, 'UTF-8'), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n', 'à' => 'a', 'è' => 'e', 'ì' => 'i', 'ò' => 'o', 'ù' => 'u', 'ç' => 'c']);
  return trim(preg_replace('/[^a-z0-9]+/', '-', $t), '-');
}
function absoluta($u) { return strpos((string) $u, '/') === 0 ? WEB . $u : (string) $u; }
function corta($t, $n) {
  $t = trim(preg_replace('/\s+/u', ' ', (string) $t));
  if (mb_strlen($t) <= $n) return $t;
  $c = mb_substr($t, 0, $n); $p = mb_strrpos($c, ' ');
  return rtrim(mb_substr($c, 0, $p ?: $n), ' ,.;:') . '…';
}
function parte($n) { ob_start(); include __DIR__ . '/partes/' . $n . '.php'; return ob_get_clean(); }

/* Propiedades públicas tal como las manda api/propiedades.php (null = no se pudieron leer). */
function delCRM() {
  $cache = sys_get_temp_dir() . '/hdez-propiedades-web.json';
  if (is_file($cache) && time() - filemtime($cache) < 300) {
    $d = json_decode((string) file_get_contents($cache), true);
    if (is_array($d) && $d) return $d;
  }
  $ch = curl_init(WEB . '/api/propiedades.php?m=' . floor(time() / 60));
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 4]);
  $r = curl_exec($ch); $ok = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200; curl_close($ch);
  $d = $ok ? json_decode((string) $r, true) : null;
  if (is_array($d) && $d) return $d;
  $d = is_file($cache) ? json_decode((string) file_get_contents($cache), true) : null;
  return is_array($d) && $d ? $d : null;
}
/* dirección => propiedad, con las mismas reglas que la aplicación. */
function catalogo($crudo) {
  $fijas = []; $nuevas = [];
  foreach ($crudo as $p) {
    if (!is_array($p) || !empty($p['ocultar'])) continue;
    if (!empty($p['fija'])) { if (isset(FIJAS[(int) $p['fija']]) && !empty($p['title'])) $fijas[FIJAS[(int) $p['fija']]] = $p; }
    elseif (!empty($p['title'])) $nuevas[direccion($p['title'])] = $p;
  }
  $orden = []; foreach ([1, 2, 7, 3, 4, 5, 6] as $n) if (isset($fijas[FIJAS[$n]])) $orden[FIJAS[$n]] = $fijas[FIJAS[$n]]; // como en properties.js
  return $orden + array_diff_key($nuevas, array_flip(FIJAS));
}

// ---------- Datos para buscadores (schema.org) ----------
function negocio() {
  return ['@type' => 'RealEstateAgent', '@id' => WEB . '/#negocio', 'name' => 'Hernández Inmobiliaria', 'url' => WEB . '/',
    'logo' => WEB . '/images/logo-hernandez.png', 'image' => WEB . '/images/og-inicio.jpg',
    'description' => 'Casas y departamentos en venta y renta en Guadalajara y Zapopan. Asesoría personalizada en cada paso.',
    'telephone' => '+523333159117', 'email' => 'contacto@hernandezinmobiliaria.com',
    'address' => ['@type' => 'PostalAddress', 'addressLocality' => 'Guadalajara', 'addressRegion' => 'Jalisco', 'addressCountry' => 'MX'],
    'areaServed' => [['@type' => 'City', 'name' => 'Zapopan'], ['@type' => 'City', 'name' => 'Guadalajara']],
    'openingHoursSpecification' => ['@type' => 'OpeningHoursSpecification', 'dayOfWeek' => ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], 'opens' => '09:00', 'closes' => '19:00'],
    'sameAs' => ['https://www.facebook.com/Hernandez.Inmobiliaria1', 'https://www.instagram.com/hernandez_inmobiliaria1/']];
}
function migas($pasos) {
  $l = [];
  foreach ($pasos as $i => [$n, $u]) $l[] = ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $n, 'item' => WEB . $u];
  return ['@type' => 'BreadcrumbList', 'itemListElement' => $l];
}
function anuncio($p, $url) {
  $texto = mb_strtolower($p['title'] . ' ' . ($p['description'] ?? ''), 'UTF-8');
  $que = ['@type' => preg_match('/\b(depa|departamento)/u', $texto) ? 'Apartment' : (preg_match('/\bcasa/u', $texto) ? 'House' : 'Accommodation'), 'name' => $p['title']];
  $lugar = array_map('trim', explode(',', (string) ($p['location'] ?? '')));
  $que['address'] = ['@type' => 'PostalAddress', 'addressLocality' => end($lugar) ?: 'Zapopan', 'addressRegion' => 'Jalisco', 'addressCountry' => 'MX'];
  if (is_numeric($p['bedrooms'] ?? null)) $que['numberOfBedrooms'] = (int) $p['bedrooms'];
  if (is_numeric($p['bathrooms'] ?? null)) $que['numberOfFullBathrooms'] = (int) $p['bathrooms'];
  if (preg_match('/^([\d.,]+) m²$/u', (string) ($p['area'] ?? ''), $m)) $que['floorSize'] = ['@type' => 'QuantitativeValue', 'value' => (float) str_replace(',', '', $m[1]), 'unitCode' => 'MTK'];
  $r = ['@type' => 'RealEstateListing', 'url' => $url, 'name' => $p['title'], 'description' => $p['description'] ?? '', 'inLanguage' => 'es-MX',
    'image' => array_map('absoluta', array_slice((array) ($p['images'] ?? []), 0, 6)), 'about' => $que, 'provider' => ['@id' => WEB . '/#negocio']];
  if (preg_match('/^\$([\d,]+)$/', (string) ($p['price'] ?? ''), $m) && (int) str_replace(',', '', $m[1]) > 0) {
    $r['offers'] = ['@type' => 'Offer', 'price' => (int) str_replace(',', '', $m[1]), 'priceCurrency' => 'MXN', 'url' => $url,
      'businessFunction' => ($p['type'] ?? '') === 'Renta' ? 'http://purl.org/goodrelations/v1#LeaseOut' : 'http://purl.org/goodrelations/v1#Sell', 'seller' => ['@id' => WEB . '/#negocio']];
  }
  return $r;
}

// ---------- Lo que se ve mientras carga la aplicación ----------
function icono($d, $c) { return '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="' . $c . '">' . $d . '</svg>'; }
const PIN = '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"></path><circle cx="12" cy="10" r="3"></circle>';
function datos($p) {
  $l = [['Recámaras', $p['bedrooms'] ?? null], [($p['bathrooms'] ?? 0) == 1 ? 'Baño completo' : 'Baños completos', $p['bathrooms'] ?? null],
    [($p['halfBathrooms'] ?? 0) == 1 ? 'Medio baño' : 'Medios baños', $p['halfBathrooms'] ?? null], ['Estacionamientos', $p['parking'] ?? null],
    [($p['areaLabel'] ?? '') ?: 'Construcción', $p['area'] ?? null], ['Terreno', $p['land'] ?? null]];
  return array_values(array_filter($l, function ($x) { return !empty($x[1]); }));
}
function tarjeta($dir, $p) {
  $u = '/propiedad/' . $dir;
  $h = '<div class="group bg-card rounded-2xl overflow-hidden shadow-lg flex flex-col h-full"><a aria-label="Ver detalles de ' . e($p['title']) . '" class="relative block h-56 overflow-hidden cursor-pointer" href="' . e($u) . '">'
    . '<img src="' . e($p['image'] ?? '') . '" alt="' . e($p['title']) . '" loading="lazy" class="w-full h-full object-cover"><div class="inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold border-transparent shadow absolute top-4 right-4 bg-primary text-primary-foreground">' . e($p['type'] ?? '') . '</div></a>'
    . '<div class="p-5 sm:p-6 flex flex-col flex-grow"><h3 class="text-xl font-semibold text-card-foreground mb-2 leading-snug">' . e($p['title']) . '</h3><div class="flex items-start space-x-2 mb-3">' . icono(PIN, 'h-4 w-4 text-muted-foreground mt-1 flex-shrink-0')
    . '<p class="text-sm text-muted-foreground">' . e($p['location'] ?? '') . '</p></div><p class="text-sm text-card-foreground/80 mb-4 leading-relaxed line-clamp-2">' . e($p['description'] ?? '') . '</p><div class="flex flex-wrap items-center gap-x-4 gap-y-1 mb-4 text-sm text-muted-foreground">';
  foreach (datos($p) as [$n, $v]) $h .= '<span>' . e($v) . ' ' . e(mb_strtolower($n, 'UTF-8')) . '</span>';
  return $h . '</div><div class="mt-auto"><p class="text-2xl font-bold text-primary mb-4">' . e($p['price'] ?? '') . (($p['type'] ?? '') === 'Renta' ? ' / mes' : '') . '</p><a class="text-sm font-medium text-primary" href="' . e($u) . '">Ver detalles</a></div></div></div>';
}
function marco($main) { return '<div class="min-h-screen flex flex-col bg-background">' . parte('cabecera') . $main . parte('pie') . '</div>'; }
function verLista($cat) {
  $h = '<main class="flex-grow"><section class="bg-gradient-to-b from-primary/5 to-background py-14 md:py-20"><div class="container mx-auto px-4 sm:px-6 lg:px-8"><div class="max-w-3xl mx-auto text-center"><h1 class="text-4xl md:text-5xl font-bold text-foreground mb-6 leading-tight" style="letter-spacing:-0.02em">Descubre tu próximo hogar</h1><p class="text-lg text-muted-foreground leading-relaxed">Explora nuestro catálogo de propiedades cuidadosamente seleccionadas en las mejores ubicaciones</p></div></div></section>'
    . '<section class="py-14 md:py-20 bg-background"><div class="container mx-auto px-4 sm:px-6 lg:px-8"><div class="w-full"><div class="mb-8 md:mb-12" style="height:2.25rem"></div><div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">';
  foreach ($cat as $d => $p) $h .= tarjeta($d, $p);
  return marco($h . '</div></div></div></section></main>');
}
function verFicha($dir, $p, $cat) {
  $fotos = (array) ($p['images'] ?? []); $renta = ($p['type'] ?? '') === 'Renta';
  $h = '<main class="flex-grow pb-24"><div class="container mx-auto px-4 sm:px-6 lg:px-8 pt-8"><div class="flex items-center space-x-2 text-sm text-muted-foreground mb-8"><a href="/">Inicio</a><span>/</span><a href="/propiedades">Propiedades</a><span>/</span><span class="text-foreground truncate max-w-[200px] sm:max-w-none">' . e($p['title']) . '</span></div>'
    . '<div class="mb-6"><a href="/propiedades" class="inline-flex items-center h-9 text-sm font-medium text-muted-foreground">Volver a propiedades</a></div><div class="grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-12"><div class="lg:col-span-2 space-y-10"><div class="space-y-4"><div class="flex flex-wrap gap-3 items-center"><div class="inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold border-transparent text-primary-foreground shadow ' . ($renta ? 'bg-green-600' : 'bg-primary') . '">' . e($p['type'] ?? '') . '</div></div>'
    . '<h1 class="text-3xl md:text-4xl lg:text-5xl font-bold text-foreground leading-tight" style="letter-spacing:-0.02em">' . e($p['title']) . '</h1><div class="flex items-start text-muted-foreground text-base sm:text-lg">' . icono(PIN, 'h-5 w-5 mr-2 mt-0.5 shrink-0 text-primary') . e($p['location'] ?? '') . '</div><div class="pt-2"><span class="text-3xl sm:text-4xl font-bold text-primary">' . e($p['price'] ?? '') . '</span>' . ($renta ? '<span class="text-lg text-muted-foreground ml-2">/ mes</span>' : '') . '</div></div>';
  if ($fotos) $h .= '<div class="relative rounded-2xl overflow-hidden bg-muted aspect-[4/3] md:aspect-[16/9]"><img src="' . e($fotos[0]) . '" alt="' . e($p['title'] . ', foto 1 de ' . count($fotos)) . '" class="w-full h-full object-contain"></div>';
  $h .= '<div class="flex flex-wrap justify-center gap-3 sm:gap-4 py-6 border-y">';
  foreach (datos($p) as [$n, $v]) $h .= '<div class="basis-[calc(50%-0.375rem)] sm:basis-[calc(33.333%-0.667rem)] min-w-0 flex flex-col items-center justify-center p-4 bg-muted/50 rounded-xl text-center"><span class="font-semibold">' . e($v) . '</span><span class="text-xs text-muted-foreground">' . e($n) . '</span></div>';
  $h .= '</div><div><h2 class="text-2xl font-bold mb-4">Descripción de la propiedad</h2><p class="text-foreground/80 leading-relaxed text-base sm:text-lg">' . e($p['description'] ?? '') . '</p>';
  if (!empty($p['details'])) {
    $h .= '<dl class="mt-6 space-y-4">';
    foreach ($p['details'] as $x) $h .= '<div><dt class="font-semibold text-foreground">' . e($x['label'] ?? '') . '</dt><dd class="text-foreground/80 leading-relaxed">' . e($x['text'] ?? '') . '</dd></div>';
    $h .= '</dl>';
  }
  $h .= '</div>';
  if (!empty($p['amenities'])) {
    $h .= '<div><h2 class="text-2xl font-bold mb-4">Amenidades</h2><ul class="grid grid-cols-1 md:grid-cols-2 gap-4">';
    foreach ($p['amenities'] as $a) $h .= '<li class="flex items-center space-x-3 text-foreground/80"><span>' . e($a) . '</span></li>';
    $h .= '</ul></div>';
  }
  $h .= '</div><div class="lg:col-span-1"></div></div><section class="mt-16"><h2 class="text-2xl font-bold mb-4">Más propiedades</h2><ul class="space-y-4">';
  foreach ($cat as $d => $x) if ($d !== $dir) $h .= '<li><a class="text-primary" href="/propiedad/' . e($d) . '">' . e($x['title'] . ' · ' . ($x['location'] ?? '')) . '</a></li>';
  return marco($h . '</ul></section></div></main>');
}

// ---------- Armado ----------
function entregar($plantilla, $o) {
  $h = $plantilla;
  $poner = function ($patron, $nuevo) use (&$h) { $h = preg_replace_callback($patron, function () use ($nuevo) { return $nuevo; }, $h, 1); };
  $poner('#<title>.*?</title>#s', '<title>' . e($o['titulo']) . '</title>');
  // data-react-helmet: la aplicación reemplaza esta descripción en vez de agregar otra.
  $extra = $o['codigo'] === 200 ? "\n\t\t" . '<link rel="canonical" href="' . e($o['url']) . '" />' : "\n\t\t" . '<meta name="robots" content="noindex" />';
  $poner('#<meta name="description"[^>]*>#', '<meta data-react-helmet="true" name="description" content="' . e($o['desc']) . '" />' . $extra);
  $og = ['og:title' => $o['ogTitulo'] ?? $o['titulo'], 'og:description' => $o['desc'], 'og:url' => $o['url'], 'og:image' => $o['imagen'], 'og:image:secure_url' => $o['imagen']];
  foreach ($og as $k => $v) if ($v) $poner('#<meta property="' . preg_quote($k, '#') . '" content="[^"]*" />#', '<meta property="' . $k . '" content="' . e($v) . '" />');
  if (!empty($o['ld'])) $poner('#</head>#', '<script type="application/ld+json">' . json_encode(['@context' => 'https://schema.org', '@graph' => $o['ld']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) . "</script>\n\t</head>");
  if ($o['crudo']) { // las propiedades ya van en la página: la aplicación no tiene que pedirlas otra vez
    $js = json_encode($o['crudo'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
    if ($js) $poner('#<script type="module">/\* Propiedades publicadas desde el CRM#', '<script>window.__HDEZ_PROPS = ' . $js . "; window.__HDEZ_YA = true; setTimeout(function () { window.__HDEZ_YA = false; }, 6000);</script>\n" . '<script type="module">/* Propiedades publicadas desde el CRM');
    $h = str_replace('try { const c = new AbortController();', 'if (!window.__HDEZ_PROPS) try { const c = new AbortController();', $h);
  }
  if (!empty($o['sinApp'])) $h = preg_replace('#<script type="module">.*?</script>#s', '', $h);
  if (!empty($o['cuerpo'])) $poner('#<div id="root"></div>#', '<div id="root">' . $o['cuerpo'] . '</div>');
  if (!$h || strpos($h, '<title>') === false) throw new Exception('plantilla');
  http_response_code($o['codigo']);
  header('Content-Type: text/html; charset=utf-8');
  echo $h;
}

$plantilla = (string) @file_get_contents(dirname(__DIR__) . '/index.html');
try {
  $ruta = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? '/'), PHP_URL_PATH);
  if ($ruta === '/api/pagina.php') $ruta = (string) ($_GET['ruta'] ?? '/');
  $ruta = trim(preg_replace('#(^|/)index\.html$#', '', rawurldecode($ruta)), '/');
  $crudo = delCRM();
  $cat = $crudo ? catalogo($crudo) : [];
  $o = ['codigo' => 200, 'url' => WEB . '/' . $ruta, 'imagen' => '', 'crudo' => $crudo];

  if (isset(SECCIONES[$ruta])) {
    [$parte, $o['titulo'], $o['desc'], $nombre] = SECCIONES[$ruta];
    if ($ruta === '') $o['ogTitulo'] = 'Hernández Inmobiliaria - Tu hogar ideal te espera';
    $o['ld'] = [negocio()];
    if ($ruta !== '') $o['ld'][] = migas([['Inicio', '/'], [$nombre, '/' . $ruta]]);
    else $o['ld'][] = ['@type' => 'WebSite', '@id' => WEB . '/#sitio', 'name' => 'Hernández Inmobiliaria', 'url' => WEB . '/', 'inLanguage' => 'es-MX', 'publisher' => ['@id' => WEB . '/#negocio']];
    if ($ruta === 'propiedades') {
      $t = mb_strtolower((string) ($_GET['type'] ?? ''), 'UTF-8'); // /propiedades?type=renta
      $ver = in_array($t, ['venta', 'renta'], true) ? array_filter($cat, function ($p) use ($t) { return mb_strtolower($p['type'] ?? '', 'UTF-8') === $t; }) : $cat;
      $o['cuerpo'] = $cat ? verLista($ver) : '';
      $l = []; foreach (array_keys($cat) as $i => $d) $l[] = ['@type' => 'ListItem', 'position' => $i + 1, 'url' => WEB . '/propiedad/' . $d];
      if ($l) $o['ld'][] = ['@type' => 'ItemList', 'itemListElement' => $l];
    } else $o['cuerpo'] = parte($parte);
    entregar($plantilla, $o); exit;
  }
  if (preg_match('#^propiedad/([^/]+)$#', $ruta, $m)) {
    $dir = $m[1];
    if (ctype_digit($dir) && isset(FIJAS[(int) $dir])) { header('Location: ' . WEB . '/propiedad/' . FIJAS[(int) $dir], true, 301); exit; }
    if (isset($cat[$dir])) {
      $p = $cat[$dir]; $renta = ($p['type'] ?? '') === 'Renta';
      $o['titulo'] = $p['title'] . ' en ' . ($renta ? 'renta' : 'venta') . ' en ' . ($p['location'] ?? 'Zapopan') . ' | Hernández Inmobiliaria';
      $o['ogTitulo'] = $p['title'] . ' · ' . ($p['price'] ?? '') . ($renta ? ' al mes' : '') . ' · Hernández Inmobiliaria';
      $o['desc'] = corta(($renta ? 'Renta' : 'Venta') . ' en ' . ($p['location'] ?? 'Zapopan') . '. ' . ($p['description'] ?? ''), 200);
      $o['imagen'] = isset(OG[$dir]) ? WEB . '/fotos/' . OG[$dir] . '/og-fachada.jpg' : absoluta($p['image'] ?? '');
      $o['ld'] = [negocio(), migas([['Inicio', '/'], ['Propiedades', '/propiedades'], [$p['title'], '/propiedad/' . $dir]]), anuncio($p, $o['url'])];
      $o['cuerpo'] = verFicha($dir, $p, $cat);
      entregar($plantilla, $o); exit;
    }
    if (!$crudo) { // sin datos del CRM no se sabe si existe: como antes
      $f = dirname(__DIR__) . '/propiedad/' . basename($dir) . '/index.html';
      header('Content-Type: text/html; charset=utf-8'); echo is_file($f) ? file_get_contents($f) : $plantilla; exit;
    }
    $o = ['codigo' => 404, 'url' => WEB . '/propiedades', 'imagen' => '', 'crudo' => $crudo, 'titulo' => 'Propiedad no encontrada | Hernández Inmobiliaria', 'desc' => 'Esta propiedad ya no está disponible. Mira las demás propiedades de Hernández Inmobiliaria.'];
    entregar($plantilla, $o); exit; // la aplicación muestra "Propiedad no encontrada"
  }
  $o = ['codigo' => 404, 'url' => WEB . '/', 'imagen' => '', 'crudo' => null, 'sinApp' => true, 'titulo' => 'Página no encontrada | Hernández Inmobiliaria', 'desc' => 'Esta página ya no existe. Mira las propiedades disponibles de Hernández Inmobiliaria.',
    'cuerpo' => marco('<main class="flex-grow flex items-center justify-center p-6"><div class="text-center max-w-md" style="padding:5rem 0"><h1 class="text-2xl font-bold mb-4">Esta página ya no existe</h1><p class="text-muted-foreground mb-8">Puede que la propiedad ya se haya vendido o que el enlace sea viejo.</p><a class="inline-flex items-center justify-center rounded-md text-sm font-medium bg-primary text-primary-foreground px-4 py-2" href="/propiedades">Ver propiedades disponibles</a></div></main>')];
  entregar($plantilla, $o);
} catch (Throwable $x) {
  error_log('pagina.php: ' . $x->getMessage());
  http_response_code(200);
  header('Content-Type: text/html; charset=utf-8');
  echo $plantilla;
}
