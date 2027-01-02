/* Perfusion maps beside the CT and the later MRI, for a lecture. The scans belong to the simulators "CT perfusion" and "Stroke CT".
   With limits(flow, delay) the core and the slow tissue are measured again on the spot, slice by slice, as that simulator does. */
import { DATA } from 'perf-data';
import { W, H, A, blur, measure, volume } from 'perf-logic';
import { el } from 'lecture';
const at = '../../simulators/', sheets = {}, packs = {};
const sheet = u => sheets[u] ||= fetch(at + u).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })).then(im => {
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); im.close?.(); return { g, w: c.width, h: c.height };
}).catch(e => { delete sheets[u]; throw e; });
const tile = (s, w, h, col, row) => s.g.getImageData(col * w, row * h, w, h).data;
const slices = (s, n, cols, top = 0) => { const o = new Uint8Array(n * A); for (let z = 0; z < n; z++) { const d = tile(s, W, H, z % cols, top + (z / cols | 0)); for (let i = 0; i < A; i++) o[z * A + i] = d[i * 4]; } return o; };
/* the four maps, the brain mask and the outline of the later infarct */
const pack = id => packs[id] ||= Promise.all([sheet(`ct-perfusion/cases/${id}-maps.webp`), sheet(`ct-perfusion/cases/${id}-mask.webp`)]).then(([m, k]) => {
  const d = DATA[id], n = d.n, R = m.h / H / 4, raw = [0, 1, 2, 3].map(i => slices(m, n, 8, i * R)), code = slices(k, n, 4);
  return { n, mm: d.mm, raw, tissue: code.map(v => (v >> 5) & 1), infarct: code.map(v => (v >> 6) & 1), T: blur(Float32Array.from(raw[3], v => v ? (v - 1) / 254 * 20 : 0), n), F: blur(Float32Array.from(raw[0], v => v ? (v - 1) / 254 * 80 / d.ref : 0), n), free: d.free, kept: {} };
}).catch(e => { delete packs[id]; throw e; });
const areas = (p, low, slow) => p.kept[low + '/' + slow] ||= measure(p, low, slow, p.free);
const NAME = { ct: 'CT', mask: 'Summary map', tmax: 'Delay (Tmax)', cbf: 'Blood flow', cbv: 'Blood volume', mri: 'MRI days later' }, MAP = { cbf: [0, 80, 60], cbv: [1, 12, 8], mtt: [2, 25, 25], tmax: [3, 20, 12] };
const RAMP = [[0, 0, 0], [28, 20, 120], [0, 110, 220], [0, 190, 150], [120, 215, 40], [250, 225, 30], [250, 130, 20], [220, 20, 30]], LUT = Array.from({ length: 256 }, (_, i) => { const t = Math.min(.9999, i / 255) * 7, k = t | 0; return RAMP[k].map((a, j) => a + (RAMP[k + 1][j] - a) * (t - k)); });
const stripes = (i, w) => (i % w + (i / w | 0)) % 6 < 2 ? [255, 205, 232] : [235, 60, 150], GREEN = [60, 190, 110], gray = v => [v, v, v], hu = v => v / 2 - 10;
/* scans of the CT reader and of "Code stroke": their maps come ready made, at the usual limits */
const MADE = { nadia: { n: 28, core: 33, slow: 102, f: 'stroke-ct/cases/h' }, paul: { n: 28, core: 14, slow: 145, f: 'code-stroke/scans/a', one: 1 } };
export const warm = (...ids) => ids.forEach(id => (MADE[id] ? Promise.all(['ct', 'pa', 'pb'].map(f => sheet(`${MADE[id].f}-${f}.webp`))) : Promise.all([pack(id), sheet(`ct-perfusion/cases/${id}-ct.webp`)])).catch(() => { }));

/* o: { views: ['ct', 'mask'], title, low, slow, cut } */
export function Perf(id, z, o = {}) {
  const N = MADE[id], D = N || DATA[id], S = { low: 30, slow: 6, cut: null, line: false, z, ...o }; let job = 0;
  const row = el('div', { class: 'row' }), bar = el('input', { type: 'range', min: 0, max: D.n - 1, 'aria-label': 'Slice' }), nums = el('div', { class: 'nums' }), box = el('div', { class: 'perf' }, S.title && el('b', { class: 'tt', text: S.title }), row, el('div', { class: 'low' }, nums, bar, el('p', { class: 'soft small', text: 'The left of each picture is the patient’s right.' })));
  const go = n => { S.z = Math.max(0, Math.min(D.n - 1, n)); draw(); }; bar.oninput = () => go(+bar.value); box.addEventListener('wheel', e => { e.preventDefault(); go(S.z + Math.sign(e.deltaY)); }, { passive: false });
  let pics = []; const build = () => { pics = S.views.map(v => [v, el('canvas', { tabindex: 0, role: 'img' })]); row.style.setProperty('--n', pics.length); row.replaceChildren(...pics.map(([v, c]) => el('figure', {}, el('figcaption', { text: NAME[v] }), c))); };
  const paint = (c, w, h, f, up = 2) => { const t = document.createElement('canvas'); t.width = w; t.height = h; const im = new ImageData(w, h), d = im.data; for (let i = 0; i < w * h; i++) { const v = f(i); d[i * 4] = v[0]; d[i * 4 + 1] = v[1]; d[i * 4 + 2] = v[2]; d[i * 4 + 3] = 255; } t.getContext('2d').putImageData(im, 0, 0); c.width = w * up; c.height = h * up; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, c.width, c.height); return x; };
  /* without the wide margin around the head */
  const trim = x => { const c = x.canvas, a = Math.round(c.width * .12), b = Math.round(c.height * .1), w = Math.round(c.width * .78), h = Math.round(c.height * .78), d = x.getImageData(a, b, w, h); c.width = w; c.height = h; c.getContext('2d').putImageData(d, 0, 0); };
  function outline(x, p) { const k = x.canvas.width / W, m = p.infarct, q = S.z * A; x.strokeStyle = '#ffe04a'; x.lineWidth = Math.max(2, k); x.beginPath(); for (let r = 1; r < H - 1; r++) for (let a = 1; a < W - 1; a++) { const i = q + r * W + a; if (!m[i]) continue; const X = a * k, Y = r * k; if (!m[i - 1]) { x.moveTo(X, Y); x.lineTo(X, Y + k); } if (!m[i + 1]) { x.moveTo(X + k, Y); x.lineTo(X + k, Y + k); } if (!m[i - W]) { x.moveTo(X, Y); x.lineTo(X + k, Y); } if (!m[i + W]) { x.moveTo(X, Y + k); x.lineTo(X + k, Y + k); } } x.stroke(); }
  const win = (v, [w, l] = [44, 36]) => Math.max(0, Math.min(255, (v - l + w / 2) / w * 255));
  async function one(v, c) {
    const z = S.z;
    if (N) {
      const f = v === 'ct' ? 'ct' : v === 'mask' ? 'pb' : 'pa', w = f === 'ct' ? 416 : 208, h = f === 'ct' ? 516 : 258, get = async f => tile(await sheet(`${N.f}-${f}.webp`), w, h, z % 7, z / 7 | 0), d = await get(f), e = v === 'mask' && await get('pa');
      return () => trim(paint(c, w, h, v === 'ct' ? i => gray(win(N.one ? d[i * 4] - 40 : d[i * 4] + d[i * 4 + 1] * 256 - 100)) : v === 'mask' ? i => { const k = d[i * 4 + 1], b = e[i * 4]; return !b ? gray(0) : k > 150 ? stripes(i, w) : k > 50 ? GREEN : gray(Math.min(255, (b - 1) / 254 * 240 + 24)); } : i => { const b = d[i * 4 + { cbf: 0, cbv: 1, tmax: 2 }[v]]; return b ? LUT[Math.min(255, (b - 1) / 254 * MAP[v][1] / MAP[v][2] * 255) | 0] : gray(0); }, f === 'ct' ? 1.5 : 3));
    }
    if (v === 'ct' || v === 'mri') { const ct = v === 'ct', w = ct ? 336 : 224, h = ct ? 416 : 277, t = tile(await sheet(`ct-perfusion/cases/${id}-${v}.webp`), w, h, z % 4, z / 4 | 0), p = S.line && await pack(id); return () => { const x = paint(c, w, h, ct ? i => gray(win(hu(t[i * 4]))) : i => gray(t[i * 4])); if (p) outline(x, p); }; }
    if (S.cut != null) { const n = D.cut.length, w = 84, h = 104, [m, k] = await Promise.all([sheet('ct-perfusion/cases/b-cut.webp'), sheet('ct-perfusion/cases/b-cutmask.webp')]), f = tile(m, w, h, z, S.cut), late = tile(m, w, h, z, n + S.cut), code = tile(k, w, h, z, S.cut); return () => paint(c, w, h, v === 'mask' ? i => { const q = code[i * 4]; return q >= 128 ? stripes(i, w) : q ? GREEN : gray(Math.min(255, f[i * 4] * .9)); } : i => { const q = v === 'tmax' ? late[i * 4] * 20 / 12 : f[i * 4]; return q ? LUT[Math.min(255, q) | 0] : gray(0); }, 5); }
    const p = await pack(id), a = v === 'mask' && areas(p, S.low, S.slow), q = z * A;
    return () => { const x = paint(c, W, H, a ? i => a.core[q + i] ? stripes(i, W) : a.slow[q + i] ? GREEN : gray(p.raw[0][q + i] ? Math.min(255, (p.raw[0][q + i] - 1) / 254 * 240 + 24) : 0) : i => { const b = p.raw[MAP[v][0]][q + i]; return b ? LUT[Math.min(255, (b - 1) / 254 * MAP[v][1] / MAP[v][2] * 255) | 0] : gray(0); }, 3); if (S.line) outline(x, p); };
  }
  async function values() { if (N) return N; if (S.cut != null) { const [t, slow, core] = D.cut[S.cut]; return { core, slow, t }; } const p = await pack(id), a = areas(p, S.low, S.slow); return { core: volume(a.core, a.ml), slow: volume(a.slow, a.ml) }; }
  async function draw() {
    const me = ++job; bar.value = S.z;
    try {
      const V = await Promise.all([...pics.map(([v, c]) => one(v, c)), S.quiet ? null : values()]); if (me !== job) return; const n = V.pop(); V.forEach(f => f()); pics.forEach(([v, c]) => c.setAttribute('aria-label', `${NAME[v]}, slice ${S.z + 1} of ${D.n}`));
      const has = pics.some(([v]) => v === 'mask'); nums.replaceChildren(...(!n || !has && !S.numbers ? [] : [el('span', { class: 'core' }, `Flow under ${S.low}%`, el('b', { text: `${Math.round(n.core)} mL` })), el('span', { class: 'slow' }, `Delay over ${S.slow} s`, el('b', { text: `${Math.round(n.slow)} mL` })), S.line && el('span', { class: 'dead' }, 'Infarct on MRI', el('b', { text: `${D.lesion < 1 ? D.lesion : Math.round(D.lesion)} mL` }))].filter(Boolean)));
    } catch (e) { if (me === job) nums.replaceChildren(el('span', { text: 'The scan could not be loaded.' })); console.error(e); }
  }
  build(); draw();
  return { box, go, views(...v) { S.views = v; build(); draw(); }, limits(low, slow) { S.low = low; S.slow = slow; draw(); return this; }, cut(k) { S.cut = k; draw(); }, later() { S.line = true; if (!S.views.includes('mri')) { S.views = [...S.views, 'mri']; build(); } draw(); }, values };
}
