/* alta-app.js — Alta de Proyecto como app nativa (no como Excel incrustado).
   Usa el motor (xlcalc.js) y el modelo de la plantilla de alta para calcular; esta capa solo pinta pantallas propias y
   escribe en las mismas celdas, de modo que la descarga al Excel oficial sigue siendo exacta. */
(function (root) {
  'use strict';
  let K = null, X = null, host = null, A = null, hooks = {}, active = 'resumen';
  const st = { eq: 4, wk: null, shown: {}, openWk: {}, open: {} };
  const EQ_ROWS = []; for (let r = 7; r <= 41; r++) EQ_ROWS.push(r); for (let r = 43; r <= 77; r++) EQ_ROWS.push(r);   // 70 consultores
  const D = 'Datos Proyecto', DM = 'Datos Maestros', E = 'Estimación MX', Q = 'Equipo Consultoría', ME = 'Modelo Económico', PR = 'Prov., Serv. Int. y 3ros', VA = 'Valores Añadidos',
    VI = 'Viáticos', CF = 'Costo Financiero', HI = 'Hitos Facturación', RI = 'Riesgos Identificados', SU = 'Supuestos', DE = 'Desarrollos Identificados';
  const PH_ROWS = [9, 20, 31, 42, 53];                       // fila de cada fase en Estimación MX
  const PH_ACT = [[10, 19], [21, 30], [32, 41], [43, 52], [54, 63]];
  const PH_COL = ['#1E5BB8', '#22A6D6', '#7C5CFC', '#F59E0B', '#10B981'];
  const Q_PH = [{ jt: 'M', on: 'K', pct: 'I', tot: 'N' }, { jt: 'T', on: 'R', pct: 'P', tot: 'U' }, { jt: 'AA', on: 'Y', pct: 'W', tot: 'AB' }, { jt: 'AH', on: 'AF', pct: 'AD', tot: 'AI' }, { jt: 'AO', on: 'AM', pct: 'AK', tot: 'AP' }];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = (s, r) => K.M.get(s, r);
  const val = (s, r) => K.eff(s, r);
  const num = v => (typeof v === 'number' && isFinite(v)) ? v : 0;
  const isN = v => typeof v === 'number' && isFinite(v);
  const fn = (v, d) => isN(v) ? v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }) : '';
  const FM = { n0: v => fn(v, 0), n1: v => fn(v, 1), n2: v => fn(v, 2), p0: v => isN(v) ? Math.round(v * 100) + '%' : '', p1: v => isN(v) ? (v * 100).toFixed(1) + '%' : '',
    t: v => v == null ? '' : (v instanceof X.XlErr ? '—' : String(v)), m: v => isN(v) ? (v < 0 ? '-$' : '$') + fn(Math.abs(v), 0) : (v instanceof X.XlErr ? '—' : '') };
  const cur = () => String(get(DM, 'B5') || 'USD');
  const L = n => X.colName(n);
  // ---------- piezas ----------
  const live = (s, r, f) => '<span class="lv" data-v="' + esc(s + '!' + r) + '" data-f="' + (f || 't') + '">' + esc(FM[f || 't'](get(s, r))) + '</span>';
  function inp(s, r, o) {
    o = o || {}; const mc = K.MODEL.cells[s] && K.MODEL.cells[s][r]; if (mc && mc.f !== undefined && !mc.patched) return '<span class="ro">' + live(s, r, o.t === 'p' ? 'p0' : (o.t === 'n' ? 'n1' : 't')) + '</span>';
    const v = val(s, r), id = esc(s + '!' + r), dis = (o.ro || (hooks.ro && hooks.ro())) ? ' disabled' : '', ph = o.ph ? ' placeholder="' + esc(o.ph) + '"' : '';
    if (o.free) return '<input class="ap-in" list="' + o.free + '" data-i="' + id + '" value="' + esc(v == null ? '' : v) + '"' + dis + ph + '>';
    if (o.sel) { const items = (o.sel === 'dv' ? dvList(s, r) : o.sel).slice(); const c = v == null ? '' : String(v); if (c !== '' && !items.includes(c)) items.unshift(c);
      return '<select class="ap-in" data-i="' + id + '"' + dis + '><option value=""></option>' + items.map(i => '<option' + (i === c ? ' selected' : '') + '>' + esc(i) + '</option>').join('') + '</select>'; }
    if (o.t === 'p') return '<span class="pc"><input class="ap-in n" inputmode="decimal" data-i="' + id + '" data-pct="1" value="' + (isN(v) ? Number((v * 100).toPrecision(10)) : '') + '"' + dis + ph + '></span>';
    if (o.t === 'n') return '<input class="ap-in n" inputmode="decimal" data-i="' + id + '" data-num="1" value="' + (isN(v) ? v : (v == null ? '' : esc(v))) + '"' + dis + ph + '>';
    if (o.t === 'a') return '<textarea class="ap-in" rows="2" data-i="' + id + '"' + dis + ph + '>' + esc(v == null ? '' : v) + '</textarea>';
    return '<input class="ap-in" data-i="' + id + '" value="' + esc(v == null ? '' : v) + '"' + dis + ph + '>';
  }
  function dvList(s, r) { const d = K.dvFor(s, r); return d ? K.dvItems(s, d) : []; }
  const field = (lbl, html, cls) => '<div class="fl ' + (cls || '') + '"><label>' + esc(lbl) + '</label>' + html + '</div>';
  const card = (title, body, o) => '<section class="ap-card ' + ((o && o.cls) || '') + '"' + (o && o.id ? ' id="' + o.id + '"' : '') + '>' + (title ? '<div class="ch"><h3>' + title + '</h3>' + ((o && o.sub) ? '<span>' + o.sub + '</span>' : '') + '</div>' : '') + body + '</section>';
  const chip = (txt, cls) => '<span class="chip ' + (cls || '') + '">' + esc(txt) + '</span>';
  const semCls = t => typeof t !== 'string' ? '' : /BAJO PISO|PÉRDIDA|SERVICIOS NO|ALTO\b|RIESGO ALTO|NEGATIV/i.test(t) ? 'bad' : /ACEPTABLE|MEDIO|ATENCI|CAPTURA/i.test(t) ? 'warn' : /SALUDABLE|BAJO\b|IDEAL|OK/i.test(t) ? 'ok' : '';
  const stat = (s, r) => { const t = get(s, r); return '<span class="chip lv ' + semCls(t) + '" data-v="' + esc(s + '!' + r) + '" data-f="t" data-st="1">' + esc(FM.t(t)) + '</span>'; };

  // ---------- tabla genérica ----------
  // spec: {id, s, r0, r1, key:[cols que indican fila usada], cols:[{c,h,k:'in'|'ro',t,sel,f,w,ph}], add}
  function used(spec, r) { return spec.key.some(c => { const v = val(spec.s, c + r); return v !== null && v !== '' && v !== undefined; }); }
  function table(spec) {
    let last = spec.r0 - 1; for (let r = spec.r0; r <= spec.r1; r++) if (used(spec, r)) last = r;
    const n = Math.min(spec.r1, Math.max(last + 1, spec.r0 + (spec.min || 3) - 1, st.shown[spec.id] || 0)); st.shown[spec.id] = n;
    let h = '<div class="tw"><table class="ap-t"><thead><tr>' + spec.cols.map(c => '<th' + (c.w ? ' style="min-width:' + c.w + 'px"' : '') + '>' + c.h + '</th>').join('') + '</tr></thead><tbody>';
    for (let r = spec.r0; r <= n; r++) {
      h += '<tr>' + spec.cols.map(c => {
        const ro = c.k === 'ro' || (spec.lock && spec.lock(r, c.c));
        if (ro) return '<td class="' + (c.t === 'n' || c.f ? 'r' : '') + '">' + (c.badge ? stat(spec.s, c.c + r) : live(spec.s, c.c + r, c.f || 't')) + '</td>';
        const o = { t: c.t, sel: c.sel, ph: c.ph }; if (typeof c.t === 'function') o.t = c.t(r);
        return '<td>' + inp(spec.s, c.c + r, o) + '</td>'; }).join('') + '</tr>';
    }
    h += '</tbody>' + (spec.foot ? '<tfoot><tr>' + spec.foot() + '</tr></tfoot>' : '') + '</table></div>';
    if (n < spec.r1) h += '<button class="ap-add" data-add="' + spec.id + '" data-n="' + (n + 1) + '">+ ' + (spec.add || 'Agregar fila') + '</button>';
    return h;
  }
  const TABLES = {};
  function defTables() {
    const cu = () => cur();
    TABLES.pr = { id: 'pr', s: PR, r0: 7, r1: 24, key: ['A', 'B', 'C', 'D', 'E'], min: 4, add: 'Agregar servicio',
      cols: [{ c: 'A', h: 'Servicio', k: 'in', w: 180 }, { c: 'B', h: 'Empresa', k: 'in', sel: 'dv', w: 150 }, { c: 'C', h: 'Jorn. gestión', k: 'in', t: 'n', w: 80 }, { c: 'D', h: 'Jorn. func./téc.', k: 'in', t: 'n', w: 80 },
        { c: 'E', h: 'Precio recibido', k: 'in', t: 'n', w: 100 }, { c: 'F', h: 'Moneda', k: 'in', sel: ['USD', 'MXN', 'EUR', 'UF'], w: 70 }, { c: 'G', h: 'Tipo', k: 'ro' }, { c: 'H', h: 'Costo ' + cu(), k: 'ro', f: 'n0' }, { c: 'I', h: 'Provisión sin margen', k: 'ro', f: 'n0' }, { c: 'J', h: 'Provisión neta (costo)', k: 'ro', f: 'n0' }, { c: 'T', h: 'Margen emb.', k: 'ro', f: 'p0' }],
      foot: () => '<td colspan="7">Totales</td><td class="r">' + live(PR, 'H25', 'n0') + '</td><td class="r">' + live(PR, 'I25', 'n0') + '</td><td class="r">' + live(PR, 'J25', 'n0') + '</td><td></td>' };
    TABLES.va = { id: 'va', s: VA, r0: 6, r1: 20, key: ['A', 'B', 'I', 'D'], min: 3, add: 'Agregar valor añadido',
      cols: [{ c: 'A', h: 'Concepto', k: 'in', w: 190 }, { c: 'B', h: 'Tipo', k: 'in', sel: 'dv', w: 110 }, { c: 'C', h: 'Rol (si es esfuerzo)', k: 'in', sel: 'dv', w: 190 }, { c: 'D', h: 'Personas (FTE)', k: 'in', t: 'n', w: 70 }, { c: 'E', h: 'Cantidad', k: 'in', t: 'n', w: 70 }, { c: 'F', h: 'Unidad', k: 'in', sel: 'dv', w: 60 },
        { c: 'G', h: 'Jornadas', k: 'ro', f: 'n1' }, { c: 'I', h: 'Costo directo', k: 'in', t: 'n', w: 90 }, { c: 'J', h: 'Moneda', k: 'in', sel: 'dv', w: 70 }, { c: 'K', h: 'Costo total', k: 'ro', f: 'n0' }, { c: 'L', h: 'Etapa', k: 'in', sel: 'dv', w: 130 }],
      foot: () => '<td colspan="9">Total sin cargo al cliente</td><td class="r">' + live(VA, 'K21', 'n0') + '</td><td></td>' };
    TABLES.cf = { id: 'cf', s: CF, r0: 6, r1: 11, key: ['A'], min: 6,
      lock: () => false,
      cols: [{ c: 'A', h: 'Concepto', k: 'ro' }, { c: 'B', h: 'Tipo', k: 'ro' }, { c: 'C', h: 'Monto / %', k: 'in', t: r => /%/.test(String(val(CF, 'B' + r))) ? 'p' : 'n', w: 90 }, { c: 'D', h: 'Moneda', k: 'in', sel: ['USD', 'MXN', 'EUR', 'UF'], w: 70 }, { c: 'E', h: 'Vigencia', k: 'ro' }, { c: 'F', h: 'Meses', k: 'in', t: 'n', w: 60 }, { c: 'G', h: 'Meses adic.', k: 'in', t: 'n', w: 70 }, { c: 'H', h: 'Total meses', k: 'ro', f: 'n0' }] };
    TABLES.ri1 = { id: 'ri1', s: RI, r0: 6, r1: 15, key: ['B', 'C', 'G'], min: 3, add: 'Agregar riesgo',
      cols: [{ c: 'A', h: '#', k: 'ro' }, { c: 'B', h: 'Categoría', k: 'in', sel: 'dv', w: 120 }, { c: 'C', h: 'Riesgo identificado', k: 'in', w: 260 }, { c: 'D', h: 'Probabilidad', k: 'in', sel: 'dv', w: 90 }, { c: 'E', h: 'Impacto', k: 'in', sel: 'dv', w: 80 }, { c: 'F', h: 'Nivel', k: 'ro', badge: 1 }, { c: 'G', h: 'Plan de mitigación', k: 'in', w: 260 }, { c: 'H', h: 'Responsable', k: 'in', w: 140 }, { c: 'I', h: 'Estado', k: 'in', sel: 'dv', w: 110 }] };
    TABLES.ri2 = Object.assign({}, TABLES.ri1, { id: 'ri2', r0: 19, r1: 28 });
    TABLES.su = { id: 'su', s: SU, r0: 5, r1: 19, key: ['B', 'C', 'D'], min: 3, add: 'Agregar supuesto',
      cols: [{ c: 'A', h: '#', k: 'ro' }, { c: 'B', h: 'Categoría', k: 'in', sel: 'dv', w: 120 }, { c: 'C', h: 'Supuesto', k: 'in', w: 380 }, { c: 'D', h: 'Comentario / justificación', k: 'in', w: 320 }] };
    TABLES.de = { id: 'de', s: DE, r0: 5, r1: 34, key: ['B', 'C', 'D', 'F'], min: 3, add: 'Agregar desarrollo',
      cols: [{ c: 'A', h: '#', k: 'ro' }, { c: 'B', h: 'Categoría RICEFW', k: 'in', sel: 'dv', w: 150 }, { c: 'C', h: 'Módulo / proceso', k: 'in', w: 140 }, { c: 'D', h: 'Descripción', k: 'in', w: 280 }, { c: 'E', h: 'Complejidad', k: 'in', sel: 'dv', w: 90 }, { c: 'F', h: 'Esfuerzo (días)', k: 'in', t: 'n', w: 80 }, { c: 'G', h: 'Fase', k: 'in', sel: 'dv', w: 130 }, { c: 'H', h: 'Estado', k: 'in', sel: 'dv', w: 110 }] };
  }

  // ---------- pestañas ----------
  const TABS = [['resumen', 'Resumen'], ['proyecto', 'Proyecto'], ['crono', 'Cronograma'], ['equipo', 'Equipo'], ['terceros', 'Terceros'], ['valores', 'Valores añadidos'], ['viaticos', 'Viáticos y garantías'], ['fact', 'Facturación'], ['riesgos', 'Riesgos'], ['alcance', 'Supuestos y desarrollos'], ['eco', 'Modelo económico']];

  function kpi(lbl, html, sub, cls) { return '<div class="kpi ' + (cls || '') + '"><div class="l">' + lbl + '</div><div class="v">' + html + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>'; }
  function vResumen() {
    const mon = cur(), costs = [['Consultoría', 'C6', '#1E5BB8'], ['Terceros', 'C7', '#22A6D6'], ['Provisiones de terceros (neto)', 'C11', '#7C5CFC'], ['Garantía y multas', 'C8', '#A78BFA'], ['Viáticos', 'C9', '#F59E0B'], ['Valores añadidos', 'C14', '#10B981']];
    const tot = costs.reduce((a, c) => a + num(get(ME, c[1])), 0) || 1;
    const bar = costs.map(c => { const v = num(get(ME, c[1])); return v > 0 ? '<i style="width:' + (v / tot * 100) + '%;background:' + c[2] + '" title="' + c[0] + '"></i>' : ''; }).join('');
    const leg = costs.map(c => '<div><b style="background:' + c[2] + '"></b>' + c[0] + '<span>' + live(ME, c[1], 'm') + '</span></div>').join('');
    const ph = [0, 1, 2, 3, 4].filter(i => num(get(D, 'B' + (11 + i))) > 0);
    const mx = Math.max(1, ...ph.map(i => num(get(Q, Q_PH[i].jt + '42'))));
    const phh = ph.length ? ph.map(i => '<div class="hb"><span>' + esc(get(D, 'A' + (11 + i))) + '</span><div><i style="width:' + (num(get(Q, Q_PH[i].jt + '42')) / mx * 100) + '%;background:' + PH_COL[i] + '"></i></div><b>' + FM.n1(get(Q, Q_PH[i].jt + '42')) + '</b></div>').join('') : '<p class="mute">Define las fases en la pestaña Proyecto.</p>';
    const eqUsed = rowsEq().length, sinRol = rowsEq().filter(r => !val(Q, 'D' + r)).length;
    const todo = [
      [!!(A.cliente && A.proyecto), 'Cliente y nombre del proyecto', 'proyecto'], [num(get(D, 'F16')) > 0, 'Fases y duración definidas', 'proyecto'],
      [eqUsed > 0 && num(get(Q, 'AV42')) > 0, 'Equipo con jornadas asignadas', 'equipo'], [eqUsed > 0 && sinRol === 0, 'Todos los consultores con rol (tarifa)', 'equipo'],
      [num(get(ME, 'N6')) > 0, 'Precio de venta capturado', 'eco'], [TABLES.ri1 && countUsed(TABLES.ri1) + countUsed(TABLES.ri2) > 0, 'Riesgos identificados', 'riesgos'], [countUsed(TABLES.su) > 0, 'Supuestos registrados', 'alcance']];
    const tl = todo.map(t => '<li class="' + (t[0] ? 'done' : '') + '" data-go="' + t[2] + '"><b>' + (t[0] ? '✓' : '○') + '</b>' + t[1] + '</li>').join('');
    return '<div class="kpis">' +
      kpi('Precio de venta', '<span class="lv" data-v="' + ME + '!N6" data-f="m">' + FM.m(get(ME, 'N6')) + '</span>', mon + ' · servicios', 'main') +
      kpi('Costo del proyecto', live(ME, 'C13', 'm'), 'Directo ' + live(ME, 'C10', 'm') + ' + provisiones netas ' + live(ME, 'C11', 'm')) +
      kpi('Margen directo antes de CCF', live(ME, 'N10', 'p1'), live(ME, 'N9', 'm') + ' · sobre VA de servicios') +
      kpi('Margen directo con CCF', live(ME, 'N14', 'p1'), live(ME, 'N13', 'm') + ' · sobre Valor Añadido') +
      kpi('Valor añadido', live(ME, 'N12', 'm'), 'con CCF') +
      kpi('EBITDA', live(ME, 'N16', 'm'), live(ME, 'N17', 'p1') + ' del VA') +
      kpi('Semáforo', stat(ME, 'N19'), 'Riesgo: ' + stat('Inicio', 'D14'), 'sem') + '</div>' +
      '<div class="g2">' + card('Dónde se va el costo', '<div class="sbar">' + bar + '</div><div class="leg">' + leg + '</div>') +
      card('Jornadas por fase', '<div class="hbars">' + phh + '</div>', { sub: 'Total: ' + live(Q, 'AV42', 'n1') + ' jornadas' }) + '</div>' +
      card('Qué falta para cerrar el alta', '<ul class="todo">' + tl + '</ul>');
  }
  function rowsEq() { const o = []; for (const r of EQ_ROWS) if (['A', 'B', 'C', 'D'].some(c => { const v = c === 'A' ? val(E, 'A' + (r + 62)) : val(Q, c + r); return v !== null && v !== ''; }) || weeklyTot(r + 62) > 0) o.push(r); return o; }
  function countUsed(spec) { let n = 0; for (let r = spec.r0; r <= spec.r1; r++) if (used(spec, r)) n++; return n; }
  const weeklyTot = r => { let t = 0; for (let c = 7; c <= 150; c++) t += num(val(E, L(c) + r)); return t; };

  function vProyecto() {
    const ae = (hooks.aes ? hooks.aes() : []).slice(); const cr = A.responsable || ''; if (cr && !ae.includes(cr)) ae.unshift(cr);
    const datos = card('Datos generales', '<div class="fgrid">' + field('Cliente / empresa', '<input class="ap-in" id="ap-cli" value="' + esc(A.cliente) + '"' + (hooks.ro && hooks.ro() ? ' disabled' : '') + '>') +
      field('Nombre del proyecto', inp(D, 'B6')) + field('Responsable de la propuesta (AE)', inp(D, 'B5', { sel: ae })) + field('Gerente de consultoría', inp(D, 'B4')) +
      field('ID de la alta', '<div class="ro">' + esc(A.id || '') + '</div>') + field('Moneda de la estimación', inp(DM, 'B5', { sel: ['USD', 'MXN', 'EUR'] })) + '</div>' + field('Descripción', inp(D, 'E4', { t: 'a' }), 'wide'));
    const fases = card('Fases del proyecto', '<div class="tw"><table class="ap-t"><thead><tr><th>Fase</th><th>Duración</th><th>Unidad</th><th>Meses</th><th>Jornadas</th><th>Cierra en mes</th></tr></thead><tbody>' +
      [0, 1, 2, 3, 4].map(i => { const r = 11 + i; return '<tr><td>' + inp(D, 'A' + r) + '</td><td>' + inp(D, 'B' + r, { t: 'n' }) + '</td><td>' + inp(D, 'C' + r, { sel: ['S', 'M', 'D'] }) + '</td><td class="r">' + live(D, 'F' + r, 'n1') + '</td><td class="r">' + live(D, 'H' + r, 'n1') + '</td><td class="r">' + live(D, 'I' + r, 'n0') + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td>Total</td><td></td><td></td><td class="r">' + live(D, 'F16', 'n1') + '</td><td class="r">' + live(D, 'H16', 'n1') + '</td><td></td></tr></tfoot></table></div><p class="mute">Unidad: S = semanas, M = meses, D = días. La duración total se refleja en el cronograma.</p>');
    const gar = card('Garantía y provisión', '<div class="fgrid">' + field('Periodo de garantía', inp(D, 'B22', { t: 'n' })) + field('Unidad', inp(D, 'C22', { sel: ['S', 'M', 'D'] })) + field('% de asignación del equipo', inp(D, 'I22', { t: 'p' })) +
      field('Etapa de referencia (garantía)', inp(D, 'J22', { sel: 'dv' })) + field('Etapa de la provisión de desviación', inp(D, 'B26', { sel: 'dv' })) + '</div>');
    const m = A.maestros || {}; const rows = Object.keys(K.FEED).map(r => { const t = K.FEED[r]; const v = get(DM, 'C' + r); return '<tr><td>' + esc(t[0]) + '</td><td>' + esc(t[1]) + '</td><td>' + esc(String(val(DM, 'B' + r) || t[2])) + '</td><td class="r">' + (isN(v) ? fn(v, 2) : '—') + '</td></tr>'; }).join('');
    const tar = card('Tarifas y tipo de cambio', '<div class="tcrow">' + chip('TC USD→MXN ' + fn(num(m.tc), 2), 'ok') + chip('Tarifario v' + (m.tarifarioV || '—')) + '<span class="mute">Vienen del Tarifario; se actualizan con «Actualizar tarifas». No se capturan aquí.</span></div>' +
      '<details><summary>Ver tarifas por jornada</summary><div class="tw"><table class="ap-t"><thead><tr><th>Unidad</th><th>División</th><th>Rol</th><th>Jornada (MXN / USD según rol)</th></tr></thead><tbody>' + rows + '</tbody></table></div></details>');
    return '<div class="g2">' + datos + fases + '</div><div class="g2">' + gar + tar + '</div>';
  }

  // ---------- Cronograma (Gantt) ----------
  function phases() {
    return [0, 1, 2, 3, 4].map(i => { const r = PH_ROWS[i]; return { i, name: get(D, 'A' + (11 + i)), dur: num(get(D, 'B' + (11 + i))), s: num(get(E, 'D' + r)), e: num(get(E, 'E' + r)), jorn: num(get(D, 'H' + (11 + i))), col: PH_COL[i] }; }).filter(p => p.dur > 0 && p.e > 0);
  }
  function vCrono() {
    return card('Cronograma del proyecto', '<div id="gantt"></div>', { sub: 'Las barras salen de las fases; las actividades las ajustas con semana de inicio y duración' }) +
      card('Carga semanal del equipo', '<div id="load"></div>', { sub: 'Días-consultor por semana (suma de la asignación del equipo)' });
  }
  function drawGantt() {
    const g = host.querySelector('#gantt'); if (!g) return; const ph = phases(); if (!ph.length) { g.innerHTML = '<p class="mute">Define la duración de las fases en la pestaña Proyecto para ver el cronograma.</p>'; return; }
    const N = Math.min(150, Math.max(4, Math.ceil(Math.max(...ph.map(p => p.e))))); const w = N > 40 ? 18 : N > 26 ? 24 : 32;
    const gridCols = '220px 54px 54px repeat(' + N + ',minmax(' + w + 'px,1fr))';
    let h = '<div class="gt" style="--w:' + w + 'px"><div class="gr gh" style="grid-template-columns:' + gridCols + '"><div>Fase / actividad</div><div class="c">Sem.</div><div class="c">Dur.</div>';
    for (let k = 0; k < N; k += 4) h += '<div class="mh" style="grid-column:span ' + Math.min(4, N - k) + '">Mes ' + (k / 4 + 1) + '</div>';
    h += '</div><div class="gr gw" style="grid-template-columns:' + gridCols + '"><div></div><div></div><div></div>';
    for (let k = 1; k <= N; k++) h += '<div class="wn">' + k + '</div>'; h += '</div>';
    ph.forEach(p => {
      const s = Math.max(1, Math.floor(p.s)), e = Math.min(N, Math.floor(p.e));
      const [a0, b0] = PH_ACT[p.i]; let nAct = 0; for (let r = a0; r <= b0; r++) if (val(E, 'A' + r)) nAct++;
      h += '<div class="gr pr" style="grid-template-columns:' + gridCols + '"><div class="nm tg" data-ph="' + p.i + '" role="button" tabindex="0" aria-expanded="' + !!st.open[p.i] + '"><span class="chev' + (st.open[p.i] ? ' o' : '') + '">▸</span><b style="background:' + p.col + '"></b>' + esc(p.name) + '<small>' + FM.n1(p.jorn) + ' jorn. · ' + nAct + ' act.</small></div><div class="c">' + s + '</div><div class="c">' + FM.n1(p.dur) + '</div>' +
        '<div class="bar" style="grid-column:' + (3 + s) + ' / span ' + Math.max(1, e - s + 1) + ';background:' + p.col + '"></div></div>';
      const [a, b] = PH_ACT[p.i]; let lastU = a - 1; for (let r = a; r <= b; r++) if (val(E, 'A' + r)) lastU = r; const shown = Math.min(b, Math.max(lastU + 1, st.shown['act' + p.i] || 0));
      if (st.open[p.i]) for (let r = a; r <= shown; r++) {
        const ns = val(E, 'D' + r), nd = val(E, 'F' + r); const as = isN(ns) ? Math.max(1, ns) : s, ad = isN(nd) ? Math.max(1, nd) : (e - s + 1); const filled = !!val(E, 'A' + r);
        h += '<div class="gr ac" style="grid-template-columns:' + gridCols + '"><div class="nm">' + inp(E, 'A' + r, { ph: 'Nueva actividad…' }) + '</div><div class="c">' + inp(E, 'D' + r, { t: 'n', ph: String(s) }) + '</div><div class="c">' + inp(E, 'F' + r, { t: 'n', ph: String(e - s + 1) }) + '</div>' +
          (filled ? '<div class="bar l" style="grid-column:' + (3 + Math.min(N, as)) + ' / span ' + Math.max(1, Math.min(ad, N - as + 1)) + ';background:' + p.col + '"></div>' : '') + '</div>';
      }
      if (st.open[p.i] && shown < b) h += '<div class="gr"><button class="ap-add s" data-addact="' + p.i + '" data-n="' + (shown + 1) + '">+ Actividad</button></div>';
    });
    g.innerHTML = h + '</div>';
    // carga semanal
    const ld = host.querySelector('#load'); if (!ld) return; const tot = []; let mx = 1; for (let k = 1; k <= N; k++) { let t = 0; for (const r0 of EQ_ROWS) t += num(val(E, L(6 + k) + (r0 + 62))); tot.push(t); mx = Math.max(mx, t); }
    ld.innerHTML = '<div class="gt" style="--w:' + w + 'px"><div class="gr" style="grid-template-columns:' + '220px 54px 54px repeat(' + N + ',minmax(' + w + 'px,1fr))' + ';align-items:end;height:84px"><div>Días-consultor</div><div></div><div></div>' +
      tot.map((t, k) => { const pi = ph.find(p => k + 1 >= Math.floor(p.s) && k + 1 <= Math.floor(p.e)); return '<div class="lb" title="Sem ' + (k + 1) + ': ' + FM.n1(t) + '"><i style="height:' + (t / mx * 70) + 'px;background:' + (pi ? pi.col : '#C5D0E3') + '"></i></div>'; }).join('') + '</div></div>';
  }

  // ---------- Equipo ----------
  function phaseWeeks(i) { const r = PH_ROWS[i]; const s = Math.floor(num(get(E, 'D' + r))), e = Math.floor(num(get(E, 'E' + r))); const o = []; for (let w = Math.max(1, s); w <= e && w <= 144; w++) o.push(w); return o; }
  function vEquipo() {
    const ph = [0, 1, 2, 3, 4].filter(i => num(get(D, 'B' + (11 + i))) > 0);
    const roles = dvList(Q, 'D7'), ws = dvList(Q, 'B7');
    const used = rowsEq(); const lastI = used.length ? EQ_ROWS.indexOf(used[used.length - 1]) : -1; const n = Math.min(EQ_ROWS.length, Math.max(lastI + 2, 4, st.eq)); st.eq = n;
    let h = '<datalist id="dl-ws">' + ws.map(w => '<option value="' + esc(w) + '">').join('') + '</datalist><div class="tw"><table class="ap-t eq"><thead><tr><th rowspan="2">Cargo</th><th rowspan="2">Rol (define la tarifa)</th><th rowspan="2">Workstream</th><th rowspan="2">Costo/día</th>' +
      ph.map(i => '<th class="ph" style="border-top-color:' + PH_COL[i] + '">' + esc(get(D, 'A' + (11 + i))) + '<small>' + FM.n1(get(D, 'H' + (11 + i))) + ' jorn. en la fase</small></th>').join('') + '<th rowspan="2">Total jorn.</th><th rowspan="2">Costo</th><th rowspan="2"></th></tr><tr>' +
      ph.map(() => '<th class="sb">Jornadas</th>').join('') + '</tr></thead><tbody>';
    for (const r of EQ_ROWS.slice(0, n)) {
      const er = r + 62; h += '<tr data-r="' + r + '"><td>' + inp(E, 'A' + er, { ph: 'Arquitecto, PM Director, Consultor Externo…' }) + '</td><td>' + inp(Q, 'D' + r, { sel: roles }) + '</td><td>' + inp(Q, 'B' + r, { free: 'dl-ws', ph: 'Elige o escribe…' }) + '</td><td class="r">' + live(Q, 'E' + r, 'n0') + '</td>';
      ph.forEach(i => { const q = Q_PH[i]; const j = get(Q, q.jt + r);
        h += '<td><input class="ap-in n jn" data-jt="' + r + '|' + i + '" inputmode="decimal" value="' + (isN(j) && j !== 0 ? Number(j.toFixed(2)) : '') + '"' + (hooks.ro && hooks.ro() ? ' disabled' : '') + '></td>'; });
      h += '<td class="r"><b>' + live(Q, 'AV' + r, 'n1') + '</b></td><td class="r">' + live(Q, 'AX' + r, 'n0') + '</td><td><button class="ico" data-wk="' + r + '" title="Asignación semanal">📅</button><button class="ico" data-delr="' + r + '" title="Eliminar esta línea">🗑</button></td></tr>';
      if (st.openWk[r]) h += '<tr class="wkr"><td colspan="' + (7 + ph.length) + '">' + weeklyEditor(r) + '</td></tr>';
    }
    h += '</tbody><tfoot><tr><td colspan="4">Total del equipo</td>' + ph.map(i => '<td class="r">' + live(Q, Q_PH[i].jt + '42', 'n1') + '</td>').join('') + '<td class="r"><b>' + live(Q, 'AV42', 'n1') + '</b></td><td class="r">' + live(Q, 'AX42', 'n0') + '</td><td></td></tr></tfoot></table></div>';
    if (n < EQ_ROWS.length) h += '<button class="ap-add" data-addeq="1">+ Agregar consultor</button>';
    return card('Equipo y jornadas', '<p class="mute">Escribe las <b>jornadas (man-days)</b> de cada consultor por fase; se reparten parejo en las semanas de la fase. Con 📅 las ajustas semana por semana.</p>' + h) +
      '<div class="kpis sm">' + kpi('Jornadas totales', live(Q, 'AV42', 'n1')) + kpi('Costo de consultoría', live(Q, 'AX42', 'm')) + kpi('Tarifa promedio SAP', live(ME, 'C15', 'm'), 'por jornada') + '</div>';
  }
  function delEq(r) {
    if (hooks.ro && hooks.ro()) return;
    const i = EQ_ROWS.indexOf(r); if (i < 0) return;
    const nm = val(E, 'A' + (r + 62)) || val(Q, 'D' + r) || 'esta línea'; if (!confirm('¿Eliminar «' + nm + '»?')) return;
    const cols = (sh, row) => Object.keys(K.MODEL.cells[sh]).filter(a => +a.replace(/\D/g, '') === row && K.MODEL.cells[sh][a].in && K.MODEL.cells[sh][a].f === undefined);
    const pair = row => [[Q, row], [E, row + 62]];
    for (let k = i; k < EQ_ROWS.length; k++) {   // recorre las líneas siguientes hacia arriba y limpia la última
      const cur = EQ_ROWS[k], nxt = EQ_ROWS[k + 1];
      pair(cur).forEach(([sh, row]) => cols(sh, row).forEach(a => { const c = a.replace(/\d/g, ''); const v = nxt ? val(sh, c + (sh === Q ? nxt : nxt + 62)) : null; K.setInput(sh, a, v === '' || v === undefined ? null : v); }));
    }
    keepScroll(draw);
  }
  function weeklyEditor(r) {
    const er = r + 62, ph = phases(); const N = Math.min(60, Math.max(4, Math.ceil(Math.max(0, ...ph.map(p => p.e))))); let h = '<div class="wke"><b>Días por semana (máx. 5)</b><div class="wkg">';
    for (let k = 1; k <= N; k++) { const pi = ph.find(p => k >= Math.floor(p.s) && k <= Math.floor(p.e)); h += '<label style="border-color:' + (pi ? pi.col : '#C5D0E3') + '"><span>S' + k + '</span><input class="ap-in n" data-i="' + esc(E + '!' + L(6 + k) + er) + '" data-num="1" inputmode="decimal" value="' + (isN(val(E, L(6 + k) + er)) ? val(E, L(6 + k) + er) : '') + '"></label>'; }
    return h + '</div></div>';
  }
  function setPhaseJornadas(r, i, j) {
    const W = phaseWeeks(i), er = r + 62; if (!W.length) return; const each = j / W.length;
    W.forEach(w => K.setInput(E, L(6 + w) + er, j === 0 ? null : each));
  }

  // ---------- Terceros / Valores / Viáticos / Fact. ----------
  function vTerceros() {
    const cat = '<details><summary>Catálogo de proveedores y margen embebido</summary><div class="tw"><table class="ap-t"><thead><tr><th>Empresa</th><th>Clasificación</th><th>Margen embebido</th><th>Qué trae el precio</th></tr></thead><tbody>' +
      Array.from({ length: 10 }, (_, k) => { const r = 6 + k; return '<tr><td>' + inp(PR, 'Y' + r) + '</td><td>' + inp(PR, 'Z' + r, { sel: ['Provisión', 'Tercero', 'Integrado'] }) + '</td><td>' + inp(PR, 'AA' + r, { t: 'p' }) + '</td><td class="mute">' + live(PR, 'AB' + r) + '</td></tr>'; }).join('') + '</tbody></table></div></details>';
    return card('Proveedores, servicios internos y terceros', table(TABLES.pr), { sub: 'Solo servicios de terceros e internos; la garantía se define en Proyecto' }) +
      '<div class="kpis sm">' + kpi('Costo terceros', live(PR, 'H25', 'm')) + kpi('Provisiones sin margen', live(PR, 'I25', 'm')) + kpi('Provisiones netas (tu costo)', live(PR, 'J25', 'm')) + kpi('Margen embebido (VA)', live(PR, 'W25', 'm')) + '</div>' + card(null, cat);
  }
  function vValores() { return card('Valores añadidos (sin cargo al cliente)', table(TABLES.va), { sub: 'Costos que SEIDOR absorbe: esfuerzo en jornadas o costo directo' }); }
  function vViaticos() {
    let vi = '<div class="tw"><table class="ap-t"><thead><tr><th>Concepto</th><th>Costo por día-consultor</th><th>Moneda</th><th>¿Aplica off-site?</th><th>Jornadas off-site</th><th>¿Aplica on-site?</th><th>Jornadas on-site</th><th>Total</th></tr></thead><tbody>';
    for (let k = 0; k < 5; k++) { const r = 6 + k, dm = 49 + k; vi += '<tr><td><b>' + live(DM, 'A' + dm) + '</b></td><td>' + inp(DM, 'B' + dm, { t: 'n' }) + '</td><td>' + inp(DM, 'C' + dm, { sel: ['USD', 'MXN', 'EUR', 'UF'] }) + '</td><td>' + inp(VI, 'D' + r, { sel: ['Sí', 'No'] }) + '</td><td class="r">' + live(VI, 'E' + r, 'n1') + '</td><td>' + inp(VI, 'G' + r, { sel: ['Sí', 'No'] }) + '</td><td class="r">' + live(VI, 'H' + r, 'n1') + '</td><td class="r">' + live(VI, 'L' + r, 'm') + '</td></tr>'; }
    vi += '</tbody><tfoot><tr><td colspan="7">Total viáticos (costo interno)</td><td class="r">' + live(VI, 'L11', 'm') + '</td></tr></tfoot></table></div>';
    return card('Viáticos', vi, { sub: 'Se calculan con las jornadas on/off-site del equipo' }) +
      card('Costo financiero y boletas de garantía', table(TABLES.cf) + '<div class="fgrid" style="margin-top:12px">' + field('Tasa anual boleta de seriedad', inp(DM, 'C66', { t: 'p' })) + field('Tasa anual boleta de fiel cumplimiento', inp(DM, 'C67', { t: 'p' })) + '</div>');
  }
  // ---------- gráfica de control de flujo: costo acumulado vs facturación acumulada ----------
  function flujoData() {
    let cost = [], bill = [], acc = 0, last = 0;
    for (let r = 17; r <= 53; r++) {
      const m = r - 17, ab = get(HI, 'AB' + r), n = get(HI, 'N' + r), d = get(HI, 'D' + r), i = get(HI, 'I' + r);
      const b = (isN(n) && n > 0 ? n : (isN(d) ? d : 0)) + (isN(i) ? i : 0);
      acc += b; cost[m] = isN(ab) ? ab : (m ? cost[m - 1] : 0); bill[m] = acc; if (b > 0) last = m;
    }
    const U12 = num(get(HI, 'U12')); const M = Math.min(36, Math.max(last, Math.ceil(U12) || 0, 1));
    return { cost: cost.slice(0, M + 1), bill: bill.slice(0, M + 1), M };
  }
  let FL = null;
  const monoPath = (xs, ys) => { // interpolación cúbica monótona (Fritsch-Carlson): suave y sin picos falsos
    const n = xs.length; if (n < 3) return xs.map((x, i) => (i ? 'L' : 'M') + x + ',' + ys[i]).join(' ');
    const dx = [], m = [], t = []; for (let i = 0; i < n - 1; i++) { dx[i] = xs[i + 1] - xs[i]; m[i] = (ys[i + 1] - ys[i]) / dx[i]; }
    t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (m[i] === 0) { t[i] = t[i + 1] = 0; continue; } const a = t[i] / m[i], b = t[i + 1] / m[i], h = Math.hypot(a, b); if (h > 3) { t[i] = 3 * a / h * m[i]; t[i + 1] = 3 * b / h * m[i]; } }
    let d = 'M' + xs[0] + ',' + ys[0]; for (let i = 0; i < n - 1; i++) d += ' C' + (xs[i] + dx[i] / 3) + ',' + (ys[i] + t[i] * dx[i] / 3) + ' ' + (xs[i + 1] - dx[i] / 3) + ',' + (ys[i + 1] - t[i + 1] * dx[i] / 3) + ' ' + xs[i + 1] + ',' + ys[i + 1]; return d;
  };
  function flujoSvg(W) {
    const { cost, bill, M } = flujoData(); const mx0 = Math.max(...cost, ...bill);
    if (!(mx0 > 0)) { FL = null; return '<p class="mute" style="color:#5E6B82">Define las fases, el precio y los hitos para ver la gráfica.</p>'; }
    W = Math.max(300, Math.min(2000, W || 720)); const H = W < 520 ? 250 : W > 1000 ? 380 : 320, L = W < 520 ? 44 : 54, R = 14, T = 16, B = 30, pw = W - L - R, ph = H - T - B;
    const step = Math.pow(10, Math.floor(Math.log10(mx0 / 4))); const nice = [1, 2, 2.5, 5, 10].map(k => k * step).find(k => mx0 / k <= 5) || step * 10; const top = Math.ceil(mx0 / nice) * nice;
    const X = m => L + (M ? m / M * pw : 0), Y = v => T + ph - v / top * ph;
    const ab = v => { const a = Math.abs(v); return (v < 0 ? '-' : '') + '$' + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'K' : Math.round(a)); };
    const fb = m => bill[Math.min(M, Math.floor(m + 1e-9))];
    const costXs = cost.map((_, m) => X(m)), costYs = cost.map(v => Y(v));
    const cpath = monoPath(costXs, costYs);
    // costo interpolado de forma lineal para el sombreado entre curvas
    const fc = m => { const i = Math.min(M - 1, Math.floor(m)); return M === 0 ? cost[0] : cost[i] + (cost[i + 1] - cost[i]) * (m - i); };
    let grid = ''; for (let v = 0; v <= top + 1e-6; v += nice) grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="rgba(14,30,63,' + (v === 0 ? '.28' : '.08') + ')"/><text x="' + (L - 8) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#8A97AC">' + ab(v) + '</text>';
    const ev = W < 520 ? (M > 12 ? 3 : 2) : (M > 24 ? 3 : M > 12 ? 2 : 1); let xl = ''; for (let m = 0; m <= M; m += ev) xl += '<text x="' + X(m) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="11" fill="#8A97AC">M' + m + '</text>';
    const N = Math.max(48, M * 16), pts = []; for (let q = 0; q <= N; q++) { const m = M * q / N; pts.push([m, fb(m), fc(m)]); }
    let areas = '', seg = [], sg = 0;
    const flush = () => { if (seg.length > 1) areas += '<polygon points="' + seg.map(q => X(q[0]) + ',' + Y(q[1])).join(' ') + ' ' + seg.slice().reverse().map(q => X(q[0]) + ',' + Y(q[2])).join(' ') + '" fill="url(#' + (sg >= 0 ? 'fgP' : 'fgN') + ')"/>'; seg = []; };
    pts.forEach(q => { const g = (q[1] - q[2]) >= -0.5 ? 1 : -1; if (seg.length && g !== sg) flush(); sg = g; seg.push(q); }); flush();
    let bp = 'M' + X(0) + ',' + Y(bill[0]); for (let m = 1; m <= M; m++) bp += ' H' + X(m) + ' V' + Y(bill[m]);
    const dots = bill.map((b, m) => (m === 0 ? b > 0 : b > bill[m - 1] + 0.5) ? '<circle cx="' + X(m) + '" cy="' + Y(b) + '" r="3.6" fill="#fff" stroke="#1E5BB8" stroke-width="2"/>' : '').join('');
    const sal = bill.map((b, m) => b - cost[m]); let mi = 0; sal.forEach((v, m) => { if (v < sal[mi]) mi = m; });
    const bad = sal[mi] < -0.5, mcol = bad ? '#D9534F' : '#2FA37A';
    const callout = '<line x1="' + X(mi) + '" x2="' + X(mi) + '" y1="' + Y(bill[mi]) + '" y2="' + Y(cost[mi]) + '" stroke="' + mcol + '" stroke-width="1.6" stroke-dasharray="3 3"/><circle cx="' + X(mi) + '" cy="' + Y(cost[mi]) + '" r="4.5" fill="' + mcol + '" stroke="#fff" stroke-width="2"/>';
    const endY = (v) => Y(v);
    FL = { L, T, pw, ph, M, cost, bill, sal, X, Y, ab, W, H };
    const tile = (lab, val, col, sub) => '<div class="kpi"><div class="l">' + lab + '</div><div class="v" style="color:' + col + '">' + val + '</div>' + (sub ? '<div class="s">' + sub + '</div>' : '') + '</div>';
    return '<div class="fkp">' + tile('Costo acumulado', FM.m(cost[M]), '#0E1E3F') + tile('Facturado acumulado', FM.m(bill[M]), '#0E1E3F') + tile('Saldo mínimo', FM.m(sal[mi]), mcol, 'Mes ' + mi + (bad ? ' · el costo supera lo facturado' : ' · siempre por encima del costo')) + '</div>' +
      '<div class="fwrap"><svg class="fsvg" width="100%" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Costo acumulado contra facturación acumulada por mes">' +
      '<defs><linearGradient id="fgP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2FA37A" stop-opacity=".28"/><stop offset="1" stop-color="#2FA37A" stop-opacity=".05"/></linearGradient><linearGradient id="fgN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9534F" stop-opacity=".3"/><stop offset="1" stop-color="#D9534F" stop-opacity=".08"/></linearGradient></defs>' +
      grid + '<g class="fl-area">' + areas + '</g>' +
      '<path d="' + bp + '" fill="none" stroke="#1E5BB8" stroke-opacity=".10" stroke-width="8" stroke-linejoin="round"/><path class="fl-draw" d="' + bp + '" fill="none" stroke="#1E5BB8" stroke-width="2.8" stroke-linejoin="round"/>' +
      '<path d="' + cpath + '" fill="none" stroke="#22A6D6" stroke-opacity=".10" stroke-width="8" stroke-linecap="round"/><path class="fl-draw" d="' + cpath + '" fill="none" stroke="#22A6D6" stroke-width="2.8" stroke-linecap="round"/>' +
      dots + callout + xl +
      '<g class="fl-hov" style="display:none"><line class="fh-l" y1="' + T + '" y2="' + (T + ph) + '" stroke="rgba(14,30,63,.3)" stroke-dasharray="2 4"/><circle class="fh-c" r="5" fill="#22A6D6" stroke="#fff" stroke-width="2"/><circle class="fh-b" r="5" fill="#1E5BB8" stroke="#fff" stroke-width="2"/></g>' +
      '<rect class="fl-hit" x="' + L + '" y="' + T + '" width="' + pw + '" height="' + ph + '" fill="transparent"/></svg><div class="ftip" style="display:none"></div></div>' +
      '<div class="fleg"><span><i style="background:#22A6D6"></i>Costo acumulado</span><span><i style="background:#1E5BB8"></i>Facturación acumulada <small>(los puntos son hitos de cobro)</small></span><span><i style="background:#2FA37A;opacity:.7"></i>Facturado cubre el costo</span><span><i style="background:#D9534F;opacity:.7"></i>Costo por encima de lo facturado</span></div>';
  }
  function drawFlujo(anim) {
    const el = host.querySelector('#flujoChart'); if (!el) return;
    el.innerHTML = flujoSvg(el.clientWidth); const svg = el.querySelector('svg'); if (!svg || !FL) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (anim && !reduce) { svg.querySelectorAll('.fl-draw').forEach(p => { const n = p.getTotalLength(); p.style.setProperty('--len', n); p.classList.add('go'); }); svg.querySelector('.fl-area').classList.add('go'); }
    const hov = svg.querySelector('.fl-hov'), tip = el.querySelector('.ftip'), wrap = el.querySelector('.fwrap');
    const show = ev => { const r = svg.getBoundingClientRect(); const x = (ev.clientX - r.left) * (FL.W / r.width); const m = Math.max(0, Math.min(FL.M, Math.round((x - FL.L) / FL.pw * FL.M)));
      hov.style.display = ''; hov.querySelector('.fh-l').setAttribute('x1', FL.X(m)); hov.querySelector('.fh-l').setAttribute('x2', FL.X(m)); hov.querySelector('.fh-c').setAttribute('cx', FL.X(m)); hov.querySelector('.fh-c').setAttribute('cy', FL.Y(FL.cost[m])); hov.querySelector('.fh-b').setAttribute('cx', FL.X(m)); hov.querySelector('.fh-b').setAttribute('cy', FL.Y(FL.bill[m]));
      const sd = FL.sal[m]; tip.innerHTML = '<b>Mes ' + m + '</b><div><i style="background:#22A6D6"></i>Costo <span>' + FM.m(FL.cost[m]) + '</span></div><div><i style="background:#1E5BB8"></i>Facturado <span>' + FM.m(FL.bill[m]) + '</span></div><div class="' + (sd < -0.5 ? 'neg' : 'pos') + '">Saldo <span>' + FM.m(sd) + '</span></div>';
      tip.style.display = ''; const tw = tip.offsetWidth, px = (FL.X(m) / FL.W) * r.width; tip.style.left = Math.max(4, Math.min(r.width - tw - 4, px + 12 > r.width - tw ? px - tw - 12 : px + 12)) + 'px'; tip.style.top = '14px'; };
    const hide = () => { hov.style.display = 'none'; tip.style.display = 'none'; };
    svg.addEventListener('pointermove', show); svg.addEventListener('pointerdown', show); svg.addEventListener('pointerleave', hide);
  }
  function vFact() {
    requestAnimationFrame(() => drawFlujo(true));
    const hd = card('Esquema de facturación', '<div class="fgrid">' + field('Monto total del proyecto', '<div class="ro big">' + live(HI, 'D6', 'm') + '</div>') + field('% al inicio', inp(HI, 'D7', { t: 'p' })) + field('% por hitos de proyecto', inp(HI, 'D8', { t: 'p' })) +
      field('% recurrente', '<div class="ro">' + live(HI, 'D9', 'p0') + '</div>') + field('Mes inicio recurrencia', inp(HI, 'D11', { sel: 'dv' })) + field('Mes término recurrencia', inp(HI, 'D12', { sel: 'dv' })) + '</div>');
    const n = Math.max(0, Math.min(37, Math.ceil(num(get(D, 'F16') + 2)) + 2)); let t = '<div class="tw"><table class="ap-t"><thead><tr><th>Mes</th><th>Hito propuesto</th><th>%</th><th>Monto</th><th>Recurrente</th><th>Hito final</th><th>Monto final</th></tr></thead><tbody>';
    for (let r = 17; r <= 17 + n; r++) t += '<tr><td><b>' + live(HI, 'A' + r) + '</b></td><td class="mute">' + live(HI, 'B' + r) + '</td><td class="r">' + live(HI, 'C' + r, 'p0') + '</td><td class="r">' + live(HI, 'D' + r, 'n0') + '</td><td class="r">' + live(HI, 'I' + r, 'n0') + '</td><td>' + inp(HI, 'L' + r, { ph: 'Descripción' }) + '</td><td>' + inp(HI, 'N' + r, { t: 'n' }) + '</td></tr>';
    t += '</tbody><tfoot><tr><td colspan="3">Totales</td><td class="r">' + live(HI, 'D15', 'n0') + '</td><td class="r">' + live(HI, 'I15', 'n0') + '</td><td></td><td class="r">' + live(HI, 'N15', 'n0') + '</td></tr></tfoot></table></div>';
    return hd + card('Hitos de facturación', t, { sub: 'Los montos propuestos se calculan con el esquema; captura el hito final si es distinto' }) + card('Control de flujo: lo que cuesta vs lo que facturas', '<div id="flujoChart" style="min-height:360px"></div>', { sub: 'Acumulado por mes del proyecto' }) + card('Control de flujo', '<div class="fgrid">' + [9, 10, 11, 12, 13].map(r => field(String(val(HI, 'T' + r) || ''), '<div class="ro">' + live(HI, 'U' + r, r === 12 ? 'n0' : 'm') + '</div>')).join('') + field('Estatus', stat(HI, 'U14')) + '</div>');
  }
  function vRiesgos() {
    const mat = '<table class="ap-t mini"><thead><tr><th>Prob. \\ Impacto</th>' + ['L', 'M', 'N'].map(c => '<th>' + esc(val(RI, c + '5') || '') + '</th>').join('') + '</tr></thead><tbody>' + [6, 7, 8].map(r => '<tr><th>' + esc(val(RI, 'K' + r) || '') + '</th>' + ['L', 'M', 'N'].map(c => '<td><span class="chip ' + semCls(String(val(RI, c + r) || '')) + '">' + esc(val(RI, c + r) || '') + '</span></td>').join('') + '</tr>').join('') + '</tbody></table>';
    return card('Riesgos internos', table(TABLES.ri1)) + card('Riesgos del cliente', table(TABLES.ri2)) + card('Matriz probabilidad × impacto', mat, { cls: 'ref' });
  }
  function vAlcance() {
    const sum = [37, 38, 39, 40, 41].map(r => { let v = null; for (const c of ['B', 'C', 'D', 'E', 'F']) { const x = get(DE, c + r); if (x !== null && x !== '' && !(x instanceof X.XlErr)) { v = x; break; } } return '<div class="fl"><label>' + esc(val(DE, 'A' + r) || '') + '</label><div class="ro">' + (isN(v) ? fn(v, 1) : esc(v == null ? '—' : v)) + '</div></div>'; }).join('');
    return card('Supuestos del proyecto', table(TABLES.su)) + card('Desarrollos identificados (RICEFW)', table(TABLES.de) + '<div class="fgrid" style="margin-top:12px">' + sum + '</div>');
  }
  function vEco() {
    const sc = [['F', 'Piso'], ['G', 'Aceptable'], ['H', 'Ideal'], ['I', 'Deseado']];
    let t = '<div class="tw"><table class="ap-t"><thead><tr><th></th>' + sc.map(s => '<th>' + s[1] + '</th>').join('') + '</tr></thead><tbody>' +
      '<tr><td>Margen directo objetivo</td>' + sc.map(s => '<td>' + inp(ME, s[0] + '6', { t: 'p' }) + '</td>').join('') + '</tr>' +
      '<tr><td>Precio de venta (' + cur() + ')</td>' + sc.map(s => '<td class="r"><b>' + live(ME, s[0] + '10', 'n0') + '</b></td>').join('') + '</tr>' +
      '<tr><td>Equivalente MXN</td>' + sc.map(s => '<td class="r">' + live(ME, s[0] + '11', 'n0') + '</td>').join('') + '</tr>' +
      '<tr><td>Tarifa promedio SAP</td>' + sc.map(s => '<td class="r">' + live(ME, s[0] + '14', 'n0') + '</td>').join('') + '</tr>' +
      '<tr><td></td>' + sc.map(s => '<td><button class="btn btn-ghost use" data-use="' + s[0] + '" style="padding:5px 10px;font-size:12px">Usar este precio</button></td>').join('') + '</tr></tbody></table></div>';
    const precio = card('Precio de venta', '<div class="fgrid">' + field('Valor final del proyecto (' + cur() + ')', inp(ME, 'J10', { t: 'n', ph: 'Captura el precio' })) + field('…o valor final en MXN', inp(ME, 'K11', { t: 'n', ph: 'opcional' })) +
      field('Margen directo resultante', '<div class="ro big">' + live(ME, 'J6', 'p1') + '</div>') + '</div>' + t);
    const filas = [6, 7, 8, 9, 10, 11, 12, 13, 14].map(r => '<div class="kv"><span>' + esc(val(ME, 'B' + r) || '') + '</span>' + live(ME, 'C' + r, 'm') + '</div>').join('');
    const res = [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17].map(r => { const l = String(val(ME, 'M' + r) || ''); const pct = /%/.test(l); return '<div class="kv"><span>' + esc(l) + '</span>' + live(ME, 'N' + r, pct ? 'p1' : 'm') + '</div>'; }).join('');
    const ccf = card('Suscripción SAP (CCF / C&S)', '<div class="fgrid">' + field('ACV — valor anual', inp(ME, 'C19', { t: 'n' })) + field('Años del contrato', inp(ME, 'C20', { t: 'n' })) + field('CCF % sobre TCV', inp(ME, 'C22', { t: 'p' })) + field('TCV', '<div class="ro">' + live(ME, 'C21', 'm') + '</div>') + field('Monto CCF', '<div class="ro">' + live(ME, 'C23', 'm') + '</div>') + field('Revenue total del deal', '<div class="ro">' + live(ME, 'C27', 'm') + '</div>') + '</div>');
    const jr = '<div class="tw"><table class="ap-t"><thead><tr><th></th>' + [0, 1, 2, 3, 4].map(i => '<th>' + esc(get(D, 'A' + (11 + i))) + '</th>').join('') + '<th>Total</th></tr></thead><tbody>' + [39, 40, 41, 42].map(r => '<tr><td>' + esc(val(ME, 'E' + r)) + '</td>' + ['F', 'G', 'H', 'J', 'K', 'L'].map(c => '<td class="r">' + live(ME, c + r, 'n1') + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
    const simCard = card('Simulador de margen deal', '<p class="mute" style="margin:0 0 12px;font-size:13px">Simula cuánto del CCF cedes al cliente como descuento en servicios. No modifica el alta.</p><div class="fgrid">' + field('Descuento como % del CCF', '<input class="ap-in sim-in" data-sim="pct" type="number" min="0" max="100" step="1" value="' + SIM.pct + '">') + field('Descuento en monto (' + cur() + ')', '<input class="ap-in sim-in" data-sim="d" type="number" min="0" step="1000" value="' + SIM.d + '">') + '</div><div class="sim-q">' + [0, 25, 50, 75, 100].map(x => '<button type="button" class="btn btn-ghost" data-simq="' + x + '">' + x + '% del CCF</button>').join('') + '</div><div id="simOut"></div>', { sub: 'Descuento a servicios, no a licencias' });
    requestAnimationFrame(simPaint);
    return '<div class="kpis sm">' + kpi('Semáforo (con CCF)', stat(ME, 'N19')) + kpi('Servicios solos', stat(ME, 'N18')) + kpi('Venta mínima de servicios', live(ME, 'N20', 'm')) + kpi('EBITDA % VA', live(ME, 'N17', 'p1')) + '</div>' +
      precio + '<div class="g2">' + card('Resultado del proyecto (base: valor añadido)', '<div class="kvs">' + res + '</div>') + card('Costos', '<div class="kvs">' + filas + '</div>') + '</div>' + ccf + simCard + card('Distribución de jornadas', jr);
  }
  const VIEWS = { resumen: vResumen, proyecto: vProyecto, crono: vCrono, equipo: vEquipo, terceros: vTerceros, valores: vValores, viaticos: vViaticos, fact: vFact, riesgos: vRiesgos, alcance: vAlcance, eco: vEco };

  // ---------- montaje ----------
  function refreshLive() {
    K.M.clear();
    host.querySelectorAll('[data-v]').forEach(el => { const [s, r] = splitKey(el.dataset.v); const v = get(s, r); const f = el.dataset.f || 't'; const txt = FM[f](v); if (el.textContent !== txt) el.textContent = txt;
      if (el.dataset.st) { el.classList.remove('ok', 'warn', 'bad'); const c = semCls(typeof v === 'string' ? v : ''); if (c) el.classList.add(c); } });
    host.querySelectorAll('input[data-jt],input[data-on]').forEach(i => { if (document.activeElement === i) return; const [r, p] = (i.dataset.jt || i.dataset.on).split('|'); const q = Q_PH[+p]; const v = get(Q, (i.dataset.jt ? q.jt : q.on) + r); i.value = isN(v) && v !== 0 ? Number(v.toFixed(2)) : ''; });
    if (active === 'crono') drawGantt();
    if (active === 'fact') drawFlujo(false);
    if (active === 'eco') simPaint();
  }
  if (!window.__flRz) { window.__flRz = 1; let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (active === 'fact') drawFlujo(false); }, 150); }); }
  const SIM = { pct: 0, d: 0 };
  function simCalc() {
    const g = r => num(get(ME, r)), d = SIM.d, q6 = g('Q6'), q7 = g('Q7'), q8 = g('Q8'), q10 = g('Q10'), q11 = g('Q11'), c10 = g('C10');
    const f = dd => { const n6 = g('N6') - dd, n8 = g('N8') - dd, n9 = n8 - c10, va = g('N12') - dd, n13 = va - c10;
      const mAnt = n8 > 0 ? n9 / n8 : 0, mDes = va > 0 ? n13 / va : 0, mb = va > 0 ? (n13 - va * q6) / va : 0, eb = n13 - va * (q6 + q7 + q8), ebp = va > 0 ? eb / va : 0;
      const sA = n6 <= 0 ? 'Captura precio final' : n9 < 0 ? 'SERVICIOS EN NEGATIVO' : mAnt < q10 ? 'BAJO PISO, ARRIBA DE 0' : 'SERVICIOS OK';
      const sT = n6 <= 0 ? 'Captura precio final' : mDes < q10 ? 'BAJO PISO' : mDes < q11 ? 'ACEPTABLE' : 'SALUDABLE';
      return { n6, n9, va, n13, mAnt, mDes, mb, eb, ebp, sA, sT }; };
    const mx = q => { const n12 = g('N12'), n13 = g('N13'); return q < 1 ? Math.max(0, (n13 - q * n12) / (1 - q)) : 0; };
    return { a: f(0), b: f(d), ccf: g('N11'), maxPiso: mx(q10), maxObj: mx(q11), n6: g('N6') };
  }
  function simPaint() {
    const out = host.querySelector('#simOut'); if (!out) return;
    const r = simCalc(), A = r.a, B = r.b;
    const dl = (x, y, p) => { const v = y - x; if (Math.abs(v) < 1e-9) return '<span class="mute">—</span>'; return '<span style="color:' + (v < 0 ? '#D9534F' : '#2FA37A') + '">' + (v > 0 ? '+' : '') + (p ? (v * 100).toFixed(1) + ' pts' : FM.m(v)) + '</span>'; };
    const sem = t => '<span class="chip ' + semCls(t) + '">' + esc(t) + '</span>';
    const row = (l, x, y, p) => '<tr><td>' + l + '</td><td class="r">' + (p ? FM.p1(x) : FM.m(x)) + '</td><td class="r"><b>' + (p ? FM.p1(y) : FM.m(y)) + '</b></td><td class="r">' + dl(x, y, p) + '</td></tr>';
    out.innerHTML = '<div class="tw"><table class="ap-t"><thead><tr><th></th><th class="r">Actual</th><th class="r">Simulado</th><th class="r">Diferencia</th></tr></thead><tbody>' +
      row('Precio de venta de servicios', A.n6, B.n6) + '<tr><td>CCF recibido</td><td class="r">' + FM.m(r.ccf) + '</td><td class="r"><b>' + FM.m(r.ccf) + '</b></td><td class="r"><span class="mute">—</span></td></tr>' +
      row('Margen directo antes de CCF (monto)', A.n9, B.n9) + row('Margen directo antes de CCF %', A.mAnt, B.mAnt, 1) +
      row('Valor añadido con CCF', A.va, B.va) + row('Margen directo con CCF (monto)', A.n13, B.n13) + row('Margen directo con CCF % VA', A.mDes, B.mDes, 1) +
      row('Margen bruto % VA', A.mb, B.mb, 1) + row('EBITDA', A.eb, B.eb) + row('EBITDA % VA', A.ebp, B.ebp, 1) +
      '<tr><td>Semáforo servicios solos</td><td class="r">' + sem(A.sA) + '</td><td class="r">' + sem(B.sA) + '</td><td></td></tr>' +
      '<tr><td>Semáforo total (con CCF)</td><td class="r">' + sem(A.sT) + '</td><td class="r">' + sem(B.sT) + '</td><td></td></tr></tbody></table></div>' +
      '<div class="sim-mx"><div class="kpi"><div class="l">Descuento máximo sin bajar del objetivo</div><div class="v">' + FM.m(r.maxObj) + '</div><div class="s">' + (r.ccf > 0 ? FM.p0(r.maxObj / r.ccf) + ' del CCF' : '') + '</div></div>' +
      '<div class="kpi"><div class="l">Descuento máximo sin bajar del piso</div><div class="v">' + FM.m(r.maxPiso) + '</div><div class="s">' + (r.ccf > 0 ? FM.p0(r.maxPiso / r.ccf) + ' del CCF' : '') + ' · EBITDA = 0</div></div></div>';
  }
  const splitKey = k => { const i = k.lastIndexOf('!'); return [k.slice(0, i), k.slice(i + 1)]; };
  const parse = s => { s = String(s).trim(); if (s === '') return null; const t = s.replace(/[,$\s]/g, ''); return /^[+-]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : s; };
  function onChange(e) {
    const t = e.target; if (!t.dataset) return;
    if (t.id === 'ap-cli') { A.cliente = t.value; if (hooks.dirty) hooks.dirty(); return; }
    if (t.dataset.jt) { const [r, i] = t.dataset.jt.split('|').map(Number); const v = parse(t.value); setPhaseJornadas(r, i, isN(v) ? Math.max(0, v) : 0); refreshLive(); return; }
    if (t.dataset.on) { const [r, i] = t.dataset.on.split('|').map(Number); const v = parse(t.value); const h = num(get(D, 'H' + (11 + i))); K.setInput(Q, Q_PH[i].pct + r, isN(v) && h > 0 ? Math.min(1, v / h) : null); refreshLive(); return; }
    if (!t.dataset.i) return; const [s, r] = splitKey(t.dataset.i); let v;
    if (t.tagName === 'SELECT') v = t.value === '' ? null : t.value; else if (t.dataset.pct) { const x = parse(String(t.value).replace('%', '')); v = isN(x) ? x / 100 : x; } else if (t.dataset.num) v = parse(t.value); else v = t.value === '' ? null : t.value;
    if (t.tagName === 'SELECT' && v !== null && /^-?\d+(\.\d+)?$/.test(v) && !/^[A-Z]/i.test(v)) v = Number(v);
    K.setInput(s, r, v);
    if (s === D && r === 'B6') A.proyecto = v || ''; if (s === D && r === 'B5') A.responsable = v || '';
    refreshLive();
    if (active === 'equipo' && s === D && /^[ABC]1[1-5]$/.test(r)) keepScroll(draw);
  }
  function onClick(e) {
    const tg = e.target.closest('[data-ph]'); if (tg) { const i = +tg.dataset.ph; st.open[i] = !st.open[i]; keepScroll(draw); return; }
    const xn = e.target.closest('[data-xnew]'); if (xn) { root.AltaExtras.dialog(A, id => { if (hooks.dirty) hooks.dirty(); active = 'x:' + id; draw(); }, Object.keys((K.MODEL && K.MODEL.file) || {})); return; }
    const b = e.target.closest('[data-add],[data-addact],[data-addeq],[data-delr],[data-wk],[data-go],[data-use],[data-tab]'); if (!b) return;
    if (b.dataset.tab) { active = b.dataset.tab; draw(); return; }
    if (b.dataset.go) { active = b.dataset.go; draw(); return; }
    if (b.dataset.add) { st.shown[b.dataset.add] = +b.dataset.n; keepScroll(draw); return; }
    if (b.dataset.addact) { st.shown['act' + b.dataset.addact] = +b.dataset.n; keepScroll(draw); return; }
    if (b.dataset.delr) { delEq(+b.dataset.delr); return; }
    if (b.dataset.addeq) { st.eq += 1; keepScroll(draw); return; }
    if (b.dataset.wk) { const r = +b.dataset.wk; st.openWk[r] = !st.openWk[r]; keepScroll(draw); return; }
    if (b.dataset.use) { const v = get(ME, b.dataset.use + '10'); if (isN(v)) { K.setInput(ME, 'J10', Math.round(v)); K.setInput(ME, 'K11', null); keepScroll(draw); } }
  }
  const keepScroll = f => { const y = window.scrollY; f(); window.scrollTo(0, y); };
  function head() {
    return '<div class="ap-hero"><div><div class="k">Alta de proyecto · ' + esc(A.id || '') + '</div><h2>' + esc(A.cliente || 'Cliente') + '</h2><div class="sub">' + esc(val(D, 'B6') || A.proyecto || 'Sin nombre de proyecto') + (A.responsable ? ' · AE: ' + esc(A.responsable) : '') + '</div></div>' +
      '<div class="hr"><div class="pz">' + live(ME, 'N6', 'm') + ' <small>' + esc(cur()) + '</small></div>' + stat(ME, 'N19') + '</div></div>';
  }
  function draw() {
    const ex = (A && A.extras) || [], ro0 = hooks.ro && hooks.ro();
    if (active.startsWith('x:') && !ex.some(x => 'x:' + x.id === active)) active = 'resumen';
    const tabs = TABS.map(t => '<button class="' + (t[0] === active ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>').join('') +
      ex.map(x => '<button class="' + ('x:' + x.id === active ? 'on' : '') + '" data-tab="x:' + x.id + '">' + esc(x.nombre) + '</button>').join('') +
      (ro0 ? '' : '<button class="xnew" data-xnew="1" title="Agregar una pestaña adicional">＋ Pestaña</button>');
    const body = active.startsWith('x:') ? root.AltaExtras.view(A, active.slice(2), ro0) : VIEWS[active]();
    host.innerHTML = head() + '<nav class="ap-tabs">' + tabs + '</nav><div class="ap-body">' + body + '</div>';
    if (active === 'crono') drawGantt();
  }
  function mount(el, alta, h, core) {
    K = core; X = K.X; A = alta; hooks = h || {}; host = el; defTables(); injectCss();
    if (!host.dataset.simw) { host.dataset.simw = 1;
      host.addEventListener('input', e => { const t = e.target.closest && e.target.closest('.sim-in'); if (!t) return; const ccf = num(get(ME, 'N11')); let v = Math.max(0, parseFloat(t.value) || 0);
        if (t.dataset.sim === 'pct') { SIM.pct = Math.min(100, v); SIM.d = Math.round(ccf * SIM.pct / 100); const o = host.querySelector('[data-sim=d]'); if (o) o.value = SIM.d; } else { SIM.d = v; SIM.pct = ccf > 0 ? Math.round(v / ccf * 1000) / 10 : 0; const o = host.querySelector('[data-sim=pct]'); if (o) o.value = SIM.pct; } simPaint(); });
      host.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-simq]'); if (!b) return; const ccf = num(get(ME, 'N11')); SIM.pct = +b.dataset.simq; SIM.d = Math.round(ccf * SIM.pct / 100); host.querySelectorAll('.sim-in').forEach(i => i.value = i.dataset.sim === 'pct' ? SIM.pct : SIM.d); simPaint(); }); }
    if (!host.dataset.wired) { host.addEventListener('change', onChange); host.addEventListener('click', onClick); host.dataset.wired = 1; }
    if (root.AltaExtras) { root.AltaExtras.injectCss(); if (!host.dataset.xwired) { root.AltaExtras.wire(host, () => A, to => { if (typeof to === 'string') active = to; keepScroll(draw); }, () => hooks.dirty && hooks.dirty(), () => !!(hooks.ro && hooks.ro())); host.dataset.xwired = 1; } }
    host.classList.add('ap'); draw();
  }
  function injectCss() {
    if (document.getElementById('ap-css')) return; const s = document.createElement('style'); s.id = 'ap-css'; s.textContent = `
.ap{--n:#0E1E3F;--b:#1E5BB8;--c:#22A6D6;--g:#5E6B82;--l:#E1E9F4}
.ap *{box-sizing:border-box}
.ap-hero{display:flex;justify-content:space-between;align-items:center;gap:20px;background:linear-gradient(120deg,#0E1E3F 0%,#1E5BB8 100%);color:#fff;border-radius:20px;padding:22px 28px;margin-bottom:14px}
.ap-hero .k{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#9CC4F5}.ap-hero h2{margin:2px 0 2px;font-size:26px;font-weight:700}.ap-hero .sub{color:#C7DBF7;font-size:14px}
.ap-hero .hr{text-align:right;display:flex;flex-direction:column;gap:8px;align-items:flex-end}.ap-hero .pz{font-size:30px;font-weight:700}.ap-hero .pz small{font-size:13px;font-weight:500;color:#9CC4F5}
.chip{display:inline-block;padding:3px 12px;border-radius:999px;font-size:12px;font-weight:600;background:#EEF2F9;color:#475569;border:1px solid #DCE5F3}
.chip.ok{background:#E3F6EC;color:#157347;border-color:#BFE6D0}.chip.warn{background:#FFF3D6;color:#9A6700;border-color:#F3DFA2}.chip.bad{background:#FDE4E4;color:#B42318;border-color:#F6BDBD}
.ap-hero .chip{background:rgba(255,255,255,.16);color:#fff;border-color:rgba(255,255,255,.3)}.ap-hero .chip.ok{background:#1AA36A;color:#fff}.ap-hero .chip.warn{background:#F2A900;color:#1b1b1b}.ap-hero .chip.bad{background:#E5484D;color:#fff}
.ap-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;position:sticky;top:0;z-index:5;background:#F3F6FB;padding:8px 0}
.ap-tabs button{border:1px solid var(--l);background:#fff;color:var(--g);padding:8px 14px;border-radius:999px;font-size:13px;font-weight:600;cursor:pointer;font-family:inherit}.ap-tabs button.xnew{border-style:dashed;color:var(--b)}.ap-tabs button:hover{border-color:var(--b);color:var(--b)}.ap-tabs button.on{background:var(--n);border-color:var(--n);color:#fff}
.ap-card{background:#fff;border:1px solid var(--l);border-radius:18px;padding:20px 22px;margin-bottom:14px;box-shadow:0 1px 2px rgba(14,30,63,.04)}
.ap-card>.ch{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-bottom:14px}.ap-card h3{margin:0;font-size:16px;color:var(--n)}.ap-card .ch span{font-size:12px;color:#8A97AC}
.g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(380px,1fr));gap:14px}.g2 .ap-card{margin-bottom:0}.g2{margin-bottom:14px}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:14px}.kpis.sm{margin-top:14px}
.kpi{background:#fff;border:1px solid var(--l);border-radius:16px;padding:14px 16px}.kpi .l{font-size:11.5px;color:#8A97AC;text-transform:uppercase;letter-spacing:.04em}.kpi .v{font-size:24px;font-weight:700;color:var(--n);margin:4px 0 2px}.kpi .s{font-size:12px;color:var(--g)}
.kpi.main{background:linear-gradient(135deg,#1E5BB8,#0E1E3F);border:0}.kpi.main .l,.kpi.main .s{color:#B8D0F2}.kpi.main .v{color:#fff}
.sbar{display:flex;height:16px;border-radius:99px;overflow:hidden;background:#EEF2F9;margin-bottom:14px}.sbar i{display:block;height:100%}
.leg{display:grid;gap:7px;font-size:13px}.leg div{display:flex;align-items:center;gap:8px}.leg b{width:10px;height:10px;border-radius:3px}.leg span{margin-left:auto;font-weight:600}
.hb{display:grid;grid-template-columns:130px 1fr 54px;gap:10px;align-items:center;font-size:13px;margin-bottom:9px}.hb>div{background:#EEF2F9;border-radius:99px;height:12px;overflow:hidden}.hb i{display:block;height:100%;border-radius:99px}.hb b{text-align:right}
.todo{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:8px}.todo li{display:flex;gap:10px;align-items:center;padding:10px 14px;border:1px solid var(--l);border-radius:12px;cursor:pointer;font-size:13.5px;color:var(--n)}.todo li b{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#FFF3D6;color:#9A6700;font-size:12px}.todo li.done b{background:#E3F6EC;color:#157347}.todo li:hover{border-color:var(--b)}
.fgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px}.fl label{display:block;font-size:12px;color:var(--g);margin-bottom:5px;font-weight:600}.fl.wide{margin-top:14px}
.ap-in{width:100%;border:1px solid transparent;background:#F6F8FC;border-radius:9px;padding:8px 10px;font:inherit;font-size:13.5px;color:var(--n);transition:.12s}.ap-in:hover{border-color:#C9D6EA;background:#fff}.ap-in:focus{outline:0;border-color:var(--b);background:#fff;box-shadow:0 0 0 3px rgba(30,91,184,.15)}.ap-in.n{text-align:right}textarea.ap-in{resize:vertical}select.ap-in{cursor:pointer}
.ap-in:disabled{opacity:.6}.pc{position:relative;display:block}.pc:after{content:'%';position:absolute;right:10px;top:50%;transform:translateY(-50%);color:#8A97AC;font-size:12px;pointer-events:none}.pc .ap-in{padding-right:24px}
.ro{padding:8px 2px;font-size:14px;color:var(--n);font-weight:600}.ro.big{font-size:20px}.mute{color:#8A97AC;font-size:12.5px}
.tw{overflow:auto;border:1px solid var(--l);border-radius:12px}.ap-t{border-collapse:collapse;width:100%;font-size:13px}.ap-t th{background:#F6F8FC;color:var(--g);font-weight:600;font-size:11.5px;text-align:left;padding:9px 10px;border-bottom:1px solid var(--l);white-space:nowrap;vertical-align:bottom}
.ap-t td{padding:5px 6px;border-bottom:1px solid #EEF2F9;vertical-align:middle}.ap-t td.r{text-align:right;padding-right:12px;white-space:nowrap}.ap-t tbody tr:hover td{background:#FAFCFF}.ap-t tfoot td{background:#F6F8FC;font-weight:700;padding:9px 10px;color:var(--n)}.ap-t th small{display:block;font-weight:400;color:#8A97AC;font-size:11px;margin-top:2px}
.ap-t th.ph{border-top:3px solid;text-align:center}.ap-t th.sb{text-align:center;font-size:11px}.ap-t.eq .jn{width:66px}.ap-t.eq tr:not(.wkr) td:first-child{min-width:300px}.ap-t.eq tr:not(.wkr) td:first-child .ap-in{width:100%;min-width:280px}.gr .nm.tg{cursor:pointer;user-select:none}.gr .nm.tg:hover{color:#1E5BB8}.chev{display:inline-block;font-size:11px;color:#8A97AC;transition:transform .15s;width:12px}.chev.o{transform:rotate(90deg)}.ap-t.eq td:nth-child(2) select{min-width:190px}.ap-t.mini th,.ap-t.mini td{padding:6px 10px;text-align:center}
.ap-add{margin-top:10px;border:1px dashed #B6C6E0;background:#fff;color:var(--b);padding:8px 16px;border-radius:10px;cursor:pointer;font:inherit;font-size:13px;font-weight:600}.ap-add:hover{background:#F2F7FF}.ap-add.s{padding:3px 10px;font-size:12px;margin:2px 0 6px;justify-self:start;grid-column:1/span 2}
.ico{border:0;background:none;cursor:pointer;font-size:16px;opacity:.6}.ico:hover{opacity:1}
.tw{container-type:inline-size}.fkp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.fwrap{position:relative}.fsvg{display:block;width:100%;max-width:100%;height:auto;touch-action:pan-y;overflow:visible}.fl-hit{cursor:crosshair}.ftip{position:absolute;pointer-events:none;background:#fff;border:1px solid var(--l);border-radius:12px;padding:9px 12px;font-size:12px;color:#5E6B82;min-width:150px;box-shadow:0 8px 24px rgba(14,30,63,.14)}.ftip b{display:block;color:#0E1E3F;margin-bottom:4px}.ftip div{display:flex;align-items:center;gap:7px;padding:1px 0}.ftip i{width:8px;height:8px;border-radius:50%;flex:none}.ftip div span{margin-left:auto;font-weight:600;color:#0E1E3F}.ftip .pos span{color:#2FA37A}.ftip .neg span{color:#D9534F}.ftip div.pos,.ftip div.neg{border-top:1px solid var(--l);margin-top:4px;padding-top:5px}.fleg{display:flex;gap:6px 18px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:#5E6B82}.fleg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}.fleg small{opacity:.8}.fl-draw.go{stroke-dasharray:var(--len);stroke-dashoffset:var(--len);animation:fld 1.2s cubic-bezier(.3,.7,.2,1) forwards}.fl-area.go{opacity:0;animation:fla .8s .7s ease forwards}@keyframes fld{to{stroke-dashoffset:0}}@keyframes fla{to{opacity:1}}@media (prefers-reduced-motion:reduce){.fl-draw.go,.fl-area.go{animation:none;stroke-dashoffset:0;opacity:1}}
.sim-q{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 14px}.sim-q .btn{padding:6px 12px;font-size:12.5px}.sim-mx{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin-top:14px}.sim-mx .kpi .v{font-size:20px}
.wkr td{background:#F6F9FF;padding:12px 16px!important}.wkr .wke{position:sticky;left:14px;width:calc(100cqw - 60px);max-width:100%}.wke b{font-size:12px;color:var(--g)}.wkg{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.wkg label{display:block;border-bottom:3px solid;border-radius:6px;background:#fff;width:54px;padding:2px 4px;box-sizing:border-box}.wkg .ap-in{min-width:0;width:100%}.wkg span{display:block;font-size:10px;color:#8A97AC;text-align:center}.wkg .ap-in{padding:3px 4px;background:#fff;text-align:center}
details{margin-top:10px}summary{cursor:pointer;font-weight:600;color:var(--b);font-size:13.5px;padding:4px 0}
.tcrow{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px}
.kvs{display:grid;gap:2px}.kv{display:flex;justify-content:space-between;gap:14px;padding:7px 4px;border-bottom:1px solid #EEF2F9;font-size:13.5px}.kv span:first-child{color:var(--g)}.kv .lv{font-weight:600;color:var(--n)}
.gt{overflow:auto;border:1px solid var(--l);border-radius:12px;padding:8px 0}.gr{display:grid;align-items:center;min-height:32px;padding:0 10px;column-gap:0}
.gr.gh{color:var(--g);font-size:11.5px;font-weight:700}.gr .mh{text-align:center;border-left:1px solid var(--l);padding:4px 0}.gr.gw .wn{text-align:center;font-size:10px;color:#8A97AC;border-left:1px solid #F0F3F9}
.gr.pr{margin-top:8px;background:#F6F9FF}.gr .nm{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13.5px;color:var(--n);padding-right:8px}.gr .nm b{width:10px;height:10px;border-radius:3px;flex:none}.gr .nm small{font-weight:400;color:#8A97AC;margin-left:auto;font-size:11px}
.gr .c{text-align:center;font-size:12px;color:var(--g)}.gr.ac .c .ap-in{padding:4px;text-align:center;font-size:12px;background:transparent}.gr.ac .nm .ap-in{padding:5px 8px;background:transparent;font-weight:400;font-size:13px}.gr.ac:hover{background:#FAFCFF}
.bar{height:20px;border-radius:7px;margin:0 1px;opacity:.95;box-shadow:0 1px 3px rgba(14,30,63,.18)}.bar.l{height:12px;opacity:.55}
.lb{display:flex;align-items:flex-end;justify-content:center;height:80px}.lb i{display:block;width:calc(var(--w) - 6px);border-radius:4px 4px 0 0}
@media(max-width:700px){.ap-hero{flex-direction:column;align-items:flex-start}.ap-hero .hr{align-items:flex-start;text-align:left}}
`; document.head.appendChild(s);
  }
  root.AltaApp = { mount, refresh: () => host && refreshLive(), redraw: () => host && draw() };
})(typeof window !== 'undefined' ? window : globalThis);
