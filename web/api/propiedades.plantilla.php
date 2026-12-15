<?php
/* Puente entre el CRM y hernandezinmobiliaria.com (se sube a public_html/api/propiedades.php).
   · Sin parámetros: JSON con las propiedades marcadas "Publicar en hernandezinmobiliaria.com"
     (sin dirección ni propietario), ya con la forma que usa la página.
     Además, para las 7 fijas de la página (web_N): { ocultar: N } si se desmarcaron o ya no están disponibles;
     si no, { fija: N, title, price, images, … } con todos sus datos del CRM
   · ?formato=csv&k=CLAVE: registro de propiedades para la hoja de Google (IMPORTDATA).
   Usa la llave pública del CRM; lo que se puede leer lo deciden las funciones
   propiedades_web() y propiedades_hoja(k) de Supabase (supabase/fase3i-propiedades-asesores.sql). */
const SB_URL = 'https://jyeucmgpjqmjrqcvmvbx.supabase.co';
const SB_KEY = '__KEY__';
const WEB = 'https://hernandezinmobiliaria.com';
// Reparto solo entre Diego Hernández Romo y Miguel Quintero (igual que C.repartoProp en el CRM).
const PAR = ['7765e2a9-1ae4-4572-b122-09d00dfe566f', '13012545-ba4a-49e8-a1eb-f4ce6d1a8704'];

function rpc($fn, $args, &$codigo) {
  $ch = curl_init(SB_URL . '/rest/v1/rpc/' . $fn);
  curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode((object) $args),
    CURLOPT_HTTPHEADER => ['apikey: ' . SB_KEY, 'Authorization: Bearer ' . SB_KEY, 'Content-Type: application/json'],
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_TIMEOUT => 8,
  ]);
  $r = curl_exec($ch);
  $codigo = (int) curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  return $codigo === 200 ? json_decode($r, true) : null;
}

function slug($t) {
  $t = iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', (string) $t);
  $t = strtolower(preg_replace('/[^A-Za-z0-9]+/', '-', $t));
  return trim($t, '-');
}
function foto($f) {
  $f = (string) $f;
  return preg_match('#^https?://#', $f) ? $f : SB_URL . '/storage/v1/object/public/fotos/' . str_replace('%2F', '/', rawurlencode($f));
}
function m2($v) {
  if ($v === null || $v === '' || !is_numeric($v) || (float) $v <= 0) return null;
  return rtrim(rtrim(number_format((float) $v, 2, '.', ','), '0'), '.') . ' m²';
}
// Descripción del CRM → forma de la página: el primer párrafo es el resumen; "Nivel: texto" son los
// apartados (details); "Amenidades: a, b" la lista; Estacionamiento/Baños/Terreno ya salen en los íconos
// y "Tomado de la página web" se ignora.
function partirDescripcion($t) {
  $desc = []; $det = []; $amen = null; $primero = true;
  foreach (preg_split('/\r?\n/', (string) $t) as $l) {
    $l = trim($l);
    if ($l === '') { if ($desc) $primero = false; continue; }
    if (mb_stripos($l, 'tomado de la página web') === 0) continue;
    if ($primero || !preg_match('/^([^:]{1,40}):\s*(.+)$/u', $l, $m)) { $desc[] = $l; continue; }
    $lab = trim($m[1]); $txt = trim($m[2]); $min = mb_strtolower($lab);
    if ($min === 'amenidades') $amen = array_values(array_filter(array_map('trim', explode(',', $txt)), 'strlen'));
    elseif (in_array($min, ['estacionamiento', 'baños', 'banos', 'terreno', 'construcción', 'construccion'], true)) continue;
    else $det[] = ['label' => $lab, 'text' => $txt];
  }
  return [implode(' ', $desc), $det, $amen];
}
// Las 7 fijas de la página (web_1 … web_7) ya traen sus fotos en la página; las demás necesitan al menos una.
function enWeb($p) {
  $fija = strpos((string) $p['id'], 'web_') === 0;
  return !empty($p['publicarWeb']) && in_array($p['estatus'] ?: 'Disponible', ['Disponible', 'Apartada'], true)
    && ($fija || (is_array($p['fotos']) && count($p['fotos']) > 0));
}

$formato = $_GET['formato'] ?? 'json';

if ($formato === 'csv') {
  header('Content-Type: text/csv; charset=utf-8');
  header('Cache-Control: no-store, private');
  $filas = rpc('propiedades_hoja', ['k' => (string) ($_GET['k'] ?? '')], $codigo);
  if (!is_array($filas)) { http_response_code($codigo === 400 || $codigo === 403 || $codigo === 401 ? 403 : 502); echo "Error\n"; exit; }
  $out = fopen('php://output', 'w');
  fputcsv($out, ['Alta', 'Propiedad', 'Operación', 'Tipo', 'Colonia', 'Municipio', 'Precio', 'Estatus', 'Opcionó', 'Vendió',
    'Compartida por', 'Comisión que se cobra %', 'Nos toca %', 'Comisión $', 'Publicidad $', 'Si vende quien opcionó: opcionó $', 'Si vende quien opcionó: el otro $',
    'Si vende el otro: cada uno $', 'Pago a quien opcionó $', 'Pago al otro asesor $', 'En la página web', 'Link']);
  foreach ($filas as $p) {
    $precio = (float) ($p['precio'] ?? 0);
    $cobra = (float) ($p['comision'] ?? 0);
    $compartida = !empty($p['compartida']);
    $pct = $compartida ? round($cobra / 2, 2) : $cobra; // compartida: nos toca la mitad
    $base = $precio * $pct / 100;
    $par = in_array($p['opciono'] ?? '', PAR, true);
    $vendio = $p['vendio'] ?? '';
    $pagoOp = $pagoOtro = '';
    if ($par && $vendio) {
      $mismo = $vendio === $p['opciono'];
      $pagoOp = round($base * ($mismo ? 0.6 : 0.4));
      $pagoOtro = round($base * ($mismo ? 0.2 : 0.4));
    }
    $web = enWeb($p);
    fputcsv($out, [
      substr((string) ($p['alta'] ?? ''), 0, 10), $p['titulo'] ?? '', $p['operacion'] ?? '', $p['tipo'] ?? '',
      $p['colonia'] ?? '', $p['ciudad'] ?? '', $precio ?: '', $p['estatus'] ?? '',
      $p['opcionoNombre'] ?: (empty($p['opciono']) ? 'La oficina' : ''), $p['vendioNombre'] ?? '',
      $compartida ? (trim((string) ($p['compartidaPor'] ?? '')) ?: 'Sí') : '', $cobra ?: '', $pct ?: '', round($base) ?: '',
      $par ? round($base * 0.2) : '', $par ? round($base * 0.6) : '', $par ? round($base * 0.2) : '', $par ? round($base * 0.4) : '',
      $pagoOp, $pagoOtro, $web ? 'Sí' : 'No', $web ? WEB . '/propiedad/' . slug($p['titulo'] ?? '') : '',
    ]);
  }
  exit;
}

// ---------- JSON para la página web (con 5 minutos de caché en el servidor) ----------
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private'); // el CDN de Hostinger guardaría la respuesta una semana
$cache = sys_get_temp_dir() . '/hdez-propiedades-web.json';
if (is_file($cache) && time() - filemtime($cache) < 300) { readfile($cache); exit; }

$lista = rpc('propiedades_web', [], $codigo);
if (!is_array($lista)) { if (is_file($cache)) { readfile($cache); } else { echo '[]'; } exit; }

// Arma una propiedad del CRM con la forma que usa la página (sin dirección ni propietario).
function armar($p) {
  $fotos = array_map('foto', array_values(array_filter((array) ($p['fotos'] ?? []))));
  $colonia = trim((string) ($p['colonia'] ?? '')); $ciudad = trim((string) ($p['ciudad'] ?? ''));
  // "Zapopan Norte" ya dice el municipio: no se repite.
  $lugar = ($ciudad !== '' && mb_stripos($colonia, $ciudad) === false) ? implode(', ', array_filter([$colonia, $ciudad], 'strlen')) : ($colonia ?: $ciudad);
  $banos = (float) ($p['banos'] ?? 0);
  $medios = isset($p['mediosBanos']) && $p['mediosBanos'] !== null ? (int) $p['mediosBanos'] : (($banos - floor($banos)) >= 0.5 ? 1 : 0);
  $medidas = trim((string) ($p['medidasTerreno'] ?? ''));
  $terreno = m2($p['m2Terreno'] ?? null);
  [$desc, $det, $amen] = partirDescripcion($p['descripcion'] ?? '');
  // Desarrollo (varios modelos): cada dato "desde … hasta …" (el "hasta" viene en precioHasta, recamarasHasta…).
  $des = !empty($p['desarrollo']);
  $hasta = function ($k) use ($p, $des) {
    if (!$des) return null;
    $a = (float) ($p[$k] ?? 0); $b = (float) ($p[$k . 'Hasta'] ?? 0);
    return ($b > 0 && $b != $a) ? $b : null;
  };
  $rango = function ($k, $fmt) use ($p, $hasta) {
    $a = (float) ($p[$k] ?? 0); $b = $hasta($k);
    if ($b) return $a ? $fmt(min($a, $b)) . ' a ' . $fmt(max($a, $b)) : 'hasta ' . $fmt($b);
    return $a ? $fmt($a) : null;
  };
  $num = function ($n) { return rtrim(rtrim(number_format((float) $n, 2, '.', ','), '0'), '.'); };
  $pesos = function ($n) { return '$' . number_format((float) $n, 0, '.', ','); };
  if ($des) {
    $pa = (float) ($p['precio'] ?? 0); $pb = $hasta('precio');
    $precioTxt = $pa && $pb ? 'Desde ' . $pesos(min($pa, $pb)) . ' hasta ' . $pesos(max($pa, $pb)) : ($pa ? 'Desde ' . $pesos($pa) : ($pb ? 'Hasta ' . $pesos($pb) : '$0'));
    $mC = $rango('m2Construccion', $num); $mT = $rango('m2Terreno', $num);
    $terreno = $mT ? $mT . ' m²' : null;
  }
  $item = [
    'title' => (string) ($p['titulo'] ?? ''),
    'location' => $lugar ?: 'Zapopan, Jalisco',
    'type' => ($p['operacion'] ?? '') === 'Renta' ? 'Renta' : 'Venta',
    'price' => $des ? $precioTxt : '$' . number_format((float) ($p['precio'] ?? 0), 0, '.', ','),
    'description' => $desc !== '' ? $desc : (($p['tipo'] ?? 'Propiedad') . ' en ' . ($lugar ?: 'Zapopan') . '.'),
    'details' => $det,
    'amenities' => $amen ?? [],
    'bedrooms' => $des ? $rango('recamaras', $num) : ((int) ($p['recamaras'] ?? 0) ?: null),
    'bathrooms' => $des ? $rango('banos', $num) : ((int) floor($banos) ?: null),
    'halfBathrooms' => $des ? $rango('mediosBanos', $num) : ($medios ?: null),
    'parking' => $des ? $rango('estacionamientos', $num) : ((int) ($p['estacionamientos'] ?? 0) ?: null),
    'area' => $des ? ($mC ? $mC . ' m²' : null) : m2($p['m2Construccion'] ?? null),
    'areaLabel' => ($p['tipo'] ?? '') === 'Departamento' ? 'Superficie' : null,
    'land' => $terreno ? ($medidas !== '' ? $terreno . ' (' . $medidas . ')' : $terreno) : ($medidas ?: null),
  ];
  if ($fotos) { $item['image'] = $fotos[0]; $item['images'] = $fotos; }
  return [$item, $lugar];
}

$web = [];
foreach ($lista as $p) {
  // Las 7 fijas de la página (web_N = id N en la página): si se quitó en el CRM, la página la esconde;
  // si no, la página toma del CRM todos sus datos y fotos (su mapa y su dirección en la página siguen igual).
  if (preg_match('/^web_(\d+)$/', (string) ($p['id'] ?? ''), $m)) {
    if (!empty($p['ocultar'])) { $web[] = ['ocultar' => (int) $m[1]]; continue; }
    [$item] = armar($p);
    if ($item['title'] === '') unset($item['title']);
    if ((float) ($p['precio'] ?? 0) <= 0) unset($item['price']);
    $web[] = ['fija' => (int) $m[1]] + $item;
    continue;
  }
  if (empty($p['titulo']) || empty($p['fotos'])) continue;
  [$item, $lugar] = armar($p);
  if (empty($item['images'])) continue;
  $web[] = ['id' => 'crm-' . $p['id']] + $item + [
    'mapUrl' => $lugar ? 'https://www.google.com/maps?q=' . rawurlencode($lugar . ', Jalisco') . '&output=embed' : null,
  ];
}
$json = json_encode($web, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
@file_put_contents($cache, $json, LOCK_EX);
echo $json;
