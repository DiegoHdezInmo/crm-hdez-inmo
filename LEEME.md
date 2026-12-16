# CRM · Hernández Inmobiliaria (prototipo)

## Cómo abrirlo
Doble clic en **`index.html`**. Se abre en tu navegador (Chrome o Safari). No necesita internet ni instalar nada.

> Tus datos se guardan **solo en ese navegador**. Si cambias de navegador o borras el historial, no los verás.
> En **Ajustes › Descargar respaldo** guardas una copia (incluye los documentos de los expedientes); con **Restaurar respaldo** la recuperas.
> Cada documento puede pesar hasta 20 MB.

## Modo nube (Supabase)
Cuando `js/config.js` tiene la dirección y la llave de Supabase, el CRM pide **iniciar sesión** y guarda todo en la nube:
datos, fotos de propiedades y documentos de expedientes. Se guarda solo (arriba aparece "Guardado") y los cambios
se ven en vivo en otras computadoras o celulares. Si `config.js` está vacío, funciona en modo local como antes.
Los pasos para crear el proyecto están en `PASOS-NUBE.md` y la base de datos en `supabase/esquema.sql`.

## Qué incluye
| Sección | Qué hace |
|---|---|
| **Inicio** | Citas próximas, tareas, leads sin seguimiento (3+ días), embudo y de dónde llegan tus clientes. |
| **Leads** | Embudo tipo Kanban (arrastra tarjetas entre etapas) o lista. Ficha con WhatsApp en un clic, historial de actividad, citas y tareas. |
| **Propiedades** | Inventario con fotos, estatus, comisión e interesados. "Copiar ficha" deja el texto listo para WhatsApp. |
| **Agenda** | Calendario mensual, citas del día y tareas. "A mi calendario" agrega la cita al iPhone/Google. |
| **Créditos y expedientes** | Trámite INFONAVIT/FOVISSSTE/bancario por etapas, **documentos del cliente** (sube PDF, fotos o Word a cada uno, o arrástralos; se pueden ver y descargar), apartado con **recibo imprimible** y comisión por cobrar. |
| **Ajustes** | Tu perfil, respaldos, exportar a Excel (CSV) y empezar en limpio. |

### Automatizaciones
- Agendar una **visita** pasa al cliente a "Visita agendada".
- Pasar a **Apartado** marca la propiedad como Apartada y ofrece abrir el expediente.
- Pasar a **Cerrado** marca la propiedad como Vendida o Rentada.
- Marcar **Perdido** pide el motivo (para saber por qué se caen las ventas).

## Archivos
- `index.html` — la página
- `css/styles.css` — colores y diseño (azul de la marca: `#0089df`)
- `js/store.js` — catálogos (etapas, orígenes, créditos, documentos) y datos de ejemplo
- `js/ui.js` — componentes (ventanas, formularios, iconos)
- `js/archivos.js` — documentos de los expedientes (guardados en el navegador)
- `js/config.js` — conexión con Supabase (vacío = modo local)
- `js/nube.js` — inicio de sesión, guardado en la nube y cambios en vivo
- `supabase/esquema.sql` — tablas, permisos y almacenamiento
- `js/views/*.js` — una pantalla por archivo
- `assets/` — logo

Para cambiar etapas, orígenes de leads o la lista de documentos, edita los catálogos al inicio de `js/store.js`.

## Siguientes fases
1. **En la nube** — base de datos (Supabase), inicio de sesión y fotos en la nube. Tus datos se ven desde cualquier computadora o celular.
2. **Equipo** — usuarios para asesores: cada uno ve sus leads y agenda; tú ves todo.
3. **Integraciones** — leads que entran solos desde Meta Ads y WhatsApp; recordatorios automáticos.
4. **App** — app para iPhone/Android con la misma base de datos.

## Registro de clientes: quién llegó primero

- Cada lead guarda la fecha y hora de su registro. La pone el servidor y nadie la puede cambiar.
- El registro solo aparta al cliente si tiene **nombre y apellido** y un **celular de 10 dígitos**. El correo es opcional.
- Se puede volver a registrar un cliente que ya existe. El CRM avisa «Este celular ya está registrado desde … y lo atiende …» y el lead queda con la etiqueta **Duplicado**. El cliente es de quien lo registró primero.
- Si se guarda incompleto, cuenta desde que se completa. Si se cambia el celular, cuenta como registro nuevo.
- **Dos celulares por cliente:** el principal (el que cuenta para el registro) y otro opcional. Cualquiera de los dos detecta duplicados. El otro celular aparta al cliente desde que se agrega.
- **Vigencia de 3 meses:** cada registro aparta al cliente 3 meses desde su fecha y hora. Al vencer, el cliente pasa al siguiente registro que siga vigente; si no hay, queda libre. Vencer no borra ni cambia de asesor el lead. En el embudo se ven las etiquetas «Vence en N d» (últimos 15 días) y «Vencido».
- Los leads que llegan de Meta cuentan desde la hora en que el cliente llenó el formulario (también los que se traen con «Traer leads atrasados»). Meta solo guarda 90 días.
- Si un formulario de Meta pide nombre, teléfono o correo como preguntas propias, el CRM también las reconoce.
- Las 7 propiedades de la página web se cargaron con sus fotos (ids web_1 a web_7). Falta capturar dirección exacta, propietario y comisión de cada una.
- El celular cuenta con sus 10 dígitos: se quita la lada 52/521 o el "1" de +1 (también el que agrega Meta). Un +1 de EE. UU./Canadá se guarda completo para que WhatsApp marque bien. Números con dígitos de más o de menos siguen incompletos.
- Si el formulario de Meta pregunta presupuesto, rango de precio o «¿el monto de $X se ajusta?» y dicen que sí, se llena Presupuesto (el tope del rango). Montos de renta solo en leads de renta; de compra solo desde $1 millón.
- Propiedades: solo el administrador cambia algo, incluido el estatus. Si un asesor aparta o cierra, el CRM le pide avisar al administrador.
- CRM sin marca (`equipo.sin_marca = true`): el asesor no ve el nombre, logo, teléfono ni correo de la inmobiliaria (menú, pestaña, acceso, WhatsApp, recibos, respaldo). El equipo recuerda la opción para la pantalla de acceso. Hoy: Ruben Hernández.
- Un asesor puede quedar sin propiedades (`equipo.ve_propiedades = false`): no ve el menú ni ninguna propiedad. Hoy: Ruben Hernández.
- Base de datos: `supabase/fase3.sql`, después `supabase/fase3b-vigencia.sql`, `supabase/fase3c-diez-digitos.sql`, `supabase/fase3d-propiedades.sql` y `supabase/fase3e-sin-marca.sql`.


## Guardar contacto desde un lead (v14)
- En la ficha del lead, el **celular**, el **otro celular** y el **correo** abren un menú al tocarlos o dejarlos presionados (clic derecho en computadora): Llamar, WhatsApp / Enviar correo, **Agregar a Contactos** y Copiar.
- "Agregar a Contactos" arma una tarjeta (.vcf) con el nombre, los dos celulares (+52) y el correo.
  - En iPhone/iPad la manda a `contacto.php` (en `public_html/app`), que solo la regresa para que el iPhone muestre "Crear contacto nuevo". No guarda nada.
  - En computadora y Android se descarga el archivo .vcf; al abrirlo se agrega a Contactos.
- Los leads se ordenan por fecha de llegada (`creado`, para Meta es la fecha del formulario), el más reciente arriba. La lista tiene la columna "Llegó".
- Apellido automático (v15, `supabase/fase3f-apellido-contacto.sql`): si `equipo.apellido_contacto` tiene texto, "Agregar a Contactos" lo pone como apellido. `{mes}` y `{año}` se cambian por el mes y año en que se guarda.
  - Ruben: `Prospecto Diego Puerta Norte {mes} {año}` → p. ej. "ana lilia cerda" + "Prospecto Diego Puerta Norte Diciembre 2026".
  - Para cambiarlo o ponérselo a otro asesor: `update public.equipo set apellido_contacto = '...' where user_id = '...';` (se aplica cuando el asesor recarga el CRM).

## Google Ads y página web (función `google-leads`)
- `supabase/functions/google-leads/index.ts`, publicada con **Verify JWT apagado**. Secreto: `GOOGLE_ADS_KEY` (ver `PASOS-GOOGLE-ADS.md`).
- Recibe el webhook de los formularios de anuncios de Google Ads (`is_test` no crea lead) y los formularios de la página web (solo desde hernandezinmobiliaria.com).
- Asesor: `ajustes.general.googleLeads.asesor`, si no hay, Diego asesor. Ids: `google_<lead_id>` y `web_<...>`.
- Página web: `sitio-web/apps/web/src/lib/sendForm.js` (enviarAlCRM) e `index.html` (guarda gclid/utm 90 días en localStorage `hdez-origen`).
  Lo publicado se parchó sin recompilar: `assets/index-crm20261210.js`. Respaldo del index anterior en el scratchpad.
- Google Ads (cuenta 840-526-2329): formulario "Casa Carrara · Capital Norte" con webhook al CRM, guardado en el borrador de la campaña "Búsqueda | Casa Carrara - Capital Norte" (sin publicar). Prueba de Google recibida bien el 10 dic 2026.

## v17 · App instalable (10 dic 2026)
- `manifest.json` (con marca) y `manifest-crm.json` (neutro, para asesores sin marca); íconos en `assets/app/`.
- `sw.js`: siempre baja la versión nueva; sin internet abre la última copia guardada. No guarda datos de Supabase.
- Ajustes → "Instalar la app": botón directo en Chrome/Edge/Android y pasos para iPhone/iPad (Safari → Compartir → Agregar a pantalla de inicio) y Mac (Safari → Archivo → Agregar al Dock).
- Si un día se paga Apple Developer (99 USD/año), esta misma base sirve para empaquetarla para App Store.
- Ícono de iPhone: `icono.php` entrega el PNG tal cual (el CDN de Hostinger convierte los .png a WebP y iOS no los acepta como ícono).

## v18–v21 · Avisos de leads nuevos (10 dic 2026)
- Tabla `avisos_push` (supabase/fase3g-avisos.sql) y función `avisos` (Verify JWT apagado; secreto `VAPID_PRIVATE`). Pasos en PASOS-NOTIFICACIONES.md.
- meta-leads (solo webhook, no la sincronización) y google-leads llaman a `avisos` al guardar un lead nuevo o un "volvió a escribir": avisa al asesor del lead y a los administradores.
- Ajustes → "Avisos de leads nuevos": activar, mandar prueba (llega 8 s después) y desactivar. Al cerrar sesión se quita el aviso de ese dispositivo.
- sw.js muestra el aviso, abre el lead al tocarlo y confirma a `avisos` que llegó (en los registros: "Aviso recibido en …"). En iPhone solo funciona con la app instalada; con la app abierta en pantalla iOS puede no mostrar el banner.

## v22 · Campana de notificaciones (11 dic 2026)
- `js/campana.js`: campana en la barra superior con los leads nuevos (Meta, Google Ads, página web) y los "Volvió a…" de los últimos 30 días. El asesor ve los suyos; el administrador, todos. El número rojo cuenta lo no leído; al abrir la campana queda leído (se recuerda por usuario en cada dispositivo). Tocar una notificación abre el lead.

## v23–v27 · Avisos confiables en iPhone y número en el ícono (11 dic 2026)
- Causa de que no llegaran: el iPhone se quedaba con un `sw.js` viejo de su caché (diagnóstico "trabajador anterior"). Ahora se registra como `sw.js?v=NN` en `js/app.js` y `js/nube.js`: **al cambiar sw.js, subir ese número, `VERSION_AVISOS` y el `?v=` de index.html**.
- Ajustes → Avisos: botones "Reparar avisos" (borra y vuelve a registrar todo en el dispositivo) y "Probar aviso local", más un diagnóstico (versión, suscripción y hora del último aviso recibido en ese teléfono).
- Número rojo en el ícono de la app (Badging API): sw.js suma 1 por cada aviso de lead; al abrir la app se iguala con la campana y al abrir la campana se borra.
- La cuenta maestra recibe los avisos de los leads de todos los asesores; cada asesor recibe los suyos en cuanto activa los avisos en su teléfono.

## v28 · Cliente con buscador (11 dic 2026)
- En citas, tareas y expedientes, el campo "Cliente" se puede deslizar o buscar escribiendo el nombre (sin importar acentos) o parte del teléfono. Es `buscar: true` en un campo select de `C.field` (js/ui.js); el select original queda oculto y es el que se guarda.

## v29 · Machote del recibo de apartado (11 dic 2026)
- El recibo usa el machote de Diego (logo, marca de agua, cláusulas de devolución y penalización, firmas). Texto predeterminado en `C.RECIBO_APARTADO` (js/store.js); el administrador lo edita en Ajustes → Recibo de apartado (se guarda en `settings.reciboApartado`; vacío = original) junto con el teléfono de cada asesor (`settings.telefonosAsesores`).
- Datos entre llaves: {asesor} {telefono_asesor} {fecha} {monto} {monto_letras} {cliente} {direccion} {precio} {propiedad} {folio} {credito}. `**texto**` = negritas, `# ` = título, `1. ` = lista.
- Expediente: nuevo campo "Dirección del inmueble (escritura o predial)"; si está vacío se usa la de la propiedad. En la vista previa del recibo, "Modificar" cambia solo esa impresión.

## v30–v31 · Nombres de cuenta y "Agregar a Contactos" en la app instalada (11 dic 2026)
- `C.nombreCuenta()` = nombre en `equipo` (p. ej. "Diego Hernández Admin"), solo dentro del CRM; a los clientes (WhatsApp, recibos) se les muestra `C.miNombre()` / el nombre del perfil.
- iPhone con la app instalada abre los enlaces en una ventana aparte que no reenvía POST: `contacto.php` ahora recibe la tarjeta por POST (`modo=guardar`), la guarda 10 min en la carpeta temporal del servidor y la entrega con `contacto.php?t=clave`. La clave se pide al abrir el menú del contacto. En la app instalada el enlace se abre en la misma pantalla (en una ventana aparte el iPhone no muestra la tarjeta); en Safari, en otra pestaña.

## v34 · Expediente del vendedor en cada propiedad (11 dic 2026)
- Ficha de la propiedad → "Expediente del vendedor" (solo administrador): Vendedor (INE, CURP, CSF, acta de nacimiento, acta de matrimonio en su caso, comprobante de domicilio), Inmueble (escritura o segundo testimonio, predial), Cónyuge (se despliega con "El vendedor es casado"; `propiedad.vendedorCasado`) y Otros.
- Los archivos van en `archivos` con `propId` (sin `expId`): el trigger `fijar_asesor` les deja asesor nulo, así que por RLS y por la regla del bucket `documentos` solo el administrador los ve. Al borrar la propiedad se borran sus documentos.

## v35 · Comprobantes del apartado (11 dic 2026)
- Sección Apartado del expediente: "Recibo de apartado firmado" y "Comprobante del apartado (transferencia o recibo de efectivo)" (`C.DOCS_APARTADO`). El recibo firmado salió de `C.DOCUMENTOS` (ahora 9); `docsCompletos` cuenta solo `C.DOCUMENTOS`.

## v36 · Ventanas en celular (11 dic 2026)
- En pantallas de hasta 860px los campos van a 16px (el iPhone ya no amplía la pantalla al tocarlos), la ventana cabe en la altura visible (dvh y zonas seguras) y Cancelar / Guardar de los formularios quedan fijos abajo.

## v48 · Ficha técnica en PDF (12 dic 2026)
- Botón "Ficha técnica PDF" en cada propiedad (js/ficha-pdf.js), según el machote de Diego (PROPIEDADES/Ventas/Amilcar/Amilcar solares/FT Solares Altanza 235.docx): hoja 1 con foto de portada, nombre, ubicación, descripción ("Etiqueta:" en negritas) y columna punteada (recámaras, baños, estacionamientos, construcción, terreno, antigüedad, amenidades de la línea "Amenidades:"); luego una foto por hoja (dos si no son verticales).
- Dos opciones: "Con mis datos y logo" (nombre y celular del asesor de su ficha en el equipo + logo marca-512.png; asesores sin marca: sin logo) o "Sin datos ni logo".
- Se arma en el navegador (lienzo → JPEG → PDF propio, sin librerías). Campo nuevo "Antigüedad".
- v49: casilla "Incluir el precio" (arriba de las dos opciones; recuerda la última elección en ese equipo). El precio sale en negritas debajo de la ubicación.
- v50: igual al machote: letra Calibri/Carlito (Google Fonts), título y etiquetas turquesa #58ACB3 (color base del Word), descripción gris #595959 a 19 pt, datos negro 12 pt, punteadas #231F20, foto 10.2 × 9.5 cm, encabezado 16 pt negro, logo 3.68 cm abajo a la derecha. Una foto por hoja, lo más grande posible. Los JPG van al PDF tal cual (sin recomprimir); la capa de textos es una imagen a 300 dpi.
- v50: las fotos nuevas se suben a 2560 px y calidad 0.9 (antes 1100 px y 0.72). Las que ya estaban subidas siguen en baja resolución hasta volver a subirlas.
- v51: el precio (si se marca) va a 26 pt debajo del nombre: "Precio:" gris y la cantidad en negro, negritas y resaltada en amarillo.
- v52: la foto de portada también sale en grande como primera hoja de fotos.
- v53: botón Compartir también en computadora (si el navegador puede compartir archivos; si no, aviso de descargar y adjuntar).
- v54: botón verde "WhatsApp Business": en celular abre el menú de compartir; en computadora guarda el PDF en Descargas y abre la app de WhatsApp (whatsapp://send) con liga a WhatsApp Web, para arrastrar el archivo. La Mac no tiene WhatsApp Business: hay que vincular la app de WhatsApp de la Mac al número Business.
- v55: "Contrato de exclusiva" en cada propiedad (quien la puede editar): se llena solo con el machote de Diego (js/contrato-exclusiva.js, plantilla Word en assets/contratos/exclusiva-plantilla.docx sin comprimir con la marca <!--CUERPO-->). Datos y texto modificables; sale en Word o Imprimir/PDF; lo cambiado se guarda en la propiedad (contratoExclusiva, cuentaPredial, claveCatastral).
- v56: fotos de la propiedad: se ordenan por nombre (orden natural) al elegirlas, cada una aparta su lugar y se suben de 3 en 3; se pueden arrastrar para cambiar el orden (mouse o dedo); etiqueta "Portada" y números.
- v57: tareas con hora opcional (tarea.hora y tarea.avisarEn en UTC). Aviso al teléfono a esa hora: función "avisos" acción "tareas" + supabase/fase3p-avisos-tareas.sql (tabla avisos_tareas y pg_cron cada minuto). fase3p aplicada y función avisos publicada (14 dic 2026); el cron corre cada minuto.
- v58: propiedades de desarrollador ("Desarrollo con varios modelos" al subir una propiedad): precio, recámaras, baños, medios baños, estacionamientos y m² con "desde" (campo de siempre) y "hasta" (precioHasta, recamarasHasta…). Se ve en tarjetas, ficha, ficha técnica PDF y texto para WhatsApp. Página web: api/propiedades.php ya lo entiende y supabase/fase3q-desarrollos.sql ya se corrió (14 dic 2026).

## v47 · La página toma todo del CRM (12 dic 2026)
- Diego eligió que todo se edite en el CRM. Hasta 20 fotos por propiedad (las que ya traían más, Adhara y Andrómeda con 29, se conservan; solo no deja agregar).
- Campos nuevos: "Baños completos" (`banos`, antes .5 = medio baño), "Medios baños" (`mediosBanos`), "Estacionamientos" (`estacionamientos`), "Medidas del terreno" (`medidasTerreno`, texto). Ayuda en la descripción sobre cómo sale en la página.
- supabase/fase3o-web-completas.sql: a las 7 fijas se les pusieron todas las fotos de la página (URLs https://hernandezinmobiliaria.com/fotos/…), baños, estacionamientos y medidas; `propiedades_web()` manda los datos completos. Las 8 fotos que tenían antes en el almacenamiento siguen ahí (lista en supabase/respaldo-fotos-web-2026-12-12.json).
- `api/propiedades.php`: `armar()` arma cada propiedad (ubicación sin repetir municipio, baños/medios, estacionamientos, "Superficie" en departamentos, terreno con medidas, descripción partida en resumen/apartados/amenidades). Para las fijas manda `{fija:N, …todo}` y la página reemplaza sus datos (menos mapa y dirección de la ficha). Comprobado: las 7 fichas se ven idénticas (solo Cygnus 3: "93.50 m²" → "93.5 m²").
- Página: `index.html` y las 7 `propiedad/<slug>/index.html` cargan `assets/index-crm20261212d.js`.
- Código fuente de la página (Pagina Web Hdez Inmo/sitio-web): `src/main.jsx` carga el CRM antes de la página y `src/data/properties.js` aplica lo mismo. No se pudo compilar para probar (no hay Node en esta Mac).
- En el CRM el aviso "Web: falta foto o estatus" ya no sale en las 7 fijas.

## Página web · las 7 fijas ligadas al CRM (12 dic 2026)
- Las 7 propiedades fijas de hernandezinmobiliaria.com (CRM `web_1`…`web_7` = id 1…7 de la página) quedaron con "Publicar en hernandezinmobiliaria.com" marcado.
- `propiedades_web()` (supabase/fase3n-web-fijas.sql) agrega `{id:"web_N", ocultar:true}` cuando una fija se desmarca o pasa a Vendida/Rentada/Pausada; `api/propiedades.php` lo manda como `{ocultar:N}` y la página la quita.
- Para las que siguen publicadas, `propiedades_web()` manda su `precio` y su `descripcion`; el puente lo manda como `{fija:N, price, description, details, amenities}`: la página usa el precio y la descripción del CRM (lista y ficha). El puente parte la descripción: primer párrafo = resumen; líneas "Nivel: texto" = apartados; "Amenidades: a, b" = lista; Estacionamiento/Baños/Terreno se ignoran (ya salen en los íconos); "Tomado de la página web" se ignora. Con las descripciones actuales las 7 fichas se ven idénticas a antes (comprobado).
- Página: `index.html` ahora carga `assets/index-crm20261212c.js` (copia de `index-crm20261211.js` con ocultar + precio + descripción; `…12.js` y `…12b.js` fueron pasos intermedios). Respaldo del index anterior en el scratchpad (`web/index-respaldo-2026-12-12.html`).
- Las 7 fichas tienen su propia copia de la página (`public_html/propiedad/<slug>/index.html`, con título y vista previa para compartir). Cargaban un bundle viejo (`index-BAI9QlkO.js`) sin el CRM: ni precio/descripción ni el envío de solicitudes al CRM. Desde el 12 dic cargan el mismo cargador que `index.html`. Copias anteriores en el scratchpad (`web/fichas/`). Su título y vista previa al compartir (og:) siguen fijos con el precio de entonces.
- Las fotos de esas 7 siguen siendo las de la página. La hoja ya marca "Sí" en "En la página web" para ellas.

## v46 · Publicidad por año (11 dic 2026)
- Nuevo modo "Por año" (este año y los 2 anteriores). La gráfica muestra los meses de ese año; al tocar un mes se abre ese mes.

## v45 · Publicidad por semana o por mes (11 dic 2026)
- El gasto se guarda por día (`gasto_diario`, supabase/fase3m-gasto-diario.sql). La función pide a Meta `time_increment=1` en tramos de 90 días, y el script de Google manda `dias` (segments.date). `gasto_semanal` se sigue llenando.
- El CRM carga `gasto_diario` y arma las semanas ahí mismo. En Publicidad se elige "Por semana" o "Por mes" y la semana o el mes exacto; cada periodo se puede tocar en la gráfica.

## v44 · Publicidad por asesor (11 dic 2026)
- `cuentas_publicidad` (cuenta → asesor), que solo cambia el admin desde Publicidad → "Cuentas y asesores" (supabase/fase3l-publicidad-asesores.sql).
- RLS de `campanas`/`gasto_semanal` con `ve_cuenta_publicidad()`: el admin ve todo; un asesor solo sus cuentas y solo si tiene `ve_propiedades` (Rubén nunca).
- El menú Publicidad aparece al asesor solo si tiene campañas. En la ficha de la propiedad solo ve sus campañas ligadas.

## v43 · Página Publicidad (11 dic 2026)
- Menú "Publicidad", solo para el administrador (js/views/publicidad.js): gasto por cuenta (incluye RUBEN HDEZ y Google Ads) y por semana, campañas con gasto en el periodo y la propiedad ligada. Al tocar una campaña se ve su gasto semana por semana.
- Rubén (ve_propiedades=false) no la ve: la ruta se oculta y RLS de `campanas` usa ve_propiedades().

- v59 (preparada, falta publicar): **clientes del CRM (espacios)**. Diego vende el CRM a otras inmobiliarias: plan Individual (1 usuario) e Inmobiliaria (líder + 5 asesores). Cada cliente tiene su espacio; nadie ve los datos de otro y Hernández sigue igual.
  - Base de datos: `supabase/fase4-espacios.sql` (tabla `espacios`, columna `espacio` en todas las tablas, reglas restrictivas "mi espacio", ajustes por espacio, registro de clientes y duplicados por espacio, la página web y la hoja solo con Hernández, fotos/documentos por espacio, `espacios_resumen()` para Diego). Probado el 14 dic 2026 con una prueba que se deshace sola (`PRUEBA OK`). **Falta aplicarlo.**
  - Funciones: equipo-admin (el líder administra su espacio hasta su límite; Diego crea/edita/suspende clientes y les asigna su página de Facebook), avisos (cada líder recibe solo los de su espacio), meta-leads (la página va al espacio que la tiene en sus ajustes), google-leads y publicidad (solo Hernández). **Publicar después de aplicar la base de datos**, nunca antes (leen la columna `espacio`).
  - Conexiones propias (pedido de Diego: él no quiere acceso a las cuentas de sus clientes): cada líder pega en Ajustes el token de SU usuario del sistema de Meta (su propia app, en modo desarrollo) y ve SU clave de Google. Tabla `conexiones` (nadie la lee desde la página; las funciones nunca regresan el token). meta-leads trae sus leads cada 5 min (reloj `leads-clientes`, clave `clientes`); publicidad trae su gasto de Meta con su token (lunes o botón) y recibe su gasto de Google con su clave; google-leads acepta su clave en sus formularios. Guía para el cliente: `guia-conexiones.html` (sin marca de Hernández). Diego solo ve "Meta conectado / Google con clave" en Clientes del CRM.
  - Probado otra vez el 14 dic 2026 (con la tabla de tokens): PRUEBA OK; ni el líder, ni su asesor, ni la cuenta master pueden leer los tokens.
  - App: sección "Clientes del CRM" (solo Diego; en el teléfono, desde Ajustes). El cliente sube sus propiedades igual que Hernández (sin la casilla de hernandezinmobiliaria.com) y ve Publicidad con sus cuentas. El cliente ve su nombre y su logo (Ajustes → Tu marca) en el menú, la ficha PDF, el recibo y el contrato; su propio machote de contrato (Ajustes → Contrato de exclusiva); no ve el Word del contrato (lleva el membrete de Hernández). Espacio suspendido = no puede entrar.
  - **Publicado el 14 dic 2026**: fase4-espacios.sql aplicada (todo quedó en Hernández: 4 equipo, 601 leads, 10 propiedades, 9 en la web), las 5 funciones (equipo-admin, avisos, meta-leads, google-leads, publicidad) y la app v59. El reloj `leads-clientes` responde ok.
  - **Excel directo en la app Excel PUBLICADO el 15 dic 2026 (v69)**: a Diego no le sirvió el visor; ahora un simulador .xlsx/.xls/.csv se abre con `ms-excel:ofe|u|<liga temporal de 10 min>` (C.ligaTemporal en js/nube.js, createSignedUrl). Si en 3 s no se abrió la app, ofrece instalar Excel o abrir de otra forma (compartir/descargar). js/excel.js ya no se carga (quedó en el servidor sin usarse).
  - **Visor de Excel PUBLICADO el 15 dic 2026 (v68), RETIRADO en v69**: js/excel.js abre .xlsx/.xls/.numbers dentro del CRM con SheetJS 0.20.3 (js/vendor, Apache 2.0, se carga solo al abrir uno) y un motor de fórmulas propio (PMT, IPMT, PPMT, RATE, VLOOKUP, INDEX/MATCH, SUMIF, IF/IFERROR, ROUND, fechas, TEXT…). Antes de dejar editar, recalcula cada fórmula con los valores guardados y la compara con lo que guardó Excel; si algo no coincide o usa una función desconocida, lo muestra fijo (sin editar) y ofrece «Abrir en Excel». Editables: celdas sin fórmula que usan las fórmulas (en amarillo). Los cambios no se guardan.
  - **Simuladores de bancos PUBLICADO el 15 dic 2026 (v67; fase8-simuladores.sql aplicada; prueba-fase8 = PRUEBA OK)**: botón de calculadora arriba (index.html #simuladores, js/simuladores.js). Ligas o archivos (Excel/PDF) por banco, guardados en archivos con `simulador: true`, `banco`, `url` (si es liga), `subio`. Los ve todo el equipo del espacio; los borra quien los subió o el admin. Excel en el celular se abre con el menú de compartir (Excel/Numbers); PDF e imágenes se ven dentro del CRM.
  - **WhatsApp Business PUBLICADO el 15 dic 2026 (v66)**: Ajustes → WhatsApp, por dispositivo (localStorage `crm-wa-app`='business'). C.waUrl en js/store.js: iPhone usa `whatsapp://send?phone=&text=` (wa.me siempre abre WhatsApp normal); Android usa intent con package com.whatsapp.w4b y wa.me de respaldo; computadora sigue con wa.me. Un listener en captura abre whatsapp:// e intent:// en la misma pestaña. En iPhone no hay esquema propio de Business: si el teléfono tiene las dos apps, iOS decide cuál abre whatsapp://; hay que probarlo en el iPhone de Rubén.
  - **Face ID / huella al abrir PUBLICADO el 14 dic 2026 (v65)**: candado de cada dispositivo con WebAuthn (llave de acceso de la plataforma, userVerification required). Se activa una vez por dispositivo (localStorage `crm-bio-<uid>` guarda el id de la llave) y se pide al abrir el CRM con sesión guardada y al volver tras 5 minutos en otra app (`BIO_MINUTOS` en js/nube.js). No se pide si acaba de escribir su contraseña. Si el dispositivo no tiene Face ID/huella, no se pide. "Entrar con mi contraseña" cierra la sesión de ese dispositivo y borra la llave guardada. Es un candado local (no lo revisa el servidor); el del servidor es la verificación en dos pasos.
  - **Seguridad PUBLICADA el 14 dic 2026 (v64; prueba-fase7 = PRUEBA OK; fase7 aplicada; equipo-admin, publicidad, meta-leads y avisos desplegadas)**: `supabase/fase7-seguridad.sql`. Verificación en dos pasos (TOTP, app de códigos del teléfono): `mfa_ok()` va dentro de `mi_espacio()` y `es_dueno()` y hay una política restrictiva "2 pasos" en todas las tablas y en storage.objects: quien la activó, sin código (aal2) no ve nada. `equipo.pedir_2fa` = a quién se la exige la app al entrar (empieza solo la master; luego `update equipo set pedir_2fa = true`). Registro de actividad: tabla `bitacora` (borrados, reasignaciones, descargas, entradas, cambios del equipo), solo la ve el admin; `anotar_evento()` con lista cerrada de acciones. Respaldo y Excel: el líder de cada espacio (admin, incluye plan Individual) y los asesores sin marca (como Rubén); los asesores de una inmobiliaria no. Restaurar: solo el admin. Ajustes → Seguridad: activar, cerrar sesión en todos los dispositivos, registro. equipo-admin: `quitar_2fa` (perdió su teléfono). equipo-admin, publicidad, meta-leads y avisos exigen el código si la cuenta lo tiene. Si la master pierde su teléfono: Supabase → Authentication → Users → su usuario → borrar el factor MFA. Prueba: scratchpad `prueba-fase7.sql`.
  - **"Solo sus propiedades" PUBLICADO el 14 dic 2026 (v63; prueba-fase6 = PRUEBA OK; Rubén activado)**: `supabase/fase6-solo-sus-propiedades.sql` agrega `equipo.solo_sus_propiedades` y lo activa para Rubén (además ve_propiedades = true). Él ve Propiedades solo con las suyas (también desarrollos); sin Bolsa ni casilla de la página web (candado en la base: trigger `limitar_solo_sus`). Sus propiedades son privadas: solo él y el administrador las ven; no salen en la hoja de Google, la bolsa ni la página. Prueba: scratchpad `prueba-fase6.sql`.
  - **Bolsa inmobiliaria PUBLICADA el 14 dic 2026 (v62)**: prueba-fase5 dio PRUEBA OK, fase5-bolsa.sql aplicada (`bolsa()` security definer), app v62 en vivo; la bolsa arrancó vacía. `supabase/fase5-bolsa.sql` (función `bolsa()`, solo lectura, sin propietario/dirección/comisión interna; solo espacios activos y Disponible/Apartada) + `js/views/bolsa.js` + "Compartir propiedad" ahora publica en la bolsa (`data.bolsa`, `compartirPct`, `compartirExclusiva`, `bolsaPor`, `bolsaDesde`). En el celular la Bolsa se abre con las pestañas de Propiedades. Prueba que se deshace sola: scratchpad `prueba-fase5.sql`. Orden: 1) prueba, 2) SQL, 3) app v62.
  - **v61 publicada**: página `crmy/index.html` (miniatura de WhatsApp con título y logo CRMy; redirige a `../?c=1`). El mensaje de bienvenida y las guías usan ese enlace; las guías también tienen etiquetas og de CRMy.
  - **v60 PUBLICADA el 14 dic 2026** (marca CRMy + guía de instalación + botón "Copiar mensaje de bienvenida" en Clientes del CRM, que manda el enlace `?c=1`). El dominio crmyinmobiliario.com NO se compró por decisión de Diego; la función `acceso` local ya acepta ese dominio pero NO está publicada (no hace falta hasta comprarlo).
  - **Marca CRMy Inmobiliario (v60)**: clientes del CRM y el dominio `crmyinmobiliario.com` (por comprar) muestran el acceso, ícono (`assets/crmy.svg`, `assets/app/crmy-*.png`, `icono.php?n=crmy`) y nombre CRMy. El equipo de Hernández sigue en app.hernandezinmobiliaria.com con su marca. Asesores "sin marca" de Hernández también ven CRMy. La misma app se sube a los dos dominios. Falta: comprar dominio, crear el sitio en Hostinger, agregar `https://crmyinmobiliario.com/**` a las Redirect URLs de Supabase Auth y publicar la función `acceso` (acepta el dominio nuevo para recuperar contraseña).
  - **v60**: `guia-instalar.html` (instalar la app en iPhone, Android y computadora + activar avisos). Enlazada desde el acceso ("¿Cómo instalar la app?") y desde Ajustes → Instalar la app. El botón "Abrir mi CRM" de la guía usa `?c=1` para que el ícono instalado salga neutro (CRM) y no con la marca de Hernández; al iniciar sesión un cliente también se cambia a neutro.
  - Botón **Compartir propiedad** (todos, Hernández y clientes): pregunta si hay exclusiva y cuánto % de comisión se comparte, y arma el mensaje para colegas (WhatsApp, copiar, ficha PDF). No incluye propietario ni dirección exacta. Lo último elegido queda en la propiedad (compartirPct, compartirExclusiva).
## v42 · Gasto en publicidad por propiedad (11 dic 2026)
- Tarjeta "Publicidad" en la ficha: campañas ligadas (`data.campanas`), gasto por campaña y por semana contra el presupuesto (20% de la comisión). El admin liga campañas y puede "Actualizar gasto".
- Función `publicidad` + tablas `campanas`/`gasto_semanal` + cron lunes (supabase/fase3k-publicidad.sql). Meta con `META_ADS_TOKEN` (ads_read); Google con publicidad/script-google-ads.js. Pasos en PASOS-PUBLICIDAD.md.

## v41 · Opinión de valor (11 dic 2026)
- Expediente del vendedor → Inmueble: nuevo documento "Opinión de valor o estudio de mercado" (`C.DOCS_INMUEBLE`). Solo el administrador lo ve y lo sube, como el resto del expediente.

## v40 · Propiedades compartidas (11 dic 2026)
- Casilla "Nos la comparte otra inmobiliaria o asesor con la exclusiva" (`data.compartida`) y "¿Quién nos la comparte?" (`data.compartidaPor`). En compartidas `comision` es lo que cobran ellos y nos toca la mitad (`C.comisionNuestra`, `C.PARTE_COMPARTIDA`).
- El reparto usa la misma regla sobre esa mitad (Diego lo eligió): de 5% → nos toca 2.5% → 0.5% publicidad; 1.5% + 0.5% o 1% + 1%. Los expedientes nuevos toman la comisión que nos toca, y al cambiarla se actualizan los abiertos.
- Publicar una compartida en la página solo lo decide el administrador (al asesor se le oculta la casilla; `supabase/fase3j-compartidas.sql` lo asegura en la base de datos).
- La hoja agrega "Compartida por", "Comisión que se cobra %" y "Nos toca %".

## v39 · Propiedades que opcionan los asesores, página web y hoja (11 dic 2026)
- `supabase/fase3i-propiedades-asesores.sql` (aplicado): un asesor con acceso a propiedades da de alta las que opciona (`data.opciono` = su user_id) y solo edita esas; no puede cambiar quién la opcionó ni marcar quién la vendió (`data.vendio`, solo admin). Solo el admin borra. Fotos: el asesor sube y borra las suyas. Disparador `limitar_propiedad` reemplaza a `limitar_asesor` en propiedades.
- Reparto (nota de Diego, solo entre Diego Hernández Romo y Miguel): del 5% → 1% publicidad; vende quien opcionó 3% + 1% al otro; vende el otro 2% + 2%. Otras comisiones, misma proporción (`C.repartoProp`, `C.PAR_REPARTO`). Se ve en la ficha de la propiedad.
- Casilla "Publicar en hernandezinmobiliaria.com" (`data.publicarWeb`): sale en la página si tiene foto y está Disponible o Apartada. Sin dirección ni propietario.
- Puente: `public_html/api/propiedades.php` (plantilla sin llave en `web/api/propiedades.plantilla.php`). Sin parámetros → JSON para la página (5 min de caché en el servidor; responde `Cache-Control: no-store, private` porque el CDN de Hostinger la guardaba una semana, y la página pide `?m=<minuto>`); `?formato=csv&k=CLAVE` → registro para la hoja. La clave vive en la tabla `claves` (id `hoja`).
- Página web: `index.html` carga `/api/propiedades.php` (máx. 2.5 s) y luego `assets/index-crm20261211.js` (copia de `index-crm20261210.js` que agrega esas propiedades a la lista sin repetir nombres). Respaldo del index anterior en el scratchpad (`web/index-respaldo-2026-12-11.html`).
- Hoja de Google "Registro de propiedades - Hernández Inmobiliaria" en la cuenta diegoinmo23@gmail.com (id 1mCEbj5kVUkAuddiCaW0c_-3cZjzewIstR1YAC8k-1Og): A1 tiene `=IMPORTDATA(...api/propiedades.php?formato=csv&k=...)` con la clave de la tabla `claves` (cambiada el 11 dic; las hojas del Drive UDG ya no reciben datos). Google la refresca cada hora más o menos.

## v38 · La comisión de una propiedad llega a todos (11 dic 2026)
- Al cambiar la comisión de una propiedad, también se cambia en sus expedientes abiertos (los ya cobrados no se tocan). El aviso dice cuántos expedientes se actualizaron.
- Se corrigió en la base de datos el expediente A-0001 (Depa Torre Cibeles 1): de 5% a 2%, igual que la propiedad.
- La app vuelve a leer todo de la nube al regresar tras 15 segundos (antes 1 minuto) y cuando se recupera la conexión en vivo.

## v37 · Entrar con correo o celular (11 dic 2026)
- `equipo.celular` (10 dígitos, único; supabase/fase3h-celular-acceso.sql). El administrador lo pone en Ajustes → Tu equipo → Celular (acción `celular` de equipo-admin, también para la cuenta master) o al dar de alta.
- Función `acceso` (Verify JWT apagado): con celular + contraseña busca el correo con la llave de servicio, entra con `signInWithPassword` y regresa solo la sesión (la página hace `setSession`). Nunca regresa el correo; con datos malos responde igual y espera 0.9 s. `accion: recuperar` manda el enlace de contraseña al correo de esa cuenta sin decir si existe.
- Pantalla de acceso: un solo campo "Correo o celular" (si trae @ es correo).

## Leads de Inmuebles24 por correo (PUBLICADO 14 dic 2026)
- Inmuebles24 no tiene conexión pública para CRMs; manda un correo por cada consulta o clic en WhatsApp.
- Camino: iCloud (diegoinmo23@icloud.com) → regla de reenvío → Gmail → programa `publicidad/script-inmuebles24.gs`
  (Google Apps Script, cada 5 min) → función `portales` (Verify JWT apagado) → lead con origen "Inmuebles24".
- La función se identifica con la clave "portales" de la tabla claves (`supabase/fase9-portales.sql`, aplicada).
- Lee: REF (no duplica), tipo (consulta / WhatsApp), aviso, código de aviso, precio, nombre, teléfono, correo,
  mensaje, lo que busca, rango de precio y zonas. Si el teléfono ya es de un lead vigente del mismo asesor, se anota en su historial.
- Asignación (decisión de Diego, 14 dic 2026): TODO Inmuebles24 va a su cuenta de asesor (Diego Hernández Romo, 7765e2a9),
  aunque el aviso diga "CÓD:MIGUEL" (Miguel Quintero ya NO recibe estos leads). El aviso llega también a la cuenta master.
  Se puede cambiar en ajustes.general.portales.asesor (para todos) o .anunciantes = { "CODIGO": "<user_id>" }.
- Apellido (pedido de Diego): si el interesado solo puso su nombre, se toma el apellido del remitente
  ("Karla Ruiz mediante Inmuebles24") o de su correo (karla.ruiz@, ruiz_karla@, karlaruiz94@, lic.eduardoprieto@).
  No se usa si son palabras como "bonita", "casa", o segundos nombres (anamaria@). El historial dice "apellido tomado del correo".
  Sin acentos cuando viene del correo (Marquez, no Márquez).
  DESDE 14 dic 2026 la MISMA regla aplica a TODOS los leads automáticos: meta-leads (Meta Ads), google-leads
  (Google Ads y formularios de la página web) y portales (Inmuebles24). El bloque "Apellido" es idéntico en las 3 funciones:
  si se cambia en una, copiarlo a las otras.
  Mejoras (14 dic): abreviaturas (glez→González, hdez→Hernández, mtz→Martínez…), ignora iniciales sin vocal (jgm),
  "Dani"+danielajerezano→Jerezano, y pone mayúscula inicial al nombre (augusto→Augusto).
  Leads anteriores: de 26 leads de Meta con solo nombre, 4 se completaron (Dani Jerezano, Aharhel González,
  Augusto Martinez, Karina Lomeli); los otros 22 no traen el apellido en su correo.
- PROBADO en vivo 14 dic 2026: Diego reenvió un aviso, entró el lead y llegó la notificación.
- Correos que no traen datos del interesado quedan en Gmail con la etiqueta "CRM Inmuebles24 revisar".
- Regla de iCloud ("Incluye en el asunto" REF:# → reenviar a Gmail) y programa de Gmail: INSTALADOS por Diego.

## TikTok Ads (app APROBADA e FUNCIONANDO 15 dic 2026, v75; lead de prueba recibido)
- TikTok Ads Manager "DIEGO HERNANDEZ ROMO_adv" (advertiser ID 7719434704327901204) y Business Center
  "DIEGO HERNANDEZ ROMO_bc" (ID 7719434604356304917). Aún sin campañas ni forma de pago.
- App "CRM Hernandez Inmobiliaria" (App ID 7719475977985720327), Approved. Redirect URL:
  https://jyeucmgpjqmjrqcvmvbx.supabase.co/functions/v1/tiktok
  Permisos: Ad account information, Reporting, Lead management (Leads retrieval + Test leads).
- Función "tiktok" (Verify JWT APAGADO): conexión con pase de un solo uso, leads firmados (X-Open-Signature), gasto por día.
  El permiso queda en la tabla claves (id "tiktok"); no caduca, solo deja de servir si se revoca en TikTok.
  (El aviso de TikTok sobre renovar permisos antes del 31 ene 2027 es de las APIs Organic y TTO, no de esta.)
- Único secreto que pega Diego: TIKTOK_APP_SECRET.
- HECHO: función "tiktok", supabase/fase13-tiktok.sql (reloj del lunes 7:10) y archivos v75.
- HECHO: Diego guardó el secreto y conectó la cuenta; TikTok confirma la suscripción de leads y el gasto responde (0 campañas).
- PROBADO 15 dic 2026: formulario "Casas en venta - General" (ID 7719662723369566485) y lead de prueba "Jane Doe" recibido en el CRM, asignado a Diego asesor.
- El lead de prueba de TikTok trae respuestas inventadas ("test lead: dummy data"), así que presupuesto y crédito se comprueban con el primer lead real.
- v76: en Publicidad, TikTok Ads sale en $0 ("Conectada, sin campañas todavía") mientras no haya campañas; solo lo ve la cuenta master. Con la primera campaña sale solo, como las demás.
- El aviso "Contrato pendiente" de TikTok se quitó al llenar los datos de facturación (15 dic 2026). Para anunciar falta cargar saldo; Diego decidió no hacerlo por ahora.
- Leads → Diego Hernández Romo (se cambia en Ajustes) + aviso a la master; origen "TikTok Ads".
- La cuenta de TikTok debe estar en pesos (MXN); si no, el gasto no se mezcla y sale un aviso.
- PENDIENTE: avisarle a TikTok las visitas agendadas. Ya se anotan en la tabla conversiones; para mandarlas se necesita un
  "CRM Event Set" y su token, que se generan en el Events Manager de TikTok (no requiere otra revisión de la app).

## Eliminar clientes del CRM definitivamente (PUBLICADO 15 dic 2026, v70)
- Clientes del CRM → tarjeta → "Eliminar definitivamente" (junto a Suspender). Hay que escribir el nombre del cliente.
- Función equipo-admin, acción "eliminar_espacio" (solo la master, con 2 pasos; nunca Hernández ni la cuenta master).
  Borra: fotos (bucket fotos) y documentos (bucket documentos), avisos_tareas de sus tareas, leads, propiedades, eventos,
  tareas, expedientes, archivos, ajustes, campanas (+ gasto), cuentas_publicidad, bitacora, equipo, el espacio (+ conexiones)
  y sus cuentas de acceso (también las desactivadas, por user_metadata.espacio). Deja nota en la bitácora de Hernández.
- Si en el futuro se agrega una tabla nueva con columna "espacio", hay que sumarla a la lista de esa acción.
- Hash publicado de equipo-admin: 1f6aea87a290cc4b (antes f6534b48e7dec207; respaldo en scratchpad/antes-eliminar).

## Avisos de "Visita agendada" a Meta / Google / TikTok (PUBLICADO 15 dic 2026; reemplaza a Zapier)
- Zapier: sus 2 flujos nunca procesaron un lead real (solo pruebas del 1 dic; el de Google Ads fallaba por permiso).
  La página ya no manda nada a Zapier. Diego CANCELÓ Zapier el 15 dic 2026.
- supabase/fase10-conversiones.sql (APLICADO): tabla conversiones (lead_id, plataforma, evento, fecha, datos, estado),
  trigger anotar_conversion en leads (solo Hernández; al llegar por 1a vez a visita/negociacion/apartado/ganado;
  meta si data.meta.leadgenId, google si data.google.gclid, tiktok si data.tiktok.leadId), clave "conversiones",
  reloj pg_cron "conversiones" cada 10 min. Prueba que se deshace sola: 0 antes de visita, 1 meta + 1 google, sin repetir.
- Función conversiones (Verify JWT apagado, hash d8380778ae363718): enviar (Meta CAPI al dataset 468286885072996
  "Hernandez Inmobiliaria Wordpress", evento "Visita agendada", action_source system_generated, lead_id + em/ph en sha256,
  token META_SYSTEM_TOKEN o META_CAPI_TOKEN; >7 días = omitido; 5 intentos), google_pendientes / google_listo
  (script publicidad/script-conversiones-google.js, cada hora, conversión "Lead calificado - Visita agendada"),
  estado, prueba_meta (test_event_code TEST...). TikTok: se anotan; falta mandarlos cuando aprueben la app.
- Prueba Meta 15 dic (TEST50762): events_received=1 → el token SÍ tiene permiso en el dataset (Meta avisó que ese
  código no tenía sesión de prueba activa para eventos de CRM, por eso no se vio en "Probar eventos").
- Script de Google INSTALADO 15 dic 3:20 a.m.: "CRM visitas" en la cuenta 840-526-2329, Cada hora, Habilitado,
  "Finalizó sin cambios"; el CRM respondió 200 (la clave la pegó Diego desde SQL Editor).

## Mapa en la Bolsa inmobiliaria (v72, 15 dic 2026)
- Bolsa → botón **Lista | Mapa**. Mapa con Leaflet + OpenStreetMap (gratis, se carga solo al abrir un mapa; `js/mapa.js`).
  Cada propiedad sale con su precio en su **zona aproximada** (círculo de ~550 m); si varias se enciman, sale "N propiedades" con la lista.
  Respeta los filtros de la Bolsa.
- Ubicación: "Editar propiedad" → **Ubicación en el mapa** (tocar el mapa o pegar un enlace de Google Maps). Se guarda en `data.mapa = {lat, lng}`.
  Si no tiene, se ubica por colonia con Nominatim (círculo punteado; guardado en el dispositivo, `crm-geo-colonias`).
- Privacidad: `bolsa()` (fase11-bolsa-mapa.sql, APLICADO) entrega solo `zona` redondeada a 0.005°; nunca el punto exacto. La página web pública no lo recibe.
- Botón **"Ver zona en Google Maps"** en la ficha de la Bolsa (zona o colonia) y **"Google Maps"** en Mis propiedades (punto exacto o dirección).
- Diego eligió el botón en lugar de Google Maps dentro del CRM (eso pide clave de Google Cloud con tarjeta). Si lo pide después: Maps JavaScript API con clave restringida a app.hernandezinmobiliaria.com.

## Arreglo: no se guardaban las propiedades (15 dic 2026)
- Desde que se aplicó fase7-seguridad.sql (14 dic, 7:13 p.m.), guardar cualquier propiedad daba
  `record "new" has no field "asesor"`: la bitácora (`anotar_cambio`) leía `new.asesor` en todas las tablas y `propiedades` no la tiene.
- Corregido con fase7b-bitacora-propiedades.sql (APLICADO): `new.asesor` solo se lee en leads. fase7-seguridad.sql ya trae la versión corregida.
- Probado con una prueba que se deshace sola (actualizar una propiedad como la cuenta master): sin error.
- Lección: en plpgsql no uses `new.columna` en una condición compartida por varias tablas; sepáralo en un `if` interno.
- v73: el botón de Google Maps busca con `C.lugarMaps()`: colonia + municipio; si la colonia solo repite el municipio
  ("Zapopan, Jalisco.", "Zapopan Norte"), usa el nombre de la propiedad. Probado en Google Maps con las 6 de la Bolsa.

## Publicar en Facebook e Instagram (v74 · 15 dic 2026 · FUNCIONANDO)
- Botón en la ficha de la propiedad (`js/redes.js`, `C.publicarRedes`, `C.puedeRedes`): elegir fotos (máx. 10), texto con IA editable y publicar. Publicación normal, no anuncio.
- Función `supabase/functions/redes/index.ts` (acciones preparar, redactar, publicar, estado) y tabla `publicaciones_redes` (`supabase/fase12-redes.sql`).
- La página sale de `propiedades.creado_por` (quién la subió), no de quién la opcionó. Reglas y pasos en `PASOS-REDES.md`.
- A Claude solo se le mandan datos públicos: nunca dirección, propietario ni comisión.
- Las fotos se ajustan en el navegador a la proporción de la portada (entre 4:5 y 1.91:1) y se suben a `fotos/redes/`; la función las borra al terminar.
- `data.redes` de la propiedad guarda la fecha y los enlaces (etiqueta "En redes").
- Probada la ventana en local con respuestas simuladas.
- 15 dic 2026: `fase12-redes.sql` APLICADO (protegida = true; ni asesores ni público la leen) y función `redes` publicada (arranca y rechaza sin sesión).
- "Verify JWT" apagado en `redes` el 15 dic 2026 (con el sí de Diego). La función revisa sola la sesión, los dos pasos y los permisos.
- `ANTHROPIC_API_KEY` guardada el 15 dic 2026. `preparar` y `redactar` probados con la sesión master y 4 propiedades reales (unos 6 s por texto; sin dirección ni propietario en el resultado).
- Estilo "Llamativo" (el de feed, preferido por Diego): natural, abre con "Casa en VENTA en fracc. Carrara, Capital Norte, Zapopan". Función actualizada el 15 dic 2026 y probada con 6 propiedades.
- Desarrollos: no se publica el nombre ni la ubicación exacta, solo la zona ("Casas en VENTA en Zapopan Norte"). Casilla y zona editables en la ventana; encendida de entrada si `p.desarrollo`. La función quita nombre, colonia, dirección y renglones de ubicación antes de llamar a Claude, y no deja publicar si el texto trae el nombre. El título solo se usa si también está en la colonia. Subido a la función `redes` el 15 dic 2026 y probado: Abie, Cygnus 3, Vitia y Cibeles ocultas no muestran el nombre, y publicar rechaza "Abie", "ABIÉ" y "#AbieResidencial".
- Campos nuevos en la ficha (solo Hernández): `delDesarrollo` y `zonaRedes`. Abie Residencial, Andrómeda, Adhara, Cobalto y Cygnus 3 son el mismo desarrollo: `fase12b-desarrollo-abie.sql`. La función oculta en cada una los nombres de todas. SQL aplicado y función subida el 15 dic 2026; probado en las cinco (ningún texto trae los nombres y publicar rechaza los nombres cruzados). Los campos de la ficha salen con la v74.
- 15 dic 2026: `META_PAGES_TOKEN` guardado (acción `estado`: no falta ningún permiso, ve las tres páginas y sus Instagram) y v74 subida a Hostinger.
- 15 dic 2026: primera publicación real (Casa Carrara, hecha por Diego) en Facebook e Instagram de Hernández Inmobiliaria. Facebook se ve sin sesión. Instagram pide iniciar sesión porque TODA la cuenta @hernandez_inmobiliaria1 tiene edad mínima de 18 (ajuste de Instagram, no del CRM); las cuentas de Zapopan y Miguel no lo tienen.
- FALTA: probar con las cuentas de Miguel y Rubén, y que Miguel comparta su página y su Instagram con permiso Contenido.

## Google Analytics en la página web (15 dic 2026)
- Propiedad GA4 "HERNANDEZ INMOBILIARIA", ID de medición G-PHWKMD87KP (es público, no es secreto). Instalado y comprobado: la visita de prueba salió en Tiempo real.
- `/assets/analytics-20261215.js` en index.html y en las 7 fichas `propiedad/*/index.html`, junto al píxel de Meta. Solo cuenta en hernandezinmobiliaria.com.
- Mide: page_view (lo manda Google solo, también al cambiar de sección: NO mandar page_view a mano o se duplica), view_item (ficha), clic_whatsapp, clic_telefono, clic_correo y generate_lead (solo si Web3Forms confirma). Sin datos del cliente, sin señales de Google ni anuncios personalizados.
- Aviso de privacidad actualizado (paquete `index-crm20261215b.js`) y código fuente en `Pagina Web Hdez Inmo/sitio-web`.
- Archivos publicados: `Pagina Web Hdez Inmo/analytics-2026-12-15`. Versión anterior para regresar: `Pagina Web Hdez Inmo/pixel-meta-2026-12-15`. Al cambiar html hay que limpiar la caché en Hostinger (hosting_cache_clear).

## SEO de la página web (PUBLICADO 15 dic 2026)
- Publicado: `Pagina Web Hdez Inmo/seo-2026-12-15` (copia en `web/seo/`). Para regresar: subir `respaldo-htaccess-anterior.txt` como `.htaccess`, los html de `analytics-2026-12-15` y limpiar la caché.
- `.htaccess`: la raíz la comparten la página y app.; por eso cada regla nueva revisa el dominio. www → sin www (301); enlaces viejos con guion bajo → /propiedades (301); lo que no existe → 404.
- `api/pagina.php` arma cada página con título, descripción, canonical, datos schema.org y el contenido visible; la app lo reemplaza al cargar. Usa los datos públicos de `api/propiedades.php`: lo que se publica u oculta en el CRM se refleja solo (hasta unos 10 min por las cachés). Si el CRM no responde, entrega la página como antes.
- `api/partes/*.php`: copia de las secciones fijas. Si cambia un texto de la app, actualizar también su parte. Al cambiar el nombre del paquete js, cambiarlo en index.html y en las 7 fichas (respaldo).
- `/sitemap.xml` (dinámico), `/robots.txt`, `/llms.txt`.
- Cobalto, Cygnus 3, Adhara y Andrómeda: solo "Zapopan Norte", también en los datos para Google.
- Comprobado con la prueba de resultados enriquecidos de Google (entra el Googlebot real). Si alguien finge ser Googlebot, el CDN de Hostinger da 403: es normal.
- Pendiente de Diego: ficha de Google como negocio de servicio en zona (dirección oculta) y Search Console (enviar sitemap).

## Promesa de compraventa en cada propiedad (v77 · 16 dic 2026 · PUBLICADO)
- `js/promesa.js`. Botón y tarjeta "Promesa de compraventa" en la ficha de las propiedades en Venta. Solo Hernández y solo el administrador (lleva RFC, CURP, CLABE y domicilios).
- Machote: `C.PROMESA_COMPRAVENTA` (documento de Claude de Diego). `{dato}` se llena solo; un renglón con `{?caso}` solo sale en ese caso. Se puede cambiar para todas en Ajustes (`settings.promesaCompraventa`) o solo en una propiedad, escribiendo en la hoja.
- Datos: propiedad, contrato de exclusiva, expediente y cliente. Lo que se escribe en el contrato manda. No cambia la etapa ni la propiedad del cliente (para no disparar avisos de conversión); solo guarda propietario y cuenta predial si la propiedad no los tenía.
- Se guarda en `archivos` con `promesa: true` y sin `expId` (por eso solo la lee el administrador; no hizo falta SQL). Un registro por propiedad, solo con lo escrito a mano. No cuenta como archivo.
- Borrador: se guarda solo y también al cerrar, cambiar de app o recargar; botón "Guardar y cerrar". Dice "Guardado" cuando ya llegó a la nube (evento `crm-guardado` de nube.js).
- Word con la misma plantilla de la exclusiva (`C.docx`), tamaño carta. PDF con Imprimir.
- Pendiente de Diego: que su abogado o notario valide el machote. No sirve para preventa, terrenos ni venta de un desarrollador.
- Para subir archivos: la llave de Hostinger dura 6 horas; si da 403 hay que pedir otra.
- v78: apartado que recibe el intermediario (cláusulas Tercera y Décima Tercera). Monto y fecha salen del expediente; Diego elige qué pasa con él: se entrega al vendedor al firmar, ya se entregó, se guarda hasta la escritura o se toma a cuenta de la comisión. Saldo = precio − apartado − anticipo. Avisa si fue en efectivo y el precio llega al límite de la ley antilavado (`LIMITE_EFECTIVO`, actualizar cada año).
- v79: botón Reiniciar en la promesa: "Cambiar de comprador" (borra lo del trato, `DEL_TRATO`; se quedan vendedor, inmueble y texto) o "Todo el contrato". Con Deshacer. Si solo se elige otro cliente, avisa que los pagos y fechas son del anterior. No toca la propiedad, el cliente ni el expediente.

## Comisión mercantil (v80-v81, 16 dic 2026)
- Ajustes → Comisión mercantil (`js/comision.js`), solo la cuenta master (`C.esDueno`). Los datos y el texto propio viven en `archivos` (`prom_comision_mercantil`, `promesa: true`, sin expediente): ningún asesor los lee.
- v80 se publicó desde otra sesión y no estaba en este repo. Antes de publicar, comparar lo que está en línea con esta carpeta.
- v81: texto nuevo con la Tercera Bis (Propiedades Compartidas; 50% después de publicidad si el otro trae al comprador), el 1% se aparta y se liquida con comprobantes, cobra el Captador y puede recibir apartados. Se quitaron los campos `administra` y `sobrante`. El texto propio guardado gana: para ver el nuevo hay que tocar "Restaurar el original".
- Texto anterior: `privado/comision-mercantil-texto-anterior-2026-12-16.txt`. Pendiente de Diego: abogado y contador.
- v82: el Anexo A y los datos del asesor comparaban con la cuenta master y ponían a Miguel como captador de todo. Ahora usan `C.PAR_REPARTO[1]`. El Anexo A sale en blanco (3 renglones) mientras no se elija "Con las propiedades del CRM" en la ventana del contrato.
