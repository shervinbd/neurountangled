import { SRC, FIGS, SCANS, ANS, LESSONS, CASES } from './cases.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
import { SD, VIEW, IOD, CAL, split, pair, hot, mean, verdict, twin, MAX, fits, right, grade, order } from './logic.js?v=20261231side';
const $ = i => document.getElementById(i), P = 960, N = 440, COL = 6, NZ = 44;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
const para = (t, c = '') => el('p', { textContent: t, className: c });
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const KEY = 'dual-energy-ct-done';
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
const record = () => window.Neurountangled?.load?.(Object.entries(done).map(([k, v]) => [k, v / 2])); record();
const save = (id, v) => { done[id] = v; record(); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private mode */ } strip(); };
// S is plain JSON so that a new version of the page can restore it.
let S = { mode: 'learn', c: 0, lesson: 0, z: 19, view: 'mix', ww: 80, wl: 40, kev: 70, zoom: false, probe: null, marks: false, add: [0, 0, 0], a: null, b: null };
const LAB = { s: 'lab' }, cur = () => S.mode === 'learn' ? LESSONS[S.lesson] : S.mode === 'lab' ? LAB : CASES[S.c];
const fig = () => cur().f && FIGS[cur().f], open = () => S.mode !== 'cases' || S.b != null; // open: the answers may be shown
const adds = () => S.mode === 'lab' ? S.add : cur().set || [0, 0, 0], marks = () => cur().marks || SCANS[cur().s].marks;

/* ---------- calculated scans ---------- */
const files = {}, tiles = new Map(), ctx = $('scan').getContext('2d'); let job = 0;
const get = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).catch(e => { delete files[n]; throw e; });
const cv = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
async function tile(n, z) {
  const k = `${n}/${z}`; if (tiles.has(k)) return tiles.get(k);
  const im = await get(n), s = im.width / COL, g = cv(N).getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, z % COL * s, (z / COL | 0) * s, s, s, 0, 0, N, N);
  const d = g.getImageData(0, 0, N, N).data; if (tiles.size > 60) tiles.clear(); tiles.set(k, d); return d;
}
// Two independent noise fields, the same every time, one for each tube voltage.
const NOISE = [1, 2].map(seed => {
  let q = seed * 7919; const r = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const w = new Float32Array(512 * 512).map(() => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.2832 * r())), o = new Float32Array(w.length); let s = 0;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { let t = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) t += w[(y + j & 511) * 512 + (x + i & 511)] * (i && j ? .5 : i || j ? .75 : 1); o[y * 512 + x] = t; s += t * t; }
  s = Math.sqrt(s / o.length); return o.map(v => v / s);
});
async function pairs(id, z, fade) { // the two images of one slice, in HU
  const [b, m] = await Promise.all([tile(id + '-b', z), tile(id + '-m', z)]), L = new Float32Array(N * N), H = new Float32Array(N * N), [blood, iod, cal] = adds(), lab = id === 'lab', dx = z * 91, dy = z * 37;
  for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
    let [t, c] = split(b[k * 4]), i = m[k * 4] * .04;
    if (lab) { const w = m[k * 4] / 255; t += w * blood; c += w * cal; i = w * iod; } else c += m[k * 4 + 1];
    i *= fade;
    const [l, h] = pair(t, i, c), q = (y + dy & 511) * 512 + (x + dx & 511); L[k] = l + SD[0] * NOISE[0][q]; H[k] = h + SD[1] * NOISE[1][q];
  }
  return { L, H, b };
}
const toPx = ([x, y]) => S.zoom ? [(x - ox()) * P / N * 2, (y - oy()) * P / N * 2] : [x * P / N, y * P / N];
const focus = () => S.probe || (cur().s && marks()[0]?.slice(1, 3)) || [262, 205], lim = v => Math.max(0, Math.min(N / 2, v - N / 4)), ox = () => S.zoom ? lim(S.zoom[0]) : 0, oy = () => S.zoom ? lim(S.zoom[1]) : 0;
function label(x, y, t, c = '#fff') { ctx.font = '600 30px "Figtree",sans-serif'; const w = ctx.measureText(t).width + 20; x = Math.min(P - w - 6, Math.max(6, x)); y = Math.min(P - 12, Math.max(40, y)); ctx.fillStyle = '#161617e6'; ctx.fillRect(x, y - 31, w, 42); ctx.fillStyle = c; ctx.fillText(t, x + 10, y); }
const FADE = { fu: .08, pre: 0 }; // share of the contrast that is left
const shown = (v, L, H, b, k) => { // the value of one pixel, the same for the picture and for the reading
  if (v === 'iod') { const x = k % N; let q = 0, n = 0; for (const [d, ok] of [[0, 1], [1, x < N - 1], [-1, x > 0], [N, k < N * N - N], [-N, k >= N]]) if (ok) { q += VIEW.iod(L[k + d], H[k + d]); n++; } return q / n; }
  if (v === 'vnca' && b[k * 4] > 125) return 85 - 1.2 * (b[k * 4] - 125); // calcium that belongs to the real head
  return VIEW[v](L[k], H[k], S.kev);
};
function paint(v, { L, H, b }) {
  const im = new ImageData(N, N), D = im.data, lo = S.wl - S.ww / 2;
  for (let k = 0, j = 0; k < L.length; k++, j += 4) {
    const bone = b[j] > 195, out = b[j] < 8; let r, g, u;
    if (v === 'iod') [r, g, u] = bone ? [255, 255, 255] : out ? [0, 0, 0] : hot(shown(v, L, H, b, k)); else r = g = u = bone ? v === 'vnca' ? 0 : 255 : out ? 0 : (shown(v, L, H, b, k) - lo) / S.ww * 255;
    D[j] = r; D[j + 1] = g; D[j + 2] = u; D[j + 3] = 255;
  }
  const t = cv(N); t.getContext('2d').putImageData(im, 0, 0); return t;
}
const QUAD = ['mix', 'vnc', 'iod', 'vnca'];
async function draw() {
  const me = ++job, c = cur(), late = setTimeout(() => { if (me === job) { $('wait').hidden = false; $('wait').textContent = 'Loading the scan'; } }, 150);
  try {
    const o = await pairs(c.s, S.z, FADE[S.view] ?? 1); if (me !== job) return; clearTimeout(late); $('wait').hidden = true;
    const { L, H, b } = o, all = S.view === 'all', w = S.zoom ? N / 2 : N; ctx.imageSmoothingQuality = 'high';
    const ring = (X, Y, q) => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, 4.4 * P / N * (S.zoom ? 2 : 1) * q, 0, 7); ctx.stroke(); };
    if (all) QUAD.forEach((v, i) => { const X = i % 2 * P / 2, Y = (i >> 1) * P / 2; ctx.drawImage(paint(v, o), ox(), oy(), w, w, X, Y, P / 2, P / 2); if (S.probe) { const p = toPx(S.probe); if (p[0] > 0 && p[1] > 0 && p[0] < P && p[1] < P) ring(X + p[0] / 2, Y + p[1] / 2, .5); } label(X + 8, Y + P / 2 - 16, VIEWS[v]); });
    else { ctx.drawImage(paint(FADE[S.view] == null ? S.view : 'mix', o), ox(), oy(), w, w, 0, 0, P, P); if (S.probe) ring(...toPx(S.probe), 1); }
    if (S.marks && !all) { let n = 0; for (const [z, x, y, w] of marks()) if (z === S.z) { const [X, Y] = toPx([x, y]), left = x < N / 2, up = n++ % 2; ctx.strokeStyle = '#ffb938'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X, Y, 9, 0, 7); const TX = X + (left ? -60 : 60), TY = Y + (up ? -130 : 130); ctx.moveTo(X, Y); ctx.lineTo(TX, TY); ctx.stroke(); ctx.font = '600 30px "Figtree",sans-serif'; label(left ? TX - ctx.measureText(w).width / 2 : TX - 40, TY, w, '#ffb938'); } }
    $('read').hidden = !S.probe; if (S.probe) {
      const [px, py] = S.probe, q = []; for (let y = Math.ceil(py - 4.4); y <= py + 4.4; y++) for (let x = Math.ceil(px - 4.4); x <= px + 4.4; x++) if (x >= 0 && y >= 0 && x < N && y < N && (x - px) ** 2 + (y - py) ** 2 <= 4.4 ** 2) q.push(y * N + x);
      $('read').textContent = q.some(k => b[k * 4] > 195) ? 'There is bone in this circle.' : `Model values: ${QUAD.map(v => { const m = mean(q.map(k => shown(v, L, H, b, k))); return `${VIEWS[v]} ${v === 'iod' ? Math.max(0, m).toFixed(1) + ' mg/mL' : m.toFixed(0) + ' HU'}`; }).join(' · ')}`;
    }
    $('lvl').textContent = `Slice ${S.z + 1} of ${NZ}`;
    $('tag').textContent = S.view === 'fu' ? 'Calculated: contrast faded' : S.view === 'pre' ? 'Calculated: before the procedure' : 'Calculated'; $('tag').hidden = all;
  } catch { clearTimeout(late); if (me === job) { $('wait').hidden = false; $('wait').textContent = 'The scan could not be loaded. Check the connection and try again.'; } }
}

/* ---------- viewer ---------- */
const picture = n => n;
const VIEWS = { mix: 'Mixed', vnc: 'VNC', iod: 'Iodine map', vnca: 'Calcium removed', kev: 'keV', low: '80 kVp', high: '140 kVp', pre: 'Before', fu: 'Faded', all: 'Side by side' };
const views = () => { const f = fig(); return f ? [...f.v, ...(open() ? f.later || [] : []), ['all', VIEWS.all]] : Object.entries(VIEWS).filter(([k]) => k === 'fu' ? S.mode === 'cases' && open() && SCANS[cur().s].later : k !== 'pre' || cur().pre); };
function sync() {
  document.body.dataset.mode = S.mode;
  const f = fig(); press($('mode'), S.mode); if (!views().some(v => v[0] === S.view)) S.view = 'mix'; if (f && !views().some(v => v[0] === S.view)) S.view = f.v[0][0];
  $('ser').replaceChildren(...views().map(([k, t]) => el('button', { type: 'button', textContent: t, 'data-v': k, onclick: () => go({ view: k }) }))); press($('ser'), S.view);
  const all = f && S.view === 'all', now = f && views().find(v => v[0] === S.view), src = k => `figs/${cur().f}-${k}.webp`;
  $('fig').hidden = !f || all; $('grid').hidden = !all; $('scan').style.visibility = f ? 'hidden' : ''; $('ctl').hidden = $('lvl').hidden = $('tag').hidden = !!f; document.querySelector('.screen').dataset.img = f ? 'real' : 'added'; for (const b of document.querySelectorAll('.screen b')) b.hidden = !!f || S.view === 'all';
  $('credit').replaceChildren(...(f ? [all ? 'Published patient. Figure ' + f.n + ' of ' : `Published patient. ${now[3]}. Panel ${now[2]}, figure ${String(now[4] || f.n)} of `, link(f.src), `, ${LIC[SRC[f.src][2]][0]}.`, (f.later || []).includes(now) || all && open() && f.later ? ' The later image may be at a slightly different level.' : ''] : ['Calculated from a real head CT.']));
  if (f) { job++; $('wait').hidden = $('read').hidden = true; if (all) $('grid').replaceChildren(...views().slice(0, -1).map(v => el('figure', {}, el('img', { src: picture(src(v[0])), alt: v[1] }), el('figcaption', {}, v[1])))); else { $('fig').src = picture(src(S.view)); $('fig').alt = `${now[1]} image. ${cur().who || cur().t}`; } return; }
  $('z').value = S.z; press($('pre'), `${S.ww},${S.wl}`); $('ww').value = S.ww; $('wl').value = S.wl; $('wwo').textContent = S.ww; $('wlo').textContent = S.wl; $('win').hidden = S.view === 'iod';
  $('kv').hidden = S.view !== 'kev'; $('ke').value = S.kev; $('keo').textContent = `${S.kev} keV`; $('zoom').setAttribute('aria-pressed', !!S.zoom); $('zoom').textContent = S.zoom ? 'Zoom out' : 'Zoom in';
  $('lab').hidden = !marks().length || S.view === 'all' || !open() || S.mode === 'lab'; $('lab').setAttribute('aria-pressed', S.marks); draw();
}
const go = o => { Object.assign(S, o); sync(); };
const move = d => go({ z: Math.max(0, Math.min(NZ - 1, S.z + d)) });
$('pre').onclick = e => { const b = e.target.closest('button'); if (b) { const [ww, wl] = b.dataset.v.split(',').map(Number); go({ ww, wl }); } };
for (const [i, k] of [['z', 'z'], ['ww', 'ww'], ['wl', 'wl'], ['ke', 'kev']]) $(i).oninput = e => go({ [k]: +e.target.value });
$('dn').onclick = e => { e.preventDefault(); move(-1); }; $('upb').onclick = e => { e.preventDefault(); move(1); };
$('zoom').onclick = () => go({ zoom: S.zoom ? false : open() ? focus() : S.probe || [220, 210] }); $('lab').onclick = () => { const m = marks(); go(S.marks ? { marks: false } : { marks: true, z: m[0][0] }); };
$('scan').onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); move(d); } };
let roll = 0; document.querySelector('.screen').addEventListener('wheel', e => { if (e.ctrlKey || fig()) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { move(roll < 0 ? 1 : -1); roll = 0; } }, { passive: false });
$('scan').onclick = e => { const b = $('scan').getBoundingClientRect(), k = N / (S.zoom ? 2 : 1), q = S.view === 'all' ? 2 : 1, at = v => v * q % 1; go({ probe: [at((e.clientX - b.left) / b.width) * k + ox(), at((e.clientY - b.top) / b.height) * k + oy()] }); };

/* ---------- panels ---------- */
const LIC = { BY: ['CC BY 4.0', 'by/4.0'], 'BY-NC': ['CC BY-NC 4.0', 'by-nc/4.0'], 'BY-NC-SA': ['CC BY-NC-SA 4.0', 'by-nc-sa/4.0'], 'BY-NC-SA-3': ['CC BY-NC-SA 3.0', 'by-nc-sa/3.0'] };
const shortCite = t => { const a = t.split('. ')[0].replace(/ \p{Lu}{1,3}(?=,|$)/gu, '').replace(/, et al$/, ' et al.').replace(', ', ' and '); return `${a}, ${(t.match(/\. ((?:19|20)\d\d)(?=[;:.]|$)/) || [])[1]}`; };
const short = k => shortCite(SRC[k][0]);
const link = (k, t) => el('a', { href: 'https://doi.org/' + SRC[k][1], textContent: t || short(k), target: '_blank', rel: 'noopener' });
const refs = a => el('p', { className: 'src' }, 'Sources: ', ...a.flatMap((k, i) => [i ? '; ' : '', link(k)]), '.');
const strip = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES : []).map((c, i) => el('button', { type: 'button', 'aria-pressed': i === S.c, onclick: () => start(i) }, `Case ${i + 1}`, done[c.id] != null ? el('small', {}, `${done[c.id]}/2`) : null)));
const clean = { probe: null, marks: false, zoom: false, ww: 80, wl: 40, kev: 70 };
const start = i => { Object.assign(S, clean, { c: i, a: null, b: null, view: 'mix', z: CASES[i].z ?? 0 }); strip(); panel(); sync(); };
const lesson = i => { const l = LESSONS[i]; Object.assign(S, clean, { lesson: i, view: l.view, z: l.z ?? 0 }); panel(); sync(); };
const show = e => { if (innerWidth < 900) e?.scrollIntoView({ block: 'start' }); }; // on a phone the scan and the text are not on screen together
function learn() {
  $('panel').replaceChildren(el('h2', { textContent: 'What to look for' }), el('div', { className: 'list' }, ...LESSONS.flatMap((l, i) => [el('button', { type: 'button', textContent: `${i + 1}. ${l.t}`, 'aria-pressed': i === S.lesson, onclick: () => lesson(i) }),
    i === S.lesson ? el('div', {}, ...l.p.map(t => para(t)), el('div', { className: 'btns' }, ...l.go.map(([t, v]) => btn(t, () => { go({ view: v }); show(document.querySelector('.viewer')); }))), refs(l.r)) : null].filter(Boolean))));
}
const PRE = [['Contrast', [0, 1.8, 0]], ['Blood', [26, 0, 0]], ['Blood and contrast', [26, 1.2, 0]], ['Calcium', [0, 0, 32]], ['The twin of calcium', twin(0, 0, 32)], ['Contrast and calcium', [0, 1.2, 28]], ['Nothing', [0, 0, 0]]];
const num = v => Number.isInteger(+v.toFixed(1)) ? v.toFixed(0) : v.toFixed(1), KNOB = [['Blood', 0, MAX[0], .1, v => `+${num(v)} HU`], ['Contrast (iodine)', 0, MAX[1], .01, v => `${+v.toFixed(2)} mg/mL`], ['Calcium', 0, MAX[2], .1, v => `${num(v)} mg/mL`]], BRAIN = 34;
const recipe = m => m.map((v, k) => v > .005 ? [`blood ${KNOB[0][4](v)}`, `iodine ${KNOB[1][4](v)}`, `calcium ${KNOB[2][4](v)}`][k] : '').filter(Boolean).join(' and ');
function plot() { // brightness at 140 kVp across, at 80 kVp up. The axes grow with the mixture
  const [b, i, c] = S.add, [l, h] = pair(BRAIN + b, i, c), s = Math.max(1, Math.ceil(Math.max((h - 20) / 97, (l - 20) / 195) * 2) / 2), W = 100 * s, V = 200 * s, X = v => 58 + (v - 20) / W * 330, Y = v => 262 - (v - 20) / V * 240, T = (x, y, t, k = '', a = 'start') => `<text x="${x}" y="${y}" class="${k}" text-anchor="${a}">${t}</text>`;
  const ray = (dx, dy, k) => { const e = Math.min((20 + .98 * W - BRAIN) / dx, (20 + .98 * V - BRAIN) / dy); return `<line x1="${X(BRAIN)}" y1="${Y(BRAIN)}" x2="${X(BRAIN + dx * e)}" y2="${Y(BRAIN + dy * e)}" class="${k}"/>`; };
  let g = ''; for (const t of [0, .4, .8]) { const v = 20 + t * W; g += `<line x1="${X(v)}" y1="22" x2="${X(v)}" y2="262" class="grid"/>` + T(X(v), 280, v, 'tick', 'middle'); } for (const t of [0, .3, .6, .9]) { const v = 20 + t * V; g += `<line x1="58" y1="${Y(v)}" x2="388" y2="${Y(v)}" class="grid"/>` + T(50, Y(v) + 5, v, 'tick', 'end'); }
  return `<svg viewBox="0 0 400 308" role="img" aria-label="The spot measures ${l.toFixed(0)} HU at 80 kVp and ${h.toFixed(0)} HU at 140 kVp">${g}${ray(1, 1, 'rb')}${ray(CAL[1], CAL[0], 'rc')}${ray(IOD[1], IOD[0], 'ri')}${T(265, 40, 'Iodine', 'li', 'end')}${T(385, 108, 'Calcium', 'lc', 'end')}${T(385, 178, 'Blood', 'lb', 'end')}<circle cx="${X(BRAIN)}" cy="${Y(BRAIN)}" r="5" class="home"/>${T(X(BRAIN) + 10, Y(BRAIN) + 14, 'Brain', 'tick')}<circle cx="${X(h)}" cy="${Y(l)}" r="8" class="dot"/>${T(223, 302, 'Brightness at 140 kVp, HU', 'tick', 'middle')}${T(58, 14, 'Brightness at 80 kVp, HU', 'tick')}</svg>`;
}
const mix = v => { S.add = [...v]; lab(); draw(); };
function lab() {
  const [b, i, c] = S.add, [l, h] = pair(BRAIN + b, i, c), hu = v => `${v.toFixed(1)} HU`, row = (t, v, n) => el('tr', {}, el('th', { scope: 'row' }, t), el('td', {}, v), el('td', { className: n === 'like brain' ? 'dimtd' : 'ok' }, n));
  const f = VIEW, look = v => v > BRAIN + 1 ? 'brighter' : v < BRAIN - 1 ? 'darker' : 'like brain', t = twin(b, i, c);
  if (!$('knobs')) $('panel').replaceChildren(el('h2', { textContent: 'Add blood, contrast or calcium' }), para('The sliders fill the left lentiform and caudate nuclei of a normal head. Watch the same spot on each image.'), el('div', { className: 'btns', id: 'preset' }, ...PRE.map(([t, v]) => btn(t, () => mix(v)))), el('div', { id: 'knobs' }, ...KNOB.map(([t, lo, hi, st], k) => el('label', {}, el('span', {}, t), el('output', { id: 'o' + k }), el('input', { type: 'range', id: 'k' + k, min: lo, max: hi, step: st, oninput: e => { const v = [...S.add]; v[k] = +e.target.value; mix(v); } })))), el('p', { id: 'say', role: 'status' }), el('div', { id: 'twin' }), el('div', { id: 'plot' }), el('table', { className: 'cmp', id: 'tab' }), para('The table is the calculation without noise. On the scan, noise can hide small amounts, and how much depends on the scanner and the protocol.', 'hint'), para('In the plot, each material moves the spot away from normal brain in its own direction. With two materials at once the directions add up, so one point can be reached in more than one way.', 'hint'), refs(['hsu', 'pos', 'man']));
  S.add.forEach((v, k) => { $('k' + k).value = v; $('o' + k).textContent = KNOB[k][4](v); }); for (const e of $('preset').children) e.setAttribute('aria-pressed', PRE.find(p => p[0] === e.textContent)[1].every((v, k) => Math.abs(v - S.add[k]) < .02));
  $('say').textContent = verdict(b, i, c); $('plot').innerHTML = plot();
  $('twin').hidden = !t; $('twin').replaceChildren(...(t ? [el('h3', {}, 'The images alone cannot tell'), para(`Every image would look exactly the same with ${recipe(t)}. Two measurements cannot settle three unknowns.`), fits(t) ? el('div', { className: 'btns' }, btn('Swap to that mixture', () => mix(t))) : para('That mixture is beyond the end of the sliders, so it can only be described here. Lower the amounts to swap.', 'hint')] : []));
  $('tab').replaceChildren(el('tbody', {}, row('80 kVp', hu(l), look(l)), row('140 kVp', hu(h), look(h)), ...['mix', 'vnc', 'vnca'].map(k => row(VIEWS[k], hu(f[k](l, h)), look(f[k](l, h)))), row('Iodine map', `${Math.max(0, f.iod(l, h)).toFixed(2)} mg/mL`, f.iod(l, h) > .02 ? 'lit' : 'empty')));
}
const mark = ok => el('b', { className: ok ? 'ok' : 'bad', textContent: ok ? 'Correct. ' : 'Not quite. ' });
function debrief(c, g) {
  const low = t => /^CT/.test(t) ? t : t[0].toLowerCase() + t.slice(1), missed = g.first ? g.second ? 'Nothing. You read the bright area and answered the second question correctly.' : `${c.q} You chose “${c.o[S.b]}”, and the better answer is “${c.o[0]}”.` : `The material. You chose “${low(ANS[S.a])}”, and the better answer is “${low(ANS[c.a])}”.`;
  return window.Neurountangled?.debrief?.({ id: c.id, ...DEBRIEFS[c.id], missed, skills: { bright: g.first } });
}
function cases() {
  const c = CASES[S.c], g = grade(c, S.a, S.b), n1 = S.a != null, n2 = S.b != null, od = order(c.id, c.o.length), tag = ok => el('span', { className: ok ? 'ok' : 'bad', textContent: ok ? 'Correct' : 'Incorrect' });
  $('panel').replaceChildren(...[el('h2', { textContent: c.who }), el('p', { className: 'hint' }, c.f ? 'Published patient, one slice. Open every image above the scan. It cannot be scrolled or rewindowed.' : 'Calculated scan with an invented story. Scroll it, and open every image.'),
    el('div', { className: 'step' }, el('h3', {}, c.ask || 'What is the best reading of the bright area?', n1 ? tag(g.first) : null), ...(n1 ? [el('p', {}, mark(g.first), `${ANS[c.a]}. ${c.why}`), S.a === c.a ? null : g.first ? para(`You chose: ${ANS[S.a].toLowerCase()}. ${c.okw}`, 'hint') : para(`You chose: ${ANS[S.a].toLowerCase()}.`, 'hint')] : [el('div', { className: 'btns col' }, ...Object.entries(ANS).map(([k, t]) => btn(t, () => { S.a = k; panel(); sync(); })))]).filter(Boolean)),
    n1 ? el('div', { className: 'step' }, el('h3', {}, c.q, n2 ? tag(g.second) : null), ...(n2 ? [el('p', {}, mark(g.second), `${c.o[0]}. ${c.qw}`), g.second ? null : para(`You chose: ${c.o[S.b].toLowerCase()}.`, 'hint')] : [el('div', { className: 'btns col' }, ...od.map(k => btn(c.o[k], () => { S.b = k; save(c.id, grade(c, S.a, k).pts); const L = fig()?.later; Object.assign(S, L ? { view: L[0][0] } : c.s && marks().length ? { marks: true, z: marks()[0][0] } : {}); panel(); sync(); })))]).filter(Boolean)) : null,
    n2 ? el('div', { className: 'total' }, el('div', { className: 'score' }, `${g.pts} of 2`), c.f ? FIGS[c.f].later ? para(`Now shown: ${FIGS[c.f].later.map(v => v[1]).join(', ')}. Switch back to compare.`) : null : marks().length ? para(`The labels are on${cur().set ? '' : ', placed where the material was added'}.${SCANS[c.s].later ? ' “Faded” shows this scan with most of the contrast taken out. It illustrates washout and is not a forecast.' : ''}`) : null, debrief(c, g), c.set?.some(Boolean) ? el('div', { className: 'btns' }, btn('Open this spot in Mix it yourself', () => { S.add = [...c.set]; mode('lab'); })) : null, el('div', { className: 'btns' }, S.c < CASES.length - 1 ? btn('Next case', () => { start(S.c + 1); show(document.querySelector('.viewer')); }, 'go') : btn('Back to case 1', () => start(0), 'go'), btn('Try again', () => start(S.c))), c.f ? el('p', { className: 'src' }, 'Source: ', link(FIGS[c.f].src), '.') : null) : null].filter(Boolean));
}
const panel = () => ({ learn, lab, cases })[S.mode]();
function mode(v) { S.mode = v; strip(); if (v === 'learn') lesson(S.lesson); else if (v === 'lab') { $('panel').replaceChildren(); if (!S.add.some(Boolean)) S.add = [0, 1.8, 0]; Object.assign(S, clean, { view: 'mix', z: 20 }); panel(); sync(); } else start(Math.max(0, CASES.findIndex(c => done[c.id] == null))); }
$('mode').onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v && v !== S.mode) mode(v); };
$('src').append(...Object.keys(SRC).map(k => el('li', {}, SRC[k][0].replace(/\.$/, '') + '. ', link(k, 'doi:' + SRC[k][1]))));
$('credits').append(...Object.keys(SRC).filter(k => SRC[k][2]).map(k => el('li', {}, 'Patient images: ', link(k), '. ', el('a', { href: `https://creativecommons.org/licenses/${LIC[SRC[k][2]][1]}/`, textContent: LIC[SRC[k][2]][0] }), '. Changed: single panels cropped, resized and compressed.')));
window.reader = { get S() { return S; }, start, mode, lesson, go, CASES, LESSONS, FIGS, SCANS };
const begin = d => { if (d?.mode && CASES[d.c] && LESSONS[d.lesson]) { S = { ...S, ...d }; strip(); panel(); sync(); } else mode('learn'); };
const hotReload = window.claude?.hot; hotReload?.snapshot?.(() => S); hotReload?.ready ? hotReload.ready(begin) : begin(hotReload?.data);
document.fonts?.ready.then(() => { if (!fig()) draw(); });
