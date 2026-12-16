<?php
/* Mapa del sitio (/sitemap.xml): secciones fijas y las propiedades publicadas en este momento desde el CRM. */
const WEB = 'https://hernandezinmobiliaria.com';
const FIJAS = [1 => 'casa-carrara', 2 => 'casa-solares', 3 => 'cobalto', 4 => 'cygnus-3', 5 => 'adhara', 6 => 'andromeda', 7 => 'depa-torre-cibeles-1'];
function direccion($t) { // igual que en pagina.php
  $t = strtr(mb_strtolower((string) $t, 'UTF-8'), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u', 'ñ' => 'n', 'à' => 'a', 'è' => 'e', 'ì' => 'i', 'ò' => 'o', 'ù' => 'u', 'ç' => 'c']);
  return trim(preg_replace('/[^a-z0-9]+/', '-', $t), '-');
}
$ch = curl_init(WEB . '/api/propiedades.php?m=' . floor(time() / 60));
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8]);
$d = json_decode((string) curl_exec($ch), true); curl_close($ch);
$dirs = [];
if (is_array($d) && $d) {
  foreach ($d as $p) {
    if (!empty($p['ocultar']) || empty($p['title'])) continue;
    if (!empty($p['fija'])) { if (isset(FIJAS[(int) $p['fija']])) $dirs[] = FIJAS[(int) $p['fija']]; }
    else $dirs[] = direccion($p['title']);
  }
} else $dirs = array_values(FIJAS);
header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
foreach (['/', '/propiedades', '/vende-o-renta-tu-propiedad', '/servicios', '/nosotros', '/contacto', '/aviso-de-privacidad'] as $u) echo '  <url><loc>' . WEB . $u . "</loc></url>\n";
foreach (array_unique($dirs) as $u) echo '  <url><loc>' . WEB . '/propiedad/' . htmlspecialchars($u, ENT_XML1) . "</loc></url>\n";
echo "</urlset>\n";
