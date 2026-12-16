/* Contrato de promesa de compraventa de casa habitación, igual al machote de Diego (documento de Claude "Contrato de
   promesa de compraventa de casa habitación"). Solo Hernández y solo el administrador.
   - Se llena solo con la propiedad, el contrato de exclusiva, el expediente y el cliente comprador.
   - Los datos se cambian a la izquierda; el texto se edita directo en la hoja y sigue ligado a los datos.
   - Sale en Word (.docx) y se puede imprimir o guardar en PDF. */
(function (C) {
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  /* Machote. {dato} se llena solo · **negritas** · # título · "- " y "1. " listas · | tabla |
     Un renglón que empieza con {?caso} solo sale en ese caso (por ejemplo {?credito} o {?con_gravamen}). */
  C.PROMESA_COMPRAVENTA = `# Contrato de promesa de compraventa de casa habitación

En {municipio_firma}, Jalisco, el {fecha}, celebran este contrato de promesa de compraventa:

- **{vendedor}**, a quien se denominará **“EL PROMITENTE VENDEDOR”**.
- **{comprador}**, a quien se denominará **“EL PROMITENTE COMPRADOR”**.

Ambos se denominarán en conjunto **“LAS PARTES”**.

{?conyuge}Comparece **{conyuge}**, cónyuge de EL PROMITENTE VENDEDOR, para otorgar su consentimiento a esta operación.

Comparece también **{intermediario}**, persona física con RFC {intermediario_rfc}, quien opera bajo el nombre comercial “Hernández Inmobiliaria”, a quien se denominará **“EL INTERMEDIARIO”**. Interviene únicamente para los efectos de la cláusula Décima Tercera y no es vendedor ni comprador.

## Declaraciones

### I. Declara EL PROMITENTE VENDEDOR

1. Que es de nacionalidad {v_nacionalidad}, mayor de edad, con RFC {v_rfc}, CURP {v_curp} y domicilio en {v_domicilio}. Se identifica con {v_identificacion}.
{?v_soltero}2. Que su estado civil es {v_estado_civil}.
{?v_casado}2. Que su estado civil es {v_estado_civil}. Que contrajo matrimonio bajo el régimen de {v_regimen}.
3. Que es propietario del inmueble ubicado en {domicilio}, en adelante **“EL INMUEBLE”**, con estos datos:
   - Superficie de terreno: {m2_terreno}
   - Superficie de construcción: {m2_construccion}
   - Folio real: {folio_real}
   - Cuenta predial: {cuenta_predial}
   - Cajones de estacionamiento, bodega y demás accesorios: {accesorios}
4. Que acredita la propiedad con la escritura pública número {escritura_num}, de fecha {escritura_fecha}, otorgada ante el Notario Público número {escritura_notario} de {escritura_municipio}, inscrita en el Registro Público de la Propiedad. Las medidas y linderos son los que constan en esa escritura.
5. Que la situación de gravámenes de EL INMUEBLE es la siguiente:
{?sin_gravamen}   - Está libre de hipotecas, embargos y cualquier otro gravamen, según el certificado de fecha {certificado_fecha}.
{?con_gravamen}   - Reporta {gravamen_tipo} a favor de {acreedor}, crédito número {gravamen_credito}, con saldo aproximado de {gravamen_saldo} al {gravamen_fecha}, según el certificado y el estado de cuenta que se agregan en el Anexo A.
{?sin_excepciones}6. Que EL INMUEBLE no está arrendado ni ocupado por terceros, no es materia de juicio y no está prometido ni vendido a otra persona.
{?con_excepciones}6. Que EL INMUEBLE no está arrendado ni ocupado por terceros, no es materia de juicio y no está prometido ni vendido a otra persona. Con excepción de: {excepciones}.
7. Que los pagos de predial, agua y cuotas de mantenimiento están al corriente, o lo estarán a la fecha de escrituración.

### II. Declara EL PROMITENTE COMPRADOR

1. Que es de nacionalidad {c_nacionalidad}, mayor de edad, de estado civil {c_estado_civil}, con RFC {c_rfc}, CURP {c_curp} y domicilio en {c_domicilio}. Se identifica con {c_identificacion}.
2. Que visitó EL INMUEBLE, conoce su estado físico y recibió copia de los documentos marcados en el Anexo A.
3. Que fue informado por escrito de la situación de gravámenes descrita en la declaración I.5.
{?por_cuenta_propia}4. Que los recursos con los que pagará son de procedencia lícita y que actúa por cuenta propia.
{?por_otro}4. Que los recursos con los que pagará son de procedencia lícita y que actúa por cuenta de {beneficiario}.

### III. Declaran LAS PARTES

1. Que se reconocen la personalidad y capacidad con la que comparecen.
2. Que celebran este contrato libremente, sin error, dolo, violencia ni mala fe, conforme a los artículos 1835, 1836 y 1837 del Código Civil del Estado de Jalisco.

## Cláusulas

### Primera. Objeto

EL PROMITENTE VENDEDOR se obliga a vender y EL PROMITENTE COMPRADOR se obliga a comprar EL INMUEBLE, mediante contrato definitivo de compraventa otorgado en escritura pública, en el plazo y con las condiciones de este contrato. Esta promesa no transmite la propiedad de EL INMUEBLE.

### Segunda. Precio

El precio total es de **{precio}**. LAS PARTES no podrán modificarlo sino por convenio escrito y firmado por ambas.

### Tercera. Forma de pago

{?apartado}EL PROMITENTE COMPRADOR ya entregó un **apartado** de {apartado}, el {apartado_fecha}, {apartado_forma}. Lo recibió EL INTERMEDIARIO, directamente o por medio de uno de sus asesores. El apartado forma parte del precio.

{?apartado}EL PROMITENTE COMPRADOR pagará el resto del precio así:

{?sin_apartado}EL PROMITENTE COMPRADOR pagará el precio así:

1. **Anticipo:** {anticipo}, a más tardar el {anticipo_fecha}, por transferencia electrónica.
{?anticipo_vendedor}   - A la cuenta de EL PROMITENTE VENDEDOR en {banco}, CLABE {clabe}, a nombre de {titular}.
{?anticipo_deposito}   - En depósito con {depositario}, que lo entregará a EL PROMITENTE VENDEDOR al firmarse la escritura, o a quien corresponda según este contrato.
2. **Saldo:** {saldo}, al firmarse la escritura pública.
{?contado}   - Con recursos propios, por transferencia electrónica o cheque de caja.
{?credito}   - Con un crédito de {credito_institucion} por {credito_monto}, y la diferencia de {diferencia} con recursos propios.

El anticipo forma parte del precio. Cada pago se comprobará con el recibo del Anexo C y el comprobante de la transferencia.

Ningún pago se hará en efectivo ni en metales preciosos cuando el valor de la operación alcance el límite del artículo 32 de la Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita. La prohibición incluye el depósito de efectivo en ventanilla bancaria.

### Cuarta. Financiamiento

{?contado}El pago del saldo no depende de ningún crédito. La falta de financiamiento no libera a EL PROMITENTE COMPRADOR de sus obligaciones.

{?credito}EL PROMITENTE COMPRADOR presentará su solicitud de crédito completa dentro de los 5 días hábiles siguientes a la firma. Se aplicarán estas reglas:

{?credito}1. Si la institución niega el crédito por causas no imputables a EL PROMITENTE COMPRADOR, este lo avisará por escrito con la constancia de la institución, a más tardar el {credito_limite}.
{?credito}2. En ese caso el contrato terminará sin pena para ninguna de LAS PARTES, y el anticipo se devolverá completo dentro de los 10 días hábiles siguientes al aviso.
{?credito}3. Si la negativa se debe a información falsa, a documentos no entregados o a deudas contratadas después de la firma, se considerará incumplimiento de EL PROMITENTE COMPRADOR.
{?credito}4. EL PROMITENTE VENDEDOR permitirá el avalúo y entregará los documentos que pida la institución.

### Quinta. Gravámenes

{?sin_gravamen}EL PROMITENTE VENDEDOR se obliga a mantener EL INMUEBLE libre de gravámenes hasta la firma de la escritura.

{?con_gravamen}EL PROMITENTE VENDEDOR se obliga a entregar EL INMUEBLE libre del gravamen descrito en la declaración I.5, conforme a estas reglas:

{?con_gravamen}1. Entregará el saldo para liquidación emitido por el acreedor, vigente a la fecha de escrituración, al menos 5 días hábiles antes de la firma.
{?con_gravamen}2. El adeudo se liquidará {gravamen_liquida}.
{?con_gravamen}3. La cancelación del gravamen se otorgará ante el notario que formalice la compraventa, antes o al mismo tiempo que la escritura.
{?con_gravamen}4. Los gastos de cancelación y cualquier diferencia entre el saldo estimado y el saldo real serán a cargo de EL PROMITENTE VENDEDOR.
{?con_gravamen}5. Si el gravamen no puede cancelarse en el plazo de la cláusula Sexta, se considerará incumplimiento de EL PROMITENTE VENDEDOR, salvo demora comprobada del acreedor. En ese caso el plazo se ampliará hasta por 30 días naturales.

### Sexta. Plazo y firma de la escritura

LAS PARTES firmarán la escritura pública de compraventa **a más tardar el {escrituracion}**, ante el Notario Público número {notario} de {notario_municipio}, Jalisco.

1. Cualquiera de LAS PARTES podrá citar a la otra a firmar, con al menos 5 días hábiles de anticipación, indicando fecha y hora.
2. EL PROMITENTE VENDEDOR entregará al notario los documentos del Anexo A dentro de los 10 días hábiles siguientes a la firma de este contrato.
3. El plazo solo podrá prorrogarse por escrito firmado por LAS PARTES.

### Séptima. Obligaciones de EL PROMITENTE VENDEDOR

Mientras este contrato esté vigente, EL PROMITENTE VENDEDOR se obliga a:

1. No vender, prometer, rentar ni gravar EL INMUEBLE.
2. Conservarlo en el estado en que EL PROMITENTE COMPRADOR lo visitó.
3. Pagar predial, agua, luz, gas y mantenimiento hasta la fecha de entrega.
4. Informar de inmediato cualquier embargo, demanda o hecho que afecte la operación.
5. Responder por evicción y vicios ocultos en los términos del Código Civil del Estado de Jalisco.

### Octava. Entrega del inmueble

{?entrega_firma}La posesión se entregará al firmarse la escritura y recibirse el pago total. EL INMUEBLE se entregará desocupado, con llaves y accesos, y con los bienes del Anexo B. Antes de esa fecha, EL PROMITENTE COMPRADOR no podrá ocuparlo ni hacer obras.
{?entrega_despues}La posesión se entregará el {entrega_fecha}, una vez recibido el pago total. EL INMUEBLE se entregará desocupado, con llaves y accesos, y con los bienes del Anexo B. Antes de esa fecha, EL PROMITENTE COMPRADOR no podrá ocuparlo ni hacer obras.

### Novena. Gastos e impuestos

- **A cargo de EL PROMITENTE COMPRADOR:** impuesto sobre transmisiones patrimoniales, derechos de registro, avalúo, honorarios notariales de la compraventa y gastos de su crédito.
- **A cargo de EL PROMITENTE VENDEDOR:** impuesto sobre la renta por la venta, certificados y constancias de no adeudo, y cancelación de gravámenes.

### Décima. Incumplimiento y pena convencional

Si una de LAS PARTES incumple, la otra le notificará por escrito y le dará 10 días hábiles para corregir. Si no lo hace, la parte cumplida podrá elegir entre:

1. Exigir el cumplimiento forzoso de este contrato, incluida la firma de la escritura; o
2. Rescindir el contrato y cobrar una pena convencional de **{pena}, equivalente al {pena_pct}% del precio total**.

La pena es igual para ambas PARTES y sustituye el pago de daños y perjuicios. Si se elige la rescisión:

- **Por incumplimiento de EL PROMITENTE VENDEDOR:** devolverá todo lo recibido y pagará la pena, dentro de los 10 días hábiles siguientes a la rescisión.
- **Por incumplimiento de EL PROMITENTE COMPRADOR:** EL PROMITENTE VENDEDOR descontará la pena del anticipo y devolverá el resto en el mismo plazo. Si el anticipo no alcanza, EL PROMITENTE COMPRADOR pagará la diferencia.

### Décima Primera. Caso fortuito o fuerza mayor

Ninguna de LAS PARTES pagará la pena si el incumplimiento se debe a caso fortuito o fuerza mayor comprobados. El plazo se suspenderá mientras dure el impedimento. Si dura más de 60 días naturales, cualquiera podrá terminar el contrato sin pena y el anticipo se devolverá completo dentro de los 10 días hábiles siguientes.

### Décima Segunda. Cesión y sucesores

Ninguna de LAS PARTES podrá ceder sus derechos sin autorización escrita de la otra. Este contrato obliga a sus herederos y sucesores en los términos de ley.

### Décima Tercera. Intermediación

LAS PARTES reconocen que la operación se logró por la intervención de EL INTERMEDIARIO, y acuerdan que:

1. Su comisión es la pactada en el contrato de intermediación de fecha {intermediacion_fecha}, a cargo de {comision_cargo}, y se pagará conforme a lo estipulado en ese contrato.
{?sin_apartado}2. EL INTERMEDIARIO no recibe ni custodia el anticipo ni el precio.
{?apartado_entregado}2. EL INTERMEDIARIO recibió el apartado de {apartado} y ya lo entregó completo a EL PROMITENTE VENDEDOR, quien con su firma reconoce haberlo recibido. EL INTERMEDIARIO no recibe ni custodia el anticipo ni el resto del precio.
{?apartado_firma}2. EL INTERMEDIARIO recibió el apartado de {apartado} y lo entrega completo a EL PROMITENTE VENDEDOR al firmarse este contrato. EL PROMITENTE VENDEDOR, con su firma, reconoce haberlo recibido. EL INTERMEDIARIO no recibe ni custodia el anticipo ni el resto del precio.
{?apartado_guardo}2. EL INTERMEDIARIO recibió el apartado de {apartado} y lo conservará en depósito, sin disponer de él, hasta la firma de la escritura, cuando lo entregará a EL PROMITENTE VENDEDOR. EL INTERMEDIARIO no recibe ni custodia el anticipo ni el resto del precio.
{?apartado_comision}2. EL INTERMEDIARIO recibió el apartado de {apartado} y lo conservará en depósito, sin disponer de él, hasta la firma de la escritura. En ese momento lo tomará a cuenta de su comisión, lo que EL PROMITENTE VENDEDOR autoriza. EL INTERMEDIARIO no recibe ni custodia el anticipo ni el resto del precio.
{?apartado_elegir}2. EL INTERMEDIARIO recibió el apartado de {apartado} y {apartado_destino}. EL INTERMEDIARIO no recibe ni custodia el anticipo ni el resto del precio.
{?apartado}   - El apartado sigue las mismas reglas que el anticipo: se devolverá en los mismos casos y plazos, y se tomará a cuenta de la pena si incumple EL PROMITENTE COMPRADOR. Lo devolverá quien lo tenga en su poder.
{?apartado}   - Estas reglas sustituyen a las del recibo de apartado.
3. EL INTERMEDIARIO no garantiza las obligaciones de LAS PARTES, pero responde por sus propios actos y por la información que proporcione.

### Décima Cuarta. Prevención de lavado de dinero y datos personales

LAS PARTES entregarán la identificación, los documentos y la información que exija la ley de la materia a EL INTERMEDIARIO y al notario. EL INTERMEDIARIO tratará los datos personales conforme a su aviso de privacidad, disponible en {aviso_web}, que LAS PARTES declaran conocer.

### Décima Quinta. Notificaciones

Los avisos se harán por escrito en los domicilios señalados en las declaraciones, o en estos correos:

- EL PROMITENTE VENDEDOR: {v_correo}
- EL PROMITENTE COMPRADOR: {c_correo}

El aviso por correo surtirá efectos cuando se confirme su recepción. Los avisos de incumplimiento y rescisión se entregarán en el domicilio, con acuse de recibo o por medio de notario. Todo cambio de datos deberá avisarse por escrito.

### Décima Sexta. Acuerdo completo

Este contrato y sus anexos contienen todo lo acordado sobre la compraventa entre LAS PARTES. Cualquier cambio requiere la firma de ambas. Si una cláusula resulta nula, las demás conservarán su validez.

### Décima Séptima. Ley y tribunales

Este contrato se rige por el Código Civil del Estado de Jalisco. Para cualquier controversia, LAS PARTES se someten a los tribunales competentes del Primer Partido Judicial del Estado de Jalisco y renuncian a cualquier otro fuero.

## Firmas

Leído el contrato, LAS PARTES lo firman en {ejemplares} ejemplares, en el lugar y la fecha señalados al inicio, y rubrican cada hoja y sus anexos.

| Carácter | Nombre completo | Firma |
| EL PROMITENTE VENDEDOR | {vendedor} |  |
{?conyuge}| Cónyuge de EL PROMITENTE VENDEDOR | {conyuge} |  |
| EL PROMITENTE COMPRADOR | {comprador} |  |
| EL INTERMEDIARIO (solo cláusula Décima Tercera) | {intermediario} |  |
| Testigo 1 | {testigo1} |  |
| Testigo 2 | {testigo2} |  |

## Anexos

### Anexo A. Documentos entregados

| Documento | ¿Se entregó? (Sí / No) | Fecha o vigencia |
| Escritura pública de propiedad |  |  |
| Certificado de libertad o de gravamen |  |  |
| Identificaciones oficiales de vendedor y cónyuge |  |  |
| Acta de matrimonio, si aplica |  |  |
| Constancias de situación fiscal |  |  |
| Recibo de predial y constancia de no adeudo |  |  |
| Recibo de agua y constancia de no adeudo |  |  |
| Constancia de no adeudo de mantenimiento, si aplica |  |  |
| Régimen de condominio y reglamento, si aplica |  |  |
| Estado de cuenta o saldo del acreedor, si hay gravamen |  |  |
| Poder notarial, si firma un apoderado |  |  |

### Anexo B. Bienes incluidos en la venta

| Bien | Cantidad | Estado |
| Cocina integral |  |  |
| Clósets |  |  |
| Calentador de agua |  |  |
| Aires acondicionados |  |  |
| Lámparas y cortinas |  |  |
|  |  |  |

Lo que no aparezca en esta lista y pueda retirarse sin dañar EL INMUEBLE no forma parte de la venta.

### Anexo C. Recibo de anticipo

Recibí de **{comprador}** la cantidad de **{anticipo}**, por transferencia electrónica con clave de rastreo {rastreo}, el {recibo_fecha}.

Corresponde al anticipo pactado en la cláusula Tercera del contrato de promesa de compraventa de fecha {fecha}, sobre el inmueble ubicado en {domicilio}. Esta cantidad forma parte del precio total.

| Recibe (EL PROMITENTE VENDEDOR o depositario) | Firma |
| {recibe} |  |`;

  /* ---------- Campos ----------
     Cada dato sale solo del CRM (propiedad, contrato de exclusiva, expediente, cliente). Si se escribe otra cosa, manda lo escrito. */
  const CIVIL = ['soltero', 'soltera', 'casado', 'casada', 'divorciado', 'divorciada', 'viudo', 'viuda'];
  const REGIMEN = ['separación de bienes', 'sociedad legal', 'sociedad conyugal'];
  const casado = (k) => (v) => /^casad/.test(v[k] || '');
  const POR_ELEGIR = { value: 'casado(a)', label: 'Casado o casada (falta elegir)' }; // viene del expediente del vendedor, que no dice cuál
  const gravado = (v) => v.gravamen === 'Con gravamen';
  const conCredito = (v) => v.pago_saldo === 'Con crédito';
  const conApartado = (v) => v.hay_apartado !== 'No';
  const APARTADO = ['Lo entrego al vendedor al firmar esta promesa', 'Ya se lo entregué al vendedor', 'Lo guardo hasta la escritura', 'Lo guardo y se toma a cuenta de mi comisión'];
  const destino = (n) => (v) => conApartado(v) && v.apartado_destino === APARTADO[n];
  const LIMITE_EFECTIVO = 941412.75; // 2026, artículo 32 de la ley antilavado (cambia cada año con la UMA)
  const deposito = (v) => v.anticipo_destino === 'En depósito';
  const SECCIONES = [
    { id: 'vendedor', nombre: 'Vendedor', campos: [
      { name: 'vendedor', label: 'Nombre completo', placeholder: 'Como aparece en su INE y en la escritura', full: true },
      { name: 'v_nacionalidad', label: 'Nacionalidad' },
      { name: 'v_rfc', label: 'RFC', mayus: true },
      { name: 'v_curp', label: 'CURP', mayus: true },
      { name: 'v_identificacion', label: 'Identificación', placeholder: 'Ej. INE número 1234567890' },
      { name: 'v_domicilio', label: 'Domicilio del vendedor', full: true },
      { name: 'v_correo', label: 'Correo', type: 'email' },
      { name: 'v_estado_civil', label: 'Estado civil', type: 'select', options: CIVIL.concat(POR_ELEGIR), empty: '— Elige —' },
      { name: 'v_regimen', label: 'Régimen matrimonial', type: 'select', options: REGIMEN, empty: '— Elige —', si: casado('v_estado_civil') },
      { name: 'conyuge_firma', label: '¿Firma el cónyuge?', type: 'select', options: ['Sí', 'No'], si: casado('v_estado_civil') },
      { name: 'conyuge', label: 'Nombre del cónyuge', full: true, si: (v) => casado('v_estado_civil')(v) && v.conyuge_firma !== 'No' },
    ] },
    { id: 'inmueble', nombre: 'Inmueble', campos: [
      { name: 'domicilio', label: 'Domicilio completo del inmueble', placeholder: 'Calle, números, colonia, código postal y municipio', full: true, hint: 'Como aparece en la escritura. Revisa que lleve el código postal.' },
      { name: 'm2_terreno', label: 'Terreno (m²)', type: 'number' },
      { name: 'm2_construccion', label: 'Construcción (m²)', type: 'number' },
      { name: 'folio_real', label: 'Folio real' },
      { name: 'cuenta_predial', label: 'Cuenta predial' },
      { name: 'accesorios', label: 'Cajones, bodega y accesorios', placeholder: 'Ej. 2 cajones y bodega, o ninguno', full: true },
      { name: 'escritura_num', label: 'Número de escritura' },
      { name: 'escritura_fecha', label: 'Fecha de la escritura', type: 'date' },
      { name: 'escritura_notario', label: 'Notaría número' },
      { name: 'escritura_municipio', label: 'Municipio de la notaría' },
      { name: 'gravamen', label: '¿Tiene hipoteca o embargo?', type: 'select', options: ['Sin gravamen', 'Con gravamen'] },
      { name: 'certificado_fecha', label: 'Fecha del certificado de libertad de gravamen', type: 'date', si: (v) => !gravado(v) },
      { name: 'gravamen_tipo', label: 'Tipo de gravamen', type: 'select', options: ['hipoteca', 'embargo', 'otro gravamen'], si: gravado },
      { name: 'acreedor', label: 'A favor de (acreedor)', placeholder: 'Ej. INFONAVIT', si: gravado },
      { name: 'gravamen_credito', label: 'Número de crédito', si: gravado },
      { name: 'gravamen_saldo', label: 'Saldo aproximado ($)', type: 'number', si: gravado },
      { name: 'gravamen_fecha', label: 'Fecha de ese saldo', type: 'date', si: gravado },
      { name: 'gravamen_liquida', label: '¿Cómo se liquida?', type: 'select', options: [
        { value: 'al firmar la escritura, con cargo al precio y mediante pago directo al acreedor', label: 'Al escriturar, con parte del precio' },
        { value: 'antes de la escrituración, con recursos de EL PROMITENTE VENDEDOR', label: 'Antes, lo paga el vendedor' }], si: gravado },
      { name: 'excepciones', label: 'Excepciones (solo si está rentado, ocupado o en juicio)', placeholder: 'Déjalo vacío si no hay', full: true, opcional: true },
    ] },
    { id: 'comprador', nombre: 'Comprador', campos: [
      { name: 'comprador', label: 'Nombre completo', placeholder: 'Como aparece en su INE', full: true },
      { name: 'c_nacionalidad', label: 'Nacionalidad' },
      { name: 'c_rfc', label: 'RFC', mayus: true },
      { name: 'c_curp', label: 'CURP', mayus: true },
      { name: 'c_identificacion', label: 'Identificación', placeholder: 'Ej. INE número 1234567890' },
      { name: 'c_domicilio', label: 'Domicilio del comprador', full: true },
      { name: 'c_correo', label: 'Correo', type: 'email' },
      { name: 'c_civil', label: 'Estado civil', type: 'select', options: CIVIL, empty: '— Elige —' },
      { name: 'c_regimen', label: 'Régimen matrimonial', type: 'select', options: REGIMEN, empty: '— Elige —', si: casado('c_civil') },
      { name: 'beneficiario', label: 'Compra a nombre de otra persona', placeholder: 'Déjalo vacío si compra para sí', full: true, opcional: true },
    ] },
    { id: 'operacion', nombre: 'Pago y fechas', campos: [
      { name: 'precio', label: 'Precio total ($)', type: 'number' },
      { name: 'fecha', label: 'Fecha del contrato', type: 'date' },
      { name: 'hay_apartado', label: '¿Recibiste apartado?', type: 'select', options: ['Sí', 'No'] },
      { name: 'apartado', label: 'Monto del apartado ($)', type: 'number', si: conApartado },
      { name: 'apartado_fecha', label: 'Fecha en que lo recibiste', type: 'date', si: conApartado },
      { name: 'apartado_forma', label: '¿Cómo te lo pagaron?', type: 'select', options: [{ value: 'por transferencia electrónica', label: 'Transferencia' }, { value: 'con cheque', label: 'Cheque' }, { value: 'en efectivo', label: 'Efectivo' }], empty: '— Elige —', si: conApartado },
      { name: 'apartado_destino', label: '¿Qué pasa con el apartado?', type: 'select', options: APARTADO, empty: '— Elige —', full: true, si: conApartado },
      { name: 'anticipo', label: 'Anticipo ($)', type: 'number', hint: 'Sin contar el apartado.' },
      { name: 'anticipo_fecha', label: 'Anticipo a más tardar el', type: 'date' },
      { name: 'anticipo_destino', label: '¿Quién recibe el anticipo?', type: 'select', options: ['El vendedor', 'En depósito'] },
      { name: 'banco', label: 'Banco del vendedor', si: (v) => !deposito(v) },
      { name: 'clabe', label: 'CLABE (18 dígitos)', si: (v) => !deposito(v) },
      { name: 'titular', label: 'Titular de la cuenta', si: (v) => !deposito(v) },
      { name: 'depositario', label: 'Notario o institución que lo guarda', si: deposito },
      { name: 'pago_saldo', label: '¿Cómo paga el saldo?', type: 'select', options: ['De contado', 'Con crédito'] },
      { name: 'credito_institucion', label: 'Institución del crédito', si: conCredito },
      { name: 'credito_monto', label: 'Monto del crédito ($)', type: 'number', si: conCredito },
      { name: 'credito_limite', label: 'Fecha límite para avisar si niegan el crédito', type: 'date', si: conCredito },
      { name: 'escrituracion', label: 'Escriturar a más tardar el', type: 'date' },
      { name: 'notario', label: 'Notaría número (donde se firma)' },
      { name: 'notario_municipio', label: 'Municipio de esa notaría' },
      { name: 'entrega', label: '¿Cuándo se entrega la casa?', type: 'select', options: ['Al firmar la escritura', 'En otra fecha'] },
      { name: 'entrega_fecha', label: 'Fecha de entrega', type: 'date', si: (v) => v.entrega === 'En otra fecha' },
      { name: 'pena_pct', label: 'Pena por incumplir (% del precio)', type: 'number', hint: 'El monto en pesos se calcula solo.' },
      { name: 'municipio_firma', label: 'Municipio donde se firma' },
      { name: 'ejemplares', label: 'Ejemplares que se firman', placeholder: 'Ej. tres' },
      { name: 'intermediacion_fecha', label: 'Fecha de tu contrato de intermediación', type: 'date', hint: 'La de tu contrato de exclusiva.' },
      { name: 'comision_cargo', label: 'La comisión la paga', type: 'select', options: ['EL PROMITENTE VENDEDOR', 'EL PROMITENTE COMPRADOR', 'AMBAS PARTES'] },
      { name: 'intermediario', label: 'Intermediario', full: true },
      { name: 'intermediario_rfc', label: 'RFC del intermediario', mayus: true, hint: 'Se queda guardado para los demás contratos.' },
      { name: 'aviso_web', label: 'Página del aviso de privacidad' },
      { name: 'testigo1', label: 'Testigo 1', opcional: true },
      { name: 'testigo2', label: 'Testigo 2', opcional: true },
      { name: 'rastreo', label: 'Clave de rastreo del anticipo', opcional: true, hint: 'Para el recibo (Anexo C), cuando ya se pagó.' },
      { name: 'recibo_fecha', label: 'Fecha en que se pagó', type: 'date', opcional: true },
    ] },
  ];
  const CAMPOS = {};
  SECCIONES.forEach((s) => s.campos.forEach((c) => { CAMPOS[c.name] = Object.assign({ sec: s.id }, c); }));
  // Datos calculados: de qué campo salen (al tocarlos en el contrato se abre ese campo).
  const SALE_DE = { saldo: 'anticipo', diferencia: 'credito_monto', pena: 'pena_pct', c_estado_civil: 'c_civil', recibe: 'vendedor' };
  const campoDe = (k) => SALE_DE[k] || k;
  // Lo que es de cada trato: se limpia al cambiar de comprador. El vendedor, el inmueble y tus datos se quedan.
  const SE_QUEDA = ['banco', 'clabe', 'titular', 'municipio_firma', 'ejemplares', 'intermediacion_fecha', 'comision_cargo', 'intermediario', 'intermediario_rfc', 'aviso_web'];
  const DEL_TRATO = (k) => !!CAMPOS[k] && CAMPOS[k].sec === 'operacion' && !SE_QUEDA.includes(k);
  const DEL_COMPRADOR = (k) => CAMPOS[k] && CAMPOS[k].sec === 'comprador';

  /* ---------- Lo guardado ----------
     Vive en la lista de archivos de la propiedad con promesa: true. Igual que el expediente del vendedor, en la nube
     solo lo puede leer el administrador (no se guarda en la propiedad porque esa la ven todos los asesores). */
  C.promesaDe = (propId) => (C.db.archivos || []).find((a) => a.promesa && a.propId === propId) || null;
  const copia = (o) => JSON.parse(JSON.stringify(o || {}));

  // Comprador: el que se eligió; si no, el del expediente de esta propiedad o el único cliente en Apartado o Cerrado.
  const compradorSugerido = (p) => {
    const exps = C.db.expedientes.filter((x) => x.propiedadId === p.id && C.get('leads', x.leadId)).sort((a, b) => new Date(b.creado) - new Date(a.creado));
    if (exps[0]) return exps[0].leadId;
    const firmes = C.db.leads.filter((l) => l.propiedadId === p.id && ['apartado', 'ganado'].includes(l.etapa));
    return firmes.length === 1 ? firmes[0].id : '';
  };
  const idComprador = (p, g) => {
    const id = g.compradorId != null ? g.compradorId : compradorSugerido(p);
    return id && C.get('leads', id) ? id : '';
  };

  /* Todos los datos: primero lo que sabe el CRM y encima lo que se escribió en el contrato. */
  const datosDe = (p, g, sin) => {
    const lead = C.get('leads', idComprador(p, g));
    const exp = lead && C.db.expedientes.filter((x) => x.propiedadId === p.id && x.leadId === lead.id).sort((a, b) => new Date(b.creado) - new Date(a.creado))[0];
    const credito = exp ? exp.tipoCredito : lead && lead.credito;
    const otra = (C.db.archivos || []).find((a) => a.promesa && a.datos && a.datos.intermediario_rfc);
    const excl = p.contratoExclusiva && p.contratoExclusiva.datos;
    const cajones = Number(p.estacionamientos) || 0;
    const escrito = Object.assign({}, g.datos, (g.compradores || {})[lead ? lead.id : '_']);
    if (sin) delete escrito[sin];
    const v = Object.assign({
      vendedor: p.propietario || (excl && excl.propietario) || '', v_nacionalidad: 'mexicana', v_rfc: '', v_curp: '', v_identificacion: '', v_domicilio: '', v_correo: '',
      v_estado_civil: p.vendedorCasado ? 'casado(a)' : '', v_regimen: '', conyuge: '',
      domicilio: (excl && excl.domicilio) || (exp && exp.apartadoDireccion) || [...new Set([p.direccion, p.colonia, p.ciudad, 'Jalisco'].filter(Boolean).join(', ').split(/\s*,\s*/))].join(', '),
      m2_terreno: Number(p.m2Terreno) || null, m2_construccion: Number(p.m2Construccion) || null, folio_real: '', cuenta_predial: p.cuentaPredial || '',
      accesorios: cajones ? `${cajones} ${cajones === 1 ? 'cajón' : 'cajones'} de estacionamiento` : '',
      escritura_num: '', escritura_fecha: '', escritura_notario: '', escritura_municipio: '',
      gravamen: 'Sin gravamen', certificado_fecha: '', gravamen_tipo: 'hipoteca', acreedor: '', gravamen_credito: '', gravamen_saldo: null, gravamen_fecha: '',
      gravamen_liquida: CAMPOS.gravamen_liquida.options[0].value, excepciones: '',
      comprador: lead ? lead.nombre : '', c_nacionalidad: 'mexicana', c_rfc: '', c_curp: '', c_identificacion: '', c_domicilio: '', c_correo: (lead && lead.email) || '', c_civil: '', c_regimen: '', beneficiario: '',
      precio: Number(exp && exp.precioOperacion) || Number(p.precio) || null, fecha: C.hoy(), hay_apartado: 'Sí', apartado: Number(exp && exp.apartadoMonto) || null, apartado_fecha: (exp && exp.apartadoMonto && exp.apartadoFecha) || '', apartado_forma: '', apartado_destino: '',
      anticipo: null, anticipo_fecha: '', anticipo_destino: 'El vendedor', banco: '', clabe: '', depositario: '',
      pago_saldo: credito && credito !== 'Contado' ? 'Con crédito' : 'De contado',
      credito_institucion: (exp && exp.institucion) || (credito && !['Contado', 'Bancario', 'Otro'].includes(credito) ? credito : ''), credito_monto: Number(exp && exp.montoCredito) || null, credito_limite: '',
      escrituracion: '', notario: '', notario_municipio: '', entrega: 'Al firmar la escritura', entrega_fecha: '', pena_pct: null,
      municipio_firma: p.ciudad || 'Zapopan', ejemplares: 'tres', intermediacion_fecha: (excl && excl.fecha) || '', comision_cargo: 'EL PROMITENTE VENDEDOR',
      intermediario: 'Diego Hernández Romo', intermediario_rfc: otra ? otra.datos.intermediario_rfc : '', aviso_web: 'hernandezinmobiliaria.com/aviso-de-privacidad',
      testigo1: '', testigo2: '', rastreo: '', recibo_fecha: '',
    }, escrito);
    // Estos dependen de otros datos que también pudieron cambiarse.
    if (!('titular' in escrito)) v.titular = v.vendedor;
    if (!('conyuge_firma' in escrito)) v.conyuge_firma = v.v_regimen === 'separación de bienes' ? 'No' : 'Sí';
    return v;
  };

  const FALTA = '________________';
  const num = (x) => Number(x) || 0;
  const red = (n) => Math.round(n * 100) / 100;
  const entregado = (v) => num(v.anticipo) + (conApartado(v) ? num(v.apartado) : 0);
  const porPagar = (v) => red(num(v.precio) - entregado(v)); // saldo al escriturar
  const dinero = (n) => (n > 0 && n < 1e9 ? `${C.money2(n)} (${C.numeroALetras(n)})` : '');
  const fechaLarga = (s) => { if (!s) return ''; const f = C.toDate(s); return `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}`; };
  const m2 = (n) => (num(n) ? `${num(n).toLocaleString('es-MX', { maximumFractionDigits: 2 })} m²` : '');

  /* Cómo se escribe cada dato en el contrato ('' = falta). */
  const textoDato = (k, v) => {
    const saldo = porPagar(v), listo = num(v.precio) && num(v.anticipo) && (!conApartado(v) || num(v.apartado));
    switch (k) {
      case 'precio': case 'anticipo': case 'apartado': return dinero(num(v[k]));
      case 'saldo': return listo ? dinero(saldo) : '';
      case 'credito_monto': case 'gravamen_saldo': return num(v[k]) ? C.money2(num(v[k])) : '';
      case 'diferencia': return listo && num(v.credito_monto) && saldo >= num(v.credito_monto) ? C.money2(red(saldo - num(v.credito_monto))) : '';
      case 'pena': return num(v.precio) && num(v.pena_pct) ? C.money2(red((num(v.precio) * num(v.pena_pct)) / 100)) : '';
      case 'm2_terreno': case 'm2_construccion': return m2(v[k]);
      case 'c_estado_civil': return casado('c_civil')(v) ? `${v.c_civil}${v.c_regimen ? ` bajo el régimen de ${v.c_regimen}` : ''}` : v.c_civil || '';
      case 'recibe': return deposito(v) ? v.depositario || '' : v.vendedor || '';
      default: {
        const c = CAMPOS[k];
        if (!c) return null; // no es un dato del machote: se deja tal cual
        return c.type === 'date' ? fechaLarga(v[k]) : String(v[k] ?? '').trim();
      }
    }
  };
  const CONDICION = {
    conyuge: (v) => casado('v_estado_civil')(v) && v.conyuge_firma !== 'No', v_soltero: (v) => !casado('v_estado_civil')(v), v_casado: casado('v_estado_civil'),
    sin_gravamen: (v) => !gravado(v), con_gravamen: gravado, sin_excepciones: (v) => !String(v.excepciones || '').trim(), con_excepciones: (v) => !!String(v.excepciones || '').trim(),
    por_cuenta_propia: (v) => !String(v.beneficiario || '').trim(), por_otro: (v) => !!String(v.beneficiario || '').trim(),
    apartado: conApartado, sin_apartado: (v) => !conApartado(v), apartado_firma: destino(0), apartado_entregado: destino(1), apartado_guardo: destino(2), apartado_comision: destino(3),
    apartado_elegir: (v) => conApartado(v) && !APARTADO.includes(v.apartado_destino),
    anticipo_vendedor: (v) => !deposito(v), anticipo_deposito: deposito, contado: (v) => !conCredito(v), credito: conCredito,
    entrega_firma: (v) => v.entrega !== 'En otra fecha', entrega_despues: (v) => v.entrega === 'En otra fecha',
  };
  // El régimen del comprador casado también hace falta aunque va dentro del estado civil.
  const incompleto = (k, v) => !textoDato(k, v) || (k === 'c_estado_civil' && casado('c_civil')(v) && !v.c_regimen) || (k === 'v_estado_civil' && v.v_estado_civil === POR_ELEGIR.value);

  /* ---------- El texto: renglones del machote → bloques ---------- */
  const machote = () => (typeof C.db.settings.promesaCompraventa === 'string' && C.db.settings.promesaCompraventa.trim()) || C.PROMESA_COMPRAVENTA;
  const bloques = (texto, v) => {
    const salida = [];
    String(texto).replace(/\r/g, '').split('\n').forEach((linea, i) => {
      const c = /^\{\?(\w+)\}/.exec(linea);
      if (c && CONDICION[c[1]] && !CONDICION[c[1]](v)) return;
      const pre = c ? c[0] : '';
      const t = linea.slice(pre.length);
      if (!t.trim()) return;
      const h = /^(#{1,3})\s+(.*)$/.exec(t);
      if (h) return salida.push({ i, tipo: 'h' + h[1].length, pre: pre + h[1] + ' ', t: h[2] });
      if (/^\s*\|/.test(t)) return salida.push({ i, tipo: 'fila', pre, celdas: t.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()) });
      const li = /^(\s*)(\d+\.|-)\s+(.*)$/.exec(t);
      if (li) return salida.push({ i, tipo: 'li', pre: `${pre}${li[1]}${li[2]} `, nivel: li[1].length >= 2 ? 2 : 1, marca: li[2] === '-' ? '•' : li[2], t: li[3] });
      salida.push({ i, tipo: 'p', pre, t });
    });
    return salida;
  };
  // Texto de un bloque → pedacitos: { t, b (negritas), k (dato) }
  const partes = (t, v) => {
    const out = [];
    let b = false;
    String(t).split(/(\*\*|\{\w+\})/).forEach((s) => {
      if (s === '**') { b = !b; return; }
      if (!s) return;
      const k = /^\{(\w+)\}$/.exec(s);
      const val = k ? textoDato(k[1], v) : null;
      if (k && val !== null) out.push({ t: val || FALTA, b, k: k[1], falta: incompleto(k[1], v) && !(CAMPOS[k[1]] || {}).opcional });
      else out.push({ t: s, b });
    });
    return out;
  };
  const textosDe = (x) => (x.celdas ? x.celdas : [x.t]);

  /* Qué falta por sección: { vendedor: ['v_rfc', …], … } */
  const faltantes = (texto, v) => {
    const f = { vendedor: [], inmueble: [], comprador: [], operacion: [] };
    bloques(texto, v).forEach((x) => textosDe(x).forEach((t) => partes(t, v).forEach((y) => {
      if (!y.falta) return;
      let k = campoDe(y.k);
      if (y.k === 'c_estado_civil' && v.c_civil) k = 'c_regimen';
      if (y.k === 'recibe' && deposito(v)) k = 'depositario';
      if ((y.k === 'saldo' || y.k === 'diferencia' || y.k === 'pena') && !num(v.precio)) k = 'precio';
      else if ((y.k === 'saldo' || y.k === 'diferencia') && conApartado(v) && !num(v.apartado)) k = 'apartado';
      else if (y.k === 'diferencia' && !num(v.anticipo)) k = 'anticipo';
      const s = CAMPOS[k] && CAMPOS[k].sec;
      if (s && !f[s].includes(k)) f[s].push(k);
    })));
    return f;
  };
  const revisar = (p, v) => {
    const a = [];
    const dig = (s) => String(s || '').replace(/\s/g, '');
    if (v.domicilio && !/\b\d{5}\b/.test(v.domicilio)) a.push('Al domicilio del inmueble le falta el código postal. Revisa también que lleve calle y número.');
    if (p.desarrollo || p.tipo === 'Terreno') a.push('Este machote es para casa o departamento terminado entre particulares. No lo uses en preventa, terrenos ni cuando vende un desarrollador.');
    [['v_curp', 'La CURP del vendedor', 18], ['c_curp', 'La CURP del comprador', 18], ['v_rfc', 'El RFC del vendedor', 13], ['c_rfc', 'El RFC del comprador', 13], ['intermediario_rfc', 'El RFC del intermediario', 13]]
      .forEach(([k, n, l]) => { if (dig(v[k]) && dig(v[k]).length !== l) a.push(`${n} debe tener ${l} caracteres y tiene ${dig(v[k]).length}.`); });
    if (!deposito(v) && dig(v.clabe) && !/^\d{18}$/.test(dig(v.clabe))) a.push('La CLABE debe tener 18 dígitos.');
    if (num(v.precio) && entregado(v) >= num(v.precio)) a.push('Lo que ya entregó el comprador es igual o mayor que el precio.');
    else if (conCredito(v) && num(v.credito_monto) > porPagar(v)) a.push('El crédito es mayor que el saldo por pagar.');
    if (num(v.pena_pct) && num(v.anticipo) && (num(v.precio) * num(v.pena_pct)) / 100 > entregado(v)) a.push(`La pena es mayor que el ${conApartado(v) ? 'apartado y el anticipo juntos' : 'anticipo'}: si el comprador incumple, tendría que pagar la diferencia.`);
    if (conApartado(v) && v.apartado_forma === 'en efectivo' && num(v.precio) >= LIMITE_EFECTIVO) a.push('Apartado en efectivo: en inmuebles de este valor la ley antilavado prohíbe recibir pagos en efectivo. Consúltalo con tu abogado antes de firmar.');
    if (num(v.pena_pct) > 100) a.push('La pena no puede pasar del 100% del precio.');
    if (v.escrituracion && v.fecha && v.escrituracion < v.fecha) a.push('La fecha para escriturar es anterior a la del contrato.');
    if (conCredito(v) && v.credito_limite && v.escrituracion && v.credito_limite > v.escrituracion) a.push('La fecha límite del crédito es posterior a la de escrituración.');
    if (casado('v_estado_civil')(v) && v.conyuge_firma === 'No' && v.v_regimen && v.v_regimen !== 'separación de bienes') a.push('Con ese régimen, el cónyuge del vendedor normalmente tiene que firmar.');
    return a;
  };

  /* ---------- Vista previa editable / impresión (carta) ---------- */
  const html = (t, v) => partes(t, v).map((x) => {
    const s = x.k ? `<span class="d${x.falta ? ' falta' : ''}" data-k="${x.k}" contenteditable="false">${C.esc(x.t)}</span>` : C.esc(x.t);
    return x.b ? `<b>${s}</b>` : s;
  }).join('');
  const saltoAntes = (x) => (x.tipo === 'h2' && /^Anexos/i.test(x.t)) || (x.tipo === 'h3' && /^Anexo C/i.test(x.t));
  const agrupar = (lista) => { // filas seguidas = una tabla
    const out = [];
    lista.forEach((x) => {
      const u = out[out.length - 1];
      if (x.tipo !== 'fila') out.push(x);
      else if (u && u.tipo === 'tabla') u.filas.push(x);
      else {
        if (u && u.tipo === 'p' && /^firma$/i.test(x.celdas[x.celdas.length - 1])) u.junto = true; // las firmas nunca quedan solas en una hoja
        out.push({ tipo: 'tabla', filas: [x] });
      }
    });
    return out;
  };
  const conFirma = (t) => t.filas[0].celdas.some((c) => /^firma$/i.test(c));
  const cuerpoHtml = (texto, v) => agrupar(bloques(texto, v)).map((x) => {
    if (x.tipo === 'tabla') {
      return `<table class="${conFirma(x) ? 'firmas' : ''}">${x.filas.map((f, n) => `<tr data-i="${f.i}" data-pre="${C.esc(f.pre)}">${f.celdas.map((c) => `<${n ? 'td' : 'th'} data-e>${html(c, v)}</${n ? 'td' : 'th'}>`).join('')}</tr>`).join('')}</table>`;
    }
    const at = `data-i="${x.i}" data-pre="${C.esc(x.pre)}"`;
    if (x.tipo === 'li') return `<div class="li n${x.nivel}"><span class="m">${x.marca}</span><div ${at} data-e>${html(x.t, v)}</div></div>`;
    return `<${x.tipo}${saltoAntes(x) ? ' class="salto"' : x.junto ? ' class="junto"' : ''} ${at} data-e>${html(x.t, v)}</${x.tipo}>`;
  }).join('');
  const CSS = `@page{size:letter;margin:2.2cm 2.2cm 1.9cm;@bottom-center{content:"Página " counter(page) " de " counter(pages);font:8.5pt Tahoma,Verdana,sans-serif}}
    *{box-sizing:border-box} html{background:#e5e7eb;-webkit-text-size-adjust:100%}
    body{font:10.5pt/1.4 Tahoma,Verdana,"Segoe UI",sans-serif;color:#000;background:#fff;width:21.59cm;margin:12px auto;padding:2.2cm;box-shadow:0 1px 6px rgba(0,0,0,.15)}
    h1{font-size:15pt;line-height:1.25;text-align:center;margin:0 0 16pt} h2{font-size:12.5pt;margin:18pt 0 6pt;border-bottom:1pt solid #000;padding-bottom:2pt} h3{font-size:10.5pt;margin:12pt 0 4pt}
    h1,h2,h3{break-after:avoid} p{margin:0 0 7pt;text-align:justify}
    .li{display:flex;gap:6pt;margin:0 0 5pt;text-align:justify}.li>div{flex:1;min-width:0}.li .m{flex:none;width:16pt}.n1{margin-left:4pt}.n2{margin-left:26pt}.n2 .m{width:10pt}
    table{width:100%;border-collapse:collapse;margin:4pt 0 10pt} th,td{border:.5pt solid #000;padding:4pt 6pt;text-align:left;vertical-align:middle;font-size:9.5pt;height:20pt} th{background:#f1f5f9}
    tr{break-inside:avoid} .firmas td{height:46pt} .firmas{break-inside:avoid;table-layout:fixed}.junto{break-after:avoid}
    @media screen{[data-e]{border-radius:3px;outline:0;cursor:text}[data-e]:hover{background:#f8fafc}[data-e]:focus{background:#fffbeb;box-shadow:0 0 0 2px #fcd34d}
      .d{background:#e0f2fe;border-radius:3px;cursor:pointer;-webkit-user-select:all;user-select:all}.d.falta{background:#fef08a}.d.ir{box-shadow:0 0 0 2px #0089df}}
    @media screen and (max-width:760px){body{width:auto;margin:0;padding:18px 16px;font-size:11pt}h3,p{font-size:11pt}p,.li{text-align:left}}
    @media print{html{background:none}body{width:auto;margin:0;padding:0;box-shadow:none}.salto{break-before:page}th{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
  const pagina = (texto, v, titulo) => `<!DOCTYPE html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${C.esc(titulo)}</title><style>${CSS}</style></head><body>${cuerpoHtml(texto, v)}</body></html>`;
  C.paginaContrato = (texto, titulo) => pagina(texto, {}, titulo); // texto ya llenado: lo usa js/comision.js

  /* De regreso: lo que se ve en la hoja → texto del machote (los datos vuelven a ser {dato}). */
  const aTexto = (el) => {
    let s = '';
    el.childNodes.forEach((n) => {
      if (n.nodeType === 3) { s += n.data; return; }
      if (n.nodeType !== 1) return;
      if (n.dataset && n.dataset.k) { s += `{${n.dataset.k}}`; return; }
      const t = aTexto(n);
      if (n.tagName === 'BR') s += '\n';
      else if (/^(B|STRONG)$/.test(n.tagName)) s += t.trim() ? `**${t}**` : t;
      else if (/^(DIV|P)$/.test(n.tagName)) s += '\n' + t;
      else s += t;
    });
    return s;
  };
  const limpiar = (s) => s.replace(/ /g, ' ').replace(/​/g, '').replace(/\*\*\*\*/g, '');

  /* ---------- Word ---------- */
  const RF = '<w:rFonts w:ascii="Tahoma" w:hAnsi="Tahoma" w:cs="Tahoma"/>';
  const runs = (t, v, pt, siempreB) => partes(t, v).map((x) => `<w:r><w:rPr>${RF}${x.b || siempreB ? '<w:b/><w:bCs/>' : ''}<w:sz w:val="${pt * 2}"/><w:szCs w:val="${pt * 2}"/></w:rPr><w:t xml:space="preserve">${C.docx.esc(x.t)}</w:t></w:r>`).join('');
  const marca = (m) => `<w:r><w:rPr>${RF}<w:sz w:val="21"/></w:rPr><w:t>${m}</w:t></w:r><w:r><w:tab/></w:r>`;
  const parrafo = (ppr, contenido) => `<w:p><w:pPr>${ppr}</w:pPr>${contenido}</w:p>`;
  const borde = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map((b) => `<w:${b} w:val="single" w:sz="4" w:space="0" w:color="auto"/>`).join('');
  const xmlPromesa = (texto, v) => agrupar(bloques(texto, v)).map((x) => {
    if (x.tipo === 'tabla') {
      const n = x.filas[0].celdas.length, w = Math.floor(9700 / n), alto = conFirma(x) ? 920 : 400;
      return `<w:tbl><w:tblPr><w:tblW w:w="${w * n}" w:type="dxa"/><w:tblBorders>${borde}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${w}"/>`.repeat(n)}</w:tblGrid>${x.filas.map((f, i) => `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${i ? alto : 400}" w:hRule="atLeast"/>${i ? '' : '<w:tblHeader/>'}</w:trPr>${f.celdas.map((c) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${i ? '' : '<w:shd w:val="clear" w:color="auto" w:fill="F1F5F9"/>'}<w:vAlign w:val="center"/></w:tcPr>${parrafo(i && conFirma(x) ? '<w:keepNext/>' : '', runs(c, v, 9.5, !i))}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl>${parrafo('<w:spacing w:after="60"/>', '')}`;
    }
    const salto = saltoAntes(x) ? '<w:pageBreakBefore/>' : '';
    if (x.tipo === 'h1') return parrafo('<w:keepNext/><w:spacing w:after="300"/><w:jc w:val="center"/>', runs(x.t, v, 15, true));
    if (x.tipo === 'h2') return parrafo(`<w:keepNext/>${salto}<w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="auto"/></w:pBdr><w:spacing w:before="360" w:after="120"/>`, runs(x.t, v, 12.5, true));
    if (x.tipo === 'h3') return parrafo(`<w:keepNext/>${salto}<w:spacing w:before="240" w:after="80"/>`, runs(x.t, v, 10.5, true));
    if (x.tipo === 'li') return parrafo(`<w:tabs><w:tab w:val="left" w:pos="${x.nivel === 2 ? 850 : 450}"/></w:tabs><w:spacing w:after="100"/><w:ind w:left="${x.nivel === 2 ? 850 : 450}" w:hanging="${x.nivel === 2 ? 300 : 400}"/><w:jc w:val="both"/>`, marca(x.marca) + runs(x.t, v, 10.5));
    return parrafo(`${x.junto ? '<w:keepNext/>' : ''}<w:spacing w:after="140"/><w:jc w:val="both"/>`, runs(x.t, v, 10.5));
  }).join('');
  // Mismo archivo base que la exclusiva (traje de Word y pie "Página X de Y"), sin su logo, título ni firmas.
  C.promesaWord = async (texto, v) => {
    const archivos = C.docx.leer(await C.docx.plantilla());
    const doc = archivos.find((a) => a.nombre === 'word/document.xml');
    const xml = new TextDecoder().decode(doc.datos);
    const ini = xml.indexOf('<w:body>'), sec = xml.lastIndexOf('<w:sectPr');
    if (ini < 0 || sec < 0) throw new Error('Plantilla sin cuerpo');
    const seccion = xml.slice(sec).replace(/<w:pgSz [^>]*\/>/, '<w:pgSz w:w="12240" w:h="15840"/>').replace(/<w:pgMar [^>]*\/>/, '<w:pgMar w:top="1247" w:right="1247" w:bottom="1077" w:left="1247" w:header="709" w:footer="567" w:gutter="0"/>');
    doc.datos = new TextEncoder().encode(xml.slice(0, ini + 8) + xmlPromesa(texto, v) + seccion);
    const sinLogo = archivos.filter((a) => !/^word\/media\//.test(a.nombre));
    const rel = sinLogo.find((a) => a.nombre === 'word/_rels/document.xml.rels');
    rel.datos = new TextEncoder().encode(new TextDecoder().decode(rel.datos).replace(/<Relationship [^>]*media\/[^>]*\/>/g, ''));
    return C.docx.armar(sinLogo);
  };

  /* ---------- Tarjeta en la ficha de la propiedad ---------- */
  const cuando = (iso) => new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  C.puedePromesa = (p) => !!p && C.esAdmin() && !C.esCliente() && p.operacion !== 'Renta';
  C.tarjetaPromesa = (p) => {
    const g = C.promesaDe(p.id) || {};
    const v = datosDe(p, g);
    const f = faltantes(g.texto || machote(), v);
    const total = Object.values(f).reduce((n, x) => n + x.length, 0);
    const quien = { vendedor: v.vendedor, inmueble: v.domicilio, comprador: v.comprador || 'Sin asignar', operacion: num(v.precio) ? C.money(v.precio) : '' };
    return `<section class="card promesa-card"><div class="card-head"><h3>Promesa de compraventa</h3><span class="spacer"></span>${total ? C.badge(`Faltan ${total} ${total === 1 ? 'dato' : 'datos'}`, '#d97706') : C.badge('Completa', '#16a34a')}</div><div class="card-body tight">
      ${SECCIONES.map((s) => `<div class="list-item" data-promesa="${s.id}" role="button" tabindex="0"><span class="doc-ok ${f[s.id].length ? '' : 'si'}">${f[s.id].length ? '' : C.icon('check', 12)}</span><div class="main-txt"><b>${s.nombre}</b><span class="truncate" style="display:block">${C.esc(quien[s.id] || 'Sin datos')}</span></div><span class="small muted">${f[s.id].length ? `faltan ${f[s.id].length}` : ''}</span>${C.icon('right', 15)}</div>`).join('')}
      <div class="row wrap" style="padding:10px 8px 4px"><button class="btn btn-primary" data-promesa="">${C.icon('file', 15)}${g.id && total ? 'Continuar contrato' : 'Abrir contrato'}</button></div>
      <p class="small muted" style="padding:0 8px;margin:6px 0 4px">${g.id ? `${total ? 'Borrador guardado' : 'Guardado'} · ${C.esc(cuando(g.fecha))}<br>` : ''}Solo tú como administrador ves estos datos.</p>
    </div></section>`;
  };

  /* ---------- Ventana del contrato ---------- */
  C.promesa = (p, seccion) => {
    if (!C.puedePromesa(p)) return;
    const id = p.id;
    const titulo = `Promesa de compraventa ${p.titulo || ''}`.trim();
    const archivo = `${titulo.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim()}.docx`;
    const previo = C.promesaDe(id);
    const g = { datos: copia(previo && previo.datos), compradores: copia(previo && previo.compradores), compradorId: previo ? previo.compradorId ?? null : null, texto: (previo && previo.texto) || null };
    const prop = () => C.get('propiedades', id) || p;
    const vals = (sin) => datosDe(prop(), g, sin);
    const texto = () => g.texto || machote();
    const interesados = new Set(C.db.leads.filter((l) => l.propiedadId === id).map((l) => l.id));
    const clientes = C.optsLeads().map((o) => (interesados.has(o.value) ? Object.assign({}, o, { label: `${o.label} · interesado` }) : o)).sort((a, b) => interesados.has(b.value) - interesados.has(a.value));
    let v = vals();

    const campo = (c) => C.field(Object.assign({}, c, { value: v[c.name] })).replace('<div class="field', `<div data-campo="${c.name}" class="field`);
    const m = C.modal({
      title: 'Promesa de compraventa',
      body: `<div class="promesa"><div class="promesa-datos">
          <div class="promesa-reinicio" data-reinicio hidden><b>¿Qué quieres reiniciar?</b>
            <button type="button" class="btn" data-reiniciar="comprador"><span><b>Cambiar de comprador</b><small>Borra comprador, precio, apartado, pagos, fechas y testigos. Se quedan el vendedor, el inmueble y los cambios al texto.</small></span></button>
            <button type="button" class="btn" data-reiniciar="todo"><span><b>Todo el contrato</b><small>Borra todo lo que escribiste aquí, también los cambios al texto. Se vuelve a llenar con lo que tiene el CRM.</small></span></button>
            <button type="button" class="btn btn-ghost btn-sm" data-reinicio-no>Cancelar</button></div>
          <div class="aviso-reg inc" data-cambio hidden><span>El precio, el apartado, los pagos y las fechas siguen siendo del comprador anterior. <a href="#" data-reiniciar="trato">Limpiarlos</a></span></div>
          <div class="seg seg-promesa" data-tabs>${SECCIONES.map((s) => `<button type="button" data-tab="${s.id}">${s.nombre}<i></i></button>`).join('')}</div>
          <form data-datos onsubmit="return false" autocomplete="off">
            ${SECCIONES.map((s) => `<div class="form-grid" data-sec="${s.id}" hidden>${s.id === 'comprador' ? C.field({ name: 'compradorId', label: 'Cliente comprador', type: 'select', buscar: true, options: clientes, empty: '— Sin asignar —', value: idComprador(prop(), g), full: true, hint: 'Elígelo de tus clientes y su nombre y correo se llenan solos.' }) : ''}${s.campos.map(campo).join('')}</div>`).join('')}
          </form>
          <div data-avisos></div>
          <details class="small promesa-guia"><summary>Antes de firmar</summary><ul>
            <li>Certificado de libertad de gravamen reciente y folio real revisado.</li><li>El nombre del vendedor coincide con la escritura y su identificación.</li>
            <li>El cónyuge firma si la casa es de la sociedad legal o conyugal.</li><li>Si firma un apoderado, su poder le permite vender.</li>
            <li>La fecha de escrituración alcanza para el crédito o la cancelación.</li><li>La comisión coincide con tu contrato de intermediación.</li>
            <li>Que lo revise tu abogado o notario, sobre todo la pena, el cónyuge y el gravamen.</li></ul></details>
        </div>
        <div class="promesa-hoja"><p class="small muted">Lo <mark class="azul">azul</mark> se llena con tus datos y lo <mark>amarillo</mark> falta: tócalo para ir a su campo. <b>El resto del texto se edita aquí mismo</b>: toca un párrafo y escribe.</p>
          <div class="aviso-reg inc" data-propio hidden><span>Este contrato tiene cambios en el texto. <a href="#" data-original>Volver al machote</a></span></div>
          <iframe title="Contrato de promesa de compraventa"></iframe></div></div>`,
      footer: `<span class="small muted promesa-estado"><b data-estado></b><span data-guardado></span></span><button class="btn btn-ghost btn-sm" data-reinicio-abrir>Reiniciar</button><span class="spacer"></span>
        <button class="btn" data-print>${C.icon('printer', 15)}Imprimir / PDF</button><button class="btn" data-word>${C.icon('download', 15)}Descargar Word</button><button class="btn btn-primary" data-guardar>${C.icon('check', 15)}Guardar y cerrar</button>`,
    });
    m.querySelector('.modal').classList.add('modal-promesa');
    const form = m.querySelector('[data-datos]'), frame = m.querySelector('iframe'), avisos = m.querySelector('[data-avisos]'), estado = m.querySelector('[data-estado]');
    const hoja = () => frame.contentDocument;

    /* Guardado automático (solo lo que se escribió; lo demás sigue saliendo del CRM). */
    let t = null, tocado = false;
    const guardarYa = () => {
      clearTimeout(t); t = null; tocado = true;
      const pr = C.get('propiedades', id);
      if (!pr) return;
      const r = C.promesaDe(id);
      const dat = { datos: copia(g.datos), compradores: copia(g.compradores), compradorId: g.compradorId, texto: g.texto, nombre: `Promesa de compraventa · ${pr.titulo || ''}`, fecha: new Date().toISOString() };
      if (r) C.update('archivos', r.id, dat);
      else C.add('archivos', Object.assign({ id: C.uid('prom'), propId: id, promesa: true, doc: 'Promesa de compraventa', tipo: 'application/json', tamano: 0 }, dat));
      if (C._drawerRender && C._drawer) C.drawer(C._drawerRender); // la tarjeta de la ficha queda al día
      pintarGuardado();
    };
    const guardar = () => { clearTimeout(t); t = setTimeout(guardarYa, 500); pintarGuardado(); };
    // Dice la verdad: "guardado" solo cuando ya llegó a la nube.
    const enNube = () => (!C.nube ? 'ok' : C.nube.estado === 'error' ? 'error' : C.nube.pendiente() ? 'guardando' : 'ok');
    const pintarGuardado = () => {
      const s = t ? 'guardando' : enNube(), r = C.promesaDe(id), el = m.querySelector('[data-guardado]');
      el.className = `sync-promesa ${s}`;
      el.textContent = s === 'error' ? 'Sin conexión: no cierres la página, se sigue intentando' : s === 'guardando' ? 'Guardando…' : r ? `Guardado ${cuando(r.fecha)}` : 'Se guarda solo mientras lo llenas';
    };

    const pintarCampos = () => {
      [...form.elements].forEach((el) => {
        if (!el.name || el.name === 'compradorId') return;
        const val = String(v[el.name] ?? '');
        if (el !== document.activeElement && el.value !== val) el.value = val;
      });
      Object.values(CAMPOS).forEach((c) => { if (c.si) m.querySelector(`[data-campo="${c.name}"]`).hidden = !c.si(v); });
    };
    const pintarEstado = () => {
      const f = faltantes(texto(), v);
      const total = Object.values(f).reduce((n, x) => n + x.length, 0);
      estado.textContent = total ? `Faltan ${total} ${total === 1 ? 'dato' : 'datos'}` : 'Todos los datos completos';
      SECCIONES.forEach((s) => { const i = m.querySelector(`[data-tab="${s.id}"] i`); i.textContent = f[s.id].length || ''; i.hidden = !f[s.id].length; });
      avisos.innerHTML = revisar(prop(), v).map((x) => `<div class="aviso-reg inc">${C.icon('alert', 15)}<span>${C.esc(x)}</span></div>`).join('');
      m.querySelector('[data-propio]').hidden = !g.texto;
    };
    let editando = null, pendiente = false;
    const pintarHoja = () => {
      const d = hoja();
      if (!d || !d.body) return;
      // Si están escribiendo en la hoja no se vuelve a dibujar: se espera a que salgan del párrafo.
      if (editando) { pendiente = true; return; }
      pendiente = false;
      const y = d.scrollingElement ? d.scrollingElement.scrollTop : 0;
      d.body.innerHTML = cuerpoHtml(texto(), v);
      d.querySelectorAll('[data-e]').forEach((e) => { e.contentEditable = 'true'; });
      if (d.scrollingElement) d.scrollingElement.scrollTop = y;
    };
    const pintar = () => { v = vals(); pintarCampos(); pintarEstado(); pintarHoja(); };
    const abrir = (sec) => {
      C.$$('[data-tab]', m).forEach((b) => b.classList.toggle('on', b.dataset.tab === sec));
      C.$$('[data-sec]', m).forEach((s) => { s.hidden = s.dataset.sec !== sec; });
    };
    const irA = (k) => {
      const c = CAMPOS[campoDe(k)];
      if (!c) return;
      abrir(c.sec);
      const el = form.elements[c.name];
      if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); if (el.select) el.select(); }
    };

    C.on(m, 'click', '[data-tab]', (e, b) => abrir(b.dataset.tab));

    /* Datos: lo que se escribe manda; si se deja igual a lo del CRM, sigue ligado al CRM. */
    const escribir = (el) => {
      const c = CAMPOS[el.name];
      if (!c) return;
      if (c.mayus) { const a = el.selectionStart; el.value = el.value.toUpperCase(); el.setSelectionRange(a, a); }
      const nuevo = el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim();
      let donde = g.datos;
      if (DEL_COMPRADOR(el.name)) { const q = idComprador(prop(), g) || '_'; donde = g.compradores[q] = g.compradores[q] || {}; }
      if (String(vals(el.name)[el.name] ?? '') === String(nuevo ?? '')) delete donde[el.name]; else donde[el.name] = nuevo;
      guardar();
      clearTimeout(form._t); form._t = setTimeout(pintar, 250);
    };
    form.addEventListener('input', (e) => { if (e.target.name && e.target.name !== 'compradorId') escribir(e.target); });
    form.addEventListener('change', (e) => {
      if (e.target.name === 'compradorId') {
        const antes = idComprador(prop(), g);
        g.compradorId = e.target.value; guardar(); pintar();
        if (antes && antes !== e.target.value && Object.keys(g.datos).some(DEL_TRATO)) m.querySelector('[data-cambio]').hidden = false;
        return;
      }
      if (e.target.name) escribir(e.target);
      // Si la propiedad no tenía el propietario o la cuenta predial, también se le guardan.
      const a = { vendedor: 'propietario', cuenta_predial: 'cuentaPredial' }[e.target.name], pr = C.get('propiedades', id);
      if (a && pr && !pr[a] && e.target.value.trim()) { C.update('propiedades', id, { [a]: e.target.value.trim() }); delete g.datos[e.target.name]; }
    });

    /* Texto: cada párrafo o celda se edita en la hoja y se guarda al salir de él. */
    const alSalir = (el) => {
      const base = texto().split('\n');
      const cont = el.closest('[data-i]'), i = Number(cont.dataset.i), pre = cont.dataset.pre || '';
      let nuevas;
      if (cont.tagName === 'TR') nuevas = [`${pre}| ${[...cont.children].map((c) => limpiar(aTexto(c)).replace(/[\n|]+/g, ' ').trim()).join(' | ')} |`];
      else {
        const L = limpiar(aTexto(cont)).split('\n').map((x) => x.trim()).filter(Boolean);
        const c = (/^\{\?\w+\}/.exec(pre) || [''])[0];
        nuevas = L.map((x, n) => (n ? c : pre) + x);
      }
      const igual = (a, b) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();
      if (nuevas.length === 1 && igual(nuevas[0], base[i])) return;
      base.splice(i, 1, ...nuevas);
      const junto = base.join('\n');
      g.texto = junto === machote() ? null : junto;
      guardar(); pintarEstado();
      if (nuevas.length !== 1) pintarHoja();
    };
    frame.addEventListener('load', () => {
      const d = hoja();
      pintarHoja();
      const empezar = (e) => { const el = e.target.closest && e.target.closest('[data-e]'); if (el && el !== editando) { editando = el; el._antes = el.innerHTML; } };
      d.addEventListener('focusin', empezar);
      d.addEventListener('beforeinput', empezar); // por si el navegador no avisó al entrar al párrafo
      d.addEventListener('focusout', (e) => { const el = e.target.closest && e.target.closest('[data-e]'); if (!el || el !== editando) return; editando = null; if (el.isConnected && el._antes !== el.innerHTML) alSalir(el); if (pendiente) pintarHoja(); });
      d.addEventListener('click', (e) => { const x = e.target.closest('.d'); if (x) { e.preventDefault(); irA(x.dataset.k); } });
      d.addEventListener('keydown', (e) => {
        const el = e.target.closest && e.target.closest('[data-e]');
        if (!el) return;
        if (e.key === 'Enter') { e.preventDefault(); if (el.closest('tr')) el.blur(); else d.execCommand('insertLineBreak'); }
        if (e.key === 'Escape') el.blur();
      });
      d.addEventListener('paste', (e) => { e.preventDefault(); d.execCommand('insertText', false, (e.clipboardData.getData('text/plain') || '').replace(/\s*\n\s*/g, ' ')); });
      d.addEventListener('drop', (e) => e.preventDefault());
    });
    const terminarEdicion = () => {
      const el = editando;
      if (!el) return;
      el.blur();
      if (editando === el) { editando = null; if (el.isConnected && el._antes !== el.innerHTML) alSalir(el); if (pendiente) pintarHoja(); }
    };
    // Safari no quita el cursor de la hoja al tocar un botón: se guarda el párrafo antes de que se cierre la ventana.
    ['pointerdown', 'mousedown'].forEach((ev) => m.addEventListener(ev, terminarEdicion, true));

    /* Reiniciar: 'comprador' (otro cliente), 'trato' (ya se eligió al nuevo) o 'todo'. Se puede deshacer. */
    const reiniciar = (que) => {
      terminarEdicion(); clearTimeout(form._t);
      const antes = copia({ datos: g.datos, compradores: g.compradores, compradorId: g.compradorId, texto: g.texto });
      if (que === 'todo') {
        g.datos = antes.datos.intermediario_rfc ? { intermediario_rfc: antes.datos.intermediario_rfc } : {};
        g.texto = null;
      } else Object.keys(g.datos).filter(DEL_TRATO).forEach((k) => { delete g.datos[k]; });
      const nuevo = que === 'trato' ? idComprador(prop(), g) : '';
      g.compradores = nuevo && g.compradores[nuevo] ? { [nuevo]: g.compradores[nuevo] } : {};
      g.compradorId = nuevo;
      guardarYa(); avisar = false;
      C.promesa(prop(), que === 'todo' ? 'vendedor' : 'comprador'); // se vuelve a abrir ya limpio
      C.toast(que === 'todo' ? 'Contrato reiniciado' : 'Listo para el nuevo comprador', 'ok', { label: 'Deshacer', fn: () => {
        const r = C.promesaDe(id);
        if (!r) return;
        const abierta = C._modal && C._modal._promesa === id;
        if (abierta) { C._modal._alCerrar = null; C._modal._soltar(); C.closeModal(); }
        C.update('archivos', r.id, antes);
        if (abierta) C.promesa(prop()); else if (C._drawerRender && C._drawer) C.drawer(C._drawerRender);
        C.toast('Se recuperó lo que tenías');
      } });
    };
    m._promesa = id;
    const panel = m.querySelector('[data-reinicio]');
    m.querySelector('[data-reinicio-abrir]').onclick = () => { panel.hidden = !panel.hidden; if (!panel.hidden) panel.scrollIntoView({ block: 'nearest' }); };
    m.querySelector('[data-reinicio-no]').onclick = () => { panel.hidden = true; };
    C.on(m, 'click', '[data-reiniciar]', (e, b) => { e.preventDefault(); reiniciar(b.dataset.reiniciar); });

    let confirmar = false;
    m.querySelector('[data-original]').onclick = (e) => {
      e.preventDefault();
      if (!confirmar) { confirmar = true; e.target.textContent = 'Toca otra vez para confirmar: se pierden tus cambios al texto'; setTimeout(() => { confirmar = false; e.target.textContent = 'Volver al machote'; }, 5000); return; }
      confirmar = false; e.target.textContent = 'Volver al machote';
      g.texto = null; guardar(); pintar();
    };

    /* Nada se pierde: lo pendiente se guarda al cerrar la ventana, al cambiar de app o al salir de la página. */
    const pendientes = () => { terminarEdicion(); if (t) guardarYa(); };
    const alEsconder = () => { if (document.visibilityState === 'hidden') { pendientes(); if (C.nube && C.nube.pendiente()) C.nube.guardarYa(); } };
    const escuchar = (on) => {
      const f = on ? 'addEventListener' : 'removeEventListener';
      document[f]('visibilitychange', alEsconder);
      window[f]('beforeunload', pendientes, true);
      window[f]('crm-guardado', pintarLuego);
    };
    const pintarLuego = () => setTimeout(pintarGuardado, 0);
    escuchar(true);
    let avisar = true;
    m._soltar = () => { escuchar(false); clearTimeout(t); t = null; clearTimeout(form._t); };
    m._alCerrar = () => {
      pendientes(); escuchar(false); clearTimeout(form._t);
      if (tocado && avisar) C.toast('La promesa quedó guardada. Puedes continuarla después.');
    };
    m.querySelector('[data-guardar]').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      terminarEdicion(); guardarYa(); v = vals();
      if (C.nube) {
        C.nube.guardarYa();
        for (let i = 0; i < 60 && enNube() === 'guardando'; i++) await new Promise((r) => setTimeout(r, 200));
      }
      b.disabled = false; pintarGuardado();
      if (C._modal !== m) return;
      if (enNube() !== 'ok') { C.toast('Todavía no se guarda: revisa tu conexión. No cierres la página.', 'err'); return; }
      const n = Object.values(faltantes(texto(), v)).reduce((a, x) => a + x.length, 0);
      avisar = false; C.closeModal();
      C.toast(n ? `Borrador guardado. Faltan ${n} ${n === 1 ? 'dato' : 'datos'}.` : 'Contrato guardado.');
    };

    // Al sacarlo, la fecha del contrato queda fija (si no, cambiaría cada día).
    const fijar = () => { terminarEdicion(); v = vals(); if (!g.datos.fecha) g.datos.fecha = v.fecha; guardarYa(); v = vals(); };
    const avisarFaltan = () => { const n = Object.values(faltantes(texto(), v)).reduce((a, x) => a + x.length, 0); return n ? ` Faltan ${n} ${n === 1 ? 'dato' : 'datos'}: van con una línea para llenarse a mano.` : ''; };
    m.querySelector('[data-print]').onclick = () => { fijar(); const x = avisarFaltan(); if (x) C.toast(x.trim()); frame.contentWindow.print(); };
    m.querySelector('[data-word]').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        fijar();
        const blob = await C.promesaWord(texto(), v);
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = archivo; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        C.toast('Contrato descargado en Word.' + avisarFaltan());
      } catch (err) { console.error(err); C.toast('No se pudo armar el Word. Revisa tu conexión e intenta de nuevo.', 'err'); } finally { b.disabled = false; }
    };

    // Al continuar un borrador se abre en la primera parte que falta.
    const inicio = faltantes(texto(), v);
    abrir(seccion || (previo && (SECCIONES.find((s) => inicio[s.id].length) || {}).id) || 'vendedor');
    pintarCampos(); pintarEstado(); pintarGuardado();
    frame.srcdoc = pagina(texto(), v, titulo);
    return m;
  };
})(window.CRM);
