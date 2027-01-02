import { CASES, LESSONS, SOURCES, STEPS } from './cases.js?v=20261227src';
import { DATA } from './data.js?v=20261227src';
import { W, H, A, blur, measure, volume, hu, mirror, pattern, quality, right, full, total } from './logic.js?v=20261227src';
import { DEBRIEFS } from './debriefs.js?v=20261227src';
const $ = i => document.getElementById(i), CW = 416, CH = 516;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const KEY = 'ct-perfusion-scores-1'; let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
const S = { mode: 'learn', id: 'b', ser: 'cine', z: 8, f: 0, one: 'all', at: null, line: true, win: [40, 36], low: 30, slow: 6, cut: 8, cover: null, step: 0, res: [], lesson: 0, ctl: '', fig: 0, arrow: false };
const MAPS = { cbf: ['Blood flow (CBF)', 'mL/100 g/min', 60, 80, 0], cbv: ['Blood volume (CBV)', 'mL/100 g', 8, 12, 1], mtt: ['Transit time (MTT)', 'seconds', 25, 25, 2], tmax: ['Delay (Tmax)', 'seconds', 12, 20, 3], mask: ['Core and slow tissue'] };
const top = n => n === 'cbf' && DATA[S.id].ref < 22 ? 40 : MAPS[n][2]; // color range: narrower where flow is low everywhere
const D = () => DATA[S.id], C = () => CASES.find(c => c.id === S.id), blind = () => S.mode === 'cases' && S.res.filter(Boolean).length < STEPS.length;

/* ---------- scans: gray sheets, one tile for each slice ---------- */
const files = new Map();
const sheet = name => {
  for (const k of files.keys()) if (k[0] !== S.id) files.delete(k); // one patient in memory at a time
  if (!files.has(name)) files.set(name, fetch(`cases/${name}.webp?v=1`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then(im => {
    const g = cv(im.width, im.height).getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close?.();
    const px = g.getImageData(0, 0, g.canvas.width, g.canvas.height).data, v = new Uint8Array(px.length / 4); for (let i = 0; i < v.length; i++) v[i] = px[i * 4];
    return { v, w: g.canvas.width, h: g.canvas.height };
  }).catch(e => { files.delete(name); throw e; }));
  return files.get(name);
};
/* a tile as its own array */
const tile = (s, w, h, col, row) => { const o = new Uint8Array(w * h); for (let y = 0; y < h; y++) o.set(s.v.subarray((row * h + y) * s.w + col * w, (row * h + y) * s.w + col * w + w), y * w); return o; };
const slices = (s, n, cols, top = 0) => { const o = new Uint8Array(n * A); for (let z = 0; z < n; z++) o.set(tile(s, W, H, z % cols, top + (z / cols | 0)), z * A); return o; };
/* the four maps, the tissue mask and the infarct outline of the open patient */
const packs = {};
async function pack() {
  const id = S.id; if (packs.id === id) return packs.p; const [m, k] = await Promise.all([sheet(id + '-maps'), sheet(id + '-mask')]), d = DATA[id], n = d.n, R = m.h / H / 4, raw = [0, 1, 2, 3].map(i => slices(m, n, 8, i * R)), code = slices(k, n, 4);
  const p = { n, mm: d.mm, raw, tissue: code.map(v => (v >> 5) & 1), infarct: code.map(v => (v >> 6) & 1), kept: {} };
  Object.assign(packs, { id, p }); return p;
}
function areas(p, low = S.low, slow = S.slow) {
  const d = D(); if (!p.T) { p.T = blur(Float32Array.from(p.raw[3], v => v ? (v - 1) / 254 * 20 : 0), p.n); p.F = blur(Float32Array.from(p.raw[0], v => v ? (v - 1) / 254 * 80 / d.ref : 0), p.n); }
  const k = low + '/' + slow; if (!p.kept[k]) { if (Object.keys(p.kept).length > 12) p.kept = {}; p.kept[k] = measure(p, low, slow, d.free); } return p.kept[k];
}

/* ---------- drawing ---------- */
const RAMP = [[0, 0, 0], [28, 20, 120], [0, 110, 220], [0, 190, 150], [120, 215, 40], [250, 225, 30], [250, 130, 20], [220, 20, 30]];
const LUT = Array.from({ length: 256 }, (_, i) => { const t = Math.min(.9999, i / 255) * 7, k = t | 0; return RAMP[k].map((a, j) => a + (RAMP[k + 1][j] - a) * (t - k)); });
const ctx = $('scan').getContext('2d'); let job = 0;
const font = (px, w = 600) => { ctx.font = `${w} ${px}px "Figtree",sans-serif`; };
const label = (x, y, t, c = '#fff') => { font(15); const w = ctx.measureText(t).width + 12; x = Math.min(CW - w - 2, Math.max(2, x)); ctx.fillStyle = '#161617e0'; ctx.fillRect(x, y - 15, w, 22); ctx.fillStyle = c; ctx.fillText(t, x + 6, y + 1); };
const paint = (w, h, f, x, y, dw) => { const im = new ImageData(w, h), o = im.data; for (let i = 0; i < w * h; i++) { const c = f(i); o[i * 4] = c[0]; o[i * 4 + 1] = c[1]; o[i * 4 + 2] = c[2]; o[i * 4 + 3] = c[3] ?? 255; } const c = cv(w, h); c.getContext('2d').putImageData(im, 0, 0); ctx.drawImage(c, x, y, dw, dw * h / w); };
const gray = v => [v, v, v];
/* yellow line around the infarct seen on the later MRI */
function outline(p, x, y, w) {
  if (!S.line || !S.shown) return; const o = S.z * A, m = p.infarct, s = w / W; ctx.strokeStyle = '#ffe04a'; ctx.lineWidth = w > 200 ? 1.6 : 1.1; ctx.beginPath();
  for (let r = 1; r < H - 1; r++) for (let c = 1; c < W - 1; c++) { const i = o + r * W + c; if (!m[i]) continue; const X = x + c * s, Y = y + r * s; if (!m[i - 1]) { ctx.moveTo(X, Y); ctx.lineTo(X, Y + s); } if (!m[i + 1]) { ctx.moveTo(X + s, Y); ctx.lineTo(X + s, Y + s); } if (!m[i - W]) { ctx.moveTo(X, Y); ctx.lineTo(X + s, Y); } if (!m[i + W]) { ctx.moveTo(X, Y + s); ctx.lineTo(X + s, Y + s); } }
  ctx.stroke();
}
/* after the answer: an arrow to the finding on the CT */
const pointer = () => S.arrow && S.mode === 'cases' && S.res[2] && C().arrow?.[S.z];
function arrow(x, y, a, b) {
  const t = Math.atan2(y - b, x - a), line = (w, c) => { ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(x - 12 * Math.cos(t), y - 12 * Math.sin(t)); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x, y); for (const k of [.42, -.42]) ctx.lineTo(x - 19 * Math.cos(t + k), y - 19 * Math.sin(t + k)); ctx.closePath(); ctx.fill(); if (w > 5) ctx.stroke(); };
  line(8, '#161617'); line(4, '#ff8fb8');
}
const frames = () => S.ctl === 'cut' ? [[2, 20, 204], [210, 20, 204], [106, 270, 198]] : S.ser !== 'ctp' ? [[0, 0, CW]] : S.one === 'all' ? [0, 1, 2, 3].map(i => [i % 2 * 208 + 12, (i >> 1) * 258 + 20, 184]) : [[26, 22, 364]];
const spots = () => { if (!S.at) return []; const m = mirror(S.at[0] + .5, S.at[1] + .5, D().mid); return [[S.at[0] + .5, S.at[1] + .5, '#ffe04a'], [...m, '#ffffff']]; };
const rings = () => { for (const [x, y, w] of frames()) for (const [a, b, c] of spots()) { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + a / W * w, y + b / W * w, w > 200 ? 9 : 5, 0, 7); ctx.stroke(); } };
const outside = z => S.cover && (z < S.cover[0] || z >= S.cover[1]);
const bar = (n, x, y, w) => { const m = MAPS[n], g = ctx.createLinearGradient(x, 0, x + w, 0); RAMP.forEach((c, i) => g.addColorStop(i / 7, `rgb(${c})`)); ctx.fillStyle = g; ctx.fillRect(x, y, w, 6); font(12, 500); ctx.fillStyle = '#fff'; ctx.fillText('0', x, y + 18); const t = `${top(n)}+ ${m[1]}`; ctx.fillText(t, x + w - ctx.measureText(t).width, y + 18); };
const stripes = i => (i % W + (i / W | 0)) % 6 < 2 ? [255, 205, 232] : [235, 60, 150];
function maps(p) {
  const o = S.z * A, need = S.one === 'mask', a = need && areas(p);
  const put = (n, x, y, w) => {
    const range = top(n), m = MAPS[n], raw = p.raw[n === 'mask' ? 0 : m[4]];
    paint(W, H, i => { const v = raw[o + i]; if (n === 'mask') { if (a.core[o + i]) return stripes(i); if (a.slow[o + i]) return [60, 190, 110]; return gray(v ? Math.min(255, (v - 1) / 254 * 240 + 24) : 0); } return v ? LUT[Math.min(255, (v - 1) / 254 * m[3] / range * 255) | 0] : gray(0); }, x, y, w); outline(p, x, y, w);
  };
  if (S.one === 'all') ['cbf', 'cbv', 'mtt', 'tmax'].forEach((n, i) => { const [x, y, w] = frames()[i]; put(n, x, y, w); label(i % 2 * 208 + 4, y - 5, MAPS[n][0]); bar(n, x + 22, y + 214, 140); });
  else { put(S.one, 26, 22, 364); label(50, 30, MAPS[S.one][0]); if (!need) bar(S.one, 108, 484, 200); else key(486, S.low, S.slow); }
  rings();
}
function key(y, low, slow) {
  ctx.fillStyle = '#eb3c96'; ctx.fillRect(70, y, 14, 14); ctx.strokeStyle = '#ffcde8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(70, y + 8); ctx.lineTo(78, y); ctx.moveTo(74, y + 14); ctx.lineTo(84, y + 4); ctx.stroke();
  ctx.fillStyle = '#3cbe6e'; ctx.fillRect(212, y, 14, 14); ctx.fillStyle = '#fff'; font(14, 500); ctx.fillText(`CBF under ${low}%`, 90, y + 12); ctx.fillText(`Tmax over ${slow} seconds`, 232, y + 12);
}
/* the scan stopped early: 2 mm maps calculated for this page */
async function cutMaps() {
  const [m, k] = await Promise.all([sheet('b-cut'), sheet('b-cutmask')]), n = D().cut.length, w = 84, h = 104, flow = tile(m, w, h, S.z, S.cut), late = tile(m, w, h, S.z, n + S.cut), code = tile(k, w, h, S.z, S.cut);
  return () => {
    const [a, b, c] = frames(); ctx.imageSmoothingEnabled = true;
    paint(w, h, i => flow[i] ? LUT[Math.min(255, flow[i]) | 0] : gray(0), ...a); label(4, 17, 'Flow, % of normal');
    paint(w, h, i => late[i] ? LUT[Math.min(255, late[i] * 20 / 12) | 0] : gray(0), ...b); label(214, 17, 'Delay (Tmax)');
    paint(w, h, i => code[i] >= 128 ? ((i % w + (i / w | 0)) % 4 < 1 ? [255, 205, 232] : [235, 60, 150]) : code[i] ? [60, 190, 110] : gray(Math.min(255, flow[i] * .9)), ...c); label(4, 286, 'Core and'); label(4, 308, 'slow tissue');
  };
}
async function draw() {
  const me = ++job, { ser } = S, d = D(), late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 150), box = document.querySelector('.screen');
  $('fig').hidden = !S.fig; $('scan').hidden = !!S.fig; box.classList.toggle('wide', !!S.fig); document.querySelectorAll('.screen b').forEach(b => { b.hidden = !!S.fig || (ser === 'ctp' && (S.one === 'all' || S.ctl === 'cut')); });
  document.querySelector('.viewer').dataset.small = !S.fig && (ser === 'cine' || S.ctl === 'cut'); const text = S.fig ? 'Real scan, published figure' : S.ctl === 'cut' ? 'Calculated from a real scan' : S.id === 'u' && ser !== 'ct' && ser !== 'mri' ? (blind() && !S.res[0] ? 'Real scan' : 'Real scan, stopped early by computer') : ser === 'ct' && pointer() ? 'Real scan, arrow added' : 'Real scan'; box.dataset.img = 'real'; box.dataset.imgText = text;
  if (S.fig) { clearTimeout(late); wait(''); $('lvl').textContent = ''; $('pt').hidden = $('plot').hidden = $('legend').hidden = true; $('fig').src = await url(`cases/fig${S.fig}.webp?v=1`); return; }
  try {
    const p = ser === 'cine' && !S.shown ? null : S.ctl === 'cut' ? null : await pack(); let go;
    if (S.ctl === 'cut') go = await cutMaps();
    else if (ser === 'ctp') go = () => maps(p);
    else if (ser === 'cine') { const s = await sheet(S.id + '-cine'), f = tile(s, 84, 104, S.f, S.z); go = () => { paint(84, 104, i => gray(Math.max(0, Math.min(255, (hu(f[i]) - 0) / 150 * 255))), 0, 0, CW); if (p) outline(p, 0, 0, CW); rings(); }; }
    else {
      const ct = ser === 'ct', w = ct ? 336 : 224, h = ct ? 416 : 277, s = await sheet(`${S.id}-${ser}`), t = tile(s, w, h, S.z % 4, S.z / 4 | 0), [ww, wl] = S.win, lo = wl - ww / 2;
      go = () => { paint(w, h, ct ? i => gray(Math.max(0, Math.min(255, (t[i] / 2 - 10 - lo) / ww * 255))) : i => gray(t[i]), 0, 0, CW); outline(p, 0, 0, CW); if (ct && pointer()) arrow(...pointer()); };
    }
    if (me !== job) return; clearTimeout(late); wait('');
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, CW, CH); go();
    if (outside(S.z)) { ctx.fillStyle = '#161617'; ctx.fillRect(0, 0, CW, CH); font(18); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('This slice was not scanned', CW / 2, CH / 2); ctx.textAlign = 'left'; }
    $('lvl').textContent = ser === 'ctp' ? '' : `Slice ${S.z + 1} of ${d.n}` + (ser === 'cine' ? `, ${S.f * 2} to ${S.f * 2 + 2} s` : `, ${d.mm} mm`);
    $('scan').setAttribute('aria-label', `${{ ct: 'Plain CT', cine: 'Contrast scan', ctp: 'Perfusion maps', mri: 'Later MRI' }[ser]}, slice ${S.z + 1} of ${d.n}. Arrow keys change the slice.`);
    $('zt').textContent = `Slice ${S.z + 1}`;
  } catch (e) { clearTimeout(late); if (me === job) wait('The scan could not be loaded. Check the connection and try again.'); console.error(e); return; }
  plot().catch(() => {}); read();
}
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
const urls = {}; const url = u => urls[u] ||= fetch(u).then(r => r.blob()).then(b => URL.createObjectURL(b));

/* ---------- curves ---------- */
async function curve(x, y) { const s = await sheet(S.id + '-cine'), T = D().T, o = []; for (let t = 0; t < T; t++) { const f = tile(s, 84, 104, t, S.z); let v = 0, k = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = (x / 2 | 0) + a, Y = (y / 2 | 0) + b; if (X >= 0 && Y >= 0 && X < 84 && Y < 104) { v += hu(f[Y * 84 + X]); k++; } } o.push(v / k); } const base = (o[0] + o[1] + o[2]) / 3; return o.map(v => v - base); }
let turn = 0;
async function plot() {
  const show = !S.fig && (S.ser === 'cine' || S.ctl === 'cut'); $('plot').hidden = $('legend').hidden = !show; if (!show) return;
  const me = ++turn, d = D(), pts = S.ser === 'cine' ? await Promise.all(spots().map(async p => [await curve(p[0], p[1]), p[2]])) : [], moves = S.ser === 'cine' && !(S.mode === 'cases' && !S.res[0]);
  if (me !== turn) return; const c = $('plot'), w = Math.max(280, c.clientWidth || 400), rows = [96, ...(pts.length ? [84] : []), ...(moves ? [58] : [])], h = rows.reduce((a, b) => a + b + 22, 16), q = Math.min(2, devicePixelRatio || 1);
  c.width = w * q; c.height = h * q; c.style.height = h + 'px'; const g = c.getContext('2d'); g.scale(q, q); g.font = '500 13px "Figtree",sans-serif';
  const L = 36, last = 60, X = t => L + t / last * (w - L - 8); let top = 18;
  const axis = (hh, max, name) => { g.fillStyle = '#c9c9ce'; g.fillText(name, L, top - 5); g.strokeStyle = '#4b4b50'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, top); g.lineTo(L, top + hh); g.lineTo(w - 8, top + hh); g.stroke(); g.textAlign = 'right'; g.fillText(String(max), L - 5, top + 10); g.fillText('0', L - 5, top + hh + 2); g.textAlign = 'left'; };
  const line = (v, dt, max, hh, col, dash = []) => { g.strokeStyle = col; g.lineWidth = 2; g.setLineDash(dash); g.beginPath(); v.forEach((y, i) => { const px = X(i * dt + (dt > 1 ? 1 : 0)), py = top + hh - Math.max(-.08, Math.min(1.05, y / max)) * hh; i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); g.setLineDash([]); };
  const nice = v => [2, 5, 10, 20, 30, 50, 100, 150, 200, 300, 400, 500, 700].find(n => n >= v) || Math.ceil(v), stop = S.ctl === 'cut' ? d.cut[S.cut][0] : 99;
  const vm = nice(Math.max(...d.aif, ...d.vof)); axis(rows[0], vm, 'Artery and vein, rise in HU'); line(d.aif.slice(0, stop), 1, vm, rows[0], '#ff8080'); line(d.vof.slice(0, stop), 1, vm, rows[0], '#8fb8ff');
  if (S.ctl === 'cut') { g.fillStyle = '#ffffff14'; g.fillRect(X(stop), top, X(d.secs) - X(stop), rows[0]); g.fillStyle = '#fff'; if (stop < 45) g.fillText('Not scanned', X(stop) + 8, top + 18); }
  top += rows[0] + 22; let r = 1;
  if (pts.length) { const m = nice(Math.max(4, ...pts.flatMap(p => p[0]))); axis(rows[r], m, 'Your point (yellow) and its mirror point (white)'); pts.forEach(([v, col], i) => line(v, 2, m, rows[r], col, i ? [5, 4] : [])); top += rows[r++] + 22; }
  if (moves) { axis(rows[r], 10, 'Head movement, mm'); line(d.move, 1, 10, rows[r], '#ffb35c'); top += rows[r] + 22; }
  if (S.ser === 'cine') { g.strokeStyle = '#ffffff70'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(S.f * 2 + 1), 18); g.lineTo(X(S.f * 2 + 1), h - 22); g.stroke(); }
  g.fillStyle = '#c9c9ce'; g.textAlign = 'center'; for (let t = 0; t <= last; t += 15) g.fillText(t === last ? '60 s' : String(t), Math.min(w - 16, X(t)), h - 6); g.textAlign = 'left';
}

/* ---------- numbers under the maps ---------- */
const table = (h, rows) => el('table', {}, el('thead', {}, el('tr', {}, ...h.map(x => el('th', { scope: 'col', textContent: x })))), el('tbody', {}, ...rows.map(r => el('tr', {}, el('th', { scope: 'row', textContent: r[0] }), ...r.slice(1).map(x => el('td', { textContent: x }))))));
const ml = v => v < 1 && v > 0 ? 'under 1' : String(Math.round(v));
async function read() {
  const t = $('pt'); t.hidden = S.ser !== 'ctp' || !!S.fig; if (t.hidden) return;
  if (S.ctl === 'cut') { const [s, slow, core] = D().cut[S.cut]; t.replaceChildren(el('p', { textContent: `Scan stopped after ${s} seconds: slow tissue ${slow} mL, core ${core} mL.` })); return; }
  const p = await pack(); if (S.one === 'mask') {
    if (S.mode === 'cases' && !S.res[1]) { t.replaceChildren(el('p', { textContent: 'The volumes appear after you answer.' })); return; }
    const a = areas(p), [x, y] = S.cover || [0, p.n], core = volume(a.core, a.ml, x, y), slow = volume(a.slow, a.ml, x, y); t.replaceChildren(el('p', { textContent: `Core ${ml(core)} mL. Slow tissue ${ml(slow)} mL.${slow >= core ? ` Mismatch ${ml(slow - core)} mL.` : ''}` })); return;
  }
  if (!S.at) { t.replaceChildren(el('p', { textContent: 'Tap a map to compare the numbers at a point with the other side. Black means no data.' })); return; }
  const val = (x, y, m) => { let s = 0, k = 0, top = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const X = (x | 0) + a, Y = (y | 0) + b, v = X >= 0 && X < W && Y >= 0 && Y < H ? p.raw[m[4]][S.z * A + Y * W + X] : 0; if (v) { s += (v - 1) / 254 * m[3]; k++; if (v > 254) top = 1; } } return k > 4 ? (top ? 'over ' : '') + (s / k).toFixed(1) : '–'; };
  const N = ['cbf', 'cbv', 'mtt', 'tmax'], [a, b] = spots(); t.replaceChildren(table(['', 'CBF', 'CBV', 'MTT, s', 'Tmax, s'], [['Yellow point', ...N.map(n => val(a[0], a[1], MAPS[n]))], ['Mirror point', ...N.map(n => val(b[0], b[1], MAPS[n]))]]));
}

/* ---------- controls ---------- */
let timer = 0; const stop = () => { clearInterval(timer); timer = 0; $('play').textContent = 'Play'; };
const play = () => { if (timer) return stop(); $('play').textContent = 'Pause'; timer = setInterval(() => { S.f = (S.f + 1) % D().T; $('f').value = S.f; draw(); }, 170); };
const PRE = [['Brain', 80, 40], ['Stroke', 40, 36]];
function controls() {
  const box = $('extra'), d = D(), r = (t, o, f) => { const i = el('input', { type: 'range', ...o }); i.value = o.value; const s = el('span', { textContent: t(+i.value) }); i.oninput = () => { s.textContent = t(+i.value); f(+i.value); }; return el('label', { className: 'slide' }, s, i); };
  const kind = S.ser === 'ctp' && !S.fig ? S.ctl : ''; if (box.dataset.k === kind + S.id) return; box.dataset.k = kind + S.id;
  const later = f => v => { f(v); clearTimeout(controls.t); controls.t = setTimeout(draw, 40); };
  box.replaceChildren(...(kind === 'cut' ? [r(v => `Scan stops at ${d.cut[v][0]} seconds`, { min: 0, max: d.cut.length - 1, step: 1, value: S.cut }, later(v => { S.cut = v; }))]
    : kind === 'thr' ? [r(v => `Core: CBF under ${v}%`, { min: 20, max: 45, step: 1, value: S.low }, later(v => { S.low = v; })), r(v => `Slow tissue: Tmax over ${v} seconds`, { min: 4, max: 10, step: .5, value: S.slow }, later(v => { S.slow = v; }))]
      : kind === 'cover' ? [r(v => `Slab of ${v * d.mm / 10} cm`, { min: 4, max: d.n, step: 1, value: S.cover ? S.cover[1] - S.cover[0] : d.n }, later(v => { const a = Math.min(d.n - v, 3); S.cover = [a, a + v]; }))] : []));
}
function sync() {
  const { ser } = S, d = D(); S.z = Math.max(0, Math.min(d.n - 1, S.z)); S.f = Math.max(0, Math.min(d.T - 1, S.f)); if (ser !== 'cine' || S.fig) stop();
  press($('ser'), ser); press($('mode'), S.mode); $('z').max = d.n - 1; $('z').value = S.z; $('f').max = d.T - 1; $('f').value = S.f;
  $('tabs').hidden = $('zrow').hidden = !!S.fig; $('frow').hidden = ser !== 'cine' || !!S.fig; $('pick').hidden = ser !== 'ctp' || S.ctl === 'cut' || !!S.fig; press($('pick'), S.one);
  $('win').hidden = ser !== 'ct' || !!S.fig; $('win').replaceChildren(...PRE.map(([t, a, b]) => el('button', { type: 'button', textContent: t + ' window', 'aria-pressed': a === S.win[0], onclick: () => { S.win = [a, b]; sync(); } })));
  $('line').hidden = !S.shown || !!S.fig || S.ctl === 'cut'; $('line').setAttribute('aria-pressed', S.line);
  $('mark').hidden = ser !== 'ct' || S.mode !== 'cases' || !S.res[2] || !C().arrow; $('mark').setAttribute('aria-pressed', S.arrow);
  $('cap').hidden = !S.fig; $('cap').textContent = S.fig ? LESSONS[S.lesson].cap : '';
  for (const b of $('ser').children) b.disabled = b.dataset.v === 'mri' && blind();
  controls(); draw();
}
const go = o => { Object.assign(S, o); sync(); };
$('ser').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) go({ ser: b.dataset.v, ...(b.dataset.v === 'mri' ? { shown: true, line: true } : {}) }); };
$('pick').onclick = e => { const b = e.target.closest('button'); if (b) go({ one: b.dataset.v }); };
$('line').onclick = () => go({ line: !S.line }); $('mark').onclick = () => go({ arrow: !S.arrow }); $('play').onclick = play;
$('f').oninput = e => { stop(); S.f = +e.target.value; draw(); };
const setZ = v => go({ z: v }); $('z').oninput = e => setZ(+e.target.value); $('dn').onclick = () => setZ(S.z - 1); $('up').onclick = () => setZ(S.z + 1);
$('scan').onkeydown = e => { const k = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); setZ(S.z + k); } };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { setZ(S.z + (roll < 0 ? 1 : -1)); roll = 0; } }, { passive: false });
$('scan').onclick = e => {
  if (S.ser === 'ct' || S.ser === 'mri' || S.ctl === 'cut' || (S.ser === 'ctp' && S.one === 'mask')) return; const b = $('scan').getBoundingClientRect(), x = (e.clientX - b.left) / b.width * CW, y = (e.clientY - b.top) / b.height * CH, f = frames().find(([a, c, w]) => x >= a && x < a + w && y >= c && y < c + w * H / W);
  if (f) { S.at = [Math.max(2, Math.min(W - 3, (x - f[0]) / f[2] * W | 0)), Math.max(2, Math.min(H - 3, (y - f[1]) / f[2] * W | 0))]; draw(); }
};
addEventListener('resize', () => { clearTimeout(plot.t); plot.t = setTimeout(() => plot().catch(() => {}), 120); });

/* ---------- lessons ---------- */
const fill = (t, id = S.id) => t.replace(/\{(core|slow)\}/g, (_, k) => ml(DATA[id].vol[k]));
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const cite = i => el('a', { href: SOURCES[i][1], textContent: shortCite(SOURCES[i][0]) });
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
function learn(P) {
  const i = S.lesson, l = LESSONS[i];
  P.replaceChildren(el('div', { className: 'card' }, el('h2', { textContent: l.t }), el('p', { textContent: l.c ? fill(l.p, l.c) : l.p }),
    l.link ? el('div', { className: 'btns' }, btn('CT', () => go({ ser: 'ct' })), btn('Core map', () => go({ ser: 'ctp', one: 'mask' })), btn('All four maps', () => go({ ser: 'ctp', one: 'all' })), btn('MRI', () => go({ ser: 'mri', shown: true }))) : '',
    l.ref ? el('p', { className: 'small' }, ...l.ref.flatMap((r, k) => [k ? '; ' : 'Source: ', cite(r)])) : '',
    el('div', { className: 'btns' }, i < LESSONS.length - 1 ? btn('Next lesson', () => { lesson(i + 1); $('mode').scrollIntoView({ block: 'nearest' }); }, 'go') : btn('Go to practice', () => mode('cases'), 'go'))),
  el('div', { className: 'list' }, ...LESSONS.flatMap((x, k) => [x.g ? el('h3', { textContent: x.g }) : null, el('button', { type: 'button', textContent: x.t, 'aria-pressed': k === i, onclick: () => { lesson(k); $('mode').scrollIntoView({ block: 'nearest' }); } })].filter(Boolean))));
}
function lesson(i) {
  const l = LESSONS[i]; stop(); Object.assign(S, { lesson: i, id: l.c || S.id, ser: l.s || S.ser, z: l.z ?? S.z, one: l.m || 'all', at: l.at || (l.s === 'cine' ? [44, 100] : null), f: l.f || 0, ctl: l.k || '', cut: 0, low: 30, slow: 6, cover: null, shown: false, line: true, res: [], fig: l.fig || 0, win: [40, 36] });
  if (l.k === 'cover') S.cover = [0, DATA[S.id].n]; panel(); sync(); if (l.play && !matchMedia('(prefers-reduced-motion: reduce)').matches) play();
}

/* ---------- practice ---------- */
const strip = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': c.id === S.id, onclick: () => open(c) }, `Case ${i + 1}`, done[c.id] != null ? el('small', {}, `${done[c.id]}/${full}`) : null)) : []));
const record = () => window.Neurountangled?.load?.(Object.entries(done).map(([k, v]) => [k, v / full])); record();
const answer = (c, k) => [quality(c.d), pattern(c.d.vol), c.ct][k];
function open(c) { stop(); Object.assign(S, { id: c.id, step: 0, res: [], ser: 'cine', z: c.z[0], f: 0, one: 'all', at: [c.d.free ? 50 : 118, 100], ctl: '', low: 30, slow: 6, cover: null, shown: false, line: true, fig: 0, arrow: false, win: [40, 36] }); strip(); panel(); sync(); }
function next(k) { S.step = k; const c = C(); if (k === 1) Object.assign(S, { ser: 'ctp', one: 'all', at: null }); if (k === 2) Object.assign(S, { ser: 'ct', at: null, win: [40, 36] }); if (c.z[k] != null) S.z = c.z[k]; panel(); sync(); }
function grade(k, pick) {
  const c = C(); S.res[k] = { pick, ok: right(answer(c, k), pick) };
  if (S.res.filter(Boolean).length === STEPS.length) { done[c.id] = Math.max(done[c.id] ?? 0, total(S.res)); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private mode */ } window.Neurountangled?.done?.(c.id, total(S.res) / full); Object.assign(S, { ser: 'mri', z: c.mz, shown: true }); strip(); }
  panel(); sync();
}
/* The first step that went wrong, because the later ones rest on it. */
function debrief(c) {
  const d = DEBRIEFS[c.id], k = S.res.findIndex(r => !r.ok), q = i => `“${STEPS[k].o[i].replace(/^./, x => x.toLowerCase())}”`;
  const missed = k < 0 ? 'Nothing. You read the raw scan, the maps and the CT correctly.' : `${['The raw scan', 'The maps', 'The plain CT'][k]}. You chose ${q(S.res[k].pick)}, and the better answer is ${q([answer(c, k)].flat()[0])}.${[' Look at it first, because it decides how far you can trust the maps.', '', ' It can show what the maps leave out.'][k]}`;
  return window.Neurountangled?.debrief?.({ id: c.id, most: d.most, missed, other: d.other, skills: { perfusion: S.res[0].ok && S.res[1].ok, early: S.res[2].ok }, to: d.to });
}
const said = (c, k) => [c.q, c.m, c.c][k];
function cases(P) {
  const c = C(), i = CASES.indexOf(c), d = c.d, end = !blind();
  const steps = STEPS.map((s, k) => {
    const r = S.res[k], on = k === S.step && !r, best = [answer(c, k)].flat();
    return el('div', { className: 'step' + (on || r ? '' : ' shut') }, el('h3', {}, s.t, r ? el('span', { className: r.ok ? 'ok' : 'bad', textContent: r.ok ? 'Correct' : 'Review' }) : null),
      ...(on ? [el('p', { className: 'hint', textContent: s.d }), el('div', { className: 'btns col' }, ...s.o.map((t, j) => btn(t, () => grade(k, j))))] : r ? [el('p', {}, r.ok ? '' : `You chose “${s.o[r.pick]}”. `, el('b', { textContent: s.o[best[0]] + '.' }), ' ' + fill(said(c, k))), k === 2 && c.arrow ? el('div', { className: 'btns' }, btn('Show it on the CT', () => { go({ ser: 'ct', z: c.z[2], win: [40, 36], arrow: true, line: false }); document.querySelector('.viewer').scrollIntoView({ block: 'nearest' }); })) : null, k === S.step && !end ? el('div', { className: 'btns' }, btn('Next: ' + STEPS[k + 1].t.toLowerCase(), () => next(k + 1), 'go')) : null] : []).filter(Boolean));
  });
  P.replaceChildren(el('h2', { textContent: `${d.age}-year-old ${d.sex === 'M' ? 'man' : 'woman'}, NIHSS ${d.nihss}` }), ...steps, ...(end ? [el('div', { className: 'total' }, el('div', { className: 'score' }, `${total(S.res)}`, el('small', {}, ` of ${full}`)), el('h3', { textContent: 'What the MRI showed' }), el('p', { textContent: fill(c.e) }), el('p', { className: 'small', textContent: 'The MRI was done days later, after treatment. It shows the final infarct, not the core at the time of the CT. The yellow line marks it on every scan.' }), debrief(c),
    el('div', { className: 'btns' }, i < CASES.length - 1 ? btn('Next case', () => { open(CASES[i + 1]); $('mode').scrollIntoView({ block: 'nearest' }); }, 'go') : null, btn('Try again', () => open(c))))] : []));
}
const panel = () => { document.querySelector('.work').dataset.mode = S.mode; (S.mode === 'learn' ? learn : cases)($('panel')); };
function mode(v) { if (v === S.mode) return; S.mode = v; if (v === 'learn') { strip(); lesson(S.lesson); } else open(CASES.find(c => done[c.id] == null) || CASES[0]); }
$('mode').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) mode(v); };
$('src').append(...SOURCES.map(s => el('li', {}, s[0] + '. ', el('a', { href: s[1], textContent: s[1].replace('https://doi.org/', 'doi:') }))));
$('from').append(...[...new Set([...LESSONS.map(l => l.c).filter(Boolean), ...CASES.map(c => c.id)])].map(id => { const k = CASES.findIndex(c => c.id === id), l = LESSONS.findIndex(x => x.c === id), d = DATA[id]; return el('tr', {}, el('th', { scope: 'row', textContent: k < 0 ? LESSONS[l].t : `Case ${k + 1}` }), el('td', { textContent: d.src }), el('td', { textContent: `${d.n} × ${d.mm} mm` }), el('td', { textContent: `${DATA[id].full ? 55 : d.secs} s` })); }));
window.reader = { S, open, lesson, next, grade, go, areas, pack, volume, answer, CASES, LESSONS };
strip(); lesson(0); document.fonts?.ready.then(() => draw());
