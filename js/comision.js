/* Contrato de comisión mercantil y reparto de comisiones (documento de Claude "Contrato de comisión mercantil").
   Solo la cuenta master de Hernández (C.esDueno): Ajustes → Comisión mercantil.
   - Aquí solo está el machote en blanco. Los nombres, RFC, correos y los cambios al texto se guardan en la nube.
   - Vive en C.db.archivos sin expediente, igual que la promesa: así ningún asesor tiene permiso de leerlo
     (en "ajustes" no, porque esos los lee todo el equipo).
   - La hoja y el Word son los mismos de js/promesa.js. */
(function (C) {
  const ID = 'prom_comision_mercantil';
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const FALTA = '________________';

  /* Machote. {dato} se llena solo · **negritas** · # título · "- " y "1. " listas · | tabla |
     Un renglón que empieza con {?caso} solo sale en ese caso. {propiedades} pone un renglón por propiedad. */
  C.COMISION_MERCANTIL = `# Contrato de comisión mercantil y reparto de comisiones

En {municipio_firma}, Jalisco, el {fecha}, celebran este contrato:

- **{titular}**, a quien se denominará **“{TITULAR}”**.
- **{asesor}**, a quien se denominará **“{ASESOR}”**.

Ambos se denominarán en conjunto **“LAS PARTES”**.

## Declaraciones

1. {TITULAR} declara que es persona física, con RFC {titular_rfc} y domicilio en {titular_domicilio}, que presta servicios de intermediación inmobiliaria y que opera bajo el nombre comercial “Hernández Inmobiliaria”.
2. {ASESOR} declara que es persona física, con RFC {asesor_rfc} y domicilio en {asesor_domicilio}, que presta servicios de intermediación inmobiliaria por cuenta propia y que puede emitir facturas por ellos.
3. LAS PARTES declaran que cada una capta propiedades y atiende compradores, y que desean colaborar y repartir las comisiones que se generen conforme a este contrato.

## Cláusulas

### Primera. Objeto

Cada una de LAS PARTES encarga a la otra, en comisión mercantil, promover las propiedades que haya captado y conseguir comprador para ellas. A cambio, la comisión de cada venta se reparte conforme a la cláusula Tercera.

El encargo no autoriza a firmar contratos, aceptar ofertas ni recibir dinero a nombre de la otra parte.

### Segunda. Definiciones

- **Captador:** quien obtuvo el contrato de intermediación firmado por el propietario y registró la propiedad conforme a la cláusula Sexta.
- **Vendedor:** quien registró primero y atendió al comprador que firma la compraventa.
- **Comisión total:** la cantidad que paga el propietario por la venta, sin IVA.

### Tercera. Reparto de la comisión

Con una comisión total del {total}% del precio de venta, se destina {publicidad}% a publicidad y el {reparto}% restante se reparte así:

| Caso | Publicidad | Captador | La otra parte |
| Uno capta y el otro vende | {publicidad}% | {otro_captador}% | {otro_vendedor}% |
| Uno capta y vende | {publicidad}% | {mismo_captador}% | {mismo_otro}% |

Los porcentajes se calculan sobre el precio de venta. El reparto es el mismo sin importar si el Captador es {TITULAR} o {ASESOR}.

**Ejemplo con una venta de {ejemplo} y comisión total de {m_total}, sin IVA:**

| Caso | Publicidad | Captador | La otra parte |
| Uno capta y el otro vende | {m_publicidad} | {m_otro_captador} | {m_otro_vendedor} |
| Uno capta y vende | {m_publicidad} | {m_mismo_captador} | {m_mismo_otro} |

El {mismo_otro}% de quien no captó ni vendió remunera su apoyo en la promoción, la coordinación de visitas y el seguimiento de la operación.

Si la comisión total es distinta del {total}%, se conservarán las mismas proporciones: {p_publicidad}% para publicidad y {p_reparto}% para reparto. Ese {p_reparto}% se dividirá en {p_otro_captador}% para el Captador y {p_otro_vendedor}% para la otra parte si uno capta y el otro vende, o en {p_mismo_captador}% y {p_mismo_otro}% si uno capta y vende.

Si participa un asesor externo u otra inmobiliaria, primero se descontará su parte y el resto se repartirá en las mismas proporciones. Su participación debe aceptarse por escrito entre LAS PARTES.

### Tercera Bis. Propiedades a las que aplica el reparto

El reparto de la cláusula Tercera aplica únicamente a las propiedades que LAS PARTES promuevan al mismo tiempo, en adelante **“Propiedades Compartidas”**.

1. Una propiedad es Compartida cuando ambas partes aceptaron promoverla, por mensaje escrito o en el CRM, y ambas invierten en su publicidad. Invertirán por mitades, salvo que acuerden por escrito otra proporción.
2. Las dos condiciones deben cumplirse en la fecha en que se registre al comprador que firma la compraventa. Aceptar la propiedad o invertir después de esa fecha no da derecho al reparto por ese comprador.
3. Si una de LAS PARTES propone promover una propiedad y la otra no acepta por escrito dentro de los 3 días hábiles siguientes, se entenderá que no participa.
4. Si la otra parte no participa, el Captador podrá promover la propiedad por su cuenta. En ese caso pagará toda la publicidad y conservará la comisión total. La otra parte no recibirá ningún porcentaje, incluido el {mismo_otro}% de quien no captó ni vendió, salvo lo previsto en el numeral 5.
5. Si la otra parte es el Vendedor de una propiedad que no es Compartida, recibirá el 50% de la comisión total que quede después de descontar la publicidad, aunque no haya aceptado la propiedad o haya dejado de promoverla. Con una comisión total del {total}%, se descuenta el {publicidad}% y cada parte recibe el {mitad}% del precio de venta. Si la comisión total es distinta, se descuenta el {p_publicidad}% de ella y el resto se divide por mitades. El descuento de publicidad corresponde al Captador, que fue quien la pagó.
6. Cualquiera de LAS PARTES podrá dejar de promover una Propiedad Compartida con aviso por escrito. Pagará su parte de la publicidad contratada hasta ese día y conservará su derecho solo por los compradores registrados antes del aviso.
7. Esta cláusula se aplica por igual a {TITULAR} y a {ASESOR}, incluye las propiedades del Anexo A y prevalece sobre cualquier otra cláusula de este contrato que se refiera al reparto de la comisión o de la publicidad.

### Cuarta. Publicidad

1. En las Propiedades Compartidas, el {publicidad}% de publicidad se apartará de la comisión y no entrará en el reparto. Lo recibirá el Captador, quien lo resguardará, incluido el sobrante, hasta que se use conforme a esta cláusula. En las demás propiedades, el Captador lo conservará completo.
2. Al finalizar la compraventa de una Propiedad Compartida, cada parte presentará los comprobantes de lo que gastó en anuncios, video, fotografía y herramientas de promoción de esa propiedad. Con el {publicidad}% apartado se le pagará a cada una lo que haya comprobado, dentro de los 5 días hábiles siguientes al cobro de la comisión. Si los gastos suman más que lo apartado, se pagará en proporción a lo que gastó cada una.
3. Lo que sobre después de liquidar los gastos se guardará para la publicidad de otra Propiedad Compartida o se usará en una mejora que beneficie a ambas partes. LAS PARTES decidirán su destino de común acuerdo y por escrito.
4. Si la propiedad no se vende, cada gasto quedará a cargo de LAS PARTES por mitades.

### Quinta. Cobro, pago y facturación

La comisión se reparte solo cuando el propietario la paga. Si paga en parcialidades, cada pago se reparte en la misma proporción.

{?cada_quien}Cada una de LAS PARTES facturará y cobrará su parte directamente al propietario. El porcentaje de publicidad lo facturará quien lo reciba conforme a la cláusula Cuarta. El Captador se asegurará de que el propietario acepte por escrito esta forma de pago.
{?uno_cobra}El Captador facturará y cobrará la comisión total. Pagará a la otra parte lo que le corresponde dentro de los 5 días hábiles siguientes a cada cobro, por transferencia y contra factura.

Además:

1. El IVA se suma a los porcentajes y cada quien traslada y entera el que le corresponda.
2. Cada quien paga sus propios impuestos.

### Sexta. Registro de propiedades y compradores

1. Toda propiedad captada se registrará en el CRM de Hernández Inmobiliaria dentro de las 48 horas siguientes a la firma del contrato de intermediación.
2. Todo comprador interesado se registrará con nombre, teléfono, propiedad y fecha, antes de la primera visita.
3. Si ambos atendieron al mismo comprador para la misma propiedad, se considerará Vendedor a quien lo registró primero, siempre que le haya dado seguimiento en los últimos 30 días.
4. A falta de registro en el CRM, se aceptarán como prueba la hoja de visita firmada o los mensajes con fecha.
5. LAS PARTES tendrán acceso a los registros de las propiedades y ventas que compartan.

### Séptima. Obligaciones de LAS PARTES

Cada una se obliga a:

1. Promover solo propiedades con contrato de intermediación firmado y con la información autorizada por el propietario.
2. Informar a la otra de ofertas, apartados y cambios de precio el mismo día en que los conozca.
3. No modificar el precio, la comisión ni las condiciones sin autorización escrita del Captador y, cuando corresponda, del propietario.
4. No recibir en su cuenta anticipos, enganches ni pagos del precio final. El Captador sí podrá recibir apartados, con recibo firmado, y avisará a la otra parte el mismo día.
5. No buscar directamente al propietario captado por la otra parte para excluirla de la comisión.
6. Cumplir por su cuenta la ley antilavado, la de protección al consumidor y la de datos personales.

### Octava. Independencia de LAS PARTES

1. LAS PARTES trabajan por su cuenta, sin horario, subordinación ni exclusividad. Este contrato no crea una relación laboral.
2. Cada quien usa sus propios medios y paga sus gastos, salvo la publicidad de la cláusula Cuarta.
3. Este contrato no constituye una sociedad, una asociación en participación ni una persona moral. No hay capital común ni reparto de utilidades o pérdidas: solo se distribuyen comisiones por operaciones concretas.
4. Ninguna de LAS PARTES puede presentarse como socia, empleada o representante legal de la otra.

### Novena. Nombre comercial

El nombre “Hernández Inmobiliaria”, su logotipo, sus páginas y sus redes pertenecen a {TITULAR}. {ASESOR} podrá usarlos para promover propiedades mientras este contrato esté vigente. En sus contratos y facturas, {ASESOR} aparecerá con su propio nombre y RFC.

### Décima. Confidencialidad y datos personales

LAS PARTES usarán los datos de propietarios y compradores solo para las operaciones de este contrato y conforme al aviso de privacidad aplicable. No los venderán ni los compartirán con terceros ajenos a la operación. Esta obligación continúa después de terminar el contrato.

### Décima Primera. Vigencia y terminación

1. El contrato inicia en la fecha de firma y dura por tiempo indefinido.
2. Cualquiera puede terminarlo con un aviso escrito de 30 días naturales.
3. La parte cumplida puede terminarlo de inmediato si la otra oculta una venta, retiene una comisión o recibe dinero de clientes sin autorización.
4. Las propiedades siguen con su Captador, sujetas a la voluntad del propietario.
5. Si una propiedad o un comprador registrado antes de la terminación concluye en venta dentro de los 180 días naturales siguientes, la comisión se repartirá conforme a la cláusula Tercera.

### Décima Segunda. Operaciones anteriores

El reparto aplica a las ventas que se firmen a partir de la fecha de este contrato, incluidas las propiedades del Anexo A. Las comisiones ya cobradas no se modifican.

### Décima Tercera. Avisos y cambios

Los avisos se harán por escrito en los domicilios de las declaraciones o en estos correos:

- {TITULAR}: {titular_correo}
- {ASESOR}: {asesor_correo}

Los cambios a este contrato requieren la firma de ambos. Los porcentajes especiales para una venta se pactarán por escrito antes de cerrar la operación.

### Décima Cuarta. Ley y tribunales

Este contrato se rige por el Código de Comercio, en especial sus artículos 273 a 308, y supletoriamente por el Código Civil Federal. LAS PARTES buscarán resolver cualquier diferencia de buena fe durante 20 días naturales. Si no lo logran, se someten a los tribunales competentes del Primer Partido Judicial del Estado de Jalisco y renuncian a cualquier otro fuero.

## Firmas

Leído el contrato, LAS PARTES lo firman en dos ejemplares, uno para cada una, en el lugar y la fecha señalados al inicio.

| Carácter | Nombre completo | Firma |
| {TITULAR} | {titular} |  |
| {ASESOR} | {asesor} |  |
| Testigo 1 | {testigo1} |  |
| Testigo 2 | {testigo2} |  |

## Anexos

### Anexo A. Propiedades captadas a la fecha de firma

| Propiedad | Captador | Fecha del contrato de intermediación | Precio | Comisión total |
{propiedades}`;

  /* ---------- Campos ---------- */
  const COBRO = ['Cada quien le factura y cobra su parte al propietario', 'El que captó cobra todo y le paga al otro'];
  const ANEXO = ['En blanco, para llenarlo a mano', 'Con las propiedades del CRM'];
  const SECCIONES = [
    { nombre: 'Tus datos', campos: [
      { name: 'titular', label: 'Tu nombre completo', full: true },
      { name: 'titular_rfc', label: 'Tu RFC', mayus: true },
      { name: 'titular_correo', label: 'Tu correo', type: 'email' },
      { name: 'titular_domicilio', label: 'Tu domicilio', full: true }] },
    { nombre: 'Datos del asesor', campos: [
      { name: 'asesor', label: 'Nombre completo', placeholder: 'Como aparece en su INE', full: true },
      { name: 'asesor_rfc', label: 'RFC', mayus: true },
      { name: 'asesor_correo', label: 'Correo', type: 'email' },
      { name: 'asesor_domicilio', label: 'Domicilio', full: true }] },
    { nombre: 'Reparto (% del precio de venta)', campos: [
      { name: 'total', label: 'Comisión total (%)', type: 'number' },
      { name: 'publicidad', label: 'Publicidad (%)', type: 'number' },
      { name: 'otro_captador', label: 'Vende el otro: quien captó (%)', type: 'number' },
      { name: 'otro_vendedor', label: 'Vende el otro: quien vendió (%)', type: 'number' },
      { name: 'mismo_captador', label: 'Capta y vende el mismo (%)', type: 'number' },
      { name: 'mismo_otro', label: 'Capta y vende el mismo: el otro (%)', type: 'number' },
      { name: 'ejemplo', label: 'Precio para el ejemplo ($)', type: 'number', full: true }] },
    { nombre: 'Acuerdos', campos: [
      { name: 'cobro', label: '¿Cómo se cobra la comisión?', type: 'select', options: COBRO, full: true },
      { name: 'anexo', label: 'Propiedades del Anexo A', type: 'select', options: ANEXO, full: true },
      { name: 'fecha', label: 'Fecha de firma', type: 'date' },
      { name: 'municipio_firma', label: 'Municipio donde se firma' },
      { name: 'testigo1', label: 'Testigo 1', opcional: true },
      { name: 'testigo2', label: 'Testigo 2', opcional: true }] },
  ];
  const CAMPOS = {};
  SECCIONES.forEach((s) => s.campos.forEach((c) => { CAMPOS[c.name] = c; }));

  /* ---------- Lo guardado ---------- */
  C.puedeComision = () => !!C.esDueno && C.esDueno();
  const registro = () => (C.db.archivos || []).find((a) => a.id === ID) || null;
  const guardar = (cambios) => {
    if (!C.puedeComision()) return;
    const dat = Object.assign({}, cambios, { fecha: new Date().toISOString() });
    if (registro()) C.update('archivos', ID, dat);
    else C.add('archivos', Object.assign({ id: ID, propId: 'comision-mercantil', promesa: true, doc: 'Comisión mercantil', nombre: 'Contrato de comisión mercantil', tipo: 'application/json', tamano: 0, datos: {}, machote: '' }, dat));
  };
  const machote = () => { const r = registro(); return (r && typeof r.machote === 'string' && r.machote.trim()) || C.COMISION_MERCANTIL; };
  C.comisionPropia = () => machote() !== C.COMISION_MERCANTIL;

  // C.PAR_REPARTO = [Diego asesor, Miguel]. Aquí se entra con la cuenta master, que no es ninguna de las dos:
  // no se puede comparar con C.miId().
  const companero = () => C.equipo().find((e) => e.user_id === C.PAR_REPARTO[1]) || {};
  const deCRM = () => {
    const a = companero();
    const prom = (C.db.archivos || []).find((x) => x.promesa && x.datos && x.datos.intermediario_rfc);
    return {
      titular: 'Diego Hernández Romo', titular_rfc: prom ? prom.datos.intermediario_rfc : '', titular_correo: C.db.settings.email || '', titular_domicilio: '',
      asesor: a.nombre || '', asesor_rfc: '', asesor_correo: a.email || '', asesor_domicilio: '',
      total: 5, publicidad: 1, otro_captador: 2, otro_vendedor: 2, mismo_captador: 3, mismo_otro: 1, ejemplo: 5000000,
      cobro: COBRO[1], anexo: ANEXO[0], fecha: C.hoy(), municipio_firma: 'Zapopan', testigo1: '', testigo2: '',
    };
  };
  const num = (x) => Number(x) || 0;
  const red = (n) => Math.round(n * 100) / 100;
  const corto = (n) => (String(n || '').trim().split(/\s+/)[0] || '').toLocaleUpperCase('es-MX');

  /* Datos → texto de cada llave ('' = falta). */
  const valores = (v) => {
    const f = v.fecha ? C.toDate(v.fecha) : null;
    const rep = red(num(v.total) - num(v.publicidad));
    const o = {};
    Object.keys(CAMPOS).forEach((k) => { o[k] = CAMPOS[k].type === 'number' ? (v[k] == null || v[k] === '' ? '' : String(red(num(v[k])))) : String(v[k] ?? '').trim(); });
    o.TITULAR = corto(v.titular); o.ASESOR = corto(v.asesor);
    o.fecha = f ? `${f.getDate()} de ${MESES[f.getMonth()]} de ${f.getFullYear()}` : '';
    o.reparto = String(rep); o.mitad = String(red(rep / 2));
    o.ejemplo = C.money(num(v.ejemplo));
    ['total', 'publicidad', 'otro_captador', 'otro_vendedor', 'mismo_captador', 'mismo_otro'].forEach((k) => { o['m_' + k] = C.money((num(v.ejemplo) * num(v[k])) / 100); });
    const pct = (a, b) => (b ? String(red((a / b) * 100)) : '');
    o.p_publicidad = pct(num(v.publicidad), num(v.total)); o.p_reparto = pct(rep, num(v.total));
    ['otro_captador', 'otro_vendedor', 'mismo_captador', 'mismo_otro'].forEach((k) => { o['p_' + k] = pct(num(v[k]), rep); });
    return o;
  };
  // Anexo A: las propiedades en venta que opcionó alguno de los dos y que todavía no se venden.
  // Por ahora sale en blanco (así lo pidió Diego); se cambia en la ventana del contrato.
  const anexo = (o, v) => {
    const vacio = `| ${[FALTA, FALTA, FALTA, FALTA, FALTA].join(' | ')} |`;
    if (v.anexo !== ANEXO[1]) return [vacio, vacio, vacio].join('\n');
    const limpio = (s) => String(s || '').replace(/[|{}*\n]+/g, ' ').trim();
    const filas = C.db.propiedades.filter((p) => p.operacion !== 'Renta' && !['Vendida', 'Rentada'].includes(p.estatus) && C.PAR_REPARTO.includes(p.opciono)).map((p) => {
      const d = p.contratoExclusiva && p.contratoExclusiva.datos && p.contratoExclusiva.datos.fecha;
      return `| ${limpio(p.titulo)} | ${p.opciono === C.PAR_REPARTO[1] ? o.ASESOR : o.TITULAR} | ${d ? C.fecha(d) : FALTA} | ${limpio(C.precioTxt(p))} | ${C.comisionNuestra(p) ? C.comisionNuestra(p) + '%' : FALTA} |`;
    });
    return filas.length ? filas.join('\n') : vacio;
  };
  const llenar = (texto, v) => {
    const o = valores(v), caso = { cada_quien: v.cobro !== COBRO[1], uno_cobra: v.cobro === COBRO[1] };
    return String(texto).replace(/\r/g, '').split('\n').filter((l) => { const c = /^\{\?(\w+)\}/.exec(l); return !c || !(c[1] in caso) || caso[c[1]]; })
      .map((l) => l.replace(/^\{\?(\w+)\}/, (m, k) => (k in caso ? '' : m)))
      .map((l) => (l.trim() === '{propiedades}' ? anexo(o, v) : l.replace(/\{(\w+)\}/g, (m, k) => (k in o ? String(o[k]).replace(/[{}*|]/g, '') || FALTA : m))))
      .join('\n');
  };
  const faltan = (v) => Object.keys(CAMPOS).filter((k) => !CAMPOS[k].opcional && (v[k] == null || String(v[k]).trim() === ''));
  const revisar = (v) => {
    const a = [], T = num(v.total), P = num(v.publicidad);
    const suma = (x, y) => Math.abs(P + num(v[x]) + num(v[y]) - T) < 0.005;
    if (!suma('otro_captador', 'otro_vendedor')) a.push(`Cuando vende el otro, publicidad y partes suman ${red(P + num(v.otro_captador) + num(v.otro_vendedor))}% y la comisión es ${red(T)}%.`);
    if (!suma('mismo_captador', 'mismo_otro')) a.push(`Cuando capta y vende el mismo, publicidad y partes suman ${red(P + num(v.mismo_captador) + num(v.mismo_otro))}% y la comisión es ${red(T)}%.`);
    [['titular_rfc', 'Tu RFC'], ['asesor_rfc', 'El RFC del asesor']].forEach(([k, n]) => { const s = String(v[k] || '').replace(/\s/g, ''); if (s && s.length !== 13) a.push(`${n} debe tener 13 caracteres y tiene ${s.length}.`); });
    if (corto(v.titular) && corto(v.titular) === corto(v.asesor)) a.push('Los dos tienen el mismo primer nombre: en el contrato se van a confundir.');
    return a;
  };

  /* ---------- Tarjeta en Ajustes ---------- */
  C.tarjetaComision = () => {
    if (!C.puedeComision()) return '';
    const r = registro(), n = faltan(Object.assign(deCRM(), r && r.datos)).length;
    return `<section class="card"><div class="card-head"><h3>Comisión mercantil</h3>${C.comisionPropia() ? '<span class="badge">Propio</span>' : ''}<span class="spacer"></span>${n ? C.badge(`Faltan ${n} ${n === 1 ? 'dato' : 'datos'}`, '#d97706') : C.badge('Completo', '#16a34a')}</div><div class="card-body stack small">
          <p>Tu contrato de reparto de comisiones con ${C.esc(companero().nombre || 'tu asesor')}. <b>Solo lo ve tu cuenta master</b>; ningún asesor tiene acceso.</p>
          <div class="row wrap"><button class="btn btn-primary" data-comision-abrir>${C.icon('file', 15)}Abrir contrato</button><button class="btn" data-comision-editar>${C.icon('edit', 15)}Editar machote</button>${C.comisionPropia() ? '<button class="btn btn-ghost" data-comision-reset>Restaurar el original</button>' : ''}</div>
        </div></section>`;
  };
  C.comisionEventos = (root) => {
    C.on(root, 'click', '[data-comision-abrir]', () => C.contratoComision());
    C.on(root, 'click', '[data-comision-editar]', () => C.machoteComision());
    C.on(root, 'click', '[data-comision-reset]', async () => {
      if (!(await C.confirm('¿Volver al machote original de la comisión mercantil? Se pierden tus cambios al texto. Los datos se quedan.', { ok: 'Restaurar', danger: false }))) return;
      guardar({ machote: '' }); C.render(); C.toast('Machote original restaurado');
    });
  };

  /* ---------- Editar el machote ---------- */
  C.machoteComision = (alGuardar) => {
    if (!C.puedeComision()) return;
    C.formModal({
      title: 'Machote de la comisión mercantil', submit: 'Guardar machote',
      fields: [
        { name: 'texto', label: 'Texto del contrato', type: 'textarea', rows: 20, value: machote(), full: true },
        '<div class="field full"><small>Lo que va entre llaves, como <code>{asesor}</code> o <code>{publicidad}</code>, se llena solo: no lo borres. <code>{TITULAR}</code> y <code>{ASESOR}</code> son el primer nombre en mayúsculas. Los renglones con <code>{?cada_quien}</code> o <code>{?uno_cobra}</code> salen según la forma de cobro. <code>{propiedades}</code> pone la lista del Anexo A. <b>**texto**</b> va en negritas.</small></div>',
      ],
      onMount: (m) => { m.querySelector('.modal').style.width = 'min(900px, 100%)'; },
      onSubmit: (d) => {
        if (!d.texto.trim()) { C.toast('El machote no puede quedar vacío', 'err'); return false; }
        guardar({ machote: d.texto.trim() === C.COMISION_MERCANTIL.trim() ? '' : d.texto });
        C.render(); C.toast('Machote guardado');
        if (alGuardar) setTimeout(alGuardar, 0);
      },
    });
  };

  /* ---------- Ventana del contrato ---------- */
  C.contratoComision = () => {
    if (!C.puedeComision()) return;
    const titulo = 'Contrato de comisión mercantil';
    const previo = registro();
    const escrito = JSON.parse(JSON.stringify((previo && previo.datos) || {}));
    let v = Object.assign(deCRM(), escrito);
    const m = C.modal({
      title: titulo,
      body: `<div class="promesa"><div class="promesa-datos"><form data-datos onsubmit="return false" autocomplete="off">
            ${SECCIONES.map((s) => `<div class="form-grid" style="margin-bottom:16px"><div class="form-section">${s.nombre}</div>${s.campos.map((c) => C.field(Object.assign({}, c, { value: v[c.name] }))).join('')}</div>`).join('')}
          </form><div data-avisos></div></div>
        <div class="promesa-hoja"><p class="small muted">Lo <mark>amarillo</mark> falta. Para cambiar las cláusulas usa <b>Editar machote</b>.</p><iframe title="${titulo}"></iframe></div></div>`,
      footer: `<span class="small muted promesa-estado"><b data-estado></b></span><button class="btn btn-ghost btn-sm" data-machote>${C.icon('edit', 14)}Editar machote</button><span class="spacer"></span>
        <button class="btn" data-print>${C.icon('printer', 15)}Imprimir / PDF</button><button class="btn" data-word>${C.icon('download', 15)}Descargar Word</button><button class="btn btn-primary" data-guardar>${C.icon('check', 15)}Guardar y cerrar</button>`,
    });
    m.querySelector('.modal').classList.add('modal-promesa');
    const form = m.querySelector('[data-datos]'), frame = m.querySelector('iframe');
    const texto = () => llenar(machote(), v);
    const pagina = () => C.paginaContrato(texto(), titulo).replaceAll(FALTA, `<span class="d falta">${FALTA}</span>`);
    const pintar = () => {
      const d = frame.contentDocument, y = d && d.scrollingElement ? d.scrollingElement.scrollTop : 0;
      if (d && d.body && frame._listo) { d.body.innerHTML = new DOMParser().parseFromString(pagina(), 'text/html').body.innerHTML; d.scrollingElement.scrollTop = y; }
      const n = faltan(v).length;
      m.querySelector('[data-estado]').textContent = n ? `Faltan ${n} ${n === 1 ? 'dato' : 'datos'}` : 'Todos los datos completos';
      m.querySelector('[data-avisos]').innerHTML = revisar(v).map((x) => `<div class="aviso-reg inc">${C.icon('alert', 15)}<span>${C.esc(x)}</span></div>`).join('');
    };
    let t = null, tp = null;
    const yaGuardar = () => { clearTimeout(t); t = null; guardar({ datos: JSON.parse(JSON.stringify(escrito)) }); };
    form.addEventListener('input', (e) => {
      const c = CAMPOS[e.target.name];
      if (!c) return;
      if (c.mayus) { const a = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); e.target.setSelectionRange(a, a); }
      const nuevo = c.type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value.trim();
      // Igual a lo que ya sabe el CRM: sigue ligado a él.
      if (String(deCRM()[c.name] ?? '') === String(nuevo ?? '')) delete escrito[c.name]; else escrito[c.name] = nuevo;
      v = Object.assign(deCRM(), escrito);
      clearTimeout(t); t = setTimeout(yaGuardar, 500);
      clearTimeout(tp); tp = setTimeout(pintar, 250);
    });
    frame.addEventListener('load', () => { frame._listo = true; });
    const alSalir = () => { if (t) yaGuardar(); };
    window.addEventListener('beforeunload', alSalir, true);
    m._alCerrar = () => { alSalir(); clearTimeout(tp); window.removeEventListener('beforeunload', alSalir, true); if (/ajustes/.test(location.hash)) C.render(); };
    m.querySelector('[data-guardar]').onclick = () => { yaGuardar(); C.closeModal(); C.toast('Contrato guardado'); };
    m.querySelector('[data-machote]').onclick = () => { C.closeModal(); C.machoteComision(() => C.contratoComision()); };
    const sacar = () => { // al sacarlo, la fecha queda fija (si no, cambiaría cada día)
      if (!escrito.fecha) escrito.fecha = v.fecha;
      yaGuardar(); clearTimeout(tp); pintar();
      const n = faltan(v).length;
      return n ? ` Faltan ${n} ${n === 1 ? 'dato' : 'datos'}: van con una línea para llenarse a mano.` : '';
    };
    m.querySelector('[data-print]').onclick = () => { const x = sacar(); if (x) C.toast(x.trim()); frame.contentWindow.print(); };
    m.querySelector('[data-word]').onclick = async (e) => {
      const b = e.currentTarget; b.disabled = true;
      try {
        const x = sacar(), blob = await C.promesaWord(texto(), {}), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `${titulo}.docx`; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        C.toast('Contrato descargado en Word.' + x);
      } catch (err) { console.error(err); C.toast('No se pudo armar el Word. Revisa tu conexión e intenta de nuevo.', 'err'); } finally { b.disabled = false; }
    };
    frame.srcdoc = pagina();
    pintar();
    return m;
  };
})(window.CRM);
