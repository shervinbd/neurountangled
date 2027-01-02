import { TREE, MARK, onAngio, sacAt, pointAt } from './model.js?v=20261231side';
import { el, btn, press } from './dom.js?v=20261231side';
import { ring } from './scan.js?v=20261231side';
/* The angiogram: contrast goes into one common carotid and the picture is the shadow of every filled channel. */
const PX = .36, TOP = -46, HT = 226, H = Math.round(HT / PX), T_END = 9;
const VIEW = { side: { u: 'y', a: -24, w: 116 }, front: { u: 'x', a: 0, w: 116 } };
function spline(p) { const o = []; let s = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), n = Math.max(2, Math.ceil(L)); for (let k = 0; k < n; k++) { const t = k / n, f = j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3), q = { x: f(0), y: f(1), z: f(2) }; if (o.length) { const l = o.at(-1); s += Math.hypot(q.x - l.x, q.y - l.y, q.z - l.z); } q.s = s; o.push(q); } } return o; }
/* branches the scan is too coarse to trace. Offsets in mm: out to the patient's side, back, up. */
function branches(side) {
  const o = side === 'R' ? -1 : 1, M = MARK[side], from = (v, s) => pointAt(side, v, s), end = v => TREE[side][v].at(-1), mk = (p, off, r0, r1, v, s0) => { const q = spline([[p.x, p.y, p.z], ...off.map(([a, b, c]) => [p.x + o * a, p.y + b, p.z - c])]), n = q.length; q.forEach((e, i) => { e.r = r0 + (r1 - r0) * i / n; e.s += s0; }); return { v, p: q }; }, E = end('eca'), m = end('m1'), a = end('a1');
  return [
    mk(from('eca', 5), [[1, -8, 1], [-3, -15, -9], [-5, -17, -24]], 1, .6, 'ext', 5), mk(from('eca', 13), [[0, -9, 5], [-4, -18, -1], [-7, -28, 6]], 1.1, .5, 'ext', 13), mk(from('eca', 19), [[2, -10, 9], [5, -19, 4], [6, -29, 12], [2, -33, 30]], 1.2, .6, 'ext', 19),
    mk(from('eca', 21), [[2, 7, 7], [4, 20, 16], [2, 38, 30], [-2, 48, 52]], 1.1, .5, 'ext', 21), mk(E, [[3, -1, 9], [4, 0, 24], [4, -4, 44], [2, 3, 66], [0, 16, 86]], 1.3, .5, 'ext', E.s), mk(E, [[0, -6, 7], [-10, -14, 11], [-16, -25, 14], [-20, -32, 18]], 1.3, .6, 'ext', E.s), mk(from('eca', E.s - 6), [[2, 8, 6], [3, 13, 18]], .8, .4, 'ext', E.s - 6),
    mk(from('ica', M.eye), [[2, -9, 2], [4, -18, 4], [3, -27, 1]], .7, .45, 'eye', M.eye - M.top),
    mk(m, [[4, 3, 6], [5, 6, 20], [2, 2, 38], [-6, -4, 50]], 1, .4, 'm1', m.s), mk(m, [[5, 6, 4], [6, 16, 15], [4, 26, 30], [-4, 32, 44]], 1, .4, 'm1', m.s), mk(m, [[4, 7, -1], [6, 19, 4], [5, 34, 12], [0, 46, 22]], .95, .4, 'm1', m.s), mk(m, [[3, -4, 8], [4, -12, 20], [0, -19, 34]], .8, .35, 'm1', m.s), mk(m, [[5, 10, 8], [5, 24, 22], [1, 38, 36]], .75, .35, 'm1', m.s),
    mk(a, [[0, -6, 5], [0, -12, 17], [0, -6, 31], [0, 10, 37], [0, 30, 36]], .9, .4, 'a1', a.s), mk(a, [[0, -9, 7], [-1, -19, 22], [-1, -16, 40], [-1, -4, 53]], .8, .35, 'a1', a.s)
  ];
}
const plans = {};
function plan(side, dir) {
  const key = side + dir; if (plans[key]) return plans[key]; const V = VIEW[dir], W = Math.round(V.w / PX), u0 = dir === 'side' ? V.a : side === 'R' ? -6 : 10, T = [...['cca'].map(v => ({ v, p: TREE[side][v] })), ...[[-1, 104], [104, 134], [134, 999]].map(([a, b]) => ({ v: 'ica', p: TREE[side].ica.filter(q => q.s > a && q.s <= b) })), ...['eca', 'm1', 'a1'].map(v => ({ v, p: TREE[side][v] })), ...branches(side)];
  for (const t of T) { const m = new Map(); t.p.forEach((q, i) => { const U = (q[V.u] - u0) / PX, Z = (q.z - TOP) / PX, R = (t.v === 'ica' && q.s < 95 ? 4.2 : q.r * 1.12 + .5) / PX; for (let y = Math.max(0, Math.ceil(Z - R)); y < H && y < Z + R; y++) for (let x = Math.max(0, Math.ceil(U - R)); x < W && x < U + R; x++) { const d = Math.hypot(x - U, y - Z) * PX, n = y * W + x, o = m.get(n); if (d <= R * PX && (!o || d < o.d)) m.set(n, { d, i, x: (x - U) * PX, y: (y - Z) * PX }); } }); t.n = Int32Array.from(m.keys()); t.i = Uint16Array.from([...m.values()], q => q.i); for (const k of ['d', 'x', 'y']) t[k] = Float32Array.from([...m.values()], q => q[k]); }
  return plans[key] = { W, u0, T };
}
const bones = {}; export function loadBones() { return Promise.all(['side', 'front'].map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { bones[n] = i; ok(); }; i.onerror = no; i.src = `scans/bone-${n}.webp`; }))); }
export class Angio {
  constructor(box) {
    this.dir = 'side'; this.side = 'R'; this.sec = 2.2; this.c = el('canvas', { className: 'an', role: 'img', ariaLabel: 'Angiogram of one carotid artery' }); this.pp = btn('Play', () => this.play()); this.sl = el('input', { type: 'range', min: 0, max: T_END, step: .05, value: 0, ariaLabel: 'Time after the injection starts', oninput: () => { this.on = false; this.seek(+this.sl.value); } }); this.out = el('output');
    this.vw = [btn('Side', () => this.turn('side')), btn('Front', () => this.turn('front'))]; this.sd = [btn('Right carotid', () => this.pick('R')), btn('Left carotid', () => this.pick('L'))];
    box.replaceChildren(el('div', { className: 'bar' }, el('div', { className: 'seg', role: 'group', ariaLabel: 'Injected side' }, this.sd), el('div', { className: 'seg', role: 'group', ariaLabel: 'View' }, this.vw)), this.c, el('div', { className: 'play' }, this.pp, this.sl, this.out)); this.off = document.createElement('canvas');
  }
  home(side) { this.side = side; this.sec = 2.2; this.on = false; this.rings = []; }
  load(pt, t) { this.pt = pt; this.t = t; this.rings = []; this.setup(); }
  pick(s) { this.side = s; this.rings = []; this.setup(); }
  turn(d) { this.dir = d; this.rings = []; this.setup(); }
  setup() {
    const P = this.P = plan(this.side, this.dir); this.sum = new Float32Array(P.W * H); this.off.width = P.W; this.off.height = H; this.g = this.off.getContext('2d'); this.c.width = P.W * 2; this.c.height = H * 2; press(this.vw[0], this.dir === 'side'); press(this.vw[1], this.dir === 'front'); press(this.sd[0], this.side === 'R'); press(this.sd[1], this.side === 'L');
    if (!P.bg) { const b = document.createElement('canvas'); b.width = P.W; b.height = H; const g = b.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, P.W, H); g.drawImage(bones[this.dir], -P.u0 / PX, -TOP / PX, (this.dir === 'side' ? 87 : 120) / PX, 180 / PX); const d = g.getImageData(0, 0, P.W, H).data; let s = 77; P.bg = new Float32Array(P.W * H); for (let i = 0; i < P.bg.length; i++) { s = s * 16807 % 2147483647; P.bg[i] = 188 + (d[i * 4] - 128) * .2 + (s / 2147483647 - .5) * 9; } }
    this.seek(this.sec);
  }
  seek(sec) {
    this.sec = Math.max(0, Math.min(T_END, sec)); this.sl.value = this.sec; this.out.textContent = `${this.sec.toFixed(1)} s`; this.pp.textContent = this.on ? 'Pause' : 'Play'; const { W, T, u0, bg } = this.P, sum = this.sum.fill(0), les = this.pt[this.side], M = MARK[this.side], dir = this.dir === 'side' ? 'oy' : 'ox';
    for (const q of T) { const eye = q.v === 'eye', st = q.p.map(p => { const x = onAngio(les, this.side, eye ? 'a1' : q.v, p.s, this.sec, this.t); return eye || q.v === 'ext' ? { r: p.r, f: x.f * (eye ? .8 : 1) } : x; }), trunk = q.v === 'cca' || q.v === 'ica';
      for (let c = 0; c < q.n.length; c++) { const i = q.i[c], s = st[i]; if (s.f < .01 || s.r < .03) continue; const d = s[dir] ? Math.hypot(q.x[c] - s[dir], q.y[c]) : q.d[c]; if (d >= s.r + .2) continue; const n = q.n[c], k = (2 * Math.sqrt(Math.max(0, s.r * s.r - d * d)) + .25 * Math.min(1, (s.r + .2 - d) / .3) * Math.min(1, s.r)) * s.f; sum[n] = trunk || q.v === 'eca' && q.p[i].s < 7 ? Math.max(sum[n], k) : sum[n] + k; } }
    const S = les && sacAt(les, this.side, this.t); /* the aneurysm fills a little later and holds contrast longer */
    if (S) { const f = Math.max(onAngio(les, this.side, 'ica', S.s, this.sec - .25, this.t).f, .7 * onAngio(les, this.side, 'ica', S.s, this.sec - 1.1, this.t).f), U = (S[this.dir === 'side' ? 'y' : 'x'] - u0) / PX, Z = (S.z - TOP) / PX, R = S.r / PX; for (let y = Math.ceil(Z - R * 1.5); y < Z + R * 1.5; y++) for (let x = Math.ceil(U - R); x < U + R; x++) { const d = Math.hypot(x - U, (y - Z) / 1.45); if (d < R) sum[y * W + x] += 2 * Math.sqrt(R * R - d * d) * PX * f * .8; } }
    const im = this.g.createImageData(W, H), d = im.data; for (let i = 0; i < sum.length; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = bg[i] * (.09 + .91 * Math.exp(-sum[i] * .42)); d[i * 4 + 3] = 255; } this.g.putImageData(im, 0, 0);
    const g = this.c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.off, 0, 0, W * 2, H * 2); g.font = '600 22px "Figtree",system-ui,sans-serif'; g.fillStyle = '#2c2c2f'; g.textAlign = 'left'; g.fillText(this.dir === 'side' ? 'Front of head' : 'R', 12, H * 2 - 14); g.textAlign = 'right'; g.fillText(this.dir === 'side' ? 'Back' : 'L', W * 2 - 12, H * 2 - 14);
    for (const s of this.rings) { const p = pointAt(this.side, 'ica', s); ring(g, (p[VIEW[this.dir].u] - u0) / PX * 2, (p.z - TOP) / PX * 2, 40); }
  }
  play(on = !this.on) { this.on = on; if (on && this.sec >= T_END - .1) this.sec = 0; this.last = null; this.seek(this.sec); }
  tick(now) { if (!this.on || !this.c.offsetWidth) return; if (this.last != null) { const t = this.sec + (now - this.last) * .8; if (t >= T_END) this.on = false; this.seek(t); } this.last = now; }
  show(side, s) { this.side = side; this.on = false; this.rings = [s]; this.setup(); }
}
