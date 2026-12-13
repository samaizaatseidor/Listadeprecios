/* alta-extras.js — Pestañas adicionales de una Alta de proyecto (A.extras).
   Cada pestaña: { id, nombre, cols:[ancho px…], rows:[{ t:'titulo'|'nota'|'seccion'|'enc'|'fila', c:[texto…] }] }
   Se puede crear en blanco, desde una plantilla, pegando desde Excel o importando hojas de un .xlsx.
   Se exporta como hojas nuevas dentro del Excel oficial. */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TIPOS = [['titulo', 'Título'], ['nota', 'Nota'], ['seccion', 'Sección'], ['enc', 'Encabezado'], ['fila', 'Fila']];
  const uid = () => 'x' + Math.random().toString(36).slice(2, 8);
  const MAXC = 20;

  // ---------- Lectura de una hoja de SheetJS ----------
  function parseSheet(ws, nombre) {
    const raw = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
    let nc = 0; raw.forEach(r => { for (let i = r.length - 1; i >= 0; i--) if (String(r[i]).trim() !== '') { nc = Math.max(nc, i + 1); break; } });
    nc = Math.min(Math.max(nc, 1), MAXC);
    const wc = ws['!cols'] || [], cols = []; for (let i = 0; i < nc; i++) { const c = wc[i]; cols.push(c && (c.wpx || (c.wch && c.wch * 7)) ? Math.round(Math.min(480, Math.max(60, c.wpx || c.wch * 7))) : 140); }
    const rows = []; let inTable = false, nTxt = 0, started = false;
    raw.forEach(r => {
      const vals = []; for (let i = 0; i < nc; i++) vals.push(String(r[i] == null ? '' : r[i]).trim());
      const ne = vals.filter(v => v !== ''); if (!ne.length) { inTable = false; return; }
      if (ne.length === 1) {
        const txt = ne[0]; let t = 'seccion';
        if (!started) t = 'titulo'; else if (nTxt === 1 && !rows.some(x => x.t === 'enc' || x.t === 'fila')) t = 'nota';
        started = true; nTxt++; inTable = false; rows.push({ t, c: [txt] }); return;
      }
      started = true; nTxt = 99; rows.push({ t: inTable ? 'fila' : 'enc', c: vals }); inTable = true;
    });
    return { id: uid(), nombre: String(nombre || 'Hoja').slice(0, 31), cols, rows };
  }
  // Hojas del libro que no son de la plantilla de alta
  function extraSheets(wb, known) {
    const k = new Set(known), hid = {}; ((wb.Workbook && wb.Workbook.Sheets) || []).forEach(s => { hid[s.name] = s.Hidden; });
    return wb.SheetNames.filter(n => !k.has(n)).map(n => ({ nombre: n, oculta: !!hid[n] }));
  }
  function fromPaste(nombre, txt) {
    const lines = String(txt || '').replace(/\r/g, '').split('\n').filter(l => l.trim() !== ''); if (!lines.length) return null;
    const grid = lines.map(l => l.split('\t')); const nc = Math.min(MAXC, Math.max(...grid.map(g => g.length)));
    return { id: uid(), nombre: String(nombre || 'Pestaña').slice(0, 31), cols: Array(nc).fill(160),
      rows: grid.map((g, i) => ({ t: i === 0 ? 'enc' : 'fila', c: Array.from({ length: nc }, (_, k) => String(g[k] || '').trim()) })) };
  }
  const blank = (nombre, nc) => ({ id: uid(), nombre: String(nombre || 'Nueva pestaña').slice(0, 31), cols: Array(nc).fill(170),
    rows: [{ t: 'titulo', c: [nombre || 'Título'] }, { t: 'enc', c: Array.from({ length: nc }, (_, i) => 'Columna ' + (i + 1)) }, { t: 'fila', c: Array(nc).fill('') }] });

  // Estructuras base (títulos y encabezados) tomadas de altas reales
  const PRESETS = {
    'Detalle RICEFW': { cols: [40, 120, 150, 330, 90, 280, 90], rows: [['titulo', 'Detalle de objetos RICEFW de Fase 1'], ['nota', 'Necesidad considerada, complejidad asumida y esfuerzo por objeto'], ['enc', '#', 'Categoría RICEFW', 'Módulo / Proceso', 'Necesidad considerada', 'Complejidad asumida', 'Por qué esa complejidad / supuesto', 'Estado'], ['fila']] },
    'Cargas y DELFOS': { cols: [70, 240, 150, 200, 70, 90, 330], rows: [['titulo', 'Objetos de carga, ciclos y premisa de DELFOS'], ['seccion', 'A. Objetos de carga y ciclos'], ['enc', 'RICEFW #', 'Objeto de carga', 'Origen', 'Volumen / alcance', 'Cargas', 'Delfos aplica', 'Qué hace DELFOS'], ['fila']] },
    'Bancos y pagos': { cols: [220, 170, 200, 120, 200, 120, 120, 260], rows: [['titulo', 'Tesorería: bancos, sociedades, cuentas y tipos de pago'], ['seccion', 'A. Cifras consideradas'], ['enc', 'Indicador', 'Valor', 'Fuente'], ['fila'], ['seccion', 'B. Bancos y formatos'], ['enc', 'Banco', 'Sociedad', 'Cuentas', 'Canal', 'Formato de pago', 'Estado de cuenta', 'Notas'], ['fila']] },
    'Alcance fiscal': { cols: [40, 250, 260, 110, 380, 70, 70], rows: [['titulo', 'Localización: escenarios fiscales considerados'], ['nota', 'Qué escenarios fiscales cubre la propuesta y cómo se cubren'], ['enc', '#', 'Escenario fiscal', 'Situación del cliente', 'Tratamiento', 'Cómo se cubre', 'Rol', 'Días'], ['fila']] },
    'Alcance EWM / TM': { cols: [150, 200, 380, 330, 260, 90], rows: [['titulo', 'EWM y TM: capacidades incluidas en Fase 1 y fuera de alcance'], ['seccion', 'A. Extended Warehouse Management (EWM)'], ['enc', 'Dimensión', 'Capacidad', 'Incluido en Fase 1', 'No incluido / Fase 2', 'Parámetro de dimensionamiento', 'RICEFW'], ['fila']] }
  };
  function fromPreset(key) {
    const p = PRESETS[key]; const nc = p.cols.length;
    return { id: uid(), nombre: key.slice(0, 31), cols: p.cols.slice(), rows: p.rows.map(r => ({ t: r[0], c: r[0] === 'titulo' || r[0] === 'nota' || r[0] === 'seccion' ? [r[1]] : Array.from({ length: nc }, (_, i) => String(r[i + 1] || '')) })) };
  }

  // ---------- Vista ----------
  const find = (A, id) => (A.extras || []).find(x => x.id === id);
  function view(A, id, ro) {
    const x = find(A, id); if (!x) return '<p class="mute">Esta pestaña ya no existe.</p>'; const dis = ro ? ' disabled' : '', nc = x.cols.length;
    let h = '<section class="ap-card"><div class="ch"><h3>' + esc(x.nombre) + '</h3><span>Pestaña adicional · se exporta como hoja del Excel</span></div>' +
      (ro ? '' : '<div class="xbar"><label>Nombre de la pestaña <input class="ap-in" data-xn="' + x.id + '" maxlength="31" value="' + esc(x.nombre) + '"></label>' +
        '<button class="ap-add" data-xa="fila" data-x="' + x.id + '">+ Fila</button><button class="ap-add" data-xa="seccion" data-x="' + x.id + '">+ Sección</button><button class="ap-add" data-xa="enc" data-x="' + x.id + '">+ Encabezado</button>' +
        '<button class="ap-add" data-xa="col" data-x="' + x.id + '">+ Columna</button>' + (nc > 1 ? '<button class="ap-add" data-xa="delcol" data-x="' + x.id + '">− Última columna</button>' : '') +
        '<button class="ap-add xdel" data-xa="deltab" data-x="' + x.id + '">🗑 Eliminar pestaña</button></div>') +
      '<div class="tw"><table class="ap-t xt"><colgroup><col style="width:104px">' + x.cols.map(w => '<col style="width:' + w + 'px">').join('') + '</colgroup><tbody>';
    x.rows.forEach((r, i) => {
      const sel = '<select class="xsel" data-xt="' + x.id + '|' + i + '"' + dis + '>' + TIPOS.map(t => '<option value="' + t[0] + '"' + (t[0] === r.t ? ' selected' : '') + '>' + t[1] + '</option>').join('') + '</select>';
      const ctl = '<td class="xc">' + sel + (ro ? '' : '<button class="ico" data-xa="delrow" data-x="' + x.id + '" data-i="' + i + '" title="Eliminar fila">🗑</button>') + '</td>';
      if (r.t === 'titulo' || r.t === 'nota' || r.t === 'seccion') h += '<tr class="x-' + r.t + '">' + ctl + '<td colspan="' + nc + '"><textarea class="ap-in" rows="1" data-xc="' + x.id + '|' + i + '|0"' + dis + '>' + esc(r.c[0] || '') + '</textarea></td></tr>';
      else h += '<tr class="x-' + r.t + '">' + ctl + Array.from({ length: nc }, (_, k) => '<td><textarea class="ap-in" rows="' + (r.t === 'fila' ? 2 : 1) + '" data-xc="' + x.id + '|' + i + '|' + k + '"' + dis + '>' + esc(r.c[k] || '') + '</textarea></td>').join('') + '</tr>';
    });
    return h + '</tbody></table></div></section>';
  }
  const CSS = `.xbar{display:flex;gap:8px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px}.xbar label{font-size:12px;color:#5E6B82;display:flex;flex-direction:column;gap:3px}.xbar .ap-add{margin:0}.xbar .xdel{margin-left:auto;color:#B23A3A;border-color:#E6B8B8}
.xt{table-layout:fixed}.xt td{padding:3px 4px;vertical-align:top;border-bottom:1px solid #EEF2F9}.xt textarea.ap-in{width:100%;resize:vertical;min-height:32px;font:inherit;font-size:13px;line-height:1.35}
.xt .xc{white-space:nowrap}.xt .xsel{width:78px;font-size:11px;padding:3px;border:1px solid #DCE5F3;border-radius:6px;background:#fff;color:#5E6B82}
.xt tr.x-titulo textarea{font-size:17px;font-weight:700;color:#0E1E3F}.xt tr.x-nota textarea{color:#5E6B82;font-style:italic}.xt tr.x-seccion td{background:#F2F7FD}.xt tr.x-seccion textarea{font-weight:700;color:#1E5BB8;background:transparent}
.xt tr.x-enc td{background:#0E1E3F}.xt tr.x-enc td.xc{background:#F6F8FC}.xt tr.x-enc textarea{background:transparent;color:#fff;font-weight:600;border-color:transparent}
.xdlg{position:fixed;inset:0;background:rgba(10,18,38,.55);z-index:900;display:flex;align-items:center;justify-content:center;padding:20px}.xdlg>div{background:#fff;border-radius:18px;max-width:640px;width:100%;max-height:88vh;overflow:auto;padding:22px 24px;font-family:inherit}
.xdlg h3{margin:0 0 4px;color:#0E1E3F}.xdlg p{margin:0 0 14px;color:#5E6B82;font-size:13px}.xopt{display:block;width:100%;text-align:left;border:1px solid #DCE5F3;background:#fff;border-radius:12px;padding:12px 14px;margin-bottom:8px;cursor:pointer;font:inherit}.xopt:hover{border-color:#33B4DD;background:#F2FAFE}.xopt b{display:block;color:#0E1E3F;font-size:14px}.xopt span{color:#5E6B82;font-size:12.5px}
.xdlg input[type=text],.xdlg textarea,.xdlg select{width:100%;font:inherit;font-size:13px;padding:8px 10px;border:1px solid #DCE5F3;border-radius:8px;margin-bottom:10px}.xdlg .xb{display:flex;gap:8px;justify-content:flex-end;margin-top:6px}.xdlg .xb button{border:1px solid #DCE5F3;background:#fff;border-radius:10px;padding:8px 16px;font:inherit;font-weight:600;cursor:pointer}.xdlg .xb .p{background:#1E5BB8;color:#fff;border-color:#1E5BB8}
.xdlg .xl label{display:flex;gap:8px;align-items:center;font-size:13px;padding:4px 0}`;

  // ---------- Diálogo "Agregar pestaña" ----------
  function dlg(html) { const d = document.createElement('div'); d.className = 'xdlg'; d.innerHTML = '<div>' + html + '</div>'; d.addEventListener('click', e => { if (e.target === d) d.remove(); }); document.body.appendChild(d); return d; }
  const nombreLibre = (A, n) => { const usados = new Set((A.extras || []).map(x => x.nombre)); let b = String(n || 'Pestaña').replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 28) || 'Pestaña', k = b, i = 2; while (usados.has(k)) k = b + ' ' + (i++); return k; };
  function agregar(A, x, cb) { A.extras = A.extras || []; x.nombre = nombreLibre(A, x.nombre); A.extras.push(x); cb(x.id); }
  function dialog(A, cb, known) {
    const d = dlg('<h3>Agregar pestaña</h3><p>Elige cómo quieres crearla. Después puedes editar todo y se exporta como hoja del Excel.</p>' +
      '<button class="xopt" data-o="blank"><b>En blanco</b><span>Tú defines el nombre y las columnas.</span></button>' +
      '<button class="xopt" data-o="preset"><b>Desde una plantilla</b><span>Detalle RICEFW, Cargas y DELFOS, Bancos y pagos, Alcance fiscal, Alcance EWM / TM.</span></button>' +
      '<button class="xopt" data-o="paste"><b>Pegar desde Excel</b><span>Copia un rango en Excel y pégalo aquí; la primera fila será el encabezado.</span></button>' +
      '<button class="xopt" data-o="file"><b>Importar hojas de un Excel</b><span>Sube un .xlsx (por ejemplo otra alta) y elige qué hojas traer.</span></button>' +
      '<div class="xb"><button data-o="x">Cancelar</button></div>');
    d.addEventListener('click', e => { const o = e.target.closest('[data-o]'); if (!o) return; d.remove(); const k = o.dataset.o;
      if (k === 'blank') { const w = dlg('<h3>Pestaña en blanco</h3><input type="text" id="xn" placeholder="Nombre de la pestaña" maxlength="31"><input type="text" id="xc" value="4" placeholder="Número de columnas"><p>Columnas (1 a ' + MAXC + ')</p><div class="xb"><button data-o="x">Cancelar</button><button class="p" data-o="ok">Crear</button></div>');
        w.addEventListener('click', ev => { const b = ev.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === 'x') { w.remove(); return; } const n = w.querySelector('#xn').value.trim(); if (!n) { w.querySelector('#xn').focus(); return; } const c = Math.min(MAXC, Math.max(1, parseInt(w.querySelector('#xc').value, 10) || 4)); w.remove(); agregar(A, blank(n, c), cb); }); }
      if (k === 'preset') { const w = dlg('<h3>Plantilla</h3><select id="xp">' + Object.keys(PRESETS).map(p => '<option>' + esc(p) + '</option>').join('') + '</select><p>Trae los títulos y encabezados; tú capturas las filas.</p><div class="xb"><button data-o="x">Cancelar</button><button class="p" data-o="ok">Crear</button></div>');
        w.addEventListener('click', ev => { const b = ev.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === 'x') { w.remove(); return; } const p = w.querySelector('#xp').value; w.remove(); agregar(A, fromPreset(p), cb); }); }
      if (k === 'paste') { const w = dlg('<h3>Pegar desde Excel</h3><input type="text" id="xn" placeholder="Nombre de la pestaña" maxlength="31"><textarea id="xt" rows="9" placeholder="Pega aquí el rango copiado de Excel"></textarea><div class="xb"><button data-o="x">Cancelar</button><button class="p" data-o="ok">Crear</button></div>');
        w.addEventListener('click', ev => { const b = ev.target.closest('[data-o]'); if (!b) return; if (b.dataset.o === 'x') { w.remove(); return; } const x = fromPaste(w.querySelector('#xn').value.trim() || 'Pegado', w.querySelector('#xt').value); if (!x) { w.querySelector('#xt').focus(); return; } w.remove(); agregar(A, x, cb); }); }
      if (k === 'file') { const f = document.createElement('input'); f.type = 'file'; f.accept = '.xlsx,.xlsm'; f.onchange = async () => { if (!f.files[0]) return; try { const wb = XLSX.read(await f.files[0].arrayBuffer(), { type: 'array' }); importar(A, wb, known, cb); } catch (e) { alert('No se pudo leer el Excel.'); } }; f.click(); }
    });
  }
  // Muestra las hojas de un libro y trae las elegidas. Las que no son de la plantilla de alta vienen marcadas.
  function importar(A, wb, known, cb, titulo) {
    const ex = extraSheets(wb, known || []), todas = wb.SheetNames, kn = new Set(known || []);
    const lista = (ex.length ? ex.map(e => e.nombre) : todas);
    const w = dlg('<h3>' + esc(titulo || 'Importar hojas') + '</h3><p>' + (ex.length ? 'Estas hojas no son parte de la plantilla de alta.' : 'Elige las hojas que quieres traer.') + ' Se importa el texto y los valores que muestra el Excel (no las fórmulas).</p><div class="xl">' +
      todas.map(n => '<label><input type="checkbox" value="' + esc(n) + '"' + (lista.includes(n) && !kn.has(n) ? ' checked' : '') + '> ' + esc(n) + (kn.has(n) ? ' <small style="color:#8A97AC">(hoja de la plantilla)</small>' : '') + '</label>').join('') + '</div><div class="xb"><button data-o="x">Omitir</button><button class="p" data-o="ok">Importar</button></div>');
    w.addEventListener('click', ev => { const b = ev.target.closest('[data-o]'); if (!b) return; const sel = [...w.querySelectorAll('input:checked')].map(i => i.value); w.remove(); if (b.dataset.o === 'x') { if (cb && cb.omitir) cb.omitir(); return; }
      let last = null; sel.forEach(n => { const x = parseSheet(wb.Sheets[n], n); A.extras = A.extras || []; x.nombre = nombreLibre(A, x.nombre); A.extras.push(x); last = x.id; }); if (last) (cb.fin || cb)(last); else if (cb && cb.omitir) cb.omitir(); });
  }

  // ---------- Eventos de la vista ----------
  function wire(host, getA, redraw, dirty, ro) {
    host.addEventListener('change', e => { const t = e.target, A = getA(); if (!A || ro()) return;
      if (t.dataset.xc) { const [id, i, k] = t.dataset.xc.split('|'), x = find(A, id); if (!x) return; x.rows[+i].c[+k] = t.value; dirty(); return; }
      if (t.dataset.xt) { const [id, i] = t.dataset.xt.split('|'), x = find(A, id); if (!x) return; const r = x.rows[+i]; r.t = t.value; if (r.t === 'titulo' || r.t === 'nota' || r.t === 'seccion') r.c = [r.c.filter(v => v).join(' ')]; else { while (r.c.length < x.cols.length) r.c.push(''); } dirty(); redraw(); return; }
      if (t.dataset.xn) { const x = find(A, t.dataset.xn); if (!x) return; const o = x.nombre; x.nombre = ''; x.nombre = nombreLibre(A, t.value.trim() || o); dirty(); redraw(); } });
    host.addEventListener('click', e => { const b = e.target.closest('[data-xa]'); if (!b) return; const A = getA(); if (!A || ro()) return; const x = find(A, b.dataset.x); if (!x) return; const a = b.dataset.xa, nc = x.cols.length;
      if (a === 'fila' || a === 'enc') x.rows.push({ t: a, c: Array(nc).fill('') });
      else if (a === 'seccion') x.rows.push({ t: 'seccion', c: [''] });
      else if (a === 'col') { if (nc >= MAXC) return; x.cols.push(170); x.rows.forEach(r => { if (r.t === 'enc' || r.t === 'fila') r.c.push(r.t === 'enc' ? 'Columna ' + (nc + 1) : ''); }); }
      else if (a === 'delcol') { if (nc <= 1) return; if (!confirm('¿Quitar la última columna y su contenido?')) return; x.cols.pop(); x.rows.forEach(r => { if (r.t === 'enc' || r.t === 'fila') r.c.pop(); }); }
      else if (a === 'delrow') { x.rows.splice(+b.dataset.i, 1); }
      else if (a === 'deltab') { if (!confirm('¿Eliminar la pestaña «' + x.nombre + '» y todo su contenido?')) return; A.extras = A.extras.filter(y => y.id !== x.id); dirty(); redraw('resumen'); return; }
      dirty(); redraw(); });
  }

  // ---------- Exportación al Excel oficial ----------
  const XM = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const colL = n => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  async function addToZip(z, extras) {
    if (!extras || !extras.length) return;
    let st = await z.file('xl/styles.xml').async('string');
    const cnt = (tag) => +((st.match(new RegExp('<' + tag + ' count="(\\d+)"')) || [])[1] || 0);
    const nF = cnt('fonts'), nFi = cnt('fills'), nX = cnt('cellXfs'), nB = cnt('borders');
    const fonts = ['<font><b/><sz val="14"/><color rgb="FF0E1E3F"/><name val="Calibri"/></font>', '<font><i/><sz val="10"/><color rgb="FF5E6B82"/><name val="Calibri"/></font>', '<font><b/><sz val="11"/><color rgb="FF1E5BB8"/><name val="Calibri"/></font>', '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>', '<font><sz val="10"/><color rgb="FF303538"/><name val="Calibri"/></font>'];
    const fills = ['<fill><patternFill patternType="solid"><fgColor rgb="FF0E1E3F"/><bgColor indexed="64"/></patternFill></fill>', '<fill><patternFill patternType="solid"><fgColor rgb="FFEAF2FC"/><bgColor indexed="64"/></patternFill></fill>'];
    const bord = '<border><left style="thin"><color rgb="FFD8E2EE"/></left><right style="thin"><color rgb="FFD8E2EE"/></right><top style="thin"><color rgb="FFD8E2EE"/></top><bottom style="thin"><color rgb="FFD8E2EE"/></bottom><diagonal/></border>';
    const al = '<alignment vertical="top" wrapText="1"/>';
    const xf = (f, fi, b) => '<xf numFmtId="0" fontId="' + (nF + f) + '" fillId="' + (fi < 0 ? 0 : nFi + fi) + '" borderId="' + (b ? nB : 0) + '" xfId="0" applyFont="1"' + (fi >= 0 ? ' applyFill="1"' : '') + (b ? ' applyBorder="1"' : '') + ' applyAlignment="1">' + al + '</xf>';
    const xfs = [xf(0, -1, 0), xf(1, -1, 0), xf(2, 1, 0), xf(3, 0, 1), xf(4, -1, 1)]; const S = { titulo: nX, nota: nX + 1, seccion: nX + 2, enc: nX + 3, fila: nX + 4 };
    const bump = (tag, add, items) => { st = st.replace(new RegExp('<' + tag + ' count="\\d+"'), '<' + tag + ' count="' + (cnt(tag) + add) + '"').replace('</' + tag + '>', items + '</' + tag + '>'); };
    bump('fonts', fonts.length, fonts.join('')); bump('fills', fills.length, fills.join('')); bump('borders', 1, bord); bump('cellXfs', xfs.length, xfs.join(''));
    z.file('xl/styles.xml', st);
    let wb = await z.file('xl/workbook.xml').async('string'), rel = await z.file('xl/_rels/workbook.xml.rels').async('string'), ct = await z.file('[Content_Types].xml').async('string');
    let maxSid = Math.max(0, ...[...wb.matchAll(/sheetId="(\d+)"/g)].map(m => +m[1])), maxRid = Math.max(0, ...[...rel.matchAll(/Id="rId(\d+)"/g)].map(m => +m[1])), maxSh = Math.max(0, ...Object.keys(z.files).map(f => (f.match(/^xl\/worksheets\/sheet(\d+)\.xml$/) || [0, 0])[1] | 0));
    const usados = new Set([...wb.matchAll(/<sheet [^>]*name="([^"]*)"/g)].map(m => m[1]));
    for (const x of extras) {
      let nm = XM(String(x.nombre).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)).replace(/&amp;/g, '&amp;'), k = nm, i = 2; while (usados.has(k)) k = nm.slice(0, 28) + ' ' + (i++); nm = k; usados.add(nm);
      const nc = x.cols.length; let rows = '', merges = [];
      x.rows.forEach((r, ri) => { const n = ri + 1; let cells = '';
        if (r.t === 'titulo' || r.t === 'nota' || r.t === 'seccion') { for (let c = 0; c < nc; c++) cells += '<c r="' + colL(c) + n + '" s="' + S[r.t] + '"' + (c === 0 && r.c[0] ? ' t="inlineStr"><is><t xml:space="preserve">' + XM(r.c[0]) + '</t></is></c>' : '/>'); if (nc > 1) merges.push('A' + n + ':' + colL(nc - 1) + n); }
        else for (let c = 0; c < nc; c++) { const v = r.c[c] == null ? '' : String(r.c[c]); const num = r.t === 'fila' && v !== '' && /^-?\d+(\.\d+)?$/.test(v.trim()) && v.trim().length < 15 && !/^0\d/.test(v.trim());
          cells += '<c r="' + colL(c) + n + '" s="' + S[r.t] + '"' + (v === '' ? '/>' : num ? '><v>' + v.trim() + '</v></c>' : ' t="inlineStr"><is><t xml:space="preserve">' + XM(v) + '</t></is></c>'); }
        rows += '<row r="' + n + '">' + cells + '</row>'; });
      const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView showGridLines="0" workbookViewId="0"/></sheetViews><sheetFormatPr defaultRowHeight="15"/><cols>' +
        x.cols.map((w, c) => '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + Math.max(8, Math.round(w / 7)) + '" customWidth="1"/>').join('') + '</cols><sheetData>' + rows + '</sheetData>' + (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(m => '<mergeCell ref="' + m + '"/>').join('') + '</mergeCells>' : '') + '</worksheet>';
      maxSh++; maxSid++; maxRid++;
      z.file('xl/worksheets/sheet' + maxSh + '.xml', xml);
      wb = wb.replace('</sheets>', '<sheet name="' + nm + '" sheetId="' + maxSid + '" r:id="rId' + maxRid + '"/></sheets>');
      rel = rel.replace('</Relationships>', '<Relationship Id="rId' + maxRid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + maxSh + '.xml"/></Relationships>');
      ct = ct.replace('</Types>', '<Override PartName="/xl/worksheets/sheet' + maxSh + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>');
    }
    z.file('xl/workbook.xml', wb); z.file('xl/_rels/workbook.xml.rels', rel); z.file('[Content_Types].xml', ct);
  }
  function injectCss() { if (typeof document === 'undefined' || document.getElementById('ax-css')) return; const s = document.createElement('style'); s.id = 'ax-css'; s.textContent = CSS; document.head.appendChild(s); }
  root.AltaExtras = { parseSheet, extraSheets, fromPaste, view, wire, dialog, importar, addToZip, injectCss, find, PRESETS };
})(typeof window !== 'undefined' ? window : globalThis);
