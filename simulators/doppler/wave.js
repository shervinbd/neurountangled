/* Waveforms, the Doppler spectrum and the measurements. No page code here, so it can be tested on its own.
   One spectrum model feeds the picture and the sound. Velocities are cm/s. */
/* Early points are [seconds, height]. The last point is the end of the beat. */
const SHAPE = {
  low: [[0, 0], [.05, .6], [.1, 1], [.16, .84], [.23, .8], [.31, .5], [.36, .4], [.41, .48], [.52, .36], ['end', 0]],
  ext: [[0, 0], [.04, .6], [.08, 1], [.13, .62], [.2, .5], [.28, .2], [.33, .14], [.39, .34], [.48, .16], ['end', 0]],
  parvus: [[0, 0], [.1, .55], [.2, .95], [.26, 1], [.33, .92], [.45, .6], [.58, .34], ['end', 0]],
  steal1: [[0, 0], [.04, .7], [.08, 1], [.14, .5], [.19, .3], [.25, .52], [.32, .74], [.42, .55], [.6, .3], ['end', 0]]
};
/* These run below the baseline, so their heights are parts of the peak velocity. */
const FIXED = {
  tri: [[0, 0], [.05, .6], [.1, 1], [.17, .5], [.24, -.18], [.3, -.26], [.37, 0], [.45, .1], [.56, .03], ['end', 0]],
  osc: [[0, 0], [.04, .7], [.09, 1], [.16, .55], [.23, 0], [.3, -.45], [.4, -.55], [.55, -.3], [.7, -.1], ['end', 0]],
  spike: [[0, 0], [.03, .7], [.06, 1], [.1, .45], [.14, 0], ['end', 0]],
  stump: [[0, 0], [.03, .8], [.06, 1], [.1, .2], [.14, -.6], [.19, -.35], [.26, 0], ['end', 0]],
  alt: [[0, .35], [.05, -.5], [.11, -1], [.18, -.7], [.26, 0], [.34, .62], [.44, .85], [.58, .62], ['end', .35]]
};
const BLUNT = [[0, 0], [.09, .45], [.2, .9], [.28, 1], [.38, .85], [.52, .5], [.68, .24], ['end', 0]];
SHAPE.blunt = BLUNT;
/* Where the mean sits between end diastolic (0) and peak (1). Ordinary waves sit near one third. Sharp high-resistance waves sit lower: 0.17, 0.18 and 0.26 in three real MCA tracings (Lau 2017, Lovett 2022) and about 0.23 from published external carotid averages. A flow can carry its own value as r. */
const SHARE = { ext: .21 };
const made = new Map();
function table(kind, beat, share = SHARE[kind] ?? 1 / 3) {
  const key = kind + beat.toFixed(3) + share.toFixed(3); if (made.has(key)) return made.get(key);
  const k = (SHAPE[kind] || FIXED[kind]).map(([t, v]) => [t === 'end' ? beat : t * Math.min(1, beat / .75), v]), n = 256, a = new Float64Array(n);
  /* smooth curve that never overshoots its points */
  const d = k.slice(1).map((p, i) => (p[1] - k[i][1]) / (p[0] - k[i][0])), m = k.map((_, i) => i === 0 ? d[0] : i === k.length - 1 ? d.at(-1) * .5 : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  for (let i = 0, j = 0; i < n; i++) {
    const t = i / n * beat; while (t > k[j + 1][0]) j++;
    const h = k[j + 1][0] - k[j][0], s = (t - k[j][0]) / h, s2 = s * s, s3 = s2 * s;
    a[i] = (2 * s3 - 3 * s2 + 1) * k[j][1] + (s3 - 2 * s2 + s) * h * m[j] + (3 * s2 - 2 * s3) * k[j + 1][1] + (s3 - s2) * h * m[j + 1];
  }
  if (SHAPE[kind]) { /* bend the curve so its mean is the share above. At one third, mean velocity = (peak + 2 x end diastolic) / 3 */
    const mx = Math.max(...a); for (let i = 0; i < n; i++) a[i] = Math.max(0, a[i] / mx);
    let lo = .2, hi = 6; for (let i = 0; i < 40; i++) { const g = (lo + hi) / 2, mean = a.reduce((q, x) => q + x ** g, 0) / n; mean > share ? lo = g : hi = g; }
    for (let i = 0; i < n; i++) a[i] **= lo;
  } else { const mx = Math.max(...a.map(Math.abs)); for (let i = 0; i < n; i++) a[i] /= mx; if (kind === 'osc') { const up = a.reduce((q, x) => q + Math.max(0, x), 0), down = a.reduce((q, x) => q - Math.min(0, x), 0); for (let i = 0; i < n; i++) if (a[i] < 0) a[i] *= up / down; } } /* circulatory arrest: as much goes back out as came in (Ducrocq 1998) */
  made.set(key, a); return a;
}
export const isFixed = k => k in FIXED;
/* f: { psv, edv, k, dir } ; p is the place in the beat from 0 to 1. Result is signed: above the baseline is positive. */
export function at(f, p, hr = 70) {
  if (!f || !f.psv) return 0;
  const a = table(f.k || 'low', 60 / hr, f.r), x = ((p % 1) + 1) % 1 * a.length, i = x | 0, w = a[i] + (a[(i + 1) % a.length] - a[i]) * (x - i);
  return (f.dir || 1) * (isFixed(f.k) ? f.psv * w : f.edv + (f.psv - f.edv) * w);
}
/* What a machine would trace. Peak keeps its sign, the mean is over the whole beat. */
export function measure(f, hr = 70) {
  if (!f || !f.psv) return { psv: 0, edv: 0, mean: 0, pi: null, none: true };
  const v = Array.from({ length: 256 }, (_, i) => at(f, i / 256, hr)), mx = Math.max(...v), mn = Math.min(...v), mean = v.reduce((a, b) => a + b, 0) / 256, psv = Math.abs(mn) > mx ? mn : mx;
  const edv = isFixed(f.k) ? v[250] : (f.dir || 1) * f.edv;
  return { psv, edv, mean, min: mn, max: mx, pi: Math.abs(mean) < 6 ? null : (mx - mn) / Math.abs(mean) };
}
const step = (x, w) => x <= -w ? 0 : x >= w ? 1 : .5 + x / (2 * w);
/* Power at velocity v for one stream whose fastest cells move at ve.
   fill 0 = clear window under the trace, 1 = filled in. turb adds slow, fast and backward cells. */
export function density(v, ve, fill, turb) {
  const e = Math.abs(ve); if (e < 2.5) return 0;
  const u = v / ve, soft = .035 + 1.2 / e + turb * .13;
  let p = step(1 - u, soft) * step(u + .02, .03) * (.05 + .7 * fill + .35 * turb + (1 - .55 * fill) * Math.exp(-(((u - .86) / (.1 + .16 * fill + .1 * turb)) ** 2)));
  if (turb > .2) p += (turb - .2) * .5 * Math.exp(-Math.abs(u) * 5);
  return p;
}
/* Power of everything in the sample at one moment. s: { flows:[{f,w}], fill, turb, hr, tap, ev:[...] } */
export function power(s, v, t, now = moment(s, t)) {
  const a = Math.abs(v), c = s.wall ?? 5, wall = a < c ? 0 : a < c + 4 ? (a - c) / 4 : 1; let p = 0;
  for (const q of now.flows) p += q.w * density(v, q.v, q.fill, q.turb);
  if (now.bruit && a < 45) p += now.bruit * Math.exp(-((a / 20) ** 2)) * (1 + Math.cos(a * .75)) * 1.6;
  p *= wall;
  for (const e of now.ev) p += e.p * Math.exp(-(((v - e.v) / e.w) ** 2));
  return p;
}
const wob = t => Math.sin(t * 1.63) * .018 + Math.sin(t * .77 + 1) * .016;
export function moment(s, t) {
  const hr = s.hr || 70, ph = t * hr / 60, sy = ((ph % 1) + 1) % 1;
  const flows = s.flows.map(q => { let v = at(q.f, ph, hr) * (1 + wob(t)); if (q.tap && s.tap) v += Math.sin(t * 2 * Math.PI * 6) * .2 * q.f.psv * (sy > .35 ? 1 : .4); return { v, w: q.w, fill: q.fill, turb: q.turb * (.35 + .65 * Math.min(1, Math.abs(v) / (q.f.psv || 1) * 1.3)) }; });
  const tb = Math.max(0, ...s.flows.map(q => q.turb)), bruit = tb > .6 ? (tb - .6) * 4 * (sy < .4 ? Math.sin(sy / .4 * Math.PI) : .08) : 0, ev = [];
  for (const e of s.ev || []) { const x = (t - e.t) / e.dur; if (x < 0 || x > 1) continue; const h = Math.sin(x * Math.PI) ** .6; if (e.kind === 'art') { ev.push({ v: 0, w: 30 + 16 * Math.abs(Math.sin(x * 9)), p: 25 * h }); } else ev.push({ v: e.v, w: e.w || 5, p: 10 ** (e.db / 10) * h }); }
  return { flows, bruit, ev };
}
/* Fold a velocity into the range on the screen. This is aliasing. */
export const fold = (v, lo, hi) => { const w = hi - lo; return ((v - lo) % w + w) % w + lo; };
/* One column of the picture: brightness 0 to 1 for each row, row 0 at the top. */
export function column(s, t, lo, hi, out, mem, gain = 0) {
  const n = out.length, w = hi - lo, now = moment(s, t), base = 10 ** (-1.75);
  for (let i = 0; i < n; i++) {
    const v = hi - (i + .5) / n * w; let p = power(s, v, t, now) + power(s, v + w, t, now) + power(s, v - w, t, now) + power(s, v + 2 * w, t, now) + power(s, v - 2 * w, t, now);
    mem[i] = .55 * mem[i] + .45 * -Math.log(1 - Math.random() * .9999); /* speckle that lasts a few columns */
    const db = 10 * Math.log10((p + base) * (mem[i] * .85 + .08)) + gain;
    out[i] = Math.max(0, Math.min(1, (db + 14) / 22));
  }
  return now;
}
