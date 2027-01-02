import { TREE, MARK, sample, bright, sacAt, clamp, pointAt, middle } from './model.js?v=20261231side';
import { el, btn, press } from './dom.js?v=20261231side';
import { Angio } from './angio.js?v=20261231side';
/* The neck is a real CT angiogram with its carotid arteries taken out. This file draws them back in with the dissection of the chosen day,
   as CT and as MRI. The MRI is simulated: each kind of tissue on the CT gets the brightness it would have on that sequence. */
const NX = 240, NY = 174, NZ = 120, PX = .5, PZ = 1.5, N = NX * NY * NZ;
let base, keep, flow, near = {}, noise; const still = {};
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pixels = i => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
function sheet(d, w, f) { const o = new Int16Array(N); for (let k = 0; k < NZ; k++) { const ox = k % 12 * NX, oy = (k / 12 | 0) * NY; for (let j = 0; j < NY; j++) for (let i = 0, a = ((oy + j) * w + ox) * 4, b = (k * NY + j) * NX; i < NX; i++) { o[b++] = f(d[a]); a += 4; } } return o; }
export async function loadScan() {
  const [a, b] = await Promise.all([load('scans/axial.webp'), load('scans/keep.webp')]); base = sheet(pixels(a), a.width, v => v * 4 - 200); keep = sheet(pixels(b), b.width, v => v);
  for (const side of ['L', 'R']) { near[side] = {}; for (const [v, r] of Object.entries({ ijv: 6.5, cca: 5, ica: 9, eca: 3.4, m1: 3.4, a1: 3.4 })) near[side][v] = close(TREE[side][v], r); }
  flow = arteries(); let s = 9; noise = Int8Array.from({ length: 4096 }, () => { let t = 0; for (let i = 0; i < 4; i++) t += (s = s * 16807 % 2147483647) / 2147483647; return (t - 2) * 26; });
}
/* the arteries left on the CT: long connected pieces. Small bright specks in bone are not arteries. */
function arteries() {
  const o = new Uint8Array(N), seen = new Uint8Array(N), step = [1, -1, NX, -NX, NX * NY, -NX * NY]; for (let i = 0; i < N; i++) if (keep[i] > 70 && !seen[i]) { const q = [i]; seen[i] = 1; let a = i, b = i; for (let h = 0; h < q.length; h++) { const n = q[h]; a = Math.min(a, n); b = Math.max(b, n); for (const d of step) { const m = n + d; if (m >= 0 && m < N && !seen[m] && keep[m] > 45) { seen[m] = 1; q.push(m); } } } if ((b - a) / (NX * NY) > 9 && q.length > 150) for (const n of q) { const x = n % NX, k = n / (NX * NY); if (k < 34 || x < 78 || x > 162) o[n] = 1; } } return o;
}
/* every voxel near an artery: the nearest point of the artery and the way from there to the voxel */
function close(p, R) {
  const best = new Map(); p.forEach((q, i) => { for (let k = Math.max(0, Math.ceil((q.z - R) / PZ - .5)); k < NZ && (k + .5) * PZ < q.z + R; k++) for (let j = Math.max(0, Math.ceil((q.y - R) / PX - .5)); j < NY && (j + .5) * PX < q.y + R; j++) for (let x = Math.max(0, Math.ceil((q.x - R) / PX - .5)); x < NX && (x + .5) * PX < q.x + R; x++) { const dx = (x + .5) * PX - q.x, dy = (j + .5) * PX - q.y, dz = (k + .5) * PZ - q.z, d = dx * dx + dy * dy + dz * dz; if (d > R * R) continue; const n = (k * NY + j) * NX + x, o = best.get(n); if (!o || d < o.d) best.set(n, { d, i, dx, dy, dz }); } });
  const m = best.size, o = { n: new Int32Array(m), i: new Uint16Array(m), dx: new Float32Array(m), dy: new Float32Array(m), dz: new Float32Array(m), p }; let c = 0; for (const [n, q] of best) { o.n[c] = n; o.i[c] = q.i; o.dx[c] = q.dx; o.dy[c] = q.dy; o.dz[c] = q.dz; c++; } return o;
}
/* Tissue brightness on MRI, read from the CT number. Fat is suppressed on all three. */
const LUT = { t1: [[-999, 4], [-150, 6], [-90, 34], [-30, 46], [20, 84], [60, 98], [110, 104], [190, 66], [420, 40], [600, 14], [2000, 8]], t2: [[-999, 4], [-150, 6], [-90, 26], [-30, 42], [10, 104], [40, 74], [70, 56], [110, 62], [190, 58], [420, 34], [600, 12], [2000, 6]], mra: [[-999, 3], [-150, 4], [-60, 30], [0, 40], [60, 46], [120, 44], [420, 22], [600, 10], [2000, 6]] };
const VESSEL = { t1: 10, t2: 12, mra: 232 }, WALL = { t1: 104, t2: 84, mra: 48 }, VEIN = { t1: 16, t2: 26, mra: 34 };
function backdrop(m) {
  if (still[m]) return still[m]; const o = new Int16Array(N), L = LUT[m], T = new Int16Array(2400); for (let h = 0, i = 0; h < 2400; h++) { const v = h - 400; while (i < L.length - 2 && v > L[i + 1][0]) i++; T[h] = L[i][1] + (L[i + 1][1] - L[i][1]) * clamp((v - L[i][0]) / (L[i + 1][0] - L[i][0])); }
  for (let i = 0; i < N; i++) { o[i] = flow[i] ? VESSEL[m] : T[base[i] + 400]; }
  /* an MRI slice is softer than a CT slice */
  const b = new Int16Array(N); for (let i = NX + 1; i < N - NX - 1; i++) b[i] = (o[i] * 4 + (o[i - 1] + o[i + 1] + o[i - NX] + o[i + NX]) * 2 + o[i - NX - 1] + o[i - NX + 1] + o[i + NX - 1] + o[i + NX + 1]) / 16 + noise[(i * 7) & 4095] * .16; return still[m] = b;
}
export function paint(pt, t, mode, late) {
  const ct = mode === 'cta', o = new Int16Array(N), amp = late ? 118 : 292; if (!ct) o.set(backdrop(mode)); else if (late) for (let i = 0; i < N; i++) o[i] = base[i] - keep[i] * .55; else o.set(base);
  const vein = ct ? late ? 185 : 0 : VEIN[mode]; if (vein) for (const side of ['L', 'R']) { const q = near[side].ijv; for (let c = 0; c < q.n.length; c++) { const a = clamp((q.p[q.i[c]].r - Math.hypot(q.dx[c], q.dy[c], q.dz[c])) / .8 + .5), n = q.n[c]; if (a && (!ct || o[n] < 200)) o[n] += (vein + noise[n & 4095] * (ct ? .5 : .2) - o[n]) * a; } }
  for (const side of ['L', 'R']) {
    const les = pt[side], b = les && bright(les, t), S = les && sacAt(les, side, t); const blood = !b ? 0 : ct ? 60 : mode === 't1' ? 100 + 142 * b.t1 : mode === 't2' ? 80 + 130 * b.t2 : 48 + 150 * b.t1;
    for (const v of ['cca', 'ica', 'eca', 'm1', 'a1']) { const q = near[side][v], P = q.p.map(p => sample(les, side, v, p.s, t, late));
      for (let c = 0; c < q.n.length; c++) {
        const s = P[q.i[c]], dx = q.dx[c], dy = q.dy[c], dz = q.dz[c], n = q.n[c], d = Math.hypot(dx, dy, dz), z = noise[n & 4095] * (ct ? 1 : .22); if (d > s.out + 2.2 && !S) continue; const dl = s.ox || s.oy ? Math.hypot(dx - s.ox, dy - s.oy, dz) : d;
        if (v === 'ica' && q.p[q.i[c]].s < 84) { const g = clamp((s.out + 1.9 - d) / 1.6); if (g && o[n] < 120) o[n] += ((ct ? -30 : mode === 'mra' ? 36 : 58) + z * .5 - o[n]) * g * .8; } /* a little fat around the artery */
        /* the wall, then the blood inside it, then the channel */
        const rim = ct ? 0 : .55, w = clamp((s.out + rim - d) / .5 + .5); if (w && (s.e > .04 || !ct)) { const thick = s.out - s.r, h = s.e > .04 ? clamp((s.out - d) / .5 + .5) * clamp((dl - s.r - .25) / .5 + .5) * clamp(thick / .7 - .2) : 0; o[n] += ((ct ? 58 : WALL[mode]) + z * .5 - o[n]) * w; if (h) o[n] += (blood + z * .6 - o[n]) * h; }
        if (s.r > .05) { const a = clamp((s.r - dl) / .55 + .5) * Math.min(1, s.r / .4); if (a) { const u = ct ? 52 + s.f * amp + z : s.f < .1 && mode === 'mra' ? 50 : mode === 'mra' ? 60 + s.f * 185 * clamp(s.r / .9, .8) : VESSEL[mode] + z * .4; if (!ct || u > o[n] || s.f < .5) o[n] += (u - o[n]) * a; } }
        if (S && v === 'ica') { const ds = (q.p[q.i[c]].s - S.s) / 1.5, a = clamp((S.r - Math.hypot(dx - S.dx, dy - S.dy, ds)) / .55 + .5); if (a) o[n] += ((ct ? 52 + amp * .97 + z : mode === 'mra' ? 190 : 24 + 26 * clamp(S.r / 3) + z) - o[n]) * a; }
      } }
    if (les?.kind && les.calc) lime(o, side, les, near[side].ica, ct);
  }
  return o;
}
/* calcium in a plaque: small lumps in the wall, white on CT and black on MRI */
function lime(o, side, les, q, ct) {
  let s = les.seed * 7919 + 13; const R = () => (s = s * 16807 % 2147483647) / 2147483647; R(); R(); const L = []; for (let i = 0; i < les.calc; i++) L.push({ s: les.from + 5 + (les.to - les.from - 8) * R(), a: les.turn + (R() - .5) * 2.6, r: (.8 + R() * .9) * (ct ? 1 : .55) });
  for (let c = 0; c < q.n.length; c++) { const p = q.p[q.i[c]]; if (p.s > les.to + 3) continue; for (const b of L) { const w = p.r * .95, k = clamp((b.r - Math.hypot(q.dx[c] - Math.cos(b.a) * w, q.dy[c] - Math.sin(b.a) * w, (p.s - b.s) * .6)) / .5 + .5); if (k) o[q.n[c]] += ((ct ? 880 : 8) - o[q.n[c]]) * k; } }
}
const grayCT = v => clamp((v + 130) / 620 * 255, 0, 255), gray = m => m === 'cta' ? grayCT : v => v < 0 ? 0 : v > 255 ? 255 : v;
export const TESTS = [['cta', 'CTA'], ['t1', 'MRI T1'], ['t2', 'MRI T2'], ['mra', 'TOF MRA'], ['dsa', 'Angiogram']];
const NOTE = { cta: 'Contrast is white. The clot in the wall is gray, close to muscle.', t1: 'Black-blood T1 with fat suppression. Flowing blood is dark, so blood in the wall stands out once it is a few days old. On other kinds of T1, flowing blood can be bright.', t2: 'Flowing blood is dark. Blood in the wall is often dark at first, then bright.', mra: 'Time-of-flight MRA without contrast. Moving blood is white. Old blood in the wall can also look white here.', dsa: 'Contrast goes into one common carotid. It shows only the channel. The wall cannot be seen.' };
/* One viewer for all the tests of one day. */
export class Scan {
  constructor(box, o = {}) {
    this.o = o; this.test = 'cta'; this.k = 45; this.dir = 'front'; this.late = false; this.t = 0; this.rings = []; this.small = Object.assign(document.createElement('canvas'), { width: NX, height: NY }); this.flatc = document.createElement('canvas');
    const cv = (c, w, h, l) => el('canvas', { className: c, width: w, height: h, tabIndex: 0, role: 'img', ariaLabel: l });
    this.ax = cv('ax', 960, 696, 'Axial slice of the neck. Up and down arrow keys change the slice.'); this.zr = cv('zo', 400, 400, 'Close view of the arteries on the patient’s right'); this.zl = cv('zo', 400, 400, 'Close view of the arteries on the patient’s left'); this.lm = cv('mi', 480, 720, 'Long view of the neck. Tap to move the slice.');
    this.sl = el('input', { type: 'range', min: 0, max: NZ - 1, value: 60, ariaLabel: 'Slice, low to high', oninput: () => this.go(NZ - 1 - +this.sl.value) });
    this.tabs = el('div', { className: 'tabs', role: 'group', ariaLabel: 'Test' }, TESTS.map(([id, n]) => btn(n, () => this.pick(id), '', { value: id }))); this.cap = el('p', { className: 'cap' });
    this.ph = [btn('First pass', () => { this.late = false; this.redo(); }), btn('Delayed', () => { this.late = true; this.redo(); o.used?.('late'); })]; this.vw = [btn('Front', () => this.turn('front')), btn('Right side', () => this.turn('side', 'R')), btn('Left side', () => this.turn('side', 'L'))]; this.bn = btn('Show bone', () => { this.bone = !this.bone; press(this.bn, this.bone); this.flat(); this.draw(); }); press(this.bn, false); this.phs = el('div', { className: 'seg', role: 'group', ariaLabel: 'Scan time' }, this.ph);
    this.slices = el('div', {}, el('div', { className: 'bar' }, el('div', { className: 'seg', role: 'group', ariaLabel: 'Long view' }, this.vw, this.bn), this.phs), el('div', { className: 'ctg' }, el('div', { className: 'cta' }, this.ax, el('label', { className: 'sli' }, el('span', { textContent: 'Slice' }), this.sl), el('div', { className: 'zz' }, el('figure', {}, this.zr, el('figcaption', { textContent: 'Patient’s right' })), el('figure', {}, this.zl, el('figcaption', { textContent: 'Patient’s left' })))), el('div', { className: 'ctm' }, this.lm)));
    const an = el('div', { hidden: true }); this.anbox = an; box.replaceChildren(el('div', { className: 'top' }, this.tabs, el('p', { className: 'chip', textContent: 'Simulated' })), this.slices, an, this.cap); this.an = new Angio(an);
    this.ax.addEventListener('wheel', e => { e.preventDefault(); this.go(this.k + Math.sign(e.deltaY)); }, { passive: false }); this.ax.onkeydown = this.lm.onkeydown = e => { const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -8, PageDown: 8 }[e.key]; if (d) { e.preventDefault(); this.go(this.k + d); } };
    const mv = e => { const r = this.lm.getBoundingClientRect(); this.go(Math.round((e.clientY - r.top) / r.height * NZ - .5)); }; this.lm.onpointerdown = e => { this.lm.setPointerCapture(e.pointerId); mv(e); this.lm.onpointermove = mv; }; this.lm.onpointerup = this.lm.onpointercancel = () => { this.lm.onpointermove = null; };
  }
  /* patient: { R: lesion, L: lesion }. tests: the ones done on this day */
  load(pt, t, o = {}) {
    this.pt = pt; this.t = t; this.rings = []; this.only = o.tests || TESTS.map(q => q[0]); for (const b of this.tabs.children) b.disabled = !this.only.includes(b.value); if (o.test) this.test = o.test; if (!this.only.includes(this.test)) this.test = this.only[0];
    if (o.look) { this.look = o.look; const s = pt[o.look] ? middle(pt[o.look]) : 50; this.k = Math.round(pointAt(o.look, 'ica', s).z / PZ - .5); this.late = false; this.dir = 'front'; this.an.home(o.look); } this.look ||= 'R'; this.redo();
  }
  pick(id) { this.test = id; this.rings = []; this.o.used?.(id); this.redo(); this.o.on?.(id); }
  turn(d, s) { this.dir = d; if (s) this.look = s; this.flat(); this.draw(); }
  redo() {
    const dsa = this.test === 'dsa'; for (const b of this.tabs.children) press(b, b.value === this.test); this.slices.hidden = dsa; this.anbox.hidden = !dsa; this.cap.textContent = NOTE[this.test]; this.phs.hidden = this.bn.hidden = this.test !== 'cta'; press(this.ph[0], !this.late); press(this.ph[1], this.late);
    if (dsa) return this.an.load(this.pt, this.t); this.vol = paint(this.pt, this.t, this.test, this.test === 'cta' && this.late); this.flat(); this.draw();
  }
  go(k) { this.k = clamp(k, 0, NZ - 1); this.sl.value = NZ - 1 - this.k; this.draw(); }
  /* Long view. CT and MRA: the brightest point through a slab. T1 and T2: a thin sheet bent along the artery. */
  flat() {
    const f = this.dir === 'front', W = f ? NX : NY, V = this.vol, m = this.flatc, g0 = gray(this.test), bent = this.test === 't1' || this.test === 't2', cut = this.test === 'cta' && !this.bone; m.width = W; m.height = NZ; const g = m.getContext('2d'), im = g.createImageData(W, NZ), d = im.data, u = f ? 'y' : 'x', way = side => { const a = TREE[side].cca.concat(TREE[side].ica.filter(p => p.s < MARK[side].petrous)); return Array.from({ length: NZ }, (_, k) => { const z = (k + .5) * PZ; return a.reduce((b, p) => Math.abs(p.z - z) < Math.abs(b.z - z) ? p : b)[u] / PX; }); };
    const w = { R: way('R'), L: way('L') }, all = f ? w.R.concat(w.L) : w[this.look], pad = f ? 6 : 6, lo = Math.max(0, Math.min(...all) - pad | 0), hi = Math.min(f ? NY : NX, Math.max(...all) + pad | 0); let c = 0;
    for (let k = 0; k < NZ; k++) for (let i = 0; i < W; i++) { const q = f ? w.R[k] + (w.L[k] - w.R[k]) * clamp((i - 80) / 80) : w[this.look][k], a = bent ? Math.round(q) - 1 : lo, b = bent ? a + 3 : hi; let v = bent ? 0 : -999; for (let j = a; j < b; j++) { const n = f ? (k * NY + j) * NX + i : (k * NY + i) * NX + j; let x = V[n]; if (cut && base[n] > 110 && x <= base[n]) x = 45 + (flow[n] ? keep[n] : 0); if (bent) v += x / 3; else if (x > v) v = x; } d[c] = d[c + 1] = d[c + 2] = g0(v - (this.test === 'cta' ? 40 : 0)); d[c + 3] = 255; c += 4; }
    g.putImageData(im, 0, 0); this.lm.width = f ? 480 : 348; this.lm.classList.toggle('side', !f); press(this.vw[0], f); press(this.vw[1], !f && this.look === 'R'); press(this.vw[2], !f && this.look === 'L');
  }
  draw() {
    this.sl.value = NZ - 1 - this.k; const V = this.vol, g0 = gray(this.test), g = this.small.getContext('2d'), im = g.createImageData(NX, NY), d = im.data; for (let i = 0, n = this.k * NX * NY; i < NX * NY; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g0(V[n++]); d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    const A = this.ax.getContext('2d'); A.imageSmoothingQuality = 'high'; A.drawImage(this.small, 0, 0, 960, 696); const z = (this.k + .5) * PZ, sx = 8, tag = (c, t, x, y, al = 'left') => { c.font = '600 26px "Figtree",system-ui,sans-serif'; c.textAlign = al; c.lineWidth = 4; c.strokeStyle = '#000'; c.strokeText(t, x, y); c.fillStyle = '#e3e3e6'; c.fillText(t, x, y); }; tag(A, 'R', 14, 34); tag(A, 'L', 946, 34, 'right');
    for (const [c, side] of [[this.zr, 'R'], [this.zl, 'L']]) {
      const a = TREE[side].cca.concat(TREE[side].ica), m = a.reduce((b, p) => Math.abs(p.z - z) < Math.abs(b.z - z) ? p : b), w = 26, x0 = m.x - w / 2, y0 = m.y - w / 2, G = c.getContext('2d'), k = 400 / w; G.imageSmoothingQuality = 'high'; G.fillStyle = '#000'; G.fillRect(0, 0, 400, 400); G.drawImage(this.small, x0 / PX, y0 / PX, w / PX, w / PX, 0, 0, 400, 400); A.strokeStyle = '#f0f0f1'; A.lineWidth = 2; A.strokeRect(x0 * sx, y0 * sx, w * sx, w * sx);
      for (const r of this.rings) if (r.side === side) { const p = pointAt(side, 'ica', r.s); if (Math.abs(p.z - z) < 3) { ring(G, (p.x - x0) * k, (p.y - y0) * k, 76); ring(A, p.x * sx, p.y * sx, 44); } }
    }
    const M = this.lm.getContext('2d'), f = this.dir === 'front', W = this.lm.width, u = f ? 'x' : 'y'; M.imageSmoothingQuality = 'high'; M.drawImage(this.flatc, 0, 0, W, 720); M.fillStyle = '#f0f0f1b0'; M.fillRect(0, z * 4 - 1, W, 2); if (f) { tag(M, 'R', 12, 32); tag(M, 'L', W - 12, 32, 'right'); } else { tag(M, 'Front', 12, 32); tag(M, 'Back', W - 12, 32, 'right'); }
    for (const r of this.rings) if (f || r.side === this.look) { const p = pointAt(r.side, 'ica', r.s); ring(M, p[u] * 4, p.z * 4, 34); }
  }
  /* ring a place on this test: side, distance above the bifurcation */
  show(side, s, test, late) { if (test) this.test = test; this.late = !!late; this.look = side; this.rings = []; this.redo(); if (this.test === 'dsa') return this.an.show(side, s); this.rings = [{ side, s }]; this.go(Math.round(pointAt(side, 'ica', s).z / PZ - .5)); }
  tick(now) { if (this.test === 'dsa') this.an.tick(now); }
}
export function ring(g, x, y, r) { g.lineWidth = 7; g.strokeStyle = '#000a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#ffd23f'; g.stroke(); }
