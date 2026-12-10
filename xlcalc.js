/* xlcalc.js — motor de cálculo mínimo con la semántica de Excel para las plantillas de alta de SEIDOR.
   Cubre las funciones que usa la plantilla (IF, IFERROR, AND, OR, SUM, MIN, MAX, VLOOKUP, MATCH, INDEX, SUMIF, COUNTIF,
   COUNTA, COUNTBLANK, SUMPRODUCT, SUBTOTAL(9), ISNUMBER, ROUND, ROUNDUP, TEXT, TODAY, TRUE/FALSE).
   Uso: const m = new XlModel(sheets); m.get('Hoja','A1'); m.set('Hoja','A1',valor);
   sheets = { 'Hoja': { 'A1': { v: 5 } | { f: 'SUM(B1:B3)' } , ... } }  (las fórmulas van sin el "=") */
(function (root) {
  'use strict';
  class XlErr { constructor(code) { this.code = code; } toString() { return this.code; } }
  const E = { VALUE: new XlErr('#VALUE!'), NA: new XlErr('#N/A'), REF: new XlErr('#REF!'), DIV0: new XlErr('#DIV/0!'), NAME: new XlErr('#NAME?'), NUM: new XlErr('#NUM!') };
  const isErr = v => v instanceof XlErr;
  class Arr { constructor(rows, org) { this.rows = rows; this.h = rows.length; this.w = rows.length ? rows[0].length : 0; this.org = org || null; } }
  const isArr = v => v instanceof Arr;

  // ---------- referencias A1 ----------
  function colNum(s) { let n = 0; for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64); return n; }
  function colName(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function parseA1(a) { const m = /^\$?([A-Z]{1,3})\$?(\d+)$/.exec(a); return m ? { c: colNum(m[1]), r: +m[2] } : null; }

  // ---------- tokenizer + parser ----------
  function tokenize(src) {
    const t = []; let i = 0; const n = src.length;
    while (i < n) {
      const ch = src[i];
      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i++; continue; }
      if (ch === '"') { let s = ''; i++; while (i < n) { if (src[i] === '"') { if (src[i + 1] === '"') { s += '"'; i += 2; continue; } break; } s += src[i++]; } i++; t.push({ k: 'str', v: s }); continue; }
      if (ch === "'") { // hoja entre comillas
        let s = ''; i++; while (i < n) { if (src[i] === "'") { if (src[i + 1] === "'") { s += "'"; i += 2; continue; } break; } s += src[i++]; } i++;
        if (src[i] !== '!') throw new Error('Ref de hoja inválida'); i++;
        const m = /^\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?/.exec(src.slice(i)); if (!m) throw new Error('Ref inválida');
        t.push({ k: 'ref', sheet: s, v: m[0] }); i += m[0].length; continue;
      }
      if (/[0-9.]/.test(ch)) { const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(src.slice(i)); t.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if (/[\p{L}_$]/u.test(ch)) {
        let m = /^([\p{L}_][\p{L}0-9_\.]*)!(\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?)/u.exec(src.slice(i));
        if (m) { t.push({ k: 'ref', sheet: m[1], v: m[2] }); i += m[0].length; continue; }
        m = /^\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?(?![A-Za-z0-9_\(])/.exec(src.slice(i));
        if (m) { t.push({ k: 'ref', sheet: null, v: m[0] }); i += m[0].length; continue; }
        m = /^[\p{L}_][\p{L}0-9_\.]*/u.exec(src.slice(i)); const name = m[0]; i += name.length;
        if (src[i] === '(') t.push({ k: 'fn', v: name.toUpperCase() }); else t.push({ k: 'id', v: name.toUpperCase() });
        continue;
      }
      const two = src.substr(i, 2);
      if (two === '<>' || two === '>=' || two === '<=') { t.push({ k: 'op', v: two }); i += 2; continue; }
      if ('+-*/^&=<>(),%'.includes(ch)) { t.push({ k: 'op', v: ch }); i++; continue; }
      throw new Error('Carácter no soportado: ' + ch);
    }
    return t;
  }
  function parse(src) {
    const t = tokenize(src); let p = 0;
    const peek = () => t[p], next = () => t[p++];
    const isOp = v => t[p] && t[p].k === 'op' && t[p].v === v;
    function pCmp() { let l = pCat(); while (t[p] && t[p].k === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(t[p].v)) { const o = next().v; l = { n: 'bin', o, l, r: pCat() }; } return l; }
    function pCat() { let l = pAdd(); while (isOp('&')) { next(); l = { n: 'bin', o: '&', l, r: pAdd() }; } return l; }
    function pAdd() { let l = pMul(); while (isOp('+') || isOp('-')) { const o = next().v; l = { n: 'bin', o, l, r: pMul() }; } return l; }
    function pMul() { let l = pPow(); while (isOp('*') || isOp('/')) { const o = next().v; l = { n: 'bin', o, l, r: pPow() }; } return l; }
    function pPow() { let l = pUn(); while (isOp('^')) { next(); l = { n: 'bin', o: '^', l, r: pUn() }; } return l; }
    function pUn() { if (isOp('-')) { next(); return { n: 'neg', e: pUn() }; } if (isOp('+')) { next(); return pUn(); } return pPct(); }
    function pPct() { let e = pPrim(); while (isOp('%')) { next(); e = { n: 'pct', e }; } return e; }
    function pPrim() {
      const tk = next(); if (!tk) throw new Error('Fórmula incompleta');
      if (tk.k === 'num') return { n: 'num', v: tk.v };
      if (tk.k === 'str') return { n: 'str', v: tk.v };
      if (tk.k === 'ref') return { n: 'ref', sheet: tk.sheet, v: tk.v.replace(/\$/g, '') };
      if (tk.k === 'id') { if (tk.v === 'TRUE') return { n: 'bool', v: true }; if (tk.v === 'FALSE') return { n: 'bool', v: false }; return { n: 'err', v: E.NAME }; }
      if (tk.k === 'fn') {
        next(); const args = [];
        if (isOp(')')) { next(); return { n: 'fn', name: tk.v, args }; }
        for (;;) { if (isOp(',') || isOp(')')) args.push({ n: 'empty' }); else args.push(pCmp()); if (isOp(',')) { next(); continue; } if (isOp(')')) { next(); break; } throw new Error('Se esperaba , o )'); }
        return { n: 'fn', name: tk.v, args };
      }
      if (tk.k === 'op' && tk.v === '(') { const e = pCmp(); if (!isOp(')')) throw new Error('Falta )'); next(); return e; }
      throw new Error('Token inesperado ' + tk.v);
    }
    const ast = pCmp(); if (p < t.length) throw new Error('Sobran tokens'); return ast;
  }

  // ---------- conversiones ----------
  function numStr(n) { if (!isFinite(n)) return String(n); let s = Number(n.toPrecision(15)).toString(); if (/e/.test(s)) { s = s.replace(/e([+-])(\d)$/, 'E$10$2').replace(/e/, 'E'); } return s; }
  function toNum(v) {
    if (isErr(v)) return v; if (typeof v === 'number') return v; if (v === null || v === undefined) return 0; if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') { const s = v.trim(); if (s === '') return E.VALUE; const x = Number(s.replace(/,/g, '')); if (!isNaN(x) && /^[+-]?(\d|\.\d)/.test(s)) return x; if (/^[+-]?\d+(\.\d+)?%$/.test(s)) return parseFloat(s) / 100; return E.VALUE; }
    return E.VALUE;
  }
  function toStr(v) { if (isErr(v)) return v; if (v === null || v === undefined) return ''; if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE'; if (typeof v === 'number') return numStr(v); return String(v); }
  function toBool(v) {
    if (isErr(v)) return v; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === null || v === undefined) return false;
    if (typeof v === 'string') { const u = v.toUpperCase(); if (u === 'TRUE') return true; if (u === 'FALSE') return false; return E.VALUE; } return E.VALUE;
  }
  function rank(v) { return typeof v === 'number' ? 1 : typeof v === 'string' ? 2 : 3; }
  function cmp(a, b) {
    if (a === null || a === undefined) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === null || b === undefined) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    const ra = rank(a), rb = rank(b); if (ra !== rb) return ra < rb ? -1 : 1;
    if (ra === 2) { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; }
    return a < b ? -1 : a > b ? 1 : 0;
  }
  function map2(a, b, f) {
    if (!isArr(a) && !isArr(b)) return f(a, b);
    const A = isArr(a) ? a : null, B = isArr(b) ? b : null;
    const h = Math.max(A ? A.h : 1, B ? B.h : 1), w = Math.max(A ? A.w : 1, B ? B.w : 1); const out = [];
    for (let i = 0; i < h; i++) { const row = []; for (let j = 0; j < w; j++) {
      const x = A ? (A.h === 1 ? A.rows[0][A.w === 1 ? 0 : j] : (A.w === 1 ? A.rows[i][0] : (i < A.h && j < A.w ? A.rows[i][j] : E.NA))) : a;
      const y = B ? (B.h === 1 ? B.rows[0][B.w === 1 ? 0 : j] : (B.w === 1 ? B.rows[i][0] : (i < B.h && j < B.w ? B.rows[i][j] : E.NA))) : b;
      row.push(f(x, y)); } out.push(row); }
    return new Arr(out);
  }
  function map1(a, f) { return isArr(a) ? new Arr(a.rows.map(r => r.map(f))) : f(a); }
  const scalar = v => isArr(v) ? (v.h && v.w ? v.rows[0][0] : E.VALUE) : v;
  function arith(o, x, y) {
    if (isErr(x)) return x; if (isErr(y)) return y;
    const a = toNum(x); if (isErr(a)) return a; const b = toNum(y); if (isErr(b)) return b;
    switch (o) { case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return b === 0 ? E.DIV0 : a / b;
      case '^': { const r = Math.pow(a, b); return isNaN(r) ? E.NUM : r; } }
  }
  function compare(o, x, y) {
    if (isErr(x)) return x; if (isErr(y)) return y; const c = cmp(x, y);
    switch (o) { case '=': return c === 0; case '<>': return c !== 0; case '<': return c < 0; case '>': return c > 0; case '<=': return c <= 0; case '>=': return c >= 0; }
  }
  function roundHalfAway(x, n) { const f = Math.pow(10, n); const s = x < 0 ? -1 : 1; const v = Math.abs(x) * f; return s * Math.round(Number((v + 1e-9 * Math.max(1, v)).toPrecision(15))) / f; }
  function roundUp(x, n) { const f = Math.pow(10, n); const s = x < 0 ? -1 : 1; const v = Number((Math.abs(x) * f).toPrecision(14)); return s * Math.ceil(v) / f; }

  // ---------- TEXT ----------
  function fmtText(v, fmt) {
    const x = toNum(v); if (isErr(x)) return x; const f = String(fmt);
    const pct = /%/.test(f); let val = pct ? x * 100 : x;
    const m = /([0#,]*)(?:\.([0#]*))?/.exec(f.replace(/%/g, '')); const dec = m && m[2] ? m[2].length : 0; const grp = m && /,/.test(m[1]);
    let s = roundHalfAway(Math.abs(val), dec).toFixed(dec);
    if (grp) { const [i, d] = s.split('.'); s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : ''); }
    const neg = val < 0 && Number(s.replace(/,/g, '')) !== 0;
    const pre = f.match(/^[^0#,.]*/)[0].replace(/"/g, ''); const suf = (pct ? '%' : '');
    return (neg ? '-' : '') + pre + s + suf;
  }

  // ---------- criterios (SUMIF/COUNTIF) ----------
  function mkCrit(c) {
    let op = '=', val = c;
    if (typeof c === 'string') { const m = /^(<>|>=|<=|=|>|<)(.*)$/.exec(c); if (m) { op = m[1]; val = m[2]; } }
    let num = (typeof val === 'number') ? val : (typeof val === 'string' && val.trim() !== '' && !isNaN(Number(val)) ? Number(val) : null);
    const wild = typeof val === 'string' && /[*?]/.test(val) && num === null; const re = wild ? new RegExp('^' + val.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i') : null;
    return x => {
      if (isErr(x)) return false;
      if (num !== null) { if (typeof x !== 'number') return op === '<>'; const d = x - num; return op === '=' ? d === 0 : op === '<>' ? d !== 0 : op === '>' ? d > 0 : op === '<' ? d < 0 : op === '>=' ? d >= 0 : d <= 0; }
      if (val === '' && op === '=') return x === null || x === undefined || x === '';
      if (typeof x !== 'string') { return op === '<>'; }
      if (re) return op === '<>' ? !re.test(x) : re.test(x);
      const a = x.toLowerCase(), b = String(val).toLowerCase(); return op === '=' ? a === b : op === '<>' ? a !== b : op === '>' ? a > b : op === '<' ? a < b : op === '>=' ? a >= b : a <= b;
    };
  }
  const flat = v => isArr(v) ? [].concat(...v.rows) : [v];

  // ---------- modelo ----------
  class XlModel {
    constructor(sheets, opts) {
      this.sheets = sheets; this.opts = opts || {}; this.ast = {}; this.cache = new Map(); this.stack = new Set();
      this.today = this.opts.today != null ? this.opts.today : Math.floor((Date.now() - new Date(1899, 11, 30).getTime()) / 86400000);
      this.names = Object.keys(sheets); this.lc = {}; this.names.forEach(n => this.lc[n.toLowerCase()] = n);
    }
    set(sheet, ref, v) { const s = this.sheets[sheet] || (this.sheets[sheet] = {}); if (v === null || v === undefined || v === '') { const c = s[ref]; if (c) { const n = Object.assign({}, c); delete n.v; s[ref] = n; } } else s[ref] = Object.assign({}, s[ref] || {}, { v }); this.cache.clear(); }
    clear() { this.cache.clear(); }
    get(sheet, ref) {
      const key = sheet + '!' + ref; if (this.cache.has(key)) return this.cache.get(key);
      const cell = (this.sheets[sheet] || {})[ref]; let val;
      if (!cell) val = null;
      else if (cell.f !== undefined && cell.f !== null) {
        if (this.stack.has(key)) return E.REF; this.stack.add(key); const prevCur = this.cur; { const pp = parseA1(ref); this.cur = { sheet, r: pp.r, c: pp.c }; }
        try { let ast = this.ast[key]; if (!ast) ast = this.ast[key] = parse(cell.f); val = this.ev(ast, sheet); if (isArr(val)) val = val.h && val.w ? val.rows[0][0] : E.VALUE; }
        catch (e) { val = E.NAME; if (this.opts.debug) console.error(key, cell.f, e.message); }
        this.stack.delete(key); this.cur = prevCur;
        if (val === undefined) val = null;
      } else val = cell.v === undefined ? null : cell.v;
      this.cache.set(key, val); return val;
    }
    range(sheet, a) {
      const [p, q] = a.split(':'); const A = parseA1(p), B = q ? parseA1(q) : A; if (!A || !B) return E.REF;
      const r1 = Math.min(A.r, B.r), r2 = Math.max(A.r, B.r), c1 = Math.min(A.c, B.c), c2 = Math.max(A.c, B.c);
      if (r1 === r2 && c1 === c2 && !q) return this.get(sheet, a);
      const rows = []; for (let r = r1; r <= r2; r++) { const row = []; for (let c = c1; c <= c2; c++) row.push(this.get(sheet, colName(c) + r)); rows.push(row); }
      return new Arr(rows, { sheet, r: r1, c: c1 });
    }
    sheetOf(name, cur) { if (!name) return cur; return this.lc[name.toLowerCase()] || null; }
    ev(n, sh) {
      switch (n.n) {
        case 'num': case 'str': case 'bool': return n.v;
        case 'empty': return null;
        case 'err': return n.v;
        case 'ref': { const s = this.sheetOf(n.sheet, sh); if (!s) return E.REF; return this.range(s, n.v); }
        case 'neg': return map1(this.ev(n.e, sh), v => { const x = toNum(v); return isErr(x) ? x : -x; });
        case 'pct': return map1(this.ev(n.e, sh), v => { const x = toNum(v); return isErr(x) ? x : x / 100; });
        case 'bin': {
          const a = this.ev(n.l, sh), b = this.ev(n.r, sh); const o = n.o;
          if (o === '&') return map2(a, b, (x, y) => { if (isErr(x)) return x; if (isErr(y)) return y; return toStr(x) + toStr(y); });
          if (['=', '<>', '<', '>', '<=', '>='].includes(o)) return map2(a, b, (x, y) => compare(o, x, y));
          return map2(a, b, (x, y) => arith(o, x, y));
        }
        case 'fn': return this.fn(n, sh);
      }
      return E.VALUE;
    }
    imp(v) { // intersección implícita de Excel: un rango donde se espera un solo valor
      if (!isArr(v)) return v; if (v.h === 1 && v.w === 1) return v.rows[0][0]; const cur = this.cur, o = v.org;
      if (cur && o && o.sheet === cur.sheet) { if (v.w === 1 && cur.r >= o.r && cur.r < o.r + v.h) return v.rows[cur.r - o.r][0]; if (v.h === 1 && cur.c >= o.c && cur.c < o.c + v.w) return v.rows[0][cur.c - o.c]; }
      return E.VALUE;
    }
    nums(args, sh, strict) { // valores numéricos para SUM/MIN/MAX
      const out = []; for (const a of args) { const v = this.ev(a, sh);
        if (isArr(v)) { for (const x of flat(v)) { if (isErr(x)) return x; if (typeof x === 'number') out.push(x); } }
        else { if (isErr(v)) return v; if (a.n === 'ref') { if (typeof v === 'number') out.push(v); } else { const x = toNum(v); if (isErr(x)) return x; out.push(x); } } }
      return out;
    }
    fn(n, sh) {
      const A = n.args, name = n.name; const ev = i => this.ev(A[i], sh);
      switch (name) {
        case 'IF': { const c = this.imp(ev(0)); const b = toBool(c); if (isErr(b)) return b; if (b) return A.length > 1 ? (A[1].n === 'empty' ? 0 : ev(1)) : true; return A.length > 2 ? (A[2].n === 'empty' ? 0 : ev(2)) : false; }
        case 'IFERROR': { const v = ev(0); if (isArr(v)) return map1(v, x => isErr(x) ? this.imp(ev(1)) : x); return isErr(v) ? ev(1) : v; }
        case 'AND': case 'OR': {
          let seen = false, res = name === 'AND';
          for (let i = 0; i < A.length; i++) { const v = ev(i);
            const items = isArr(v) ? flat(v).map(x => ({ x, rng: true })) : [{ x: v, rng: A[i].n === 'ref' }];
            for (const { x, rng } of items) { if (isErr(x)) return x; if (rng && (typeof x === 'string' || x === null)) continue; const b = toBool(x); if (isErr(b)) return b; seen = true; if (name === 'AND') res = res && b; else res = res || b; } }
          return seen ? res : E.VALUE;
        }
        case 'SUM': { const x = this.nums(A, sh); return isErr(x) ? x : x.reduce((s, v) => s + v, 0); }
        case 'MIN': { const x = this.nums(A, sh); return isErr(x) ? x : (x.length ? Math.min(...x) : 0); }
        case 'MAX': { const x = this.nums(A, sh); return isErr(x) ? x : (x.length ? Math.max(...x) : 0); }
        case 'N': { const v = this.imp(ev(0)); return isErr(v) ? v : typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : 0; }
        case 'ISNUMBER': return map1(ev(0), v => typeof v === 'number');
        case 'TRUE': return true; case 'FALSE': return false;
        case 'TODAY': return this.today;
        case 'ROUND': case 'ROUNDUP': { const x = toNum(this.imp(ev(0))); if (isErr(x)) return x; const d = A.length > 1 ? toNum(this.imp(ev(1))) : 0; if (isErr(d)) return d; return name === 'ROUND' ? roundHalfAway(x, d) : roundUp(x, d); }
        case 'TEXT': return fmtText(this.imp(ev(0)), toStr(this.imp(ev(1))));
        case 'COUNTA': { let c = 0; for (let i = 0; i < A.length; i++) { const v = ev(i); for (const x of flat(v)) if (x !== null && x !== undefined) c++; } return c; }
        case 'COUNTBLANK': { let c = 0; for (const x of flat(ev(0))) if (x === null || x === undefined || x === '') c++; return c; }
        case 'COUNTIF': { const r = flat(ev(0)); const f = mkCrit(this.imp(ev(1))); return r.filter(f).length; }
        case 'SUMIF': {
          const rg = ev(0), f = mkCrit(this.imp(ev(1))); let sr = A.length > 2 ? ev(2) : rg; if (isArr(rg) && isArr(sr) && sr.org && (sr.h !== rg.h || sr.w !== rg.w)) { const o = sr.org; sr = this.range(o.sheet, colName(o.c) + o.r + ':' + colName(o.c + rg.w - 1) + (o.r + rg.h - 1)); } const a = flat(rg), b = flat(sr); let s = 0;
          for (let i = 0; i < a.length; i++) if (f(a[i])) { const x = b[i]; if (isErr(x)) return x; if (typeof x === 'number') s += x; } return s;
        }
        case 'SUBTOTAL': {
          const code = toNum(this.imp(ev(0))); if (isErr(code)) return code; if (code !== 9 && code !== 109) return E.VALUE; let s = 0;
          for (let i = 1; i < A.length; i++) {
            const a = A[i];
            if (a.n === 'ref') { const sheet = this.sheetOf(a.sheet, sh); const [p, q] = a.v.split(':'); const P = parseA1(p), Q = q ? parseA1(q) : P;
              for (let r = Math.min(P.r, Q.r); r <= Math.max(P.r, Q.r); r++) for (let c = Math.min(P.c, Q.c); c <= Math.max(P.c, Q.c); c++) {
                const ref = colName(c) + r; const cell = (this.sheets[sheet] || {})[ref]; if (cell && cell.f && /^\s*SUBTOTAL\(/i.test(cell.f)) continue;
                const x = this.get(sheet, ref); if (isErr(x)) return x; if (typeof x === 'number') s += x; } }
            else { const v = ev(i); for (const x of flat(v)) { if (isErr(x)) return x; if (typeof x === 'number') s += x; } }
          } return s;
        }
        case 'SUMPRODUCT': {
          const arrs = A.map((a, i) => ev(i)); const first = arrs[0]; const h = isArr(first) ? first.h : 1, w = isArr(first) ? first.w : 1;
          for (const x of arrs) { const hh = isArr(x) ? x.h : 1, ww = isArr(x) ? x.w : 1; if (hh !== h || ww !== w) return E.VALUE; }
          let s = 0; for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) { let p = 1; for (const x of arrs) { const v = isArr(x) ? x.rows[i][j] : x; if (isErr(v)) return v; p *= (typeof v === 'number' ? v : 0); } s += p; } return s;
        }
        case 'VLOOKUP': {
          const key = this.imp(ev(0)); if (isErr(key)) return key; const t = ev(1); if (!isArr(t)) return E.NA; const col = toNum(this.imp(ev(2))); if (isErr(col)) return col;
          const approx = A.length > 3 ? (() => { const b = toBool(this.imp(ev(3))); return b; })() : true; if (isErr(approx)) return approx;
          if (col < 1 || col > t.w) return E.REF;
          if (!approx) { const k = typeof key === 'string' ? key.toLowerCase() : key; const wild = typeof key === 'string' && /[*?]/.test(key); const re = wild ? mkCrit(key) : null;
            for (const row of t.rows) { const x = row[0]; if (isErr(x)) continue; if (wild ? (typeof x === 'string' && re(x)) : (typeof x === typeof key && (typeof x === 'string' ? x.toLowerCase() === k : x === key)) || (key === null && x === null)) { const v = row[col - 1]; return v === null ? 0 : v; } } return E.NA; }
          let best = -1; for (let i = 0; i < t.h; i++) { const x = t.rows[i][0]; if (x === null || isErr(x) || rank(x) !== rank(key)) continue; if (cmp(x, key) <= 0) best = i; else break; }
          if (best < 0) return E.NA; const v = t.rows[best][col - 1]; return v === null ? 0 : v;
        }
        case 'MATCH': {
          const key = this.imp(ev(0)); if (isErr(key)) return key; const t = flat(ev(1)); const ty = A.length > 2 ? toNum(this.imp(ev(2))) : 1; if (isErr(ty)) return ty;
          if (ty === 0) { const wild = typeof key === 'string' && /[*?]/.test(key); const re = wild ? mkCrit(key) : null;
            for (let i = 0; i < t.length; i++) { const x = t[i]; if (isErr(x) || x === null) continue; if (wild ? (typeof x === 'string' && re(x)) : (typeof x === typeof key && (typeof x === 'string' ? x.toLowerCase() === key.toLowerCase() : x === key))) return i + 1; } return E.NA; }
          let best = -1; for (let i = 0; i < t.length; i++) { const x = t[i]; if (x === null || isErr(x) || rank(x) !== rank(key)) continue; const c = cmp(x, key); if (ty > 0 ? c <= 0 : c >= 0) best = i; else break; }
          return best < 0 ? E.NA : best + 1;
        }
        case 'INDEX': {
          const t = ev(0); if (!isArr(t)) return t; let r = A.length > 1 ? toNum(this.imp(ev(1))) : 0, c = A.length > 2 ? toNum(this.imp(ev(2))) : 0; if (isErr(r)) return r; if (isErr(c)) return c;
          if (t.h === 1 && A.length === 2) { c = r; r = 1; } else if (t.w === 1 && A.length === 2) { c = 1; }
          if (r < 0 || c < 0 || r > t.h || c > t.w) return E.REF; if (r === 0 && c === 0) return t;
          if (r === 0) return new Arr(t.rows.map(row => [row[c - 1]])); if (c === 0) return new Arr([t.rows[r - 1]]);
          const v = t.rows[r - 1][c - 1]; return v === null ? 0 : v;
        }
      }
      return E.NAME;
    }
  }
  const api = { XlModel, XlErr, Arr, colName, colNum, parseA1, parse, toStr, E };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.XlCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
