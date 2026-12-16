/* Componentes de interfaz: iconos, modales, panel lateral, avisos y formularios. */
(function (C) {
  const P = {
    dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    folder: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
    chat: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    kanban: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    bed: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
    bath: '<path d="M9 6 6.5 3.5a1.5 1.5 0 0 0-1-.5C4.68 3 4 3.68 4 4.5V17a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M10 5 8 7M2 12h20M7 19v2M17 19v2"/>',
    area: '<path d="M21 3 3 21M21 3h-6M21 3v6M3 21h6M3 21v-6"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h4"/>',
    dollar: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    userAdd: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
    trend: '<path d="m23 6-9.5 9.5-5-5L1 18"/><path d="M17 6h6v6"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    note: '<path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  };
  C.icon = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ''}</svg>`;

  C.esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.$ = (s, r = document) => r.querySelector(s);
  C.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* Delegación de eventos: C.on(root, 'click', '[data-x]', (e, el) => …) */
  C.on = (root, evt, sel, fn) => root.addEventListener(evt, (e) => {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  });
  /* Monta HTML en un contenedor nuevo para que los manejadores no se dupliquen. */
  C.mount = (container, html) => {
    const div = document.createElement('div');
    div.innerHTML = html;
    container.replaceChildren(div);
    return div;
  };

  C.badge = (t, color, dot) => `<span class="badge${dot ? ' dot' : ''}" style="--c:${color || '#64748b'}">${C.esc(t)}</span>`;
  C.etapaBadge = (id) => { const e = C.etapa(id); return C.badge(e.nombre, e.color, true); };
  C.iniciales = (n) => String(n || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  C.hue = (s) => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
  C.avatar = (n, cls = '') => `<span class="avatar ${cls}" style="--h:${C.hue(n)}">${C.esc(C.iniciales(n))}</span>`;
  C.empty = (icon, txt) => `<div class="empty">${C.icon(icon, 32)}<div>${txt}</div></div>`;

  /* ---------- Avisos ---------- */
  C.toast = (msg, type = 'ok', action) => {
    const box = document.getElementById('toasts');
    const el = document.createElement('div');
    el.className = 'toast' + (type === 'err' ? ' err' : '');
    el.innerHTML = `<span>${C.esc(msg)}</span>`;
    if (action) {
      const b = document.createElement('button');
      b.textContent = action.label;
      b.onclick = () => { el.remove(); action.fn(); };
      el.appendChild(b);
    }
    box.appendChild(el);
    setTimeout(() => el.remove(), action ? 7000 : 3200);
  };

  /* ---------- Modal ---------- */
  C.modal = ({ title, body, footer, size = '', onMount }) => {
    C.closeModal();
    const wrap = document.createElement('div');
    wrap.className = 'overlay modal-overlay';
    wrap.innerHTML = `<div class="modal ${size}" role="dialog" aria-modal="true" aria-label="${C.esc(title)}">
      <div class="modal-head"><h3>${C.esc(title)}</h3><button class="icon-btn" data-close aria-label="Cerrar">${C.icon('x')}</button></div>
      <div class="modal-body">${body}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}</div>`;
    wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) C.closeModal(); });
    C.on(wrap, 'click', '[data-close]', () => C.closeModal());
    document.body.appendChild(wrap);
    C._modal = wrap;
    const first = wrap.querySelector('.modal-body input:not([type=checkbox]):not([type=file]), .modal-body select, .modal-body textarea');
    if (first) setTimeout(() => first.focus(), 30);
    if (onMount) onMount(wrap);
    return wrap;
  };
  // _alCerrar: lo usa la promesa de compraventa para guardar lo pendiente antes de cerrarse.
  C.closeModal = () => {
    const w = C._modal;
    if (!w) return;
    C._modal = null;
    try { if (w._alCerrar) w._alCerrar(); } finally { w.remove(); }
  };

  C.confirm = (msg, { ok = 'Eliminar', danger = true, title = 'Confirmar' } = {}) => new Promise((res) => {
    const m = C.modal({
      title, size: 'sm', body: `<p>${C.esc(msg)}</p>`,
      footer: `<button class="btn" data-no>Cancelar</button><button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-yes>${C.esc(ok)}</button>`,
    });
    m.querySelector('[data-no]').onclick = () => { C.closeModal(); res(false); };
    m.querySelector('[data-yes]').onclick = () => { C.closeModal(); res(true); };
    m.querySelector('[data-close]').addEventListener('click', () => res(false));
    setTimeout(() => m.querySelector('[data-yes]').focus(), 30);
  });

  /* ---------- Panel lateral ---------- */
  /* renderFn devuelve { head, body, onMount } o null si el registro ya no existe. */
  C.drawer = (renderFn) => {
    let wrap = C._drawer;
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.className = 'overlay drawer-overlay';
      wrap.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true"></aside>';
      wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) C.closeDrawer(); });
      document.body.appendChild(wrap);
      C._drawer = wrap;
    }
    C._drawerRender = renderFn;
    const r = renderFn();
    if (!r) return C.closeDrawer();
    const panel = wrap.querySelector('.drawer');
    const scroll = panel.querySelector('.drawer-body')?.scrollTop || 0;
    const sameRecord = panel.dataset.key === r.key;
    const root = C.mount(panel, `<div class="drawer-head"><div class="top">${r.head}<span class="spacer"></span><button class="icon-btn" data-close-drawer aria-label="Cerrar">${C.icon('x')}</button></div>${r.headExtra || ''}</div><div class="drawer-body">${r.body}</div>`);
    root.style.cssText = 'display:contents';
    panel.dataset.key = r.key || '';
    if (sameRecord) panel.querySelector('.drawer-body').scrollTop = scroll;
    C.on(root, 'click', '[data-close-drawer]', () => C.closeDrawer());
    if (r.onMount) r.onMount(root);
  };
  C.closeDrawer = () => { if (C._drawer) { C._drawer.remove(); C._drawer = null; C._drawerRender = null; } };

  /* Vuelve a dibujar la vista actual y el panel abierto después de un cambio. */
  C.refresh = () => {
    C.render && C.render();
    if (C._drawerRender) C.drawer(C._drawerRender);
  };

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (C._modal) C.closeModal();
    else if (C._drawer) C.closeDrawer();
  });

  /* ---------- Formularios ---------- */
  C.field = (f) => {
    const { name, label, type = 'text', options = [], required, full, placeholder = '', hint } = f;
    const v = f.value ?? '';
    const id = 'f_' + name;
    let input;
    if (type === 'select') {
      const opts = options.map((o) => {
        const ov = typeof o === 'object' ? o.value : o;
        const ol = typeof o === 'object' ? o.label : o;
        return `<option value="${C.esc(ov)}"${String(ov) === String(v) ? ' selected' : ''}>${C.esc(ol)}</option>`;
      }).join('');
      input = `<select id="${id}" name="${name}"${required ? ' required' : ''}>${f.empty !== undefined ? `<option value="">${C.esc(f.empty)}</option>` : ''}${opts}</select>`;
      // Lista con buscador: se puede deslizar o escribir para encontrar la opción (el select queda oculto y es el que se guarda).
      if (f.buscar) {
        const sel = options.find((o) => String(typeof o === 'object' ? o.value : o) === String(v));
        const actual = sel ? (typeof sel === 'object' ? sel.label : sel) : '';
        const datos = options.map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
        input = `<div class="combo" data-combo>
          <input type="text" id="${id}" class="combo-input" value="${C.esc(actual)}" placeholder="Escribe un nombre o elige…" autocomplete="off" autocapitalize="words" spellcheck="false" role="combobox" aria-expanded="false">
          <button type="button" class="combo-btn" tabindex="-1" aria-label="Ver la lista">${C.icon('right', 16)}</button>
          <div class="combo-lista" role="listbox" hidden></div>
          <select name="${name}" hidden tabindex="-1">${f.empty !== undefined ? '<option value=""></option>' : ''}${opts}</select>
          <script type="application/json">${JSON.stringify({ vacio: f.empty ?? null, ops: datos.map((o) => [String(o.value), o.label, o.extra || '']) }).replace(/</g, '\\u003c')}</script>
        </div>`;
      }
    } else if (type === 'textarea') {
      input = `<textarea id="${id}" name="${name}" rows="${f.rows || 3}" placeholder="${C.esc(placeholder)}">${C.esc(v)}</textarea>`;
    } else if (type === 'checkbox') {
      return `<label class="check-field${full ? ' full' : ''}"><input type="checkbox" name="${name}"${v ? ' checked' : ''}> ${C.esc(label)}</label>`;
    } else {
      const extra = type === 'number' ? ` step="any" min="${f.min ?? 0}" inputmode="decimal"` : '';
      input = `<input id="${id}" name="${name}" type="${type}" value="${C.esc(v)}" placeholder="${C.esc(placeholder)}"${extra}${required ? ' required' : ''}>`;
    }
    return `<div class="field${full ? ' full' : ''}"><label for="${id}">${C.esc(label)}${required ? ' *' : ''}</label>${input}${hint ? `<small>${C.esc(hint)}</small>` : ''}</div>`;
  };

  /* ---------- Lista con buscador (campos select con buscar: true) ---------- */
  const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const comboDe = (el) => el && el.closest && el.closest('[data-combo]');
  const comboDatos = (c) => {
    if (!c._datos) c._datos = JSON.parse(c.querySelector('script[type="application/json"]').textContent);
    return c._datos;
  };
  const comboPintar = (c, texto) => {
    const { vacio, ops } = comboDatos(c);
    const q = sinAcentos(texto).trim();
    const dig = q.replace(/\D/g, '');
    const palabras = q.split(/\s+/).filter(Boolean);
    const sel = c.querySelector('select').value;
    const hall = !q ? ops : ops.filter(([, l, x]) => { const t = sinAcentos(l); return palabras.every((w) => t.includes(w)) || (dig.length >= 3 && String(x).replace(/\D/g, '').includes(dig)); });
    const lista = c.querySelector('.combo-lista');
    const filas = hall.slice(0, 300).map(([v, l, x], i) => `<button type="button" role="option" class="combo-op${v === sel ? ' sel' : ''}${i === 0 && q ? ' act' : ''}" data-v="${C.esc(v)}"><span>${C.esc(l)}</span>${x ? `<small>${C.esc(x)}</small>` : ''}</button>`).join('');
    lista.innerHTML = (vacio !== null && !q ? `<button type="button" role="option" class="combo-op vacio${!sel ? ' sel' : ''}" data-v="">${C.esc(vacio)}</button>` : '')
      + (filas || '<div class="combo-nada">Sin resultados</div>')
      + (hall.length > 300 ? '<div class="combo-nada">Escribe más letras para ver el resto…</div>' : '');
    lista.hidden = false;
    c.querySelector('.combo-input').setAttribute('aria-expanded', 'true');
    c.classList.add('abierto');
    const marcado = lista.querySelector('.combo-op.sel');
    if (marcado && !q) marcado.scrollIntoView({ block: 'nearest' });
  };
  const comboCerrar = (c, restaurar = true) => {
    if (!c) return;
    const lista = c.querySelector('.combo-lista');
    lista.hidden = true;
    c.classList.remove('abierto');
    const inp = c.querySelector('.combo-input');
    inp.setAttribute('aria-expanded', 'false');
    if (restaurar) {
      const sel = c.querySelector('select');
      const o = comboDatos(c).ops.find(([v]) => v === sel.value);
      inp.value = o ? o[1] : '';
    }
  };
  const comboElegir = (c, v) => {
    const sel = c.querySelector('select');
    sel.value = v;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    comboCerrar(c);
  };
  document.addEventListener('focusin', (e) => {
    const c = comboDe(e.target);
    if (c && e.target.classList.contains('combo-input')) { e.target.select(); comboPintar(c, ''); }
  });
  document.addEventListener('input', (e) => {
    const c = comboDe(e.target);
    if (c && e.target.classList.contains('combo-input')) comboPintar(c, e.target.value);
  });
  // mousedown evita que el campo pierda el foco antes de elegir.
  document.addEventListener('mousedown', (e) => { if (e.target.closest && e.target.closest('.combo-lista, .combo-btn')) e.preventDefault(); });
  document.addEventListener('click', (e) => {
    const op = e.target.closest && e.target.closest('.combo-op');
    if (op) return comboElegir(comboDe(op), op.dataset.v);
    const btn = e.target.closest && e.target.closest('.combo-btn');
    if (btn) {
      const c = comboDe(btn);
      if (c.classList.contains('abierto')) comboCerrar(c); else { c.querySelector('.combo-input').focus(); comboPintar(c, ''); }
      return;
    }
    document.querySelectorAll('[data-combo].abierto').forEach((c) => { if (!c.contains(e.target)) comboCerrar(c); });
  });
  document.addEventListener('focusout', (e) => {
    const c = comboDe(e.target);
    if (c && e.target.classList.contains('combo-input')) setTimeout(() => { if (!c.contains(document.activeElement)) comboCerrar(c); }, 150);
  });
  document.addEventListener('keydown', (e) => {
    const c = comboDe(e.target);
    if (!c || !e.target.classList.contains('combo-input')) return;
    const lista = c.querySelector('.combo-lista');
    if (e.key === 'Escape' && !lista.hidden) { e.stopImmediatePropagation(); e.preventDefault(); comboCerrar(c); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (lista.hidden) comboPintar(c, '');
      const ops = [...lista.querySelectorAll('.combo-op')];
      if (!ops.length) return;
      let i = ops.findIndex((o) => o.classList.contains('act'));
      if (i < 0) i = ops.findIndex((o) => o.classList.contains('sel'));
      ops.forEach((o) => o.classList.remove('act'));
      i = e.key === 'ArrowDown' ? Math.min(ops.length - 1, i + 1) : Math.max(0, i - 1);
      ops[i].classList.add('act');
      ops[i].scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter' && !lista.hidden) {
      e.preventDefault();
      const act = lista.querySelector('.combo-op.act') || (lista.querySelectorAll('.combo-op').length === 1 ? lista.querySelector('.combo-op') : null);
      if (act) comboElegir(c, act.dataset.v);
    }
  }, true);

  C.readForm = (form) => {
    const o = {};
    for (const el of form.elements) {
      if (!el.name || el.type === 'file') continue;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'number') o[el.name] = el.value === '' ? null : Number(el.value);
      else o[el.name] = el.value.trim();
    }
    return o;
  };

  /* Modal con formulario. fields: arreglo de definiciones o HTML ya armado. */
  C.formModal = ({ title, fields, submit = 'Guardar', onSubmit, onMount, extraFooter = '' }) => {
    const html = Array.isArray(fields) ? fields.map((f) => (typeof f === 'string' ? f : C.field(f))).join('') : fields;
    const m = C.modal({
      title,
      body: `<form class="form-grid" novalidate>${html}<div class="form-actions">${extraFooter}<span class="spacer"></span><button type="button" class="btn" data-close>Cancelar</button><button type="submit" class="btn btn-primary">${C.esc(submit)}</button></div></form>`,
      onMount,
    });
    const form = m.querySelector('form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const r = onSubmit(C.readForm(form), form);
      if (r !== false) C.closeModal();
    });
    return m;
  };

  C.copiar = async (texto) => {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const t = document.createElement('textarea');
      t.value = texto; document.body.appendChild(t); t.select();
      document.execCommand('copy'); t.remove();
    }
  };

  C.descargar = (nombre, contenido, tipo = 'application/json') => {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    const a = document.createElement('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  C.toCSV = (rows, cols) => {
    const q = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    return '﻿' + [cols.map((c) => q(c.label)).join(','), ...rows.map((r) => cols.map((c) => q(c.get(r))).join(','))].join('\n');
  };

  /* Reduce fotos para que quepan en el almacenamiento del navegador. */
  C.comprimirImagen = (file, max = 1100, q = 0.72) => new Promise((res, rej) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('formato')); };
    img.src = url;
  });

  /* Fotos: en modo local son texto (data:); en la nube, nube.js reemplaza estas tres funciones. */
  C.fotoURL = (f) => f;
  C.subirFoto = async (dataURL) => dataURL;
  C.borrarFotos = () => {};

  /* Foto de propiedad o un fondo de color si aún no tiene. */
  const GRAD = { Casa: ['#0089df', '#00a6b8'], Departamento: ['#4f46e5', '#0089df'], Terreno: ['#65a30d', '#16a34a'], 'Local comercial': ['#d97706', '#dc6b26'], Oficina: ['#475569', '#0f766e'], Cabaña: ['#92400e', '#65a30d'], Bodega: ['#57534e', '#78716c'] };
  C.fotoProp = (p, size = 40) => {
    if (p && p.fotos && p.fotos[0]) return `<img class="photo" src="${C.esc(C.fotoURL(p.fotos[0]))}" alt="" loading="lazy">`;
    const g = GRAD[p?.tipo] || GRAD.Casa;
    return `<div class="photo-ph" style="--g1:${g[0]};--g2:${g[1]}">${C.icon('home', size)}</div>`;
  };

  /* Opciones para selects de relación. */
  C.optsLeads = () => C.db.leads.slice().sort((a, b) => a.nombre.localeCompare(b.nombre)).map((l) => ({ value: l.id, label: l.nombre, extra: l.telefono ? C.tel(l.telefono) : '' }));
  C.optsProps = () => C.db.propiedades.slice().sort((a, b) => a.titulo.localeCompare(b.titulo)).map((p) => ({ value: p.id, label: `${p.titulo} · ${p.desarrollo ? 'desde ' : ''}${C.moneyShort(p.precio)}${p.operacion === 'Renta' ? '/mes' : ''}` }));
})(window.CRM);
