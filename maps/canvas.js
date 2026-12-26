/* oncOS board maps: draws an outline (maps/outline.js) as a pan and zoom canvas.
   Layout is computed, never placed by hand:
   - one column per tree level, every label in a column one width
   - siblings at even centre spacing, each parent centred on its first and last child
   - leaf text in one column to the right of the deepest labels
   - bands above the tree; panels beside the tree, joined by a brace to their node
   A course: map is drawn in time order instead:
   - each step one column right of the latest step that leads to it; a step nothing leads to
     sits one column before the step it leads to
   - a step sits level with the steps that lead to it, pushed down to clear the step above;
     a step a few pixels above the one step it leads to moves down to meet it, so the line runs straight
   - steps joined by lines form a branch; separate branches are drawn one below the other with a wider gap
   - next: lines are drawn as ruled elbows; a straight one is the spine, drawn heavier; its label sits in a ruled cell
     centred along its run of the line
   - join: lines to one step with one label share an upright and carry the label once, on it;
     join: lines from steps that lead to several steps share one upright beside those steps
   - a line that passes a column runs clear of the steps in it: its step moves down below them and
     below the lines into them, so no line runs under a step or crosses another (Jonan 2026-11-11)
   - a join: line that would run under a step on its way in takes a lane past that step
   - after layout every line label is centred on the line as drawn, between the nearest box edges
     or junctions, on both axes; node maps/render-check.cjs fails on any label off its line
   - a panel sits below its step's column
   - a step, band or panel holding a grid ("| a | b |" lines) widens to fit the grid's columns
   window.oncosCanvas.render(host, model, opts) returns {fit, resize, destroy}. */
(function(){
  // tree spacing widened (Jonan 2026-11-11, "cramped up narrowly with no breathing room")
  var GX = 160, GY = 48, LEAF_GAP = 120, M = 28, SHAPES = {};
  var COL_W = 460, COL_GAP = 32, PAD = 32, COL_MAX = 4, SCREEN_W = 1600, SCREEN_H = 850, STEP_W = COL_W + PAD, CGX = 170, CGY = 56, BGY = 96, STUB = 64, GRID_COL = 220;

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  // Hyphenated terms and ranges stay on one line: "PD-L1", "5-year", "1–49%".
  // A 〔ESGO II, A〕 tag opens the guideline's Evidence card, like a trial name; a source held only as a link opens the link.
  var SRC = {}, SCALE = [], SHOW_GRADES = false;
  // ⑨ colour: the risk group of an adjuvant or local-treatment decision, from the map's scale: line; nothing else is coloured
  function tierExact(x){ return SCALE.indexOf(String(x).trim()) + 1; }
  function tierLead(x){
    var t = String(x), best = 0, len = 0;
    SCALE.forEach(function(n, i){
      if (n.length > len && t.indexOf(n) === 0 && !/[A-Za-z-]/.test(t.charAt(n.length))) { best = i + 1; len = n.length; }
    });
    return best;
  }
  // outside the block that holds the risk grid, only a line that opens with "<group> risk" takes the tier rule
  function tierRisk(x){ var k = tierLead(x); return k && /^\s+risk\b/.test(String(x).slice(SCALE[k - 1].length)) ? k : 0; }
  // one indent step: the text edge of a numbered line, so everything under an option starts on its text
  var LV = 22;
  // a block's branch fill: brN, with pale for the tint (outline.js HUES)
  function brc(o){ return o.br ? ' br' + o.br + (o.pale ? ' pale' : '') : ''; }
  function keep(s){
    var t = String(s == null ? '' : s), parts = [], k = 0, m, re = new RegExp(window.oncosOutline.TAG.source, 'g');
    function plain(x){ return esc(x).replace(/(\S*\S[-–]\S+)/g, '<span class="nw">$1</span>'); }
    if (!SHOW_GRADES) {
      var clean = t.replace(re, '')
        .replace(/[ \t]{2,}/g, ' ')
        .replace(/ +([,.;:?!)\]])/g, '$1')
        .replace(/([(\[]) +/g, '$1')
        .replace(/\(\s*\)/g, '')
        .replace(/,\s*,/g, ',')
        .replace(/,\s*\./g, '.')
        .replace(/:\s*,/g, ':')
        .trim();
      var tm0 = clean.match(/^([\s\S]*?)(\S+)(\s+)(\S+)(\s*)$/);
      if (tm0 && (tm0[1].trim() !== '') && (tm0[2].length + tm0[4].length <= 36)) {
        clean = tm0[1] + tm0[2] + '\u00A0' + tm0[4] + tm0[5];
      }
      return plain(clean);
    }
    while ((m = re.exec(t))) {
      var src = SRC[m[1]], label = esc(m[2] ? m[1] + ' ' + m[2] : m[1]);
      // the statement wraps as plain text and a tag wraps as a whole; no word is carried down with a tag,
      // which left a single word alone on its line (Jonan 2026-11-11)
      parts.push({ text: t.slice(k, m.index) });
      parts.push({ html: '<span class="tag">〔' + (src && src.anchor
        ? '<span class="trial src" role="button" tabindex="0" data-ev="' + esc(src.anchor) + '">' + label + '</span>'
        : src && src.url ? '<a class="trial src" href="' + esc(src.url) + '" target="_blank" rel="noopener">' + label + '</a>'
        : label) + '〕</span>' });
      k = re.lastIndex;
    }
    parts.push({ text: t.slice(k) });
    // Prevent single-word widows on the final prose segment by binding its last two words with \u00A0
    for (var i = parts.length - 1; i >= 0; i--) {
      if (parts[i].text === undefined) continue;
      if (!parts[i].text.trim()) continue;
      var tm = parts[i].text.match(/^([\s\S]*?)(\S+)(\s+)(\S+)(\s*)$/);
      if (tm && (tm[1].trim() !== '') && (tm[2].length + tm[4].length <= 28)) {
        parts[i].text = tm[1] + tm[2] + '\u00A0' + tm[4] + tm[5];
      }
      break;
    }
    return parts.map(function(p){ return p.html !== undefined ? p.html : plain(p.text); }).join('');
  }

  function trialLink(l){
    var name = esc(l.name);
    return l.anchor
      ? '<span class="trial" role="button" tabindex="0" data-ev="' + esc(l.anchor) + '">' + name + '</span>'
      : '<a class="trial" href="' + (l.pmid ? 'https://pubmed.ncbi.nlm.nih.gov/' + esc(l.pmid) + '/' : esc(l.url)) + '" target="_blank" rel="noopener">' + name + '</a>';
  }
  // trial lines in a row make one row of ruled name cells; a tap opens the trial's card with its results
  // (Jonan 2026-11-11: no figures on the map). A trial with no Evidence row yet has a dashed cell.
  function trialsHtml(ts){
    // every chip row in a box starts at one indent, the words of a ① or ※ line, whatever the depth of the line
    // it follows (Jonan 2026-11-11, "the chip indents are inconsistent in this box")
    var pad = ts[0].off ? ' style="--p:' + ts[0].off + 'px"' : '';
    return '<div class="trials"' + pad + '>' + ts.map(function(l){
      return '<span class="tch' + (l.anchor ? '' : ' ni') + '">' + trialLink(l) + '</span>';
    }).join('') + '</div>';
  }
  function lineHtml(l, tiered){
    var pad = l.level ? ' style="--p:' + (LV * l.level + (l.off || 0)) + 'px"' : '';
    if (l.kind === 'trial') return trialsHtml([l]);
    var k = (l.kind === 'num' || l.kind === 'cv') ? (tiered ? tierLead(l.text) : tierRisk(l.text)) : 0;
    if (l.kind === 'tx') return '<div class="ln tx"' + pad + '>' + keep(l.text) + '</div>';
    if (l.kind === 'cv') return '<div class="ln cv' + (k ? ' t' + k + 'b' : '') + '"' + pad + '>※ ' + keep(l.text) + '</div>';
    if (l.kind === 'se') return '<div class="ln se"' + pad + '>' + keep(l.text) + '</div>';
    // a ・ line sits under the text of its parent line, one size smaller than the parent
    if (l.kind === 'sub') {
      var up = l.parent || {kind: 'text', level: 0}, upad = up.level ? ' style="--p:' + (LV * up.level + (up.off || 0)) + 'px"' : '';
      var uk = (up.kind === 'num' || up.kind === 'cv') && (tiered ? tierLead(up.text) : tierRisk(up.text)) ? ' tierb' : '';
      return '<div class="ln subl of-' + up.kind + uk + '"' + upad + '><div class="sb">' + keep(l.text) + '</div></div>';
    }
    if (l.kind === 'num') return '<div class="ln num' + (k ? ' t' + k + 'b' : '') + '"' + pad + '><span class="n">' + esc(l.n) + '</span>' + keep(l.text) + '</div>';
    return '<div class="ln text"' + pad + '>' + keep(l.text) + '</div>';
  }
  // "| a | b |" lines in a row make one ruled table; the first row is the header, "-" leaves a cell empty
  function gridHtml(rows){
    return '<table class="grid">' + rows.map(function(r, i){
      var k = i ? tierExact(r.cells[0]) : 0, last = r.cells.length - 1;
      return '<tr' + (k ? ' class="t' + k + 'r"' : '') + '>' + r.cells.map(function(c, j){
        var tag = j && i ? 'td' : 'th', cls = k && (j === 0 || j === last) ? ' class="tc"' : '';
        return '<' + tag + cls + '>' + (c === '-' ? '' : keep(c)) + '</' + tag + '>';
      }).join('') + '</tr>';
    }).join('') + '</table>';
  }
  function linesHtml(ls){
    var out = '', run = [], trs = [];
    // a block whose grid has risk-group rows also marks its ①②③ and ※ lines that open with a risk group
    var tiered = SCALE.length && ls.some(function(l){ return l.kind === 'grid' && tierExact(l.cells[0]); });
    function grids(){ if (run.length) { out += gridHtml(run); run = []; } }
    function trials(){ if (trs.length) { out += trialsHtml(trs); trs = []; } }
    var parent = null, off = 0;
    ls.forEach(function(l){
      // lines under a tier-ruled option start on its text, past the 3px rule and its 6px gap
      if (!l.level && l.kind !== 'sub') off = (l.kind === 'num' || l.kind === 'cv') && (tiered ? tierLead(l.text) : tierRisk(l.text)) ? 9 : 0;
      else if (l.level) l.off = off;
      if (l.kind === 'sub') l.parent = parent;
      else if (l.kind !== 'trial' && l.kind !== 'grid') parent = l;
      if (l.kind === 'grid') { trials(); run.push(l); return; }
      if (l.kind === 'trial') { grids(); if (trs.length && trs[0].level !== l.level) trials(); trs.push(l); return; }
      grids(); trials();
      out += lineHtml(l, tiered);
    });
    grids(); trials();
    return out;
  }
  // a block holding a grid is as wide as the grid's columns need
  function widthFor(ls, w){
    var n = 0;
    ls.forEach(function(l){ if (l.kind === 'grid') n = Math.max(n, l.cells.length); });
    return n ? Math.max(w, n * GRID_COL) : w;
  }

  // a square line through the points with each corner rounded (radius up to 10), as on the whiteboard
  function rpath(pts){
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var a = pts[i - 1], b = pts[i], c = pts[i + 1];
      var l1 = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]), l2 = Math.abs(c[0] - b[0]) + Math.abs(c[1] - b[1]);
      var r = Math.min(10, l1 / 2, l2 / 2);
      if (r < 0.5) { d += ' L' + b[0] + ' ' + b[1]; continue; }
      var ux = Math.sign(b[0] - a[0]), uy = Math.sign(b[1] - a[1]), vx = Math.sign(c[0] - b[0]), vy = Math.sign(c[1] - b[1]);
      d += ' L' + (b[0] - ux * r) + ' ' + (b[1] - uy * r) + ' Q' + b[0] + ' ' + b[1] + ' ' + (b[0] + vx * r) + ' ' + (b[1] + vy * r);
    }
    var e = pts[pts.length - 1];
    return '<path d="' + d + ' L' + e[0] + ' ' + e[1] + '"/>';
  }
  // a block's text runs in columns of one reading width (COL_W), side by side under its title, so a long block
  // grows wide rather than tall without making its lines longer; the browser balances the columns. Each option
  // keeps its ・ lines and trials with it, and a plain heading line keeps with the option below it.
  // How many columns each block takes is chosen so the whole map comes out the shape of a PC screen (fitTo)
  // (Jonan 2026-11-11, "the optimal box height/width ratio to allow as much of the map to fit on a typical pc screen")
  function hasGrid(ls){ return ls.some(function(l){ return l.kind === 'grid'; }); }
  function colsHtml(ls){
    if (hasGrid(ls)) return linesHtml(ls);
    var groups = [], cur = null, head = false;
    ls.forEach(function(l){
      var top = !l.level && l.kind !== 'sub' && l.kind !== 'trial' && l.kind !== 'se' && l.kind !== 'grid';
      if (!cur || (top && !(head && l.kind !== 'text'))) { cur = []; groups.push(cur); head = top && l.kind === 'text'; }
      else if (top) head = false;
      cur.push(l);
    });
    return '<div class="cols">' + groups.map(function(g){ return '<div class="grp">' + linesHtml(g) + '</div>'; }).join('') + '</div>';
  }
  function colsWidth(n){ return n * COL_W + (n - 1) * COL_GAP + PAD + 1; }
  function bracePath(x, y1, y2, d){
    var m = (y1 + y2) / 2, k = Math.min(6, (y2 - y1) / 4);
    return 'M'+x+' '+y1+' Q'+(x+d)+' '+y1+' '+(x+d)+' '+(y1+k)+' L'+(x+d)+' '+(m-k)+' Q'+(x+d)+' '+m+' '+(x+2*d)+' '+m+
           ' Q'+(x+d)+' '+m+' '+(x+d)+' '+(m+k)+' L'+(x+d)+' '+(y2-k)+' Q'+(x+d)+' '+y2+' '+x+' '+y2;
  }

  /* a flowchart, top down: a box per step, its branches fanning out below it from one level line, each branch
     labelled on its own line, the final boxes of one step level with the deepest final box under that step, and a
     see: branch running straight down into the side of its final box nearest it. Square lines, no arrowheads
     (Jonan 2026-11-11). Returns the chart's size. */
  function drawFlow(fl, fls){
    var NW = 244, HG = 44, BUS = 24, LG = 16, IN = 16, O = window.oncosOutline;
    var root = null, stack = [], all = [], dx = {};
    while (fl.lastChild && fl.lastChild !== fl.firstChild) fl.removeChild(fl.lastChild);
    fls.forEach(function(l){
      var n = {l:l, kids:[], parent:null};
      while (stack.length && stack[stack.length - 1].l.level >= l.level) stack.pop();
      n.parent = stack.length ? stack[stack.length - 1] : null;
      if (n.parent) n.parent.kids.push(n); else if (!root) root = n;
      stack.push(n); all.push(n);
      if (l.mark !== 'ref') {
        n.el = document.createElement('div');
        n.el.className = 'fnode ' + (l.mark === 'dx' ? 'dx' + (l.br ? ' br' + l.br : '') : 'q');
        n.el.innerHTML = keep(l.text); n.el.style.width = NW + 'px';
        fl.appendChild(n.el);
        if (l.mark === 'dx') dx[O.bare(l.text)] = n;
      }
      if (l.edge) {
        n.lab = document.createElement('div'); n.lab.className = 'flab';
        n.lab.innerHTML = keep(l.edge); n.lab.style.maxWidth = (NW - 2 * IN - 16) + 'px';
        fl.appendChild(n.lab);
      }
    });
    if (!root) return {w:0, h:0};
    all.forEach(function(n){ if (n.l.mark === 'ref') n.target = dx[O.bare(n.l.text)] || null; });
    function real(n){ return n.kids.filter(function(k){ return k.l.mark !== 'ref'; }); }
    function holds(n, t){ return n === t || real(n).some(function(k){ return holds(k, t); }); }
    // levels: a final box sits level with the deepest final box under its step
    (function dep(n, d){ n.d = d; real(n).forEach(function(k){ dep(k, d + 1); }); })(root, 0);
    function deepest(n){ var r = real(n); return r.length ? Math.max.apply(null, r.map(deepest)) : n.d; }
    var push = all.filter(function(n){ return n.l.mark === 'dx' && n.parent; }).map(function(n){ return [n, deepest(n.parent)]; });
    push.forEach(function(p){ p[0].d = p[1]; });
    // across: final boxes left to right in order, each step centred over the lines into its branches
    var x0 = 0;
    (function place(n){ var r = real(n); if (!r.length) { n.cx = x0 + NW / 2; x0 += NW + HG; return; } r.forEach(place); })(root);
    function entry(p, k){
      if (k.l.mark !== 'ref') return k.cx;
      var t = k.target; if (!t) return p.cx;
      var i = p.kids.indexOf(k), j = -1;
      p.kids.forEach(function(s, m){ if (s.l.mark !== 'ref' && holds(s, t)) j = m; });
      return i < j ? t.cx - NW / 2 + IN : t.cx + NW / 2 - IN;
    }
    (function centre(n){
      var r = real(n); if (!r.length) return;
      r.forEach(centre);
      var xs = n.kids.map(function(k){ return entry(n, k); });
      n.cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    })(root);
    var boxes = all.filter(function(n){ return n.el; }), maxD = 0;
    boxes.forEach(function(n){ if (n.d > maxD) maxD = n.d; });
    var rowH = [], zone = [], y = [0];
    for (var d = 0; d <= maxD; d++) {
      rowH[d] = 0; zone[d] = 0;
      boxes.forEach(function(n){ if (n.d === d) rowH[d] = Math.max(rowH[d], n.el.offsetHeight); });
      all.forEach(function(n){ if (n.lab && n.parent && n.parent.d === d) zone[d] = Math.max(zone[d], n.lab.offsetHeight); });
      if (d) y[d] = y[d - 1] + rowH[d - 1] + BUS + zone[d - 1] + 2 * LG;
    }
    var H = y[maxD] + rowH[maxD], W = x0 - HG, svg = '';
    function ln(a, b, c, e){ return '<line x1="' + a + '" y1="' + b + '" x2="' + c + '" y2="' + e + '"/>'; }
    boxes.forEach(function(n){ n.el.style.left = (n.cx - NW / 2) + 'px'; n.el.style.top = y[n.d] + 'px'; });
    all.forEach(function(p){
      if (!p.el || !p.kids.length) return;
      var bus = y[p.d] + rowH[p.d] + BUS, xs = p.kids.map(function(k){ return entry(p, k); });
      var lo = Math.min.apply(null, xs.concat(p.cx)), hi = Math.max.apply(null, xs.concat(p.cx));
      svg += ln(p.cx, y[p.d] + p.el.offsetHeight, p.cx, bus);
      if (hi - lo > 0.5) svg += ln(lo, bus, hi, bus);
      p.kids.forEach(function(k, i){
        var t = k.l.mark === 'ref' ? k.target : k; if (!t) return;
        var top = y[t.d], x = xs[i];
        svg += ln(x, bus, x, top);
        if (k.lab) { k.lab.style.left = (x - k.lab.offsetWidth / 2) + 'px'; k.lab.style.top = ((bus + top) / 2 - k.lab.offsetHeight / 2) + 'px'; }
      });
    });
    fl.style.width = W + 'px'; fl.style.height = H + 'px';
    var sv = fl.firstChild; sv.setAttribute('width', W); sv.setAttribute('height', H); sv.innerHTML = svg;
    return {w:W, h:H};
  }

  // steps in one column that lead to the same two or more steps, under the same labels, meet first: their lines
  // join at a junction (a step of no size), and one line from it divides to those steps, as a fan of lines out
  // of one step would (Jonan 2026-11-25, mesothelioma: three first-line steps each drew two lines to maintenance
  // and to second line, as two near uprights and a line looping round maintenance). The steps it leads to then
  // sit beside the steps before them, not in a branch below. The model is left as it is: each render starts
  // again from the lines as written. Lines merge only when they are of one kind as well: a step whose line is a
  // join: (its own branch) never shares a junction with a step whose line to the same step is a next:
  function merged(list){
    var by = {}, col = {};
    list.forEach(function(n){ n.next0 = n.next0 || n.next; n.next = n.next0.map(function(e){ return {to:e.to, label:e.label, join:e.join, at:e.at}; }); by[n.label] = n; });
    function c(n){
      if (col[n.label] === undefined) { col[n.label] = 0; list.forEach(function(p){ if (p.next.some(function(e){ return e.to === n.label; })) col[n.label] = Math.max(col[n.label], c(p) + 1); }); }
      return col[n.label];
    }
    var sets = {}, out = list.slice();
    list.forEach(function(n){
      if (n.next.length < 2) return;
      var key = c(n) + '\u0001' + n.next.map(function(e){ return e.to + '\u0002' + e.label + '\u0002' + (e.join ? 'j' : 'n'); }).sort().join('\u0001');
      (sets[key] = sets[key] || []).push(n);
    });
    Object.keys(sets).forEach(function(key, k){
      var src = sets[key];
      if (src.length < 2) return;
      var j = {label:'\u0000junction ' + k, junction:true, lines:[], children:[], depth:1,
        next:src[0].next.map(function(e){ return {to:e.to, label:e.label, join:false, at:e.at}; })};
      src.forEach(function(n){ n.next = [{to:j.label, label:'', join:false}]; });
      out.splice(out.indexOf(src[src.length - 1]) + 1, 0, j);
    });
    return out;
  }
  function render(host, model, opts){
    opts = opts || {};
    var O = window.oncosOutline;
    SRC = model.sources || {}; SCALE = model.scale || []; SHOW_GRADES = !!opts.grades;
    host.innerHTML = '<div class="om-idx"></div><div class="om-view" tabindex="0" aria-label="Board map"><div class="om-world om-sheet"><svg class="om-wires" aria-hidden="true"></svg></div></div>';
    var idx = host.firstChild, view = idx.nextSibling, world = view.firstChild, wires = world.firstChild;
    var nodes = [], leaves = [], maxDepth = 0;
    O.walk(model.tree, function(n){ nodes.push(n); if (n.depth > maxDepth) maxDepth = n.depth; });

    function add(cls, html, w){
      var el = document.createElement('div');
      el.className = 'blk ' + cls; el.innerHTML = html;
      if (w) el.style.width = w + 'px';
      world.appendChild(el); return el;
    }
    // every text block, with the width it takes at n columns; a block with a grid keeps one column
    var blocks = [];
    function sized(el, ls, set){
      var b = {el: el, grid: hasGrid(ls), set: set, n: 1, h1: 0, maxG: 0};
      b.width = function(n){ return b.grid ? widthFor(ls, STEP_W) + (n - 1) * (COL_W + COL_GAP) : colsWidth(n); };
      var box = el.querySelector('.cols');
      var grpEls = box ? Array.prototype.slice.call(box.children) : [];
      var grpHs = [], curKey = '';
      function put(n){ b.n = n; var w = b.width(n); el.style.width = w + 'px'; set(w); }
      function spanH(a, z){
        var s = 0;
        for (var i = a; i < z; i++) s += (grpHs[i] || 0);
        return s + Math.max(0, z - a - 1) * 14;
      }
      function bestPart(n){
        var G = grpEls.length;
        if (n <= 1 || G <= 1) return {h: spanH(0, G), cuts: [0, G]};
        if (n >= G) {
          var cs = []; for (var i = 0; i <= G; i++) cs.push(i);
          return {h: b.maxG, cuts: cs};
        }
        var dp = [], prev = [];
        for (var k = 0; k <= n; k++) { dp[k] = []; prev[k] = []; }
        for (var i = 1; i <= G; i++) dp[1][i] = spanH(0, i);
        for (var k = 2; k <= n; k++) {
          for (var i = k; i <= G; i++) {
            var best = Infinity, bj = k - 1;
            for (var j = k - 1; j < i; j++) {
              var cand = Math.max(dp[k - 1][j], spanH(j, i));
              if (cand < best) { best = cand; bj = j; }
            }
            dp[k][i] = best; prev[k][i] = bj;
          }
        }
        var cuts = new Array(n + 1);
        cuts[n] = G; cuts[0] = 0;
        for (var k = n, cur = G; k > 1; k--) { cur = prev[k][cur]; cuts[k - 1] = cur; }
        return {h: dp[n][G], cuts: cuts};
      }
      function partStats(part){
        var n = part.cuts.length - 1, hs = [], minH = Infinity, sumH = 0;
        for (var c = 0; c < n; c++) {
          var h = spanH(part.cuts[c], part.cuts[c + 1]);
          hs.push(h); if (h < minH) minH = h; sumH += h;
        }
        return {hs: hs, minH: minH, maxH: part.h, fill: part.h > 0 ? sumH / (n * part.h) : 1};
      }
      function pack(n, cuts){
        if (!box) return;
        var key = n + ':' + cuts.join(',');
        if (key === curKey) return;
        curKey = key;
        box.style.setProperty('--cols', n);
        var frag = document.createDocumentFragment();
        for (var c = 0; c < n; c++) {
          var col = document.createElement('div');
          col.className = 'col';
          for (var i = cuts[c]; i < cuts[c + 1]; i++) col.appendChild(grpEls[i]);
          frag.appendChild(col);
        }
        box.innerHTML = '';
        box.appendChild(frag);
      }
      // a block takes k explicit columns only when every column gets at least one whole main point (.grp),
      // each additional column genuinely shortens the box (>=12% and >=32px over k-1), no tiny caveat sits
      // stranded alone beside a tall column, and overall column fill stays >=58%
      b.cols = function(n){
        el.classList.remove('one');
        // a block with a grid widens as a whole while each step makes it at least a seventh shorter
        if (b.grid) {
          put(1); var k = 1, h = el.offsetHeight;
          while (k < n) { put(k + 1); var h2 = el.offsetHeight; if (h2 > 0.85 * h) break; k++; h = h2; }
          put(k); return;
        }
        if (!box) { put(1); return; }
        var cap = Math.min(Math.max(1, n), b.groups);
        var parts = [null, bestPart(1)];
        for (var k = 2; k <= cap; k++) parts[k] = bestPart(k);
        var chosen = 1;
        for (var k = 2; k <= cap; k++) {
          var minC = (!course && b.groups >= k) ? k * 55 : k * 80;
          if (!b.band && b.c1 < minC) break;
          var pPrev = parts[k - 1], pCur = parts[k];
          // never add a column that saves <12% or <32px over k-1 columns
          if (pCur.h > pPrev.h * 0.88 || pPrev.h - pCur.h < 32) continue;
          var st = partStats(pCur);
          // never strand a tiny 1-2 line caveat alone beside a tall column
          if (st.minH < 75 && st.minH < 0.30 * st.maxH) continue;
          // require solid overall column fill (<=42% empty area)
          if (st.fill < 0.58) continue;
          chosen = k;
        }
        pack(chosen, parts[chosen].cuts);
        put(chosen);
      };
      // a band can instead give each numbered option or ※ group a column of its own, tops aligned
      // (Jonan 2026-11-11: no option spilling under another, no lone ※ column)
      b.groups = grpEls.length;
      b.split = function(){
        el.classList.add('one');
        var cs = []; for (var i = 0; i <= grpEls.length; i++) cs.push(i);
        pack(grpEls.length, cs);
        put(b.groups);
      };
      b.measure1 = function(){
        curKey = '';
        pack(1, [0, grpEls.length]);
        put(1);
        b.h1 = el.offsetHeight; b.c1 = box ? box.offsetHeight : 0; b.maxG = 0; b.minG = Infinity; b.canMergePair = false;
        grpHs = grpEls.map(function(g){
          var h = g.offsetHeight;
          if (h > b.maxG) b.maxG = h;
          if (h < b.minG) b.minG = h;
          return h;
        });
        for (var gi = 0; gi < grpHs.length - 1; gi++) if (grpHs[gi] + 14 + grpHs[gi + 1] <= b.maxG) b.canMergePair = true;
        if (!grpHs.length) b.minG = 0;
      };
      b.measure1(); blocks.push(b); return b;
    }
    var course = !!model.tree.course, steps = course ? model.tree.children : null, elabs = [];
    var plabs = {};   // labels on panel next: lines, made once and moved on each layout
    if (course) {
      steps = merged(steps);
      nodes = steps;
      steps.forEach(function(n){
        if (n.junction) { n.el = add('jn', ''); n.hd = n.el; n.w = 0; return; }
        n.el = add('step' + brc(n), '<div class="box lbl hd"><span>' + keep(n.label) + '</span></div>' + colsHtml(n.lines));
        n.hd = n.el.firstChild;
        sized(n.el, n.lines, function(w){ n.w = w; n.natW = w; }).step = n;
      });
      // join: lines to one step with one label carry that label once, on their shared line
      var joinLab = {};
      steps.forEach(function(n){ n.next.forEach(function(e){
        if (!e.label) return;
        // a step whose lines out all carry one label shows it once, on the stem before the lines divide
        if (!e.join && n.next.some(function(o){ return o !== e && !o.join && o.label === e.label; })) {
          e.shared = true;
          if (n.next.filter(function(o){ return !o.join && o.label === e.label; })[0] !== e) return;
        }
        if (e.join) { var key = e.to + '|' + e.label; if (joinLab[key]) { joinLab[key].push(e); return; } joinLab[key] = [e]; e.joins = joinLab[key]; }
        e.el = add('elab', keep(e.label));
      }); });
    } else nodes.forEach(function(n){
      n.el = add('box lbl' + (n.depth ? '' : ' root') + brc(n), keep(n.label));
      if (n.lines.length) { n.leaf = add('leaf' + brc(n), colsHtml(n.lines)); sized(n.leaf, n.lines, function(w){ n.leafW = w; }); leaves.push(n); }
    });
    // no title block: the map opens on the flowsheet itself (Jonan 2026-11-11, "remove the title altogether"),
    // and no colour key either: the risk grid names its rows (Jonan 2026-11-11, "I also don't need this")
    var tblk = null;
    var flows = [];
    var bands = model.bands.map(function(b){
      if (b.flow) return flowBand(b);
      var el = add('band', '<h2>' + esc(b.title) + '</h2>' + colsHtml(b.lines));
      sized(el, b.lines, function(w){ el.w = w; }).band = true; return el;
    });
    // a flow band: its chart is drawn once at its own size, and the band is never narrower than the chart; the
    // band's other lines run in columns under it
    function flowBand(b){
      var fls = b.lines.filter(function(l){ return l.kind === 'flow'; }), rest = b.lines.filter(function(l){ return l.kind !== 'flow'; });
      var el = add('band flowband', '<h2>' + esc(b.title) + '</h2><div class="flow"><svg class="om-flow-wires" aria-hidden="true"></svg></div>' + (rest.length ? colsHtml(rest) : ''));
      var fl = el.querySelector('.flow'), fw = drawFlow(fl, fls).w + PAD + 1;
      // drawn again before each layout, once the web font has loaded and the boxes have their final heights
      flows.push(function(){ fw = drawFlow(fl, fls).w + PAD + 1; });
      var sb = sized(el, rest, function(w){ el.w = w; });
      sb.band = true; sb.flow = true; sb.full = true;
      sb.width = function(n){ return Math.max(fw, colsWidth(n)); };
      sb.cols(1); sb.c1 = el.querySelector('.cols') ? el.querySelector('.cols').offsetHeight : 0;
      return el;
    }
    var panels = model.panels.map(function(p){
      // a table panel whose first header cell is the panel's name carries no title above the table, so its top
      // lines up with the boxes beside it (Jonan 2026-11-14, IGCCCG table on the germ cell map)
      var g0 = p.lines.filter(function(l){ return l.kind === 'grid'; })[0], bare = !!g0 && g0.cells[0] === p.title;
      p.el = add('panel' + (hasGrid(p.lines) ? ' open' : '') + (bare ? ' bare' : '') + brc(p), (bare ? '' : '<h2>' + esc(p.title) + '</h2>') + colsHtml(p.lines));
      sized(p.el, p.lines, function(w){ p.w = w; }).panel = true;
      return p;
    });

    var W = 0, H = 0;
    // precompute course graph predecessors and longest-path columns once for all 34 course maps
    if (course) {
      var byInit = {};
      steps.forEach(function(n){ byInit[n.label] = n; n.preds = []; n.col = null; });
      steps.forEach(function(n){ n.next.forEach(function(e){ e.node = byInit[e.to]; if (e.node) e.node.preds.push(n); }); });
      steps.forEach(function colFn(n){
        if (n.col === null) {
          n.col = 0;
          n.preds.forEach(function(p){ n.col = Math.max(n.col, colFn(p) + 1); });
        }
        return n.col;
      });
    }
    var board = course;
    function layoutOnce(trial){
      if (course) layoutCourse(); else layoutTree();
      finish(trial);
    }
    // the map is laid out to show as large as it can on a PC screen: a 1920 x 1080 screen leaves a map area of
    // about SCREEN_W x SCREEN_H beside the site's sidebar (16:9 in full screen). Each block takes the number of
    // columns that makes it about r times as tall as it is wide; of a range of r, the layout whose whole map
    // fits that area at the largest scale is kept, which brings most maps near 0.55 height to width
    // read from the faces: document.fonts.status still says loading for a moment after the last one is in
    function fontsComing(){
      var on = false;
      if (document.fonts && document.fonts.forEach) document.fonts.forEach(function(f){ if (f.status === 'loading') on = true; });
      return on;
    }
    function layout(){
      // from a clean sheet, so a second layout comes out as a first one would: the last size of the map and the
      // last places of its blocks and line labels would count in the first trial layout
      world.style.width = world.style.height = '';
      Array.prototype.forEach.call(world.querySelectorAll('.blk'), function(el){ el.style.left = el.style.top = ''; });
      flows.forEach(function(f){ f(); });
      blocks.forEach(function(b){ b.measure1(); });
      var maxC = course && steps.reduce(function(m, n){ return Math.max(m, n.col); }, 0) <= 2 ? 5 : COL_MAX;
      function applyNs(ns, trial){
        // bands (and course bottom panels) start at 1 column and widen to fill the step span
        blocks.forEach(function(b, i){ b.cols(b.band || (course && b.panel) ? 1 : ns[i]); });
        layoutOnce(trial);
        return Math.min(SCREEN_W / W, SCREEN_H / H);
      }
      // the shape chosen is kept for the page's life, under the map and the height of each block at one column, so
      // opening the map again lays it out once. A shape found while a font is still on its way is not kept: the
      // heights can already be right while a few characters still take another font's width
      var key = opts.id + ':' + (document.documentElement.getAttribute('data-style') || '') + ':' + blocks.map(function(b){ return b.h1 + '/' + b.c1; }).join(',');
      var best = opts.id ? SHAPES[key] : null;
      // a line label's width is held to the map's own: after the search the map has a size, and a kept shape needs one too
      if (best) applyNs(best.ns, true);
      else {
        var bestNs = null, bestFit = -1;
        // 1. Seed from a global aspect-ratio sweep
        for (var r = 0.05; r < 4; r *= 1.5) {
          var ns0 = blocks.map(function(b){ return b.band || (board && b.panel) ? 1 : Math.max(1, Math.min(maxC, Math.round(Math.sqrt(b.h1 / (r * b.width(1)))))); });
          var fit0 = applyNs(ns0, true);
          if (fit0 > bestFit + 1e-4) { bestFit = fit0; bestNs = blocks.map(function(b){ return b.n; }); }
        }
        // 2. Per-column and per-box refinement on course/board maps:
        //    - fill narrower tall boxes up to their column's already-paid width (zero width cost)
        //    - when width-limited, narrow non-bottleneck wide columns; when height-limited, widen the tallest column
        if (course && bestNs) {
          var sblks = blocks.map(function(b, i){ return {b: b, i: i}; }).filter(function(x){ return x.b.step; });
          function colStats(){
            var cs = [];
            sblks.forEach(function(x){
              var c = x.b.step.col;
              if (!cs[c]) cs[c] = {c: c, w: 0, h: 0, items: []};
              cs[c].w = Math.max(cs[c].w, x.b.step.natW || x.b.step.w);
              cs[c].h += x.b.el.offsetHeight;
              cs[c].items.push(x);
            });
            cs.forEach(function(col){ if (col) col.h += 48 * (col.items.length - 1); });
            return cs.filter(Boolean);
          }
          function nextN(b, cur, cap){
            var k, hit = 0;
            for (k = cur + 1; k <= cap; k++) {
              b.cols(k);
              if (b.n > cur) { hit = b.n; break; }
            }
            b.cols(cur);
            return hit;
          }
          function fillCols(ns){
            applyNs(ns, true);
            var cs = colStats(), trial = ns.slice(), changed = false;
            cs.forEach(function(col){
              col.items.forEach(function(x){
                var cur = x.b.n, bestK = cur;
                for (var k = cur + 1; k <= maxC; k++) {
                  if (x.b.width(k) > col.w) break;
                  x.b.cols(k);
                  if (x.b.n > bestK) bestK = x.b.n;
                }
                if (bestK > cur) { trial[x.i] = bestK; changed = true; }
                x.b.cols(cur);
              });
            });
            if (!changed) return false;
            var f = applyNs(trial, true);
            if (f >= bestFit - 1e-4) { bestFit = Math.max(bestFit, f); bestNs = blocks.map(function(b){ return b.n; }); return true; }
            return false;
          }
          fillCols(bestNs);
          for (var iter = 0; iter < 18; iter++) {
            applyNs(bestNs, true);
            var cs = colStats(), cands = [];
            if (SCREEN_W / W <= SCREEN_H / H) {
              // width-limited: try narrowing the widest boxes in each column that exceeds 1 column
              cs.forEach(function(col){
                if (col.w <= STEP_W + 40) return;
                var ns2 = bestNs.slice(), moved = [], ok = false;
                col.items.forEach(function(x){
                  var nw = x.b.step.natW || x.b.step.w;
                  if (nw >= col.w - 40 && bestNs[x.i] > 1) { ns2[x.i] = bestNs[x.i] - 1; moved.push(x); ok = true; }
                });
                if (ok) cands.push({ns: ns2, moved: moved, narrow: true});
              });
            } else {
              // height-limited: try widening the tallest boxes in the top 2 tallest columns
              var tallCols = cs.slice().sort(function(a, z){ return z.h - a.h; }).slice(0, 2);
              tallCols.forEach(function(col){
                var sorted = col.items.slice().sort(function(a, z){ return z.b.el.offsetHeight - a.b.el.offsetHeight; });
                var top = sorted.map(function(x){ return {x: x, nx: nextN(x.b, bestNs[x.i], maxC)}; }).filter(function(o){ return o.nx > 0; });
                if (!top.length) return;
                var nsA = bestNs.slice(); nsA[top[0].x.i] = top[0].nx;
                cands.push({ns: nsA, moved: [top[0].x], narrow: false});
                if (top.length > 1) {
                  var nsB = bestNs.slice(), limH = top[0].x.b.el.offsetHeight * 0.65, mv = [];
                  top.forEach(function(o){ if (o.x.b.el.offsetHeight >= limH) { nsB[o.x.i] = o.nx; mv.push(o.x); } });
                  if (mv.length > 1) cands.push({ns: nsB, moved: mv, narrow: false});
                }
              });
            }
            var winNs = null, winFit = bestFit + 1e-3;
            cands.forEach(function(cd){
              var f = applyNs(cd.ns, true);
              if (f <= winFit) return;
              // when narrowing a column, avoid creating overly tall skinny pillars
              if (cd.narrow && cd.moved.some(function(x){ return x.b.el.offsetHeight / x.b.el.offsetWidth > 1.85; })) return;
              winFit = f; winNs = blocks.map(function(b){ return b.n; });
            });
            if (!winNs) break;
            bestFit = winFit; bestNs = winNs;
            fillCols(bestNs);
          }
          fillCols(bestNs);
          // Rebalance oversized fork branches and extreme skinny single-column towers
          // without sacrificing more than 15% cumulative fit zoom.
          var origFit = bestFit;
          for (var rb = 0; rb < 4; rb++) {
            applyNs(bestNs, true);
            var curH = H, cs = colStats(), rebalanced = false;
            for (var ci = 0; ci < cs.length; ci++) {
              var col = cs[ci];
              if (col.items.length < 2) continue;
              var sorted = col.items.slice().sort(function(a, z){ return z.b.el.offsetHeight - a.b.el.offsetHeight; });
              var tallest = sorted[0], shortest = sorted[sorted.length - 1];
              var maxH = tallest.b.el.offsetHeight, minH = shortest.b.el.offsetHeight;
              if (maxH >= 850 && maxH >= 1.8 * minH) {
                var nx = nextN(tallest.b, bestNs[tallest.i], maxC);
                if (nx > 0) {
                  var trial = bestNs.slice(); trial[tallest.i] = nx;
                  var f = applyNs(trial, true);
                  var newMaxH = tallest.b.el.offsetHeight;
                  if (newMaxH <= maxH * 0.80 && H <= curH + 4 && f >= origFit * 0.85) {
                    bestNs = blocks.map(function(b){ return b.n; }); bestFit = f;
                    fillCols(bestNs); rebalanced = true; break;
                  }
                }
              }
            }
            if (!rebalanced) break;
          }
          for (var wb = 0; wb < 4; wb++) {
            applyNs(bestNs, true);
            var curH = H, cs = colStats(), widened = false;
            for (var ci = 0; ci < cs.length; ci++) {
              var col = cs[ci];
              if (col.items.length !== 1) continue;
              var x = col.items[0];
              var h0 = x.b.el.offsetHeight, w0 = x.b.el.offsetWidth;
              if (h0 / w0 > 1.80) {
                var nx = nextN(x.b, bestNs[x.i], maxC);
                if (nx > 0) {
                  var trial = bestNs.slice(); trial[x.i] = nx;
                  var f = applyNs(trial, true);
                  if (x.b.el.offsetHeight <= h0 * 0.65 && H <= curH + 4 && f >= origFit * 0.85) {
                    bestNs = blocks.map(function(b){ return b.n; }); bestFit = f;
                    fillCols(bestNs); widened = true; break;
                  }
                }
              }
            }
            if (!widened) break;
          }
        } else if (!course && bestNs) {
          function treeCols(){
            var byLeft = {};
            blocks.forEach(function(b, i){
              if (b.band) return;
              var lx = Math.round(b.el.offsetLeft / 20) * 20;
              (byLeft[lx] = byLeft[lx] || []).push({b: b, i: i});
            });
            return Object.keys(byLeft).map(function(lx){
              var items = byLeft[lx];
              return {
                lx: +lx,
                w: items.reduce(function(m, x){ return Math.max(m, x.b.el.offsetWidth); }, 0),
                h: items.reduce(function(s, x){ return s + x.b.el.offsetHeight; }, 0),
                items: items
              };
            }).sort(function(a, b){ return a.lx - b.lx; });
          }
          function treeFill(ns){
            applyNs(ns, true);
            var cs = treeCols(), trial = ns.slice(), changed = false;
            cs.forEach(function(col){
              col.items.forEach(function(x){
                var cur = x.b.n, bestK = cur;
                for (var k = cur + 1; k <= maxC; k++) {
                  if (x.b.width(k) > col.w) break;
                  x.b.cols(k);
                  if (x.b.n > bestK) bestK = x.b.n;
                }
                if (bestK > cur) { trial[x.i] = bestK; changed = true; }
                x.b.cols(cur);
              });
            });
            if (!changed) return false;
            var ft = applyNs(trial, true);
            if (ft >= bestFit - 1e-4) { bestFit = Math.max(bestFit, ft); bestNs = blocks.map(function(b){ return b.n; }); return true; }
            return false;
          }
          treeFill(bestNs);
          for (var titer = 0; titer < 16; titer++) {
            applyNs(bestNs, true);
            var tcs = treeCols(), tcands = [];
            if (SCREEN_W / W <= SCREEN_H / H) {
              // width-limited: try narrowing the widest boxes in each multi-column group
              tcs.forEach(function(col){
                if (col.w <= STEP_W + 40) return;
                var ns2 = bestNs.slice(), moved = [], ok = false;
                col.items.forEach(function(x){
                  if (x.b.el.offsetWidth >= col.w - 40 && bestNs[x.i] > 1) { ns2[x.i] = bestNs[x.i] - 1; moved.push(x); ok = true; }
                });
                if (ok) tcands.push({ns: ns2, moved: moved, narrow: true});
              });
            } else {
              // height-limited: try widening the tallest box(es) in each column
              tcs.forEach(function(col){
                var sorted = col.items.slice().sort(function(a, b){ return b.b.el.offsetHeight - a.b.el.offsetHeight; });
                var top = sorted.map(function(x){
                  var cur = bestNs[x.i], hit = 0;
                  for (var k = cur + 1; k <= maxC; k++) { x.b.cols(k); if (x.b.n > cur) { hit = x.b.n; break; } }
                  x.b.cols(cur);
                  return {x: x, nx: hit};
                }).filter(function(o){ return o.nx > 0; });
                if (!top.length) return;
                var nsA = bestNs.slice(); nsA[top[0].x.i] = top[0].nx;
                tcands.push({ns: nsA, moved: [top[0].x], narrow: false});
              });
            }
            var twinNs = null, twinFit = bestFit + 1e-3;
            tcands.forEach(function(cd){
              var f = applyNs(cd.ns, true);
              if (f <= twinFit) return;
              if (cd.narrow && cd.moved.some(function(x){ return x.b.el.offsetHeight / x.b.el.offsetWidth > 1.85; })) return;
              twinFit = f; twinNs = blocks.map(function(b){ return b.n; });
            });
            if (!twinNs) break;
            bestFit = twinFit; bestNs = twinNs;
            treeFill(bestNs);
          }
          treeFill(bestNs);
          // trim over-wide non-bottleneck columns (e.g. a convergence column with spare vertical room)
          // whenever narrowing reduces total width W without increasing total height H
          for (var witer = 0; witer < 8; witer++) {
            applyNs(bestNs, true);
            var curW = W, curH = H, wcs = treeCols(), trimmed = false;
            wcs.forEach(function(col){
              if (trimmed || col.w <= STEP_W + 40) return;
              var ns3 = bestNs.slice(), moved = [], ok = false;
              col.items.forEach(function(x){
                if (x.b.el.offsetWidth >= col.w - 40 && bestNs[x.i] > 1) { ns3[x.i] = bestNs[x.i] - 1; moved.push(x); ok = true; }
              });
              if (!ok) return;
              applyNs(ns3, true);
              if (W < curW - 20 && H <= curH + 4 && !moved.some(function(x){ return x.b.el.offsetHeight / x.b.el.offsetWidth > 1.65; })) {
                bestNs = blocks.map(function(b){ return b.n; });
                bestFit = Math.min(SCREEN_W / W, SCREEN_H / H);
                trimmed = true;
              }
            });
            if (!trimmed) break;
          }
          treeFill(bestNs);
        }
        best = {ns: bestNs, fit: bestFit};
        if (opts.id && !fontsComing()) SHAPES[key] = best;
      }
      applyNs(best.ns);
    }
    var svg = '';

    function bandsRow(span, split){
      if (tblk) { tblk.style.left = M + 'px'; tblk.style.top = M + 'px'; }
      var bx = M, bandH = 0, top = M + (tblk ? tblk.offsetHeight + 28 : 0);
      // the bands share one row; while the row is narrower than the map below it, the tallest band takes
      // another column, so the bands come out about the same depth and fill the width
      if (span && bands.length) {
        var bb = blocks.filter(function(b){ return bands.indexOf(b.el) >= 0; });
        var rowW = function(){ return bb.reduce(function(t, b){ return t + b.width(b.n); }, 0) + 40 * (bb.length - 1); };
        bb.forEach(function(b){
          b.full = !!b.flow;
          if (b.flow && b.groups > 1) {
            var fitCols = Math.max(1, Math.min(COL_MAX, Math.floor((b.width(1) - PAD + COL_GAP) / (COL_W + COL_GAP))));
            if (fitCols > 1) b.cols(fitCols);
          }
        });
        // on a board, first every band with two to four genuinely balanced groups takes one column per group,
        // tallest first, while the row fits; uneven bands fall through to density-checked b.cols() below
        if (split) bb.filter(function(b){ return !b.grid && !b.flow && b.groups > 1 && b.groups <= COL_MAX && b.maxG > 0 && !b.canMergePair && b.minG >= 0.40 * b.maxG && !(b.minG < 75 && b.minG < 0.30 * b.maxG); })
          .sort(function(x, y){ return y.el.offsetHeight - x.el.offsetHeight; })
          .forEach(function(b){ if (rowW() + (b.groups - b.n) * (COL_W + COL_GAP) <= span) { b.split(); b.full = true; } });
        for (var guard = 0; guard < 24; guard++) {
          var tall = bb.filter(function(b){ return !b.flow && !b.full && b.n < COL_MAX; }).sort(function(x, y){ return y.el.offsetHeight - x.el.offsetHeight; })[0];
          if (!tall) break;
          var was = tall.n, grew = false;
          for (var k = was + 1; k <= COL_MAX; k++) {
            if (rowW() + tall.width(k) - tall.width(was) > span) break;
            tall.cols(k);
            if (tall.n > was) { grew = true; break; }
          }
          if (!grew) { tall.cols(was); tall.full = true; }
        }
      }
      var totalBandW = bands.length ? bb.reduce(function(t, b){ return t + b.el.w; }, 0) + 40 * (bands.length - 1) : 0;
      if (span && totalBandW < span) bx = M + Math.round((span - totalBandW) / 2);
      bands.forEach(function(el){ el.style.left = bx + 'px'; el.style.top = top + 'px'; bx += el.w + 40; bandH = Math.max(bandH, el.offsetHeight); });
      return {x:bx, w:totalBandW, top:top + (bands.length ? bandH + 56 : 0)};
    }


    /* Unified symmetrical left-to-right layered layout for all course: maps (including join:, skip edges,
       junctions, and parallel tracks):
       - uniform column widths: every non-junction step in a column shares colW[c], so left and right edges align
         and horizontal connectors have equal lengths
       - Pool Adjacent Violators (PAV) projection pushes colliding steps apart symmetrically in both directions
       - bidirectional symmetry relaxation alternates forward (parent/pred midpoint) and backward (child midpoint)
         sweeps while keeping independent clinical tracks separated by TG and skip-edge corridors clear
       - single lines run straight; forks and joins center on the exact midpoint of their branches
       - top bands and bottom panels center horizontally across the map span */
    function layoutCourse(){
      svg = '';
      var BG = 152, SG = 48, TG = 88, LG = 12, SKIP_GAP = 88;
      var by = {}, cols = [];
      steps.forEach(function(n, k){
        by[n.label] = n; n.k = k; n.preds = []; n.col = null;
        if (!n.junction) {
          n.w = n.natW || n.w;
          n.el.style.width = n.w + 'px';
          n.hd.style.minHeight = '';
          n.el.style.minHeight = '';
        }
      });
      steps.forEach(function(n){ n.next.forEach(function(e){ e.node = by[e.to]; if (e.node) e.node.preds.push(n); }); });
      function assignCol(n){
        if (n.col === null) {
          n.col = 0;
          n.preds.forEach(function(p){ n.col = Math.max(n.col, assignCol(p) + 1); });
        }
        return n.col;
      }
      steps.forEach(assignCol);
      steps.forEach(function(n){ (cols[n.col] = cols[n.col] || []).push(n); });

      // assign weakly-connected track IDs ignoring join: edges so independent tracks keep TG separation
      var trackId = 0;
      steps.forEach(function(n){ n.track = -1; });
      steps.forEach(function(n){
        if (n.track >= 0) return;
        (function mark(m){
          if (m.track >= 0) return;
          m.track = trackId;
          m.next.forEach(function(e){ if (!e.join && e.node) mark(e.node); });
          m.preds.forEach(function(p){ if (!p.next.some(function(e){ return e.node === m && e.join; })) mark(p); });
        })(n);
        trackId++;
      });

      // widen any step whose unbreakable content spills past its edge, then apply uniform width per column
      steps.forEach(function(n){
        if (n.junction) { n.w = 0; return; }
        var over = n.el.scrollWidth - n.el.clientWidth;
        if (over > 0) { n.w += over + 4; n.el.style.width = n.w + 'px'; }
      });
      var colW = cols.map(function(list){
        if (!list) return 0;
        var ws = list.filter(function(n){ return !n.junction; }).map(function(n){ return n.w; });
        return ws.length ? Math.max.apply(null, ws) : 0;
      });
      cols.forEach(function(list, c){
        if (!list) return;
        list.forEach(function(n){
          if (!n.junction) { n.w = colW[c]; n.el.style.width = colW[c] + 'px'; }
        });
      });

      function hgt(n){ return n.junction ? 0 : n.el.offsetHeight; }
      // midpoint matching render-check.cjs: odd -> middle branch, even -> midpoint of outer branches
      function midOf(ys){
        if (!ys.length) return 0;
        var s = ys.slice().sort(function(a, z){ return a - z; });
        return s.length % 2 ? s[s.length >> 1] : (s[0] + s[s.length - 1]) / 2;
      }

      // count distinct fans per gap so multi-fan lane offsets never squeeze labels
      var numCols = cols.length;
      var fanSets = [];
      for (var fi = 0; fi < numCols; fi++) fanSets.push([]);
      steps.forEach(function(n){ n.next.forEach(function(e){
        if (!e.node) return;
        var gc = n.next.length > 1 ? n.col : e.node.col - 1;
        var key = n.next.length > 1 ? n : e.node;
        if (fanSets[gc] && fanSets[gc].indexOf(key) < 0) fanSets[gc].push(key);
      }); });

      // gapL / gapR: half-gaps around the upright rule, widened on the label's side
      var gapL = [], gapR = [];
      for (var gi = 0; gi < numCols; gi++) {
        var jLeft = cols[gi] && cols[gi].every(function(n){ return n.junction; });
        var jRight = cols[gi + 1] && cols[gi + 1].every(function(n){ return n.junction; });
        gapL.push(jLeft ? STUB : BG / 2);
        gapR.push(jRight ? STUB : BG / 2);
      }
      steps.forEach(function(n){ n.next.forEach(function(e){
        if (!e.el || !e.node) return;
        var t = e.node, gc = n.next.length > 1 ? n.col : t.col - 1;
        if (gc < 0 || gc >= numCols) return;
        var fanPad = Math.max(0, fanSets[gc].length - 1) * LG / 2;
        var need = e.el.offsetWidth + 56 + fanPad;
        if (t.preds.length < 2 && !e.shared) gapR[gc] = Math.max(gapR[gc], need);
        else gapL[gc] = Math.max(gapL[gc], need);
      }); });
      var gapW = [];
      for (var gwi = 0; gwi < numCols; gwi++) gapW.push(gapL[gwi] + gapR[gwi]);
      var colX = [M];
      for (var ci = 0; ci < numCols; ci++) colX[ci + 1] = colX[ci] + (colW[ci] || 0) + gapW[ci];
      var spanW = numCols ? (colX[numCols] - gapW[numCols - 1] - M) : 0;

      // center bands above the map; if bands are wider than the step span, center the steps under the bands
      var b = bandsRow(spanW, true);
      if (b.w > spanW) {
        var xShift = Math.round((b.w - spanW) / 2);
        for (var xi = 0; xi < colX.length; xi++) colX[xi] += xShift;
        spanW = b.w;
      }

      // Pool Adjacent Violators (isotonic regression) for symmetric minimum-displacement non-overlap
      function projectColumn(list, targets, gaps){
        var m = list.length;
        if (!m) return;
        if (m === 1) { list[0].cy = targets[0]; list[0].y = list[0].cy - hgt(list[0]) / 2; return; }
        var off = [0];
        for (var i = 1; i < m; i++) {
          off[i] = off[i - 1] + hgt(list[i - 1]) / 2 + gaps[i - 1] + hgt(list[i]) / 2;
        }
        // blocks: { sum, count } representing pooled mean of (targets[i] - off[i])
        var blks = [];
        for (var i = 0; i < m; i++) {
          blks.push({ sum: targets[i] - off[i], count: 1 });
          while (blks.length >= 2) {
            var B = blks[blks.length - 1], A = blks[blks.length - 2];
            if (A.sum / A.count > B.sum / B.count) {
              A.sum += B.sum; A.count += B.count; blks.pop();
            } else break;
          }
        }
        var idx = 0;
        for (var bi = 0; bi < blks.length; bi++) {
          var v = blks[bi].sum / blks[bi].count;
          for (var c = 0; c < blks[bi].count; c++, idx++) {
            list[idx].cy = v + off[idx];
            list[idx].y = list[idx].cy - hgt(list[idx]) / 2;
          }
        }
      }

      // preserve authored order in col 0, and sort later columns by predecessor barycenter so parallel chains never swap
      cols.forEach(function(list, c){
        if (!list) return;
        if (c === 0) {
          list.sort(function(a, z){ return a.k - z.k; });
          return;
        }
        var predPos = {};
        for (var pc = 0; pc < c; pc++) {
          (cols[pc] || []).forEach(function(p, idx){
            var frac = (cols[pc].length > 1) ? (idx / (cols[pc].length - 1)) : 0.5;
            predPos[p.label] = frac;
          });
        }
        list.sort(function(a, z){
          var ba = a.preds.length ? a.preds.reduce(function(s, p){ return s + (predPos[p.label] ?? 0.5); }, 0) / a.preds.length : 0.5;
          var bz = z.preds.length ? z.preds.reduce(function(s, p){ return s + (predPos[p.label] ?? 0.5); }, 0) / z.preds.length : 0.5;
          if (Math.abs(ba - bz) > 1e-4) return ba - bz;
          return a.k - z.k;
        });
      });

      // identify skip edges and classify corridor placement in each intermediate column
      var skipEdges = [];
      steps.forEach(function(n){ n.next.forEach(function(e){
        if (e.node && e.node.col > n.col + 1) skipEdges.push({ from: n, to: e.node, e: e });
      }); });
      // track-order rank: min node index k of each track
      var trackOrder = {};
      steps.forEach(function(n){
        if (trackOrder[n.track] === undefined || n.k < trackOrder[n.track]) trackOrder[n.track] = n.k;
      });
      // compute natural gap array for a column (TG between distinct tracks, SG within a track)
      function colBaseGaps(list){
        var gs = [];
        for (var i = 0; i < list.length - 1; i++) {
          var isTrackBreak = list[i].track !== list[i + 1].track && !list[i].junction && !list[i + 1].junction;
          gs.push(isTrackBreak ? TG : SG);
        }
        return gs;
      }

      // corridor specs per intermediate column: { splitIdx, edge } where splitIdx is 0 (above all), list.length (below all), or 1..len-1 (between splitIdx-1 and splitIdx)
      var colCorridors = cols.map(function(){ return []; });
      skipEdges.forEach(function(sk){
        var u = sk.from, v = sk.to;
        for (var c = u.col + 1; c < v.col; c++) {
          var list = cols[c];
          if (!list || !list.length) continue;
          // classify each node in col c relative to u: same-track ancestors/descendants vs strictly above/below
          var uRank = trackOrder[u.track];
          var allBelow = list.every(function(m){ return m.track !== u.track && trackOrder[m.track] > uRank; });
          var allAbove = list.every(function(m){ return m.track !== u.track && trackOrder[m.track] < uRank; });
          var splitIdx;
          if (allBelow) {
            splitIdx = 0;
          } else if (allAbove) {
            splitIdx = list.length;
          } else {
            // compare u's position among its column or branch order to split list[c] cleanly
            var uIdx = (cols[u.col] || []).indexOf(u);
            var uPeers = (cols[u.col] || []).filter(function(p){ return p.track === u.track; });
            var sameTrackAbove = list.every(function(m){ return m.k < u.k; });
            if (u.track !== v.track) {
              // e.g. SCLC After surgery (track 0) -> Recurrent (track 0/1) passing Limited after CRT
              var pos = 0;
              for (var i = 0; i < list.length; i++) {
                if (list[i].k < u.k && trackOrder[list[i].track] <= uRank) pos = i + 1;
              }
              splitIdx = pos;
            } else if (list.length === 1) {
              // single node in intermediate column (e.g. mesothelioma Maintenance): place corridor below it
              splitIdx = 1;
            } else if (u.next.length === 1) {
              // single-output skip edge: place corridor on the side matching u's index in its column
              var uPosInCol = uPeers.indexOf(u);
              if (uPosInCol === 0 && list.every(function(m){ return m.k > u.k; })) splitIdx = 0;
              else if (uPosInCol === uPeers.length - 1 && list.every(function(m){ return m.k < u.k; })) splitIdx = list.length;
              else {
                // pick split index closest to u's fractional position
                var frac = uIdx / Math.max(1, (cols[u.col] || []).length - 1);
                splitIdx = Math.max(1, Math.min(list.length - 1, Math.round(frac * list.length)));
              }
            } else {
              // branching node (e.g. advanced-colon Second line -> After oxaliplatin, or mesothelioma junction):
              // split col c into two height-balanced halves so the skip line runs cleanly through the middle
              var bestK = 1, bestDiff = Infinity;
              for (var k = 1; k < list.length; k++) {
                var uh = list.slice(0, k).reduce(function(s, m){ return s + hgt(m); }, 0);
                var lh = list.slice(k).reduce(function(s, m){ return s + hgt(m); }, 0);
                if (Math.abs(uh - lh) < bestDiff) { bestDiff = Math.abs(uh - lh); bestK = k; }
              }
              splitIdx = bestK;
            }
          }
          // widen gap for internal splits (1 .. len-1) so skip wire has breathing room
          colCorridors[c].push({ splitIdx: splitIdx, sk: sk });
        }
      });

      // compute effective gap list for each column, including skip-edge corridor gaps
      var colGaps = cols.map(function(list, c){
        if (!list) return [];
        var gs = colBaseGaps(list);
        colCorridors[c].forEach(function(cc){
          if (cc.splitIdx > 0 && cc.splitIdx < list.length) {
            gs[cc.splitIdx - 1] = Math.max(gs[cc.splitIdx - 1], SKIP_GAP);
          }
        });
        return gs;
      });

      // initial symmetric packing centered around y = 0
      cols.forEach(function(list, c){
        if (!list || !list.length) return;
        var gs = colGaps[c];
        var total = list.reduce(function(s, n){ return s + hgt(n); }, 0) + gs.reduce(function(s, g){ return s + g; }, 0);
        var y = -total / 2;
        list.forEach(function(n, i){
          n.y = y; n.cy = y + hgt(n) / 2;
          y += hgt(n) + (i < gs.length ? gs[i] : 0);
        });
      });

      // if a skip-edge corridor splits fan [i, j) in column c, return its corridor midpoint
      // relative to rel[0] so the skip wire passes cleanly through the gap instead of a box
      function splitCorridorMid(c, i, j, fan, rel, gs){
        var cc = colCorridors[c].filter(function(x){ return x.splitIdx > i && x.splitIdx < j; })[0];
        if (!cc) return null;
        var s = cc.splitIdx - i;
        return rel[s - 1] + hgt(fan[s - 1]) / 2 + gs[s - 1] / 2;
      }

      // helper: compute exact target centers for a column from predecessors (forward sweep)
      function forwardTargets(c){
        var list = cols[c];
        var targets = list.map(function(n){ return n.cy; });
        var i = 0;
        while (i < list.length) {
          var n = list[i];
          var p0 = n.preds.length === 1 ? n.preds[0] : null;
          if (p0) {
            // group contiguous nodes sharing the exact same single parent into one symmetric fan
            var j = i + 1;
            while (j < list.length && list[j].preds.length === 1 && list[j].preds[0] === p0) j++;
            if (j - i > 1) {
              var fan = list.slice(i, j);
              var gs = colGaps[c].slice(i, j - 1);
              var rel = [0];
              for (var k = 1; k < fan.length; k++) {
                rel[k] = rel[k - 1] + hgt(fan[k - 1]) / 2 + gs[k - 1] + hgt(fan[k]) / 2;
              }
              var splitMid = splitCorridorMid(c, i, j, fan, rel, gs);
              var fanMid = splitMid !== null ? splitMid : midOf(rel);
              for (var k = 0; k < fan.length; k++) targets[i + k] = p0.cy + (rel[k] - fanMid);
            } else {
              targets[i] = p0.cy;
            }
            i = j;
          } else {
            if (n.preds.length > 0) {
              targets[i] = midOf(n.preds.map(function(p){ return p.cy; }));
            }
            i++;
          }
        }
        return targets;
      }

      // helper: compute exact target centers for a column from outgoing branches (backward sweep)
      function backwardTargets(c){
        var list = cols[c];
        var targets = list.map(function(n){ return n.cy; });
        function outInfo(n){
          var nonJoin = n.next.filter(function(e){ return !e.join && e.node; });
          var outs = nonJoin.length ? nonJoin : n.next.filter(function(e){ return e.node; });
          return { outs: outs, hasNonJoin: nonJoin.length > 0 };
        }
        var i = 0;
        while (i < list.length) {
          var n = list[i];
          var oi = outInfo(n);
          // diamond / shared-parent (or rootless) converging fan: group contiguous branches
          // feeding the exact same target so midOf(branch centers) stays centred on the join/parent
          if (oi.outs.length === 1 && oi.hasNonJoin && oi.outs[0].node.preds.length > 1) {
            var t0 = oi.outs[0].node;
            var j = i + 1;
            while (j < list.length) {
              var oj = outInfo(list[j]);
              if (oj.outs.length === 1 && oj.hasNonJoin && oj.outs[0].node === t0) j++;
              else break;
            }
            if (j - i > 1) {
              var fan = list.slice(i, j);
              var p0 = fan[0].preds.length === 1 ? fan[0].preds[0] : null;
              var sharedPred = p0 && fan.every(function(m){ return m.preds.length === 1 && m.preds[0] === p0; });
              var allRoots = fan.every(function(m){ return m.preds.length === 0; });
              if (sharedPred || allRoots) {
                var gs = colGaps[c].slice(i, j - 1);
                var rel = [0];
                for (var k = 1; k < fan.length; k++) {
                  rel[k] = rel[k - 1] + hgt(fan[k - 1]) / 2 + gs[k - 1] + hgt(fan[k]) / 2;
                }
                var splitMid = splitCorridorMid(c, i, j, fan, rel, gs);
                var fanMid = splitMid !== null ? splitMid : midOf(rel);
                var anchor = splitMid !== null ? (sharedPred ? p0.cy : t0.cy) : (sharedPred ? (0.5 * p0.cy + 0.5 * t0.cy) : t0.cy);
                for (var k = 0; k < fan.length; k++) targets[i + k] = anchor + (rel[k] - fanMid);
                i = j;
                continue;
              }
            }
          }
          if (!oi.outs.length) {
            targets[i] = n.cy;
          } else {
            var downY = midOf(oi.outs.map(function(e){ return e.node.cy; }));
            if (n.col === 0 || oi.outs.length > 1) {
              targets[i] = downY;
            } else if (n.preds.length === 1 && n.preds[0].next.length === 1 && !oi.hasNonJoin) {
              // e.g. SCLC After surgery / Limited stage after CRT: keep 1-to-1 incoming line straight
              targets[i] = n.preds[0].cy;
            } else if (oi.outs[0].node.preds.length > 1) {
              // individual branch feeding a multi-parent join: do not pull toward the join centre
              targets[i] = (n.preds.length === 1 && n.preds[0].next.length === 1) ? n.preds[0].cy : n.cy;
            } else if (n.preds.length === 1 && n.preds[0].next.length > 1) {
              // branch of a diverging fork with a 1-to-1 outgoing edge: never pull toward its fork parent
              targets[i] = downY;
            } else if (n.preds.length >= 1) {
              var upY = midOf(n.preds.map(function(p){ return p.cy; }));
              targets[i] = 0.5 * upY + 0.5 * downY;
            } else {
              targets[i] = downY;
            }
          }
          i++;
        }
        return targets;
      }

      // bidirectional symmetry relaxation
      for (var iter = 0; iter < 24; iter++) {
        // 1. Forward sweep (cols 1 .. C-1): center children/fans/joins on predecessors
        for (var c = 1; c < numCols; c++) {
          if (!cols[c] || !cols[c].length) continue;
          projectColumn(cols[c], forwardTargets(c), colGaps[c]);
        }
        // 2. Backward sweep (cols C-2 .. 0): center parents on their outgoing branches
        for (var c = numCols - 2; c >= 0; c--) {
          if (!cols[c] || !cols[c].length) continue;
          projectColumn(cols[c], backwardTargets(c), colGaps[c]);
        }
        // 3. Enforce skip-edge corridor clearance in every intermediate column
        for (var si = 0; si < skipEdges.length; si++) {
          var sk = skipEdges[si], u = sk.from, v = sk.to;
          var skipY = u.cy;
          for (var c = u.col + 1; c < v.col; c++) {
            var list = cols[c];
            if (!list || !list.length) continue;
            var cc = colCorridors[c].filter(function(x){ return x.sk === sk; })[0];
            if (!cc) continue;
            var targets = list.map(function(n){ return n.cy; });
            var nudged = false;
            var clearPad = 42;
            for (var i = 0; i < list.length; i++) {
              var top = list[i].cy - hgt(list[i]) / 2;
              var bot = list[i].cy + hgt(list[i]) / 2;
              if (i < cc.splitIdx && bot > skipY - clearPad) {
                targets[i] = skipY - clearPad - hgt(list[i]) / 2;
                nudged = true;
              } else if (i >= cc.splitIdx && top < skipY + clearPad) {
                targets[i] = skipY + clearPad + hgt(list[i]) / 2;
                nudged = true;
              }
            }
            if (nudged) projectColumn(list, targets, colGaps[c]);
          }
        }
      }

      // post-relaxation exactness:
      // 1) bidirectional snap of 1-to-1 edges so single lines never bend
      // 2) anti-kink snap for odd-count / multi-branch forks & joins so no branch sits in the (0.5, 42) px kink zone
      function clampMoveInCol(c, k, dy){
        var list = cols[c], n = list[k];
        var up = list[k - 1], dn = list[k + 1];
        var gapUp = k > 0 ? colGaps[c][k - 1] : 0;
        var gapDn = k < list.length - 1 ? colGaps[c][k] : 0;
        if (dy > 0 && dn) dy = Math.min(dy, (dn.cy - hgt(dn) / 2) - gapDn - (n.cy + hgt(n) / 2));
        if (dy < 0 && up) dy = Math.max(dy, (up.cy + hgt(up) / 2) + gapUp - (n.cy - hgt(n) / 2));
        return dy;
      }
      for (var pass = 0; pass < 8; pass++) {
        // anti-kink snap: align stem with any branch within (0.5, 42) px (e.g. middle branch of 3-way fork/join)
        for (var c = 0; c < numCols; c++) {
          var list = cols[c];
          if (!list) continue;
          list.forEach(function(n, k){
            // converging join into n
            if (n.preds.length >= 2) {
              var nearP = n.preds.filter(function(p){ var d = Math.abs(p.cy - n.cy); return d > 0.5 && d < 42; })
                .sort(function(a, b){ return Math.abs(a.cy - n.cy) - Math.abs(b.cy - n.cy); })[0];
              if (nearP) {
                var want = nearP.cy - n.cy;
                var cdy = clampMoveInCol(c, k, want);
                if (Math.abs(cdy - want) < 0.5) { n.cy += cdy; n.y = n.cy - hgt(n) / 2; }
              }
            }
            // diverging fork out of n
            if (n.next.length >= 2) {
              var nearE = n.next.filter(function(e){ if (!e.node) return false; var d = Math.abs(e.node.cy - n.cy); return d > 0.5 && d < 42; })
                .sort(function(a, b){ return Math.abs(a.node.cy - n.cy) - Math.abs(b.node.cy - n.cy); })[0];
              if (nearE) {
                var wantE = nearE.node.cy - n.cy;
                var cdyE = clampMoveInCol(c, k, wantE);
                var pr = (n.preds.length === 1 && n.preds[0].next.length === 1) ? n.preds[0] : null;
                var canPred = !pr;
                if (pr) {
                  var pc = pr.col, pk = (cols[pc] || []).indexOf(pr);
                  if (pk >= 0 && Math.abs(clampMoveInCol(pc, pk, wantE) - wantE) < 0.5) canPred = true;
                }
                if (Math.abs(cdyE - wantE) < 0.5 && canPred) {
                  n.cy += cdyE; n.y = n.cy - hgt(n) / 2;
                  if (pr) { pr.cy += cdyE; pr.y = pr.cy - hgt(pr) / 2; }
                } else {
                  // fallback: shift the downstream single-parent fan by -wantE so nearE aligns exactly with n.cy
                  var kids = n.next.map(function(e){ return e.node; }).filter(Boolean);
                  var kc = c + 1, klist = cols[kc];
                  if (klist && kids.every(function(kid){ return kid.col === kc && kid.preds.length === 1; })) {
                    var kTargets = klist.map(function(x){ return kids.indexOf(x) >= 0 ? x.cy - wantE : x.cy; });
                    projectColumn(klist, kTargets, colGaps[kc]);
                  }
                }
              }
            }
          });
        }
        // forward 1-to-1 snap (with PAV fallback if a neighbor blocks the direct move)
        for (var c = 1; c < numCols; c++) {
          var list = cols[c];
          if (!list) continue;
          var wantTargets = list.map(function(n){ return n.cy; });
          var needP = false;
          list.forEach(function(t, k){
            if (t.preds.length !== 1 || t.preds[0].next.length !== 1) return;
            var dy = t.preds[0].cy - t.cy;
            if (Math.abs(dy) <= 0.5) return;
            var cdy = clampMoveInCol(c, k, dy);
            if (Math.abs(cdy - dy) < 0.5) { t.cy += cdy; t.y = t.cy - hgt(t) / 2; wantTargets[k] = t.cy; }
            else { wantTargets[k] = t.preds[0].cy; needP = true; }
          });
          if (needP) projectColumn(list, wantTargets, colGaps[c]);
        }
        // backward 1-to-1 snap (pulls parent to meet child when child is pinned by a skip corridor or fan)
        for (var c = numCols - 2; c >= 0; c--) {
          var list = cols[c];
          if (!list) continue;
          var wantB = list.map(function(n){ return n.cy; });
          var needB = false;
          list.forEach(function(p, k){
            if (p.next.length !== 1 || !p.next[0].node || p.next[0].node.preds.length !== 1) return;
            var dy = p.next[0].node.cy - p.cy;
            if (Math.abs(dy) <= 0.5) return;
            var cdy = clampMoveInCol(c, k, dy);
            if (Math.abs(cdy - dy) < 0.5) { p.cy += cdy; p.y = p.cy - hgt(p) / 2; wantB[k] = p.cy; }
            else { wantB[k] = p.next[0].node.cy; needB = true; }
          });
          if (needB) projectColumn(list, wantB, colGaps[c]);
        }
      }

      // lift all steps so the topmost step sits at b.top
      var minY = Infinity;
      steps.forEach(function(n){ minY = Math.min(minY, n.y); });
      var lift = isFinite(minY) ? (b.top - minY) : 0;
      steps.forEach(function(n){
        n.y += lift; n.cy += lift;
        n.x = colX[n.col];
        n.el.style.left = n.x + 'px';
        n.el.style.top = n.y + 'px';
      });

      // wire routing: shared uprights per fan, non-overlapping lanes LG apart
      steps.forEach(function(n){
        n.next.forEach(function(e){ e.ya = n.cy; e.from = n; });
      });
      steps.forEach(function(t){
        steps.forEach(function(n){
          n.next.forEach(function(e){
            if (e.node === t) e.yb = t.cy;
          });
        });
      });

      // snap small kinks (< 14 px) straight where both box edges allow
      steps.forEach(function(n){ n.next.forEach(function(e){
        var t = e.node;
        if (!t || Math.abs(e.yb - e.ya) >= 14 || Math.abs(e.yb - e.ya) < 0.5) return;
        var y = t.preds.length < 2 ? e.ya : n.next.length < 2 ? e.yb : null;
        if (y === null) return;
        if (!n.junction && (y < n.y + 20 || y > n.y + hgt(n) - 20)) return;
        if (!t.junction && (y < t.y + 20 || y > t.y + hgt(t) - 20)) return;
        e.ya = e.yb = y;
      }); });

      var gapEdges = [];
      for (var gei = 0; gei < numCols; gei++) gapEdges.push([]);
      steps.forEach(function(n){ n.next.forEach(function(e){
        if (!e.node) return;
        var gc = n.next.length > 1 ? n.col : e.node.col - 1;
        if (gc >= 0 && gc < numCols) gapEdges[gc].push(e);
      }); });

      cols.forEach(function(list, c){
        var es = gapEdges[c];
        if (!es || !es.length) return;
        var mid = colX[c] + (colW[c] || 0) + gapL[c];
        var fans = [];
        es.forEach(function(e){
          var key = e.from.next.length > 1 ? e.from : e.node;
          if (fans.indexOf(key) < 0) fans.push(key);
          e.fan = key;
        });
        var lanes = [];
        fans.forEach(function(f){
          var ys = [];
          es.forEach(function(e){ if (e.fan === f) ys.push(e.ya, e.yb); });
          f.lo = Math.min.apply(null, ys); f.hi = Math.max.apply(null, ys);
          if (f.hi - f.lo < 0.5) { f.lane = 0; return; }
          for (var k = 0; ; k++) {
            lanes[k] = lanes[k] || [];
            if (lanes[k].every(function(g){ return f.lo > g.hi + 20 || f.hi < g.lo - 20; })) {
              lanes[k].push(f); f.lane = k; break;
            }
          }
        });
        var laneCount = Math.max(1, lanes.length);
        es.forEach(function(e){ e.xm = mid + (e.fan.lane - (laneCount - 1) / 2) * LG; });
      });

      function elbow(x1, y1, xm, y2, x2){
        if (Math.abs(y2 - y1) < 0.5) return '<path d="M' + x1 + ' ' + y1 + ' H' + x2 + '"/>';
        var r = Math.min(10, Math.abs(y2 - y1) / 2, Math.max(0, xm - x1), Math.max(0, x2 - xm));
        var sy = y2 > y1 ? 1 : -1;
        if (r < 0.5) return '<path d="M' + x1 + ' ' + y1 + ' H' + xm + ' V' + y2 + ' H' + x2 + '"/>';
        return '<path d="M' + x1 + ' ' + y1 + ' H' + (xm - r) + '"/>' +
          '<path d="M' + (xm - r) + ' ' + y1 + ' Q' + xm + ' ' + y1 + ' ' + xm + ' ' + (y1 + sy * r) + '"/>' +
          '<path d="M' + xm + ' ' + (y1 + sy * r) + ' V' + (y2 - sy * r) + '"/>' +
          '<path d="M' + xm + ' ' + (y2 - sy * r) + ' Q' + xm + ' ' + y2 + ' ' + (xm + r) + ' ' + y2 + '"/>' +
          '<path d="M' + (xm + r) + ' ' + y2 + ' H' + x2 + '"/>';
      }

      // route all edges; if a skip edge would still cross a box, route around via a clean lane above/below
      steps.forEach(function(n){ n.next.forEach(function(e){
        var t = e.node;
        if (!t) return;
        var x1 = n.x + (n.junction ? 0 : n.w), x2 = t.x;
        svg += elbow(x1, e.ya, e.xm, e.yb, x2);
        if (e.el) {
          var w = e.el.offsetWidth, h = e.el.offsetHeight;
          var into = t.preds.length < 2 && !e.shared && !e.joins;
          if (e.shared) e.el.dataset.stop = e.xm; else delete e.el.dataset.stop;
          e.el.style.left = ((into ? e.xm + x2 : x1 + e.xm) / 2 - w / 2) + 'px';
          e.el.style.top = ((into ? e.yb : e.ya) - h / 2) + 'px';
        }
      }); });

      // centered bottom panels row
      var bottom = Math.max.apply(null, steps.filter(function(n){ return !n.junction; }).map(function(n){ return n.y + hgt(n); }));
      if (panels.length) {
        var pb = blocks.filter(function(b){ return b.panel; });
        var pRowW = function(){ return pb.reduce(function(t, b){ return t + b.width(b.n); }, 0) + 32 * (pb.length - 1); };
        pb.forEach(function(b){ b.pFull = false; });
        for (var pg = 0; pg < 24; pg++) {
          var pt = pb.filter(function(b){ return !b.pFull && b.n < COL_MAX; }).sort(function(x, y){ return y.el.offsetHeight - x.el.offsetHeight; })[0];
          if (!pt) break;
          var was = pt.n, grew = false;
          for (var k = was + 1; k <= COL_MAX; k++) {
            if (pRowW() + pt.width(k) - pt.width(was) > spanW) break;
            pt.cols(k);
            if (pt.n > was) { grew = true; break; }
          }
          if (!grew) { pt.cols(was); pt.pFull = true; }
        }
        var totalPW = pRowW();
        var px = M + Math.max(0, Math.round((spanW - totalPW) / 2));
        panels.forEach(function(p){
          p.el.style.width = p.w + 'px';
          p.el.style.left = px + 'px';
          p.el.style.top = (bottom + 64) + 'px';
          px += p.w + 32;
        });
      }
    }

    function finish(trial){
      W = 0; H = 0;
      Array.prototype.forEach.call(world.querySelectorAll('.blk'), function(el){
        W = Math.max(W, el.offsetLeft + el.offsetWidth); H = Math.max(H, el.offsetTop + el.offsetHeight);
      });
      W += M; H += M;
      world.style.width = W + 'px'; world.style.height = H + 'px';
      wires.setAttribute('width', W); wires.setAttribute('height', H);
      if (trial) return;
      wires.innerHTML = svg;
      centreLabels();
    }

    // straight runs of the lines as drawn: M, H, V and L commands of paths, and lines; a Q (a rounded corner)
    // only moves the pen, so a run ends where its corner starts to turn
    function wireSegs(){
      var segs = [], re = /<path[^>]* d="([^"]*)"|<line x1="([^"]*)" y1="([^"]*)" x2="([^"]*)" y2="([^"]*)"/g, m;
      function put(x1, y1, x2, y2){
        if (Math.abs(y1 - y2) < 0.5 && Math.abs(x1 - x2) > 0.5) segs.push({h:true, k:y1, a:Math.min(x1, x2), b:Math.max(x1, x2)});
        else if (Math.abs(x1 - x2) < 0.5 && Math.abs(y1 - y2) > 0.5) segs.push({h:false, k:x1, a:Math.min(y1, y2), b:Math.max(y1, y2)});
      }
      while ((m = re.exec(svg))) {
        if (m[2] !== undefined) { put(+m[2], +m[3], +m[4], +m[5]); continue; }
        if (/[CA]/.test(m[1])) continue;
        var x = 0, y = 0, c, cre = /([MHVLQ])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?(?:\s+(-?[\d.]+)\s+(-?[\d.]+))?/g;
        while ((c = cre.exec(m[1]))) {
          var v = +c[2];
          if (c[1] === 'M') { x = v; y = +c[3]; }
          else if (c[1] === 'H') { put(x, y, v, y); x = v; }
          else if (c[1] === 'V') { put(x, y, x, v); y = v; }
          else if (c[1] === 'L') { put(x, y, v, +c[3]); x = v; y = +c[3]; }
          else { x = +c[4]; y = +c[5]; }
        }
      }
      return segs;
    }

    // the visible run through a point on a line: collinear runs joined, cut at box edges and at
    // other lines meeting or crossing it
    function visibleRun(segs, boxes, h, k, pos){
      var on = segs.filter(function(s){ return s.h === h && Math.abs(s.k - k) < 0.5 && s.a - 0.5 <= pos && pos <= s.b + 0.5; });
      if (!on.length) return null;
      var a = Math.min.apply(null, on.map(function(s){ return s.a; })), z = Math.max.apply(null, on.map(function(s){ return s.b; })), grew = true;
      while (grew) { grew = false; segs.forEach(function(s){
        if (s.h === h && Math.abs(s.k - k) < 0.5 && s.a <= z + 0.5 && s.b >= a - 0.5 && (s.a < a - 0.5 || s.b > z + 0.5)) { a = Math.min(a, s.a); z = Math.max(z, s.b); grew = true; }
      }); }
      var lo = a, hi = z;
      function stop(v){ if (v < pos - 1 && v > lo) lo = v; if (v > pos + 1 && v < hi) hi = v; }
      boxes.forEach(function(r){ if (h ? (k >= r.t && k <= r.b) : (k >= r.l && k <= r.r)) { stop(h ? r.l : r.t); stop(h ? r.r : r.b); } });
      // an upright that crosses the run, or turns off it on a rounded corner (a T where lines divide), ends it
      segs.forEach(function(s){ if (s.h !== h && s.a <= k + 12 && s.b >= k - 12) stop(s.k); });
      return {a:lo, z:hi};
    }

    // every line label centred on the line as drawn, on both axes; a label set beside an upright
    // (a panel lane) is centred on the upright's run
    function centreLabels(){
      var segs = wireSegs(), labs = [], boxes = [];
      Array.prototype.forEach.call(world.querySelectorAll('.blk'), function(el){
        var r = {el:el, l:el.offsetLeft, t:el.offsetTop, r:el.offsetLeft + el.offsetWidth, b:el.offsetTop + el.offsetHeight};
        if (/\bjn\b/.test(el.className)) return;
        (/\belab\b/.test(el.className) ? labs : boxes).push(r);
      });
      labs.forEach(function(c){
        var w = c.r - c.l, hgt = c.b - c.t, cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2, run;
        var H = segs.filter(function(s){ return s.h && Math.abs(s.k - cy) <= 3 && s.a < cx && cx < s.b; });
        var V = segs.filter(function(s){ return !s.h && Math.abs(s.k - cx) <= 3 && s.a < cy && cy < s.b; });
        if (H.length) {
          run = visibleRun(segs, boxes, true, H[0].k, cx);
          c.el.style.left = ((run.a + run.z - w) / 2) + 'px'; c.el.style.top = (H[0].k - hgt / 2) + 'px';
        } else if (V.length) {
          run = visibleRun(segs, boxes, false, V[0].k, cy);
          c.el.style.left = (V[0].k - w / 2) + 'px'; c.el.style.top = ((run.a + run.z - hgt) / 2) + 'px';
        } else {
          var B = segs.filter(function(s){ return !s.h && s.k <= c.l && c.l - s.k <= 14 && s.a < cy && cy < s.b; });
          if (!B.length) return;
          run = visibleRun(segs, boxes, false, B[0].k, cy);
          c.el.style.top = ((run.a + run.z - hgt) / 2) + 'px';
        }
      });
    }

    function layoutTree(){
      // columns
      var colW = [], colX = [];
      nodes.forEach(function(n){ n.el.style.width = ''; n.w = n.el.offsetWidth; colW[n.depth] = Math.max(colW[n.depth] || 0, n.w); });
      colX[0] = M;
      for (var d = 1; d <= maxDepth; d++) colX[d] = colX[d - 1] + colW[d - 1] + GX;
      var textX = colX[maxDepth] + colW[maxDepth] + LEAF_GAP;
      nodes.forEach(function(n){ n.el.style.width = colW[n.depth] + 'px'; n.h = n.el.offsetHeight; n.x = colX[n.depth]; n.leafPanels = []; });

      // partition panels into: leaf-joined (1-to-1 downstream beside a leaf), branch-joined (braced beside a
      // branch), convergence panels (unjoined panels targeted by next:), and loose unjoined panels
      var byLabel = {}; nodes.forEach(function(n){ byLabel[n.label] = n; });
      var groups = [], col5Panels = [], col6Targets = {};
      panels.forEach(function(p){ (p.next || []).forEach(function(e){ col6Targets[e.to] = true; }); });
      nodes.forEach(function(n){
        var ps = panels.filter(function(p){ return p.join === n.label; });
        if (!ps.length) return;
        if (!n.children.length) { n.leafPanels = ps; col5Panels = col5Panels.concat(ps); }
        else { groups.push({n:n, ps:ps}); col5Panels = col5Panels.concat(ps); }
      });
      var col6 = panels.filter(function(p){ return !p.join && col6Targets[p.title]; });
      var loose = panels.filter(function(p){ return !p.join && !col6Targets[p.title]; });
      var holds = function(a, b){ var f = false; (function w(x){ if (x === b) f = true; x.children.forEach(w); })(a); return a !== b && f; };
      groups.forEach(function(g){ g.lvl = 0; });
      groups.forEach(function(g){ groups.forEach(function(h){ if (holds(g.n, h.n)) g.lvl = Math.max(g.lvl, h.lvl + 1); }); });
      var maxLvl = groups.reduce(function(m, g){ return Math.max(m, g.lvl); }, 0);

      // measure Col 5 -> Col 6 convergence labels upfront so the horizontal stem gives generous breathing room
      var convMaxLabW = 0;
      if (col6.length) {
        col5Panels.forEach(function(p){ (p.next || []).forEach(function(e){
          if (!e.label) return;
          if (!col6.some(function(q){ return q.title === e.to; })) return;
          var key = e.to + '|' + e.label, el = plabs[key] || (plabs[key] = add('elab', keep(e.label)));
          el.style.whiteSpace = 'nowrap'; el.style.maxWidth = 'none';
          convMaxLabW = Math.max(convMaxLabW, el.offsetWidth);
        }); });
      }

      // panels a little wider than on a course map, and the bands in one row above the tree, sharing its width
      var leafR = leaves.reduce(function(m, n){ return Math.max(m, n.leafW); }, 0);
      var braceX = textX + leafR + 40, BSTEP = 36;
      var panelX = groups.length ? (braceX + maxLvl * BSTEP + 132) : (textX + leafR + 84);
      var col5W = col5Panels.concat(loose).reduce(function(m, p){ return Math.max(m, p.w); }, 0);
      var col6W = col6.reduce(function(m, p){ return Math.max(m, p.w); }, 0);
      var stemW = Math.max(88, convMaxLabW + 56);
      var trunkBaseX = panelX + col5W + 56;
      var panelX2 = trunkBaseX + stemW;
      var spanR = col6.length ? (panelX2 + col6W) : (panelX + col5W);
      var b0 = bandsRow(spanR - M), bx = b0.x, treeTop = b0.top;

      // vertical extents, bottom up: up/down from the node's own centre (including any leaf-joined panels so each
      // leaf and its downstream progression box sit level with one another)
      (function ext(n){
        if (!n.children.length) {
          var lh = n.leaf ? n.leaf.offsetHeight : 0;
          var lph = n.leafPanels.length ? n.leafPanels.reduce(function(s, p){ return s + p.el.offsetHeight; }, 0) + 32 * (n.leafPanels.length - 1) : 0;
          // the text box is centred on its label, so the line enters it at its middle
          n.up = n.down = Math.max(n.h / 2, lh / 2, lph / 2); return;
        }
        n.children.forEach(ext);
        // each branch sits just below the one above it, so a tall branch leaves no gap between short ones
        var k = n.children, at = 0, top = Infinity, bot = -Infinity;
        k.forEach(function(c, i){ if (i) at += k[i - 1].down + c.up + GY; c.off = at; });
        // the node sits level with its middle branch, or halfway between its first and last branches (even count)
        var mi = (k.length - 1) / 2, pc = k.length % 2 ? k[mi].off : (k[0].off + k[k.length - 1].off) / 2;
        k.forEach(function(c){ c.off -= pc; top = Math.min(top, c.off - c.up); bot = Math.max(bot, c.off + c.down); });
        n.up = Math.max(n.h / 2, -top); n.down = Math.max(n.h / 2, bot);
      })(model.tree);
      // root sits symmetrically centred on its children (midpoint of outer branches)
      var root = model.tree;
      (function place(n, cy){
        n.cy = cy; n.y = cy - n.h / 2;
        n.el.style.left = n.x + 'px'; n.el.style.top = n.y + 'px';
        if (n.leaf) { n.leaf.style.left = textX + 'px'; n.leaf.style.top = (cy - n.leaf.offsetHeight / 2) + 'px'; }
        n.children.forEach(function(c){ place(c, cy + c.off); });
      })(root, treeTop + root.up);

      // wires: parent right edge to child left edge; a shallow leaf runs on to the text column
      svg = '';
      nodes.forEach(function(n){
        // square lines: across from the parent, down the gap, across to each child
        var px = n.x + colW[n.depth], gx = px + GX / 2;
        n.children.forEach(function(c){ svg += rpath([[px, n.cy], [gx, n.cy], [gx, c.cy], [c.x, c.cy]]); });
        if (n.leaf) svg += '<line x1="' + (n.x + colW[n.depth]) + '" y1="' + n.cy + '" x2="' + textX + '" y2="' + n.cy + '"/>';
      });

      // leaf-joined panels: 1-to-1 downstream progression box centred on its leaf, joined by a straight horizontal line
      var lastBottom = treeTop - 32;
      nodes.forEach(function(n){
        if (!n.leafPanels.length) return;
        var lx = n.leaf ? (textX + n.leafW) : (n.x + colW[n.depth]);
        if (n.leafPanels.length === 1) {
          var p = n.leafPanels[0];
          p.el.style.left = panelX + 'px';
          p.el.style.top = (n.cy - p.el.offsetHeight / 2) + 'px';
          lastBottom = Math.max(lastBottom, n.cy + p.el.offsetHeight / 2);
          svg += '<line x1="' + lx + '" y1="' + n.cy + '" x2="' + panelX + '" y2="' + n.cy + '"/>';
        } else {
          var gh = n.leafPanels.reduce(function(s, p){ return s + p.el.offsetHeight; }, 0) + 32 * (n.leafPanels.length - 1);
          var y = n.cy - gh / 2, fx = panelX - 58;
          n.leafPanels.forEach(function(p){
            p.el.style.left = panelX + 'px'; p.el.style.top = y + 'px';
            var hy = y + p.el.offsetHeight / 2;
            y += p.el.offsetHeight + 32;
            svg += rpath([[lx, n.cy], [fx, n.cy], [fx, hy], [panelX, hy]]);
          });
          lastBottom = Math.max(lastBottom, y - 32);
        }
      });

      // branch-joined panels: a brace over their node's span, and from its tip one line that forks into each panel
      // of the group. A group whose node holds another group's node sits one brace further right, so nested braces
      // never overlap (Jonan 2026-11-11, "why are there so many lines")
      groups.forEach(function(g){
        var y1 = g.n.cy - g.n.up, y2 = g.n.cy + g.n.down, mid = (y1 + y2) / 2, bx = braceX + g.lvl * BSTEP;
        // compute panel centres relative to y=0 so the fork's midpoint aligns with the brace tip
        var rel = 0, relC = g.ps.map(function(p){ var c = rel + p.el.offsetHeight / 2; rel += p.el.offsetHeight + 32; return c; });
        var relMid = relC.length % 2 ? relC[relC.length >> 1] : (relC[0] + relC[relC.length - 1]) / 2;
        var y = Math.max(lastBottom + 32, mid - relMid);
        var hys = g.ps.map(function(p){ p.el.style.left = panelX + 'px'; p.el.style.top = y + 'px'; var hy = y + p.el.offsetHeight / 2; y += p.el.offsetHeight + 32; return hy; });
        lastBottom = y - 32;
        svg += '<path d="' + bracePath(bx, y1, y2, 9) + '"/>';
        // tip to a fork in the gap before the panels, then across to each panel's title
        var fx = panelX - 60;
        hys.forEach(function(hy){ svg += rpath([[bx + 18, mid], [fx, mid], [fx, hy], [panelX, hy]]); });
      });
      loose.forEach(function(p){ p.el.style.left = panelX + 'px'; p.el.style.top = (lastBottom + 32) + 'px'; lastBottom += 32 + p.el.offsetHeight; });

      var hy = function(p){ return p.el.offsetTop + p.el.offsetHeight / 2; };

      // convergence panels (Column 6): unjoined panels fed by next: from Column 5, stacked cleanly to the right
      var col6Set = {}; col6.forEach(function(p){ col6Set[p.title] = p; });
      var handledEdges = {};
      if (col6.length) {
        var c6LastBot = treeTop - 48;
        col6.forEach(function(t, idx){
          var srcs = [];
          col5Panels.forEach(function(p){ (p.next || []).forEach(function(e){ if (e.to === t.title) srcs.push(p); }); });
          var h = t.el.offsetHeight;
          // check if the immediately preceding Col 6 panel links vertically down into this panel
          var prev = idx > 0 ? col6[idx - 1] : null;
          var vertEdge = prev && (prev.next || []).filter(function(e){ return e.to === t.title; })[0];
          var gap = 48;
          if (vertEdge) {
            var vLabH = 0;
            if (vertEdge.label) {
              var vk = t.title + '|' + vertEdge.label, vel = plabs[vk] || (plabs[vk] = add('elab', keep(vertEdge.label)));
              vel.style.whiteSpace = 'nowrap'; vel.style.maxWidth = 'none';
              vLabH = vel.offsetHeight;
            }
            gap = Math.max(96, vLabH + 64);
          }
          var minCy = c6LastBot + gap + h / 2, ty = minCy;
          if (srcs.length === 1) {
            ty = Math.max(minCy, hy(srcs[0]));
          } else if (srcs.length > 1) {
            var ys = srcs.map(hy).sort(function(a, b){ return a - b; });
            ty = ys.length % 2 ? ys[ys.length >> 1] : (ys[0] + ys[ys.length - 1]) / 2;
            if (ty < minCy) ty = minCy;
            // avoid a <40 px kink off the stem for any incoming branch
            for (var k = 0; k < ys.length; k++) {
              if (Math.abs(ys[k] - ty) > 0.5 && Math.abs(ys[k] - ty) < 42) {
                ty = ys[k] >= minCy ? ys[k] : Math.max(minCy, ys[k] + 44);
              }
            }
          }
          t.el.style.left = panelX2 + 'px';
          t.el.style.top = (ty - h / 2) + 'px';
          c6LastBot = ty + h / 2;
        });

        // Col 5 -> Col 6 shared trunks (entering Column 6 panels on their left edge)
        var convGroups = [];
        col5Panels.forEach(function(p){ (p.next || []).forEach(function(e){
          var t = col6Set[e.to];
          if (!t) return;
          handledEdges[p.title + '\u0001' + e.to + '\u0001' + e.label] = true;
          var cg = convGroups.filter(function(g){ return g.t === t && g.label === e.label; })[0];
          if (!cg) { cg = {t:t, label:e.label, src:[]}; convGroups.push(cg); }
          cg.src.push(p);
        }); });
        // assign trunk lanes so non-overlapping groups share one clean upright rule
        var trunkLanes = [];
        convGroups.forEach(function(cg){
          var ys = cg.src.map(hy).concat(hy(cg.t));
          cg.lo = Math.min.apply(null, ys); cg.hi = Math.max.apply(null, ys);
          for (var l = 0; ; l++) {
            trunkLanes[l] = trunkLanes[l] || [];
            if (trunkLanes[l].every(function(o){ return cg.lo > o.hi + 20 || cg.hi < o.lo - 20; })) {
              trunkLanes[l].push(cg); cg.lane = l; break;
            }
          }
        });
        // if multiple overlapping lanes exist, shift Column 6 right so the horizontal stem keeps full width
        if (trunkLanes.length > 1) {
          var shiftX = (trunkLanes.length - 1) * 40;
          panelX2 += shiftX;
          col6.forEach(function(t){ t.el.style.left = panelX2 + 'px'; });
        }
        convGroups.forEach(function(cg){
          var ty = hy(cg.t), gx = trunkBaseX + cg.lane * 40;
          cg.src.forEach(function(p){
            var py = hy(p), px = p.el.offsetLeft + p.el.offsetWidth;
            if (Math.abs(py - ty) < 0.5) svg += '<line x1="' + px + '" y1="' + ty + '" x2="' + panelX2 + '" y2="' + ty + '"/>';
            else svg += rpath([[px, py], [gx, py], [gx, ty], [panelX2, ty]]);
          });
          if (cg.label) {
            var key = cg.t.title + '|' + cg.label, el = plabs[key] || (plabs[key] = add('elab', keep(cg.label)));
            el.style.whiteSpace = 'nowrap'; el.style.maxWidth = 'none';
            el.style.left = ((gx + panelX2 - el.offsetWidth) / 2) + 'px';
            el.style.top = (ty - el.offsetHeight / 2) + 'px';
          }
        });

        // Col 6 -> adjacent Col 6 vertical wires (straight down from bottom edge to top edge)
        col6.forEach(function(p, idx){
          var t = col6[idx + 1];
          if (!t) return;
          (p.next || []).forEach(function(e){
            if (e.to !== t.title) return;
            handledEdges[p.title + '\u0001' + e.to + '\u0001' + e.label] = true;
            var vx = panelX2 + Math.min(p.el.offsetWidth, t.el.offsetWidth) / 2;
            var y1 = p.el.offsetTop + p.el.offsetHeight, y2 = t.el.offsetTop;
            svg += '<line x1="' + vx + '" y1="' + y1 + '" x2="' + vx + '" y2="' + y2 + '"/>';
            if (e.label) {
              var key = t.title + '|' + e.label, el = plabs[key] || (plabs[key] = add('elab', keep(e.label)));
              el.style.whiteSpace = 'nowrap'; el.style.maxWidth = 'none';
              el.style.left = (vx - el.offsetWidth / 2) + 'px';
              el.style.top = ((y1 + y2 - el.offsetHeight) / 2) + 'px';
            }
          });
        });
      }

      // remaining panel next: lines (e.g. same-column panel links): leave the right edge, run down beside the
      // rightmost column and enter the named panel's right edge
      var colR = panels.reduce(function(m, p){ return Math.max(m, p.el.offsetLeft + p.el.offsetWidth); }, 0), lanes = [];
      panels.forEach(function(p){ (p.next || []).forEach(function(e){
        if (handledEdges[p.title + '\u0001' + e.to + '\u0001' + e.label]) return;
        var t = panels.filter(function(q){ return q.title === e.to; })[0];
        if (!t) return;
        var L = lanes.filter(function(l){ return l.t === t && l.label === e.label; })[0];
        if (!L) { L = {t:t, label:e.label, src:[], x:colR + 60 + 40 * lanes.length}; lanes.push(L); }
        L.src.push(p);
      }); });
      lanes.forEach(function(L){
        var ty = hy(L.t), ys = L.src.map(hy), lo = Math.min.apply(null, ys.concat(ty)), hi = Math.max.apply(null, ys.concat(ty));
        var tx = L.t.el.offsetLeft + L.t.el.offsetWidth;
        L.src.forEach(function(p, i){ svg += rpath([[p.el.offsetLeft + p.el.offsetWidth, ys[i]], [L.x, ys[i]], [L.x, ty], [tx, ty]]); });
        if (L.label) {
          var key = L.t.title + '|' + L.label, el = plabs[key] || (plabs[key] = add('elab', keep(L.label)));
          el.style.whiteSpace = 'nowrap'; el.style.maxWidth = 'none';
          // the label sits on the upright, centred on its whole run
          el.style.left = (L.x - el.offsetWidth / 2) + 'px';
          el.style.top = ((lo + hi) / 2 - el.offsetHeight / 2) + 'px';
        }
      });

    }

    /* ---- pan and zoom ---- */
    var st = {s:1, x:0, y:0}, fitS = 1, saved = null;
    var vw = 0, vh = 0, viewLeft = 0, viewTop = 0, rectValid = false;
    try { saved = JSON.parse(sessionStorage.getItem('oncos-map-view-' + opts.id) || 'null'); } catch(e){}
    function invalidateRect(){ rectValid = false; }
    function ensureRect(){
      if (rectValid) return;
      var r = view.getBoundingClientRect();
      viewLeft = r.left; viewTop = r.top;
      if (!vw || !vh) { vw = view.clientWidth; vh = view.clientHeight; }
      rectValid = true;
    }
    function size(){
      var r = view.getBoundingClientRect();
      // full screen: the canvas runs to the foot of the window
      var h = document.documentElement.classList.contains('om-full') ? window.innerHeight - Math.max(0, r.top) :
        Math.max(360, window.innerHeight - Math.max(0, r.top) - 12);
      view.style.height = h + 'px';
      vw = view.clientWidth; vh = view.clientHeight;
      viewLeft = r.left; viewTop = r.top; rectValid = true;
      fitS = Math.min(vw / W, vh / H, 1);
    }
    function clamp(){
      st.s = Math.min(Math.max(st.s, fitS * 0.6), 2.5);
      var w = W * st.s, h = H * st.s, pad = 80;
      st.x = Math.min(Math.max(st.x, Math.min(0, vw - w) - pad), Math.max(0, vw - w) + pad);
      st.y = Math.min(Math.max(st.y, Math.min(0, vh - h) - pad), Math.max(0, vh - h) + pad);
    }
    // Keep .om-world on a persistent compositor layer so panning translates on the GPU with zero
    // forced layout, zero style recalcs, and zero layer teardown hitches. Only after a zoom change
    // settles do we briefly nudge Safari to re-rasterise text sharp at the new scale.
    var saveT = null, crispT = null, crispRaf = 0, rafId = 0;
    var lastScalePct = null, lastRasterScale = 1;
    function flush(){
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      clamp();
      world.style.transform = 'translate3d(' + st.x + 'px,' + st.y + 'px,0) scale(' + st.s + ')';
      var pct = Math.round(st.s * 100);
      if (pct !== lastScalePct) {
        lastScalePct = pct;
        if (opts && opts.onScale) opts.onScale(st.s);
      }
      if (Math.abs(st.s - lastRasterScale) > 0.02) {
        clearTimeout(crispT);
        crispT = setTimeout(function(){
          crispT = null;
          lastRasterScale = st.s; hair();
          world.style.willChange = 'auto';
          crispRaf = requestAnimationFrame(function(){ crispRaf = 0; world.style.willChange = ''; });
        }, 250);
      }
      if (!saveT) {
        saveT = setTimeout(function(){
          saveT = null;
          try { sessionStorage.setItem('oncos-map-view-' + opts.id, JSON.stringify(st)); } catch(e){}
        }, 250);
      }
    }
    function scheduleApply(){
      clamp();
      if (!rafId) rafId = requestAnimationFrame(flush);
    }
    // the thin outlines and lines of the minimalist style keep their width on the screen when the map is zoomed out
    var hairW = '';
    function hair(){
      var w = Math.max(1.25, 1.25 / st.s).toFixed(2) + 'px';
      if (w !== hairW) { hairW = w; world.style.setProperty('--om-hair', w); }
    }
    function apply(){ flush(); hair(); }
    function fit(){
      size();
      st.s = fitS; st.x = (vw - W * fitS) / 2; st.y = Math.max(0, (vh - H * fitS) / 2);
      apply();
    }
    function zoomAt(f, cx, cy, async){
      var s0 = st.s; st.s = s0 * f; clamp();
      var k = st.s / s0; st.x = cx - (cx - st.x) * k; st.y = cy - (cy - st.y) * k;
      if (async) scheduleApply(); else apply();
    }
    function local(e){ ensureRect(); return [e.clientX - viewLeft, e.clientY - viewTop]; }

    var trackpadUntil = 0, rectIdleT = null;
    view.addEventListener('wheel', function(e){
      e.preventDefault();
      var dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * vh : e.deltaY;
      var dx = e.deltaMode === 1 ? e.deltaX * 16 : e.deltaMode === 2 ? e.deltaX * vw : e.deltaX;
      clearTimeout(rectIdleT);
      rectIdleT = setTimeout(invalidateRect, 180);
      if (e.ctrlKey || e.metaKey) {
        var p = local(e);
        zoomAt(Math.exp(-dy * 0.01), p[0], p[1], true);
        return;
      }
      var now = e.timeStamp || Date.now();
      var isNotchedMouse = false;
      if (e.deltaMode === 1) {
        isNotchedMouse = true;
      } else if (now > trackpadUntil && dx === 0 && dy !== 0) {
        var ady = Math.abs(dy), wd = e.wheelDeltaY;
        if (ady >= 100 && (ady % 100 === 0 || ady % 120 === 0 || (wd && wd % 120 === 0))) {
          isNotchedMouse = true;
        }
      }
      if (isNotchedMouse) {
        var p2 = local(e);
        zoomAt(Math.exp(-dy * 0.0015), p2[0], p2[1], true);
      } else {
        trackpadUntil = now + 300;
        st.x -= dx; st.y -= dy;
        scheduleApply();
      }
    }, {passive:false});

    var pts = new Map(), moved = false, dragJustEnded = false, last = null, downOrigin = null;
    function dragSlop(type){ return type === 'mouse' ? 6 : 10; }
    view.addEventListener('pointerdown', function(e){
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (e.pointerType === 'mouse') pts.clear();
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 1) { moved = false; dragJustEnded = false; downOrigin = [e.clientX, e.clientY]; }
      else { moved = true; invalidateRect(); }
      last = null;
    });
    view.addEventListener('pointermove', function(e){
      if (!pts.has(e.pointerId)) return;
      if (e.pointerType === 'mouse' && (e.buttons & 1) === 0) { up(e); return; }
      var prev = pts.get(e.pointerId);
      if (pts.size === 1) {
        if (!moved) {
          var ox = downOrigin ? downOrigin[0] : prev[0], oy = downOrigin ? downOrigin[1] : prev[1];
          if (Math.hypot(e.clientX - ox, e.clientY - oy) < dragSlop(e.pointerType)) return;
          moved = true;
          try { view.setPointerCapture(e.pointerId); } catch(err){}
          view.classList.add('drag');
        }
        var dx = e.clientX - prev[0], dy = e.clientY - prev[1];
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        st.x += dx; st.y += dy; scheduleApply();
      } else if (pts.size === 2) {
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        moved = true;
        var v = Array.from(pts.values());
        ensureRect();
        var d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]);
        var cx = (v[0][0] + v[1][0]) / 2 - viewLeft, cy = (v[0][1] + v[1][1]) / 2 - viewTop;
        if (last && last.d > 0) { st.x += cx - last.cx; st.y += cy - last.cy; zoomAt(d / last.d, cx, cy, true); }
        last = {d:d, cx:cx, cy:cy};
      }
    });
    function up(e){
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      last = null;
      if (!pts.size) {
        downOrigin = null;
        view.classList.remove('drag');
        if (moved) {
          dragJustEnded = true;
          moved = false;
          setTimeout(function(){ dragJustEnded = false; }, 0);
        }
      }
    }
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    // only the view's own capture ending ends a drag: on touch, the browser first captures the finger to the
    // block under it, and handing that capture to the view fires lostpointercapture on the block, which bubbles here
    view.addEventListener('lostpointercapture', function(e){ if (e.target === view) up(e); });
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('scroll', invalidateRect, {passive:true});
    var ro = typeof ResizeObserver === 'function' ? new ResizeObserver(function(){
      vw = view.clientWidth; vh = view.clientHeight; rectValid = false;
      if (W && H) fitS = Math.min(vw / W, vh / H, 1);
    }) : null;
    if (ro) ro.observe(view);
    view.addEventListener('click', function(e){
      if (moved || dragJustEnded) { e.stopPropagation(); e.preventDefault(); moved = false; dragJustEnded = false; }
    }, true);
    view.addEventListener('keydown', function(e){
      if (e.target !== view) return;
      var c = [vw / 2, vh / 2], k = e.key;
      if (k === '+' || k === '=') zoomAt(1.25, c[0], c[1]);
      else if (k === '-') zoomAt(0.8, c[0], c[1]);
      else if (k === '0') fit();
      else if (k === 'ArrowLeft') { st.x += 60; apply(); }
      else if (k === 'ArrowRight') { st.x -= 60; apply(); }
      else if (k === 'ArrowUp') { st.y += 60; apply(); }
      else if (k === 'ArrowDown') { st.y -= 60; apply(); }
      else return;
      e.preventDefault();
    });

    // reading size: a course opens on its first step, a tree on its root and first branch; Fit shows the whole map
    var heads = course ? steps.filter(function(n){ return !n.junction; }) : [model.tree].concat(model.tree.children);
    function read(n){
      size();
      st.s = 1;
      st.x = 16 - n.x;
      st.y = course ? 16 - n.y : vh / 2 - (n.y + n.el.offsetHeight / 2);
      apply();
    }
    // phone: a row of the main headings above the canvas; a tap moves the map to that heading
    idx.innerHTML = heads.map(function(n, k){ return '<button type="button" data-k="' + k + '">' + esc(n.label) + '</button>'; }).join('');
    idx.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('button');
      if (!b) return;
      Array.prototype.forEach.call(idx.children, function(x){ x.classList.toggle('on', x === b); });
      read(heads[+b.dataset.k]);
    });
    // opening view of a tree: the root and its first branch together, at reading size (Jonan 2026-11-10);
    // on a phone the scale drops just enough for both to fit across, never below 0.75
    function open(){
      var r = model.tree, c = !course && r.children && r.children[0];
      if (!c) { read(heads[0]); return; }
      size();
      var x0 = Math.min(r.x, c.x), x1 = Math.max(r.x + r.el.offsetWidth, c.x + c.el.offsetWidth);
      var y0 = Math.min(r.y, c.y), y1 = Math.max(r.y + r.el.offsetHeight, c.y + c.el.offsetHeight);
      st.s = Math.max(0.75, Math.min(1, (vw - 32) / (x1 - x0)));
      st.x = 16 - x0 * st.s;
      st.y = 16 - y0 * st.s;
      apply();
    }
    function start(){
      layout(); size();
      if (saved && saved.s) { st = saved; saved = null; apply(); } else { open(); opened = JSON.stringify(st); }
      lastRasterScale = st.s;
    }
    var opened = null, destroyed = false, restyle = null, stale = false;
    // once the web font is in, steps change height: an untouched opening view is taken again from the new layout
    // A map out of sight has no heights to lay out by: it waits for the resize() that comes when it is shown.
    function relayout(){
      if (destroyed) return;
      stale = !world.offsetParent;
      if (stale) return;
      var s = JSON.stringify(st); layout(); size();
      if (s === opened) { open(); opened = JSON.stringify(st); } else { st = JSON.parse(s); apply(); }
      lastRasterScale = st.s;
    }
    function settle(){ if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout); }
    start(); settle();
    // the ruled form and the minimalist style set the map in different type, so a change of style lays it out
    // again: at once, which also asks for the other font, and once more when that font is in
    if (window.MutationObserver) {
      restyle = new MutationObserver(function(){ relayout(); settle(); });
      restyle.observe(document.documentElement, {attributes: true, attributeFilter: ['data-style']});
    }
    return {
      fit: fit,
      zoomIn: function(){ zoomAt(1.25, vw / 2, vh / 2); },
      zoomOut: function(){ zoomAt(0.8, vw / 2, vh / 2); },
      resetZoom: function(){ zoomAt(1 / st.s, vw / 2, vh / 2); },
      scale: function(){ return st.s; },
      resize: function(){ if (stale && world.offsetParent) { relayout(); settle(); } else { size(); apply(); } },
      // moves the map the least distance that brings el into the part of the canvas the caller can see
      // (a client rect, such as the canvas above an open trial card); a part smaller than el gets its top
      reveal: function(el, box){
        var v = view.getBoundingClientRect(), r = el.getBoundingClientRect(), m = 8;
        var t = Math.max(v.top, box ? box.top : -Infinity) + m, b = Math.min(v.bottom, box ? box.bottom : Infinity) - m;
        var l = Math.max(v.left, box ? box.left : -Infinity) + m, rt = Math.min(v.right, box ? box.right : Infinity) - m;
        var dx = 0, dy = 0;
        if (b - t < r.height) dy = t - r.top;
        else if (r.top < t || r.bottom > b) dy = (t + b - r.top - r.bottom) / 2;
        if (rt - l < r.width) dx = l - r.left;
        else if (r.left < l || r.right > rt) dx = (l + rt - r.left - r.right) / 2;
        if (!dx && !dy) return;
        st.x += dx; st.y += dy; apply();
      },
      world: world,
      destroy: function(){
        destroyed = true; if (restyle) restyle.disconnect();
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (crispRaf) { cancelAnimationFrame(crispRaf); crispRaf = 0; }
        clearTimeout(saveT); clearTimeout(crispT); clearTimeout(rectIdleT);
        window.removeEventListener('pointerup', up);
        window.removeEventListener('pointercancel', up);
        window.removeEventListener('scroll', invalidateRect);
        if (ro) ro.disconnect();
        host.innerHTML = '';
      }
    };
  }
  window.oncosCanvas = {render: render};
})();
