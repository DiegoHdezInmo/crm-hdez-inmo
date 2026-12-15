<?php
/* Ícono de la app para iPhone/iPad. Se entrega con PHP para que el CDN de Hostinger
   no lo convierta a WebP (iOS solo acepta PNG en el ícono de la pantalla de inicio). */
$n = isset($_GET['n']) && in_array($_GET['n'], ['neutro', 'crmy'], true) ? $_GET['n'] : 'marca';
$archivo = __DIR__ . '/assets/app/' . $n . '-180.png';
header('Content-Type: image/png');
header('Cache-Control: public, max-age=86400, no-transform');
header('Content-Length: ' . filesize($archivo));
readfile($archivo);
