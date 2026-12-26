/* oncOS board maps inside the Evidence view.

   A sheet listed in MAPS gets a ruled Trials | Map tab pair above its trial
   table. Map draws that sheet's board map in place of the table, with the
   sidebar, masthead and theme unchanged. The location is the view's own
   /evidence/?group=<sheet> with the anchor #map, so back, forward, reload and
   shared links work through the shell's location contract.

   The Evidence view names this file as one it needs, and the shell loads it
   before the view's script runs (2.2.42; before that it sat in the shell head):
   it wraps window.oncosView.navigation as the view sets it, so that the shell's
   first navigation.open() already understands #map. It follows the view through
   the shell's oncos:view-mounted and the view's oncos:evidence-render events.

   A map lives in /maps/<id>/map.txt, an outline drawn by /maps/canvas.js as a
   pan and zoom canvas; its trial cards and live figures are read from the
   Evidence rows in /data/evidence.json, the file the view itself reads, and the
   title block carries that file's publish date. A new map = a new folder with map.txt + one line in MAPS.
   Run node maps/check.cjs and node maps/render-check.cjs before every draft and release. */
(function(){
  var MAPS = {
    'Advanced CRC': 'advanced-colon',
    'Advanced Gastroesophageal': 'advanced-gastro-oesophageal',
    'Advanced NSCLC': 'nsclc',
    'Advanced Prostate': 'prostate',
    'Bladder & UTUC': 'bladder',
    'Early & Locally Adv NSCLC': 'early-nsclc',
    'Early CRC': 'early-colon',
    'Endometrial Cancer': 'endometrial',
    'Head & Neck SCC': 'hnscc',
    'Localized Gastroesophageal': 'gastro-oesophageal',
    'Rectal Cancer': 'rectal',
    'Mesothelioma': 'mesothelioma',
    'Nasopharyngeal Carcinoma': 'npc',
    'SCLC': 'sclc',
    'Ovarian Cancer': 'ovarian',
    'High Grade B-Cell Lymphoma': 'aggressive-bcl',
    'Hodgkin Lymphoma': 'hodgkin',
    'Germ Cell Tumors': 'germ-cell',
    'HR+ HER2- EBC': 'hr-ebc',
    'HR+ HER2- MBC': 'hr-mbc',
    'HER2+ EBC': 'her2-ebc',
    'HER2+ MBC': 'her2-mbc',
    'Triple Negative BC': 'tnbc',
    'Resectable & BR Pancreatic': 'pancreatic',
    'Advanced Pancreatic': 'advanced-pancreatic',
    'HCC': 'hcc',
    'RCC': 'rcc',
    'Cervical Cancer': 'cervical',
    'Biliary Tract Cancer': 'biliary',
    'Adult Diffuse Glioma': 'glioma',
    'GIST': 'gist',
    'STS': 'sts',
    'Melanoma': 'melanoma',
    'Thyroid Cancer': 'thyroid',
    'Thymic Epithelial Tumours': 'thymic'
  };
  var ANCHOR = 'map';
  var has = function(sheet){ return !!sheet && Object.prototype.hasOwnProperty.call(MAPS, sheet); };

  var view = null;        // the active window.oncosView
  var mapSheet = null;    // sheet whose map is showing, or null for the trial table
  var loaded = {};        // id -> Promise of sheet markup
  var drawn = null;       // id currently drawn in the pane
  var drawnHtml = null;   // cached map payload for instant Grades re-render
  var GRADES_KEY = 'oncos.map.grades';
  var showGrades = false;
  try { showGrades = localStorage.getItem(GRADES_KEY) === '1'; } catch (e) {}
  function syncGrades(){
    var v = String(showGrades);
    document.querySelectorAll('.om-bar .om-grades, #map .om-fs [data-fs="grades"]').forEach(function(b){
      b.setAttribute('aria-pressed', v);
    });
  }
  function toggleGrades(){
    showGrades = !showGrades;
    try { localStorage.setItem(GRADES_KEY, showGrades ? '1' : '0'); } catch (e) {}
    syncGrades();
    var pane = document.getElementById('map');
    if (pane && drawn && drawnHtml) {
      if (ctrl && ctrl.destroy) ctrl.destroy();
      pane.innerHTML = ''; ctrl = null; lastZoomPct = null;
      draw(pane, drawn, drawnHtml);
    }
  }

  // The map styles load with the first map shown, not with every Evidence visit.
  var css = null, styled = null;   // styled: the sheet is in, so the first layout is the right one
  function styles(){
    if (css) return;
    css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = '/maps/map.css';
    styled = new Promise(function(ok){ css.onload = css.onerror = function(){ ok(); }; });
    document.head.appendChild(css);
  }

  /* ---- hook the Evidence view's navigation ---- */
  function wrapNav(n){
    return {
      read: function(){
        var t = n.read();
        if (mapSheet && t.group === mapSheet) { delete t.record; t.anchor = ANCHOR; }
        else if (mapSheet) { mapSheet = null; schedule(); }
        return t;
      },
      open: function(target){
        var m = !!target && target.anchor === ANCHOR && has(target.group) && !target.record;
        var t = target;
        if (target && target.anchor === ANCHOR) { t = {}; for (var k in target) if (k !== 'anchor') t[k] = target[k]; }
        mapSheet = m ? target.group : null;
        sync();
        var ok = n.open(t);
        if (!ok && mapSheet) { mapSheet = null; }
        sync();
        return ok;
      }
    };
  }
  function hookView(v){
    var nav;
    Object.defineProperty(v, 'navigation', {configurable:true, enumerable:true,
      get: function(){ return nav; },
      set: function(n){ nav = n && n.read && n.open ? wrapNav(n) : n; }});
  }
  var cur = window.oncosView;
  Object.defineProperty(window, 'oncosView', {configurable:true, enumerable:true,
    get: function(){ return cur; },
    set: function(v){
      cur = v;
      // The shell sets the same view object again when it returns to a kept view.
      if (v && v.name === 'evidence' && v !== view) { view = v; mapSheet = null; drawn = null; hookView(v); }
    }});

  // Back and forward: decide from the entry's own URL before the shell restores it.
  window.addEventListener('popstate', function(){
    var u = new URL(location.href), g = u.searchParams.get('group');
    mapSheet = /^\/evidence\/?$/.test(u.pathname) && u.hash === '#' + ANCHOR && has(g) ? g : null;
    sync();
  }, true);

  // A sheet chosen in the sidebar, or All trials, opens its trial table.
  document.addEventListener('click', function(e){
    if (mapSheet && e.target.closest && e.target.closest('.sheets button, #showall')) { mapSheet = null; sync(); }
  }, true);

  /* ---- tabs and pane ---- */
  function activeSheet(){
    var b = document.querySelector('.sheets button.active');
    return b ? (b.dataset.sheet || b.textContent.trim()) : null;
  }
  function inEvidence(){ return document.documentElement.getAttribute('data-view') === 'evidence' && view && window.oncosView === view; }

  function show(on){
    var sheet = activeSheet();
    if (!has(sheet) || !view || !view.navigation) return;
    if (on === (mapSheet === sheet)) return;
    closeCard();
    mapSheet = on ? sheet : null;
    var url = window.oncosLocations.href('evidence', view.navigation.read(), location.origin);
    history.pushState({v:'evidence'}, '', url);
    sync();
    window.scrollTo(0, 0);
    var pane = document.getElementById('map');
    if (on && pane) { pane.tabIndex = -1; pane.focus({preventScroll:true}); }
  }

  var lastZoomPct = null;
  function syncZoom(s){
    var pct = Math.round((s || 1) * 100) + '%';
    if (pct === lastZoomPct) return;
    lastZoomPct = pct;
    document.querySelectorAll('.om-bar [data-z="reset"], #map .om-fs [data-z="reset"]').forEach(function(b){
      if (b.textContent !== pct) b.textContent = pct;
    });
  }
  function handleZoom(z){
    if (!ctrl) return;
    if (z === 'in' && ctrl.zoomIn) ctrl.zoomIn();
    else if (z === 'out' && ctrl.zoomOut) ctrl.zoomOut();
    else if (z === 'reset' && ctrl.resetZoom) ctrl.resetZoom();
  }

  function bar(top){
    var el = top.querySelector('.om-bar');
    if (el) return el;
    styles();
    el = document.createElement('div');
    el.className = 'om-bar';
    el.innerHTML = '<div class="wl-tabs" role="tablist" aria-label="Sheet view">' +
      '<button type="button" class="wl-tab" role="tab" data-om="trials">Trials</button>' +
      '<button type="button" class="wl-tab" role="tab" data-om="map">Map</button></div>' +
      '<div class="om-zoom" role="group" aria-label="Map zoom" hidden>' +
      '<button type="button" data-z="out" aria-label="Zoom out">\u2212</button>' +
      '<button type="button" data-z="reset" aria-label="Reset zoom to 100%">100%</button>' +
      '<button type="button" data-z="in" aria-label="Zoom in">+</button></div>' +
      '<button type="button" class="om-fit om-grades" aria-pressed="' + String(showGrades) + '" hidden>Grades</button>' +
      '<button type="button" class="om-fit" hidden>Fit</button>' +
      '<button type="button" class="om-fit om-fs-on" hidden>Full screen</button>';
    el.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.om) show(b.dataset.om === 'map');
      else if (b.dataset.z) handleZoom(b.dataset.z);
      else if (b.classList.contains('om-grades')) toggleGrades();
      else if (b.classList.contains('om-fs-on')) full(true);
      else if (b.classList.contains('om-fit')) { if (ctrl) ctrl.fit(); }
    });
    top.appendChild(el);
    return el;
  }

  function sync(){
    var top = document.querySelector('.viewfrag .topbar');
    var results = document.getElementById('results');
    if (!top || !results || !inEvidence()) return;
    var sheet = activeSheet();
    var mapped = has(sheet);
    var el = top.querySelector('.om-bar');
    if (!mapped) {
      if (el) el.remove();
      setPane(results, null);
      return;
    }
    el = bar(top);
    // mapSheet can name the sheet a back or forward step is about to restore.
    var on = mapSheet === sheet;
    el.classList.toggle('on', on);
    el.querySelectorAll('.om-fit, .om-zoom').forEach(function(b){ b.hidden = !on; });
    syncGrades();
    if (!on) full(false);
    el.querySelectorAll('.wl-tab').forEach(function(b){ b.setAttribute('aria-selected', String((b.dataset.om === 'map') === on)); });
    setPane(results, on ? MAPS[mapSheet] : null);
  }

  function setPane(results, id){
    var pane = document.getElementById('map');
    if (!id) {
      full(false);
      results.style.removeProperty('display');
      if (pane) pane.hidden = true;
      closeCard();
      return;
    }
    if (!pane) {
      pane = document.createElement('section');
      pane.id = 'map';
      pane.setAttribute('aria-label', 'Board map');
      results.parentNode.insertBefore(pane, results.nextSibling);
    }
    styles();
    results.style.setProperty('display', 'none');
    pane.hidden = false;
    if (drawn === id && pane.querySelector('.om-sheet')) { layout(); return; }
    drawn = id;
    if (ctrl && ctrl.destroy) ctrl.destroy();
    pane.innerHTML = ''; ctrl = null; lastZoomPct = null;
    load(id).then(function(html){
      if (drawn !== id || !document.body.contains(pane)) return;
      draw(pane, id, html);
    }, function(){
      if (drawn === id) { drawn = null; pane.textContent = 'The map did not load.'; }
    });
  }

  function script(src){
    return new Promise(function(resolve, reject){
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }
  var engine = null;
  function load(id){
    if (loaded[id]) return loaded[id];
    engine = engine || Promise.all([window.oncosOutline || script('/maps/outline.js'), window.oncosCanvas || script('/maps/canvas.js')]);
    engine.catch(function(){ engine = null; });
    var txt = fetch('/maps/' + id + '/map.txt', {credentials:'same-origin'}).then(function(r){
      if (!r.ok) throw new Error(r.status); return r.text();
    });
    // The Evidence rows fill live figures; without them the map still draws, figures left blank.
    var ev = evidenceRows().catch(function(){ return null; });
    // The minimalist style's type comes in parts, some first asked for by the map: they are in before the map is
    // drawn, so it is laid out once.
    var type = txt.then(function(src){
      if (!document.fonts || document.documentElement.getAttribute('data-style') !== 'minimal') return;
      return Promise.all(['', 'bold '].map(function(w){ return document.fonts.load(w + "15px 'Google Sans','BIZ UDPGothic'", src); })).catch(function(){});
    });
    loaded[id] = Promise.all([txt, engine, ev, type, styled]).then(function(v){ return {src: v[0], rows: v[2]}; });
    loaded[id].catch(function(){ delete loaded[id]; });
    return loaded[id];
  }

  /* ---- drawing ---- */
  var ctrl = null;
  function draw(pane, id, html){
    var model = window.oncosOutline.parse(html.src);
    // a map.txt the outline reader faults (a line to no step or to a step named twice, lines that loop back) is not
    // drawn half way: node maps/check.cjs names the faults before a release
    if (model.errors.length) {
      if (window.console) console.error('maps/' + id + '/map.txt', model.errors);
      pane.textContent = 'The map did not load.';
      return;
    }
    window.oncosOutline.link(model, html.rows);
    window.oncosOutline.figures(model, html.rows);
    drawnHtml = html;
    lastZoomPct = null;
    ctrl = window.oncosCanvas.render(pane, model, {id: id, grades: showGrades, onScale: syncZoom, figures: html.rows ? 'Evidence' + (rowsDate ? ' ' + rowsDate : ', live') : 'Evidence did not load'});
    var fs = document.createElement('div');
    fs.className = 'om-fs';
    fs.innerHTML = '<button type="button" data-z="out" aria-label="Zoom out">\u2212</button>' +
      '<button type="button" data-z="reset" aria-label="Reset zoom to 100%">100%</button>' +
      '<button type="button" data-z="in" aria-label="Zoom in">+</button>' +
      '<button type="button" data-fs="grades" aria-pressed="' + String(showGrades) + '">Grades</button>' +
      '<button type="button" data-fs="fit">Fit</button><button type="button" data-fs="close">Close</button>';
    fs.addEventListener('click', function(e){
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.z) handleZoom(b.dataset.z);
      else if (b.dataset.fs === 'grades') toggleGrades();
      else if (b.dataset.fs === 'fit') { if (ctrl) ctrl.fit(); } else full(false);
    });
    pane.appendChild(fs);
    syncGrades();
    lastZoomPct = null;
    if (ctrl && ctrl.scale) syncZoom(ctrl.scale());
  }

  /* ---- full screen (Jonan 2026-11-11) ----
     The map pane covers the page. Where the browser allows it (desktop, iPad) the page also goes to the
     browser's own full screen; iPhone Safari allows that for video only, so there the pane covers the page
     with Safari's bars kept. The trial card still opens above the map. */
  var root = document.documentElement;
  function fsEl(){ return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function full(on){
    if (on === root.classList.contains('om-full')) return;
    root.classList.toggle('om-full', on);
    try {
      var p = null;
      if (on && !fsEl()) { var req = root.requestFullscreen || root.webkitRequestFullscreen; if (req) p = req.call(root); }
      else if (!on && fsEl()) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) p = ex.call(document); }
      if (p && p.catch) p.catch(function(){});
    } catch(err){}
    layout();
    var v = on && document.querySelector('#map .om-view');
    if (v) v.focus({preventScroll:true});
  }
  function fsChange(){ if (!fsEl() && root.classList.contains('om-full')) full(false); else layout(); }
  document.addEventListener('fullscreenchange', fsChange);
  document.addEventListener('webkitfullscreenchange', fsChange);
  function layout(){ if (ctrl && ctrl.world.offsetParent) ctrl.resize(); }
  window.addEventListener('resize', function(){ if (mapSheet) layout(); });

  /* ---- trial card ---- */
  var card = null, cardKey = null;
  function makeCard(){
    card = document.createElement('aside');
    card.id = 'om-card'; card.setAttribute('aria-live', 'polite');
    card.innerHTML = '<div class="hd"><span class="t"></span><button type="button" aria-label="Close">×</button></div><div class="cb"><div class="detail"><div class="inner"></div></div></div><a class="ev" hidden>Open the Evidence row</a>';
    card.querySelector('.hd button').addEventListener('click', closeCard);
    document.body.appendChild(card);
  }
  // Evidence rows: the one Evidence data file, shared with the view and the search;
  // its publish date is the date in the map title block.
  var rows = null, rowsDate = null;
  function evidenceRows(){
    if (rows) return rows;
    var load = window.oncosLoad ? window.oncosLoad('/data/evidence.json') :
      fetch('/data/evidence.json', {credentials:'same-origin'}).then(function(r){ if (!r.ok) throw new Error(r.status); return r.json(); });
    rows = load.then(function(data){
      rowsDate = /^\d{4}-\d{2}-\d{2}$/.test(data.published || '') ? data.published : null;
      var map = {};
      data.trials.forEach(function(t){ map[t.anchor] = t; });
      return map;
    });
    rows.catch(function(){ rows = null; });
    return rows;
  }
  function openRowCard(anchor, btn){
    if (!card) makeCard();
    var pane = document.getElementById('map');
    if (pane) pane.querySelectorAll('.trial.on').forEach(function(x){ x.classList.remove('on'); });
    btn.classList.add('on'); cardKey = anchor;
    var body = card.querySelector('.inner');
    card.querySelector('.t').textContent = btn.textContent;
    body.innerHTML = '';
    var ev = card.querySelector('.ev');
    ev.hidden = false; ev.setAttribute('href', '/evidence/#' + anchor);
    card.classList.add('open');
    inSight(btn);
    evidenceRows().then(function(m){
      if (cardKey !== anchor) return;
      var t = m[anchor];
      // The fields come from the Evidence view itself (rowFields), so the card shows
      // the row exactly as the Evidence list does: arm letters, ★ conclusions,
      // label | value results, ※ limitations, references with their PubMed lines.
      var v = window.oncosView;
      if (!t || !v || v.name !== 'evidence' || typeof v.rowFields !== 'function') { body.innerHTML = ''; return; }
      card.querySelector('.t').textContent = t.study + ' \u00b7 ' + t.year;
      body.innerHTML = v.rowFields(t);
      card.querySelector('.cb').scrollTop = 0;
      inSight(btn);
    }, function(){ if (cardKey === anchor) body.innerHTML = ''; });
  }
  // the tapped trial stays in sight beside the card: above a phone's bottom sheet, left of the desktop panel
  function inSight(btn){
    if (!ctrl || !ctrl.reveal || !card || !document.body.contains(btn)) return;
    var c = card.getBoundingClientRect(), box = {top: -Infinity, bottom: Infinity, left: -Infinity, right: Infinity};
    if (c.left <= 1 && c.right >= window.innerWidth - 1) box.bottom = c.top;
    else box.right = c.left;
    ctrl.reveal(btn, box);
  }
  function closeCard(){
    if (card) card.classList.remove('open');
    cardKey = null;
    var pane = document.getElementById('map');
    if (pane) pane.querySelectorAll('.trial.on').forEach(function(x){ x.classList.remove('on'); });
  }
  document.addEventListener('click', function(e){
    var tb = e.target.closest && e.target.closest('#map .trial');
    if (!tb) {
      var tch = e.target.closest && e.target.closest('#map .tch');
      if (tch) tb = tch.querySelector('.trial');
    }
    if (tb && tb.tagName !== 'A') {
      var key = tb.dataset.ev;
      if (cardKey === key && card && card.classList.contains('open')) closeCard();
      else if (key) openRowCard(key, tb);
      return;
    }
    if (e.target.closest && e.target.closest('#om-card .ev')) { closeCard(); return; }
    if (cardKey && card && card.classList.contains('open') && e.target.closest && e.target.closest('#map .om-view') && !e.target.closest('#om-card')) closeCard();
  });
  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && cardKey) { closeCard(); return; }
    if (e.key === 'Escape' && root.classList.contains('om-full')) { full(false); return; }
    var tb = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('#map .trial');
    if (tb) { e.preventDefault(); tb.click(); }
  });

  /* ---- follow the view as it re-renders ---- */
  var t = null;
  function schedule(){ if (t) return; t = setTimeout(function(){ t = null; sync(); }, 30); }
  // The shell announces each view it shows; the Evidence view announces each table
  // drawn and each change between the Watch list and the trials (no page observer).
  document.addEventListener('oncos:view-mounted', function(e){
    if (e.detail && e.detail.name !== 'evidence') closeCard();
    schedule();
  });
  document.addEventListener('oncos:evidence-render', schedule);
  schedule();
})();
