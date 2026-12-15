<?php
// Tarjeta de contacto (.vcf) que arma el CRM para que el iPhone muestre "Crear contacto nuevo".
// 1) La app manda la tarjeta por POST (modo=guardar) y recibe una clave al azar.
// 2) Luego abre contacto.php?t=clave (GET), que funciona también desde la app instalada
//    (ahí el iPhone abre los enlaces en una ventana aparte que no puede reenviar un POST).
// La tarjeta se guarda solo 10 minutos fuera de la carpeta pública y luego se borra.
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');

$dir = rtrim(sys_get_temp_dir(), '/');
$vida = 600;
foreach ((array) glob($dir . '/crm-vcf-*.json') as $viejo) {
  if (is_file($viejo) && time() - filemtime($viejo) > $vida) @unlink($viejo);
}

function entregar($vcf, $archivo) {
  header('Content-Type: text/vcard; charset=utf-8');
  header('Content-Disposition: inline; filename="' . $archivo . '.vcf"');
  echo $vcf;
  exit;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $t = isset($_GET['t']) ? (string) $_GET['t'] : '';
  if (!preg_match('/^[a-f0-9]{32}$/', $t)) { http_response_code(400); exit; }
  $ruta = $dir . '/crm-vcf-' . $t . '.json';
  $d = is_file($ruta) ? json_decode((string) file_get_contents($ruta), true) : null;
  if (!$d || time() - filemtime($ruta) > $vida) { http_response_code(410); header('Content-Type: text/plain; charset=utf-8'); echo 'Esta tarjeta ya caducó. Vuelve a tocar "Agregar a Contactos" en el CRM.'; exit; }
  entregar($d['vcf'], $d['archivo']);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); exit; }

$vcf = isset($_POST['vcf']) ? (string) $_POST['vcf'] : '';
$ok = strlen($vcf) <= 3000
  && strpos($vcf, "BEGIN:VCARD\r\n") === 0
  && preg_match('/\r\nEND:VCARD\r\n$/', $vcf)
  && !preg_match('/[<>]/', $vcf);
if (!$ok) { http_response_code(400); exit; }

$archivo = preg_replace('/[^A-Za-z0-9_-]/', '', isset($_POST['archivo']) ? (string) $_POST['archivo'] : '');
if ($archivo === '') $archivo = 'contacto';

if (isset($_POST['modo']) && $_POST['modo'] === 'guardar') {
  $t = bin2hex(random_bytes(16));
  if (file_put_contents($dir . '/crm-vcf-' . $t . '.json', json_encode(['vcf' => $vcf, 'archivo' => $archivo]), LOCK_EX) === false) { http_response_code(500); exit; }
  header('Content-Type: application/json');
  echo json_encode(['t' => $t]);
  exit;
}

entregar($vcf, $archivo);
