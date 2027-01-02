import { CASES, MIMICS, SIG, READS, REAL, NEXT, LIKE, SOURCES } from './cases.js?v=20261231side';
import { CHAPTERS, LOOK } from './lessons.js?v=20261231side';
import { paint, DOTS, BLEED, DEADS, stageAt, nameBleed, nameInfarct, curve } from './model.js?v=20261231side';
import { FULL, mirror, readAt, spread, MIXED, sureSay, gradeSpot, hits, gradeSignals, gradeRead, total } from './logic.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
const $ = i => document.getElementById(i), W = 416, H = 516, COL = 6;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const btn = (t, f, cls = '', dis = false) => el('button', { type: 'button', textContent: t, onclick: f, className: cls, disabled: dis });
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const KEY = 'stroke-mri-scores-1', SEEN = 'stroke-mri-lessons-3';
let done = load(KEY, {}), seen = load(SEEN, null);
/* lessons were added in the middle of the list, so older progress moves with its lessons */
if (!seen) { seen = {}; const v2 = load('stroke-mri-lessons-2', null); for (const i of Object.keys(v2 || load('stroke-mri-lessons-1', {}))) { const k = v2 ? +i : +i + (i >= 17) + (i >= 27); seen[k + (k >= 30 ? 2 : 0)] = 1; } save(SEEN, seen); }
const phone = () => innerWidth < 700;
/* the teaching brain */
const M = { id: 'm', n: 23, z: 12, mid: 106, ang: 4, labels: [] }, ALL = ['t1', 't2', 's', 'dwi', 'adc', 'flair'], REALS = ['dwi', 'adc', 'flair'];
const SEQ = { t1: ['T1', 1.35], t2: ['T2', 3.1], s: ['GRE (T2*)', 1.9], dwi: ['DWI', 2.8], adc: ['ADC', 1900], flair: ['FLAIR', 2.4], ce: ['T1 + contrast', 1.55] };
const S = { mode: 'learn', c: M, z: 12, ser: 'all', see: ['t1', 't2'], L: { kind: 'none' }, gain: 1, step: 0, res: [], tap: null, sig: [null, null, null], sure: '', hint: {}, next: {}, roi: null, at: null, line: false, labels: false, tags: null, map: false, hide: false, fig: null, lesson: 0, age: { kind: 'bleed', i: 4, at: 0, pick: {}, quiz: null } };

/* ---------- scans ---------- */
const files = {}, tiles = new Map(), frames = new Map();
const get = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
async function tile(n, z, w, h) {
  const k = `${n}/${z}`; if (tiles.has(k)) return tiles.get(k);
  const im = await get(n), g = cv(w, h).getContext('2d', { willReadFrequently: true }); g.drawImage(im, z % COL * w, (z / COL | 0) * h, w, h, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data; if (tiles.size > 120) tiles.clear(); tiles.set(k, d); return d;
}
/* One slice as numbers. In the patients' files, the first packs DWI (red), ADC (green) and the marked tissue (blue) at 0.9 mm, and the second is FLAIR at 0.45 mm. */
async function frame(c, z, L) {
  const key = [c.id, z, c === M ? JSON.stringify(L) : ''].join('|'); if (frames.has(key)) return frames.get(key);
  const out = c === M ? await made(z, L) : await (async () => {
    const [d, f] = await Promise.all([tile(c.id + '-d', z, 208, 258), tile(c.id + '-f', z, W, H)]), dwi = new Float32Array(208 * 258), adc = new Float32Array(208 * 258), flair = new Float32Array(W * H);
    for (let i = 0; i < dwi.length; i++) { dwi[i] = d[i * 4] / 63.75; adc[i] = d[i * 4 + 1] * 10; } for (let i = 0; i < flair.length; i++) flair[i] = f[i * 4] / 79.7;
    return { dwi, adc, flair, mask: d };
  })();
  if (frames.size > 40) frames.clear(); frames.set(key, out); return out;
}
/* halfway values between the 0.9 mm points, so that the made pictures have no steps */
const up = (d, ch) => { const o = new Float32Array(W * H); for (let y = 0; y < H; y++) { const v = Math.max(0, (y - .5) / 2), j = Math.min(256, v | 0), b = v - j; for (let x = 0; x < W; x++) { const u = Math.max(0, (x - .5) / 2), i = Math.min(206, u | 0), a = u - i, k = (j * 208 + i) * 4 + ch; o[y * W + x] = (d[k] * (1 - a) + d[k + 4] * a) * (1 - b) + (d[k + 832] * (1 - a) + d[k + 836] * a) * b; } } return o; };
/* movement: weak copies of the picture, shifted by even steps from front to back */
const ghost = d => d.map((v, i) => { let q = v * .72; for (const [n, a] of [[1, .2], [-1, .2], [2, .11], [-2, .11]]) q += a * (d[i + n * 58 * W] || 0); return q; });
async function made(z, L) {
  const [t1, t2, fl, ss, d, l] = await Promise.all([tile('m-t1', z, W, H), tile('m-t2', z, W, H), tile('m-f', z, W, H), tile('m-s', z, W, H), tile('m-d', z, 208, 258), tile('m-l', z, 208, 258)]);
  const o = {}; for (const k of [...ALL, 'ce']) o[k] = new Float32Array(W * H);
  const dw = up(d, 0), ad = up(d, 1), dist = L.kind === 'bleed' ? up(l, L.at ? 1 : 0) : null, inf = L.kind === 'infarct' ? up(l, 2) : null, spots = !!DOTS[L.kind] || L.kind === 'sulcus' || L.kind === 'spot' && z === L.z;
  for (let i = 0; i < W * H; i++) {
    let p = { t1: t1[i * 4] / 159.4, t2: t2[i * 4] / 56.7, fl: fl[i * 4] / 79.7, ss: ss[i * 4] / 106.3, dwi: dw[i] / 63.75, adc: ad[i] * 10 }; p.ce = p.t1;
    const mm = dist ? (dist[i] - 128) / 8 : -99, w = inf ? inf[i] / 255 : 0;
    if (mm > -14 || w > .01 || spots) p = paint(p, L, mm, w, i % W, i / W | 0, z);
    o.t1[i] = p.t1; o.t2[i] = p.t2; o.flair[i] = p.fl; o.s[i] = p.ss; o.dwi[i] = p.dwi; o.adc[i] = p.adc; o.ce[i] = p.ce;
  }
  if (L.kind === 'move') for (const k of ['t1', 'flair']) o[k] = ghost(o[k]);
  return o;
}
const ctx = $('scan').getContext('2d'), shown = () => S.ser === 'all' ? S.see : [S.ser], grid = () => { const n = shown().length, c = n > 3 || n === 3 && phone() && S.mode !== 'cases' ? phone() ? 2 : 3 : n; return [c, Math.ceil(n / c)]; };
let job = 0, D = null, K = 1;
const wait = t => { $('wait').hidden = !t; $('wait').textContent = t; };
/* pictures with a drawn lesion say so on the picture, except in a case that is not answered yet */
const lesionMade = () => S.c === M ? !['none', 'move'].includes(S.L.kind) : !!S.c.made && answered();
/* the label above the scan. A case that is not answered, or a scan to name, gets the same words whatever it is */
function kind() {
  const calc = S.c === M ? shown().filter(k => k === 't2' || k === 's').map(k => SEQ[k][0]) : [], d = $('screen').dataset;
  d.img = S.hide || !answered() ? 'quiz' : lesionMade() ? 'added' : 'real';
  d.imgText = S.hide ? 'Real or calculated scan: shown after you answer' : d.img === 'quiz' ? '' : S.c === M && S.L.kind === 'move' ? 'Real scan, movement added' : d.img === 'real' && calc.length ? `Real scan, ${calc.join(' and ')} calculated` : '';
}
const answered = () => S.mode !== 'cases' || !!S.res[2];
async function draw() {
  const me = ++job, c = S.c, late = setTimeout(() => { if (me === job) wait('Loading the scan'); }, 160), list = shown(), [nx, ny] = grid(), cw = W * nx, ch = H * ny;
  try {
    const f = await frame(c, S.z, S.L), ter = S.map ? await tile('m-v', S.z, 208, 258) : null; if (me !== job) return; clearTimeout(late); wait(''); D = f;
    if ($('scan').width !== cw * 2 || $('scan').height !== ch * 2) { $('scan').width = cw * 2; $('scan').height = ch * 2; }
    $('screen').style.maxWidth = `calc(76vh * ${(cw / ch).toFixed(3)})`; K = Math.max(1, cw / Math.max(300, $('scan').clientWidth || 700));
    ctx.setTransform(2, 0, 0, 2, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, cw, ch); ctx.imageSmoothingQuality = 'high';
    list.forEach((s, i) => { ctx.save(); ctx.translate(i % nx * W, (i / nx | 0) * H); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); panelOf(s, f, c, i, ter); ctx.restore(); });
    point();
  } catch (e) { console.error(e); clearTimeout(late); if (me === job) wait('The scan could not be loaded. Check the connection and try again.'); }
}
const font = px => { ctx.font = `600 ${px}px "Figtree",sans-serif`; };
function text(x, y, t, c = '#fff', px = 15 * K) {
  font(px); const w = ctx.measureText(t).width + px * .7; x = Math.min(W - w - 4, Math.max(4, x));
  ctx.fillStyle = '#161617d9'; ctx.fillRect(x, y - px, w, px * 1.4); ctx.fillStyle = c; ctx.fillText(t, x + px * .35, y + 1);
}
const TER = [['Anterior cerebral (ACA)', '#4fb3ff'], ['Middle cerebral (MCA)', '#ff7b54'], ['Posterior cerebral (PCA)', '#ffd23f'], ['Deep branches of the MCA', '#d77bff'], ['Vertebral and basilar', '#5fe0a0']];
function panelOf(s, f, c, n, ter) {
  const v = f[s], w = v.length > 60000 ? W : 208, h = w === W ? H : 258, im = new ImageData(w, h), o = im.data, k = 255 / SEQ[s][1] * S.gain, px = 15 * K;
  for (let i = 0, j = 0; i < v.length; i++, j += 4) { o[j] = o[j + 1] = o[j + 2] = v[i] * k; o[j + 3] = 255; }
  const t = cv(w, h); t.getContext('2d').putImageData(im, 0, 0); ctx.drawImage(t, 0, 0, W, H);
  if (ter) { const q = new ImageData(208, 258); for (let j = 0; j < ter.length; j += 4) { const r = Math.round(ter[j] / 40); if (r) { const a = TER[r - 1][1]; q.data[j] = parseInt(a.slice(1, 3), 16); q.data[j + 1] = parseInt(a.slice(3, 5), 16); q.data[j + 2] = parseInt(a.slice(5), 16); q.data[j + 3] = 105; } } const g = cv(208, 258); g.getContext('2d').putImageData(q, 0, 0); ctx.drawImage(g, 0, 0, W, H); }
  if (S.line && f.mask && answered()) outline(f.mask);
  font(px); ctx.fillStyle = '#fff'; if (!S.hide) ctx.fillText(SEQ[s][0], 8, px + 3);
  if (!n) { const q = `${S.z + 1} of ${c.n}`; ctx.fillText(q, W - 8 - ctx.measureText(q).width, px + 3); }
  if (!S.hide) { const q = lesionMade() ? 'Lesion made by computer' : c === M && S.L.kind === 'move' ? 'Movement made by computer' : c === M && (s === 't2' || s === 's') ? 'Calculated scan' : ''; if (q) { font(13 * K); ctx.fillStyle = '#ffd9a0'; ctx.fillText(q, (W - ctx.measureText(q).width) / 2, H - 9); font(px); ctx.fillStyle = '#fff'; } }
  ctx.fillText('R', 5, H / 2); ctx.fillText('L', W - 5 - ctx.measureText('L').width, H / 2);
  /* the inside of each ring is the area that is measured: 21 points of 0.9 mm */
  if (S.at) for (const [p, col, q] of [[S.at, '#ffd23f', 'A'], [mirror(c, ...S.at), '#8fd0ff', 'B']]) { const lw = 1.6 * K, x = p[0] * 2 + 1, y = p[1] * 2 + 1; ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, 5.2 + lw / 2, 0, 7); ctx.stroke(); text(p[0] < c.mid ? x - 9 - 20 * K : x + 9 + 2 * K, y - 5, q, col, 14 * K); }
  if (S.labels && !n) for (const [x, y, a, b, q] of c.labels) if (S.z >= a && S.z <= b) wrap(x, y, q);
  if (S.tags && !n) for (const [x, y, a, b, q, side] of S.tags) if (S.z >= a && S.z <= b) {
    font(px); const tw = ctx.measureText(q).width + px * .7, L = side === 'l'; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5 * K; ctx.beginPath(); ctx.moveTo(x * 2, y * 2); ctx.lineTo(L ? tw + 22 : W - tw - 22, y * 2); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x * 2, y * 2, 4 * K, 0, 7); ctx.fill(); text(L ? 22 : W - tw - 22, y * 2 + px * .35, q, '#ffd23f');
  }
}
/* long labels break into two lines so that they fit in one scan */
function wrap(x, y, q) { const px = 14 * K, w = q.split(' '); if (K < 1.3 || q.length < 20) return text(x * 2, y * 2, q, '#ffd23f', px); const half = q.length / 2; let a = ''; while (w.length && (a + w[0]).length <= half + 3) a += w.shift() + ' '; text(x * 2, y * 2 - px * 1.4, a.trim(), '#ffd23f', px); text(x * 2, y * 2, w.join(' '), '#ffd23f', px); }
function outline(d) {
  const im = new ImageData(208, 258), o = im.data, on = i => d[i + 2] > 60;
  for (let y = 1; y < 257; y++) for (let x = 1; x < 207; x++) { const i = (y * 208 + x) * 4; if (on(i) && !(on(i - 4) && on(i + 4) && on(i - 832) && on(i + 832))) { const old = d[i + 2] > 180; o[i] = old ? 120 : 255; o[i + 1] = old ? 200 : 160; o[i + 2] = old ? 255 : 40; o[i + 3] = 230; } }
  const t = cv(208, 258); t.getContext('2d').putImageData(im, 0, 0); ctx.drawImage(t, 0, 0, W, H);
}
const table = (h, rows, cls = '') => el('table', { className: cls }, el('thead', {}, el('tr', {}, ...h.map(x => el('th', { scope: 'col' }, x)))), el('tbody', {}, ...rows.map(r => el('tr', {}, el('th', { scope: 'row', textContent: r[0] }), ...r.slice(1).map(x => el('td', { textContent: x }))))));
const adcAt = (x, y) => { if (x < 0 || y < 0 || x > 207 || y > 257) return null; const i = D.adc.length > 60000 ? y * 2 * W + x * 2 : y * 208 + x; return D.adc[i] > 80 && D.dwi[i] > .12 ? D.adc[i] : null; };
const fmt = v => v == null ? 'no reading' : v >= 2450 ? 'over 2400' : String(v);
const span2 = s => !s ? '–' : s[0] >= 2450 ? 'over 2400' : `${s[0]} to ${fmt(s[1])}`;
const meters = () => S.mode === 'cases' || shown().includes('adc') && !S.hide;
function point() {
  $('pt').hidden = !meters(); if (!meters()) return;
  if (!S.at) { $('pt').replaceChildren(el('p', { textContent: 'Tap the scan to measure ADC at point A, and at the matching point B on the other side.' })); return; }
  const m = mirror(S.c, ...S.at), a = readAt(adcAt, ...S.at), b = readAt(adcAt, ...m), sa = spread(adcAt, ...S.at), sb = spread(adcAt, ...m), wideAt = [sa && sa[1] - sa[0] > MIXED && 'A', sb && sb[1] - sb[0] > MIXED && 'B'].filter(Boolean), range = span2, side = x => x < S.c.mid ? 'right' : 'left';
  $('pt').replaceChildren(table(['Point', 'ADC', 'Range in circle', 'A against B'], [[`A, ${side(S.at[0])}`, fmt(a), range(sa), a && b ? Math.round(a / b * 100) + '%' : '–'], [`B, ${side(m[0])}`, fmt(b), range(sb), '']]),
    wideAt.length ? el('p', {}, el('b', { textContent: 'Mixed tissue. ' }), `${wideAt[1] ? 'The circles at A and B cover' : `The circle at ${wideAt[0]} covers`} very different values, such as lesion edge or fluid. Do not trust that average.`) : '',
    el('p', { className: 'unit', textContent: `Average in ×10⁻⁶ mm²/s over a circle 4.5 mm wide, on one slice. Slices are 6 mm apart.${S.c === M ? ' Values in this teaching brain were rescaled or made by computer.' : S.c.made && answered() ? ' Values in the added lesion were made by computer.' : ''}` }));
}

/* ---------- viewer controls ---------- */
function sync() {
  const f = S.fig && REAL[S.fig], c = S.c, tabs = c !== M ? REALS : S.see.includes('ce') ? [...ALL, 'ce'] : ALL; press($('mode'), S.mode);
  if (S.ser !== 'all' && !tabs.includes(S.ser)) S.ser = 'all';
  $('ser').replaceChildren(...[...(S.see.length > 1 ? ['all'] : []), ...tabs].map(k => el('button', { type: 'button', 'data-v': k, 'aria-pressed': S.ser === k || S.ser === 'all' && S.see.length === 1 && S.see[0] === k, textContent: k === 'all' ? phone() ? 'All' : 'Side by side' : k === 'ce' ? 'Contrast' : SEQ[k][0] })));
  $('screen').hidden = $('ctl').hidden = !!f; kind(); $('tabs').hidden = !!f || S.hide; $('fig').hidden = !f;
  if (f) { $('figi').src = self.FIGS?.[S.fig] || `real/${S.fig}.webp`; $('figi').alt = `${f.t}. ${f.cap}`; $('figt').textContent = f.t + '.'; $('figc').textContent = f.cap; $('figa').textContent = `${f.by}, ${f.lic || 'CC BY 4.0'}`; $('figa').href = f.url; }
  const real = S.mode === 'cases' && S.res[2] && (c.real || f); $('swap').hidden = !real; $('swap').textContent = f ? 'Back to the scan' : c.none ? 'See a stroke that DWI missed' : 'See a real patient';
  $('z').max = c.n - 1; $('z').value = S.z; $('line').hidden = !answered() || c === M || !!c.none; $('line').setAttribute('aria-pressed', S.line); $('gain').value = S.gain;
  $('scan').setAttribute('aria-label', `${S.hide ? 'Unnamed scan' : shown().map(k => SEQ[k][0]).join(', ')}, slice ${S.z + 1} of ${c.n}. Arrow keys change the slice.`);
  explain(); if (!f) draw();
}
const go = o => { Object.assign(S, o); sync(); };
const setZ = v => { v = Math.max(0, Math.min(S.c.n - 1, v)); if (v !== S.z) go({ z: v, at: null }); }, step = d => setZ(S.z + d);
$('ser').onclick = e => { const b = e.target.closest('button'); if (b) go({ ser: b.dataset.v }); };
$('z').oninput = e => setZ(+e.target.value); $('gain').oninput = e => { S.gain = +e.target.value; draw(); };
$('dn').onclick = e => { e.preventDefault(); step(-1); }; $('upb').onclick = e => { e.preventDefault(); step(1); };
$('line').onclick = () => go({ line: !S.line }); $('reset').onclick = () => go({ gain: 1, at: null }); $('swap').onclick = () => go({ fig: S.fig ? null : S.c.real });
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); step(d); } };
let roll = 0; $('scan').addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { step(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
$('scan').onclick = e => {
  if (!D || !meters()) return; const b = $('scan').getBoundingClientRect(), [nx, ny] = grid(), x = (e.clientX - b.left) / b.width * nx % 1 * 208 | 0, y = (e.clientY - b.top) / b.height * ny % 1 * 258 | 0;
  S.at = [x, y]; if (S.mode === 'cases' && !S.res[0]) { S.tap = [x, y, S.z]; panel(); } if (S.roi) spot(x, y); draw();
};
let wide = phone(); addEventListener('resize', () => { if (phone() !== wide) { wide = phone(); sync(); } });
const plain = { L: { kind: 'none' }, at: null, line: false, labels: false, tags: null, map: false, hide: false, fig: null, gain: 1 };

/* ---------- cases ---------- */
const open = c => { Object.assign(S, plain, { c, step: 0, res: [], tap: null, sig: [null, null, null], sure: '', hint: {}, next: {}, see: REALS, ser: phone() && S.ser === 'all' ? 'dwi' : REALS.includes(S.ser) ? S.ser : 'all', z: 3 }); strip(); panel(); sync(); };
const strip = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': c === S.c, onclick: () => open(c) }, `Case ${i + 1}`, done[c.id] != null ? el('small', {}, `${done[c.id]}/${FULL}`) : null)) : []));
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const refs = r => r?.length ? el('p', { className: 'small' }, 'Source: ', ...r.flatMap((i, k) => [k ? '; ' : null, el('a', { href: SOURCES[i][1], target: '_blank', rel: 'noopener', textContent: shortCite(SOURCES[i][0]) })])) : null;
const say = (r, t) => el('p', {}, el('b', { className: r.ok ? 'ok' : r.pts ? '' : 'bad', textContent: r.ok ? 'Correct. ' : r.pts ? 'Close. ' : 'Not quite. ' }), t);
const TITLES = ['Find the abnormality', 'Read the three signals', 'What fits best, and what age range?'], MAX = [1, 3, 2];
async function find() {
  const c = S.c; if (c.none || !S.tap) { const ok = !!c.none && !S.tap; S.res[0] = { ok, pts: ok ? 1 : 0, none: !S.tap }; S.step = 1; S.z = c.z; S.at = null; panel(); return sync(); }
  const [x, y, z] = S.tap, near = await Promise.all([z - 1, z, z + 1].filter(k => k >= 0 && k < c.n).map(k => tile(c.id + '-d', k, 208, 258)));
  const ok = near.some((d, i) => hits((a, b) => a >= 0 && b >= 0 && a < 208 && b < 258 && d[(b * 208 + a) * 4 + 2] > 60, x, y, 8));
  S.res[0] = { ok, pts: ok ? 1 : 0 }; S.step = 1; if (!ok) { S.z = c.z; S.at = null; } panel(); sync();
}
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => [k, v / FULL])); record();
function finish() { window.Neurountangled?.tried?.(S.c.id, total(S.res) / FULL); done[S.c.id] = total(S.res); record(); save(KEY, done); strip(); }
const seg = (i, done) => el('div', {}, el('b', { textContent: SIG[i][0] }), el('div', { className: 'seg', role: 'group', 'aria-label': SIG[i][0] }, ...SIG[i][1].map((t, k) => el('button', { type: 'button', textContent: t, disabled: done && false, 'aria-pressed': S.sig[i] === k, className: done ? S.c.sig[i].includes(k) ? 'y' : S.sig[i] === k ? 'n' : '' : '', onclick: () => { if (done) return; S.sig[i] = k; panel(); } }))));
const tip = (i, ...t) => el('details', { open: !!S.hint[i], ontoggle: e => { S.hint[i] = e.target.open; } }, el('summary', { textContent: 'Hint' }), ...t.map(x => typeof x === 'string' ? el('p', { textContent: x }) : x));
/* what to ask for next: hypothetical, because the dataset has none of these */
const ask2 = c => { const best = c.next || ['art', 'blood'], on = NEXT.find(n => n.id === S.next.id); return el('div', { className: 'ask' }, el('div', {}, el('b', { textContent: 'What would you ask for next? (not scored)' }), el('div', { className: 'btns' }, ...NEXT.map(n => el('button', { type: 'button', textContent: n.t, 'aria-pressed': n === on, onclick: () => { S.next = { id: n.id }; panel(); } }))),
  on ? el('p', { role: 'status' }, el('b', { textContent: best.includes(on.id) ? 'A first choice here. ' : 'Not a first choice here. ' }), on.p, ' ', on.fig && on.fig !== c.real ? el('button', { type: 'button', className: 'lnk', textContent: 'See a real example', onclick: () => { go({ fig: on.fig }); $('fig').scrollIntoView({ block: 'nearest' }); } }) : null, el('span', { textContent: ' This scan or test does not exist for this patient, so there is no result to show.' })) : null)); };
const DO = [
  () => [el('p', { className: 'hint', textContent: 'Scroll through every slice, then tap the main abnormality. The three scans move together. Some cases have no visible lesion. Three have a lesion added by computer, and you are told which after you answer.' }),
    el('div', { className: 'btns' }, btn(S.tap ? `Check my mark on slice ${S.tap[2] + 1}` : 'Tap the scan to mark it', find, 'go', !S.tap), btn('I see no lesion', () => { S.tap = null; find(); })), tip(0, `Look at slices ${Math.max(1, S.c.z - 1)} to ${Math.min(S.c.n, S.c.z + 3)}. Compare left with right. Is anything bright on DWI and also dark on ADC? If not, it may be artifact, old, or nothing.`)],
  () => [el('p', { className: 'hint', textContent: 'Compare the main lesion with the same spot on the other side, or with normal tissue nearby. If both sides are affected, compare with the front of the brain. If there is no lesion, compare any two matching areas. Tap it to measure ADC, and compare the two sides instead of using a fixed cutoff.' }),
    el('div', { className: 'ask' }, ...[0, 1, 2].map(i => seg(i))), el('div', { className: 'btns' }, btn('Check the signals', () => { S.res[1] = gradeSignals(S.c, S.sig); S.step = 2; panel(); sync(); }, 'go', S.sig.includes(null)))],
  () => [el('p', { className: 'hint', textContent: 'Does the lesion fit one artery? Then put the three signals together and choose the reading that fits best. The age is a range that the signals support, not a measured time.' }),
    el('div', { className: 'ask' }, el('div', {}, el('b', { textContent: 'How sure are you? (optional)' }), el('div', { className: 'seg', role: 'group', 'aria-label': 'How sure are you?' }, ...['low', 'medium', 'high'].map(k => el('button', { type: 'button', textContent: k[0].toUpperCase() + k.slice(1), 'aria-pressed': S.sure === k, onclick: () => { S.sure = S.sure === k ? '' : k; panel(); } }))))),
    tip(2, table(['Pattern', 'Think of'], [['Low ADC, normal FLAIR', 'First hours'], ['Low ADC, bright FLAIR', 'First week'], ['ADC near normal, bright FLAIR', 'Second week'], ['High ADC, dark DWI', 'Old infarct'], ['Both sides, or across arteries', 'A mimic, or emboli']], 'lefty'), 'These are the usual patterns, not rules. If the signals do not settle the age, say so. That answer earns full marks for a recent infarct.'),
    el('div', { className: 'reads' }, ...READS.map(([id, t]) => btn(t, () => { S.res[2] = { ...gradeRead(S.c, id), id }; Object.assign(S, { z: S.c.z, labels: true, line: true, at: null }); finish(); panel(); sync(); })))],
];
/* The first step that went wrong, because each one builds on the one before. */
function debrief() {
  const c = S.c, [f, s, r] = S.res, d = DEBRIEFS[c.id], low = i => (t => /^[A-Z]{2}/.test(t) ? t : t[0].toLowerCase() + t.slice(1))(READS.find(q => q[0] === i)[1]), k = [1, 0, 2].find(i => !s.ok[i]);
  const missed = !f.ok ? c.none ? 'You marked something on a scan without a visible lesion. Before you call a bright spot real, look for a match on ADC and FLAIR.' : `The lesion itself. ${f.none ? 'You saw none.' : 'You marked another place.'} It is easiest to see on slice ${c.z + 1}.`
    : k != null ? `The ${SIG[k][0]} signal. You chose “${SIG[k][1][S.sig[k]].toLowerCase()}”, and the better answer is “${SIG[k][1][c.sig[k][0]].toLowerCase()}”.`
    : r.open ? 'Nothing. You left the age open, and that is as far as these scans go.' : r.ok ? 'Nothing. You found it, read the signals and drew the right conclusion.'
    : r.pts ? `The age range. Yours is possible, but the signals fit “${low(c.read)}” better.` : `The last step. You read the signals correctly, and together they fit “${low(c.read)}” better than “${low(r.id)}”.`;
  const kind = c.none ? null : c.made ? 'mimic' : 'age';
  return window.Neurountangled?.debrief?.({ id: c.id, most: d.most, missed, other: c.alt, skills: { find: f.ok, signal: s.pts === 3, ...(kind ? { [kind]: r.pts > 0 } : {}) }, to: d.to });
}
const DONE = [
  r => [say(r, S.c.none ? r.ok ? 'No lesion can be seen on this scan.' : 'There is no visible infarct on this scan. What you marked is normal tissue or artifact.' : r.none ? `There is a lesion. It is easiest to see on slice ${S.c.z + 1}, which is now open.` : r.ok ? 'You marked the lesion.' : S.res[2] ? 'The outline shows the lesion.' : `The mark is not on the lesion. It is easiest to see on slice ${S.c.z + 1}, which is now open. Look there before you go on.`)],
  r => [say({ ok: r.pts === 3, pts: r.pts }, r.pts === 3 ? 'All three signals are right.' : `${r.pts} of 3 are right. Green marks the accepted answers.`), el('div', { className: 'ask' }, ...[0, 1, 2].map(i => seg(i, true)))],
  r => { const c = S.c, name = READS.find(q => q[0] === c.read)[1]; return [say(r, r.open ? `The true age is not known, so this is a full answer. If you had to lean one way, the signal fits best with: ${name.toLowerCase()}.` : c.none && r.ok ? 'You see no lesion, and you left the diagnosis open. That is all this scan allows.' : r.ok ? `${name}.` : `The best reading is: ${name.toLowerCase().replace('pres', 'PRES')}.${r.pts ? ' Yours is also possible, because the scan alone cannot settle the age.' : ''}`), S.sure ? el('p', {}, el('b', { textContent: 'Your confidence. ' }), sureSay(c, r, S.sure)) : null, el('p', {}, el('b', { textContent: 'Where. ' }), c.where), el('p', {}, el('b', { textContent: 'Why. ' }), c.why), el('p', {}, el('b', { textContent: 'How sure. ' }), c.sure), debrief() || el('p', {}, el('b', { textContent: 'What else it could be. ' }), c.alt),
    c.made ? null : el('p', {}, el('b', { textContent: 'What is not known. ' }), `The recorded NIHSS was ${c.nih}. The dataset gives no onset time${c.none ? ', symptoms or follow-up scan' : c.read === 'recent' ? ', so the true age is not known' : ', so this is the age range that the picture fits, not a recorded age'}.`),
    el('p', {}, el('b', { textContent: 'What is missing here. ' }), c.read === 'pres' ? 'GRE (T2*) or SWI to look for blood, MRV for the veins and MRA for the arteries.' : c.read === 'hypo' ? 'GRE (T2*) or SWI to look for blood and MRA for the arteries. The glucose matters more than either.' : 'GRE (T2*) or SWI to look for blood, MRA or CTA to look for a blocked or narrowed artery, and MRV for the veins. Without them you cannot say that there is no blood, rule out venous thrombosis or name the cause.'),
    c.none ? null : table(['Median', 'Lesion', 'Normal tissue'], [['ADC, ×10⁻⁶ mm²/s', c.adc[0], c.adc[1]], ['DWI', c.r[0].toFixed(2), '1.00'], ['FLAIR', c.r[2].toFixed(2), '1.00']]),
    c.made ? el('p', {}, el('b', { textContent: 'This lesion was added by computer ' }), 'to a real scan, and it is not a finding of that patient. It shows the usual pattern. Real patients vary more, so it cannot teach you how often the pattern is right. Compare it with published images of a real patient.') : null, refs(c.ref), ask2(c),
    el('div', { className: 'btns' }, c.real ? btn(c.none ? 'See a stroke that DWI missed' : 'See a real patient', () => { go({ fig: c.real }); $('fig').scrollIntoView({ block: 'nearest' }); }) : null, after())].filter(Boolean); },
];
const after = () => { const k = CASES.find(c => done[c.id] == null) || CASES[(CASES.indexOf(S.c) + 1) % CASES.length]; return btn('Next case', () => { open(k); scrollTo({ top: 0 }); }, 'go'); };
/* GRE has two names, so one plain line explains them wherever the name first appears: under the scan buttons, or in the text when there are no such buttons */
const GRE = 'GRE, also written T2* and said “T2 star”: the blood scan. Blood looks black.';
function explain() {
  const tab = !$('tabs').hidden && $('ser').textContent.includes('GRE'), said = [...$('panel').children].filter(e => !e.classList.contains('toc')).map(e => e.textContent).join(' ') + ($('fig').hidden ? '' : $('fig').textContent);
  $('gre').hidden = !tab; $('gre').textContent = GRE; $('panel').querySelector('.gre')?.remove();
  if (!tab && said.includes('GRE')) ($('panel').querySelector('.have') || $('panel').querySelector('h2'))?.after(el('p', { className: 'gre', textContent: GRE }));
}
const panel = () => { fillPanel(); explain(); };
function fillPanel() {
  if (S.mode === 'learn') return learn(); if (S.mode === 'age') return agePanel();
  const c = S.c, all = CASES.every(x => done[x.id] != null), fin = S.res[2];
  $('panel').replaceChildren(el('h2', { textContent: `Case ${CASES.indexOf(c) + 1}: ${c.who}` }), el('p', { className: 'hint', textContent: 'Sudden neurologic deficit, onset time not recorded.' }), el('ul', { className: 'have', 'aria-label': 'Scans in this case' }, ...['DWI', 'ADC', 'FLAIR'].map(t => el('li', { className: 'yes', textContent: `${t}: here` })), ...['GRE (T2*) or SWI', 'MRA', 'MRV', 'T1'].map(t => el('li', { textContent: `${t}: missing` }))), S.res[2] && c.made ? el('p', { className: 'flag', textContent: 'The lesion in this case was made by computer.' }) : '',
    ...TITLES.map((t, i) => { const r = S.res[i], on = S.step === i && !r; return el('div', { className: 'step' + (r || on ? '' : ' shut') }, el('h3', {}, t, r ? el('span', { textContent: `${r.pts} of ${MAX[i]}` }) : null), ...(r ? DONE[i](r) : on ? DO[i]() : [])); }),
    ...(fin && all ? [el('div', { className: 'total' }, el('div', { className: 'score' }, String(CASES.reduce((a, x) => a + done[x.id], 0)), el('small', {}, ` of ${CASES.length * FULL}`)), el('p', { textContent: 'Best use of a second round: cover the answer and give an age range from ADC and FLAIR alone, and name one other explanation.' }), el('div', { className: 'btns' }, btn('Clear my scores', () => { done = {}; save(KEY, done); open(CASES[0]); })))] : []));
}

/* ---------- lessons ---------- */
CHAPTERS.at(-1).l = MIMICS; const LIST = CHAPTERS.flatMap(c => c.l);
const lesson = (i, k = 0) => {
  const l = LIST[i]; Object.assign(S, plain, { lesson: i, flip: k, fig: l.fig || null, labels: !!l.labels, tags: l.tags || null, map: !!l.map, hide: !!l.quiz, quiz: null, roi: l.roi ? { i: 0, got: [], say: '' } : null, ser: 'all' });
  if (l.c) Object.assign(S, { c: l.c === 'm' ? M : CASES.find(c => c.id === l.c), z: l.z, see: l.see || REALS, L: l.flip ? l.flip[k][1] : l.L || { kind: 'none' } });
  if (l.quiz) ask(); else { seen[i] = 1; save(SEEN, seen); } panel(); sync();
};
const jump = i => { lesson(i); $('panel').scrollIntoView({ block: phone() ? 'nearest' : 'nearest' }); scrollTo({ top: 0 }); };
/* ADC practice on case 7. The references were measured on the original map with a circle of the same size. */
const SPOTS = [['center', 'Center of the infarct', '390', '280 to 490', 'Stay fully inside the bright spot on DWI.'], ['edge', 'Edge of the infarct, next to the ventricle', '1390', '480 to over 2400', 'Put the circle half on the bright spot and half outside it.'], ['normal', 'Normal white matter on the other side', '660', '570 to 780', 'Stay clear of fluid and of the infarct.'], ['fluid', 'Fluid in the ventricle', 'over 2400', 'over 2400', 'Fluid is dark on DWI and very bright on ADC.']];
function spot(x, y) {
  const r = S.roi, q = SPOTS[r.i]; if (!q) return; const a = readAt(adcAt, x, y), s = spread(adcAt, x, y);
  if (S.z !== LIST[S.lesson].z) r.say = `Go back to slice ${LIST[S.lesson].z + 1} for this practice.`;
  else if (gradeSpot(q[0], (u, v) => D.mask[(v * 208 + u) * 4 + 2] > 60, x, y, a, s)) { r.got.push([fmt(a), span2(s)]); r.i++; r.say = r.i < SPOTS.length ? 'Correct.' : 'All four are done. The edge value is an average of infarct, normal tissue and fluid, so it describes none of them. It can differ from the reference by hundreds, because one millimeter changes the mix.'; } else r.say = `Not there yet. ${q[4]}`;
  panel();
}
const spotTable = () => { const r = S.roi, q = SPOTS[r.i]; return el('div', { className: 'total' }, el('p', { role: 'status' }, r.say ? el('b', { textContent: r.say + ' ' }) : null, q ? `Now tap: ${q[1].toLowerCase()}.` : null), table(['Place', 'Yours', 'Reference', 'Reference range'], SPOTS.map((p, i) => [p[1], r.got[i]?.[0] || '–', r.got[i] ? p[2] : '–', r.got[i] ? p[3] : '–'])), q ? null : el('div', { className: 'btns' }, btn('Try again', () => { S.roi = { i: 0, got: [], say: '' }; S.at = null; panel(); draw(); }))); };
/* name the sequence: every scan comes once, in random order */
const mixUp = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function ask() { const q = S.quiz ||= { list: mixUp(ALL), i: 0, ok: 0, a: null }; Object.assign(S, { see: [q.list[q.i]], hide: true, z: 10 + Math.random() * 6 | 0 }); }
const CLUE = { t1: 'Dark fluid and bright white matter.', t2: 'Bright fluid and dark white matter.', flair: 'Dark fluid, but white matter is still darker than gray matter.', dwi: 'Dark fluid, a grainy and slightly blurred picture, and almost no skull.', adc: 'Very bright fluid with flat, even brain, and noise outside it.', s: 'Bright fluid with a flat, pale brain. The bones and air spaces go dark.' };
function nameIt() {
  const q = S.quiz, r = q.list[q.i];
  if (q.end) return el('div', {}, el('div', { className: 'score' }, String(q.ok), el('small', {}, ` of ${q.list.length}`)), el('div', { className: 'btns' }, btn('Try again', () => { S.quiz = null; ask(); panel(); sync(); })));
  return el('div', {}, el('p', { className: 'small', textContent: `Scan ${q.i + 1} of ${q.list.length}` }), el('div', { className: 'btns' }, ...ALL.map(k => { const b = btn(SEQ[k][0], () => { q.a = k; if (k === r) q.ok++; S.hide = false; panel(); sync(); $('tabs').hidden = true; }, q.a && k === r ? 'go' : '', !!q.a); return b; })),
    q.a ? el('p', {}, el('b', { className: q.a === r ? 'ok' : 'bad', textContent: q.a === r ? 'Correct. ' : `This is ${SEQ[r][0]}. ` }), CLUE[r]) : null, q.a ? el('div', { className: 'btns' }, btn(q.i + 1 < q.list.length ? 'Next scan' : 'See my score', () => { if (++q.i >= q.list.length) { q.end = true; seen[S.lesson] = 1; save(SEEN, seen); q.i--; } else { q.a = null; ask(); } panel(); sync(); if (q.end) $('tabs').hidden = true; }, 'go')) : null);
}
function learn() {
  const i = S.lesson, l = LIST[i], ch = CHAPTERS.findIndex(c => c.l.includes(l)); let n = 0;
  $('panel').replaceChildren(el('div', { className: 'lesson' }, el('p', { className: 'small', style: 'margin:0', textContent: `${CHAPTERS[ch].t}, lesson ${CHAPTERS[ch].l.indexOf(l) + 1} of ${CHAPTERS[ch].l.length}` }), el('h2', { textContent: l.t }),
    l.flip ? el('div', { className: 'flip' }, el('div', { className: 'seg', role: 'group', 'aria-label': 'Compare' }, ...l.flip.map(([t], k) => el('button', { type: 'button', textContent: t, 'aria-pressed': S.flip === k, onclick: () => { const z = S.z, ser = S.ser; lesson(i, k); go({ z, ser }); } }))), el('p', { textContent: l.flip[S.flip][2] })) : null,
    ...[].concat(l.p).flatMap((t, k) => [el('p', { textContent: t }), l.roi && !k ? spotTable() : null]).filter(Boolean), l.list ? el('ol', {}, ...l.list.map(t => el('li', { textContent: t }))) : null,
    l.table ? table(['Scan', 'Fluid', 'White and gray matter', 'Best for'], LOOK) : null, l.map ? el('div', { className: 'key' }, ...TER.map(([t, c]) => el('span', {}, el('i', { style: `background:${c}` }), t))) : null, l.quiz ? nameIt() : null, refs(l.ref),
    el('div', { className: 'btns' }, i ? btn('Back', () => jump(i - 1)) : null, i + 1 < LIST.length ? btn(`Next: ${LIST[i + 1].t}`, () => jump(i + 1), 'go') : btn('Next: find the age', () => mode('age'), 'go'), l.go ? btn('Open the age section', () => { S.age.kind = l.go; mode('age'); }) : null)),
    el('div', { className: 'toc' }, ...CHAPTERS.map((c, k) => { const from = n; n += c.l.length; const got = c.l.filter((_, j) => seen[from + j]).length; return el('details', { open: k === ch }, el('summary', {}, c.t, el('small', { style: 'margin-left:auto', textContent: `${got} of ${c.l.length}` })), el('div', { className: 'list' }, ...c.l.map((x, j) => el('button', { type: 'button', 'aria-pressed': from + j === i, onclick: () => jump(from + j) }, x.t, seen[from + j] ? el('small', { textContent: 'Seen' }) : null)))); })));
}

/* ---------- find the age ---------- */
const STOPS = { bleed: [2, 6, 12, 30, 48, 66, 90, 120, 150, 190, 240, 300, 504, 2160, 8760], infarct: [1, 3, 5, 12, 24, 72, 144, 192, 240, 312, 720, 2160, 8760] };
const span = h => h < 48 ? `${h} hour${h > 1 ? 's' : ''}` : h < 504 ? `${+(h / 24).toFixed(0)} days` : h < 720 ? '3 weeks' : h < 2160 ? '1 month' : h < 8760 ? '3 months' : '1 year';
const hour = () => STOPS[S.age.kind][S.age.i], stages = k => k === 'bleed' ? BLEED : DEADS;
function show(h, kind = S.age.kind, at = S.age.at) { S.L = kind === 'bleed' ? { kind, at, h } : { kind, h }; }
function age(kind) {
  const A = S.age; if (kind && kind !== A.kind) { A.kind = kind; A.i = 4; A.pick = {}; }
  Object.assign(S, plain, { c: M, see: ALL, z: A.kind === 'bleed' && A.at ? 15 : 12 }); if (A.kind === 'infarct') S.z = 13; if (A.quiz) next(); else show(hour()); panel(); sync();
}
/* go to the middle of a stage */
const pickStage = s => { const l = STOPS[S.age.kind], fit = l.map((h, i) => i).filter(i => l[i] >= s.a && l[i] < s.b); S.age.i = fit[fit.length >> 1]; S.c = M; S.see = ALL; S.labels = false; show(hour()); panel(); sync(); };
const LET = { I: 'same', B: 'bright', D: 'dark' };
function agePanel() {
  const A = S.age, bleed = A.kind === 'bleed'; if (A.quiz) return quizPanel();
  const h = hour(), s = stageAt(stages(A.kind), h), out = el('output', { textContent: span(h) }), body = el('div');
  const fill = () => {
    const h = hour(), s = stageAt(stages(A.kind), h); out.textContent = span(h);
    body.replaceChildren(bleed ? el('div', { className: 'rhyme', role: 'group', 'aria-label': 'Stages' }, ...BLEED.map(q => el('button', { type: 'button', 'aria-pressed': q === s, onclick: () => pickStage(q) }, el('b', { textContent: q.say }), el('small', { textContent: `T1 ${LET[q.t1]}` }), el('small', { textContent: `T2 ${LET[q.t2]}` })))) : el('div', {}, chart(), table(['', ...DEADS.map(q => el('button', { type: 'button', textContent: q.t, onclick: () => pickStage(q) }))], ['DWI', 'ADC', 'FLAIR', 'T1'].map((n, i) => [n, ...DEADS.map(q => q.s[i])]), 'marks')),
      el('p', {}, el('b', { textContent: `${s.t}, ${s.when}. ` }), bleed ? `${s.what}. ` : '', s.p));
    if (!bleed) { const k = DEADS.indexOf(s) + 2; for (const e of body.querySelectorAll(`.marks tr>:nth-child(${k})`)) e.classList.add('on'); }
  };
  fill();
  const P = A.pick, choose = (k, name, o) => el('div', {}, el('b', { textContent: name }), el('div', { className: 'seg', role: 'group', 'aria-label': name }, ...o.map(([v, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': P[k] === v, onclick: () => { P[k] = v; panel(); } }))));
  $('panel').replaceChildren(el('h2', { textContent: 'How old is it?' }), el('div', { className: 'seg', role: 'group', 'aria-label': 'Type' }, ...[['bleed', 'Hemorrhage'], ['infarct', 'Stroke (infarct)']].map(([k, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': A.kind === k, onclick: () => age(k) }))),
    el('div', { className: 'part', style: 'border:0;padding:0;margin-top:14px' }, bleed ? el('p', {}, el('b', { textContent: 'It Be Iddy Biddy Baby Doodoo. ' }), 'In each word, the first letter is T1 and the next is T2. I means isointense (same as brain), B means bright and D means dark. T2 here is the plain T2 scan, not GRE.') : el('p', { textContent: 'An infarct has its own order: ADC falls first, FLAIR and T2 brighten next, ADC climbs back through normal, and fluid fills the space at the end.' }),
      el('div', { className: 'time' }, el('label', { for: 'hr' }, 'Time since onset: ', out), el('input', { type: 'range', id: 'hr', min: 0, max: STOPS[A.kind].length - 1, step: 1, value: A.i, oninput: e => { A.i = +e.target.value; S.c = M; S.see = ALL; S.labels = false; show(hour()); fill(); sync(); } })), body,
      el('div', { className: 'btns' }, bleed ? btn(A.at ? 'Show it deep in the brain' : 'Show it in a lobe', () => { A.at = A.at ? 0 : 1; age(); }) : btn('See a real patient like this', () => { const [id, z] = LIKE[stageAt(DEADS, hour()).id]; Object.assign(S, plain, { c: CASES.find(c => c.id === id), z, see: REALS, ser: 'all', labels: true }); sync(); }), S.c !== M ? btn('Back to the timeline', () => age()) : null)),
    el('div', { className: 'part' }, el('h3', { textContent: 'Work out the age from your scan' }), el('p', { textContent: bleed ? 'Look at the main part of the blood, not the swelling around it. First check GRE (T2*) to be sure that it is blood.' : 'Compare the lesion with the same spot on the other side.' }),
      el('div', { className: 'ask' }, ...(bleed ? [choose('t1', 'T1', [['I', 'Same as brain'], ['B', 'Bright'], ['D', 'Dark']]), choose('t2', 'T2', [['B', 'Bright'], ['D', 'Dark']])] : [choose('dwi', 'DWI', [['Bright', 'Bright'], ['No', 'Not bright']]), choose('adc', 'ADC', [['Low', 'Low'], ['Near', 'Near normal'], ['High', 'High']]), choose('flair', 'FLAIR', [['Normal', 'Normal'], ['Bright', 'Bright'], ['Hole', 'Dark center']])])), verdict()),
    el('div', { className: 'part' }, el('h3', { textContent: 'Test yourself' }), el('p', { textContent: 'Nine lesions, five bleeds and four infarcts, in random order. Name the age of each one from the six scans.' }), el('div', { className: 'btns' }, btn('Start the quiz', () => { A.quiz = { list: mixUp([...BLEED.map(s => ['bleed', s]), ...DEADS.map(s => ['infarct', s])]), i: 0, ok: 0, a: null }; S.ser = 'all'; age(); scrollTo({ top: 0 }); }, 'go'))),
    el('div', { className: 'part' }, el('h3', { textContent: 'How far to trust it' }), ...(bleed ? ['The rhyme describes the textbook pattern. In a study of 82 hemorrhages scanned at 1.5 T, the real look varied widely and had only a poor relationship to the true age. Use it to support the history, not to replace it.', 'One hematoma often shows two stages at once, because the edge ages before the center. By convention, the bleed is named after the most advanced stage. Size, oxygen level, anemia, blood thinners, rebleeding, the type of scan and the strength of the magnet also change the look. Never date a bleed from one sequence.'] : ['These steps are averages. In one study, a low ADC meant an infarct under 10 days old with 88% sensitivity and 90% specificity. DWI-FLAIR mismatch found 62% of strokes within 4.5 hours, with 78% specificity. At 3 to 4.5 hours, about half of infarcts already showed on FLAIR. None of this gives an exact hour.', 'Small infarcts, early reopening of the artery and gray or white matter can all shift the timing.']).map(t => el('p', { textContent: t })), refs(bleed ? [10, 11, 12] : [0, 1, 2, 3, 14]), bleed ? el('p', { className: 'small' }, 'Rhyme: ', el('a', { href: 'https://radiopaedia.org/articles/6671', target: '_blank', rel: 'noopener', textContent: 'Radiopaedia, hemorrhage on MRI' })) : null, el('p', { className: 'small', textContent: 'The lesion on this scan is made by computer from these published patterns. It is a teaching picture, not a patient’s disease.' })));
}
function verdict() {
  const A = S.age, P = A.pick, box = (b, t, s) => el('div', { className: 'total', role: 'status' }, el('b', { textContent: b }), el('p', { textContent: t }), s && (S.c !== M || stageAt(stages(A.kind), hour()) !== s) ? el('div', { className: 'btns' }, btn('Show this stage', () => pickStage(s))) : null);
  if (A.kind === 'bleed') { if (!P.t1 || !P.t2) return null; const s = nameBleed(P.t1, P.t2); return s ? box(`${s.say}: ${s.t.toLowerCase()}, ${s.when}`, `${s.what}.${s.id === 'baby' ? ' If T2 also shows a clearly dark rim, it may be older than 2 weeks.' : ''}`, s) : box('This does not fit a stage of blood', 'Dark T1 with bright T2 is the look of fluid, swelling, many tumors and most infarcts. Very fresh blood can come close, so check GRE (T2*) for a dark rim.'); }
  if (!P.dwi || !P.adc || !P.flair) return null; const s = DEADS.find(q => q.id === nameInfarct(P.dwi, P.adc, P.flair)); if (s) return box(`${s.t}, ${s.when}`, s.p, s);
  return P.adc === 'High' ? box('Bright DWI with high ADC is T2 shine-through', 'The infarct is probably past its second week, or this is swelling and not an infarct, as in PRES.') : P.dwi !== 'Bright' ? box('This does not look like a recent infarct', 'If the symptoms fit, remember that about 7% of acute strokes do not show on DWI. Look again at the brainstem and repeat the scan later.') : P.flair === 'Hole' ? box('Probably two ages in one place', 'A dark center is old, but restricted diffusion is new. Look for a fresh infarct at the edge of an old one.') : box('This does not fit one stage', 'Bright DWI with nothing on ADC or FLAIR is often an artifact near bone or air. Check the other slices.');
}
function next() { const q = S.age.quiz, [k, s] = q.list[q.i]; const l = STOPS[k].filter(h => h >= s.a * 1.02 && h < s.b && (k !== 'bleed' || h !== 504)), h = l[Math.random() * l.length | 0]; q.at = Math.random() * 2 | 0; q.h = h; q.a = null; show(h, k, q.at); S.z = k === 'infarct' ? 13 : q.at ? 15 : 12; }
function quizPanel() {
  const A = S.age, q = A.quiz, [k, s] = q.list[q.i], stop = () => { A.quiz = null; age(); };
  if (q.end) return $('panel').replaceChildren(el('h2', { textContent: 'Your score' }), el('div', { className: 'score' }, String(q.ok), el('small', {}, ` of ${q.list.length}`)), el('div', { className: 'btns' }, btn('Back to the timeline', stop), btn('Go to Practice', () => { A.quiz = null; mode('cases'); }, 'go')));
  const opt = (kind, x) => { const b = btn(`${x.t}, ${x.when}`, () => { q.a = x; if (x === s) q.ok++; panel(); }, q.a && x === s ? 'go' : '', !!q.a); if (q.a === x && x !== s) b.setAttribute('aria-pressed', true); return b; };
  $('panel').replaceChildren(el('h2', { textContent: `How old is this? ${q.i + 1} of ${q.list.length}` }), el('p', { className: 'hint', textContent: 'Check GRE (T2*) for blood first. Then read T1 and T2 for a bleed, or DWI, ADC and FLAIR for an infarct.' }),
    q.a ? el('div', { className: 'total', role: 'status', style: 'margin-bottom:14px' }, el('p', { style: 'margin:0' }, el('b', { className: q.a === s ? 'ok' : 'bad', textContent: q.a === s ? 'Correct. ' : 'Not quite. ' }), `${k === 'bleed' ? `${s.say}: a ${s.t.toLowerCase()} bleed` : `An infarct, ${s.t.toLowerCase()}`}, made to look ${span(q.h)} old. ${s.p}`), el('div', { className: 'btns' }, btn(q.i + 1 < q.list.length ? 'Next' : 'See my score', () => { if (q.i + 1 < q.list.length) { q.i++; next(); } else q.end = true; panel(); sync(); scrollTo({ top: 0 }); }, 'go'))) : null,
    el('h3', { textContent: 'Hemorrhage' }), el('div', { className: 'btns opts2', style: 'margin-bottom:18px' }, ...BLEED.map(x => opt('bleed', x))), el('h3', { textContent: 'Infarct' }), el('div', { className: 'btns opts2' }, ...DEADS.map(x => opt('infarct', x))), el('div', { className: 'btns' }, btn('Stop the quiz', stop)));
}
function chart() {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), box = el('div', { className: 'clock' }, s), hs = STOPS.infarct;
  const mk = (t, a, q) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (q) e.textContent = q; s.append(e); };
  const X0 = h => Math.log1p(h) / Math.log1p(8760);
  const paintIt = () => {
    const w = s.clientWidth || 380, R = w - 60, X = h => X0(h) * R, Y = v => 172 - Math.min(v, 2.45) * 66; s.replaceChildren(); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'DWI, ADC and FLAIR signal against normal tissue, from onset to one year');
    mk('line', { x1: 0, x2: R, y1: Y(1), y2: Y(1), stroke: 'var(--dim)', 'stroke-dasharray': '4 4' }); mk('text', { x: R + 6, y: Y(1) + 5, class: 'd' }, 'Normal');
    for (const [h, t, a] of [[0, 'Onset', 'start'], [24, '1 day', 'middle'], [168, '1 week', 'middle'], [8760, '1 year', 'end']]) mk('text', { x: X(h), y: 192, class: 'd', 'text-anchor': a }, t);
    for (const [k, c] of [['dwi', '#e07b00'], ['adc', 'var(--link)'], ['flair', '#c0469f']]) { const p = []; for (let i = 0; i <= 90; i++) { const h = Math.expm1(i / 90 * Math.log1p(8760)); p.push(`${X(h)},${Y(curve(k, h))}`); } mk('polyline', { points: p.join(' '), fill: 'none', stroke: c, 'stroke-width': 3 }); mk('circle', { cx: X(hour()), cy: Y(curve(k, hour())), r: 6, fill: c }); mk('text', { x: R + 6, y: Y(curve(k, 8760)) + 5, style: `fill:${c}` }, SEQ[k][0]); }
    mk('line', { x1: X(hour()), x2: X(hour()), y1: 8, y2: 174, stroke: 'var(--ink)', 'stroke-width': 1 });
  };
  new ResizeObserver(paintIt).observe(s); return box;
}

/* ---------- start ---------- */
function mode(m) { S.mode = m; S.gain = 1; strip(); try { history.replaceState(null, '', '#' + m); } catch { /* not allowed in some frames */ } if (m === 'learn') lesson(S.lesson); else if (m === 'age') { S.ser = 'all'; age(); } else open(CASES.find(c => done[c.id] == null) || CASES[0]); scrollTo({ top: 0 }); }
$('mode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== S.mode) mode(b.dataset.v); };
$('ids').replaceChildren(table(['Case', 'Dataset ID', 'Scanner', 'Lesion'], CASES.map((c, i) => [`${i + 1}`, c.src, `${c.T} T`, c.made ? 'Added by computer' : c.none ? 'None seen' : 'The patient’s own'])));
$('src').replaceChildren(...SOURCES.map(([t, u]) => el('li', {}, t + '. ', el('a', { href: u, textContent: u.includes('pubmed') ? 'PubMed ' + u.match(/\d+/)[0] : u.replace('https://doi.org/', 'doi:') }))));
{ const m = location.hash.slice(1), i = LIST.findIndex((_, i) => !seen[i]); S.lesson = Math.max(0, i); mode(['age', 'cases'].includes(m) ? m : 'learn'); }
