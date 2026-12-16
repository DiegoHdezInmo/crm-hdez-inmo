/* Ajustes: perfil, respaldos y datos. */
(function (C) {
  C.views = C.views || {};

  C.views.ajustes = (el) => {
    const s = C.db.settings;
    const bytes = C.storageBytes();
    const limite = 5 * 1024 * 1024;
    const pct = Math.min(100, (bytes / limite) * 100);
    const fotos = C.db.propiedades.reduce((n, p) => n + (p.fotos || []).length, 0);
    const archivos = (C.db.archivos || []).filter((a) => !a.simulador && !a.promesa);
    const pesoArchivos = archivos.reduce((n, a) => n + (a.tamano || 0), 0);
    const ids = new Set(C.equipo().map((m) => m.user_id));
    const sinAsignar = C.db.leads.filter((l) => !l.asesor).length;
    const huerfanos = C.db.leads.filter((l) => l.asesor && !ids.has(l.asesor)).length;

    const admin = C.esAdmin();
    // Respaldos y Excel: el líder de cada inmobiliaria (o del plan Individual) y los asesores independientes (sin marca).
    // Los asesores de una inmobiliaria no: la información de los clientes es de la inmobiliaria.
    const descarga = admin || C.sinMarca();
    const cliente = C.esCliente();
    const plan = cliente && C.nube.espacioInfo;
    const lleno = !!plan && C.equipo().length >= plan.max_usuarios;
    const equipoCard = C.nube && admin && !(plan && plan.max_usuarios <= 1) ? `<section class="card"><div class="card-head"><h3>Tu equipo</h3>${plan ? `<span class="small muted" style="margin-left:8px">${C.equipo().length} de ${plan.max_usuarios} usuarios</span>` : ''}<span class="spacer"></span><button class="btn btn-sm btn-primary" data-alta${lleno ? ' disabled title="Ya usas todos los usuarios de tu plan"' : ''}>${C.icon('plus', 14)}Agregar asesor</button></div><div class="card-body">
          ${C.equipo().map((m) => {
            const n = C.db.leads.filter((l) => l.asesor === m.user_id && C.activo(l)).length;
            const master = m.rol === 'admin';
            return `<div class="team-row">${C.avatar(m.nombre)}<div class="main-txt"><b class="truncate">${C.esc(m.nombre)}${master ? ' · Administrador' : ''}<span class="dos-pasos" data-2fa-de="${m.user_id}" hidden></span></b><span class="truncate">${C.esc(m.email || '')} · ${m.celular ? C.esc(C.tel(m.celular)) : 'sin celular'} · ${n} ${n === 1 ? 'lead activo' : 'leads activos'}</span></div>
              <button class="btn btn-sm" data-celular="${m.user_id}" title="Celular para iniciar sesión">${C.icon('phone', 14)}Celular</button>
              ${master ? C.badge(cliente ? 'Líder' : 'Cuenta master', '#0072bb') : `<button class="btn btn-sm" data-pass="${m.user_id}">${C.icon('key', 14)}Contraseña</button><button class="btn btn-sm btn-ghost" data-quitar2fa="${m.user_id}" hidden title="Perdió su teléfono: la vuelve a activar al entrar">Quitar 2 pasos</button><button class="btn btn-sm btn-ghost btn-text-danger" data-baja="${m.user_id}">Desactivar</button>`}</div>`;
          }).join('')}
          ${sinAsignar ? `<div class="small" style="margin-top:10px"><a href="#/leads" data-sin>${sinAsignar} ${sinAsignar === 1 ? 'lead sin asignar' : 'leads sin asignar'}</a> · asígnalos desde Leads.</div>` : ''}
          ${huerfanos ? `<div class="small" style="margin-top:6px;color:var(--warn)">${huerfanos} leads son de asesores desactivados. <a href="#" data-inactivos>Pasarlos a alguien</a></div>` : ''}
          <div class="row" style="margin-top:10px"><button class="btn btn-sm btn-ghost" data-inactivos>Ver cuentas desactivadas</button></div>
          <p class="small muted" style="margin-top:8px">Cada asesor ve solo sus leads, citas y expedientes. Tú ves todo. Solo tu cuenta puede ser administrador.${lleno ? ' Ya usas todos los usuarios de tu plan; para agregar más, pídelo a quien te dio el CRM.' : ''}</p>
          <p class="small muted" style="margin-top:4px">Todos entran con su <b>correo o su celular</b> y su contraseña. El celular se pone con el botón <b>Celular</b>.</p>
        </div></section>` : '';

    const metaPag = s.metaPaginas || {};
    const conectadas = Object.entries(metaPag).filter(([, v]) => v.activa);
    const leadsMeta = C.db.leads.filter((l) => l.meta);
    const ultimoMeta = leadsMeta.reduce((m, l) => (!m || l.creado > m.creado ? l : m), null);
    // Cliente del CRM: conecta su propio Meta y su propio Google (Diego no recibe acceso a sus cuentas).
    const metaCard = C.nube && admin && cliente ? `<section class="card"><div class="card-head"><h3>Conexión con Facebook e Instagram</h3></div><div class="card-body stack small" data-meta-cliente><p class="muted"><span class="spinner"></span> Revisando tu conexión…</p></div></section>
        <section class="card"><div class="card-head"><h3>Conexión con Google Ads</h3></div><div class="card-body stack small">
          <p>Para que los formularios de tus anuncios de Google lleguen solos a tu CRM y veas tu gasto en <b>Publicidad</b>. Usa tu propia clave; nadie más la conoce.</p>
          <div class="row wrap"><button class="btn" data-google-clave>${C.icon('key', 15)}Ver mi clave de Google</button><a class="btn btn-ghost" href="guia-conexiones.html#google" target="_blank" rel="noopener">Ver la guía</a></div>
          <div class="stack" data-google-datos hidden></div>
        </div></section>` : C.nube && admin ? `<section class="card"><div class="card-head"><h3>Leads de Facebook e Instagram</h3></div><div class="card-body">
          ${conectadas.length ? conectadas.map(([, v]) => `<div class="meta-row"><div class="main-txt"><b>${C.esc(v.nombre)}</b><div class="small muted">Sus leads van a: ${C.esc(v.asesor ? C.nombreAsesor(v.asesor) : 'Sin asignar (tú los asignas)')}</div></div>${C.badge('Conectada', '#16a34a')}</div>`).join('')
            : '<p class="small muted">Aún no está conectado. Cuando termine la configuración en Meta, aquí eliges qué páginas mandan sus leads al CRM.</p>'}
          <div class="small muted" style="margin-top:8px">${leadsMeta.length} ${leadsMeta.length === 1 ? 'lead llegó' : 'leads llegaron'} de Meta${ultimoMeta ? ` · el último ${C.hace(ultimoMeta.creado)}` : ''}</div>
          <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="btn btn-sm" data-meta-estado>${C.icon('settings', 14)}Páginas y conexión</button>${conectadas.length ? `<button class="btn btn-sm btn-ghost" data-meta-sync>Traer leads atrasados</button>` : ''}</div>
        </div></section>` : '';

    // TikTok: por ahora solo la cuenta publicitaria de Hernández Inmobiliaria.
    const tiktokCard = C.esDueno() ? '<section class="card"><div class="card-head"><h3>TikTok Ads</h3></div><div class="card-body stack small" data-tiktok><p class="muted"><span class="spinner"></span> Revisando la conexión…</p></div></section>' : '';

    const plantillasCard = admin ? `<section class="card"><div class="card-head"><h3>Plantillas de WhatsApp</h3><span class="spacer"></span><button class="btn btn-sm" data-pl-nueva>${C.icon('plus', 14)}Nueva</button></div><div class="card-body">
          ${C.plantillasWA().map((pl, i) => `<div class="pl-row"><div class="main-txt"><b>${C.esc(pl.nombre)}</b><span>${C.esc(pl.texto.replace(/\n/g, ' '))}</span></div><button class="icon-btn" data-pl-editar="${i}" title="Editar" aria-label="Editar">${C.icon('edit', 16)}</button><button class="icon-btn" data-pl-borrar="${i}" title="Eliminar" aria-label="Eliminar">${C.icon('trash', 16)}</button></div>`).join('')}
          <p class="small muted" style="margin-top:8px">Salen en el botón WhatsApp de cada lead, con su nombre y su propiedad ya escritos. Cada mensaje queda anotado en su historial.${Array.isArray(s.plantillasWA) ? ' <a href="#" data-pl-reset>Restaurar las originales</a>' : ''}</p>
        </div></section>` : '';

    const reciboCard = admin ? `<section class="card"><div class="card-head"><h3>Recibo de apartado</h3>${typeof s.reciboApartado === 'string' && s.reciboApartado.trim() ? '<span class="badge">Modificado</span>' : ''}</div><div class="card-body stack small">
          <p>El machote con el que se imprime cada recibo de apartado (Expedientes → <b>Recibo de apartado</b>). Los datos entre llaves se llenan solos.</p>
          <div class="row wrap"><button class="btn" data-recibo-editar>${C.icon('edit', 15)}Editar machote</button>${typeof s.reciboApartado === 'string' && s.reciboApartado.trim() ? '<button class="btn btn-ghost" data-recibo-reset>Restaurar el original</button>' : ''}</div>
        </div></section>` : '';

    const marcaCard = admin && cliente ? `<section class="card"><div class="card-head"><h3>Tu marca</h3></div><div class="card-body stack small">
          <div class="row" style="gap:14px;align-items:center">${s.logo ? `<img src="${s.logo}" alt="Logo" style="width:72px;height:72px;object-fit:contain;border:1px solid var(--line);border-radius:10px;background:#fff">` : `<div style="width:72px;height:72px;border:1px dashed var(--line);border-radius:10px;display:grid;place-items:center" class="muted">Logo</div>`}
            <div><b>${C.esc(s.empresa || 'Tu inmobiliaria')}</b><div class="muted">Sale en tu CRM, tus fichas en PDF, recibos y contratos.</div></div></div>
          <div class="row wrap"><label class="btn">${C.icon('upload', 15)}${s.logo ? 'Cambiar logo' : 'Subir logo'}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" data-logo hidden></label>${s.logo ? '<button class="btn btn-ghost" data-logo-quitar>Quitar</button>' : ''}</div>
          <p class="muted">El nombre se cambia abajo, en <b>Tu perfil → Inmobiliaria</b>. Mejor un logo cuadrado con fondo blanco o transparente.</p>
        </div></section>` : '';
    const contratoCard = admin && C.vePropiedades() ? `<section class="card"><div class="card-head"><h3>Contrato de exclusiva</h3>${typeof s.contratoExclusiva === 'string' && s.contratoExclusiva.trim() ? '<span class="badge">Propio</span>' : ''}</div><div class="card-body stack small">
          <p>El machote con el que sale el contrato de exclusividad de cada propiedad (Propiedades → <b>Contrato de exclusiva</b>). Los datos entre llaves se llenan solos.</p>
          <div class="row wrap"><button class="btn" data-contrato-editar>${C.icon('edit', 15)}Editar machote</button>${typeof s.contratoExclusiva === 'string' && s.contratoExclusiva.trim() ? '<button class="btn btn-ghost" data-contrato-reset>Restaurar el original</button>' : ''}</div>
        </div></section>` : '';
    const promesaPropia = typeof s.promesaCompraventa === 'string' && !!s.promesaCompraventa.trim();
    const promesaCard = admin && !cliente ? `<section class="card"><div class="card-head"><h3>Promesa de compraventa</h3>${promesaPropia ? '<span class="badge">Propio</span>' : ''}</div><div class="card-body stack small">
          <p>El machote con el que sale la promesa de compraventa de cada propiedad. Si lo cambias aquí, cambia en todas, menos en las que ya les editaste el texto.</p>
          <div class="row wrap"><button class="btn" data-promesa-editar>${C.icon('edit', 15)}Editar machote</button>${promesaPropia ? '<button class="btn btn-ghost" data-promesa-reset>Restaurar el original</button>' : ''}</div>
        </div></section>` : '';
    const clientesCard = C.esDueno() ? `<section class="card"><div class="card-head"><h3>Clientes del CRM</h3></div><div class="card-body stack small">
          <p>Inmobiliarias y asesores a los que les vendes el CRM. Cada uno tiene su propio espacio: no ves sus clientes y ellos no ven los tuyos.</p>
          <div class="row"><a class="btn" href="#/clientes">${C.icon('star', 15)}Ver clientes del CRM</a></div>
        </div></section>` : '';

    const root = C.mount(el, `
      <div class="settings-grid">
        ${clientesCard}
        ${marcaCard}
        ${equipoCard}
        ${metaCard}
        ${tiktokCard}
        ${plantillasCard}
        ${reciboCard}
        ${contratoCard}
        ${promesaCard}
        ${C.tarjetaComision ? C.tarjetaComision() : ''}
        ${!admin ? `<section class="card"><div class="card-head"><h3>Tu perfil</h3></div><div class="card-body"><div class="info-grid">
          <div><div class="k">Nombre</div><div class="v">${C.esc(C.miNombre())}</div></div>
          ${C.sinMarca() ? '' : `<div><div class="k">Inmobiliaria</div><div class="v">${C.esc(s.empresa)}</div></div>
          <div><div class="k">Teléfono de la oficina</div><div class="v">${C.esc(C.tel(s.telefono)) || '—'}</div></div>`}
          <div><div class="k">Ciudad</div><div class="v">${C.esc(s.ciudad) || '—'}</div></div></div>
          <p class="small muted" style="margin-top:10px">${C.sinMarca() ? 'Estos datos los cambia el administrador.' : 'Los datos de la inmobiliaria los cambia el administrador.'}</p></div></section>` : `
        <section class="card"><div class="card-head"><h3>Tu perfil</h3></div><div class="card-body">
          <form class="form-grid" data-perfil>
            ${C.field({ name: 'nombre', label: 'Tu nombre', value: s.nombre, required: true })}
            ${C.field({ name: 'empresa', label: 'Inmobiliaria', value: s.empresa, required: true })}
            ${C.field({ name: 'telefono', label: 'Teléfono', type: 'tel', value: s.telefono })}
            ${C.field({ name: 'email', label: 'Correo', type: 'email', value: s.email })}
            ${C.field({ name: 'ciudad', label: 'Ciudad (para recibos)', value: s.ciudad })}
            ${C.field({ name: 'comisionDefault', label: 'Comisión por defecto (%)', type: 'number', value: s.comisionDefault, step: 0.5 })}
            <div class="form-actions"><button class="btn btn-primary" type="submit">Guardar perfil</button></div>
          </form>
          <p class="small muted" style="margin-top:10px">Se usa en los mensajes de WhatsApp, las fichas de propiedades y los recibos de apartado.</p>
        </div></section>`}

        <section class="card"><div class="card-head"><h3>Respaldo</h3></div><div class="card-body stack">
          ${C.nube ? '<p class="small">Tus datos, fotos y documentos están <b>en la nube</b> y se guardan solos. ' + (descarga ? 'Descarga un respaldo de vez en cuando para tener una copia en tu computadora; incluye los documentos de los expedientes. Guárdalo en un lugar seguro: trae datos de tus clientes.' : '') + '</p>'
            : '<p class="small">Mientras sea prototipo, tus datos y documentos viven <b>solo en este navegador</b>. Descarga un respaldo seguido; si borras el historial del navegador, se pierden. El respaldo incluye los documentos de los expedientes.</p>'}
          ${descarga ? `          <div class="row wrap">
            <button class="btn btn-primary" data-exportar>${C.icon('download', 15)}Descargar respaldo</button>
            ${admin ? `<label class="btn">${C.icon('upload', 15)}Restaurar respaldo<input type="file" accept=".json,application/json" hidden data-importar></label>` : ''}
          </div>
          <div class="row wrap">
            <button class="btn btn-sm" data-csv="leads">${C.icon('file', 14)}Leads en Excel (CSV)</button>
            ${C.vePropiedades() ? `<button class="btn btn-sm" data-csv="propiedades">${C.icon('file', 14)}Propiedades en Excel (CSV)</button>` : ''}
          </div>` : '<p class="small muted">Para proteger la información de los clientes, los respaldos y los archivos de Excel solo los descarga el líder de tu inmobiliaria.</p>'}
          <div>${C.nube ? (C.vePropiedades() ? `<div class="small muted">${fotos} fotos de propiedades</div>` : '') : `<div class="small muted">Espacio usado: ${(bytes / 1024 / 1024).toFixed(2)} MB de ~5 MB · ${fotos} fotos</div><div class="meter"><i style="width:${pct}%;${pct > 80 ? 'background:var(--bad)' : ''}"></i></div>`}
            <div class="small muted">Documentos (expedientes y propiedades): ${archivos.length} archivos · ${C.tamano(pesoArchivos)}</div></div>
        </div></section>

        ${C.nube ? `<section class="card"><div class="card-head"><h3>Tu cuenta</h3></div><div class="card-body stack">
          <div class="info-grid"><div><div class="k">Usuario</div><div class="v">${C.esc(C.nube.usuario.email)}</div></div><div><div class="k">Rol</div><div class="v">${C.nube.rol === 'admin' ? 'Administrador' : 'Asesor'}</div></div></div>
          <div class="row wrap"><button class="btn" data-cambiar-pass>${C.icon('key', 15)}Cambiar contraseña</button><button class="btn btn-ghost btn-text-danger" data-salir-aj>Cerrar sesión</button></div>
        </div></section>` : ''}
        ${C.nube ? `<section class="card"><div class="card-head"><h3>Seguridad</h3></div><div class="card-body stack small">
          <div><b>Verificación en dos pasos:</b> <span data-mi2fa class="muted">revisando…</span></div>
          <div><b>Face ID / huella en este dispositivo:</b> <span data-mibio class="muted">revisando…</span></div>
          <p class="muted" style="margin:0">Además de tu contraseña, al entrar se pide un código de 6 números que genera tu teléfono. Aunque alguien sepa tu contraseña, no puede ver tus clientes.</p>
          <div class="row wrap"><button class="btn" data-activar2fa hidden>${C.icon('key', 15)}Activar verificación en dos pasos</button>
            <button class="btn btn-ghost" data-salir-todos>Cerrar sesión en todos mis dispositivos</button></div>
          <p class="muted" style="margin:0">¿Perdiste tu teléfono o dejaste tu sesión abierta en otro lado? Usa <b>Cerrar sesión en todos mis dispositivos</b> y cambia tu contraseña.</p>
          ${admin ? `<div class="row wrap"><button class="btn" data-bitacora>${C.icon('list', 15)}Registro de actividad</button></div>
          <p class="muted" style="margin:0">Quién borró o reasignó clientes, quién descargó respaldos o Excel, quién entró y desde dónde.</p>` : ''}
        </div></section>` : ''}
        <section class="card"><div class="card-head"><h3>Instalar la app</h3></div><div class="card-body stack small">${(() => {
          if (C.appInstalada()) return '<p>Ya estás usando el CRM como app instalada en este dispositivo.</p>';
          const ios = C.esIOS(), mac = /Macintosh/.test(navigator.userAgent) && !ios, safari = /Safari/.test(navigator.userAgent) && !/Chrome|CriOS|Edg|FxiOS/.test(navigator.userAgent);
          const boton = C.instalacion.aviso ? `<div><button class="btn btn-primary" data-instalar>${C.icon('plus', 15)}Instalar app</button></div>` : '';
          const pasos = ios
            ? '<ol class="pasos"><li>Abre el CRM en <b>Safari</b>.</li><li>Toca <b>Compartir</b> (el cuadro con la flecha hacia arriba).</li><li>Elige <b>Agregar a pantalla de inicio</b> y toca <b>Agregar</b>.</li></ol>'
            : mac && safari
              ? '<ol class="pasos"><li>En la barra de menú de Safari elige <b>Archivo → Agregar al Dock</b>.</li><li>Toca <b>Agregar</b>.</li></ol>'
              : boton ? '' : '<ol class="pasos"><li>En Chrome o Edge, abre el menú <b>⋮</b> (arriba a la derecha).</li><li>Elige <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.</li></ol>';
          return '<p>Instala el CRM como app en tu celular, tablet o computadora: se abre con su propio ícono, en pantalla completa y sin la barra del navegador. Tus datos son los mismos en todos tus dispositivos.</p>' + boton + pasos
            + '<p><a href="guia-instalar.html" target="_blank" rel="noopener">Guía para instalar paso a paso</a>' + (C.esAdmin() ? ' · mándasela a tu equipo' : '') + '</p>';
        })()}</div></section>
        <section class="card"><div class="card-head"><h3>WhatsApp</h3></div><div class="card-body stack small">
          <div class="field"><label for="wa-app">En este teléfono, los chats con tus leads se abren en</label>
            <select id="wa-app" data-wa-app><option value="">WhatsApp</option><option value="business"${C.waApp() === 'business' ? ' selected' : ''}>WhatsApp Business</option></select></div>
          <p class="muted" style="margin:0">Se guarda solo en este dispositivo. En la computadora siempre se abre WhatsApp Web o la app de escritorio.</p>
        </div></section>
        ${C.nube ? '<section class="card"><div class="card-head"><h3>Avisos de leads nuevos</h3></div><div class="card-body stack small" data-avisos><p class="muted">Revisando este dispositivo…</p></div></section>' : ''}
        <section class="card"><div class="card-head"><h3>Datos</h3></div><div class="card-body stack">
          ${C.nube ? `<p class="small">Tienes ${C.db.leads.length} leads${C.vePropiedades() ? `, ${C.db.propiedades.length} propiedades` : ''} y ${C.db.expedientes.length} expedientes en la nube.</p>` : C.db.demo ? '<p class="small">Estás usando <b>datos de ejemplo</b>. Cuando estés listo para capturar tus clientes reales, empieza en limpio (tu perfil se conserva).</p>' : `<p class="small">Tienes ${C.db.leads.length} leads, ${C.db.propiedades.length} propiedades y ${C.db.expedientes.length} expedientes.</p>`}
          <div class="row wrap">
            ${!C.nube || C.nube.rol === 'admin' ? `<button class="btn" data-limpio>${C.icon('spark', 15)}Empezar en limpio</button>` : ''}
            ${C.nube ? '' : '<button class="btn btn-ghost" data-demo>Volver a cargar ejemplo</button>'}
          </div>
        </div></section>

        <section class="card"><div class="card-head"><h3>Cómo usarlo</h3></div><div class="card-body small stack">
          <p><b>/</b> abre el buscador · <b>Esc</b> cierra ventanas.</p>
          <p>En <b>Leads › Embudo</b> arrastra las tarjetas entre etapas. Al pasar un cliente a <i>Apartado</i> te ofrece abrir su expediente${!C.vePropiedades() ? '' : C.esAdmin() ? ' y la propiedad se marca como apartada' : '; avisa al administrador para marcar la propiedad como apartada'}.</p>
          <p>Agendar una <i>Visita</i> mueve al cliente a “Visita agendada”. Con el botón <i>A mi calendario</i> la cita se guarda en el calendario de tu iPhone.</p>
          ${C.vePropiedades() ? '<p>En una propiedad, <i>Copiar ficha</i> deja el texto listo para pegar en WhatsApp.</p>' : ''}
        </div></section>
      </div>`);

    C.on(root, 'submit', '[data-perfil]', (e, f) => {
      e.preventDefault();
      if (!f.reportValidity()) return;
      Object.assign(C.db.settings, C.readForm(f));
      C.save();
      C.render();
      C.toast('Perfil guardado');
    });
    C.on(root, 'click', '[data-exportar]', async (e, t) => {
      t.disabled = true;
      try {
        const blobs = await C.exportarBlobs();
        // Sin marca: el respaldo no lleva el nombre ni los datos de la inmobiliaria.
        const marca = /hern[aá]ndez|inmobiliaria/i;
        const settings = C.sinMarca() ? Object.fromEntries(Object.entries(C.db.settings).filter(([k, v]) => !['empresa', 'telefono', 'email', 'nombre'].includes(k) && !marca.test(JSON.stringify(v)))) : C.db.settings;
        C.descargar(`${C.sinMarca() ? 'crm' : 'crm-hdez-inmo'}-respaldo-${C.hoy()}.json`, JSON.stringify(Object.assign({}, C.db, { settings, blobs })));
        C.nube && C.nube.anotar && C.nube.anotar('Descargó respaldo');
        C.toast(`Respaldo descargado${Object.keys(blobs).length ? ` con ${Object.keys(blobs).length} documentos` : ''}`);
      } finally { t.disabled = false; }
    });
    C.on(root, 'change', '[data-importar]', async (e, t) => {
      const file = t.files[0];
      t.value = '';
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!(await C.confirm('Esto reemplaza todos los datos actuales por los del respaldo. ¿Continuar?', { ok: 'Restaurar' }))) return;
        if (C.nube) { C.toast('Subiendo respaldo a la nube…'); await C.nube.prepararImport(data); }
        C.importData(data);
        await C.importarBlobs(data.blobs);
        C.render();
        C.toast('Respaldo restaurado');
      } catch (err) {
        C.toast(err.message.includes('respaldo') ? err.message : 'No se pudo leer el archivo', 'err');
      }
    });
    C.on(root, 'click', '[data-csv]', (e, t) => {
      if (C.nube && C.nube.anotar) C.nube.anotar(t.dataset.csv === 'leads' ? 'Descargó Excel de leads' : 'Descargó Excel de propiedades');
      if (t.dataset.csv === 'leads') {
        C.descargar(`leads-${C.hoy()}.csv`, C.toCSV(C.db.leads, [
          { label: 'Nombre', get: (l) => l.nombre }, { label: 'Celular', get: (l) => l.telefono }, { label: 'Otro celular', get: (l) => l.telefono2 || '' }, { label: 'Correo', get: (l) => l.email },
          { label: 'Etapa', get: (l) => C.etapa(l.etapa).nombre }, { label: 'Origen', get: (l) => l.origen }, { label: 'Busca', get: (l) => l.operacion },
          { label: 'Presupuesto', get: (l) => l.presupuesto }, { label: 'Forma de pago', get: (l) => l.credito }, { label: 'Zona', get: (l) => l.zona },
          { label: 'Propiedad', get: (l) => C.get('propiedades', l.propiedadId)?.titulo || '' }, { label: 'Prioridad', get: (l) => l.prioridad },
          { label: 'Creado', get: (l) => C.isoDate(new Date(l.creado)) }, { label: 'Registro (fecha y hora)', get: (l) => (l.registro && l.registro.valido ? C.fechaHora(l.registro.fecha) : 'Incompleto') }, { label: 'Vigente hasta', get: (l) => { const v = C.vigencia(l); return v ? C.isoDate(new Date(v.vence)) : ''; } }, { label: 'Duplicado de', get: (l) => { const d = C.dupActual(l); return d ? d.asesorNombre || '' : ''; } }, { label: 'Última actividad', get: (l) => C.isoDate(new Date(l.actualizado)) }, { label: 'Notas', get: (l) => l.notas },
        ]), 'text/csv');
      } else {
        C.descargar(`propiedades-${C.hoy()}.csv`, C.toCSV(C.db.propiedades, [
          { label: 'Nombre', get: (p) => p.titulo }, { label: 'Tipo', get: (p) => p.tipo }, { label: 'Operación', get: (p) => p.operacion },
          { label: 'Precio', get: (p) => (C.hasta(p, 'precio') ? C.rango(p, 'precio') : p.precio) }, { label: 'Estatus', get: (p) => p.estatus }, { label: 'Colonia', get: (p) => p.colonia },
          { label: 'Municipio', get: (p) => p.ciudad }, { label: 'Recámaras', get: (p) => (C.hasta(p, 'recamaras') ? C.rango(p, 'recamaras') : p.recamaras) }, { label: 'Baños completos', get: (p) => (C.hasta(p, 'banos') ? C.rango(p, 'banos') : p.banos) }, { label: 'Medios baños', get: (p) => (C.hasta(p, 'mediosBanos') ? C.rango(p, 'mediosBanos') : p.mediosBanos) }, { label: 'Estacionamientos', get: (p) => (C.hasta(p, 'estacionamientos') ? C.rango(p, 'estacionamientos') : p.estacionamientos) }, { label: 'Antigüedad', get: (p) => p.antiguedad },
          { label: 'm² construcción', get: (p) => (C.hasta(p, 'm2Construccion') ? C.rango(p, 'm2Construccion') : p.m2Construccion) }, { label: 'm² terreno', get: (p) => (C.hasta(p, 'm2Terreno') ? C.rango(p, 'm2Terreno') : p.m2Terreno) },
          { label: 'Propietario', get: (p) => p.propietario }, { label: 'Tel. propietario', get: (p) => p.telPropietario }, { label: 'Comisión %', get: (p) => p.comision },
        ]), 'text/csv');
      }
    });
    C.on(root, 'click', '[data-limpio]', async () => {
      const donde = C.nube ? 'de la nube (para todo tu equipo), incluidas fotos y documentos' : 'de este navegador';
      if (!(await C.confirm(`Se borran todos los leads, propiedades, citas, tareas y expedientes ${donde}. Tu perfil se conserva. No se puede deshacer: descarga un respaldo antes.`, { ok: 'Borrar todo' }))) return;
      const perfil = Object.assign({}, C.db.settings, { folioSiguiente: 1 });
      C.resetEmpty();
      C.db.settings = perfil;
      C.save();
      C.go('inicio');
      C.toast('Listo. Tu CRM está vacío y listo para tus datos reales.');
    });
    C.on(root, 'click', '[data-salir-aj]', () => C.nube.salir());

    /* Seguridad: verificación en dos pasos, cerrar sesión en todos lados y registro de actividad. */
    if (C.nube) {
      const mi = root.querySelector('[data-mi2fa]');
      C.nube.tengo2fa().then((si) => {
        mi.textContent = si ? 'activada ✓' : 'no activada';
        mi.className = si ? '' : 'muted';
        mi.style.color = si ? '#166534' : '';
        root.querySelector('[data-activar2fa]').hidden = si;
      }, () => { mi.textContent = 'no se pudo revisar'; });
      const bio = root.querySelector('[data-mibio]');
      if (bio && C.nube.bioEstado) C.nube.bioEstado().then((e) => {
        bio.textContent = !e.puede ? 'este dispositivo no tiene Face ID ni huella' : e.activa ? `activado ✓ (se pide al abrir el CRM)` : 'se activa la próxima vez que abras el CRM';
        bio.style.color = e.activa ? '#166534' : '';
      }, () => { bio.textContent = 'no se pudo revisar'; });
      if (admin) {
        C.nube.equipo2fa().then((estado) => {
          root.querySelectorAll('[data-2fa-de]').forEach((s) => {
            const si = !!estado[s.dataset['2faDe']];
            s.hidden = false; s.className = 'dos-pasos ' + (si ? 'si' : 'no'); s.textContent = si ? '2 pasos ✓' : 'sin 2 pasos';
          });
          root.querySelectorAll('[data-quitar2fa]').forEach((b) => { b.hidden = !estado[b.dataset.quitar2fa]; });
        }, () => {});
      }
    }
    C.on(root, 'click', '[data-activar2fa]', async () => {
      try { if (await C.nube.activarDosPasos()) C.render(); } catch (err) { C.toast(err.message || 'No se pudo activar', 'err'); }
    });
    C.on(root, 'change', '[data-wa-app]', (e, s) => {
      C.setWaApp(s.value);
      C.toast(s.value ? 'Listo: los chats se abrirán en WhatsApp Business' : 'Listo: los chats se abrirán en WhatsApp', 'ok');
    });
    C.on(root, 'click', '[data-salir-todos]', async () => {
      if (!(await C.confirm('Se cierra tu sesión en este y en todos tus dispositivos (teléfono, computadora, tableta). Tendrás que volver a entrar con tu contraseña.', { ok: 'Cerrar sesión en todos' }))) return;
      await C.nube.salirTodos();
    });
    C.on(root, 'click', '[data-quitar2fa]', async (e, t) => {
      const m = C.equipo().find((x) => x.user_id === t.dataset.quitar2fa);
      if (!(await C.confirm(`¿Quitar la verificación en dos pasos de ${m.nombre}? Úsalo si perdió o cambió su teléfono: la vuelve a activar la próxima vez que entre.`, { ok: 'Quitar', danger: false }))) return;
      ocupado(t, async () => {
        await C.nube.admin('quitar_2fa', { user_id: m.user_id });
        C.toast(`${m.nombre} la activará de nuevo al entrar`);
        C.render();
      });
    });
    C.on(root, 'click', '[data-bitacora]', (e, t) => {
      ocupado(t, async () => {
        const filas = await C.nube.bitacora();
        const fila = (r) => `<tr data-txt="${C.esc(((r.nombre || '') + ' ' + r.accion + ' ' + (r.que || '') + ' ' + (r.detalle || '')).toLowerCase())}"><td>${C.esc(C.fechaHora(r.creado))}</td><td><b>${C.esc(r.nombre || '—')}</b> ${C.esc(r.accion)}${r.que && r.que !== 'Equipo' ? ' ' + C.esc(r.que.toLowerCase()) : ''}${r.detalle ? `<div class="muted">${C.esc(r.detalle)}</div>` : ''}</td></tr>`;
        C.modal({
          title: 'Registro de actividad', size: 'lg',
          body: `<p class="small muted" style="margin:0 0 10px">Los últimos ${filas.length} movimientos. Nadie puede cambiar ni borrar este registro.</p>
            <input class="input" type="search" placeholder="Buscar por persona, acción o cliente" data-bit-buscar style="width:100%;margin-bottom:10px">
            ${filas.length ? `<table class="bit-tabla"><tbody>${filas.map(fila).join('')}</tbody></table>` : '<p class="small muted">Todavía no hay movimientos.</p>'}`,
          onMount: (m) => {
            const q = m.querySelector('[data-bit-buscar]');
            if (q) q.addEventListener('input', () => { const v = q.value.trim().toLowerCase(); m.querySelectorAll('tr[data-txt]').forEach((tr) => { tr.hidden = !!v && !tr.dataset.txt.includes(v); }); });
          },
        });
      });
    });
    /* Avisos de leads nuevos en este dispositivo */
    const pintarAvisos = async () => {
      const caja = root.querySelector('[data-avisos]');
      if (!caja) return;
      const A = C.nube.avisos;
      const intro = '<p>Recibe una notificación en este dispositivo cada vez que te llegue un lead nuevo, aunque la app esté cerrada.</p>';
      let html;
      if (C.esIOS() && !C.appInstalada()) html = intro + '<p><b>En iPhone y iPad primero instala la app</b> (tarjeta “Instalar la app”), ábrela desde su ícono y activa los avisos desde ahí.</p>';
      else if (!A.soportado()) html = intro + '<p class="muted">Este navegador no permite avisos. Usa Chrome, Edge o Safari actualizados.</p>';
      else if (Notification.permission === 'denied') html = intro + '<p><b>Los avisos están bloqueados.</b> ' + (C.esIOS() ? 'Actívalos en Configuración del iPhone → Notificaciones → ' + (C.marcaHdez() ? 'Hernández CRM' : 'CRMy') + '.' : 'Permite las notificaciones de este sitio en la configuración del navegador.') + '</p>';
      else {
        let sub = null;
        try { sub = await A.actual(); } catch (e) { /* sin trabajador todavía */ }
        html = sub && Notification.permission === 'granted'
          ? '<p><span class="badge dot" style="--c:var(--ok)">Activos en este dispositivo</span></p><p>Te avisamos de cada lead nuevo' + (C.esAdmin() ? ' (como administrador recibes todos)' : ' que te asignen') + '.</p><div class="row wrap"><button class="btn" data-av-probar>Mandar aviso de prueba</button><button class="btn" data-av-reparar>Reparar avisos</button><button class="btn btn-ghost btn-text-danger" data-av-quitar>Desactivar</button></div><div class="row wrap"><button class="btn btn-ghost" data-av-local>Probar aviso local</button></div><div class="muted" data-av-diag style="font-size:12px;line-height:1.5">Revisando…</div><p class="muted">Si no te llegan, toca <b>Reparar avisos</b> y luego manda una prueba con el teléfono bloqueado.</p>'
          : intro + '<div><button class="btn btn-primary" data-av-activar>Activar avisos</button></div>';
      }
      caja.innerHTML = html;
      const v = caja.querySelector('[data-av-diag]');
      if (v) A.diagnostico().then((d) => {
        const hora = (t) => t ? new Date(t).toLocaleString('es-MX', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'nunca';
        v.innerHTML = 'Diagnóstico: ' + C.esc(d.version) + ' · trabajador ' + C.esc(d.trabajador) + (d.pendiente ? ' (con actualización pendiente)' : '') + ' · ' + d.registros + ' registro(s) · ' + (d.controla ? 'controla la app' : 'no controla la app') + '<br>Suscripción …' + C.esc(d.suscripcion) + ' · permiso ' + C.esc(d.permiso) + '<br><b>Último aviso recibido en este teléfono: ' + hora(d.ultimo && d.ultimo.llego) + '</b>' + (d.ultimo && d.ultimo.resultado ? ' · ' + C.esc(d.ultimo.resultado) : '');
      }).catch((err) => { v.textContent = 'Diagnóstico no disponible: ' + (err.message || err); });
    };
    pintarAvisos();
    C.on(root, 'click', '[data-av-activar]', async (e, btn) => {
      btn.disabled = true;
      try { await C.nube.avisos.activar(); C.toast('Avisos activados', 'ok'); } catch (err) { C.toast(err.message || 'No se pudieron activar los avisos', 'err'); }
      pintarAvisos();
    });
    C.on(root, 'click', '[data-av-probar]', async (e, btn) => {
      btn.disabled = true;
      C.toast('Sal de la app o bloquea el teléfono: el aviso llega en unos segundos', 'ok');
      try {
        const r = await C.nube.avisos.probar();
        C.toast(r && r.enviados ? 'Aviso de prueba enviado' : 'No se pudo entregar el aviso', r && r.enviados ? 'ok' : 'err');
      } catch (err) { C.toast(err.message || 'No se pudo mandar el aviso', 'err'); }
      btn.disabled = false;
    });
    C.on(root, 'click', '[data-av-local]', async () => {
      try { await C.nube.avisos.local(); } catch (err) { C.toast(err.message || 'No se pudo mostrar el aviso', 'err'); }
    });
    C.on(root, 'click', '[data-av-reparar]', async (e, btn) => {
      btn.disabled = true; btn.textContent = 'Reparando…';
      try { await C.nube.avisos.reparar(); C.toast('Avisos reparados. Manda una prueba.', 'ok'); } catch (err) { C.toast(err.message || 'No se pudieron reparar los avisos', 'err'); }
      pintarAvisos();
    });
    C.on(root, 'click', '[data-av-quitar]', async (e, btn) => {
      btn.disabled = true;
      try { await C.nube.avisos.desactivar(); C.toast('Avisos desactivados en este dispositivo', 'ok'); } catch (err) { C.toast('No se pudieron desactivar', 'err'); }
      pintarAvisos();
    });
    C.on(root, 'click', '[data-instalar]', async () => {
      const aviso = C.instalacion.aviso;
      if (!aviso) return;
      aviso.prompt();
      try { await aviso.userChoice; } catch (e) { /* sin respuesta */ }
      C.instalacion.aviso = null;
      C.render();
    });

    /* ---------- Logo del cliente del CRM ---------- */
    // Se guarda pequeño (máximo 512 px) dentro de sus ajustes, para que salga en todos sus dispositivos.
    C.on(root, 'change', '[data-logo]', (e, input) => {
      const f = input.files && input.files[0];
      if (!f) return;
      if (f.size > 8 * 1024 * 1024) { C.toast('La imagen pesa demasiado (máximo 8 MB)', 'err'); return; }
      const img = new Image();
      img.onload = () => {
        const lado = Math.min(512, Math.max(img.width, img.height));
        const k = lado / Math.max(img.width, img.height);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(img.src);
        s.logo = c.toDataURL('image/png');
        if (s.logo.length > 400000) s.logo = c.toDataURL('image/jpeg', 0.85);
        C.save(); C.render(); C.toast('Logo guardado');
      };
      img.onerror = () => C.toast('No se pudo leer esa imagen', 'err');
      img.src = URL.createObjectURL(f);
    });
    C.on(root, 'click', '[data-logo-quitar]', async () => {
      if (!(await C.confirm('¿Quitar tu logo?', { ok: 'Quitar' }))) return;
      delete s.logo; C.save(); C.render();
    });

    /* ---------- Machote del contrato de exclusiva ---------- */
    C.on(root, 'click', '[data-contrato-editar]', () => C.formModal({
      title: 'Machote del contrato de exclusiva', submit: 'Guardar machote',
      fields: [
        { name: 'texto', label: 'Texto del contrato', type: 'textarea', rows: 18, value: (typeof s.contratoExclusiva === 'string' && s.contratoExclusiva.trim()) || C.CONTRATO_EXCLUSIVA, full: true },
        '<div class="field full"><small>Datos que se llenan solos: <code>{propietario}</code> <code>{mediador}</code> <code>{tipo}</code> <code>{operacion}</code> <code>{Operacion}</code> <code>{domicilio}</code> <code>{cuenta_predial}</code> <code>{clave_catastral}</code> <code>{precio}</code> <code>{comision}</code> <code>{plazo}</code> <code>{momento_comision}</code> <code>{base_comision}</code> <code>{forma_pago}</code> <code>{penalizacion}</code> <code>{ciudad_firma}</code> <code>{dia}</code> <code>{mes}</code> <code>{anio}</code>. <b>**texto**</b> va en negritas.</small></div>',
      ],
      onMount: (m) => { m.querySelector('.modal').style.width = 'min(860px, 100%)'; },
      onSubmit: (d) => {
        if (!d.texto.trim()) { C.toast('El machote no puede quedar vacío', 'err'); return false; }
        s.contratoExclusiva = d.texto.trim() === C.CONTRATO_EXCLUSIVA.trim() ? '' : d.texto;
        C.save(); C.render(); C.toast('Machote guardado');
      },
    }));
    C.on(root, 'click', '[data-contrato-reset]', async () => {
      if (!(await C.confirm('¿Volver al machote original del contrato? Se pierden tus cambios al texto.', { ok: 'Restaurar', danger: false }))) return;
      s.contratoExclusiva = ''; C.save(); C.render(); C.toast('Machote original restaurado');
    });

    /* ---------- Machote de la promesa de compraventa ---------- */
    C.on(root, 'click', '[data-promesa-editar]', () => C.formModal({
      title: 'Machote de la promesa de compraventa', submit: 'Guardar machote',
      fields: [
        { name: 'texto', label: 'Texto del contrato', type: 'textarea', rows: 20, value: promesaPropia ? s.promesaCompraventa : C.PROMESA_COMPRAVENTA, full: true },
        '<div class="field full"><small>Lo que va entre llaves, como <code>{vendedor}</code> o <code>{precio}</code>, se llena solo: no lo borres. Un renglón que empieza con <code>{?credito}</code> o <code>{?con_gravamen}</code> solo sale en ese caso. <b>**texto**</b> va en negritas.</small></div>',
      ],
      onMount: (m) => { m.querySelector('.modal').style.width = 'min(900px, 100%)'; },
      onSubmit: (d) => {
        if (!d.texto.trim()) { C.toast('El machote no puede quedar vacío', 'err'); return false; }
        s.promesaCompraventa = d.texto.trim() === C.PROMESA_COMPRAVENTA.trim() ? '' : d.texto;
        C.save(); C.render(); C.toast('Machote guardado');
      },
    }));
    C.on(root, 'click', '[data-promesa-reset]', async () => {
      if (!(await C.confirm('¿Volver al machote original de la promesa? Se pierden tus cambios al texto.', { ok: 'Restaurar', danger: false }))) return;
      s.promesaCompraventa = ''; C.save(); C.render(); C.toast('Machote original restaurado');
    });

    /* ---------- Comisión mercantil (solo la cuenta master, js/comision.js) ---------- */
    if (C.comisionEventos) C.comisionEventos(root);

    /* ---------- Machote del recibo de apartado ---------- */
    C.on(root, 'click', '[data-recibo-editar]', () => {
      const tels = s.telefonosAsesores || {};
      const otros = C.equipo().filter((e) => e.rol !== 'admin');
      const ej = { asesor: C.miNombre(), telefono_asesor: C.tel(s.telefono) || '33 1234 5678', fecha: C.toDate(C.hoy()).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }), monto: C.money2(50000), monto_letras: C.numeroALetras(50000), cliente: 'Laura Gómez Pérez', direccion: 'Av. Ejemplo 123, Col. Centro, Zapopan, Jalisco', precio: C.money2(2450000), propiedad: 'Casa Carrara', folio: 'A-0001', credito: 'INFONAVIT' };
      C.formModal({
        title: 'Machote del recibo de apartado',
        submit: 'Guardar machote',
        fields: [
          { name: 'texto', label: 'Texto del recibo', type: 'textarea', rows: 14, value: C.reciboApartado(), full: true },
          `<div class="field full"><small>Datos que se llenan solos: ${Object.entries(C.DATOS_RECIBO).map(([k, v]) => `<code>{${k}}</code> ${C.esc(v)}`).join(' · ')}.<br><b>**texto**</b> va en negritas, una línea que empieza con <b># </b> es el título y las que empiezan con <b>1. 2. 3.</b> se acomodan como lista.</small></div>`,
          ...(otros.length ? ['<div class="form-section">Teléfono de cada asesor (para el recibo)</div>', ...otros.map((e) => ({ name: 'tel_' + e.user_id, label: e.nombre, type: 'tel', value: tels[e.user_id] || '', placeholder: '33 1234 5678' }))] : []),
          `<div class="field full"><label>Vista previa (con datos de ejemplo)</label><iframe title="Vista previa" data-recibo-vista style="width:100%;height:420px;border:1px solid var(--line);border-radius:8px;background:#fff"></iframe></div>`,
        ],
        onMount: (m) => {
          m.querySelector('.modal').style.width = 'min(860px, 100%)';
          const ta = m.querySelector('textarea[name=texto]');
          const vista = m.querySelector('[data-recibo-vista]');
          let t;
          const pintar = () => { vista.srcdoc = C.htmlRecibo(C.llenarRecibo(ta.value, ej)); };
          ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(pintar, 350); });
          pintar();
        },
        onSubmit: (d) => {
          if (!d.texto.trim()) { C.toast('El machote no puede quedar vacío', 'err'); return false; }
          s.reciboApartado = d.texto.trim() === C.RECIBO_APARTADO.trim() ? '' : d.texto;
          const nuevos = Object.assign({}, tels);
          for (const e of otros) { const v = String(d['tel_' + e.user_id] || '').replace(/\D/g, ''); if (v) nuevos[e.user_id] = v; else delete nuevos[e.user_id]; }
          s.telefonosAsesores = nuevos;
          C.save(); C.render(); C.toast('Machote guardado');
        },
      });
    });
    C.on(root, 'click', '[data-recibo-reset]', async () => {
      if (!(await C.confirm('¿Volver al machote original del recibo de apartado? Se pierden tus cambios al texto.'))) return;
      s.reciboApartado = ''; C.save(); C.render(); C.toast('Machote original restaurado');
    });

    /* ---------- Plantillas de WhatsApp ---------- */
    const guardarPlantillas = (lista) => { s.plantillasWA = lista; C.save(); C.render(); };
    const plantillaForm = (i) => {
      const pl = i == null ? {} : C.plantillasWA()[i];
      C.formModal({
        title: i == null ? 'Nueva plantilla' : 'Editar plantilla',
        fields: [
          { name: 'nombre', label: 'Nombre', value: pl.nombre, required: true, full: true, placeholder: 'Ej. Recordatorio de pago' },
          { name: 'texto', label: 'Mensaje', type: 'textarea', rows: 7, value: pl.texto, full: true,
            hint: 'Puedes usar: ' + Object.keys(C.VARIABLES_WA).map((k) => `{${k}}`).join(' ') + '. Lo que pongas entre [corchetes] solo aparece si hay datos.' },
          `<div class="field full"><label>Vista previa</label><div class="small" data-pl-vista style="white-space:pre-wrap;background:var(--bg);border-radius:8px;padding:10px"></div></div>`,
        ],
        onMount: (m) => {
          const ej = { nombre: 'Laura', nombre_completo: 'Laura Gómez', asesor: C.miNombre(), empresa: C.empresa(), propiedad: 'Casa Puerta Norte', precio: '$4,250,000', zona: 'Puerta Norte', ficha: '🏡 *Casa Puerta Norte* …', cita: 'el jueves 11 de diciembre a las 11:00 en Casa Puerta Norte', credito: 'INFONAVIT', telefono: C.tel(C.telOficina()) };
          const ta = m.querySelector('textarea'); const vista = m.querySelector('[data-pl-vista]');
          const pintar = () => { vista.textContent = C.llenarPlantilla(ta.value, ej).texto || '—'; };
          ta.addEventListener('input', pintar); pintar();
        },
        onSubmit: (d) => {
          if (!d.texto.trim()) { C.toast('Escribe el mensaje', 'err'); return false; }
          const lista = C.plantillasWA().map((x) => Object.assign({}, x));
          if (i == null) lista.push({ id: C.uid('pl'), nombre: d.nombre.trim(), texto: d.texto.trim() });
          else Object.assign(lista[i], { nombre: d.nombre.trim(), texto: d.texto.trim() });
          guardarPlantillas(lista);
          C.toast('Plantilla guardada');
        },
      });
    };
    C.on(root, 'click', '[data-pl-nueva]', () => plantillaForm(null));
    C.on(root, 'click', '[data-pl-editar]', (e, t) => plantillaForm(Number(t.dataset.plEditar)));
    C.on(root, 'click', '[data-pl-borrar]', async (e, t) => {
      const i = Number(t.dataset.plBorrar);
      if (!(await C.confirm(`¿Eliminar la plantilla «${C.plantillasWA()[i].nombre}»?`))) return;
      guardarPlantillas(C.plantillasWA().filter((x, j) => j !== i));
    });
    C.on(root, 'click', '[data-pl-reset]', async (e) => {
      e.preventDefault();
      if (!(await C.confirm('¿Volver a las plantillas originales? Se pierden tus cambios.', { ok: 'Restaurar', danger: false }))) return;
      delete s.plantillasWA; C.save(); C.render();
    });

    /* ---------- Meta (Facebook / Instagram) ---------- */
    const cargando = async (btn, fn) => {
      const txt = btn.innerHTML; btn.disabled = true; btn.textContent = 'Un momento…';
      try { return await fn(); } catch (err) { C.toast(err.message, 'err'); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = txt; } }
    };
    const reglaMeta = (id, nombre, cambios) => {
      s.metaPaginas = Object.assign({}, s.metaPaginas);
      s.metaPaginas[id] = Object.assign({ nombre, activa: false, asesor: null }, s.metaPaginas[id], { nombre }, cambios);
      C.save();
    };

    /* ---------- Conexiones propias del cliente del CRM (Meta y Google) ---------- */
    const pintarMetaCliente = async () => {
      const caja = root.querySelector('[data-meta-cliente]');
      if (!caja) return;
      let r;
      try { r = await C.nube.meta('cliente_estado'); } catch (err) { caja.innerHTML = `<p class="err">${C.esc(err.message)}</p>`; return; }
      if (!caja.isConnected) return;
      const guia = '<a class="btn btn-ghost" href="guia-conexiones.html#meta" target="_blank" rel="noopener">Ver la guía</a>';
      if (!r.conectado) {
        caja.innerHTML = `<p>Conecta <b>tu propia</b> cuenta de Meta para que los formularios de tus anuncios de Facebook e Instagram lleguen solos a tu CRM y veas tu gasto en <b>Publicidad</b>. Lo haces tú en unos 15 minutos con la guía; nadie más recibe acceso a tus cuentas.</p>
          <div class="row wrap">${guia}<button class="btn btn-primary" data-meta-token>${C.icon('key', 15)}Pegar mi token</button></div>`;
        return;
      }
      const reglas = s.metaPaginas || {};
      const variosAsesores = C.equipo().length > 1;
      caja.innerHTML = `<p>${C.badge('Conectado', '#16a34a', true)} con <b>${C.esc(r.nombre || 'tu usuario del sistema')}</b> · ${r.revisado ? `revisado ${C.esc(C.hace(r.revisado))}` : 'la primera revisión será en unos minutos'}. Los leads nuevos se revisan cada 5 minutos.</p>
        ${r.error ? `<p style="color:var(--warn)">${C.icon('alert', 14)} ${C.esc(r.error)}</p>` : ''}
        <div><b>Páginas</b> ${(r.paginas || []).length ? '' : '<span class="muted">· ninguna (los leads no llegarán)</span>'}</div>
        ${(r.paginas || []).map((p) => { const g = reglas[p.id] || {}; return `<div class="meta-row" data-pid="${C.esc(p.id)}" data-nombre="${C.esc(p.nombre)}"><div class="main-txt"><b>${C.esc(p.nombre)}</b><label class="small" style="display:flex;gap:6px;align-items:center;margin-top:2px"><input type="checkbox" data-meta-activa${g.activa === false ? '' : ' checked'}> Recibir sus leads</label></div>
          ${variosAsesores ? `<select data-meta-asesor aria-label="A quién van sus leads">${C.optsAsesores().map((o) => `<option value="${C.esc(o.value)}"${(g.asesor || '') === o.value ? ' selected' : ''}>${C.esc(o.value ? o.label : 'Sin asignar (tú los asignas)')}</option>`).join('')}</select>` : ''}</div>`; }).join('')}
        <div><b>Cuentas publicitarias</b> ${(r.cuentas || []).length ? '· ' + r.cuentas.map((c) => C.esc(c.nombre || c.id)).join(', ') : '<span class="muted">· ninguna (no verás tu gasto)</span>'}</div>
        <div class="row wrap"><button class="btn" data-meta-atrasados>Traer leads atrasados</button><button class="btn btn-ghost" data-meta-token>Cambiar token</button>${guia}<button class="btn btn-ghost btn-text-danger" data-meta-quitar>Desconectar</button></div>`;
    };
    if (admin && cliente && C.nube) pintarMetaCliente();
    C.on(root, 'change', '[data-meta-cliente] [data-meta-activa], [data-meta-cliente] [data-meta-asesor]', (e, el) => {
      const row = el.closest('[data-pid]');
      const sel = row.querySelector('[data-meta-asesor]');
      reglaMeta(row.dataset.pid, row.dataset.nombre, { activa: row.querySelector('[data-meta-activa]').checked, asesor: sel ? sel.value || null : null });
      C.toast('Guardado');
    });
    C.on(root, 'click', '[data-meta-token]', () => C.formModal({
      title: 'Conectar mi Meta', submit: 'Conectar',
      fields: [
        '<p class="small full" style="margin:0">Pega aquí el <b>token de tu usuario del sistema</b> (paso 5 de la <a href="guia-conexiones.html#meta" target="_blank" rel="noopener">guía</a>). Es un texto largo que empieza con <code>EAA</code>. Se guarda protegido: nadie lo puede ver, ni tú después.</p>',
        { name: 'token', label: 'Token', type: 'textarea', rows: 4, required: true, full: true },
      ],
      onSubmit: (d, form) => {
        const btn = form.querySelector('[type=submit]');
        cargando(btn, async () => {
          const r = await C.nube.meta('cliente_conectar', { token: d.token });
          C.closeModal();
          (r.paginas || []).forEach((p) => { if (!(s.metaPaginas || {})[p.id]) reglaMeta(p.id, p.nombre, { activa: true }); });
          C.toast(`Conectado: ${r.paginas.length} ${r.paginas.length === 1 ? 'página' : 'páginas'} y ${r.cuentas.length} ${r.cuentas.length === 1 ? 'cuenta publicitaria' : 'cuentas publicitarias'}.`);
          if ((r.avisos || []).length) C.modal({ title: 'Conectado, con avisos', size: 'sm', body: `<p class="small">La conexión quedó guardada, pero revisa esto:</p><ul class="small">${r.avisos.map((a) => `<li>${C.esc(a)}</li>`).join('')}</ul><p class="small muted">La guía explica cada caso.</p>`, footer: '<button class="btn btn-primary" data-close>Entendido</button>' });
          C.render();
        });
        return false;
      },
    }));
    C.on(root, 'click', '[data-meta-quitar]', async (e, btn) => {
      if (!(await C.confirm('¿Desconectar tu Meta? Dejarán de llegar los leads de tus formularios y no se actualizará tu gasto. Lo que ya está en el CRM no se borra.', { ok: 'Desconectar' }))) return;
      cargando(btn, async () => { await C.nube.meta('cliente_desconectar'); C.toast('Meta desconectado'); C.render(); });
    });
    C.on(root, 'click', '[data-meta-atrasados]', () => C.formModal({
      title: 'Traer leads atrasados', submit: 'Traer leads',
      fields: [
        { name: 'dias', label: 'De los últimos', type: 'select', options: [{ value: 2, label: '2 días' }, { value: 7, label: '7 días' }, { value: 30, label: '30 días' }, { value: 90, label: '90 días' }], value: 7, full: true },
        '<p class="small muted full" style="margin:0">Los que ya están en el CRM no se duplican.</p>',
      ],
      onSubmit: (d, form) => {
        const btn = form.querySelector('[type=submit]');
        cargando(btn, async () => {
          const r = await C.nube.meta('cliente_sincronizar', { dias: d.dias });
          C.closeModal();
          C.toast(`${r.nuevo} ${r.nuevo === 1 ? 'lead nuevo' : 'leads nuevos'}${r.actualizado ? ` · ${r.actualizado} ya estaban (se anotó en su historial)` : ''}${r.error ? ` · ${r.error} con error` : ''}`);
          await C.nube.recargar();
        });
        return false;
      },
    }));
    // Google Ads: su clave, la dirección para sus formularios y el script de gasto.
    const scriptGoogle = (clave) => [
      '// CRM - Manda al CRM el gasto de cada campana de Google Ads, por dia.',
      '// Programalo "Diario" en Google Ads > Herramientas > Acciones masivas > Secuencias de comandos.',
      '// No lo compartas: la CLAVE permite escribir el gasto en tu CRM.',
      `var URL_CRM = '${C.nube.url}/functions/v1/publicidad';`,
      `var CLAVE = '${clave}';`,
      '',
      'function main() {',
      '  var cuenta = AdsApp.currentAccount();',
      '  var tz = cuenta.getTimeZone();',
      "  var fecha = function (d) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); };",
      '  var hoy = new Date();',
      '  var desde = new Date(hoy.getTime() - 730 * 86400000); // ultimos 2 anos',
      '  var campanas = {};',
      "  var todas = AdsApp.search('SELECT campaign.id, campaign.name, campaign.status FROM campaign');",
      '  while (todas.hasNext()) {',
      '    var c = todas.next().campaign;',
      '    campanas[c.id] = { id: String(c.id), nombre: c.name, estado: c.status };',
      '  }',
      '  var filas = [];',
      "  var gasto = AdsApp.search('SELECT campaign.id, segments.date, metrics.cost_micros FROM campaign ' +",
      `    'WHERE segments.date BETWEEN "' + fecha(desde) + '" AND "' + fecha(hoy) + '" AND metrics.cost_micros > 0');`,
      '  while (gasto.hasNext()) {',
      '    var r = gasto.next();',
      '    filas.push({ campana_id: String(r.campaign.id), dia: r.segments.date, gasto: Number(r.metrics.costMicros) / 1000000 });',
      '  }',
      '  var lista = [];',
      '  for (var id in campanas) lista.push(campanas[id]);',
      '  var resp = UrlFetchApp.fetch(URL_CRM, {',
      "    method: 'post', contentType: 'application/json', headers: { 'x-clave': CLAVE },",
      "    payload: JSON.stringify({ accion: 'google', cuenta: cuenta.getCustomerId(), nombre_cuenta: cuenta.getName(), campanas: lista, dias: filas }),",
      '    muteHttpExceptions: true,',
      '  });',
      "  Logger.log('CRM respondio ' + resp.getResponseCode() + ': ' + resp.getContentText());",
      '}',
    ].join('\n');
    const pintarGoogle = (clave) => {
      const caja = root.querySelector('[data-google-datos]');
      if (!caja) return;
      const urlLeads = `${C.nube.url}/functions/v1/google-leads`;
      caja.hidden = false;
      caja.innerHTML = `<div><div class="k">1 · Formularios de tus anuncios (URL del webhook)</div><div class="row" style="gap:6px"><code class="truncate" style="flex:1">${C.esc(urlLeads)}</code><button class="btn btn-sm" data-copiar="${C.esc(urlLeads)}">Copiar</button></div></div>
        <div><div class="k">2 · Clave (en Google se llama “Clave”)</div><div class="row" style="gap:6px"><code class="truncate" style="flex:1">${C.esc(clave)}</code><button class="btn btn-sm" data-copiar="${C.esc(clave)}">Copiar</button></div></div>
        <div><div class="k">3 · Script para ver tu gasto en Publicidad</div><div class="row wrap" style="gap:6px"><button class="btn btn-sm" data-copiar-script>Copiar script</button><button class="btn btn-sm btn-ghost btn-text-danger" data-google-nueva>Cambiar mi clave</button></div></div>
        <p class="muted" style="margin:0">No compartas tu clave. Si crees que alguien más la tiene, cámbiala y ponla de nuevo en Google.</p>`;
      caja.dataset.clave = clave;
    };
    C.on(root, 'click', '[data-google-clave]', (e, btn) => cargando(btn, async () => { pintarGoogle((await C.nube.publicidad('cliente_google')).clave); btn.hidden = true; }));
    C.on(root, 'click', '[data-google-nueva]', async (e, btn) => {
      if (!(await C.confirm('¿Cambiar tu clave de Google? La anterior deja de funcionar: tendrás que ponerla de nuevo en tus formularios y en el script.', { ok: 'Cambiar clave' }))) return;
      cargando(btn, async () => { pintarGoogle((await C.nube.publicidad('cliente_google', { nueva: true })).clave); C.toast('Clave nueva lista'); });
    });
    C.on(root, 'click', '[data-copiar]', (e, b) => { C.copiar(b.dataset.copiar); C.toast('Copiado'); });
    C.on(root, 'click', '[data-copiar-script]', () => { const k = root.querySelector('[data-google-datos]').dataset.clave; C.copiar(scriptGoogle(k)); C.toast('Script copiado: pégalo en Google Ads'); });
    C.on(root, 'click', '[data-meta-estado]', (e, btn) => cargando(btn, async () => {
      const r = await C.nube.meta('estado');
      if (!r.configurado) {
        C.modal({ title: 'Conexión con Meta', size: 'sm', body: `<p>Falta terminar la configuración en Meta (la app y su llave). Pídele a Claude que te guíe; toma unos minutos.</p><p class="small muted">Falta: ${C.esc(r.falta.join(', '))}</p>`, footer: '<button class="btn btn-primary" data-close>Entendido</button>' });
        return;
      }
      const fila = (p) => {
        const regla = (s.metaPaginas || {})[p.id] || {};
        return `<div class="meta-row" data-pid="${C.esc(p.id)}" data-nombre="${C.esc(p.nombre)}"><div class="main-txt"><b>${C.esc(p.nombre)}</b><div class="small ${p.suscrita ? '' : 'muted'}">${p.suscrita ? '● Conectada: sus leads entran solos' : 'No conectada'}</div></div>
          ${C.equipo().length > 1 ? `<select data-meta-asesor aria-label="A quién van sus leads">${C.optsAsesores().map((o) => `<option value="${C.esc(o.value)}"${(regla.asesor || '') === o.value ? ' selected' : ''}>${C.esc(o.value ? o.label : 'Sin asignar (tú asignas)')}</option>`).join('')}</select>` : ''}
          <button class="btn btn-sm ${p.suscrita ? 'btn-ghost' : 'btn-primary'}" data-meta-toggle="${p.suscrita ? 'desconectar' : 'conectar'}">${p.suscrita ? 'Desconectar' : 'Conectar'}</button></div>`;
      };
      const m = C.modal({
        title: 'Páginas de Facebook', body: r.paginas.length ? `<p class="small muted" style="margin-top:0">Conecta las páginas cuyos formularios deben llegar al CRM${C.equipo().length > 1 ? ' y elige a quién se asignan sus leads' : ''}.</p><div data-meta-lista>${r.paginas.map(fila).join('')}</div>`
          : '<p>El usuario del sistema de Meta no tiene acceso a ninguna página. Agrégale tus páginas en la configuración del negocio.</p>',
        footer: '<button class="btn btn-primary" data-close>Listo</button>',
      });
      C.on(m, 'change', '[data-meta-asesor]', (ev, sel) => {
        const row = sel.closest('[data-pid]');
        reglaMeta(row.dataset.pid, row.dataset.nombre, { asesor: sel.value || null, activa: ((s.metaPaginas || {})[row.dataset.pid] || {}).activa ?? row.querySelector('[data-meta-toggle]').dataset.metaToggle === 'desconectar' });
        C.toast('Guardado');
      });
      C.on(m, 'click', '[data-meta-toggle]', (ev, b) => cargando(b, async () => {
        const row = b.closest('[data-pid]');
        const conectar = b.dataset.metaToggle === 'conectar';
        await C.nube.meta(conectar ? 'conectar' : 'desconectar', { pagina_id: row.dataset.pid });
        const sel = row.querySelector('[data-meta-asesor]');
        reglaMeta(row.dataset.pid, row.dataset.nombre, { activa: conectar, asesor: sel ? sel.value || null : null });
        row.outerHTML = fila({ id: row.dataset.pid, nombre: row.dataset.nombre, suscrita: conectar });
        C.toast(conectar ? 'Página conectada. Sus nuevos leads entrarán solos.' : 'Página desconectada');
        C.render();
      }));
    }));
    C.on(root, 'click', '[data-meta-sync]', () => C.formModal({
      title: 'Traer leads atrasados',
      submit: 'Traer leads',
      fields: [
        { name: 'dias', label: 'De los últimos', type: 'select', options: [{ value: 2, label: '2 días' }, { value: 7, label: '7 días' }, { value: 30, label: '30 días' }, { value: 90, label: '90 días (lo más que guarda Meta)' }], value: 7, full: true },
        '<p class="small muted full" style="margin:0">Los que ya están en el CRM no se duplican: si el teléfono ya existe, se anota en el historial de ese cliente.</p>',
      ],
      onSubmit: (d, form) => {
        const b = form.querySelector('[type=submit]');
        cargando(b, async () => {
          const r = await C.nube.meta('sincronizar', { dias: Number(d.dias) });
          C.closeModal();
          if (C.nube.recargar) await C.nube.recargar();
          C.toast(`${r.nuevo} nuevos${r.actualizado ? `, ${r.actualizado} ya existían (se anotó en su historial)` : ''}${r.repetido ? `, ${r.repetido} ya estaban` : ''}${r.error ? `, ${r.error} con error` : ''}.`);
        });
        return false;
      },
    }));

    /* ---------- TikTok Ads (solo Hernández) ---------- */
    const pintarTiktok = async (dato) => {
      const caja = root.querySelector('[data-tiktok]');
      if (!caja) return;
      let r = dato;
      if (!r) { try { r = await C.nube.tiktok('estado'); } catch (err) { caja.innerHTML = `<p class="muted">No se pudo revisar la conexión con TikTok: ${C.esc(err.message)}</p>`; return; } }
      if (!caja.isConnected) return;
      const aviso = r.error ? `<p style="color:var(--warn)">${C.icon('alert', 14)} ${C.esc(r.error)}</p>` : '';
      if (!r.conectado) {
        caja.innerHTML = r.falta ? `<p>Falta guardar la clave de la app de TikTok en Supabase (<b>${C.esc(r.falta)}</b>).</p>`
          : `<p>Conecta tu cuenta publicitaria para que los formularios de tus anuncios de TikTok lleguen solos al CRM y veas su gasto en <b>Publicidad</b>.</p>${aviso}
            <div class="row wrap"><button class="btn btn-primary" data-tiktok-conectar>Conectar TikTok</button></div>`;
        return;
      }
      const todas = (r.cuentas || []).every((c) => c.leads);
      const leads = C.db.leads.filter((l) => l.tiktok).length;
      caja.innerHTML = `${(r.cuentas || []).map((c) => `<div class="meta-row"><div class="main-txt"><b>${C.esc(c.nombre)}</b><div class="small muted">${c.leads ? 'Sus leads entran solos' : 'Sus leads todavía no llegan'}</div></div>${C.badge(c.leads ? 'Conectada' : 'Incompleta', c.leads ? '#16a34a' : '#d97706')}</div>`).join('')}
        ${aviso}
        ${C.equipo().length > 1 ? `<div class="field"><label for="tk-asesor">Sus leads van a</label><select id="tk-asesor" data-tiktok-asesor>${C.optsAsesores(false).map((o) => `<option value="${C.esc(o.value)}"${r.asesor === o.value ? ' selected' : ''}>${C.esc(o.label)}</option>`).join('')}</select></div>` : ''}
        <div class="small muted">${leads} ${leads === 1 ? 'lead llegó' : 'leads llegaron'} de TikTok</div>
        <div class="row wrap" style="gap:8px">${todas ? '<button class="btn btn-sm" data-tiktok-prueba>Mandar lead de prueba</button>' : '<button class="btn btn-sm btn-primary" data-tiktok-suscribir>Activar sus leads</button>'}<button class="btn btn-sm btn-ghost" data-tiktok-conectar>Volver a conectar</button></div>`;
    };
    if (C.esDueno()) pintarTiktok();
    C.on(root, 'click', '[data-tiktok-conectar]', (e, btn) => cargando(btn, async () => { location.href = (await C.nube.tiktok('conectar')).url; }));
    C.on(root, 'click', '[data-tiktok-suscribir]', (e, btn) => cargando(btn, async () => { pintarTiktok(await C.nube.tiktok('suscribir')); C.toast('Listo: los leads de TikTok entrarán solos'); }));
    C.on(root, 'change', '[data-tiktok-asesor]', (e, sel) => { s.tiktokLeads = { asesor: sel.value }; C.save(); C.toast('Guardado'); });
    C.on(root, 'click', '[data-tiktok-prueba]', () => C.formModal({
      title: 'Lead de prueba de TikTok', submit: 'Mandar prueba',
      fields: [
        { name: 'formulario', label: 'ID del formulario', required: true, full: true },
        '<p class="small muted full" style="margin:0">Es el número del formulario instantáneo en TikTok Ads Manager. TikTok inventa un contacto y lo manda como si fuera real; después lo puedes borrar.</p>',
      ],
      onSubmit: (d, form) => {
        cargando(form.querySelector('[type=submit]'), async () => {
          await C.nube.tiktok('prueba', { formulario: String(d.formulario).trim() });
          C.closeModal();
          C.toast('Prueba enviada: el lead debe aparecer en unos segundos');
        });
        return false;
      },
    }));

    /* ---------- Equipo (solo administrador) ---------- */
    const ocupado = async (btn, fn) => { if (btn) btn.disabled = true; try { await fn(); } catch (err) { C.toast(err.message || 'Algo salió mal', 'err'); } finally { if (btn) btn.disabled = false; } };
    const pasarLeads = (de, a) => {
      const ls = C.db.leads.filter((l) => l.asesor === de);
      ls.forEach((l) => { l.asesor = a || null; l.actividades.unshift({ id: C.uid('a'), tipo: 'nota', texto: `Asignado a ${C.nombreAsesor(a)}`, fecha: new Date().toISOString() }); });
      if (ls.length) C.save();
      return ls.length;
    };
    C.on(root, 'click', '[data-alta]', () => C.formModal({
      title: 'Agregar asesor', submit: 'Crear cuenta',
      fields: [
        { name: 'nombre', label: 'Nombre completo', required: true, full: true },
        { name: 'email', label: 'Correo', type: 'email', required: true, full: true },
        { name: 'celular', label: 'Celular (opcional)', type: 'tel', full: true, hint: 'Con él también puede iniciar sesión, en lugar del correo.' },
        { name: 'password', label: 'Contraseña inicial (mínimo 8)', type: 'password', required: true, full: true, hint: 'Dásela al asesor; la puede cambiar en Ajustes › Tu cuenta.' },
        '<p class="small muted full">Será <b>asesor</b>: verá solo los leads que le asignes y los que él capture.</p>',
      ],
      onSubmit: (d, f) => {
        if (d.password.length < 8) { C.toast('La contraseña debe tener al menos 8 caracteres', 'err'); return false; }
        ocupado(f.querySelector('[type=submit]'), async () => {
          await C.nube.admin('crear', d);
          C.closeModal();
          await C.nube.cargarEquipo();
          C.toast(`${d.nombre} ya puede entrar con ${d.email}`);
        });
        return false;
      },
    }));
    C.on(root, 'click', '[data-celular]', (e, t) => {
      const m = C.equipo().find((x) => x.user_id === t.dataset.celular);
      C.formModal({
        title: `Celular de ${m.nombre}`, submit: 'Guardar',
        fields: [
          { name: 'celular', label: 'Celular a 10 dígitos', type: 'tel', value: m.celular || '', full: true, hint: 'Con este número y su contraseña puede iniciar sesión. Déjalo vacío para quitarlo.' },
          '<p class="small muted full">Cada celular solo puede ser de una cuenta.</p>',
        ],
        onSubmit: (d, f) => {
          const cel = C.digits(C.telLimpio(d.celular || '')).slice(-10);
          if (d.celular && cel.length !== 10) { C.toast('El celular debe tener 10 dígitos', 'err'); return false; }
          ocupado(f.querySelector('[type=submit]'), async () => {
            await C.nube.admin('celular', { user_id: m.user_id, celular: cel });
            C.closeModal();
            await C.nube.cargarEquipo();
            C.toast(cel ? `${m.nombre} ya puede entrar con ${C.tel(cel)}` : `Se quitó el celular de ${m.nombre}`);
          });
          return false;
        },
      });
    });
    C.on(root, 'click', '[data-pass]', (e, t) => {
      const m = C.equipo().find((x) => x.user_id === t.dataset.pass);
      C.formModal({
        title: `Nueva contraseña para ${m.nombre}`, submit: 'Guardar',
        fields: [{ name: 'password', label: 'Contraseña nueva (mínimo 8)', type: 'password', required: true, full: true }],
        onSubmit: (d, f) => {
          if (d.password.length < 8) { C.toast('Usa al menos 8 caracteres', 'err'); return false; }
          ocupado(f.querySelector('[type=submit]'), async () => {
            await C.nube.admin('contrasena', { user_id: m.user_id, password: d.password });
            C.closeModal();
            C.toast(`Contraseña de ${m.nombre} actualizada`);
          });
          return false;
        },
      });
    });
    C.on(root, 'click', '[data-baja]', (e, t) => {
      const m = C.equipo().find((x) => x.user_id === t.dataset.baja);
      const n = C.db.leads.filter((l) => l.asesor === m.user_id).length;
      C.formModal({
        title: `Desactivar a ${m.nombre}`, submit: 'Desactivar',
        fields: [
          `<p class="small full">${C.esc(m.nombre)} ya no podrá entrar al CRM. Su historial se conserva y puedes reactivarlo después.</p>`,
          ...(n ? [{ name: 'a', label: `Pasar sus ${n} leads (con citas, tareas y expedientes) a`, type: 'select', options: C.optsAsesores().filter((o) => o.value !== m.user_id), value: C.miId(), full: true }] : []),
        ],
        onSubmit: (d, f) => {
          ocupado(f.querySelector('[type=submit]'), async () => {
            if (n) { pasarLeads(m.user_id, d.a); await C.nube.guardarYa(); }
            await C.nube.admin('desactivar', { user_id: m.user_id });
            C.closeModal();
            await C.nube.cargarEquipo();
            C.toast(`${m.nombre} quedó desactivado`);
          });
          return false;
        },
      });
    });
    C.on(root, 'click', '[data-inactivos]', (e, t) => {
      e.preventDefault();
      ocupado(t, async () => {
        const { inactivos } = await C.nube.admin('inactivos');
        const lista = inactivos;
        const m = C.modal({
          title: 'Cuentas desactivadas',
          body: lista.length ? lista.map((u) => {
            const n = C.db.leads.filter((l) => l.asesor === u.user_id).length;
            return `<div class="team-row">${C.avatar(u.nombre)}<div class="main-txt"><b class="truncate">${C.esc(u.nombre)}</b><span class="truncate">${C.esc(u.email || '')} · ${n} leads</span></div>
              ${n ? `<button class="btn btn-sm" data-pasar="${u.user_id}">Pasar sus leads</button>` : ''}<button class="btn btn-sm btn-primary" data-reactivar="${u.user_id}">Reactivar</button></div>`;
          }).join('') : C.empty('users', 'No hay cuentas desactivadas'),
          footer: '<button class="btn btn-primary" data-close>Cerrar</button>',
        });
        C.on(m, 'click', '[data-reactivar]', (ev, b) => ocupado(b, async () => {
          const u = lista.find((x) => x.user_id === b.dataset.reactivar);
          await C.nube.admin('reactivar', { user_id: u.user_id, nombre: u.nombre });
          C.closeModal();
          await C.nube.recargar();
          C.toast(`${u.nombre} puede volver a entrar`);
        }));
        C.on(m, 'click', '[data-pasar]', (ev, b) => {
          const u = lista.find((x) => x.user_id === b.dataset.pasar);
          C.closeModal();
          C.formModal({
            title: `Pasar los leads de ${u.nombre}`, submit: 'Pasar leads',
            fields: [{ name: 'a', label: 'Pasarlos a', type: 'select', options: C.optsAsesores(), value: C.miId(), full: true }],
            onSubmit: (d) => { const k = pasarLeads(u.user_id, d.a); C.refresh(); C.toast(`${k} leads ahora son de ${C.nombreAsesor(d.a)}`); },
          });
        });
      });
    });
    C.on(root, 'click', '[data-cambiar-pass]', () => C.formModal({
      title: 'Cambiar contraseña', submit: 'Guardar',
      fields: [{ name: 'p1', label: 'Contraseña nueva (mínimo 8 caracteres)', type: 'password', required: true, full: true }, { name: 'p2', label: 'Repítela', type: 'password', required: true, full: true }],
      onSubmit: (d) => {
        if (d.p1.length < 8) { C.toast('Usa al menos 8 caracteres', 'err'); return false; }
        if (d.p1 !== d.p2) { C.toast('Las contraseñas no coinciden', 'err'); return false; }
        C.nube.sb.auth.updateUser({ password: d.p1 }).then(({ error }) => C.toast(error ? 'No se pudo cambiar la contraseña' : 'Contraseña actualizada', error ? 'err' : 'ok'));
      },
    }));
    C.on(root, 'click', '[data-demo]', async () => {
      if (!(await C.confirm('Se reemplazan los datos actuales por los de ejemplo.', { ok: 'Cargar ejemplo' }))) return;
      C.resetDemo();
      C.go('inicio');
    });
  };
})(window.CRM);
