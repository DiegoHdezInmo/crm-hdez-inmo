// CRM Hernández Inmobiliaria · Leads de Inmuebles24 desde Gmail
// Los avisos de Inmuebles24 llegan a iCloud y una regla los reenvía a este Gmail.
// Cada 5 minutos este programa busca los avisos nuevos, los manda al CRM y les pone la etiqueta "CRM Inmuebles24".
// Si el CRM no encuentra los datos del interesado, le pone "CRM Inmuebles24 revisar" (para revisarlo a mano).
// Instalación: script.google.com → Nuevo proyecto → pega esto → Guardar → elige "instalar" → Ejecutar → Autorizar.
// No lo compartas: la CLAVE permite crear leads en el CRM.
var URL_CRM = 'https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/portales';
var CLAVE = 'PEGAR_AQUI_LA_CLAVE';  // valor en privado/CLAVES-PRIVADAS.md
var BUSQUEDA = '(inmuebles24 OR vivanuncios) ("Datos del interesado" OR "REF:#") newer_than:7d -label:crm-inmuebles24 -label:crm-inmuebles24-revisar';

// Correr UNA vez: crea el reloj de cada 5 minutos y manda los avisos de la última semana.
function instalar() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('revisar').timeBased().everyMinutes(5).create();
  revisar();
}

function revisar() {
  var listo = GmailApp.getUserLabelByName('CRM Inmuebles24') || GmailApp.createLabel('CRM Inmuebles24');
  var revisarEt = GmailApp.getUserLabelByName('CRM Inmuebles24 revisar') || GmailApp.createLabel('CRM Inmuebles24 revisar');
  var hilos = GmailApp.search(BUSQUEDA, 0, 30);
  hilos.forEach(function (hilo) {
    var todoBien = true, sinDatos = false;
    hilo.getMessages().forEach(function (m) {
      var r = UrlFetchApp.fetch(URL_CRM, {
        method: 'post',
        contentType: 'application/json',
        headers: { 'x-clave': CLAVE },
        payload: JSON.stringify({
          id: m.getId(), asunto: m.getSubject(), de: m.getFrom(), fecha: m.getDate().toISOString(),
          texto: m.getPlainBody(), html_texto: m.getBody().replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|tr|td|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'),
        }),
        muteHttpExceptions: true,
      });
      var codigo = r.getResponseCode();
      Logger.log(m.getSubject() + ' → ' + codigo + ' ' + r.getContentText());
      if (codigo === 422) sinDatos = true;
      else if (codigo !== 200) todoBien = false;
    });
    if (!todoBien) return; // se vuelve a intentar en 5 minutos
    hilo.addLabel(sinDatos ? revisarEt : listo);
  });
}
