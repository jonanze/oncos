/* oncOS board maps: render check of the lines (Jonan 2026-11-11: no arrows, fix the geometry).

   node maps/render-check.cjs [--style ruled|minimal] [map-id ...]

   Serves this checkout, opens each map in the Evidence view (/evidence/?group=<sheet>#map) in
   headless Chromium in the ruled form and the minimalist style, light and dark, and fails when
   - a line label is not on a line (a label set just right of an upright, a panel lane, counts as on it)
   - a line label is off centre by more than 2 px on its visible run, the stretch of line between the
     nearest box edges or junctions, along the line or across it
   - a line runs under a box
   - two lines cross (a run passing through the middle of another run, not a junction)
   - a single line bends, or any line jogs by an upright under 40 px or kinks under 40 px off its stem (Jonan 2026-11-18); a fork or join off the
     middle of its branches is printed as a note, since some forks are uneven by design (rectal, 2026-11-11)
   - a horizontal line run is under 40 px, or a horizontal line label has under 14 px of visible line beside it
   - the last word of a statement goes to the next line although it fitted on the line above (Jonan 2026-11-11)
   - a single word is alone on the last line, or a wrapped line starts left of the text (under ① or ※)
   - in a flowchart (a flow band): a line under a box, lines crossing, a branch label off its line's centre, or a
     label over a box, another label or another line
   Uses Playwright when installed, otherwise falls back to local Chrome/Chromium over CDP.
   Run it with node maps/check.cjs before every draft and release. */
'use strict';
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const TYPES = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.txt':'text/plain',
  '.png':'image/png', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf', '.webmanifest':'application/manifest+json', '.ico':'image/x-icon'};

function maps(){
  const src = fs.readFileSync(path.join(__dirname, 'evidence-maps.js'), 'utf8');
  const block = src.match(/var MAPS = \{([\s\S]*?)\};/)[1], out = [];
  block.replace(/'([^']+)':\s*'([^']+)'/g, (m, sheet, id) => out.push({sheet, id}));
  return out;
}

function serve(){
  const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  const rew = {}; (vercel.rewrites || []).forEach(r => { rew[r.source] = r.destination; });
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/+$/, '') || '/';
    if (rew[p]) p = rew[p];
    let f = path.join(ROOT, p);
    if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, {'content-type': TYPES[path.extname(f)] || 'application/octet-stream'});
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(ok => srv.listen(0, '127.0.0.1', () => ok(srv)));
}

// runs in the page: the geometry of the drawn map
function measure(){
  const T = 2, segs = [], res = [];
  const world = document.querySelector('.om-world');
  if (!world) return {n:0, res:['the map did not draw']};
  world.querySelectorAll('.om-wires path, .om-wires line').forEach(x => {
    if (x.tagName === 'line') {
      const a = +x.getAttribute('x1'), b = +x.getAttribute('y1'), c = +x.getAttribute('x2'), d = +x.getAttribute('y2');
      if (Math.abs(b - d) < .5 && Math.abs(a - c) > .5) segs.push({h:1, k:b, a:Math.min(a, c), b:Math.max(a, c)});
      else if (Math.abs(a - c) < .5 && Math.abs(b - d) > .5) segs.push({h:0, k:a, a:Math.min(b, d), b:Math.max(b, d)});
      return;
    }
    // straight runs are read from M, H, V and L moves; a Q (a rounded corner or a brace curve) only moves the pen,
    // so a run ends where its corner starts to turn, as canvas.js centres labels
    const d = x.getAttribute('d'); if (/[CA]/.test(d)) return;
    let cx = 0, cy = 0, m; const re = /([MHVLQ])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?(?:\s+(-?[\d.]+)\s+(-?[\d.]+))?/g;
    const seg = (x2, y2) => {
      if (Math.abs(y2 - cy) < .5 && Math.abs(x2 - cx) > .5) segs.push({h:1, k:cy, a:Math.min(cx, x2), b:Math.max(cx, x2)});
      else if (Math.abs(x2 - cx) < .5 && Math.abs(y2 - cy) > .5) segs.push({h:0, k:cx, a:Math.min(cy, y2), b:Math.max(cy, y2)});
      cx = x2; cy = y2;
    };
    while ((m = re.exec(d))) { const v = +m[2];
      if (m[1] === 'M') { cx = v; cy = +m[3]; }
      else if (m[1] === 'H') seg(v, cy);
      else if (m[1] === 'V') seg(cx, v);
      else if (m[1] === 'L') seg(v, +m[3]);
      else { cx = +m[4]; cy = +m[5]; } }
  });
  const R = e => ({l:e.offsetLeft, t:e.offsetTop, r:e.offsetLeft + e.offsetWidth, b:e.offsetTop + e.offsetHeight});
  const boxes = [...world.querySelectorAll('.blk:not(.elab):not(.jn)')].map(R), chips = [...world.querySelectorAll('.elab')];
  const seen = new Set();
  segs.forEach(s => boxes.forEach(bx => {
    const hit = s.h ? (s.k > bx.t + T && s.k < bx.b - T && Math.min(s.b, bx.r) - Math.max(s.a, bx.l) > T)
                    : (s.k > bx.l + T && s.k < bx.r - T && Math.min(s.b, bx.b) - Math.max(s.a, bx.t) > T);
    const key = 'u' + s.h + s.k + bx.l + bx.t;
    if (hit && !seen.has(key)) { seen.add(key); res.push('a line runs under a box at ' + (s.h ? 'y ' + Math.round(s.k) : 'x ' + Math.round(s.k))); }
  }));
  segs.filter(s => s.h).forEach(hs => segs.filter(s => !s.h).forEach(vs => {
    if (vs.k > hs.a + T && vs.k < hs.b - T && hs.k > vs.a + T && hs.k < vs.b - T) {
      const key = 'x' + vs.k + ',' + hs.k; if (!seen.has(key)) { seen.add(key); res.push('lines cross at x ' + Math.round(vs.k) + ', y ' + Math.round(hs.k)); } }
  }));
  // bends: each upright joins the runs that end just left of it (lines in) to the runs that start just right of it
  // (lines out). One line in and one out is a single line that bends; an upright under 40 px is a jog; a fork or a
  // join whose stem is off the middle of its branches is uneven (Jonan 2026-11-18, bladder: "symmetry and minimal
  // line bends"). With an odd number of branches the middle one runs straight on, as canvas.js joins them
  const warn = [], mid = ys => { ys = ys.slice().sort((a, z) => a - z); return ys.length % 2 ? ys[ys.length >> 1] : (ys[0] + ys[ys.length - 1]) / 2; };
  // the lines of one fan each draw the shared upright, so uprights at one x that meet are one upright
  const ups = [];
  segs.filter(s => !s.h).slice().sort((p, q) => p.k - q.k || p.a - q.a).forEach(v => {
    const u = ups.find(u => Math.abs(u.k - v.k) < .5 && v.a <= u.b + 22 && v.b >= u.a - 22);
    if (u) { u.a = Math.min(u.a, v.a); u.b = Math.max(u.b, v.b); } else ups.push({k:v.k, a:v.a, b:v.b});
  });
  ups.forEach(v => {
    const near = y => y >= v.a - 11 && y <= v.b + 11;
    const ys = list => [...new Set(list.map(s => Math.round(s.k * 2) / 2))];
    // a run that passes straight through the upright (a line a detour comes back into) is a line in and a line out
    const thru = segs.filter(s => s.h && near(s.k) && s.a < v.k - .5 && s.b > v.k + .5);
    const into = ys(segs.filter(s => s.h && near(s.k) && s.b <= v.k + .5 && v.k - s.b <= 11).concat(thru));
    const out = ys(segs.filter(s => s.h && near(s.k) && s.a >= v.k - .5 && s.a - v.k <= 11).concat(thru));
    if (!into.length || !out.length) return;
    const at = 'at x ' + Math.round(v.k) + ', y ' + Math.round(v.a);
    const run = v.b - v.a + 20;
    if (run < 40) res.push('a line jogs ' + Math.round(run) + ' px ' + at);
    // a branch a few pixels off its stem kinks where it should run straight on
    const stem = into.length === 1 ? into : out.length === 1 ? out : [], branches = into.length === 1 ? out : into;
    if (stem.length && branches.length > 1) branches.forEach(y => { const d = Math.abs(y - stem[0]); if (d > .5 && d < 40) res.push('a line kinks ' + Math.round(d) + ' px off its stem ' + at); });
    if (into.length === 1 && out.length === 1) res.push('a single line bends ' + Math.round(Math.abs(out[0] - into[0])) + ' px ' + at);
    else if (into.length === 1 && Math.abs(into[0] - mid(out)) > T) warn.push('a fork is ' + Math.round(Math.abs(into[0] - mid(out))) + ' px off the middle of its ' + out.length + ' branches ' + at);
    else if (out.length === 1 && Math.abs(out[0] - mid(into)) > T) warn.push('a join is ' + Math.round(Math.abs(out[0] - mid(into))) + ' px off the middle of its ' + into.length + ' lines ' + at);
  });
  // short horizontal runs: merged collinear runs under 40 px leave too little breathing room between boxes
  const hruns = [];
  segs.filter(s => s.h).slice().sort((p, q) => p.k - q.k || p.a - q.a).forEach(h => {
    const u = hruns.find(u => Math.abs(u.k - h.k) < .5 && h.a <= u.b + .5 && h.b >= u.a - .5);
    if (u) { u.a = Math.min(u.a, h.a); u.b = Math.max(u.b, h.b); } else hruns.push({k:h.k, a:h.a, b:h.b});
  });
  hruns.forEach(h => {
    if (h.b - h.a < 40) res.push('a horizontal line is only ' + Math.round(h.b - h.a) + ' px long at x ' + Math.round(h.a) + ', y ' + Math.round(h.k));
  });
  chips.forEach(e => {
    const c = R(e), cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2, name = e.textContent.trim().slice(0, 40);
    const H = segs.filter(s => s.h && Math.abs(s.k - cy) <= T && s.a < cx && cx < s.b);
    const V = segs.filter(s => !s.h && Math.abs(s.k - cx) <= T && s.a < cy && cy < s.b);
    let B = [];
    if (!H.length && !V.length) {
      B = segs.filter(s => !s.h && s.k <= c.l && c.l - s.k <= 14 && s.a < cy && cy < s.b);
      if (!B.length) { res.push('"' + name + '" is not on a line'); return; }
    }
    const h = H.length > 0, k = h ? H[0].k : (V.length ? V[0] : B[0]).k, pos = h ? cx : cy;
    const same = segs.filter(s => s.h === (h ? 1 : 0) && Math.abs(s.k - k) <= .5);
    let a = Math.min(...(h ? H : V.length ? V : B).map(s => s.a)), z = Math.max(...(h ? H : V.length ? V : B).map(s => s.b)), grew = true;
    while (grew) { grew = false; same.forEach(s => { if (s.a <= z + .5 && s.b >= a - .5 && (s.a < a - .5 || s.b > z + .5)) { a = Math.min(a, s.a); z = Math.max(z, s.b); grew = true; } }); }
    const stops = [a, z];
    boxes.forEach(bx => { if (h ? (k >= bx.t && k <= bx.b) : (k >= bx.l && k <= bx.r)) stops.push(h ? bx.l : bx.t, h ? bx.r : bx.b); });
    segs.filter(s => s.h !== (h ? 1 : 0)).forEach(s => { if (s.a <= k + 12 && s.b >= k - 12 && s.k > a + .5 && s.k < z - .5) stops.push(s.k); });
    const lo = Math.max(...stops.filter(v => v <= pos - 1)), hi = Math.min(...stops.filter(v => v >= pos + 1));
    const off = pos - (lo + hi) / 2, cross = B.length ? 0 : (h ? cy - k : cx - k);
    if (Math.abs(off) > T || Math.abs(cross) > T)
      res.push('"' + name + '" is ' + Math.round(Math.abs(Math.abs(off) > T ? off : cross)) + ' px off centre ' + (Math.abs(off) > T ? 'along' : 'across') + ' its line');
    if (h && Math.min(c.l - lo, hi - c.r) < 14)
      res.push('"' + name + '" has only ' + Math.round(Math.min(c.l - lo, hi - c.r)) + ' px of line beside it');
  });
  // a single word left alone on the last line of a statement, before its tags
  world.querySelectorAll('.ln, .sb, li, .sub, .trials>div>*, .box.lbl').forEach(el => {
    if (el.querySelector('.sb')) return;
    const words = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement.closest('.tag') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
    let tn;
    while ((tn = walk.nextNode())) {
      const re = /\S+/g; let m;
      while ((m = re.exec(tn.data))) { const r = document.createRange(); r.setStart(tn, m.index); r.setEnd(tn, m.index + m[0].length); const b = r.getClientRects()[0]; if (b) words.push({w:m[0], top:b.top, left:b.left, right:b.right}); }
    }
    if (words.length < 3) return;
    // the last word went down a line although it fitted at the end of the line above
    const last = words[words.length - 1], prev = words[words.length - 2], cs = getComputedStyle(el), box = el.getBoundingClientRect();
    const edge = box.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth), s = (getComputedStyle(world).transform === 'none' ? 1 : 1);
    const tagged = !!el.querySelector('.tag'), tags = [...el.querySelectorAll('.tag')].map(t => t.getClientRects()).flatMap(r => [...r]);
    if (tagged && last.top - prev.top > 4 && prev.right + 6 + (last.right - last.left) < edge - 2) res.push('"' + last.w + '" went to the next line although it fitted, in "' + el.textContent.trim().slice(0, 50) + '"');
    // a single word alone on the last line, with no tag beside it
    if (last.top - prev.top > 4 && !tags.some(r => Math.abs(r.top - last.top) < 6)) res.push('"' + last.w + '" is alone on the last line of "' + el.textContent.trim().slice(0, 50) + '"');
    // a wrapped line starts left of the first line's text (under a mark such as ①)
    if (words.length > 1) { const first = words.find(w => !/^[①-⑳※・★]$/.test(w.w)); const lefts = words.filter(w => w.top - words[0].top > 4).map(w => w.left).concat(tags.filter(r => r.top - words[0].top > 4).map(r => r.left));
      if (first && lefts.length && Math.min(...lefts) < first.left - 3 && !el.matches('.ln.cv, .sb, .sub')) res.push('a wrapped line starts left of the text in "' + el.textContent.trim().slice(0, 50) + '"'); }
  });
  // flowcharts in flow bands (Jonan 2026-11-20): lines in the chart's own frame; no line under a box, no lines
  // crossing, each branch label centred on its own line and clear of boxes, other labels and other lines
  world.querySelectorAll('.flow').forEach(fl => {
    const fs = [];
    fl.querySelectorAll('.om-flow-wires line').forEach(x => {
      const a = +x.getAttribute('x1'), b = +x.getAttribute('y1'), c = +x.getAttribute('x2'), d = +x.getAttribute('y2');
      if (Math.abs(b - d) < .5) fs.push({h:1, k:b, a:Math.min(a, c), b:Math.max(a, c)}); else fs.push({h:0, k:a, a:Math.min(b, d), b:Math.max(b, d)});
    });
    const fb = [...fl.querySelectorAll('.fnode')].map(R), labs = [...fl.querySelectorAll('.flab')];
    fs.forEach(s => fb.forEach(bx => {
      const hit = s.h ? (s.k > bx.t + T && s.k < bx.b - T && Math.min(s.b, bx.r) - Math.max(s.a, bx.l) > T)
                      : (s.k > bx.l + T && s.k < bx.r - T && Math.min(s.b, bx.b) - Math.max(s.a, bx.t) > T);
      if (hit) res.push('flowchart: a line runs under a box at ' + (s.h ? 'y ' : 'x ') + Math.round(s.k));
    }));
    fs.filter(s => s.h).forEach(hs => fs.filter(s => !s.h).forEach(vs => {
      if (vs.k > hs.a + T && vs.k < hs.b - T && hs.k > vs.a + T && hs.k < vs.b - T) res.push('flowchart: lines cross at x ' + Math.round(vs.k) + ', y ' + Math.round(hs.k));
    }));
    const lr = labs.map(R);
    labs.forEach((e, i) => {
      const c = lr[i], cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2, name = e.textContent.trim().slice(0, 40);
      const own = fs.filter(s => !s.h && Math.abs(s.k - cx) <= T && s.a < cy && cy < s.b);
      if (!own.length) { res.push('flowchart: "' + name + '" is not on a line'); return; }
      const o = own[0];
      if (Math.abs(cy - (o.a + o.b) / 2) > T) res.push('flowchart: "' + name + '" is ' + Math.round(Math.abs(cy - (o.a + o.b) / 2)) + ' px off centre along its line');
      if (fb.some(bx => Math.min(c.r, bx.r) - Math.max(c.l, bx.l) > 1 && Math.min(c.b, bx.b) - Math.max(c.t, bx.t) > 1)) res.push('flowchart: "' + name + '" overlaps a box');
      lr.forEach((d, j) => { if (j > i && Math.min(c.r, d.r) - Math.max(c.l, d.l) > 1 && Math.min(c.b, d.b) - Math.max(c.t, d.t) > 1) res.push('flowchart: "' + name + '" overlaps another label'); });
      fs.forEach(s => { if (s === o) return;
        const hit = s.h ? (s.k > c.t && s.k < c.b && Math.min(s.b, c.r) - Math.max(s.a, c.l) > 1) : (s.k > c.l && s.k < c.r && Math.min(s.b, c.b) - Math.max(s.a, c.t) > 1);
        if (hit) res.push('flowchart: a line runs under "' + name + '"'); });
    });
  });
  // box structure: every explicit column in a .cols grid starts flush at the top, and no multi-column box
  // carries a zero-gain extra column whose adjacent columns could have stacked within the same box height
  world.querySelectorAll('.blk.step, .blk.leaf, .blk.panel, .blk.band').forEach(el => {
    const cols = el.querySelector('.cols');
    if (!cols) return;
    const cs = [...cols.querySelectorAll(':scope > .col')];
    if (cs.length < 2) return;
    const title = (el.querySelector('h2, .hd') ? el.querySelector('h2, .hd').textContent : el.textContent).trim().slice(0, 42);
    const tops = cs.map(c => {
      const f = c.querySelector('.grp > .ln, .grp > .trials');
      return f ? f.getBoundingClientRect().top - cols.getBoundingClientRect().top : 0;
    });
    if (Math.max(...tops) - Math.min(...tops) > 2)
      res.push('column tops misaligned by ' + Math.round(Math.max(...tops) - Math.min(...tops)) + ' px in "' + title + '"');
    const hs = cs.map(c => c.offsetHeight), maxH = Math.max(...hs);
    for (let i = 0; i < hs.length - 1; i++) {
      if (hs[i] + 14 + hs[i + 1] <= maxH) {
        res.push('zero-gain extra column in "' + title + '" (' + hs.join('+') + ')');
        break;
      }
    }
  });
  return {n:chips.length, res, warn};
}

async function tryPlaywright(){
  try {
    const { chromium } = require('playwright');
    return await chromium.launch();
  } catch (e) {
    return null;
  }
}

function findChrome(){
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  return candidates.find(p => fs.existsSync(p)) || null;
}

class CDP {
  constructor(wsUrl){
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((ok, fail) => {
      this.ws.addEventListener('open', ok, { once: true });
      this.ws.addEventListener('error', fail, { once: true });
    });
    this.ws.addEventListener('message', ev => {
      const m = JSON.parse(String(ev.data));
      if (m.id && this.pending.has(m.id)) {
        const { ok, fail } = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) fail(new Error(m.error.message || JSON.stringify(m.error)));
        else ok(m.result);
      }
    });
  }
  send(method, params){
    const id = ++this.id;
    return new Promise((ok, fail) => {
      this.pending.set(id, { ok, fail });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }
  async eval(expression){
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'Evaluation failed');
    return r.result ? r.result.value : undefined;
  }
  close(){
    try { this.ws.close(); } catch (e) {}
  }
}

// what the page reads before its first paint: the grades choice and the style
const setup = (withGrades, style) => `try { localStorage.setItem('oncos.map.grades', '${withGrades ? 1 : 0}'); ` +
  `localStorage.${style === 'minimal' ? "setItem('oncos-style', 'minimal')" : "removeItem('oncos-style')"}; } catch (e) {}`;
function report(m, look, out){
  console.log(m.id + ' (' + look.style + ', ' + look.theme + '): ' + out.n + ' line labels, ' + (out.res.length ? out.res.length + ' fault(s)' : '0 faults'));
  out.res.forEach(r => console.log('  ' + r));
  out.warn.forEach(r => console.log('  note: ' + r));
  return out.res.length;
}

async function runWithChromeCDP(chromePath, port, list, looks, withGrades){
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oncos-rc-'));
  const proc = spawn(chromePath, [
    '--headless=new', '--remote-debugging-port=0', '--window-size=1440,900',
    '--no-sandbox', '--disable-gpu', '--disable-extensions',
    '--disable-background-networking', '--user-data-dir=' + tmpDir,
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  let browserCdp = null, pageCdp = null, bad = 0;
  try {
    const wsUrl = await new Promise((ok, fail) => {
      let buf = '';
      const timer = setTimeout(() => fail(new Error('Chrome DevTools timed out')), 15000);
      proc.stderr.on('data', d => {
        buf += String(d);
        const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
        if (m) { clearTimeout(timer); ok(m[1]); }
      });
      proc.once('exit', code => { clearTimeout(timer); fail(new Error('Chrome exited early (' + code + ')')); });
    });
    browserCdp = new CDP(wsUrl);
    await browserCdp.ready;
    const { targetId } = await browserCdp.send('Target.createTarget', { url: 'about:blank' });
    const httpBase = wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '');
    const targets = await (await fetch(httpBase + '/json/list')).json();
    const pageWs = (targets.find(t => t.id === targetId) || {}).webSocketDebuggerUrl;
    if (!pageWs) throw new Error('Could not connect to Chrome page target');
    pageCdp = new CDP(pageWs);
    await pageCdp.ready;
    await pageCdp.send('Page.enable');
    await pageCdp.send('Runtime.enable');
    await pageCdp.send('Network.enable');
    await pageCdp.send('Network.setBlockedURLs', { urls: ['https://*'] });
    await pageCdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    const measureSrc = measure.toString();
    let script = null;
    for (const m of list) for (const look of looks) {
      if (script) await pageCdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: script });
      script = (await pageCdp.send('Page.addScriptToEvaluateOnNewDocument', { source: setup(withGrades, look.style) })).identifier;
      await pageCdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: look.theme }] });
      await pageCdp.send('Page.navigate', { url: 'http://127.0.0.1:' + port + '/evidence/?group=' + encodeURIComponent(m.sheet) + '#map' });
      await pageCdp.eval(`new Promise(resolve => {
        let tries = 0;
        const check = () => {
          if (document.querySelector('.om-world .om-wires path, .om-world .om-wires line') || tries > 150) {
            document.fonts.ready.then(() => setTimeout(resolve, 800));
            return;
          }
          tries++;
          setTimeout(check, 100);
        };
        check();
      })`);
      const out = await pageCdp.eval('(' + measureSrc + ')()');
      bad += report(m, look, out);
    }
    return bad;
  } finally {
    if (pageCdp) pageCdp.close();
    if (browserCdp) browserCdp.close();
    try { proc.kill('SIGTERM'); } catch (e) {}
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch (e) {}
  }
}

(async () => {
  const args = process.argv.slice(2), withGrades = args.includes('--grades');
  const at = args.indexOf('--style'), only = at < 0 ? null : args[at + 1];
  if (at >= 0 && !['ruled', 'minimal'].includes(only)) { console.error('--style takes ruled or minimal'); process.exit(2); }
  const want = args.filter((a, i) => a !== '--grades' && !(at >= 0 && (i === at || i === at + 1)));
  const looks = ['ruled', 'minimal'].filter(s => !only || s === only).flatMap(style => ['light', 'dark'].map(theme => ({style, theme})));
  const list = maps().filter(m => !want.length || want.includes(m.id));
  const srv = await serve(), port = srv.address().port;
  const b = await tryPlaywright();
  let bad = 0;
  try {
    if (b) {
      const draw = async (m, look) => {
        const ctx = await b.newContext({viewport:{width:1440, height:900}, colorScheme:look.theme, serviceWorkers:'block'}), p = await ctx.newPage();
        await ctx.addInitScript(setup(withGrades, look.style));
        await p.route('**/*', r => r.request().url().startsWith('http://127.0.0.1:' + port) ? r.continue() : r.abort());
        await p.goto('http://127.0.0.1:' + port + '/evidence/?group=' + encodeURIComponent(m.sheet) + '#map', {waitUntil:'domcontentloaded'});
        try { await p.waitForSelector('.om-world .om-wires path', {timeout:15000, state:'attached'}); } catch (e) {}
        await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
        const out = await p.evaluate(measure);
        await ctx.close();
        return out;
      };
      for (const m of list) {
        const outs = await Promise.all(looks.map(look => draw(m, look)));
        outs.forEach((out, k) => { bad += report(m, looks[k], out); });
      }
      await b.close();
    } else {
      const chromePath = findChrome();
      if (!chromePath || typeof WebSocket !== 'function') {
        console.error("Cannot find module 'playwright' (and no local Chrome found)");
        process.exitCode = 1;
        return;
      }
      bad = await runWithChromeCDP(chromePath, port, list, looks, withGrades);
    }
  } finally {
    srv.close();
  }
  console.log(bad ? bad + ' fault(s)' : 'render check passed');
  process.exit(bad ? 1 : 0);
})();
