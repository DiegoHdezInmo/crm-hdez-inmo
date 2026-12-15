/* Visor de Excel dentro del CRM (simuladores de bancos).
   Abre .xlsx/.xls/.numbers sin descargarlos: muestra la hoja, deja cambiar los datos que usan las fórmulas
   (precio, enganche, plazo…) y recalcula al momento.
   Para no dar números equivocados, antes de dejar cambiar datos el CRM recalcula cada fórmula con los valores
   que guardó Excel y la compara con el resultado de Excel. Si alguna no coincide o usa una función que el CRM
   no conoce, el simulador se muestra tal como se guardó (sin cambiar datos) y se ofrece abrirlo en Excel.
   La librería para leer Excel (SheetJS, licencia Apache 2.0) se carga solo la primera vez que se abre uno. */
(function (C) {
  const LIB = 'js/vendor/xlsx-0.20.3.full.min.js';
  let cargando = null;
  const cargarLib = () => cargando || (cargando = new Promise((res, rej) => {
    if (window.XLSX) return res(window.XLSX);
    const s = document.createElement('script');
    s.src = LIB;
    s.onload = () => (window.XLSX ? res(window.XLSX) : rej(new Error('sin XLSX')));
    s.onerror = () => { cargando = null; rej(new Error('No se pudo cargar el lector de Excel')); };
    document.head.appendChild(s);
  }));
  C.esExcel = (nombre) => /\.(xlsx|xlsm|xlsb|xls|numbers|ods)$/i.test(nombre || '');

  /* ---------------- Motor de fórmulas ---------------- */
  class XErr { constructor(c) { this.c = c; } toString() { return this.c; } }
  class NoSoportado extends Error {}
  const ERR = (c) => new XErr(c);
  const VOLATILES = /\b(TODAY|NOW|RAND|RANDBETWEEN)\s*\(/i;

  const colNum = (s) => { let n = 0; for (const ch of s.toUpperCase()) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

  function tokenizar(f) {
    const t = [];
    let i = 0;
    const SHEET = "(?:'(?:[^']|'')+'|[A-Za-z0-9_.\\u00C0-\\u024F]+)!";
    const CELL = '\\$?[A-Za-z]{1,3}\\$?\\d+';
    const reRef = new RegExp(`^(${SHEET})?(${CELL})(?::(${CELL}))?(?![A-Za-z0-9_(])`);
    const reCol = new RegExp(`^(${SHEET})?(\\$?[A-Za-z]{1,3}):(\\$?[A-Za-z]{1,3})(?![A-Za-z0-9_(])`);
    const reRow = new RegExp(`^(${SHEET})?(\\$?\\d+):(\\$?\\d+)(?![0-9])`);
    while (i < f.length) {
      const r = f.slice(i);
      let m;
      if (/^\s/.test(r)) { i++; continue; }
      if (r[0] === '"') {
        let j = i + 1, s = '';
        for (;;) {
          if (j >= f.length) throw new NoSoportado('texto sin cerrar');
          if (f[j] === '"') { if (f[j + 1] === '"') { s += '"'; j += 2; continue; } break; }
          s += f[j++];
        }
        t.push({ t: 'str', v: s }); i = j + 1; continue;
      }
      if ((m = r.match(/^#(DIV\/0!|N\/A|VALUE!|REF!|NAME\?|NUM!|NULL!)/))) { t.push({ t: 'err', v: m[0] }); i += m[0].length; continue; }
      if ((m = r.match(reRef))) { t.push({ t: 'ref', hoja: m[1], a: m[2], b: m[3] }); i += m[0].length; continue; }
      if ((m = r.match(reCol))) { t.push({ t: 'ref', hoja: m[1], col: [m[2], m[3]] }); i += m[0].length; continue; }
      if ((m = r.match(reRow))) { t.push({ t: 'ref', hoja: m[1], fila: [m[2], m[3]] }); i += m[0].length; continue; }
      if ((m = r.match(/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/))) { t.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ((m = r.match(/^(?:_xlfn\.|_xlws\.)?([A-Za-z_\\][A-Za-z0-9_.]*)/))) {
        const nombre = m[1].toUpperCase();
        const resto = f.slice(i + m[0].length).replace(/^\s+/, '');
        if (resto[0] === '(') t.push({ t: 'fn', v: nombre });
        else if (nombre === 'TRUE' || nombre === 'FALSE') t.push({ t: 'bool', v: nombre === 'TRUE' });
        else t.push({ t: 'name', v: nombre });
        i += m[0].length; continue;
      }
      if ((m = r.match(/^(<=|>=|<>|[-+*/^&=<>%(),])/))) { t.push({ t: 'op', v: m[0] }); i += m[0].length; continue; }
      throw new NoSoportado('símbolo ' + r[0]);
    }
    return t;
  }

  function parsear(f) {
    const tk = tokenizar(f);
    let p = 0;
    const ver = () => tk[p];
    const es = (v) => tk[p] && tk[p].t === 'op' && tk[p].v === v;
    const toma = (v) => { if (!es(v)) throw new NoSoportado('se esperaba ' + v); p++; };
    const bin = (sig, ops) => () => {
      let a = sig();
      while (tk[p] && tk[p].t === 'op' && ops.includes(tk[p].v)) { const op = tk[p++].v; a = { k: 'bin', op, a, b: sig() }; }
      return a;
    };
    const primario = () => {
      const x = ver();
      if (!x) throw new NoSoportado('fórmula incompleta');
      p++;
      if (x.t === 'num') return { k: 'n', v: x.v };
      if (x.t === 'str') return { k: 's', v: x.v };
      if (x.t === 'bool') return { k: 'b', v: x.v };
      if (x.t === 'err') return { k: 'e', v: x.v };
      if (x.t === 'ref') return { k: 'ref', x };
      if (x.t === 'name') return { k: 'name', v: x.v };
      if (x.t === 'fn') {
        toma('(');
        const args = [];
        if (!es(')')) {
          for (;;) {
            if (es(',') || es(')')) args.push({ k: 'vacio' }); else args.push(comparar());
            if (es(',')) { p++; continue; }
            break;
          }
        }
        toma(')');
        return { k: 'fn', v: x.v, args };
      }
      if (x.t === 'op' && x.v === '(') { const e = comparar(); toma(')'); return e; }
      throw new NoSoportado('no entiendo ' + x.v);
    };
    const postfijo = () => { let a = primario(); while (es('%')) { p++; a = { k: 'pct', a }; } return a; };
    const unario = () => {
      if (es('-') || es('+')) { const op = tk[p++].v; return { k: 'un', op, a: unario() }; }
      return postfijo();
    };
    const potencia = bin(unario, ['^']);
    const mult = bin(potencia, ['*', '/']);
    const suma = bin(mult, ['+', '-']);
    const concat = bin(suma, ['&']);
    const comparar = bin(concat, ['=', '<>', '<', '>', '<=', '>=']);
    const ast = comparar();
    if (p < tk.length) throw new NoSoportado('sobra ' + tk[p].v);
    return ast;
  }

  // Coerciones al estilo de Excel
  const vacio = (v) => v === null || v === undefined;
  const aNum = (v) => {
    if (v instanceof XErr) throw v;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (vacio(v) || v === '') return 0;
    const s = String(v).trim().replace(/,/g, '');
    const pct = s.endsWith('%');
    const n = Number(pct ? s.slice(0, -1) : s.replace(/^\$/, ''));
    if (s === '' || Number.isNaN(n)) throw ERR('#VALUE!');
    return pct ? n / 100 : n;
  };
  const aTxt = (v) => {
    if (v instanceof XErr) throw v;
    if (vacio(v)) return '';
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return String(Number(v.toPrecision(15)));
    return String(v);
  };
  const aBool = (v) => {
    if (v instanceof XErr) throw v;
    if (typeof v === 'boolean') return v;
    if (vacio(v)) return false;
    if (typeof v === 'number') return v !== 0;
    const s = String(v).toUpperCase();
    if (s === 'TRUE') return true;
    if (s === 'FALSE') return false;
    throw ERR('#VALUE!');
  };
  const rango = (v) => v && v.rango;
  const comparar = (a, b) => {
    // Excel: números < textos < lógicos; los textos sin distinguir mayúsculas; vacío = 0 o "".
    const tipo = (v) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : typeof v === 'boolean' ? 2 : -1);
    if (vacio(a)) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (vacio(b)) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    const ta = tipo(a), tb = tipo(b);
    if (ta !== tb) return ta - tb;
    if (ta === 1) { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
    return a < b ? -1 : a > b ? 1 : 0;
  };
  const serial = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 864e5;
  const deSerial = (n) => new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 864e5);
  const redondear = (x, d, modo) => {
    const f = Math.pow(10, d);
    const y = x * f;
    const r = modo === 'arriba' ? Math.sign(y) * Math.ceil(Math.abs(y) - 1e-9) : modo === 'abajo' ? Math.sign(y) * Math.floor(Math.abs(y) + 1e-9) : Math.sign(y) * Math.round(Math.abs(y) + 1e-9);
    return r / f;
  };

  function crearLibro(XLSX, wb) {
    const hojas = wb.SheetNames.map((n) => ({ nombre: n, ws: wb.Sheets[n] }));
    const porNombre = new Map(hojas.map((h, i) => [h.nombre.toLowerCase(), i]));
    const nombres = new Map();
    ((wb.Workbook && wb.Workbook.Names) || []).forEach((n) => {
      if (n.Name && n.Ref && !/^_xlnm\./i.test(n.Name)) nombres.set(n.Name.toUpperCase() + (n.Sheet != null ? '@' + n.Sheet : ''), n.Ref);
    });
    const asts = new Map();
    const ast = (f) => { if (!asts.has(f)) { try { asts.set(f, parsear(f)); } catch (e) { asts.set(f, e); } } const a = asts.get(f); if (a instanceof Error) throw a; return a; };
    const celda = (hi, r, c) => hojas[hi].ws[XLSX.utils.encode_cell({ r, c })];
    const limites = (hi) => { const ref = hojas[hi].ws['!ref']; return ref ? XLSX.utils.decode_range(ref) : { s: { r: 0, c: 0 }, e: { r: 0, c: 0 } }; };
    const valorGuardado = (cel) => {
      if (!cel || cel.t === 'z') return null;
      if (cel.t === 'e') return ERR(cel.w || XLSX.SSF.format('General', cel.v) || '#N/A');
      if (cel.t === 'n' || cel.t === 's' || cel.t === 'b') return cel.v;
      if (cel.t === 'd') return serial(cel.v.getUTCFullYear(), cel.v.getUTCMonth() + 1, cel.v.getUTCDate());
      return cel.v;
    };
    const hojaDe = (pref, actual) => {
      if (!pref) return actual;
      const n = pref.slice(0, -1).replace(/^'(.*)'$/, '$1').replace(/''/g, "'").toLowerCase();
      if (!porNombre.has(n)) throw ERR('#REF!');
      return porNombre.get(n);
    };
    const refA = (x, actual) => {
      const hi = hojaDe(x.hoja, actual);
      if (x.col) { const lim = limites(hi); return { rango: true, hi, r1: 0, r2: lim.e.r, c1: colNum(x.col[0].replace('$', '')), c2: colNum(x.col[1].replace('$', '')) }; }
      if (x.fila) { const lim = limites(hi); return { rango: true, hi, c1: 0, c2: lim.e.c, r1: +x.fila[0].replace('$', '') - 1, r2: +x.fila[1].replace('$', '') - 1 }; }
      const a = XLSX.utils.decode_cell(x.a.replace(/\$/g, '').toUpperCase());
      const b = x.b ? XLSX.utils.decode_cell(x.b.replace(/\$/g, '').toUpperCase()) : a;
      return { rango: true, hi, r1: Math.min(a.r, b.r), r2: Math.max(a.r, b.r), c1: Math.min(a.c, b.c), c2: Math.max(a.c, b.c) };
    };

    /* Evaluación. lector(hi, r, c) da el valor de una celda (guardado o recalculado). */
    function evaluar(nodo, hi, lector) {
      const ev = (n) => evaluar(n, hi, lector);
      const escalar = (n) => {
        const v = ev(n);
        if (!rango(v)) return v;
        if (v.r1 === v.r2 && v.c1 === v.c2) return lector(v.hi, v.r1, v.c1);
        throw new NoSoportado('rango usado como valor');
      };
      const celdas = function* (rg) {
        const lim = limites(rg.hi);
        const r2 = Math.min(rg.r2, lim.e.r), c2 = Math.min(rg.c2, lim.e.c);
        for (let r = rg.r1; r <= r2; r++) for (let c = rg.c1; c <= c2; c++) yield lector(rg.hi, r, c);
      };
      const numeros = (args) => {
        const out = [];
        for (const a of args) {
          if (a.k === 'vacio') continue;
          const v = ev(a);
          if (rango(v)) { for (const x of celdas(v)) { if (x instanceof XErr) throw x; if (typeof x === 'number') out.push(x); } } else out.push(aNum(v));
        }
        return out;
      };
      const opc = (args, i, def) => (args[i] && args[i].k !== 'vacio' ? aNum(escalar(args[i])) : def);
      const tabla = (n) => { const v = ev(n); if (!rango(v)) throw new NoSoportado('se esperaba un rango'); return v; };
      const val = (rg, r, c) => lector(rg.hi, rg.r1 + r, rg.c1 + c);
      const criterio = (crit) => {
        let op = '=', v = crit;
        if (typeof crit === 'string') {
          const m = crit.match(/^(<=|>=|<>|=|<|>)?(.*)$/);
          op = m[1] || '='; v = m[2];
          if (v !== '' && !Number.isNaN(Number(v))) v = Number(v);
        }
        if (typeof v === 'string' && /[*?]/.test(v) && (op === '=' || op === '<>')) {
          const re = new RegExp('^' + v.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
          return (x) => (op === '=') === re.test(aTxt(x));
        }
        return (x) => {
          if (x instanceof XErr) return false;
          if (typeof v === 'number' && typeof x !== 'number') return op === '<>';
          const c = comparar(vacio(x) && typeof v === 'string' ? '' : x, v);
          return op === '=' ? c === 0 : op === '<>' ? c !== 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0;
        };
      };
      const pmt = (r, n, pv, fv = 0, t = 0) => (r === 0 ? -(pv + fv) / n : -(r * (fv + pv * Math.pow(1 + r, n))) / ((1 + r * t) * (Math.pow(1 + r, n) - 1)));
      const fvf = (r, n, p, pv = 0, t = 0) => (r === 0 ? -(pv + p * n) : -(pv * Math.pow(1 + r, n) + p * (1 + r * t) * (Math.pow(1 + r, n) - 1) / r));
      const ipmt = (r, per, n, pv, fv = 0, t = 0) => {
        if (per < 1 || per > n) throw ERR('#NUM!');
        if (per === 1 && t === 1) return 0;
        const p = pmt(r, n, pv, fv, t);
        const i = fvf(r, per - 1, p, pv, t) * r;
        return t === 1 ? i / (1 + r) : i;
      };

      switch (nodo.k) {
        case 'n': case 's': case 'b': return nodo.v;
        case 'e': return ERR(nodo.v);
        case 'vacio': return null;
        case 'ref': return refA(nodo.x, hi);
        case 'name': {
          const ref = nombres.get(nodo.v + '@' + hi) || nombres.get(nodo.v);
          if (!ref) throw ERR('#NAME?');
          return evaluar(ast(ref), hi, lector);
        }
        case 'pct': return aNum(escalar(nodo.a)) / 100;
        case 'un': { const v = aNum(escalar(nodo.a)); return nodo.op === '-' ? -v : v; }
        case 'bin': {
          const a = escalar(nodo.a), b = escalar(nodo.b);
          if (a instanceof XErr) throw a;
          if (b instanceof XErr) throw b;
          switch (nodo.op) {
            case '+': return aNum(a) + aNum(b);
            case '-': return aNum(a) - aNum(b);
            case '*': return aNum(a) * aNum(b);
            case '/': { const d = aNum(b); if (d === 0) throw ERR('#DIV/0!'); return aNum(a) / d; }
            case '^': { const r = Math.pow(aNum(a), aNum(b)); if (!Number.isFinite(r)) throw ERR('#NUM!'); return r; }
            case '&': return aTxt(a) + aTxt(b);
            case '=': return comparar(a, b) === 0;
            case '<>': return comparar(a, b) !== 0;
            case '<': return comparar(a, b) < 0;
            case '>': return comparar(a, b) > 0;
            case '<=': return comparar(a, b) <= 0;
            case '>=': return comparar(a, b) >= 0;
          }
          break;
        }
        case 'fn': {
          const A = nodo.args;
          const x = (i) => escalar(A[i]);
          const n = (i) => aNum(x(i));
          switch (nodo.v) {
            case 'SUM': return numeros(A).reduce((s, v) => s + v, 0);
            case 'PRODUCT': return numeros(A).reduce((s, v) => s * v, 1);
            case 'AVERAGE': { const v = numeros(A); if (!v.length) throw ERR('#DIV/0!'); return v.reduce((s, y) => s + y, 0) / v.length; }
            case 'MIN': { const v = numeros(A); return v.length ? Math.min(...v) : 0; }
            case 'MAX': { const v = numeros(A); return v.length ? Math.max(...v) : 0; }
            case 'COUNT': { let k = 0; for (const a of A) { if (a.k === 'vacio') continue; const v = ev(a); if (rango(v)) { for (const y of celdas(v)) if (typeof y === 'number') k++; } else if (typeof v === 'number') k++; } return k; }
            case 'COUNTA': { let k = 0; for (const a of A) { const v = ev(a); if (rango(v)) { for (const y of celdas(v)) if (!vacio(y) && y !== '') k++; } else if (!vacio(v)) k++; } return k; }
            case 'SUMPRODUCT': {
              const rs = A.map(tabla);
              const filas = rs[0].r2 - rs[0].r1 + 1, cols = rs[0].c2 - rs[0].c1 + 1;
              if (rs.some((r) => r.r2 - r.r1 + 1 !== filas || r.c2 - r.c1 + 1 !== cols)) throw ERR('#VALUE!');
              let s = 0;
              for (let i = 0; i < filas; i++) for (let j = 0; j < cols; j++) {
                let p = 1;
                for (const r of rs) { const v = val(r, i, j); if (v instanceof XErr) throw v; p *= typeof v === 'number' ? v : 0; }
                s += p;
              }
              return s;
            }
            case 'ROUND': return redondear(n(0), opc(A, 1, 0));
            case 'ROUNDUP': return redondear(n(0), opc(A, 1, 0), 'arriba');
            case 'ROUNDDOWN': case 'TRUNC': return redondear(n(0), opc(A, 1, 0), 'abajo');
            case 'INT': return Math.floor(n(0));
            case 'ABS': return Math.abs(n(0));
            case 'SIGN': return Math.sign(n(0));
            case 'SQRT': { const v = n(0); if (v < 0) throw ERR('#NUM!'); return Math.sqrt(v); }
            case 'POWER': return Math.pow(n(0), n(1));
            case 'EXP': return Math.exp(n(0));
            case 'LN': { const v = n(0); if (v <= 0) throw ERR('#NUM!'); return Math.log(v); }
            case 'MOD': { const a = n(0), b = n(1); if (b === 0) throw ERR('#DIV/0!'); return a - b * Math.floor(a / b); }
            case 'CEILING': case 'CEILING.MATH': { const v = n(0), s = opc(A, 1, 1); return s === 0 ? 0 : Math.ceil(v / s - 1e-12) * s; }
            case 'FLOOR': case 'FLOOR.MATH': { const v = n(0), s = opc(A, 1, 1); if (s === 0) throw ERR('#DIV/0!'); return Math.floor(v / s + 1e-12) * s; }
            case 'MROUND': { const v = n(0), s = n(1); return s === 0 ? 0 : Math.round(v / s) * s; }
            case 'PI': return Math.PI;
            case 'IF': { const c = aBool(x(0)); return c ? (A[1] ? escalar(A[1]) : true) : (A.length > 2 ? escalar(A[2]) : false); }
            case 'IFS': { for (let i = 0; i < A.length; i += 2) if (aBool(x(i))) return escalar(A[i + 1]); throw ERR('#N/A'); }
            case 'IFERROR': { try { const v = x(0); if (v instanceof XErr) return x(1); return v; } catch (e) { if (e instanceof XErr) return x(1); throw e; } }
            case 'IFNA': { try { const v = x(0); if (v instanceof XErr && v.c === '#N/A') return x(1); return v; } catch (e) { if (e instanceof XErr && e.c === '#N/A') return x(1); throw e; } }
            case 'ISERROR': case 'ISERR': { try { return x(0) instanceof XErr; } catch (e) { if (e instanceof XErr) return true; throw e; } }
            case 'ISNUMBER': { try { return typeof x(0) === 'number'; } catch (e) { if (e instanceof XErr) return false; throw e; } }
            case 'ISTEXT': { try { return typeof x(0) === 'string'; } catch (e) { if (e instanceof XErr) return false; throw e; } }
            case 'ISBLANK': { const v = x(0); return vacio(v); }
            case 'AND': { let r = true; for (const a of A) { const v = ev(a); if (rango(v)) { for (const y of celdas(v)) if (typeof y === 'boolean' || typeof y === 'number') r = r && aBool(y); } else r = r && aBool(v); } return r; }
            case 'OR': { let r = false; for (const a of A) { const v = ev(a); if (rango(v)) { for (const y of celdas(v)) if (typeof y === 'boolean' || typeof y === 'number') r = r || aBool(y); } else r = r || aBool(v); } return r; }
            case 'NOT': return !aBool(x(0));
            case 'TRUE': return true;
            case 'FALSE': return false;
            case 'NA': throw ERR('#N/A');
            case 'N': { const v = x(0); return typeof v === 'number' ? v : typeof v === 'boolean' ? +v : 0; }
            case 'VALUE': return aNum(x(0));
            case 'PMT': return pmt(n(0), n(1), n(2), opc(A, 3, 0), opc(A, 4, 0));
            case 'FV': return fvf(n(0), n(1), n(2), opc(A, 3, 0), opc(A, 4, 0));
            case 'PV': { const r = n(0), nn = n(1), p = n(2), fv = opc(A, 3, 0), t = opc(A, 4, 0); return r === 0 ? -(fv + p * nn) : -(fv + p * (1 + r * t) * (Math.pow(1 + r, nn) - 1) / r) / Math.pow(1 + r, nn); }
            case 'NPER': { const r = n(0), p = n(1), pv = n(2), fv = opc(A, 3, 0), t = opc(A, 4, 0); if (r === 0) return -(pv + fv) / p; const v = Math.log((p * (1 + r * t) - fv * r) / (p * (1 + r * t) + pv * r)) / Math.log(1 + r); if (!Number.isFinite(v)) throw ERR('#NUM!'); return v; }
            case 'IPMT': return ipmt(n(0), n(1), n(2), n(3), opc(A, 4, 0), opc(A, 5, 0));
            case 'PPMT': { const r = n(0), per = n(1), nn = n(2), pv = n(3), fv = opc(A, 4, 0), t = opc(A, 5, 0); return pmt(r, nn, pv, fv, t) - ipmt(r, per, nn, pv, fv, t); }
            case 'RATE': {
              const nn = n(0), p = n(1), pv = n(2), fv = opc(A, 3, 0), t = opc(A, 4, 0);
              let r = opc(A, 5, 0.1);
              const f = (y) => (Math.abs(y) < 1e-10 ? pv + p * nn + fv : pv * Math.pow(1 + y, nn) + p * (1 + y * t) * (Math.pow(1 + y, nn) - 1) / y + fv);
              for (let k = 0; k < 100; k++) {
                const v = f(r), d = (f(r + 1e-7) - v) / 1e-7;
                if (!Number.isFinite(d) || d === 0) break;
                const r2 = r - v / d;
                if (Math.abs(r2 - r) < 1e-12) return r2;
                r = r2;
              }
              if (Math.abs(f(r)) < 1e-6) return r;
              throw ERR('#NUM!');
            }
            case 'EFFECT': { const r = n(0), m = Math.trunc(n(1)); return Math.pow(1 + r / m, m) - 1; }
            case 'NOMINAL': { const r = n(0), m = Math.trunc(n(1)); return m * (Math.pow(1 + r, 1 / m) - 1); }
            case 'CHOOSE': { const i = Math.trunc(n(0)); if (i < 1 || i >= A.length) throw ERR('#VALUE!'); return escalar(A[i]); }
            case 'VLOOKUP': case 'HLOOKUP': {
              const v = x(0), t = tabla(A[1]), k = Math.trunc(n(2)) - 1, aprox = A.length > 3 && A[3].k !== 'vacio' ? aBool(x(3)) : true;
              const vert = nodo.v === 'VLOOKUP';
              const largo = vert ? t.r2 - t.r1 + 1 : t.c2 - t.c1 + 1;
              const ancho = vert ? t.c2 - t.c1 + 1 : t.r2 - t.r1 + 1;
              if (k < 0 || k >= ancho) throw ERR('#REF!');
              const clave = (i) => (vert ? val(t, i, 0) : val(t, 0, i));
              let pos = -1;
              if (aprox) { for (let i = 0; i < largo; i++) { const c = clave(i); if (vacio(c)) continue; if (typeof c !== typeof v) continue; if (comparar(c, v) <= 0) pos = i; else break; } } else { for (let i = 0; i < largo; i++) if (comparar(clave(i), v) === 0 && typeof clave(i) === typeof v) { pos = i; break; } }
              if (pos < 0) throw ERR('#N/A');
              return vert ? val(t, pos, k) : val(t, k, pos);
            }
            case 'MATCH': {
              const v = x(0), t = tabla(A[1]), tipo = opc(A, 2, 1);
              const lista = [...(function* () { for (let r = t.r1; r <= t.r2; r++) for (let c = t.c1; c <= t.c2; c++) yield lector(t.hi, r, c); })()];
              let pos = -1;
              if (tipo === 0) pos = lista.findIndex((c) => typeof c === typeof v && comparar(c, v) === 0);
              else if (tipo > 0) { for (let i = 0; i < lista.length; i++) { if (vacio(lista[i]) || typeof lista[i] !== typeof v) continue; if (comparar(lista[i], v) <= 0) pos = i; else break; } }
              else { for (let i = 0; i < lista.length; i++) { if (vacio(lista[i]) || typeof lista[i] !== typeof v) continue; if (comparar(lista[i], v) >= 0) pos = i; else break; } }
              if (pos < 0) throw ERR('#N/A');
              return pos + 1;
            }
            case 'INDEX': {
              const t = tabla(A[0]);
              let f = Math.trunc(opc(A, 1, 0)), c = Math.trunc(opc(A, 2, 0));
              const filas = t.r2 - t.r1 + 1, cols = t.c2 - t.c1 + 1;
              if (A.length === 2 && filas === 1) { c = f; f = 1; }
              if (f === 0 && filas === 1) f = 1;
              if (c === 0 && cols === 1) c = 1;
              if (f < 1 || c < 1 || f > filas || c > cols) throw ERR('#REF!');
              return val(t, f - 1, c - 1);
            }
            case 'ROWS': { const t = tabla(A[0]); return t.r2 - t.r1 + 1; }
            case 'COLUMNS': { const t = tabla(A[0]); return t.c2 - t.c1 + 1; }
            case 'SUMIF': case 'COUNTIF': case 'AVERAGEIF': {
              const t = tabla(A[0]), ok = criterio(x(1));
              const s = nodo.v !== 'COUNTIF' && A[2] ? tabla(A[2]) : t;
              let suma = 0, k = 0;
              for (let i = 0; i <= t.r2 - t.r1; i++) for (let j = 0; j <= t.c2 - t.c1; j++) {
                if (!ok(val(t, i, j))) continue;
                k++;
                const y = val(s, i, j);
                if (y instanceof XErr) throw y;
                if (typeof y === 'number') suma += y;
              }
              if (nodo.v === 'COUNTIF') return k;
              if (nodo.v === 'AVERAGEIF') { if (!k) throw ERR('#DIV/0!'); return suma / k; }
              return suma;
            }
            case 'CONCATENATE': case 'CONCAT': { let s = ''; for (const a of A) { const v = ev(a); if (rango(v)) { for (const y of celdas(v)) s += aTxt(y); } else s += aTxt(v); } return s; }
            case 'LEN': return aTxt(x(0)).length;
            case 'LEFT': return aTxt(x(0)).slice(0, opc(A, 1, 1));
            case 'RIGHT': { const s = aTxt(x(0)), k = opc(A, 1, 1); return k ? s.slice(-k) : ''; }
            case 'MID': return aTxt(x(0)).substr(n(1) - 1, n(2));
            case 'UPPER': return aTxt(x(0)).toUpperCase();
            case 'LOWER': return aTxt(x(0)).toLowerCase();
            case 'TRIM': return aTxt(x(0)).trim().replace(/ +/g, ' ');
            case 'TEXT': { const v = x(0); return XLSX.SSF.format(aTxt(x(1)), typeof v === 'number' ? v : aTxt(v)); }
            case 'FIXED': return redondear(n(0), opc(A, 1, 2)).toLocaleString('en-US', { minimumFractionDigits: Math.max(0, opc(A, 1, 2)), maximumFractionDigits: Math.max(0, opc(A, 1, 2)), useGrouping: !(A[2] && aBool(x(2))) });
            case 'DATE': return serial(Math.trunc(n(0)), Math.trunc(n(1)), Math.trunc(n(2)));
            case 'TODAY': { const d = new Date(); return serial(d.getFullYear(), d.getMonth() + 1, d.getDate()); }
            case 'NOW': { const d = new Date(); return serial(d.getFullYear(), d.getMonth() + 1, d.getDate()) + (d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds()) / 86400; }
            case 'YEAR': return deSerial(n(0)).getUTCFullYear();
            case 'MONTH': return deSerial(n(0)).getUTCMonth() + 1;
            case 'DAY': return deSerial(n(0)).getUTCDate();
            case 'EDATE': case 'EOMONTH': {
              const d = deSerial(n(0)), m = Math.trunc(n(1));
              if (nodo.v === 'EOMONTH') return serial(d.getUTCFullYear(), d.getUTCMonth() + 2 + m, 0);
              const y = d.getUTCFullYear(), mm = d.getUTCMonth() + 1 + m;
              const ultimo = new Date(Date.UTC(y, mm, 0)).getUTCDate();
              return serial(y, mm, Math.min(d.getUTCDate(), ultimo));
            }
            default: throw new NoSoportado('función ' + nodo.v);
          }
        }
      }
      throw new NoSoportado('nodo ' + nodo.k);
    }
    const calcular = (f, hi, lector) => {
      try {
        const v = evaluar(ast(f), hi, lector);
        if (rango(v)) { if (v.r1 === v.r2 && v.c1 === v.c2) return lector(v.hi, v.r1, v.c1); throw new NoSoportado('rango como resultado'); }
        if (typeof v === 'number' && !Number.isFinite(v)) return ERR('#NUM!');
        return vacio(v) ? 0 : v;
      } catch (e) {
        if (e instanceof XErr) return e;
        throw e;
      }
    };
    return { hojas, celda, limites, valorGuardado, calcular, ast, refA };
  }

  const igual = (a, b) => {
    if (a instanceof XErr || b instanceof XErr) return a instanceof XErr && b instanceof XErr && a.c === b.c;
    if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
    if (vacio(a) || vacio(b)) return (vacio(a) || a === '' || a === 0) && (vacio(b) || b === '' || b === 0);
    return a === b;
  };

  /* Revisa el libro: cada fórmula recalculada con los valores guardados debe dar lo mismo que Excel. */
  function revisar(XLSX, L) {
    const problemas = [];
    const referidas = new Set();
    let formulas = 0;
    const guardado = (hi, r, c) => L.valorGuardado(L.celda(hi, r, c));
    const anotarRefs = (nodo, hi) => {
      if (!nodo || typeof nodo !== 'object') return;
      if (nodo.k === 'ref') {
        try {
          const rg = L.refA(nodo.x, hi);
          const tam = (rg.r2 - rg.r1 + 1) * (rg.c2 - rg.c1 + 1);
          if (tam <= 12) for (let r = rg.r1; r <= rg.r2; r++) for (let c = rg.c1; c <= rg.c2; c++) referidas.add(rg.hi + '!' + r + ',' + c);
        } catch (e) { /* referencia rota: la fórmula ya da #REF! */ }
      }
      if (nodo.k === 'name') { /* los nombres se resuelven al calcular */ }
      (nodo.args || []).forEach((a) => anotarRefs(a, hi));
      ['a', 'b'].forEach((k) => nodo[k] && typeof nodo[k] === 'object' && anotarRefs(nodo[k], hi));
    };
    L.hojas.forEach((h, hi) => {
      Object.keys(h.ws).forEach((k) => {
        if (k[0] === '!') return;
        const cel = h.ws[k];
        if (!cel.f) return;
        formulas++;
        const { r, c } = XLSX.utils.decode_cell(k);
        if (cel.F && cel.F !== k + ':' + k && cel.F !== k) { problemas.push(`${h.nombre}!${k}: fórmula matricial`); return; }
        try {
          anotarRefs(L.ast(cel.f), hi);
          if (VOLATILES.test(cel.f)) return;
          const v = L.calcular(cel.f, hi, guardado);
          const g = L.valorGuardado(cel);
          if (g !== null && !igual(v, g)) problemas.push(`${h.nombre}!${k}: el CRM da ${v} y Excel ${g}`);
        } catch (e) {
          problemas.push(`${h.nombre}!${k}: ${e.message}`);
        }
        void r; void c;
      });
    });
    return { problemas, referidas, formulas };
  }

  /* ---------------- Pantalla ---------------- */
  C.verExcel = async (meta, blob, abrirFuera) => {
    let XLSX, wb;
    try {
      XLSX = await cargarLib();
      wb = XLSX.read(await blob.arrayBuffer(), { cellFormula: true, cellNF: true, cellStyles: true });
    } catch (e) {
      console.error(e);
      C.toast('No se pudo leer este archivo en el CRM; se abre en tu app de hojas de cálculo.', 'err');
      return abrirFuera();
    }
    const L = crearLibro(XLSX, wb);
    const rev = revisar(XLSX, L);
    const vivo = rev.formulas > 0 && rev.problemas.length === 0;
    if (rev.problemas.length) console.info('Simulador sin recalcular en el CRM:', rev.problemas.slice(0, 20));
    const visibles = L.hojas.map((h, i) => i).filter((i) => !(wb.Workbook && wb.Workbook.Sheets && wb.Workbook.Sheets[i] && wb.Workbook.Sheets[i].Hidden));
    let hojaActual = visibles[0] || 0;
    const cambios = new Map(); // 'hi!r,c' → valor que escribió el asesor
    let memo = new Map();
    const lector = (hi, r, c) => {
      const k = hi + '!' + r + ',' + c;
      if (cambios.has(k)) return cambios.get(k);
      const cel = L.celda(hi, r, c);
      if (!cel) return null;
      if (!cel.f || !vivo) return L.valorGuardado(cel);
      if (memo.has(k)) { const m = memo.get(k); return m === memo ? L.valorGuardado(cel) : m; }
      memo.set(k, memo); // en cálculo (si hay ciclo se usa lo guardado)
      let v;
      try { v = L.calcular(cel.f, hi, lector); } catch (e) { v = L.valorGuardado(cel); }
      memo.set(k, v);
      return v;
    };
    const formato = (cel, v) => {
      if (v instanceof XErr) return v.c;
      if (vacio(v)) return '';
      if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
      if (typeof v === 'string') return v;
      try { return XLSX.SSF.format((cel && cel.z) || 'General', v); } catch (e) { return String(v); }
    };
    const editable = (hi, r, c) => {
      if (!vivo) return false;
      const cel = L.celda(hi, r, c);
      if (cel && cel.f) return false;
      return rev.referidas.has(hi + '!' + r + ',' + c) && (!cel || cel.t === 'n' || cel.t === 's' || cel.t === 'z' || cel.t === 'b');
    };
    const leer = (texto, cel) => {
      const s = texto.trim();
      if (s === '') return null;
      const z = (cel && cel.z) || '';
      const fecha = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
      if (fecha && XLSX.SSF.is_date(z || 'General')) { const y = +fecha[3] < 100 ? 2000 + +fecha[3] : +fecha[3]; return serial(y, +fecha[2], +fecha[1]); }
      const limpio = s.replace(/[$\s,]/g, '');
      if (/^-?(\d+\.?\d*|\.\d+)%?$/.test(limpio)) {
        const num = parseFloat(limpio);
        return limpio.endsWith('%') || /%/.test(z) ? num / 100 : num;
      }
      if (cel && cel.t === 'n') return undefined; // número inválido
      return s;
    };

    const pintar = (m) => {
      const hi = hojaActual;
      const ws = L.hojas[hi].ws;
      const lim = L.limites(hi);
      // Recorta filas y columnas vacías del final.
      let maxR = -1, maxC = -1;
      Object.keys(ws).forEach((k) => { if (k[0] === '!') return; const a = XLSX.utils.decode_cell(k); const cel = ws[k]; if (cel.t === 'z' && !cel.f) return; if (a.r > maxR) maxR = a.r; if (a.c > maxC) maxC = a.c; });
      (ws['!merges'] || []).forEach((mg) => { maxR = Math.max(maxR, mg.e.r); maxC = Math.max(maxC, mg.e.c); });
      maxR = Math.min(maxR, lim.e.r, lim.s.r + 1500);
      maxC = Math.min(maxC, lim.e.c, lim.s.c + 50);
      const cols = ws['!cols'] || [], filas = ws['!rows'] || [];
      const tapadas = new Set(), span = new Map();
      (ws['!merges'] || []).forEach((mg) => {
        span.set(mg.s.r + ',' + mg.s.c, { rs: mg.e.r - mg.s.r + 1, cs: mg.e.c - mg.s.c + 1 });
        for (let r = mg.s.r; r <= mg.e.r; r++) for (let c = mg.s.c; c <= mg.e.c; c++) if (r !== mg.s.r || c !== mg.s.c) tapadas.add(r + ',' + c);
      });
      const colVis = [];
      for (let c = lim.s.c; c <= maxC; c++) if (!(cols[c] && cols[c].hidden)) colVis.push(c);
      let html = '<colgroup>' + colVis.map((c) => { const w = cols[c] && (cols[c].wpx || (cols[c].wch && cols[c].wch * 7.5)); return `<col style="width:${Math.round(Math.max(28, Math.min(w || 80, 420)))}px">`; }).join('') + '</colgroup>';
      for (let r = lim.s.r; r <= maxR; r++) {
        if (filas[r] && filas[r].hidden) continue;
        html += '<tr>';
        for (const c of colVis) {
          const k = r + ',' + c;
          if (tapadas.has(k)) continue;
          const sp = span.get(k);
          const cel = L.celda(hi, r, c);
          const v = lector(hi, r, c);
          const fill = cel && cel.s && cel.s.patternType === 'solid' && cel.s.fgColor && cel.s.fgColor.rgb ? `background:#${String(cel.s.fgColor.rgb).slice(-6)};` : '';
          const num = typeof v === 'number';
          const attrs = `${sp ? ` rowspan="${sp.rs}" colspan="${sp.cs}"` : ''} style="${fill}${num ? 'text-align:right;' : ''}"`;
          if (editable(hi, r, c)) {
            html += `<td class="xl-in"${attrs}><input data-xl="${hi}!${r},${c}" value="${C.esc(formato(cel, v))}" inputmode="${num || !cel ? 'decimal' : 'text'}" autocomplete="off" aria-label="${XLSX.utils.encode_cell({ r, c })}"></td>`;
          } else {
            html += `<td data-xc="${r},${c}"${attrs}>${C.esc(formato(cel, v))}</td>`;
          }
        }
        html += '</tr>';
      }
      m.querySelector('[data-xl-tabla]').innerHTML = html;
      C.$$('[data-xl-hoja]', m).forEach((b) => b.classList.toggle('on', +b.dataset.xlHoja === hi));
      m.querySelector('[data-xl-reset]').hidden = !cambios.size;
    };
    const refrescarValores = (m) => {
      memo = new Map();
      const hi = hojaActual;
      C.$$('[data-xc]', m).forEach((td) => {
        const [r, c] = td.dataset.xc.split(',').map(Number);
        const cel = L.celda(hi, r, c);
        if (cel && cel.f) td.textContent = formato(cel, lector(hi, r, c));
      });
      m.querySelector('[data-xl-reset]').hidden = !cambios.size;
    };

    const aviso = vivo
      ? '<p class="small muted xl-nota">Cambia los datos en <span class="xl-muestra">amarillo</span> y el simulador recalcula al momento. Los cambios no se guardan: al cerrarlo vuelve a como estaba.</p>'
      : rev.formulas
        ? '<p class="small xl-nota xl-fijo">Este simulador usa fórmulas que el CRM todavía no sabe recalcular, así que se muestra tal como se guardó. Para cambiar datos, ábrelo en Excel.</p>'
        : '';
    const m = C.modal({
      title: meta.nombre,
      size: 'xl',
      body: `${aviso}${visibles.length > 1 ? `<div class="filters xl-hojas">${visibles.map((i) => `<button class="fchip" data-xl-hoja="${i}">${C.esc(L.hojas[i].nombre)}</button>`).join('')}</div>` : ''}
        <div class="xl-wrap"><table class="xl-tabla" data-xl-tabla></table></div>`,
      footer: `<button class="btn" data-xl-reset hidden>Volver a los datos originales</button><button class="btn" data-xl-fuera>${C.icon('share', 15)}Abrir en Excel</button><button class="btn btn-primary" data-close>Cerrar</button>`,
      onMount: (w) => {
        w.classList.add('xl-overlay');
        pintar(w);
        C.on(w, 'click', '[data-xl-hoja]', (e, b) => { hojaActual = +b.dataset.xlHoja; pintar(w); });
        C.on(w, 'click', '[data-xl-fuera]', () => abrirFuera());
        C.on(w, 'click', '[data-xl-reset]', () => { cambios.clear(); memo = new Map(); pintar(w); });
        C.on(w, 'focusin', '[data-xl]', (e, inp) => setTimeout(() => inp.select(), 0));
        C.on(w, 'keydown', '[data-xl]', (e, inp) => {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          const todos = C.$$('[data-xl]', w);
          const sig = todos[todos.indexOf(inp) + 1];
          if (sig) sig.focus(); else inp.blur();
        });
        C.on(w, 'change', '[data-xl]', (e, inp) => {
          const [hi, rc] = inp.dataset.xl.split('!');
          const [r, c] = rc.split(',').map(Number);
          const cel = L.celda(+hi, r, c);
          const v = leer(inp.value, cel);
          if (v === undefined) { C.toast('Escribe un número', 'err'); inp.value = formato(cel, lector(+hi, r, c)); return; }
          cambios.set(inp.dataset.xl, v);
          inp.value = formato(cel, v);
          refrescarValores(w);
        });
      },
    });
    return m;
  };
  // Para pruebas
  C._excel = { parsear, tokenizar, crearLibro, revisar, cargarLib };
})(window.CRM);
