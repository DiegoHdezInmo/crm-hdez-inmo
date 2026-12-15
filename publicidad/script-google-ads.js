// CRM Hernandez Inmobiliaria - Manda al CRM el gasto de cada campana de Google Ads, por dia.
// Se programa "Semanal" (lunes) en Google Ads > Herramientas > Acciones masivas > Secuencias de comandos.
// No lo compartas: la CLAVE permite escribir el gasto en el CRM.
var URL_CRM = 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/publicidad';
var CLAVE = 'PEGAR_AQUI_LA_CLAVE';  // valor en privado/CLAVES-PRIVADAS.md

function main() {
  var cuenta = AdsApp.currentAccount();
  var tz = cuenta.getTimeZone();
  var fecha = function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); };
  var hoy = new Date();
  var desde = new Date(hoy.getTime() - 730 * 86400000); // ultimos 2 anos

  var campanas = {};
  var todas = AdsApp.search('SELECT campaign.id, campaign.name, campaign.status FROM campaign');
  while (todas.hasNext()) {
    var c = todas.next().campaign;
    campanas[c.id] = { id: String(c.id), nombre: c.name, estado: c.status };
  }

  var filas = [];
  var gasto = AdsApp.search('SELECT campaign.id, segments.date, metrics.cost_micros FROM campaign ' +
    'WHERE segments.date BETWEEN "' + fecha(desde) + '" AND "' + fecha(hoy) + '" AND metrics.cost_micros > 0');
  while (gasto.hasNext()) {
    var r = gasto.next();
    filas.push({ campana_id: String(r.campaign.id), dia: r.segments.date, gasto: Number(r.metrics.costMicros) / 1000000 });
  }

  var lista = [];
  for (var id in campanas) lista.push(campanas[id]);
  var resp = UrlFetchApp.fetch(URL_CRM, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-clave': CLAVE },
    payload: JSON.stringify({ accion: 'google', cuenta: cuenta.getCustomerId(), nombre_cuenta: cuenta.getName(), campanas: lista, dias: filas }),
    muteHttpExceptions: true,
  });
  Logger.log('CRM respondio ' + resp.getResponseCode() + ': ' + resp.getContentText());
}
