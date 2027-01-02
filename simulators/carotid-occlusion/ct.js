import { TREE, MARK, sample, clamp, pointAt, other, NECK_AT, reading } from './model.js?v=20261231side';
import { el, btn, press } from './dom.js?v=20261231side';
/* The CT angiogram. The neck is a real scan with its carotid arteries taken out. This file draws them back in with the patient's disease. */
const NX = 240, NY = 174, NZ = 120, PX = .5, PZ = 1.5, N = NX * NY * NZ;
let base, keep, near = {}, noise;
const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const pixels = (img, w = img.width, h = img.height) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
function sheet(d, w, f) { const o = new Int16Array(N); for (let k = 0; k < NZ; k++) { const ox = k % 12 * NX, oy = (k / 12 | 0) * NY; for (let j = 0; j < NY; j++) for (let i = 0, a = ((oy + j) * w + ox) * 4, b = (k * NY + j) * NX; i < NX; i++) o[b++] = f(d[a]), a += 4; } return o; }
export async function loadScan(url) {
  const [a, b] = await Promise.all([load(url('scans/axial.webp')), load(url('scans/keep.webp'))]); base = sheet(pixels(a), a.width, v => v * 4 - 200); keep = sheet(pixels(b), b.width, v => v);
  for (const side of ['L', 'R']) { near[side] = {}; for (const v of ['ijv', 'cca', 'ica', 'eca', 'm1', 'a1']) near[side][v] = close(TREE[side][v], v === 'ijv' ? 6.5 : v === 'ica' ? 5.6 : v === 'cca' ? 5 : 3.4); }
  let s = 9; noise = Int8Array.from({ length: 4096 }, () => { let t = 0; for (let i = 0; i < 4; i++) t += (s = s * 16807 % 2147483647) / 2147483647; return (t - 2) * 26; });
}
/* every voxel near an artery: which point of the artery is nearest, how far, and on which side of the middle it lies */
function close(p, R) {
  const best = new Map(); p.forEach((q, i) => { for (let k = Math.max(0, Math.ceil((q.z - R) / PZ - .5)); k < NZ && (k + .5) * PZ < q.z + R; k++) for (let j = Math.max(0, Math.ceil((q.y - R) / PX - .5)); j < NY && (j + .5) * PX < q.y + R; j++) for (let x = Math.max(0, Math.ceil((q.x - R) / PX - .5)); x < NX && (x + .5) * PX < q.x + R; x++) { const dx = (x + .5) * PX - q.x, dy = (j + .5) * PX - q.y, dz = (k + .5) * PZ - q.z, d = dx * dx + dy * dy + dz * dz; if (d > R * R) continue; const n = (k * NY + j) * NX + x, o = best.get(n); if (!o || d < o.d) best.set(n, { d, i, dx, dy, dz }); } });
  const m = best.size, o = { n: new Int32Array(m), i: new Uint16Array(m), d: new Float32Array(m), dx: new Float32Array(m), dy: new Float32Array(m), p }; let c = 0; for (const [n, q] of best) { o.n[c] = n; o.i[c] = q.i; o.d[c] = Math.sqrt(q.d); o.dx[c] = q.dx; o.dy[c] = q.dy; c++; } return o;
}
const VES = ['cca', 'ica', 'eca', 'm1', 'a1'];
export function paint(pt, late, bone = true) {
  const o = new Int16Array(N); if (bone) for (let i = 0; i < N; i++) o[i] = base[i] - (late ? keep[i] * .55 : 0); else for (let i = 0; i < N; i++) o[i] = (base[i] > 110 ? 45 : Math.min(base[i], 80)) + keep[i] * (late ? .4 : 1);
  if (late) for (const side of ['L', 'R']) { const q = near[side].ijv; for (let c = 0; c < q.n.length; c++) { const r = q.p[q.i[c]].r, a = clamp((r - q.d[c]) / .8 + .5), n = q.n[c]; if (a && o[n] < 200) o[n] += (185 + noise[n & 4095] * .5 - o[n]) * a; } }
  const amp = late ? 118 : 292;
  for (const side of ['L', 'R']) {
    const les = pt[side], S = {}; for (const v of VES) S[v] = near[side][v].p.map(q => sample(les, side, v, q.s, late));
    for (const v of VES) { const q = near[side][v]; for (let c = 0; c < q.n.length; c++) { const s = S[v][q.i[c]], d = q.d[c], n = q.n[c]; if (s.out > s.r + .15 || s.soft) { let a = clamp((s.out - d) / .5 + .5); if (a) o[n] += ((s.clot ? 62 : s.soft ? 42 : s.wall) + noise[n & 4095] * .5 - o[n]) * a; } if (les?.end && v === 'ica' && q.p[q.i[c]].s >= les.end.s && q.p[q.i[c]].s < 46) { const a = clamp(1 - Math.abs(d - s.out) / .75) * .8; if (a) o[n] += ((late ? 150 : 135) - o[n]) * a; } /* the wall takes up contrast: a ring around a dark channel */ if (les?.canal && v === 'ica') { const z = q.p[q.i[c]].s; if (z > MARK[side].base + 5 && z < MARK[side].cavernous && d > s.r + .7 && d < s.r + 3.4) o[n] = Math.max(o[n], 640 + noise[n & 4095] * 4); } } }
    for (const v of VES) { const q = near[side][v]; for (let c = 0; c < q.n.length; c++) { const s = S[v][q.i[c]], d = q.d[c], n = q.n[c]; if (s.r < .05) continue; const a = clamp((s.r - d) / .55 + .5) * Math.min(1, s.r / .4); if (!a) continue; let f = s.f; if (s.layer) { const h = clamp(q.dy[c] / s.r, -1, 1); /* heavy contrast sinks to the back of the artery in a patient lying down */ f = clamp(f + s.layer * (.5 * h - .12)); } const hu = 52 + f * amp + (s.clot ? 8 : 0) + noise[n & 4095]; if (hu > o[n] || (s.clot || f < .5) && o[n] < 200) o[n] += (hu - o[n]) * a; } }
    if (les?.plaque?.calc) lime(o, side, les, near[side].ica);
  }
  return o;
}
/* calcium in the plaque: small bright lumps in the wall */
function lime(o, side, les, q) {
  let s = les.plaque.seed * 7919 + 13; const R = () => (s = s * 16807 % 2147483647) / 2147483647; R(); R(); const L = [], P = les.plaque;
  for (let i = 0; i < P.calc; i++) L.push({ s: P.from + 2 + (P.to - P.from - 4) * R(), a: R() * 6.283, r: .8 + R() * .9 });
  for (let c = 0; c < q.n.length; c++) { const p = q.p[q.i[c]]; if (p.s > P.to + 3) continue; for (const b of L) { const out = p.r * .95, dx = q.dx[c] - Math.cos(b.a) * out, dy = q.dy[c] - Math.sin(b.a) * out, d = Math.hypot(dx, dy, (p.s - b.s) * .6), k = clamp((b.r - d) / .5 + .5); if (k) o[q.n[c]] += (880 - o[q.n[c]]) * k; } }
}
const LO = -130, WD = 620, gray = v => { const x = (v - LO) / WD * 255; return x < 0 ? 0 : x > 255 ? 255 : x; };
export class Ct {
  constructor(box, o = {}) {
    this.o = o; this.k = 60; this.late = false; this.bone = true; this.dir = 'front'; this.rings = []; this.meas = false; this.small = document.createElement('canvas'); this.small.width = NX; this.small.height = NY; this.mip = document.createElement('canvas');
    const cv = (c, w, h, l) => el('canvas', { className: c, width: w, height: h, tabIndex: 0, role: 'img', ariaLabel: l });
    this.ax = cv('ax', 960, 696, 'Axial slice of the neck. Use the up and down arrow keys to change slice.'); this.zr = cv('zo', 400, 400, 'Close view of the arteries on the patient’s right'); this.zl = cv('zo', 400, 400, 'Close view of the arteries on the patient’s left'); this.lm = cv('mi', 480, 720, 'Long view of the neck. Tap to move the slice.');
    this.sl = el('input', { type: 'range', min: 0, max: NZ - 1, value: 60, ariaLabel: 'Slice, low to high', oninput: () => this.go(NZ - 1 - +this.sl.value) });
    this.cr = el('figcaption', { textContent: 'Patient’s right' }); this.cl = el('figcaption', { textContent: 'Patient’s left' });
    this.mn = el('p', { className: 'cap', hidden: true, textContent: 'Widths come from the model, not from the picture. Dashed ring: contrast only partly fills the artery, or its wall is layered, so a width measured on a real scan would be unreliable.' });
    const ph = [btn('First pass', () => this.phase(false)), btn('Delayed', () => this.phase(true))], vw = [btn('Front', () => this.turn('front')), btn('Right side', () => this.turn('side', 'R')), btn('Left side', () => this.turn('side', 'L'))]; this.ph = ph; this.vw = vw;
    this.bn = btn('Hide bone', () => { this.bone = !this.bone; press(this.bn, !this.bone); this.redo(); }); this.ms = btn('Measure', () => { this.meas = !this.meas; press(this.ms, this.meas); this.draw(); o.used?.('measure'); });
    press(this.bn, false); press(this.ms, false);
    box.replaceChildren(el('div', { className: 'bar' }, el('div', { className: 'seg', role: 'group', ariaLabel: 'Scan time' }, ph), el('div', { className: 'seg' }, this.ms, this.bn), el('div', { className: 'seg', role: 'group', ariaLabel: 'Long view' }, vw)),
      el('div', { className: 'ctg' }, el('div', { className: 'cta' }, this.ax, el('label', { className: 'sli' }, el('span', { textContent: 'Slice' }), this.sl), el('div', { className: 'zz' }, el('figure', {}, this.zr, this.cr), el('figure', {}, this.zl, this.cl)), this.mn), el('div', { className: 'ctm' }, this.lm)));
    this.ax.onwheel = e => { e.preventDefault(); this.go(this.k + Math.sign(e.deltaY)); }; const key = e => { const d = { ArrowUp: -1, ArrowDown: 1, PageUp: -8, PageDown: 8 }[e.key]; if (d) { e.preventDefault(); this.go(this.k + d); } }; this.ax.onkeydown = this.lm.onkeydown = key;
    const mv = e => { const r = this.lm.getBoundingClientRect(); this.go(Math.round((e.clientY - r.top) / r.height * NZ - .5)); }; this.lm.onpointerdown = e => { this.lm.setPointerCapture(e.pointerId); mv(e); this.lm.onpointermove = mv; }; this.lm.onpointerup = this.lm.onpointercancel = () => { this.lm.onpointermove = null; };
  }
  load(pt, keepView) { this.pt = pt; this.cache = {}; this.ph[1].disabled = !!pt.missing?.includes('late'); this.rings = []; this.side = pt.side; if (!keepView || !this.o.blind) this.look = this.o.blind ? 'R' : pt.side; if (!keepView) { this.late = false; this.bone = true; this.dir = 'front'; this.meas = false; press(this.bn, false); press(this.ms, false); this.k = Math.round(pointAt('R', 'ica', NECK_AT('R')).z / PZ - .5); this.sl.value = NZ - 1 - this.k; } this.redo(); }
  phase(l) { this.late = l; this.redo(); this.o.used?.(l ? 'late' : 'early'); }
  turn(d, s) { this.dir = d; if (s) this.look = s; this.flat(); this.draw(); }
  redo() { const key = +this.late + '' + +this.bone; this.vol = this.cache[key] ||= paint(this.pt, this.late, this.bone); this.flat(); this.draw(); }
  go(k) { this.k = Math.max(0, Math.min(NZ - 1, k)); this.sl.value = NZ - 1 - this.k; this.draw(); }
  /* brightest-point view through a slab that holds the carotid */
  range() { const s = this.sideShown(); if (this.dir === 'front') { if (!this.bone) return [0, NY]; const y = ['L', 'R'].flatMap(q => TREE[q].cca.concat(TREE[q].ica.filter(p => p.s < MARK[q].base + 6)).map(p => p.y)); return [(Math.min(...y) - 3) / PX | 0, (Math.max(...y) + 3) / PX | 0]; } const x = TREE[s].cca.concat(TREE[s].ica.filter(p => p.s < MARK[s].base + 6)).map(p => p.x), pad = this.bone ? 3 : 24, mid = NX / 2; return [Math.max(s === 'R' ? 0 : mid, (Math.min(...x) - pad) / PX | 0), Math.min(s === 'R' ? mid : NX, (Math.max(...x) + pad) / PX | 0)]; }
  flat() {
    const f = this.dir === 'front', [a, b] = this.range(), W = f ? NX : NY, m = this.mip, V = this.vol; m.width = W; m.height = NZ; const g = m.getContext('2d'), im = g.createImageData(W, NZ), d = im.data; let c = 0;
    for (let k = 0; k < NZ; k++) for (let i = 0; i < W; i++) { let v = -999; if (f) for (let j = a, n = (k * NY + a) * NX + i; j < b; j++, n += NX) { if (V[n] > v) v = V[n]; } else for (let x = a, n = (k * NY + i) * NX + a; x < b; x++, n++) if (V[n] > v) v = V[n]; d[c] = d[c + 1] = d[c + 2] = gray(v - 40); d[c + 3] = 255; c += 4; }
    g.putImageData(im, 0, 0); this.lm.width = f ? 480 : 348; this.lm.classList.toggle('side', !f); press(this.vw[0], f); press(this.vw[1], !f && this.look === 'R'); press(this.vw[2], !f && this.look === 'L'); press(this.ph[0], !this.late); press(this.ph[1], this.late);
  }
  /* where each artery crosses this slice; only counted in the neck */
  cut(side) { const z = (this.k + .5) * PZ, r = {}; for (const v of ['cca', 'ica', 'eca']) { const a = TREE[side][v].filter(p => v !== 'ica' || p.s < MARK[side].base + 4), q = a.reduce((b, p) => Math.abs(p.z - z) < Math.abs(b.z - z) ? p : b); if (Math.abs(q.z - z) < 1 && !(v !== 'cca' && q.s < 2.5)) r[v] = q; } return r; }
  draw() {
    this.mn.hidden = !this.meas;
    const V = this.vol, g = this.small.getContext('2d'), im = g.createImageData(NX, NY), d = im.data; for (let i = 0, n = this.k * NX * NY; i < NX * NY; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = gray(V[n++]); d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0);
    const A = this.ax.getContext('2d'); A.imageSmoothingEnabled = true; A.imageSmoothingQuality = 'high'; A.drawImage(this.small, 0, 0, 960, 696); const z = (this.k + .5) * PZ, sx = 960 / 120;
    const tag = (c, t, x, y, al = 'left') => { c.font = '600 26px "Figtree",system-ui,sans-serif'; c.textAlign = al; c.fillStyle = '#e3e3e6'; c.fillText(t, x, y); }; tag(A, 'R', 14, 34); tag(A, 'L', 946, 34, 'right');
    for (const [c, side, cap] of [[this.zr, 'R', this.cr], [this.zl, 'L', this.cl]]) {
      const q = this.cut(side), m = q.ica || q.cca || (TREE[side].ica.reduce((b, p) => Math.abs(p.z - z) < Math.abs(b.z - z) ? p : b)), w = 26, x0 = m.x - w / 2, y0 = m.y - w / 2, G = c.getContext('2d'), k = 400 / w; G.imageSmoothingEnabled = true; G.imageSmoothingQuality = 'high'; G.fillStyle = '#000'; G.fillRect(0, 0, 400, 400); G.drawImage(this.small, x0 / PX, y0 / PX, w / PX, w / PX, 0, 0, 400, 400);
      A.strokeStyle = '#f0f0f1'; A.lineWidth = 2; A.strokeRect(x0 * sx, y0 * sx, w * sx, w * sx); const say = [];
      if (this.meas) for (const v of ['cca', 'ica', 'eca']) if (q[v]) { const { mm, sure } = reading(this.pt[side], side, v, q[v].s, this.late), X = (q[v].x - x0) * k, Y = (q[v].y - y0) * k; if (X < -20 || X > 420 || Y < -20 || Y > 420) continue; G.strokeStyle = mm && !sure ? '#ffb36b' : '#7dff9a'; G.lineWidth = 3; G.setLineDash(mm && !sure ? [9, 7] : []); G.beginPath(); G.arc(X, Y, Math.max(9, mm / 2 * k + 3), 0, 7); G.stroke(); G.setLineDash([]); say.push(`${{ cca: 'CCA', ica: 'ICA', eca: 'ECA' }[v]} ${!mm ? 'no contrast' : sure ? mm.toFixed(1) + ' mm' : `unclear edge (model ${mm.toFixed(1)} mm)`}`); }
      cap.textContent = (side === 'R' ? 'Patient’s right' : 'Patient’s left') + (this.meas ? say.length ? ': ' + say.join(', ') : ': measure lower, in the neck' : '');
      for (const r of this.rings) if (r.side === side) { const p = pointAt(side, r.v, r.s); if (Math.abs(p.z - z) < 3) { ring(G, (p.x - x0) * k, (p.y - y0) * k, 62); ring(A, p.x * sx, p.y * sx, 40); } }
    }
    const M = this.lm.getContext('2d'), f = this.dir === 'front', W = this.lm.width, u = f ? 'x' : 'y'; M.imageSmoothingEnabled = true; M.imageSmoothingQuality = 'high'; M.drawImage(this.mip, 0, 0, W, 720); M.fillStyle = '#f0f0f1cc'; M.fillRect(0, z * 4 - 1, W, 2); if (f) { tag(M, 'R', 12, 32); tag(M, 'L', W - 12, 32, 'right'); } else { tag(M, 'Front', 12, 32); tag(M, 'Back', W - 12, 32, 'right'); }
    for (const r of this.rings) if (f || r.side === this.sideShown()) { const p = pointAt(r.side, r.v, r.s); ring(M, p[u] * 4, p.z * 4, r.big || 30); }
  }
  sideShown() { return this.look; }
  /* show a sign: go to its slice and ring it */
  show(r, view = {}) { this.rings = r || []; if (view.late != null && view.late !== this.late || view.bone != null && view.bone !== this.bone || view.dir && view.dir !== this.dir) { this.late = view.late ?? this.late; this.bone = view.bone ?? this.bone; this.dir = view.dir || this.dir; press(this.bn, !this.bone); this.redo(); } if (view.meas != null) { this.meas = view.meas; press(this.ms, this.meas); } if (r?.length) this.go(Math.round(pointAt(r[0].side, r[0].v, r[0].s).z / PZ - .5)); else this.draw(); }
}
export function ring(g, x, y, r) { g.lineWidth = 7; g.strokeStyle = '#000a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.lineWidth = 3.5; g.strokeStyle = '#ffd23f'; g.stroke(); }
