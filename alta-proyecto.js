/* alta-proyecto.js — Alta de Proyecto: réplica de la plantilla Alta_2026_Diciembre.xlsx dentro del portal.
   Usa xlcalc.js (motor de fórmulas) + templates/alta-modelo.json (celdas, formatos y listas de la plantilla).
   Guarda solo las celdas editables (A.inputs). La descarga inyecta los datos en la plantilla original. */
(function (root) {
  'use strict';
  const X = root.XlCalc;
  let MODEL = null, M = null, A = null, host = null, host2 = null, active = 'Inicio', zoom = 1, hooks = {};
  const key = (s, r) => s + '!' + r;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const HORAS_JORNADA = 8;
  // Filas de "Costos Consultoría" (Datos Maestros) que alimenta el Tarifario: fila → [unidad, división, clasificación]
  const FEED = {
    17: ['Rise', 'D2', 'Consultor I'], 18: ['Rise', 'D2', 'Consultor II'], 19: ['Rise', 'D2', 'Consultor III'], 20: ['Rise', 'D2', 'Consultor Técnico'],
    21: ['Rise', 'D2', 'Consultor Especialista'], 22: ['Rise', 'D2', 'PMO II'], 23: ['Rise', 'D2', 'PMO III'],
    24: ['Public', 'D4', 'Consultor II'], 25: ['Public', 'D4', 'Consultor III'], 26: ['Public', 'D4', 'Consultor Especialista'], 27: ['Public', 'D4', 'PMO I'], 28: ['Public', 'D4', 'PMO II'],
    29: ['Especialidades', '—', 'EWM, TRM, RE, TM y PP'], 30: ['Fábrica Chile', '—', 'Fábrica Basis'], 31: ['Fábrica Chile', '—', 'Fábrica Roles y Perfiles'], 32: ['Fábrica Chile', '—', 'Fábrica Desarrollo'] };
  function maestrosDesde(T) {
    const jornadas = {};
    for (const r in FEED) { const t = FEED[r]; const f = T.filas.find(x => x.unidad === t[0] && x.division === t[1] && x.clasificacion === t[2]);
      jornadas[r] = f ? ((Number(f.fijaUSD) > 0 ? Number(f.fijaUSD) : f.promedioMensual / T.horasMes) * HORAS_JORNADA) : null; }
    return { tarifarioV: T.v, tc: T.tc, horasMes: T.horasMes, fecha: Date.now(), jornadas };
  }
  const isFed = (s, ref) => s === 'Datos Maestros' && (ref === 'C11' || /^C(1[7-9]|2\d|3[0-2])$/.test(ref) && FEED[+ref.slice(1)] !== undefined);
  function fedValue(ref) { const m = A.maestros; if (!m) return undefined; if (ref === 'C11') return m.tc; const j = m.jornadas[+ref.slice(1)]; return j == null ? undefined : j; }

  // Celdas que la plantilla deja "bloqueadas" pero que en el sitio sí se capturan, y ajustes para que el panel funcione como app
  const PRs = 'Prov., Serv. Int. y 3ros';
  function prepararModelo() {
    const C = MODEL.cells, mk = (sn, r) => { const c = C[sn][r] || (C[sn][r] = {}); c.in = 1; return c; };
    ['F6', 'G6', 'H6', 'I6', 'C19', 'C20', 'C22'].forEach(r => mk('Modelo Económico', r));
    for (let r = 6; r <= 15; r++) { mk(PRs, 'AA' + r); mk(PRs, 'Z' + r); }
    mk('Modelo Económico', 'C19').v = null; mk('Modelo Económico', 'C20').v = null;
    mk('Modelo Económico', 'J10').v = null; mk('Modelo Económico', 'K11').v = null;   // precio final: se captura, no viene de ejemplo
    const E = 'Estimación MX';
    for (let r = 69; r <= 103; r++) { const a = mk(E, 'A' + r); if (r <= 72) a.v = null; for (let c = 7; c <= 150; c++) { const x = mk(E, X.colName(c) + r); if (x.v !== undefined && x.v !== null) x.v = null; } }
    [[10, 19], [21, 30], [32, 41], [43, 52], [54, 63]].forEach(([a, b]) => { for (let r = a; r <= b; r++) { mk(E, 'A' + r); mk(E, 'D' + r); mk(E, 'F' + r); } });
    { const e6 = C[PRs].E6; if (e6 && e6.f) { e6.f = '0'; e6.patched = 1; } }   // la garantía de proyecto ya no suma en Terceros
    // % Off Site = ocupación (de la asignación semanal) menos lo que se declara On Site
    const par = [['H', 'B', 'I'], ['O', 'C', 'P'], ['V', 'D', 'W'], ['AC', 'E', 'AD'], ['AJ', 'F', 'AK']];
    for (let i = 0; i < 35; i++) par.forEach(([h, o, on]) => { const c = C['Equipo Consultoría'][h + (7 + i)]; if (c && c.f) { c.f = "IF('Estimación MX'!" + o + (69 + i) + "=\"\",\"\",MAX(0,'Estimación MX'!" + o + (69 + i) + '-N(' + on + (7 + i) + ')))'; c.patched = 1; } });
    extenderEquipo();
  }
  // ---- Equipo ampliado: 35 consultores más (filas 43–77 de Equipo Consultoría y 105–139 de Estimación MX; el total sigue en la fila 42) ----
  const EQ = 'Equipo Consultoría', EST = 'Estimación MX', EQ_N = 35, EQ_T0 = 43;
  const rowOf = a => +a.replace(/\D/g, ''), colOf = a => a.replace(/\d/g, '');
  function shiftF(f, own, s, t) {
    return f.replace(/((?:'[^']+'|[A-Za-z_]\w*)!)?(\$?[A-Z]{1,3})(\$?)(\d+)(?![\d(\w])/g, (m, sh, col, abs, row) => {
      if (abs) return m; const shn = sh ? sh.slice(0, -1).replace(/^'|'$/g, '') : own, r = +row;
      if (shn === EQ && own === EQ && r === s) return (sh || '') + col + t;
      if (shn === EQ && own === EST && r === s) return (sh || '') + col + t;
      if (shn === EST && own === EQ && r === s + 62) return (sh || '') + col + (t + 62);
      if (shn === EST && own === EST && r === s) return (sh || '') + col + t;
      return m; });
  }
  function extenderEquipo() {
    const C = MODEL.cells, q = C[EQ], e = C[EST];
    for (let k = 0; k < EQ_N; k++) {
      const s = 7 + k, t = EQ_T0 + k;
      for (const a in q) if (rowOf(a) === s) { const c = { ...q[a] }; if (c.f !== undefined) c.f = shiftF(c.f, EQ, s, t); q[colOf(a) + t] = c; }
      const se = s + 62, te = t + 62;
      for (const a in e) if (rowOf(a) === se) { const c = { ...e[a] }; if (c.f !== undefined) c.f = shiftF(c.f, EST, se, te); e[colOf(a) + te] = c; }
    }
    for (const a in q) if (rowOf(a) === 42 && q[a].f) { const m = q[a].f.match(/^SUBTOTAL\(9,([A-Z]+)7:([A-Z]+)41\)$/); if (m) { q[a].f = 'SUBTOTAL(9,' + m[1] + '7:' + m[2] + '41)+SUBTOTAL(9,' + m[1] + EQ_T0 + ':' + m[2] + (EQ_T0 + EQ_N - 1) + ')'; q[a].patched = 1; } }
    const J = C.Jornadas; if (J) ['B4', 'B5', 'B6'].forEach(a => { if (J[a] && J[a].f) { J[a].f = "SUMIF('Equipo Consultoría'!$G$7:$AV$41,$A$4:$A$6,'Equipo Consultoría'!$AV$7:$AV$41)+SUMIF('Equipo Consultoría'!$G$43:$AV$77,$A$4:$A$6,'Equipo Consultoría'!$AV$43:$AV$77)"; J[a].patched = 1; } });
    MODEL.sheets.forEach(S => { if (S.name === EQ) S.maxr = Math.max(S.maxr, 77); if (S.name === EST) S.maxr = Math.max(S.maxr, 139); });
  }
  async function load() {
    if (MODEL) return;
    MODEL = await (await fetch('/templates/alta-modelo.json?v=3')).json(); prepararModelo();
    const sheets = {}; for (const n in MODEL.cells) { sheets[n] = {}; for (const r in MODEL.cells[n]) { const c = MODEL.cells[n][r]; if (c.f !== undefined) sheets[n][r] = { f: c.f }; else if (c.v !== undefined) sheets[n][r] = { v: c.v }; } }
    M = new X.XlModel(sheets);
  }
  // valor efectivo de una celda editable: ajuste del usuario o valor de la plantilla
  function eff(s, ref) {
    if (isFed(s, ref)) { const v = fedValue(ref); if (v !== undefined) return v; }
    const k = key(s, ref); if (A.inputs && k in A.inputs) return A.inputs[k];
    const c = MODEL.cells[s][ref]; return c && c.v !== undefined ? c.v : null;
  }
  function applyAll() {
    for (const n in MODEL.cells) for (const r in MODEL.cells[n]) { const c = MODEL.cells[n][r]; if (c.in && c.f === undefined) M.set(n, r, eff(n, r)); }
    M.clear();
  }
  function setInput(s, ref, v) {
    if (v === '' || v === undefined) v = null; if (!A.inputs) A.inputs = {};
    const c = MODEL.cells[s][ref]; const def = c && c.v !== undefined ? c.v : null;
    if (v === def) delete A.inputs[key(s, ref)]; else A.inputs[key(s, ref)] = v;
    M.set(s, ref, v); if (v === null) { /* queda vacía */ }
    if (hooks.dirty) hooks.dirty();
  }
  function prime(a) { // al abrir: copia cliente/AE/ID de la alta a las celdas de Datos Proyecto
    if (!a.inputs) a.inputs = {};
    const put = (ref, v) => { const k = key('Datos Proyecto', ref); if (v && !(k in a.inputs)) a.inputs[k] = v; };
    put('B5', a.responsable); put('B6', a.proyecto); put('B7', a.id);
  }

  // ---------- formato ----------
  function numFmt(v, nf) {
    if (v === null || v === undefined) return ''; if (v instanceof X.XlErr) return v.code; if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
    if (typeof v === 'string') return v;
    try { if (nf && root.XLSX && XLSX.SSF) return XLSX.SSF.format(nf, v); } catch (e) { }
    return X.toStr(v);
  }
  const isDateNf = nf => { try { return !!nf && root.XLSX && XLSX.SSF.is_date(nf); } catch (e) { return false; } };
  const isPctNf = nf => !!nf && /%/.test(nf) && !isDateNf(nf);
  const serialToISO = n => { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(n) * 86400000); return d.toISOString().slice(0, 10); };
  const isoToSerial = s => Math.round((Date.parse(s + 'T00:00:00Z') - Date.UTC(1899, 11, 30)) / 86400000);
  function dvFor(s, ref) {
    const L = MODEL.dv[s]; if (!L) return null; const p = X.parseA1(ref);
    for (const d of L) for (const sq of d.sq.split(/\s+/)) { const [a, b] = sq.split(':'); const A1 = X.parseA1(a), B1 = b ? X.parseA1(b) : A1; if (p.r >= A1.r && p.r <= B1.r && p.c >= A1.c && p.c <= B1.c) return d; }
    return null;
  }
  function dvItems(s, d) {
    const f = d.f; if (f.startsWith('"')) return f.slice(1, -1).split(',');
    let sh = s, r = f; if (f.includes('!')) { const i = f.lastIndexOf('!'); sh = f.slice(0, i).replace(/^'|'$/g, '').replace(/''/g, "'"); r = f.slice(i + 1); }
    r = r.replace(/\$/g, ''); const v = M.range(sh, r); const out = []; (v instanceof X.Arr ? [].concat(...v.rows) : [v]).forEach(x => { if (x !== null && x !== '' && !(x instanceof X.XlErr)) out.push(typeof x === 'number' ? X.toStr(x) : x); }); return out;
  }
  const statusClass = t => typeof t !== 'string' ? '' : /BAJO PISO|ALTO\b|RIESGO ALTO/i.test(t) ? 'st-bad' : /ACEPTABLE|MEDIO/i.test(t) ? 'st-warn' : /SALUDABLE|BAJO\b/i.test(t) ? 'st-ok' : '';

  // ---------- render ----------
  function colPx(S, c) { const d = S.cols[X.colName(c)]; return d && d.w ? Math.max(14, Math.round(d.w * 7 + 5)) : 64; }
  function sheetHtml(S) {
    const cells = MODEL.cells[S.name]; const merged = {}, covered = new Set();
    (S.merges || []).forEach(m => { const [a, b] = m.split(':'); const A1 = X.parseA1(a), B1 = X.parseA1(b); merged[a] = { cs: B1.c - A1.c + 1, rs: B1.r - A1.r + 1 };
      for (let r = A1.r; r <= B1.r; r++) for (let c = A1.c; c <= B1.c; c++) if (!(r === A1.r && c === A1.c)) covered.add(X.colName(c) + r); });
    const vis = []; for (let c = 1; c <= S.maxc; c++) { const d = S.cols[X.colName(c)]; if (!(d && d.h)) vis.push(c); }
    let w = 0; const cg = vis.map(c => { const px = colPx(S, c); w += px; return '<col style="width:' + px + 'px">'; }).join('');
    let h = '<table class="pg" style="width:' + w + 'px"><colgroup>' + cg + '</colgroup><tbody>';
    for (let r = 1; r <= S.maxr; r++) {
      const rd = S.rows[r]; if (rd && rd.x) continue; h += '<tr' + (rd && rd.h ? ' style="height:' + Math.round(rd.h * 1.33) + 'px"' : '') + '>';
      for (const c of vis) {
        const ref = X.colName(c) + r; if (covered.has(ref)) continue; const cell = cells[ref] || {}; let mg = merged[ref];
        if (!mg && !cell.in && !cell.wr && cell.al !== 'r') { // el texto largo se "derrama" sobre las celdas vacías de la derecha, como en Excel
          const v = cell.f !== undefined ? M.get(S.name, ref) : cell.v;
          if (typeof v === 'string' && v.length > 3) { const need = v.length * (cell.fs ? cell.fs * 0.62 : 7.2) * (cell.b ? 1.1 : 1) + 12; let have = colPx(S, c), n = 1, k = vis.indexOf(c) + 1;
            while (have < need && k < vis.length) { const rr = X.colName(vis[k]) + r; const nc = cells[rr]; if (covered.has(rr) || (nc && (nc.v !== undefined || nc.f !== undefined || nc.in))) break; have += colPx(S, vis[k]); covered.add(rr); n++; k++; }
            if (n > 1) mg = { cs: n, rs: 1 }; } }
        h += tdHtml(S.name, ref, cell, mg); }
      h += '</tr>'; }
    return h + '</tbody></table>';
  }
  function tdHtml(sn, ref, cell, mg) {
    const st = []; if (cell.bg) st.push('background:#' + cell.bg); if (cell.fc) st.push('color:#' + cell.fc); if (cell.b) st.push('font-weight:700'); if (cell.i) st.push('font-style:italic');
    if (cell.fs) st.push('font-size:' + Math.max(9, Math.min(20, cell.fs * 1.15)) + 'px'); if (cell.al) st.push('text-align:' + ({ l: 'left', c: 'center', r: 'right' })[cell.al]);
    const attrs = (mg ? ' colspan="' + mg.cs + '" rowspan="' + mg.rs + '"' : '') + (cell.wr ? ' class="wr"' : '');
    const editable = cell.in && cell.f === undefined && !isFed(sn, ref) && !(hooks.ro && hooks.ro());
    const fed = isFed(sn, ref);
    if (cell.in && cell.f === undefined) {
      if (fed) return '<td' + attrs + ' style="' + st.join(';') + '" class="fed" title="Viene del Tarifario" data-c="' + esc(key(sn, ref)) + '">' + esc(numFmt(M.get(sn, ref), cell.nf)) + '</td>';
      return '<td' + attrs + ' class="inp" style="' + st.join(';') + '">' + inputHtml(sn, ref, cell, editable) + '</td>';
    }
    const isF = cell.f !== undefined; const v = isF ? M.get(sn, ref) : (cell.v === undefined ? null : cell.v);
    const txt = numFmt(v, cell.nf); const sc = isF ? statusClass(txt) : '';
    return '<td' + attrs.replace('class="wr"', 'class="wr ' + sc + '"') + (sc && !attrs.includes('class=') ? ' class="' + sc + '"' : '') + ' style="' + st.join(';') + '"' + (isF ? ' data-f="' + esc(key(sn, ref)) + '"' : '') + '>' + esc(txt) + '</td>';
  }
  function inputHtml(sn, ref, cell, editable) {
    const v = eff(sn, ref), id = esc(key(sn, ref)); const dis = editable ? '' : ' disabled';
    const d = dvFor(sn, ref);
    if (d) { const items = dvItems(sn, d); const cur = v === null ? '' : (typeof v === 'number' ? X.toStr(v) : String(v)); if (cur !== '' && !items.includes(cur)) items.unshift(cur);
      return '<select data-i="' + id + '"' + dis + '><option value=""></option>' + items.map(i => '<option' + (i === cur ? ' selected' : '') + '>' + esc(i) + '</option>').join('') + '</select>'; }
    if (isDateNf(cell.nf)) return '<input type="date" data-i="' + id + '" value="' + (typeof v === 'number' ? serialToISO(v) : '') + '"' + dis + '>';
    if (isPctNf(cell.nf)) return '<span class="pc"><input type="text" inputmode="decimal" data-i="' + id + '" data-pct="1" value="' + (typeof v === 'number' ? Number((v * 100).toPrecision(12)) : '') + '"' + dis + '></span>';
    const shown = typeof v === 'number' && cell.nf && cell.nf !== 'General' ? numFmt(v, cell.nf) : (v === null ? '' : String(v));
    return '<input type="text" data-i="' + id + '" data-nf="' + esc(cell.nf || '') + '" data-raw="' + esc(v === null ? '' : String(v)) + '" value="' + esc(shown) + '"' + dis + '>';
  }
  function parseTyped(s) { s = String(s).trim(); if (s === '') return null; if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s.replace(/,/g, ''))) return Number(s.replace(/,/g, '')); return s; }
  function bind(box) {
    box.addEventListener('focusin', e => { const t = e.target; if (t.dataset && t.dataset.raw !== undefined && t.tagName === 'INPUT') t.value = t.dataset.raw; });
    box.addEventListener('change', e => {
      const t = e.target; if (!t.dataset || !t.dataset.i) return; const [sn, ref] = splitKey(t.dataset.i); let v;
      if (t.type === 'date') v = t.value ? isoToSerial(t.value) : null;
      else if (t.dataset.pct) { const x = parseTyped(String(t.value).replace('%', '')); v = typeof x === 'number' ? x / 100 : x; }
      else v = parseTyped(t.value);
      if (t.tagName === 'SELECT') v = t.value === '' ? null : (/^-?\d+(\.\d+)?$/.test(t.value) ? Number(t.value) : t.value);
      setInput(sn, ref, v); refresh();
      if (t.dataset.raw !== undefined && t.tagName === 'INPUT') { t.dataset.raw = v === null ? '' : String(v); const nf = t.dataset.nf; t.value = typeof v === 'number' && nf && nf !== 'General' ? numFmt(v, nf) : (v === null ? '' : String(v)); }
      if (sn === 'Datos Proyecto' && (ref === 'B5' || ref === 'B6')) { if (ref === 'B5') A.responsable = v || ''; else A.proyecto = v || ''; }
    });
    box.addEventListener('focusout', e => { const t = e.target; if (t.dataset && t.dataset.raw !== undefined && t.tagName === 'INPUT') { const v = parseTyped(t.value); const nf = t.dataset.nf; t.value = typeof v === 'number' && nf && nf !== 'General' ? numFmt(v, nf) : (v === null ? '' : String(v)); } });
  }
  const splitKey = k => { const i = k.lastIndexOf('!'); return [k.slice(0, i), k.slice(i + 1)]; };
  function refresh() {
    M.clear(); const box = host2; if (!box) return;
    box.querySelectorAll('[data-f]').forEach(td => { const [s, r] = splitKey(td.dataset.f); const c = MODEL.cells[s][r]; const txt = numFmt(M.get(s, r), c && c.nf);
      if (td.textContent !== txt) td.textContent = txt; td.classList.remove('st-ok', 'st-warn', 'st-bad'); const sc = statusClass(txt); if (sc) td.classList.add(sc); });
    box.querySelectorAll('td.fed[data-c]').forEach(td => { const [s, r] = splitKey(td.dataset.c); const c = MODEL.cells[s][r]; td.textContent = numFmt(M.get(s, r), c && c.nf); });
  }
  const SHEETS = () => MODEL.sheets.filter(s => !s.hidden);
  function mount(el, alta, h) {
    A = alta; host = el; hooks = h || {}; prime(A); applyAll();
    if (root.AltaApp) { M.clear(); return root.AltaApp.mount(el, A, hooks, ctx()); }
    const tabs = SHEETS().map(s => '<button class="' + (s.name === active ? 'on' : '') + '" data-t="' + esc(s.name) + '">' + esc(s.name) + '</button>').join('');
    host.innerHTML = '<div class="pp-head"><div><label class="f">Cliente / Empresa</label><input class="in" id="pp-cli" value="' + esc(A.cliente) + '"' + (hooks.ro && hooks.ro() ? ' disabled' : '') + '></div>' +
      '<div><label class="f">Nombre del proyecto</label><input class="in" id="pp-proy" value="' + esc(inputVal('Datos Proyecto', 'B6') || A.proyecto) + '"' + (hooks.ro && hooks.ro() ? ' disabled' : '') + '></div>' +
      '<div><label class="f">Responsable de la propuesta (AE)</label><select class="in" id="pp-ae"' + (hooks.ro && hooks.ro() ? ' disabled' : '') + '><option value="">Selecciona al AE…</option>' + aeOptions() + '</select></div></div>' +
      '<div class="pp-bar"><div class="tabs pp-tabs">' + tabs + '</div><div class="pp-zoom"><button class="btn btn-ghost" data-z="-1">A−</button><button class="btn btn-ghost" data-z="1">A+</button></div></div><div class="pp-legend"><span class="lg inp">Celda editable</span><span class="lg fed">Viene del Tarifario</span><span class="lg calc">Se calcula sola</span></div><div class="pp-grid" id="pp-grid"></div>';
    host.querySelector('.pp-tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; active = b.dataset.t; host.querySelectorAll('.pp-tabs button').forEach(x => x.classList.toggle('on', x === b)); drawSheet(); };
    host.querySelector('.pp-zoom').onclick = e => { const b = e.target.closest('button'); if (!b) return; zoom = Math.max(0.6, Math.min(1.3, zoom + (+b.dataset.z) * 0.1)); drawSheet(); };
    const upd = () => { A.cliente = host.querySelector('#pp-cli').value; };
    host.querySelector('#pp-cli').oninput = () => { upd(); if (hooks.dirty) hooks.dirty(); };
    host.querySelector('#pp-proy').oninput = e => { A.proyecto = e.target.value; setInput('Datos Proyecto', 'B6', e.target.value); refresh(); };
    host.querySelector('#pp-ae').onchange = e => { A.responsable = e.target.value; setInput('Datos Proyecto', 'B5', e.target.value); refresh(); };
    drawSheet();
  }
  const inputVal = (s, r) => { const v = eff(s, r); return v == null ? '' : v; };
  function aeOptions() { const l = (hooks.aes ? hooks.aes() : []).slice(); const cur = A.responsable || ''; if (cur && !l.includes(cur)) l.unshift(cur); return l.map(a => '<option' + (a === cur ? ' selected' : '') + '>' + esc(a) + '</option>').join(''); }
  function drawSheet() {
    const S = MODEL.sheets.find(s => s.name === active); const g = host.querySelector('#pp-grid');
    g.innerHTML = '<div class="pp-scroll"><div style="zoom:' + zoom + '">' + sheetHtml(S) + '</div></div>'; host2 = g; bind(g);
  }

  // ---------- Tarifario ----------
  function diffTarifas(T) {
    const nm = maestrosDesde(T), old = A.maestros, out = [];
    if (Math.abs(nm.tc - old.tc) > 1e-9) out.push({ lbl: 'Tipo de cambio USD→MXN', a: old.tc, b: nm.tc });
    for (const r in FEED) { const a = old.jornadas[r], b = nm.jornadas[r]; if (a == null && b == null) continue; if (a == null || b == null || Math.abs(a - b) > 0.005) out.push({ lbl: String(MODEL.cells['Datos Maestros']['B' + r].v), a: a == null ? '—' : a.toFixed(2), b: b == null ? '—' : b.toFixed(2) }); }
    return { nm, out };
  }
  function adoptTarifas(nm) { A.maestros = nm; applyAll(); if (host) drawSheet(); }

  // ---------- Subir Excel lleno ----------
  function readUpload(wb) {
    const changes = [], avisos = [];
    for (const S of SHEETS()) {
      const ws = wb.Sheets[S.name]; if (!ws) { avisos.push('El archivo no trae la hoja "' + S.name + '".'); continue; }
      for (const ref in MODEL.cells[S.name]) { const c = MODEL.cells[S.name][ref]; if (!(c.in && c.f === undefined)) continue;
        const x = ws[ref]; let nv = x && x.v !== undefined && x.t !== 'e' ? x.v : null; if (x && x.t === 'b') nv = !!x.v; if (typeof nv === 'string' && nv === '') nv = null;
        const cur = eff(S.name, ref); const same = (a, b) => (a === null && b === null) || (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 1e-9 : String(a) === String(b));
        if (isFed(S.name, ref)) { if (nv !== null && typeof cur === 'number' && typeof nv === 'number' && Math.abs(cur - nv) > 0.01) avisos.push('Tarifa distinta en el Excel (' + S.name + '!' + ref + '): Excel ' + nv.toFixed(2) + ' · sitio ' + cur.toFixed(2) + '. Se conserva la del Tarifario.'); continue; }
        if (!same(cur, nv)) changes.push({ s: S.name, ref, a: cur, b: nv }); }
    }
    return { changes, avisos };
  }
  function applyChanges(changes) { changes.forEach(c => setInput(c.s, c.ref, c.b)); const b = eff('Datos Proyecto', 'B6'), r = eff('Datos Proyecto', 'B5'); if (b) A.proyecto = String(b); if (r) A.responsable = String(r); M.clear(); if (host) mount(host, A, hooks); }

  // ---------- Descargar en el formato oficial ----------
  const XM = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function cellXml(ref, attrs, f, val, isInput) {
    attrs = attrs.replace(/\s+t="[^"]*"/, '');
    if (isInput) { if (val === null || val === undefined || val === '') return '<c r="' + ref + '"' + attrs + '/>';
      if (typeof val === 'number') return '<c r="' + ref + '"' + attrs + '><v>' + val + '</v></c>'; if (typeof val === 'boolean') return '<c r="' + ref + '"' + attrs + ' t="b"><v>' + (val ? 1 : 0) + '</v></c>';
      return '<c r="' + ref + '"' + attrs + ' t="inlineStr"><is><t xml:space="preserve">' + XM(val) + '</t></is></c>'; }
    if (val instanceof X.XlErr) return '<c r="' + ref + '"' + attrs + ' t="e">' + f + '<v>' + val.code + '</v></c>';
    if (typeof val === 'number') return '<c r="' + ref + '"' + attrs + '>' + f + '<v>' + val + '</v></c>';
    if (typeof val === 'boolean') return '<c r="' + ref + '"' + attrs + ' t="b">' + f + '<v>' + (val ? 1 : 0) + '</v></c>';
    return '<c r="' + ref + '"' + attrs + ' t="str">' + f + '<v>' + XM(val === null ? '' : val) + '</v></c>';
  }
  // Agrega al XML de la hoja las filas de consultores adicionales (copia estilos de las filas 7–41 / 69–103)
  function addRows(xml, orig, name, cells) {
    const eq = name === EQ, first = eq ? 7 : 69, t0 = eq ? EQ_T0 : EQ_T0 + 62; let out = '';
    for (let k = 0; k < EQ_N; k++) {
      const s = first + k, t = t0 + k, rm = orig.match(new RegExp('<row r="' + s + '"([^>]*)>([\\s\\S]*?)</row>')); if (!rm) continue;
      const ra = rm[1].replace(/\s(hidden|collapsed|outlineLevel)="[^"]*"/g, ''); let cx = '';
      rm[2].replace(/<c r="([A-Z]+)\d+"([^>]*?)(?:\/>|>[\s\S]*?<\/c>)/g, (all, col, at) => {
        const ref = col + t, c = cells[ref], sa = (at.match(/\ss="\d+"/) || [''])[0];
        if (c && c.f !== undefined) cx += cellXml(ref, sa, '<f>' + XM(c.f) + '</f>', M.get(name, ref), false);
        else if (c && c.in) cx += cellXml(ref, sa, '', eff(name, ref), true);
        else if (c && c.v !== undefined && c.v !== null) cx += cellXml(ref, sa, '', c.v, true);
        else cx += '<c r="' + ref + '"' + sa + '/>'; return all; });
      out += '<row r="' + t + '"' + ra + '>' + cx + '</row>';
    }
    if (eq) xml = xml.replace(/<row r="4[3-5]"[^>]*>[\s\S]*?<\/row>/g, '');
    return xml.replace('</sheetData>', out + '</sheetData>').replace(/<dimension ref="A1:([A-Z]+)\d+"\/>/, (m, c) => '<dimension ref="A1:' + c + (eq ? EQ_T0 + EQ_N - 1 : EQ_T0 + 62 + EQ_N - 1) + '"/>');
  }
  async function buildXlsx() {
    const buf = await (await fetch('/templates/Alta_2026_Diciembre.xlsx?v=2')).arrayBuffer(); const z = await JSZip.loadAsync(buf);
    applyAll(); M.clear(); let faltan = 0;
    for (const S of MODEL.sheets) {
      const path = MODEL.file[S.name]; if (!path) continue; let xml = await z.file(path).async('string'); const orig = xml; const cells = MODEL.cells[S.name];
      xml = xml.replace(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g, (all, ref, attrs, inner) => {
        const c = cells[ref]; if (!c) return all;
        if (c.f !== undefined) { const fm = (inner || '').match(/<f[^>]*\/>|<f[^>]*>[\s\S]*?<\/f>/); if (!fm) return all; return cellXml(ref, attrs, c.patched ? '<f>' + XM(c.f) + '</f>' : fm[0], M.get(S.name, ref), false); }
        if (c.in) return cellXml(ref, attrs, '', eff(S.name, ref), true);
        return all; });
      if (S.name === EQ || S.name === EST) xml = addRows(xml, orig, S.name, cells);
      if (S.name === EQ) xml = xml.replace(/(<dataValidation [^>]*sqref=")([^"]*)(")/g, (m, a, sq, c) => a + sq + ' ' + sq.split(' ').map(t => t.replace(/(\D+)7:(\D+)41/, '$1' + EQ_T0 + ':$2' + (EQ_T0 + EQ_N - 1))).join(' ') + c)
        .replace(/(<conditionalFormatting sqref=")L7:L41(")/, '$1L7:L41 L' + EQ_T0 + ':L' + (EQ_T0 + EQ_N - 1) + '$2');
      z.file(path, xml);
    }
    if (A.extras && A.extras.length && root.AltaExtras) await root.AltaExtras.addToZip(z, A.extras);
    let wbx = await z.file('xl/workbook.xml').async('string');
    wbx = /<calcPr[^>]*>/.test(wbx) ? wbx.replace(/<calcPr[^>]*?\/?>/, '<calcPr calcId="191029" fullCalcOnLoad="1"/>') : wbx.replace('</workbook>', '<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>');
    z.file('xl/workbook.xml', wbx);
    return z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  const ctx = () => ({ MODEL, M, A, X, eff, setInput, dvFor, dvItems, numFmt, hooks, FEED, isFed });
  root.AltaProyecto = { ctx, load, mount, maestrosDesde, diffTarifas, adoptTarifas, readUpload, applyChanges, buildXlsx, prime, refresh,
    model: () => ({ MODEL, M }), setActive: s => { active = s; }, eff, setInput, applyAll, init: a => { A = a; } };
})(typeof window !== 'undefined' ? window : globalThis);
