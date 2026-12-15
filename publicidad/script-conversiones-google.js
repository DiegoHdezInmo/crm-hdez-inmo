// CRM Hernandez Inmobiliaria - Avisa a Google Ads cuando un lead de Google llega a "Visita agendada" (reemplaza a Zapier).
// Pide al CRM las visitas pendientes y las sube como conversion "Lead calificado - Visita agendada" (con el gclid del clic).
// Se programa "Cada hora" en Google Ads > Herramientas > Acciones masivas > Secuencias de comandos.
// No lo compartas: la CLAVE permite leer las visitas pendientes del CRM.
var URL_CRM = 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/conversiones';
var CLAVE = 'PEGAR_AQUI_LA_CLAVE';

function llamar(cuerpo) {
  var resp = UrlFetchApp.fetch(URL_CRM, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-clave': CLAVE },
    payload: JSON.stringify(cuerpo),
    muteHttpExceptions: true,
  });
  if (resp.getResponseCode() !== 200) throw new Error('CRM respondio ' + resp.getResponseCode() + ': ' + resp.getContentText());
  return JSON.parse(resp.getContentText());
}

function main() {
  var p = llamar({ accion: 'google_pendientes' });
  if (!p.filas || !p.filas.length) { Logger.log('Sin visitas pendientes.'); return; }

  var columnas = ['Google Click ID', 'Conversion Name', 'Conversion Time', 'Conversion Value', 'Conversion Currency'];
  var carga = AdsApp.bulkUploads().newCsvUpload(columnas, { moneyInMicros: false, timeZone: p.zona });
  carga.forOfflineConversions();
  carga.setFileName('CRM visitas ' + new Date().toISOString());
  var subidos = [];
  for (var i = 0; i < p.filas.length; i++) {
    var f = p.filas[i];
    carga.append({
      'Google Click ID': f.gclid,
      'Conversion Name': p.conversion,
      'Conversion Time': f.hora,
      'Conversion Value': 1,
      'Conversion Currency': 'MXN',
    });
    subidos.push(f.lead_id);
  }
  carga.apply();
  var r = llamar({ accion: 'google_listo', subidos: subidos });
  Logger.log('Subidas ' + subidos.length + ' visitas; el CRM marco ' + r.marcados + '. Revisa el resultado en Herramientas > Cargas.');
}
