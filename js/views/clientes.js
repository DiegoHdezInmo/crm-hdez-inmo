/* Clientes del CRM (solo la cuenta master).
   Cada inmobiliaria o asesor que compra el CRM tiene su propio espacio: sus leads, propiedades y equipo
   nunca se mezclan con los de Hernández Inmobiliaria. Aquí solo se ven nombres, plan y usuarios, nunca sus clientes.
   Planes: Individual (1 usuario) e Inmobiliaria (el líder + 5 asesores). Ver supabase/fase4-espacios.sql. */
(function (C) {
  const PLANES = { individual: { nombre: 'Individual', usuarios: 1 }, inmobiliaria: { nombre: 'Inmobiliaria', usuarios: 6 } };
  let lista = null, error = '';

  const cargar = async () => {
    const { data, error: e } = await C.nube.sb.rpc('espacios_resumen');
    if (e) throw e;
    lista = data || [];
  };
  const ocupado = async (btn, fn) => {
    if (btn) btn.disabled = true;
    try { await fn(); } catch (err) { C.toast((err && err.message) || 'Algo salió mal', 'err'); } finally { if (btn) btn.disabled = false; }
  };
  const recargar = async () => { await cargar(); C.render(); };

  C.views.clientes = (el) => {
    if (!C.esDueno()) { C.mount(el, C.empty('alert', 'Solo la cuenta master ve esta sección.')); return; }
    if (lista == null) {
      C.mount(el, `<div class="card"><div class="card-body">${error ? `<p class="err">${C.esc(error)}</p>` : '<p class="muted"><span class="spinner"></span> Cargando clientes…</p>'}</div></div>`);
      if (!error) cargar().then(() => C.render()).catch((e) => { error = /espacios_resumen/.test(e.message || '') ? 'Falta aplicar el cambio de espacios en la base de datos (supabase/fase4-espacios.sql).' : (e.message || 'No se pudo cargar'); C.render(); });
      return;
    }
    const activos = lista.filter((x) => x.activo).length;
    const usuarios = lista.reduce((n, x) => n + (x.activo ? x.usuarios.length : 0), 0);
    const tarjeta = (x) => {
      const plan = PLANES[x.plan] || { nombre: x.plan };
      const lider = x.usuarios.find((u) => u.rol === 'admin');
      return `<section class="card" data-esp="${x.id}"><div class="card-head" style="flex-wrap:wrap;gap:6px"><h3>${C.esc(x.nombre)}</h3>
          ${C.badge(plan.nombre, x.plan === 'individual' ? '#0891b2' : '#7c3aed')}
          ${x.activo ? '' : C.badge('Suspendido', '#dc2626')}</div>
        <div class="card-body">
          <div class="small muted" style="margin-bottom:8px">${x.usuarios.length} de ${x.max_usuarios} usuarios · desde ${C.esc(C.fecha(String(x.creado).slice(0, 10)))}${x.contacto ? ' · ' + C.esc(x.contacto) : ''}</div>
          ${x.usuarios.map((u) => `<div class="team-row">${C.avatar(u.nombre)}<div class="main-txt"><b class="truncate">${C.esc(u.nombre)}${u.rol === 'admin' ? ' · Líder' : ''}</b><span class="truncate">${C.esc(u.email || '')}${u.celular ? ' · ' + C.esc(C.tel(u.celular)) : ''}</span></div>
            <button class="btn btn-sm" data-pass="${u.user_id}" data-nombre="${C.esc(u.nombre)}">${C.icon('key', 14)}Contraseña</button></div>`).join('') || '<p class="small muted">Sin usuarios.</p>'}
          ${lider && x.usuarios.length < x.max_usuarios ? `<div class="row" style="margin-top:8px"><button class="btn btn-sm btn-ghost" data-alta>${C.icon('plus', 14)}Agregar asesor a este cliente</button></div>` : ''}
          ${x.notas ? `<p class="small muted" style="margin-top:8px">${C.esc(x.notas)}</p>` : ''}
          <div class="small" style="margin-top:10px">${C.badge(x.meta ? 'Meta conectado' : 'Meta sin conectar', x.meta ? '#16a34a' : '#64748b', true)} ${C.badge(x.google ? 'Google con clave' : 'Google sin clave', x.google ? '#16a34a' : '#64748b', true)}
            <div class="muted" style="margin-top:4px">Cada cliente conecta su Meta y su Google desde su CRM (Ajustes → Conexiones). Tú no recibes acceso a sus cuentas.</div></div>
          <div class="row wrap" style="margin-top:12px;gap:8px"><button class="btn btn-sm" data-editar>${C.icon('edit', 14)}Editar plan</button>
            <button class="btn btn-sm" data-bienvenida>${C.icon('share', 14)}Copiar mensaje de bienvenida</button>
            <button class="btn btn-sm ${x.activo ? 'btn-ghost btn-text-danger' : 'btn-primary'}" data-activo="${x.activo ? '0' : '1'}">${x.activo ? 'Suspender' : 'Reactivar'}</button>
            <button class="btn btn-sm btn-ghost btn-text-danger" data-eliminar>${C.icon('trash', 14)}Eliminar definitivamente</button></div>
        </div></section>`;
    };
    const root = C.mount(el, `
      <div class="toolbar"><div class="small muted">${activos} ${activos === 1 ? 'cliente activo' : 'clientes activos'} · ${usuarios} usuarios</div><span class="spacer"></span>
        <button class="btn btn-primary" data-nuevo>${C.icon('plus', 15)}Nuevo cliente</button></div>
      <p class="small muted" style="margin:0 0 14px">Cada cliente trabaja en su propio espacio, con su nombre y su logo: tú no ves sus clientes y ellos no ven los tuyos. Aquí solo das de alta, cambias el plan, suspendes o eliminas.</p>
      <div class="settings-grid">${lista.map(tarjeta).join('') || `<section class="card"><div class="card-body">${C.empty('users', 'Aún no tienes clientes del CRM. Da de alta el primero con <b>Nuevo cliente</b>.')}</div></section>`}</div>`);

    const de = (t) => lista.find((x) => x.id === t.closest('[data-esp]').dataset.esp);

    C.on(root, 'click', '[data-nuevo]', () => C.formModal({
      title: 'Nuevo cliente del CRM', submit: 'Crear cliente',
      fields: [
        { name: 'plan', label: 'Plan', type: 'select', options: [{ value: 'inmobiliaria', label: 'Inmobiliaria · líder + 5 asesores' }, { value: 'individual', label: 'Individual · 1 asesor independiente' }], full: true },
        { name: 'nombre_espacio', label: 'Nombre de la inmobiliaria (o del asesor)', required: true, full: true, placeholder: 'Sale en su CRM, sus fichas y sus contratos' },
        '<div class="form-section">Su cuenta (el líder)</div>',
        { name: 'nombre', label: 'Nombre completo', required: true },
        { name: 'email', label: 'Correo', type: 'email', required: true },
        { name: 'celular', label: 'Celular (opcional, para entrar con él)', type: 'tel' },
        { name: 'password', label: 'Contraseña inicial (mínimo 8)', type: 'text', required: true },
        { name: 'contacto', label: 'Notas de contacto (opcional)', placeholder: 'Teléfono, cómo paga…', full: true },
        '<p class="small muted full" style="margin:0">Pásale su correo y su contraseña junto con el <b>mensaje de bienvenida</b> (botón en su tarjeta): trae el enlace de CRMy Inmobiliario y la guía para instalar la app. Puede cambiar su contraseña en Ajustes → Tu cuenta. Su espacio empieza vacío.</p>',
      ],
      onSubmit: (d) => {
        if (String(d.password).length < 8) { C.toast('La contraseña debe tener al menos 8 caracteres', 'err'); return false; }
        const btn = document.querySelector('.modal [type=submit]');
        ocupado(btn, async () => {
          await C.nube.admin('crear_espacio', d);
          C.closeModal();
          C.toast(`${d.nombre_espacio} ya tiene su CRM`);
          await recargar();
        });
        return false;
      },
    }));

    // Mensaje para WhatsApp: el enlace crmy/ tiene la miniatura de CRMy y lleva a ?c=1 (el cliente nunca ve la marca de Hernández).
    C.on(root, 'click', '[data-bienvenida]', (e, t) => {
      const x = de(t), base = location.origin + location.pathname.replace(/[^/]*$/, '');
      const lider = x.usuarios.find((u) => u.rol === 'admin');
      C.copiar(['¡Bienvenido a *CRMy Inmobiliario*! 🏡', '',
        `Tu CRM de ${x.nombre} ya está listo.`,
        `👉 Entra aquí: ${base}crmy/`,
        lider && lider.email ? `👤 Usuario: ${lider.email}` : '',
        '🔑 Contraseña: la que te pasé por aparte (puedes cambiarla en Ajustes → Tu cuenta).', '',
        `📲 Instálalo como app en tu celular (2 minutos): ${base}guia-instalar.html`,
        `🔗 Para conectar tu Meta y tu Google Ads: ${base}guia-conexiones.html`].filter((l, i, a) => l !== '' || a[i - 1] !== '').join('\n'));
      C.toast('Mensaje copiado: pégalo en WhatsApp');
    });
    C.on(root, 'click', '[data-editar]', (e, t) => {
      const x = de(t);
      C.formModal({
        title: `Editar · ${x.nombre}`,
        fields: [
          { name: 'nombre_espacio', label: 'Nombre', value: x.nombre, required: true, full: true },
          { name: 'plan', label: 'Plan', type: 'select', value: x.plan, options: [{ value: 'inmobiliaria', label: 'Inmobiliaria' }, { value: 'individual', label: 'Individual' }] },
          { name: 'max_usuarios', label: 'Usuarios incluidos', type: 'number', value: x.max_usuarios, min: 1, max: 100 },
          { name: 'contacto', label: 'Contacto', value: x.contacto || '', full: true },
          { name: 'notas', label: 'Notas', type: 'textarea', rows: 3, value: x.notas || '', full: true },
        ],
        onSubmit: (d) => {
          const btn = document.querySelector('.modal [type=submit]');
          ocupado(btn, async () => {
            await C.nube.admin('editar_espacio', Object.assign({ espacio: x.id }, d));
            C.closeModal(); C.toast('Guardado'); await recargar();
          });
          return false;
        },
      });
    });

    C.on(root, 'click', '[data-activo]', async (e, t) => {
      const x = de(t);
      const activar = t.dataset.activo === '1';
      if (!activar && !(await C.confirm(`¿Suspender a ${x.nombre}? Nadie de su equipo podrá entrar hasta que lo reactives. Sus datos no se borran.`, { ok: 'Suspender' }))) return;
      ocupado(t, async () => {
        await C.nube.admin('editar_espacio', { espacio: x.id, activo: activar });
        C.toast(activar ? `${x.nombre} puede volver a entrar` : `${x.nombre} quedó suspendido`);
        await recargar();
      });
    });

    // Borrar para siempre: hay que escribir el nombre del cliente para confirmar (no hay forma de recuperarlo).
    C.on(root, 'click', '[data-eliminar]', (e, t) => {
      const x = de(t);
      C.formModal({
        title: `Eliminar definitivamente · ${x.nombre}`, submit: 'Eliminar para siempre',
        fields: [
          `<div class="full" style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:10px 12px;color:#991b1b">
            <b>Esto no se puede deshacer.</b> Se borran para siempre sus ${x.usuarios.length} ${x.usuarios.length === 1 ? 'cuenta' : 'cuentas'} de acceso y todo su CRM: leads, propiedades con sus fotos, documentos, citas, tareas, expedientes, publicidad y conexiones.
            ${x.activo ? '<br>Si solo quieres que deje de entrar, mejor usa <b>Suspender</b>: así no pierde nada.' : ''}</div>`,
          { name: 'confirmar', label: `Para confirmar escribe su nombre: ${x.nombre}`, required: true, full: true, placeholder: x.nombre },
        ],
        onMount: (m) => { const b = m.querySelector('[type=submit]'); b.classList.remove('btn-primary'); b.classList.add('btn-danger'); },
        onSubmit: (d) => {
          const norm = (s) => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
          if (norm(d.confirmar) !== norm(x.nombre)) { C.toast('El nombre no coincide', 'err'); return false; }
          const btn = document.querySelector('.modal [type=submit]');
          ocupado(btn, async () => {
            const r = await C.nube.admin('eliminar_espacio', { espacio: x.id, confirmar: d.confirmar });
            C.closeModal();
            C.toast(`${x.nombre} quedó eliminado: ${r.cuentas || 0} cuentas, ${r.leads || 0} leads y ${r.propiedades || 0} propiedades borrados`);
            await recargar();
          });
          return false;
        },
      });
    });

    C.on(root, 'click', '[data-pass]', (e, t) => C.formModal({
      title: `Contraseña nueva · ${t.dataset.nombre}`, submit: 'Cambiar contraseña',
      fields: [{ name: 'password', label: 'Contraseña nueva (mínimo 8)', type: 'text', required: true, full: true }],
      onSubmit: (d) => {
        if (String(d.password).length < 8) { C.toast('Usa al menos 8 caracteres', 'err'); return false; }
        const btn = document.querySelector('.modal [type=submit]');
        ocupado(btn, async () => {
          await C.nube.admin('contrasena', { user_id: t.dataset.pass, password: d.password, espacio: de(t).id });
          C.closeModal(); C.toast('Contraseña cambiada. Pásasela por WhatsApp.');
        });
        return false;
      },
    }));

    C.on(root, 'click', '[data-alta]', (e, t) => {
      const x = de(t);
      C.formModal({
        title: `Nuevo asesor · ${x.nombre}`, submit: 'Crear asesor',
        fields: [
          { name: 'nombre', label: 'Nombre completo', required: true, full: true },
          { name: 'email', label: 'Correo', type: 'email', required: true },
          { name: 'celular', label: 'Celular (opcional)', type: 'tel' },
          { name: 'password', label: 'Contraseña inicial (mínimo 8)', type: 'text', required: true, full: true },
        ],
        onSubmit: (d) => {
          const btn = document.querySelector('.modal [type=submit]');
          ocupado(btn, async () => {
            await C.nube.admin('crear', Object.assign({ espacio: x.id }, d));
            C.closeModal(); C.toast(`${d.nombre} ya puede entrar`); await recargar();
          });
          return false;
        },
      });
    });

  };
})(window.CRM);
