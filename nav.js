/* Navegación única del sitio (Sitio SEIDOR México 2.0): panel lateral colapsable.
   - Un solo menú para todas las páginas: para agregar o quitar una página se edita MENU aquí.
   - Muestra solo lo que la persona puede abrir (/api/mi-menu); el acceso real lo valida el servidor.
   - Buscador rápido con Ctrl+K (o "/").
   - Bienvenida "Sitio SEIDOR México 2.0" la primera vez que cada persona entra (usa saludo.js).
   Se incluye con <script src="/nav.js"></script> justo después de <body>. */
(function(){
  if(window.DL_NAV) return;
  window.DL_NAV = true;

  /* ---------- Estructura del menú ---------- */
  var MENU = [
    { id:'inicio', titulo:'Inicio', icono:'home', href:'/index.html' },
    { id:'wbr', titulo:'Tableros del Management Team', icono:'chart', items:[
      ['/wbr.html','Resumen — Todas las áreas'],
      ['/wbr-ejecutivo.html','Centro de Mando'],
      ['/wbr-finanzas.html','Finanzas'],
      ['/wbr-ventas.html','Ventas & Pipeline'],
      ['/wbr-operaciones.html','Operaciones'],
      ['/wbr-bx.html','Business Experience'],
      ['/wbr-cultura-talento.html','Cultura y Talento'],
      ['/wbr-ccflex.html','CCFlex'],
      ['/wbr-cta.html','Call to Action'],
      ['/wbr-anuncios.html','Anuncios'],
      ['/wbr-marketing.html','Marketing'],
      ['/wbr-vop.html','Tablero VOP']
    ]},
    { id:'comercial', titulo:'Comercial', icono:'briefcase', items:[
      ['/precios.html','Lista de Precios'],
      ['/ficha.html','Ficha del Cliente'],
      ['/prospecto.html','Investigación de Prospecto'],
      ['/alta.html','Generador de Formato de Alta'],
      ['/metricas-sap.html','Explicador de Métricas SAP'],
      ['/kyc.html','Formularios KYC / Diligencia Debida'],
      ['/contactos-sap.html','Contactos importantes'],
      ['/forecast-semanal.html','Forecast Semanal'],
      ['/simulador-margen.html','Simulador de Margen'],
      ['/guia-ams.html','Guía AMS']
    ]},
    { id:'presales', titulo:'Presales', icono:'target', items:[
      ['/alta-estimacion.html','Alta de Estimación (AMS / Proyecto)'],
      ['/pipeline.html','CRM PresalesMX'],
      ['/documentos.html','Documentos de Apoyo'],
      ['/kpis.html','Tablero de Control'],
      ['/sow-review.html','Revisor de SOW y Estimaciones'],
      ['/handover.html','Handover Comercial → Operaciones'],
      ['/estimador.html','Estimador de Esfuerzo'],
      ['/tecnicas-presentacion.html','Técnicas de Presentación'],
      ['/meddpicc.html','Guía MEDDPICC Presales']
    ]},
    { id:'operaciones', titulo:'Operaciones', icono:'sliders', items:[
      ['/wbr-operaciones-b1.html','Dashboard Operaciones B1'],
      ['/dias-habiles.html','Días Hábiles México'],
      ['/minutas.html','Generador de Minutas / Status'],
      ['/correo-cliente.html','Redactor de Correos a Cliente'],
      ['/partners.html','Partners'],
      ['/rentabilidad.html','Rentabilidad de Proyectos'],
      ['/ams.html','Seguimiento de AMS'],
      ['/tarifario.html','Tarifario']
    ]},
    { id:'finanzas', titulo:'Finanzas', icono:'coin', items:[
      ['/cartera.html','Cartera Vencida']
    ]},
    { id:'bx', titulo:'Business Experience', icono:'people', items:[
      ['/bx-base-instalada.html','Base Instalada — Resumen BX'],
      ['/clientes-sap.html','Clientes SAP (Customer 360)']
    ]},
    { id:'admin', titulo:'Administración', icono:'shield', items:[
      ['/auditoria.html','Auditoría'],
      ['/roles.html','Roles y Permisos', { admin:true }],
      ['/saludos.html','Saludos de Bienvenida', { admin:true }]
    ]}
  ];

  var ICONOS = {
    home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    chart:'<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    briefcase:'<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    sliders:'<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    coin:'<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    people:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    search:'<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    chevron:'<polyline points="9 18 15 12 9 6"/>',
    collapse:'<polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/>',
    menu:'<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>'
  };
  function svg(n, cls){ return '<svg class="'+(cls||'dln-i')+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONOS[n]+'</svg>'; }

  /* ---------- Utilidades ---------- */
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function norm(s){ return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase(); }
  function idDe(href){ return href.replace(/^\//,'').replace(/\.html$/,''); }
  function rutaActual(){ var p = location.pathname.replace(/\/+$/,'').replace(/\.html$/,''); return (p === '' ? '/index' : p); }
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){} return null; }
  function ss(k, v){ try{ if(v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); }catch(e){} return null; }

  var ACTUAL = rutaActual();
  var datos = null;            // respuesta de /api/mi-menu
  var colapsado = ls('dln_colapsado') === '1';
  var abiertas = {};           // secciones desplegadas
  try{ abiertas = JSON.parse(ls('dln_abiertas') || '{}') || {}; }catch(e){ abiertas = {}; }
  MENU.forEach(function(s){ if(s.items && s.items.some(function(it){ return idDe(it[0]) === ACTUAL.replace(/^\//,''); })) abiertas[s.id] = true; });

  function visible(it){
    var opt = it[2] || {};
    if(opt.admin) return !!(datos && datos.esAdmin);
    if(!datos) return true;                         // si no se pudo consultar, el servidor igual valida cada acceso
    var n = datos.permisos && datos.permisos[idDe(it[0])];
    return !n || n !== 'ninguno';
  }
  function itemsVisibles(s){ return (s.items || []).filter(visible); }

  /* ---------- Estilos ---------- */
  var CSS = ':root{--dln-w:264px}body.dln-col{--dln-w:68px}'+
  'body.dln-on{margin-left:var(--dln-w)!important;transition:margin-left .22s ease}'+
  '.dln{position:fixed;left:0;top:0;bottom:0;width:var(--dln-w);z-index:300;display:flex;flex-direction:column;background:linear-gradient(180deg,#0A1226 0%,#0B1A3A 100%);color:#C9D6EA;font-family:Poppins,"Segoe UI",sans-serif;font-size:13.5px;border-right:1px solid rgba(255,255,255,.06);transition:width .22s ease,transform .22s ease;overflow:hidden}'+
  '.dln *{box-sizing:border-box}.dln a,.dln button{font-family:inherit}'+
  '.dln-top{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:16px 14px 10px 18px;min-height:64px}'+
  '.dln-logo img{height:24px;display:block}.dln-logo{display:flex;align-items:center}'+
  '.dln-btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#C9D6EA;width:32px;height:32px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;flex:none;padding:0}'+
  '.dln-btn:hover{background:rgba(51,180,221,.18);color:#fff}.dln-btn svg{width:17px;height:17px;transition:transform .22s ease}'+
  '.dln-i{width:19px;height:19px;flex:none}'+
  '.dln-search{margin:4px 14px 10px;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.08);color:#9FB0CC;cursor:pointer;text-align:left;font-size:13px}'+
  '.dln-search:hover{background:rgba(255,255,255,.1);color:#fff}.dln-search span{flex:1;white-space:nowrap}'+
  '.dln-search kbd{font:600 10.5px Poppins,sans-serif;color:#8FA2C2;border:1px solid rgba(255,255,255,.15);border-radius:5px;padding:1px 5px}'+
  '.dln-nav{flex:1;overflow-y:auto;overflow-x:hidden;padding:2px 10px 12px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.18) transparent}'+
  '.dln-sec{margin:2px 0}'+
  '.dln-h{width:100%;display:flex;align-items:center;gap:12px;padding:9px 10px;border-radius:10px;border:0;background:transparent;color:#C9D6EA;cursor:pointer;text-decoration:none;font-size:13.5px;font-weight:600;text-align:left}'+
  '.dln-h:hover{background:rgba(255,255,255,.07);color:#fff}.dln-h .dln-t{flex:1;white-space:normal;line-height:1.25}'+
  '.dln-h .dln-car{width:14px;height:14px;opacity:.6;transition:transform .18s ease}.dln-sec.open>.dln-h .dln-car{transform:rotate(90deg)}'+
  '.dln-sec.has-act>.dln-h{color:#fff}.dln-sec.has-act>.dln-h .dln-i{color:#6FD3F0}'+
  '.dln-sub{display:none;margin:2px 0 6px 21px;padding-left:12px;border-left:1px solid rgba(255,255,255,.12)}.dln-sec.open>.dln-sub{display:block}'+
  '.dln-a{display:block;padding:7px 10px;margin:1px 0;border-radius:8px;color:#A9BAD6;text-decoration:none;font-size:13px;line-height:1.35}'+
  '.dln-a:hover{background:rgba(255,255,255,.07);color:#fff}'+
  '.dln-a.act{background:rgba(51,180,221,.16);color:#fff;font-weight:600;box-shadow:inset 3px 0 0 #33B4DD}'+
  '.dln-h.act{background:rgba(51,180,221,.16);color:#fff;box-shadow:inset 3px 0 0 #33B4DD}'+
  '.dln-h,.dln-a{position:relative;transition:background .18s ease,color .18s ease,transform .18s ease,padding .18s ease}'+'.dln-h .dln-i{transition:transform .22s cubic-bezier(.3,1.6,.5,1),color .18s}.dln-h:hover .dln-i{transform:scale(1.18) rotate(-6deg);color:#6FD3F0}'+'.dln-h:hover .dln-t,.dln-a:hover{transform:translateX(4px)}.dln-h .dln-t{transition:transform .18s ease}'+'.dln-a::before{content:"";position:absolute;left:0;top:50%;width:3px;height:0;border-radius:3px;background:#33B4DD;transform:translateY(-50%);transition:height .18s ease}.dln-a:hover::before{height:55%}'+'.dln-sec.open>.dln-sub{animation:dlnSub .24s ease}@keyframes dlnSub{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}'+'.dln-sub .dln-a{animation:dlnItem .28s ease backwards}.dln-sub .dln-a:nth-child(2){animation-delay:.03s}.dln-sub .dln-a:nth-child(3){animation-delay:.06s}.dln-sub .dln-a:nth-child(4){animation-delay:.09s}.dln-sub .dln-a:nth-child(n+5){animation-delay:.12s}@keyframes dlnItem{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}'+
  '.dln-sk{height:34px;margin:6px 4px;border-radius:9px;background:linear-gradient(90deg,rgba(255,255,255,.05),rgba(255,255,255,.11),rgba(255,255,255,.05));background-size:200% 100%;animation:dlnSk 1.3s linear infinite}@keyframes dlnSk{to{background-position:-200% 0}}'+
  '.dln-foot{padding:12px 16px;border-top:1px solid rgba(255,255,255,.08);font-size:11.5px;color:#8FA2C2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
  '.dln-foot b{color:#C9D6EA;font-weight:600}'+
  /* colapsado: solo íconos */
  'body.dln-col .dln-logo,body.dln-col .dln-search span,body.dln-col .dln-search kbd,body.dln-col .dln-h .dln-t,body.dln-col .dln-h .dln-car,body.dln-col .dln-sub,body.dln-col .dln-foot{display:none!important}'+
  'body.dln-col .dln-top{justify-content:center;padding:16px 0 10px}body.dln-col .dln-btn svg{transform:rotate(180deg)}'+
  'body.dln-col .dln-search{margin:4px 14px 10px;justify-content:center;padding:9px 0}body.dln-col .dln-h{justify-content:center;padding:10px 0}'+
  /* buscador */
  '.dlq{position:fixed;inset:0;z-index:420;background:rgba(5,10,24,.62);backdrop-filter:blur(3px);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 16px;font-family:Poppins,"Segoe UI",sans-serif}'+
  '.dlq-box{width:min(620px,100%);background:#fff;border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.4);overflow:hidden}'+
  '.dlq-in{display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid #E4EBF4;color:#5E6B82}.dlq-in svg{width:19px;height:19px}'+
  '.dlq-in input{flex:1;border:0;outline:0;font:500 15px Poppins,sans-serif;color:#16223A;background:transparent}'+
  '.dlq-l{max-height:min(52vh,420px);overflow:auto;padding:8px}'+
  '.dlq-r{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:10px;color:#16223A;text-decoration:none;font-size:14px;cursor:pointer}'+
  '.dlq-r small{color:#8A97AC;font-size:11.5px;white-space:nowrap}.dlq-r.sel{background:#E8F3FB;color:#0E3A7A}'+
  '.dlq-v{padding:22px;text-align:center;color:#8A97AC;font-size:13px}'+
  '.dlq-f{padding:8px 16px;border-top:1px solid #E4EBF4;font-size:11.5px;color:#8A97AC;display:flex;gap:14px}'+
  /* barra superior y cajón en pantallas chicas */
  '.dln-bar,.dln-scrim{display:none}'+
  '@media(max-width:900px){body.dln-on,body.dln-col.dln-on{margin-left:0!important;padding-top:54px}'+
  '.dln{width:min(300px,86vw);transform:translateX(-102%);box-shadow:none}body.dln-open .dln{transform:none;box-shadow:0 0 40px rgba(0,0,0,.45)}'+
  'body.dln-col .dln-logo,body.dln-col .dln-search span,body.dln-col .dln-search kbd,body.dln-col .dln-h .dln-t,body.dln-col .dln-h .dln-car,body.dln-col .dln-foot{display:revert!important}body.dln-col .dln-sub{display:none!important}body.dln-col .dln-sec.open>.dln-sub{display:block!important}'+
  'body.dln-col .dln-top{justify-content:space-between;padding:16px 14px 10px 18px}body.dln-col .dln-h{justify-content:flex-start;padding:9px 10px}body.dln-col .dln-search{justify-content:flex-start;padding:9px 12px}'+
  '.dln-top .dln-btn{display:none}'+
  '.dln-bar{display:flex;position:fixed;top:0;left:0;right:0;height:54px;z-index:290;align-items:center;gap:12px;padding:0 14px;background:#0A1226;border-bottom:1px solid rgba(255,255,255,.08)}'+
  '.dln-bar img{height:22px}.dln-bar .dln-btn{width:36px;height:36px}.dln-bar .dln-sp{flex:1}'+
  '.dln-scrim{position:fixed;inset:0;z-index:295;background:rgba(5,10,24,.55)}body.dln-open .dln-scrim{display:block}}'+
  '@media print{.dln,.dln-bar,.dln-scrim,.dlq{display:none!important}body.dln-on{margin-left:0!important;padding-top:0!important}}'+
  '@media(prefers-reduced-motion:reduce){.dln,body.dln-on,.dln-sk{transition:none;animation:none}}'+
  '.dln :focus-visible,.dln-bar :focus-visible{outline:2px solid #6FD3F0;outline-offset:2px}';

  /* ---------- Construcción ---------- */
  var aside, scrim, bar;
  function montar(){
    var st = document.createElement('style'); st.id = 'dlnCss'; st.textContent = CSS; document.head.appendChild(st);
    document.body.classList.add('dln-on'); if(colapsado) document.body.classList.add('dln-col');

    aside = document.createElement('div'); aside.className = 'dln'; aside.setAttribute('role','complementary'); aside.id = 'dln'; aside.setAttribute('aria-label','Navegación principal');
    aside.innerHTML =
      '<div class="dln-top"><a class="dln-logo" href="/index.html" aria-label="Inicio"><img src="/assets/logo_dark.png" alt="SEIDOR"></a>'+
      '<button type="button" class="dln-btn" id="dlnTog" aria-label="Contraer menú" aria-expanded="'+(!colapsado)+'" title="Contraer o expandir el menú">'+svg('collapse','')+'</button></div>'+
      '<button type="button" class="dln-search" id="dlnBus" title="Buscar página (Ctrl+K)">'+svg('search')+'<span>Buscar página</span><kbd>Ctrl K</kbd></button>'+
      '<nav class="dln-nav" id="dlnNav"><div class="dln-sk"></div><div class="dln-sk"></div><div class="dln-sk"></div><div class="dln-sk"></div></nav>'+
      '<div class="dln-foot" id="dlnFoot"></div>';
    scrim = document.createElement('div'); scrim.className = 'dln-scrim';
    bar = document.createElement('div'); bar.className = 'dln-bar'; bar.setAttribute('role','banner');
    bar.innerHTML = '<button type="button" class="dln-btn" id="dlnMov" aria-label="Abrir menú" aria-controls="dln">'+svg('menu','')+'</button><a href="/index.html"><img src="/assets/logo_dark.png" alt="SEIDOR"></a><span class="dln-sp"></span><button type="button" class="dln-btn" id="dlnMovBus" aria-label="Buscar página">'+svg('search','')+'</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    document.body.insertBefore(scrim, document.body.firstChild);
    document.body.insertBefore(aside, document.body.firstChild);

    document.getElementById('dlnTog').addEventListener('click', function(){ fijarColapsado(!colapsado); });
    document.getElementById('dlnBus').addEventListener('click', abrirBuscador);
    document.getElementById('dlnMovBus').addEventListener('click', abrirBuscador);
    document.getElementById('dlnMov').addEventListener('click', function(){ document.body.classList.toggle('dln-open'); });
    scrim.addEventListener('click', function(){ document.body.classList.remove('dln-open'); });
    document.getElementById('dlnNav').addEventListener('click', function(e){
      var h = e.target.closest('[data-sec]'); if(!h) return;
      var id = h.getAttribute('data-sec');
      if(colapsado && window.innerWidth > 900){ abiertas = {}; abiertas[id] = true; guardarAbiertas(); fijarColapsado(false); return; }
      var abrir = !abiertas[id]; abiertas = {}; if(abrir) abiertas[id] = true; guardarAbiertas(); pintar();
    });
  }
  function guardarAbiertas(){ ls('dln_abiertas', JSON.stringify(abiertas)); }
  function fijarColapsado(v){
    colapsado = v; document.body.classList.toggle('dln-col', v); ls('dln_colapsado', v ? '1' : '0');
    var b = document.getElementById('dlnTog'); if(b){ b.setAttribute('aria-expanded', String(!v)); b.setAttribute('aria-label', v ? 'Expandir menú' : 'Contraer menú'); }
    pintar();
  }

  function pintar(){
    var nav = document.getElementById('dlnNav'); if(!nav) return;
    var html = '';
    MENU.forEach(function(s){
      if(!s.items){
        var act = ('/' + idDe(s.href)) === ACTUAL;
        html += '<div class="dln-sec"><a class="dln-h'+(act?' act':'')+'" href="'+s.href+'" title="'+esc(s.titulo)+'"'+(act?' aria-current="page"':'')+'>'+svg(s.icono)+'<span class="dln-t">'+esc(s.titulo)+'</span></a></div>';
        return;
      }
      var its = itemsVisibles(s); if(!its.length) return;
      var hay = its.some(function(it){ return ('/' + idDe(it[0])) === ACTUAL; });
      var open = !!abiertas[s.id];
      html += '<div class="dln-sec'+(open?' open':'')+(hay?' has-act':'')+'">'+
        '<button type="button" class="dln-h" data-sec="'+s.id+'" aria-expanded="'+open+'" title="'+esc(s.titulo)+'">'+svg(s.icono)+'<span class="dln-t">'+esc(s.titulo)+'</span>'+svg('chevron','dln-car')+'</button>'+
        '<div class="dln-sub">'+its.map(function(it){
          var act = ('/' + idDe(it[0])) === ACTUAL;
          return '<a class="dln-a'+(act?' act':'')+'" href="'+it[0]+'"'+(act?' aria-current="page"':'')+'>'+esc(it[1])+'</a>';
        }).join('')+'</div></div>';
    });
    nav.innerHTML = html;
    var foot = document.getElementById('dlnFoot');
    if(foot) foot.innerHTML = datos && datos.email ? '<b>'+esc(datos.email)+'</b>'+(datos.esAdmin?' · Admin':'') : '';
    var act = nav.querySelector('.dln-a.act, .dln-h.act');
    if(act && !nav.__scrolled){ nav.__scrolled = true; try{ act.scrollIntoView({ block:'center' }); }catch(e){} }
  }

  /* ---------- Buscador rápido ---------- */
  var q = null;
  function todas(){
    var out = [];
    MENU.forEach(function(s){
      if(!s.items){ out.push({ href:s.href, label:s.titulo, sec:'' }); return; }
      itemsVisibles(s).forEach(function(it){ out.push({ href:it[0], label:it[1], sec:s.titulo }); });
    });
    return out;
  }
  function abrirBuscador(){
    if(q) return;
    document.body.classList.remove('dln-open');
    var lista = todas(), sel = 0, vis = lista;
    q = document.createElement('div'); q.className = 'dlq'; q.setAttribute('role','dialog'); q.setAttribute('aria-label','Buscar página');
    q.innerHTML = '<div class="dlq-box"><div class="dlq-in">'+svg('search','')+'<input type="text" id="dlqIn" placeholder="Buscar página o sección…" autocomplete="off" aria-label="Buscar página"></div><div class="dlq-l" id="dlqL"></div><div class="dlq-f"><span>↑↓ moverte</span><span>Enter abrir</span><span>Esc cerrar</span></div></div>';
    document.body.appendChild(q);
    var inp = q.querySelector('#dlqIn'), cont = q.querySelector('#dlqL');
    function dibujar(){
      cont.innerHTML = vis.length ? vis.map(function(r, i){ return '<a class="dlq-r'+(i===sel?' sel':'')+'" href="'+r.href+'" data-i="'+i+'"><span>'+esc(r.label)+'</span><small>'+esc(r.sec)+'</small></a>'; }).join('') : '<div class="dlq-v">Ninguna página coincide.</div>';
      var s = cont.querySelector('.sel'); if(s) s.scrollIntoView({ block:'nearest' });
    }
    function filtrar(){ var t = norm(inp.value.trim()); vis = !t ? lista : lista.filter(function(r){ return norm(r.label + ' ' + r.sec).indexOf(t) >= 0; }); sel = 0; dibujar(); }
    function ir(){ var r = vis[sel]; if(r) location.href = r.href; }
    inp.addEventListener('input', filtrar);
    inp.addEventListener('keydown', function(e){
      if(e.key === 'ArrowDown'){ e.preventDefault(); sel = Math.min(vis.length - 1, sel + 1); dibujar(); }
      else if(e.key === 'ArrowUp'){ e.preventDefault(); sel = Math.max(0, sel - 1); dibujar(); }
      else if(e.key === 'Enter'){ e.preventDefault(); ir(); }
    });
    cont.addEventListener('mousemove', function(e){ var r = e.target.closest('.dlq-r'); if(r){ var i = +r.getAttribute('data-i'); if(i !== sel){ sel = i; cont.querySelectorAll('.dlq-r').forEach(function(x, j){ x.classList.toggle('sel', j === i); }); } } });
    q.addEventListener('mousedown', function(e){ if(e.target === q) cerrarBuscador(); });
    dibujar(); inp.focus();
  }
  function cerrarBuscador(){ if(q){ q.remove(); q = null; } }
  document.addEventListener('keydown', function(e){
    if((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')){ e.preventDefault(); q ? cerrarBuscador() : abrirBuscador(); return; }
    if(e.key === 'Escape'){ if(q) cerrarBuscador(); else document.body.classList.remove('dln-open'); return; }
    if(e.key === '/' && !q){ var t = e.target, tag = t && t.tagName; if(tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return; e.preventDefault(); abrirBuscador(); }
  });

  /* ---------- Bienvenida al Sitio 2.0 ---------- */
  function nombreDe(email){
    var n = String(email || '').split('@')[0].split(/[._-]/)[0] || '';
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
  }
  function cargarSaludo(){
    return new Promise(function(res){
      if(window.DL_SALUDO) return res();
      var s = document.createElement('script'); s.src = '/saludo.js?v=1'; s.onload = function(){ res(); }; s.onerror = function(){ res(); };
      document.head.appendChild(s);
    });
  }
  function esperarLibre(){   // si ya hay otro saludo en pantalla (p. ej. el diario de un WBR), esperar a que termine
    return new Promise(function(res){
      var n = 0; (function t(){ if(!document.querySelector('.dls-ov') || n++ > 30) return res(); setTimeout(t, 400); })();
    });
  }
  function bienvenida(forzar){
    cargarSaludo().then(esperarLibre).then(function(){
      if(!window.DL_SALUDO) return;
      window.DL_SALUDO.mostrar({ nombre: nombreDe(datos && datos.email), trato:'n', mensaje:'Te damos la bienvenida al nuevo Sitio SEIDOR México 2.0' });
      if(!forzar) fetch('/api/bienvenida-v2', { method:'POST', headers:{ 'Content-Type':'application/json' }, body:'{}' }).catch(function(){});
    });
  }

  /* ---------- Arranque ---------- */
  function cargar(){
    var cache = null;
    try{ cache = JSON.parse(ss('dln_menu') || 'null'); }catch(e){}
    if(cache && cache.t && Date.now() - cache.t < 300000 && cache.d){ datos = cache.d; datos.bienvenida = false; pintar(); }
    var fin = false;
    var corte = setTimeout(function(){ if(!fin && !datos){ pintar(); } }, 2500);   // si tarda, mostrar el menú completo
    fetch('/api/mi-menu', { cache:'no-store' }).then(function(r){ return r.ok ? r.json() : null; }).then(function(d){
      fin = true; clearTimeout(corte);
      if(d && d.ok){
        var nuevaBienvenida = !!d.bienvenida;
        datos = d; ss('dln_menu', JSON.stringify({ t: Date.now(), d: { email:d.email, esAdmin:d.esAdmin, permisos:d.permisos } }));
        pintar();
        var forzar = /[?&]bienvenida2=1\b/.test(location.search);
        if(nuevaBienvenida || forzar) bienvenida(forzar && !nuevaBienvenida);
      } else if(!datos){ pintar(); }
    }).catch(function(){ fin = true; clearTimeout(corte); if(!datos) pintar(); });
  }

  function iniciar(){ montar(); cargar(); }
  if(document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
