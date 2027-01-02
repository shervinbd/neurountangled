import { CASES, SITES, SIGNS, DANGERS, CAUSES, CLUES, SERIES, SCANS, LESSONS, SOURCES, origin } from './cases.js?v=20261231side';
import { len, abc2, square, gradeMeasure, gradeSigns, gradeDanger, spread, gradeWhere, phase, undo, PHASES } from './logic.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
const $ = i => document.getElementById(i), P = 960, COL = 6;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const btn = (t, f, cls = '', dis = false) => el('button', { type: 'button', textContent: t, onclick: f, className: cls, disabled: dis });
const para = (t, c = '') => el('p', { textContent: t, className: c });
const KEY = 'hemorrhage-ct-done';
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
done = Object.fromEntries(Object.entries(done).filter(([, v]) => /\/(1|9)(, danger missed)?$/.test(v))); // drops scores from older scales
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => { const [a, b] = v.split(',')[0].split('/'); return [k, a / b]; })); record();
const save = (id, v) => { const [a, b] = v.split(',')[0].split('/'); window.Neurountangled?.tried?.(id, v.includes('danger') ? 0 : a / b); done[id] = v; record(); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private mode */ } strip(); };
// S is plain JSON so that a new version of the page can restore it. c, clue and lesson are indexes.
let S = { mode: 'learn', c: 0, clue: 0, lesson: 0, z: 0, ww: 80, wl: 40, zoom: null, out: false, step: 0, res: [], side: '', a: null, b: null, A: null, B: null, az: null, lo: null, hi: null, picks: [], pick: null, ser: 0, probe: null, labels: false, axes: false };
const C = () => CASES[S.c];
const measuring = () => S.mode === 'cases' && S.step === 1 && !S.res[1];
const pen = () => measuring() && ['a', 'b'].includes(phase(S)) ? phase(S) : ''; // the line being drawn. The slice is locked meanwhile
const V = () => S.mode === 'clues' ? SCANS[`${CLUES[S.clue].id}-${SERIES[S.ser].k}`] : S.mode === 'learn' && SCANS[LESSONS[S.lesson].v] || C(); // scan on screen
const hu = (v, c = V()) => v * (c.st || 1) + (c.lo ?? -40);

/* ---------- scan ---------- */
const files = {}, tiles = new Map(), ctx = $('scan').getContext('2d'); let job = 0;
const get = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
const cv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function tile(n, z, s) {
  const k = `${n}/${z}`; if (tiles.has(k)) return tiles.get(k);
  const im = await get(n), g = cv(s).getContext('2d', { willReadFrequently: true }); g.drawImage(im, z % COL * s, (z / COL | 0) * s, s, s, 0, 0, s, s);
  const d = g.getImageData(0, 0, s, s).data, o = new Uint8Array(s * s); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; if (tiles.size > 90) tiles.clear(); tiles.set(k, o); return o;
}
const view = () => { const s = V().S, f = P / s; if (!S.zoom) return { f, x: 0, y: 0 }; const w = s / 2; return { f: f * 2, x: Math.min(s - w, Math.max(0, S.zoom[0] - w / 2)), y: Math.min(s - w, Math.max(0, S.zoom[1] - w / 2)) }; };
const toPx = ([x, y]) => { const v = view(); return [(x - v.x) * v.f, (y - v.y) * v.f]; };
function label(x, y, t, c = '#fff') { ctx.font = '600 30px "Figtree",sans-serif'; const w = ctx.measureText(t).width + 20; x = Math.min(P - w - 6, Math.max(6, x)); y = Math.min(P - 12, Math.max(40, y)); ctx.fillStyle = '#161617e6'; ctx.fillRect(x, y - 31, w, 42); ctx.fillStyle = c; ctx.fillText(t, x + 10, y); }
function line(l, t, c, dash = []) { const [p, q] = l.map(toPx); ctx.strokeStyle = c; ctx.lineWidth = 4; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; for (const e of [p, q]) { ctx.beginPath(); ctx.arc(...e, 8, 0, 7); ctx.fill(); } if (t) label(Math.max(p[0], q[0]) + 14, (p[0] > q[0] ? p : q)[1], t, c); }
async function draw() {
  const me = ++job, c = V(), late = setTimeout(() => { if (me === job) { $('wait').hidden = false; $('wait').textContent = 'Loading the scan'; } }, 150);
  try {
    const [d, m] = await Promise.all([tile(c.id, S.z, c.S), S.out ? tile(c.id + '-m', S.z, c.S) : null]); if (me !== job) return; clearTimeout(late); $('wait').hidden = true;
    const s = c.S, im = new ImageData(s, s), D = im.data, lo = S.wl - S.ww / 2, v = view();
    for (let i = 0; i < d.length; i++) { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = d[i] > 250 ? 255 : (hu(d[i], c) - lo) / S.ww * 255; D[i * 4 + 3] = 255; }
    if (m) for (let y = 1; y < s - 1; y++) for (let x = 1; x < s - 1; x++) { const i = y * s + x; if (m[i] && !(m[i - 1] && m[i + 1] && m[i - s] && m[i + s])) { D[i * 4] = 255; D[i * 4 + 1] = 96; D[i * 4 + 2] = 48; } }
    const t = cv(s); t.getContext('2d').putImageData(im, 0, 0); ctx.imageSmoothingQuality = 'high'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, P, P); ctx.drawImage(t, v.x, v.y, P / v.f, P / v.f, 0, 0, P, P);
    const refs = S.axes && c.k != null && S.z === c.k; if (refs) { line(c.pa, `A ${c.A.toFixed(0)} mm`, '#7fd4ff'); line(c.pb, `B ${c.B.toFixed(0)} mm`, '#7dffb0'); }
    if (S.mode === 'cases' && S.step === 1 && S.az === S.z && !(S.axes && S.res[1])) { if (S.a) line(S.a, `A ${len(S.a, c.mm).toFixed(0)} mm`, '#ffb938'); if (S.b) line(S.b, `B ${len(S.b, c.mm).toFixed(0)} mm`, '#ffb938'); }
    let nth = 0; if (S.labels) for (const [z, x, y, w] of S.labels === 'd' ? c.dmarks : c.marks) if (z === S.z) { const [X, Y] = toPx([x, y]), up = Y > 190 && !nth++; ctx.strokeStyle = '#ffb938'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, 9, 0, 7); const L = x > c.S / 2, TX = X + (L ? 70 : -70), TY = Y + (up ? -90 : 100); ctx.moveTo(X, Y); ctx.lineTo(TX, TY); ctx.stroke(); ctx.font = '600 30px "Figtree",sans-serif'; const W = ctx.measureText(w).width + 20; label(L ? TX - 20 : TX - W + 20, TY, w, '#ffb938'); }
    if (S.probe && S.probe.z === S.z) { const [X, Y] = toPx(S.probe.p); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, 2 / c.mm * v.f, 0, 7); ctx.stroke(); label(X + 24, Y + 44, S.probe.hu > (c.vessels ? 600 : 175) ? 'Bone' : `${S.probe.hu} HU (${S.probe.lo} to ${S.probe.hi})`); }
    $('lvl').textContent = `Slice ${S.z + 1} of ${c.nz}, ${c.dz || 5} mm`;
  } catch { clearTimeout(late); if (me === job) { $('wait').hidden = false; $('wait').textContent = 'The scan could not be loaded. Check the connection and try again.'; } }
}
/* ---------- viewer controls ---------- */
const PRE = [['80,40', 'Brain'], ['60,50', 'Blood']], VES = ['400,150', 'Vessels'];
const figure = () => S.mode === 'learn' && LESSONS[S.lesson].img ? LESSONS[S.lesson] : null; // published figure on screen instead of a scan
const count = () => figure() ? 1 : V().nz;
function series(i) { // same head and same slices in every series, so slice and zoom stay
  const [ww, wl] = SERIES[S.ser].k !== 'ct' && SERIES[i].k !== 'ct' ? [S.ww, S.wl] : (SERIES[i].k === 'ct' ? PRE[0] : VES)[0].split(',').map(Number);
  go({ ser: i, ww, wl, probe: null });
}
function sync() {
  const f = figure(), c = V(), q = S.mode === 'clues' && CLUES[S.clue], n = count(); press($('mode'), S.mode); $('fig').hidden = !f; $('ctl').hidden = n < 2; $('lvl').hidden = n < 2; $('tag').hidden = !!f || !c.tag; $('tag').textContent = c.tag || ''; $('scan').style.visibility = f ? 'hidden' : ''; document.querySelector('.screen').dataset.img = !f && (q || c.tag) ? 'added' : 'real';
  for (const b of document.querySelectorAll('.screen b,.win,.opts')) b.hidden = !!f;
  $('ser').hidden = $('cap').hidden = !q; if (q) { $('ser').replaceChildren(...SERIES.map((s, i) => el('button', { type: 'button', textContent: s.t, 'data-v': String(i), onclick: () => series(i) }))); press($('ser'), String(S.ser)); $('cap').textContent = SERIES[S.ser].note; }
  $('z').max = n - 1; $('z').value = S.z; for (const k of ['z', 'dn', 'upb']) $(k).disabled = !!pen(); guide();
  if (f) { job++; $('wait').hidden = true; $('fig').src = `figs/${f.img}.webp`; $('fig').alt = f.alt; return; }
  $('pre').replaceChildren(...[...(c.vessels ? [VES] : []), ...PRE].map(([v, t]) => el('button', { type: 'button', textContent: t, 'data-v': v }))); $('ww').max = c.vessels ? 800 : 150; $('wl').max = c.vessels ? 300 : 80;
  press($('pre'), `${S.ww},${S.wl}`); $('ww').value = S.ww; $('wl').value = S.wl; $('wwo').textContent = S.ww; $('wlo').textContent = S.wl;
  $('zoom').setAttribute('aria-pressed', !!S.zoom); $('zoom').textContent = S.zoom ? 'Zoom out' : 'Zoom in'; const open = c.k != null && (S.mode === 'learn' || !!S.res[1]); $('out').hidden = !open; if (!open) S.out = false; $('out').setAttribute('aria-pressed', S.out);
  $('scan').classList.toggle('pen', !!pen()); draw();
}
const go = o => { Object.assign(S, o); sync(); };
const move = d => pen() || go({ z: Math.max(0, Math.min(count() - 1, S.z + d)) });
$('pre').onclick = e => { const b = e.target.closest('button'); if (b) { const [ww, wl] = b.dataset.v.split(',').map(Number); go({ ww, wl }); } };
$('z').oninput = e => go({ z: +e.target.value }); $('ww').oninput = e => go({ ww: +e.target.value }); $('wl').oninput = e => go({ wl: +e.target.value });
$('dn').onclick = e => { e.preventDefault(); move(-1); }; $('upb').onclick = e => { e.preventDefault(); move(1); };
$('zoom').onclick = () => go({ zoom: S.zoom ? null : S.probe?.p || (S.a ? S.a[0] : [V().S / 2, V().S / 2]) }); $('out').onclick = () => go({ out: !S.out });
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); move(d); } };
let roll = 0; document.querySelector('.screen').addEventListener('wheel', e => { if (e.ctrlKey || count() < 2) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { move(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
const at = e => { const b = $('scan').getBoundingClientRect(), v = view(); return [(e.clientX - b.left) / b.width * P / v.f + v.x, (e.clientY - b.top) / b.height * P / v.f + v.y]; };
let from = null, drew = false, slip = false; // slip: the last try was a tap, not a line
$('scan').onpointerdown = e => { drew = false; const t = pen(); if (!t || e.button) return; drew = true; slip = false; from = at(e); $('scan').setPointerCapture(e.pointerId); S[t] = [from, from]; };
$('scan').onpointermove = e => { if (!from) return; const p = at(e); if (pen() === 'a') S.a = [from, p]; else S.b = [from, square(S.a, from, p)]; draw(); };
$('scan').onpointercancel = () => { if (from) { from = null; S[pen()] = null; draw(); } };
$('scan').onpointerup = () => { if (!from) return; from = null; const t = pen(), L = len(S[t], C().mm); if (L < 3) { S[t] = null; slip = true; } else S[t.toUpperCase()] = Math.round(L); panel(); sync(); };
$('scan').onclick = async e => {
  if (drew || pen() || figure()) return;
  const c = V(), z = S.z, [x, y] = at(e), d = await tile(c.id, z, c.S), r = 2 / c.mm; const q = [];
  for (let j = Math.ceil(y - r); j <= y + r; j++) for (let i = Math.ceil(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < c.S && j < c.S && (i - x) ** 2 + (j - y) ** 2 <= r * r) q.push(hu(d[j * c.S + i], c));
  go({ probe: q.length ? { p: [x, y], z, ...spread(q) } : null });
};

/* ---------- measure and read ---------- */
const fresh = { step: 0, res: [], side: '', a: null, b: null, A: null, B: null, az: null, lo: null, hi: null, picks: [], probe: null, labels: false, axes: false, out: false, zoom: null };
const open = i => { Object.assign(S, structuredClone(fresh), { c: i, z: Math.floor(CASES[i].nz * .2), ww: 80, wl: 40 }); strip(); panel(); sync(); };
const STEPS = ['Where is the bleed?', 'Measure it', 'Check for danger', 'Find the expansion signs'];
const say = (ok, t, part) => el('p', {}, el('b', { className: ok ? 'ok' : 'bad', textContent: ok ? 'Correct. ' : part ? 'Partly right. ' : 'Not quite. ' }), t);
function grade(i, r) { S.res[i] = r; if (i === 3) save(C().id, `${S.res.reduce((a, x) => a + x.pts, 0)}/9${S.res[2].miss.length ? ', danger missed' : ''}`); panel(); sync(); }
const next = i => { S.step = i; Object.assign(S, { labels: false, axes: false, out: false, probe: null }); S.picks = []; if (i === 3) Object.assign(S, { ww: 60, wl: 50 }); panel(); sync(); if (i === 1) show(document.querySelector('.viewer')); };
const show = e => { if (innerWidth < 900) e?.scrollIntoView({ block: 'start' }); }; // on a phone the scan and the text are not on screen together
// One instruction at a time, under the scan. Each entry: what to do, the button, and what it sets.
const GUIDE = {
  slice: () => ['Scroll to the slice where the clot looks largest.', `Use slice ${S.z + 1}`, { az: S.z }],
  a: () => ['Drag along the longest line across the clot.'],
  b: () => ['Now drag across the widest part. The line stays at a right angle to the first.'],
  lo: () => ['Scroll down to the lowest slice that still shows the clot.', `Slice ${S.z + 1} is the lowest`, { lo: S.z, z: S.az }, S.z > S.az],
  hi: () => ['Scroll up to the highest slice that still shows the clot.', `Slice ${S.z + 1} is the highest`, { hi: S.z }, S.z < S.az],
  check: () => ['That is everything. See how close you are.', 'Check my measurement'],
};
function guide() {
  const g = $('guide'), on = measuring(); g.hidden = !on; if (!on) { g.replaceChildren(); return; }
  const p = phase(S), [t, b, set, no] = GUIDE[p](), had = g.contains(document.activeElement) && document.activeElement.id, k = PHASES.indexOf(p);
  const act = () => { if (set) { go({ ...set, probe: null }); panel(); } else check(); };
  g.replaceChildren(el('p', {}, k < 5 ? el('b', {}, `Step ${k + 1} of 5. `) : null, slip && pen() ? 'That was a tap. Press, hold and drag to draw a line.' : t),
    el('div', {}, b ? el('button', { type: 'button', id: 'gdo', className: 'do', textContent: b, disabled: !!no, onclick: act }) : null, k ? el('button', { type: 'button', id: 'gback', textContent: 'Back', onclick: () => { slip = false; const u = undo(S); Object.assign(S, u); if (pen() || phase(S) === 'slice') S.z = S.az ?? S.z; panel(); sync(); } }) : null));
  if (had) ($(had) && !$(had).disabled ? $(had) : $('gback'))?.focus();
}
function check() { const g = gradeMeasure(C(), { A: S.A, B: S.B, n: S.hi - S.lo + 1, k: S.az }); Object.assign(S, { z: C().k, axes: true, out: true, probe: null }); grade(1, g); show(document.querySelectorAll('.step')[1]); }
const typed = k => el('details', {}, el('summary', {}, 'Cannot draw? Type the length'), el('div', { className: 'type' }, el('input', { id: 'typ', type: 'number', inputMode: 'numeric', min: 3, max: 200, 'aria-label': `Line ${k.toUpperCase()} in millimeters` }), el('span', {}, 'mm'), btn('Use it', () => { const v = +$('typ').value; if (v >= 3 && v <= 200) { S[k.toUpperCase()] = v; S[k] = null; panel(); sync(); } })));
const chips = L => el('div', { className: 'signs' }, ...Object.entries(L).map(([k, [t, d]]) => el('button', { type: 'button', 'aria-pressed': S.picks.includes(k), onclick: () => { S.picks = S.picks.includes(k) ? S.picks.filter(x => x !== k) : [...S.picks, k]; panel(); } }, el('b', {}, t), el('span', {}, d))));
const DO = [
  () => [para('Scroll up from the skull base.', 'hint'), el('div', { className: 'btns' }, ...[['R', 'Right side'], ['M', 'Midline'], ['L', 'Left side']].map(([v, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': S.side === v, onclick: () => { S.side = v; panel(); } }))),
    el('div', { className: 'btns' }, ...Object.entries(SITES).map(([k, t]) => btn(t, () => { const g = gradeWhere(C(), S.side, k); S.z = C().k; grade(0, g); }, '', !S.side))), S.side ? null : para('Choose the side first, then the site.', 'hint')],
  () => { const p = phase(S), at = PHASES.indexOf(p), c = C(), rows = [['Largest slice', S.az != null && `${S.az + 1}`], ['A, the longest line', S.A && `${S.A} mm`], ['B, across it', S.B && `${S.B} mm`], ['Lowest slice with clot', S.lo != null && `${S.lo + 1}`], ['Highest slice with clot', S.hi != null && `${S.hi + 1}`]], n = S.hi - S.lo + 1;
    return [para('Follow the yellow box under the scan. Measure only the clot in the brain tissue, not blood in the ventricles.', 'hint'), el('ol', { className: 'todo' }, ...rows.map(([t, v], i) => el('li', { className: i < at ? 'did' : i === at ? 'now' : '', ...(i === at ? { 'aria-current': 'step' } : {}) }, el('span', {}, t), el('b', {}, v || '')))), pen() ? typed(p) : null,
      p === 'check' ? el('p', { className: 'sum' }, `The clot is on ${n} ${n === 1 ? 'slice' : 'slices'} of ${c.dz} mm, so C is ${+(n * c.dz).toFixed(0)} mm.`, el('br'), el('b', {}, `A × B × C ÷ 2 = ${mL(abc2(S.A, S.B, n, c.dz))}`)) : null]; },
  () => [para('Scroll the whole scan. Choose every danger sign you see. If there are none, choose nothing. A miss costs both points.', 'hint'), chips(DANGERS),
    el('div', { className: 'btns' }, btn(S.picks.length ? 'Check for danger' : 'There are none', () => { const g = gradeDanger(C(), S.picks); S.labels = 'd'; if (C().dmarks[0]) S.z = C().dmarks[0][0]; S.probe = null; grade(2, g); }, 'go'))],
  () => [para('Choose every sign you see. If there are none, choose nothing. Tap the scan to compare densities.', 'hint'), chips(SIGNS),
    el('div', { className: 'btns' }, btn(S.picks.length ? 'Check my signs' : 'There are none', () => { const g = gradeSigns(C(), S.picks); S.labels = true; if (C().marks[0]) S.z = C().marks[0][0]; S.probe = null; grade(3, g); }, 'go'))],
];
const mL = v => `${v < 10 ? v.toFixed(1) : v.toFixed(0)} mL`;
const bar = (t, v, max, cls = '') => { const i = el('i'); i.style.width = `${Math.max(2, v / max * 100)}%`; return el('div', { className: cls }, el('span', {}, t), el('b', {}, mL(v)), i); };
// Why the formula and the traced volume differ in this case.
const gap = (r, c) => { const d = Math.round((r.yours / r.traced - 1) * 100), big = Math.abs(d) >= 10; return `Your volume is ${d ? `${Math.abs(d)}% ${d > 0 ? 'above' : 'below'}` : 'equal to'} the traced one. ${!r.ok ? 'Look first at the parts marked Off.' : c.yes.includes('irr') ? 'This clot has an irregular edge, and the formula treats it as a smooth ellipsoid. Compare the outline with your lines.' : big ? `Your lines match, so most of the gap comes from the formula. It assumes a smooth ellipsoid${d > 0 ? ' and counts small end slices fully' : ''}.` : 'This clot is close to an ellipsoid, so the formula works well.'}`; };
const about = id => { const [d, t] = origin(id); return el('details', { className: 'orig' }, el('summary', {}, 'About this scan'), para(`${d}. ${t}`)); };
const names = (a, L = SIGNS) => a.map(k => L[k][0].toLowerCase()).join(', ');
const TOLD = [
  r => [say(r.ok, C().where, r.s || r.p), r.s ? null : para(`Check the side: the left of the image is the patient’s right.`)],
  r => { const c = C(), m = Math.max(r.yours, r.traced), n = S.hi - S.lo + 1, mine = S.a || S.b, turn = v => btn(v ? 'Reference lines' : 'My lines', () => { Object.assign(S, { axes: v, z: v ? c.k : S.az, probe: null }); panel(); sync(); });
    const row = (t, ok, you, ref) => el('tr', {}, el('th', { scope: 'row' }, t), el('td', {}, you), el('td', {}, ref), el('td', { className: ok ? 'ok' : 'bad' }, ok ? 'Correct' : 'Off'));
    return [say(r.ok, r.ok ? 'All four parts match.' : `${r.pts} of 4 parts match.`, r.pts),
      el('table', { className: 'cmp' }, el('thead', {}, el('tr', {}, ...['', 'You', 'Reference', ''].map(t => el('td', {}, t)))), el('tbody', {}, row('Largest slice', r.slice, S.az + 1, c.ks.map(k => k + 1).join(' or ')), row('A', r.a, `${S.A} mm`, `${c.A.toFixed(0)} mm`), row('B', r.b, `${S.B} mm`, `${c.B.toFixed(0)} mm`), row('Slices with clot', r.s, n, c.n))),
      mine && S.step === 1 ? el('div', { className: 'btns' }, ...[true, false].map(v => { const b = turn(v); b.setAttribute('aria-pressed', S.axes === v); return b; })) : null,
      el('div', { className: 'bars' }, bar('Your volume', r.yours, m), bar(c.tag ? 'True volume of the created clot' : 'Volume traced slice by slice', r.traced, m, 't')), para(gap(r, c)),
      el('details', {}, el('summary', {}, 'More about these numbers'), para(`With the reference lines the formula gives ${mL(r.ref)}. In the original method the small end slices count half or not at all, which gives ${mL(r.weighted)}. Compare scans with the same method.`), para(`Counted as correct: a slice with at least 90% of the largest area, A within 15% or 3 mm, B within 20% or 3 mm, and the slice count within one. Readings inside those limits give ${r.range[0].toFixed(0)} to ${r.range[1].toFixed(0)} mL, so report the volume as an estimate.`), para('The formula assumes an ellipsoid, so it drifts from the traced volume when the clot is irregular or small.'))]; },
  r => [say(r.ok, C().dsay, r.pts), r.miss.length ? el('p', { className: 'bad' }, `Missed danger: ${names(r.miss, DANGERS)}.`) : null, C().danger.length ? el('p', {}, el('b', {}, 'A danger sign needs help now. Call before you finish the reading.')) : null, r.extra.length ? para(`Chosen but not present: ${names(r.extra, DANGERS)}.`) : null, r.either.length ? para(`Arguable, so not scored: ${names(r.either, DANGERS)}.`) : null, C().dmarks.length ? el('div', { className: 'btns' }, ...C().dmarks.map(m => btn(`${m[3]}, slice ${m[0] + 1}`, () => go({ z: m[0], labels: 'd', axes: false, probe: null })))) : null],
  r => [say(r.ok, C().signs, r.pts), r.miss.length ? para(`Missed: ${names(r.miss)}.`) : null, r.extra.length ? para(`Chosen but not present: ${names(r.extra)}.`) : null, r.either.length ? para(`Arguable, so not scored: ${names(r.either)}.`) : null, C().marks.length ? el('div', { className: 'btns' }, ...C().marks.map(m => btn(`${m[3]}, slice ${m[0] + 1}`, () => go({ z: m[0], labels: true, axes: false, probe: null })))) : null],
];
/* ---------- debrief ---------- */
// What was overlooked, the most dangerous first.
function debrief() {
  const c = C(), d = DEBRIEFS[c.id], [w, m, g, x] = S.res;
  const missed = g.miss.length ? `A danger sign: ${names(g.miss, DANGERS)}. Look for these before you measure anything.`
    : !w.ok ? w.s ? 'The site. Follow the clot up and down through the slices before you name it.' : 'The side. The left of the image is the patient’s right.'
    : x.miss.length ? `A sign that the bleed may grow: ${names(x.miss)}.`
    : m.pts < 3 ? `The size. Your volume was ${mL(m.yours)}, and the traced one is ${mL(m.traced)}.`
    : g.extra.length || x.extra.length ? `Nothing, but you called something that is not there: ${[g.extra.length && names(g.extra, DANGERS), x.extra.length && names(x.extra)].filter(Boolean).join(', ')}.` : 'Nothing. You found everything that is scored here.';
  return window.Neurountangled?.debrief?.({ id: c.id, most: d.most, missed, other: d.other || c.next, skills: { site: w.ok, danger: !g.miss.length, grow: !x.miss.length } });
}
function clueDebrief(q, why) {
  const d = DEBRIEFS[q.id], ok = S.pick === q.right, low = i => CAUSES[i].toLowerCase().replace(': ', ', only '), seen = SERIES.flatMap(s => q.marks[s.k].map(m => `${m[3][0].toLowerCase()}${m[3].slice(1)} (${s.t}, slice ${m[0] + 1})`));
  return window.Neurountangled?.debrief?.({ id: q.id, most: why, missed: ok ? 'Nothing. You named the cause.' : `You chose ${low(S.pick)}. Go back to what speaks for ${low(q.right)}: ${seen.join('; ')}.`, other: d.other || q.mind, skills: { bleed: ok }, to: d.to });
}
/* ---------- panels ---------- */
const strip = () => { const L = S.mode === 'cases' ? CASES : S.mode === 'clues' ? CLUES : [], cur = S.mode === 'cases' ? S.c : S.clue; $('strip').replaceChildren(...L.map((c, i) => el('button', { type: 'button', 'aria-pressed': i === cur, onclick: () => (S.mode === 'cases' ? open : clue)(i) }, `Case ${i + 1}`, done[c.id] ? el('small', {}, done[c.id]) : null))); };
function panel() {
  if (S.mode === 'learn') return learn(); if (S.mode === 'clues') return cluePanel();
  const end = !!S.res[3], had = document.activeElement?.id;
  $('panel').replaceChildren(el('h2', { textContent: C().who }), ...STEPS.map((t, k) => { const r = S.res[k], on = k === S.step || r; return el('div', { className: 'step' + (on ? '' : ' shut') }, el('h3', {}, t, r ? el('span', { className: r.ok ? 'ok' : 'bad', textContent: r.ok ? 'Correct' : r.pts ? 'Close' : 'Incorrect' }) : null), ...(r ? TOLD[k](r) : on ? DO[k]() : []).filter(Boolean), r && k === S.step && k < 3 ? el('div', { className: 'btns' }, btn(['Next: measure it', 'Next: check for danger', 'Next: expansion signs'][k], () => next(k + 1), 'go')) : null); }),
    ...(end ? [el('div', { className: 'total' }, el('div', { className: 'score' }, done[C().id].split(',')[0].replace('/', ' of ')), S.res[2].miss.length ? el('p', { className: 'bad' }, el('b', {}, 'You missed a danger sign: '), `${names(S.res[2].miss, DANGERS)}. No other points make up for this, so read the case again.`) : null, para('The site counts one point, measuring four, danger signs two and expansion signs two.'), debrief(), el('h3', {}, 'Next: CTA of the head'), para('On this site every patient with a brain hemorrhage gets one. Look for an aneurysm, an arteriovenous malformation or another vessel lesion, and for a spot sign.'), window.Neurountangled?.debrief ? null : para(C().next), el('div', { className: 'btns' }, S.c < CASES.length - 1 ? btn('Next case', () => open(S.c + 1), 'go') : btn('Go to Find the cause', () => mode('clues'), 'go'), btn('Try again', () => open(S.c))))] : []), ...(end ? [about(C().id)] : [])); // it names the findings of the created cases, so only at the end
  if (had) $(had)?.focus();
}
const clue = i => { Object.assign(S, structuredClone(fresh), { clue: i, pick: null, ser: 0, z: 12, ww: 80, wl: 40 }); strip(); panel(); sync(); };
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const link = (i, t) => el('a', { href: 'https://doi.org/' + SOURCES[i][1], textContent: t || shortCite(SOURCES[i][0]) });
function cluePanel() {
  const q = CLUES[S.clue], r = S.pick != null, why = [q.why, ...(q.ref != null ? [' (', ...[].concat(q.ref).flatMap((k, i) => [i ? '; ' : '', link(k)]), ')'] : [])], deb = r && clueDebrief(q, why);
  $('panel').replaceChildren(el('h2', { textContent: q.who }), para('Created case: the pathology was added to a real scan by computer. It teaches the pattern, not how often CTA or CTV finds it.', 'hint'), el('div', { className: 'step' }, el('h3', {}, 'What is the most likely cause?', r ? el('span', { className: S.pick === q.right ? 'ok' : 'bad', textContent: S.pick === q.right ? 'Correct' : 'Incorrect' }) : null),
    ...(r ? [say(S.pick === q.right, `${CAUSES[q.right]}.`), S.pick === q.right ? null : para(`You chose ${CAUSES[S.pick].toLowerCase()}.`),
      el('dl', { className: 'find' }, ...SERIES.flatMap((s, i) => [el('dt', {}, s.t), el('dd', {}, q.say[i], q.marks[s.k].length ? el('div', { className: 'btns' }, ...q.marks[s.k].map(m => btn(`${m[3]}, slice ${m[0] + 1}`, () => { series(i); go({ z: m[0], labels: true }); }))) : null)]), el('dt', {}, 'Confirm with'), el('dd', {}, q.say[3]), ...(deb && !DEBRIEFS[q.id].other ? [] : [el('dt', {}, 'Keep in mind'), el('dd', {}, q.mind)])),
      deb || el('p', { className: 'src' }, ...why),
      about(q.id), el('p', { className: 'hint src' }, q.read ? 'Further reading: ' : 'A real published example: ', link(q.like), '.'), el('div', { className: 'btns' }, S.clue < CLUES.length - 1 ? btn('Next case', () => clue(S.clue + 1), 'go') : null, btn('Try again', () => clue(S.clue)))]
      : [para('Scroll the CT, then open CTA and CTV. All three show the same slice.', 'hint'), el('div', { className: 'btns' }, ...CAUSES.map((t, i) => btn(t, () => { S.pick = i; S.labels = true; save(q.id, i === q.right ? '1/1' : '0/1'); panel(); sync(); })))]).filter(Boolean)));
}
function learn() {
  $('panel').replaceChildren(el('h2', { textContent: 'What to look for' }), el('div', { className: 'list' }, ...LESSONS.flatMap((l, i) => [el('button', { type: 'button', textContent: l.t, 'aria-pressed': i === S.lesson, onclick: () => lesson(i) }), i === S.lesson ? el('div', {}, l.p, el('br'), link(l.ref), ...[l.also ?? []].flat().flatMap(k => [', ', link(k)]), l.credit != null ? el('p', { className: 'hint' }, 'Image: ', link(l.credit), l.credit === 24 ? ', CC BY-NC-SA 4.0.' : ', CC BY.') : null) : null].filter(Boolean))));
}
function lesson(i) { const l = LESSONS[i], k = l.c ? CASES.findIndex(c => c.id === l.c) : S.c; Object.assign(S, structuredClone(fresh), { lesson: i, c: k, z: l.z ?? 0, ww: l.m ? 60 : 80, wl: l.m ? 50 : 40, labels: l.danger ? 'd' : !!l.m, axes: !!l.axes, out: !!l.axes }); panel(); sync(); }
function mode(v) { S.mode = v; const f = L => Math.max(0, L.findIndex(c => !done[c.id])); if (v === 'learn') { strip(); lesson(S.lesson); } else if (v === 'clues') clue(f(CLUES)); else open(f(CASES)); }
$('mode').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== S.mode) mode(v); };
$('src').append(...SOURCES.map((s, i) => el('li', {}, s[0] + '. ', link(i, 'doi:' + s[1]))));
window.reader = { get S() { return S; }, open, next, mode, clue, lesson, CASES, CLUES, SERIES, LESSONS, SCANS, series };
function start(d) { if (d?.mode && CASES[d.c] && CLUES[d.clue] && SERIES[d.ser] && LESSONS[d.lesson]) { S = { ...S, ...d, ...('lo' in d ? {} : structuredClone(fresh)) }; strip(); panel(); sync(); } else mode('learn'); }
const hot = window.claude?.hot; hot?.snapshot?.(() => S); hot?.ready ? hot.ready(start) : start(hot?.data);
document.fonts?.ready.then(() => { if (!figure()) draw(); });
