import { at } from './wave.js?v=20261231side';
/* From the Doppler simulator by the same author, with a thin artery and a color filter added. */
/* The duplex picture of the neck. Head is to the left, skin at the top. Everything is drawn from the shape of the tubes. */
const W = 520, H = 320, ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), bump = (x, a, b, e = 26) => ease((x - a) / e) * ease((b - x) / e);
/* a tube: y(x) center, r(x) radius, from x a to b */
const VIEWS = {
  bif: p => {
    const cca = { id: 'cca', a: 262, b: W, y: x => 176 - (x - 262) * .02, r: x => 25 + 5 * bump(x, 240, 335, 50) };
    const ica = { id: 'ica', a: 0, b: 300, y: x => 176 + ease((300 - x) / 150) * 30 + (300 - x) * .03, r: x => 19 + 9 * ease((x - 185) / 70), lumen: null };
    const eca = { id: 'eca', a: 0, b: 292, y: x => 172 - ease((292 - x) / 140) * 62 - Math.max(0, 180 - x) * .05, r: x => 13 + 5 * ease((x - 230) / 50) };
    const twig = { id: 'eca', a: 150, b: 214, y: x => 118 - (214 - x) * .62, r: () => 6 };
    if (p) { const from = p.long ? 128 : 172, to = 262; ica.cut = x => { const m = bump(x, from, to, p.long ? 34 : 30); return p.sten * m; }; ica.jetAt = p.long ? 180 : 214; if (p.thin) { const f = x => 19 + 9 * ease((x - 185) / 70); ica.r = x => 10 + (f(x) - 19) * .35; ica.jetAt = 200; } if (p.slim) ica.r = x => 19 + 9 * ease((x - 185) / 70) - 9 * ease((150 - x) / 40); }
    return [cca, ica, eca, twig];
  },
  vert: () => [{ id: 'va', a: 0, b: W, y: x => 196 + Math.sin(x / 90) * 4, r: () => 11 }],
  sub: () => [{ id: 'sub', a: 0, b: W, y: x => 170 + (x - W / 2) * (x - W / 2) * .0004, r: () => 25 }]
};
const blur = (a, w, h, rx, ry) => { const b = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -rx; k <= rx; k++) { const q = x + k; if (q >= 0 && q < w) { s += a[y * w + q]; n++; } } b[y * w + x] = s / n; } const c = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let k = -ry; k <= ry; k++) { const q = y + k; if (q >= 0 && q < h) { s += b[q * w + x]; n++; } } c[y * w + x] = s / n; } return c; };
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
export class Neck {
  constructor(canvas) { this.c = canvas; canvas.width = W; canvas.height = H; this.g = canvas.getContext('2d', { willReadFrequently: true }); this.color = true; this.floor = 3.2; }
  set(study, side, view, x) {
    this.study = study; this.side = side; this.view = view; const p = view === 'bif' ? study.plaque[side] : null; this.p = p; this.tubes = VIEWS[view](p); this.gx = x ?? { bif: 400, vert: 260, sub: 260 }[view]; this.gt = this.tubes[0]; this.paint();
  }
  /* open half-height of a tube at x, and how far the channel is pushed up by plaque */
  open(t, x) { const r = t.r(x), c = t.cut ? t.cut(x) : 0; return { r, o: r * (1 - c), sh: -(r * c) * .35 * (c < .98 ? 1 : 0) }; }
  paint() {
    const R = rng(7 + (this.side === 'L' ? 31 : 0) + this.view.length), n = W * H, raw = new Float32Array(n), f = this.gray = new Float32Array(n), lay = blur(Float32Array.from({ length: n }, () => R() - .5), W, H, 26, 2), lump = blur(Float32Array.from({ length: n }, () => R() - .5), W, H, 9, 7);
    for (let i = 0; i < n; i++) raw[i] = Math.sqrt(-Math.log(1 - R() * .999)); const sp = blur(raw, W, H, 2, 1); this.px = [];
    const shade = new Float32Array(W); const bone = this.view === 'vert' ? x => { const q = ((x + 40) % 150 + 150) % 150; return q < 62; } : () => false;
    for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) {
      const i = y * W + x, wx = y + Math.sin(x / 70) * 5; let b = wx < 9 ? .75 : wx < 34 ? .4 + lay[i] * 1.8 : wx < 40 ? .72 : wx < 92 ? .24 + lay[i] * 2.6 : wx < 97 ? .6 : .36 + lump[i] * 2 + lay[i] * 1.2;
      b *= 1.02 - y / H * .42; let inside = false;
      for (const t of this.tubes) {
        if (x < t.a || x > t.b) continue; const { r, o, sh } = this.open(t, x), cy = t.y(x), d = y - cy; if (Math.abs(d) > r + 7) continue;
        const slope = (t.y(x + 2) - t.y(x - 2)) / 4, k = Math.sqrt(1 + slope * slope), ad = Math.abs(d) / k;
        if (ad <= r) { inside = true; const u = (d - sh) / k; if (Math.abs(u) <= o && o > 1.2) { b = .035 + (Math.abs(u) > o - 2.5 ? .06 : 0); this.px.push({ i, x, t, q: 1 - (u / o) ** 2 }); } else { b = this.p?.calc && lump[i] > .012 ? .95 : .4 + lump[i] * 4 + lay[i]; if (this.p?.calc && lump[i] > .03) shade[x] = Math.max(shade[x], .4); } break; }
        else if (!inside) { const e = ad - r; b = e < 1.6 ? .78 : e < 3.6 ? .16 : e < 6 ? .74 : b; }
      }
      /* join of the tubes should be open, not walled */
      if (bone(x) && y > 150) b = y < 158 ? .95 : b * .1;
      f[i] = Math.max(0, b * (1 - shade[x] * (y > 190 ? 1 : 0))) * (.3 + sp[i] * .8);
    }
    if (this.view === 'bif') { /* clear walls that cross an open channel */ const seen = new Uint8Array(n); for (const p of this.px) seen[p.i] = 1; for (const t of this.tubes) for (let x = Math.max(0, t.a); x < Math.min(W, t.b); x++) { const { o, sh } = this.open(t, x), cy = t.y(x); if (o < 1.5) continue; for (let y = Math.ceil(cy + sh - o); y < cy + sh + o; y++) { const i = y * W + x; if (!seen[i] && y > 0 && y < H) { seen[i] = 1; f[i] = .04 * (.3 + sp[i]); this.px.push({ i, x, t, q: 1 - ((y - cy - sh) / o) ** 2 }); } } } }
    if (this.view === 'vert') this.px = this.px.filter(p => !bone(p.x));
    this.img = new ImageData(W, H); const d = this.img.data; for (let i = 0; i < n; i++) { const v = Math.min(255, 255 * Math.min(1, f[i]) ** .85); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v * 1.03; d[i * 4 + 3] = 255; } this.base = d.slice(); this.noise = sp;
  }
  /* The flow at a place in the picture: which artery and how the numbers change through a plaque */
  flowAt(t = this.gt, x = this.gx) {
    const s = this.study[this.side]; if (t.id !== 'ica') return { id: t.id, f: s[t.id], turb: t.id === 'cca' ? .03 : .06 };
    const a = s.ica, d = s.icad, p = this.p; if (!p) return { id: x < 95 ? 'icad' : 'ica', f: x < 95 ? d : a, turb: .05 };
    if (p.sten >= 1) return { id: x < 95 ? 'icad' : 'ica', f: x > 232 ? a : { psv: 0, edv: 0 }, turb: .2 };
    const from = p.long ? 128 : 172, far = ease((from + 14 - x) / 26), near = ease((x - 240) / 26), tight = p.sten > .45; /* before, in and after the plaque */
    const pre = { psv: Math.min(a.psv, s.cca.psv * .8), edv: Math.min(a.edv, s.cca.edv * .95 + 4), k: s.ica.k }; const mix = (u, v, w) => ({ psv: u.psv + (v.psv - u.psv) * w, edv: u.edv + (v.edv - u.edv) * w, k: w > .5 ? v.k : u.k });
    let f = mix(a, d, far); f = mix(f, pre, near); const after = tight && x < from + 20 && x > from - 92 ? 1 - Math.abs(x - (from - 34)) / 60 : 0;
    return { id: x < 95 ? 'icad' : 'ica', f, turb: Math.max(.05, tight ? (p.sten - .4) * .7 * (1 - near) : .05, after * (p.sten > .85 ? .3 : p.sten * .95)) };
  }
  angle() { const t = this.gt, x = this.gx, m = Math.atan((t.y(x + 5) - t.y(x - 5)) / 10) * 180 / Math.PI; const a = 60 - m, b = 60 + m; this.steer = a <= b ? 1 : -1; return Math.round(Math.min(a, b)); }
  gate() { const { o, sh } = this.open(this.gt, this.gx); return { x: this.gx, y: this.gt.y(this.gx) + sh, o: Math.max(3, o) }; }
  pick(px, py) { let best = null; const x = Math.max(8, Math.min(W - 8, px)); for (const t of this.tubes) { if (x < t.a || x > t.b) continue; const d = Math.abs(py - t.y(x)); if (!best || d < best.d) best = { t, d }; } if (best) { this.gt = best.t; this.gx = x; } }
  go(id) { const t = this.tubes.find(q => q.id === (id === 'icad' ? 'ica' : id)) || this.tubes[0]; this.gt = t; this.gx = id === 'icad' ? 52 : id === 'ica' ? (this.p?.sten >= 1 ? 252 : t.jetAt || 190) : id === 'eca' ? 110 : id === 'cca' ? 410 : this.view === 'vert' ? 260 : 260; }
  /* limit = speed where the color wraps */
  draw(t, set, limit = 62) {
    const { g, img } = this, d = img.data; d.set(this.base); const hr = this.study.hr, ph = t * hr / 60;
    if (this.color) {
      const lut = new Map(); for (const p of this.px) {
        const key = p.t.a * 1000 + p.t.b + '|' + (p.x >> 2); let v = lut.get(key); if (!v) { const q = this.flowAt(p.t, p.x); v = { v: at(q.f, ph, hr), turb: q.turb }; lut.set(key, v); }
        const z = this.noise[(p.i * 7 + ((t * 24 | 0) * 991)) % this.noise.length] - .88; let u = v.v * .62 * (.35 + .65 * p.q) * (1 + z * .25) + z * v.turb * 190 * (Math.abs(v.v) > 20 ? 1 : 0); if (Math.abs(u) < this.floor) continue; /* the color filter: anything slower is not painted */
        u = ((u + limit) % (2 * limit) + 2 * limit) % (2 * limit) - limit; const m = Math.min(1, Math.abs(u) / limit), k = p.i * 4; if (u > 0) { d[k] = 120 + 135 * Math.min(1, m * 1.7); d[k + 1] = m > .45 ? (m - .45) * 400 : 8; d[k + 2] = 10; } else { d[k] = 10; d[k + 1] = m > .4 ? (m - .4) * 380 : 24; d[k + 2] = 130 + 125 * Math.min(1, m * 1.7); }
      }
    }
    g.putImageData(img, 0, 0);
    if (this.color) { g.strokeStyle = '#d7e9ea88'; g.lineWidth = 1; g.beginPath(); g.moveTo(24, 66); g.lineTo(W - 66, 66); g.lineTo(W - 12, 272); g.lineTo(78, 272); g.closePath(); g.stroke(); }
    this.angle(); const q = this.gate(), st = this.steer * Math.tan(30 * Math.PI / 180); g.lineWidth = 1.2; g.strokeStyle = '#ffffffb0'; const line = (y0, y1) => { g.beginPath(); g.moveTo(q.x + (y0 - q.y) * st, y0); g.lineTo(q.x + (y1 - q.y) * st, y1); g.stroke(); }; line(0, q.y - q.o); line(q.y + q.o, H);
    g.lineWidth = 2.5; g.strokeStyle = '#fff'; for (const s of [-1, 1]) { const y = q.y + s * Math.min(q.o, 9), x = q.x + (y - q.y) * st; g.beginPath(); g.moveTo(x - 9, y); g.lineTo(x + 9, y); g.stroke(); }
    /* the angle cursor: set is the angle the user chose */
    const beam = Math.atan2(1, st), a = beam + (this.steer > 0 ? 1 : -1) * (180 - set) * Math.PI / 180 * 1, dx = Math.cos(a) * 34, dy = Math.sin(a) * 34; g.strokeStyle = '#7dff9a'; g.lineWidth = 2; g.beginPath(); g.moveTo(q.x - dx, q.y - dy); g.lineTo(q.x + dx, q.y + dy); g.stroke();
  }
}
export const SIZE = [W, H];
