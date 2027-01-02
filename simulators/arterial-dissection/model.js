/* One dissection behind every test. For each day it says how wide the channel is, how wide the whole artery is, where the
   blood sits in the wall and how bright that blood is on MRI. The CT, the MRI, the angiogram and the 3D wall all read from it.
   Lengths in mm. s = distance above the carotid bifurcation. */
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ease = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export let TREE = null, MARK = null;
const SCALE = { cca: .95, ica: .86, eca: .86, m1: 1, a1: 1 }, EVEN = { L: s => 1 + .12 * ease(s, 50, 66), R: () => 1 };
export function loadTree(j) {
  TREE = { L: {}, R: {} }; MARK = {};
  for (const side of ['L', 'R']) {
    for (const [k, p] of Object.entries(j.t[side])) { let s = 0; TREE[side][k] = p.map((q, i) => { if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]); return { x: q[0], y: q[1], z: q[2], r: Math.max(k === 'eca' ? 1.42 : 0, q[3] * (SCALE[k] || 1) * (k === 'ica' ? EVEN[side](s) : 1)), s }; }); }
    const c = TREE[side].cca, end = c.at(-1).s; for (const q of c) q.s -= end;
    const i = TREE[side].ica, up = z => i.find(q => q.z <= z).s;
    MARK[side] = { base: up(53), petrous: up(42), cavernous: up(27), eye: up(16), pcom: up(11), top: i.at(-1).s };
  }
}
export const pointAt = (side, v, s) => { const a = TREE[side][v]; let b = a[0]; for (const q of a) if (Math.abs(q.s - s) < Math.abs(b.s - s)) b = q; return b; };

/* ---- Time ---- one value for each of these days, straight lines between them */
export const DAYS = [0, 3, 7, 14, 30, 60, 90, 180, 365];
export function onDay(list, t) { if (!Array.isArray(list)) return list; let i = 0; while (i < DAYS.length - 2 && t > DAYS[i + 1]) i++; return mix(list[i], list[i + 1], clamp((t - DAYS[i]) / (DAYS[i + 1] - DAYS[i]))); }
/* lum: channel width, out: width of the whole artery, both as a share of the healthy artery. sac: radius of the aneurysm in mm.
   The shapes are set by hand to fit published follow-up: most change in the first 3 to 6 months, little after that. */
export const COURSE = {
  heal: { n: 'Narrowed, then heals', lum: [.44, .37, .36, .44, .62, .84, .95, 1, 1], out: [1.26, 1.34, 1.36, 1.32, 1.2, 1.08, 1.03, 1, 1], sac: 0 },
  stay: { n: 'Stays narrow', lum: [.4, .34, .33, .36, .42, .47, .5, .5, .5], out: [1.26, 1.34, 1.34, 1.28, 1.16, 1.08, 1.04, 1, 1], sac: 0 },
  reopen: { n: 'Closed, then reopens', lum: [0, 0, 0, .14, .36, .64, .86, .97, 1], out: [1.3, 1.36, 1.36, 1.3, 1.2, 1.08, 1.02, 1, 1], sac: 0 },
  shut: { n: 'Stays closed', lum: 0, out: [1.3, 1.34, 1.34, 1.25, 1.1, 1, .92, .84, .78], sac: 0 },
  sac: { n: 'Forms an aneurysm', lum: [.84, .78, .78, .84, .92, .97, 1, 1, 1], out: [1.46, 1.56, 1.58, 1.48, 1.28, 1.12, 1.04, 1, 1], sac: [0, 0, .6, 1.7, 2.8, 3.3, 3.4, 3.3, 3.2] },
  fade: { n: 'Aneurysm that shrinks', lum: [.7, .66, .68, .76, .88, .96, 1, 1, 1], out: [1.4, 1.48, 1.5, 1.4, 1.22, 1.08, 1.03, 1, 1], sac: [1.6, 2.4, 2.9, 3, 2.5, 1.7, 1.1, .4, 0] }
};
/* Brightness of the blood in the wall, 0 = as gray as the wall, 1 = brightest, below 0 = darker. One typical curve after Habs 2011 (ranges there: bright T1 with dark T2 on days 1 to 13, both bright on days 4 to 37, both dark on days 33 to 125): gray on T1 in the first days,
   bright on T1 from about day 4, bright on both from the second week, fading after the first month. */
const T1 = [.02, .1, .8, 1, .96, .55, .28, .04, 0], T2 = [.25, -.3, -.1, .7, .85, .45, .2, .03, 0];
export const bright = (les, t) => les.kind === 'plaque' ? { t1: .9, t2: .35 } : { t1: onDay(T1, t), t2: onDay(T2, t) };

/* A lesion: { course, from, to, turn, late } or { kind: 'plaque', calc } */
export const lesion = (course, o = {}) => ({ course, from: 19, to: 82, turn: 2.2, sacAt: 63, ...o });
export const plaque = (o = {}) => ({ kind: 'plaque', from: -3, to: 19, turn: 1.2, r: .42, out: 1.12, calc: 3, seed: 4, ...o });
/* What the artery looks like at one point on one day.
   r: channel radius, out: radius of the whole artery, (ox, oy): how far the channel is pushed aside, f: how well contrast fills it */
export function sample(les, side, v, s, t = 0, late = false) {
  const n = pointAt(side, v, s).r, o = { n, r: n, out: n, ox: 0, oy: 0, f: 1, e: 0, sac: 0, t: 0 };
  if (!les) return o; const M = MARK[side];
  if (les.kind === 'plaque') { if (v !== 'ica') return o; const e = ease(s, les.from, les.from + 9) * (1 - ease(s, les.to - 9, les.to)); o.e = e; o.r = n * mix(1, les.r, e); o.out = n * mix(1, les.out, e); return shift(o, les, s); }
  const c = COURSE[les.course], lum = onDay(les.lum || c.lum, t), out = onDay(les.outw || c.out, t), shut = lum < .05;
  if (v !== 'ica') { if (shut && (v === 'm1' || v === 'a1')) o.f = .86; return o; }
  const e = ease(s, les.from, les.from + (shut ? 15 : 11)) * (1 - ease(s, les.to - 9, les.to)); o.e = e;
  if (shut) { /* a long taper to a point, then no channel, then blood from the circle of Willis fills it again from above */
    const end = les.from + 14, again = M.cavernous + 4; o.out = n * mix(1, out, s < les.to - 5 ? e : 1 - .22 * ease(t, 20, 200)) ;
    if (s < end) o.r = n * mix(1, .1, ease(s, les.from - 4, end)); else if (s < again) { o.r = 0; o.f = 0; } else { o.f = .75 * ease(s, again, again + 5); o.r = n * .92; }
    if (s >= end && s < again && s > les.to - 9) o.out = Math.min(o.out, n); return shift(o, les, s);
  }
  const wavy = 1 + .1 * Math.sin(s * .55) + .06 * Math.sin(s * 1.3 + 1); o.r = n * mix(1, Math.min(1, lum * mix(wavy, 1, ease(lum, .8, 1))), e); o.out = Math.max(o.r, n * mix(1, out, e));
  if (les.slow && lum < .42 && s > les.from + 8) o.f = late ? .85 : .04; else if (lum < .5 && s > les.from) o.f = mix(1, .84, e);
  o.sac = onDay(c.sac, t); return shift(o, les, s);
}
function shift(o, les, s) { const a = o.t = les.turn + (les.kind ? 0 : .03 * (s - les.from)), k = Math.max(0, o.out - o.r - .3) * (o.r ? 1 : 0); o.ox = -Math.cos(a) * k; o.oy = -Math.sin(a) * k; return o; }
/* The aneurysm: where its middle lies, and its radius. */
export function sacAt(les, side, t) { if (!les?.course) return null; const r = onDay(COURSE[les.course].sac, t); if (r < .3) return null; const q = sample(les, side, 'ica', les.sacAt, t), p = pointAt(side, 'ica', les.sacAt), d = q.r * .7 + r * .75; return { s: les.sacAt, r, dx: Math.cos(q.t) * d, dy: Math.sin(q.t) * d, x: p.x + Math.cos(q.t) * d, y: p.y + Math.sin(q.t) * d, z: p.z }; }
/* The place where the sign is strongest: the middle of the split segment. */
export const middle = les => les.kind ? 7 : (les.from + les.to) / 2 + 4;
/* Numbers for one day, from the middle of the segment. */
export function numbers(les, side, t) { const q = sample(les, side, 'ica', middle(les), t), S = sacAt(les, side, t); return { lumen: 2 * q.r, outer: 2 * q.out, normal: 2 * q.n, narrow: 100 * (1 - q.r / q.n), blood: Math.max(0, 2 * (q.out - q.r) - .3), sac: S ? 2 * S.r : 0 }; }

/* ---- Contrast on the angiogram ---- seconds after the injection starts */
const SPEED = { cca: 380, ica: 240, eca: 260, m1: 190, a1: 190 }, bolus = (dt, hold = 2.6, tau = .7) => dt <= 0 ? 0 : (1 - Math.exp(-dt / .18)) * (dt < hold ? 1 : Math.exp(-(dt - hold) / tau));
export function onAngio(les, side, v, s, sec, t) {
  const M = MARK[side], bif = .25 + 54 / SPEED.cca, q = v === 'ext' ? { r: 0 } : sample(les, side, v, s, t, true);
  if (v === 'cca') return { ...q, f: bolus(sec - .25 - (s + 54) / SPEED.cca) };
  if (v === 'eca' || v === 'ext') return { ...q, f: bolus(sec - bif - s / SPEED.eca) };
  const lum = !les ? 1 : les.kind ? les.r : onDay(les.lum || COURSE[les.course].lum, t), L = v === 'ica' ? s : M.top + s;
  if (lum < .05) { if (v === 'ica' && s < les.from + 14) return { ...q, f: bolus(sec - bif - s / SPEED.ica, 3.4, 1.6) }; if (v === 'ica' && s < M.cavernous + 4) return { ...q, f: 0 }; return { ...q, f: .5 * bolus(sec - 2.5 - Math.abs(L - M.eye) / 90, 2.2, 1) }; }
  const slow = 1 + (les?.slow ? 6 : 1.6) * ease(1 - lum, .4, .85), dt = sec - bif - L * slow / SPEED.ica, thin = les?.slow && lum < .42 ? .72 : 1; return { ...q, f: bolus(dt, slow > 1.8 ? 2.9 : 2.6, slow > 1.8 ? 1.1 : .7) * thin * (thin < 1 && v !== 'ica' ? .7 : 1) };
}

/* ---- The 3D wall ---- radii with the healthy channel = 1. depth: where in the muscle layer the blood collects, 0 = next to the channel, 1 = next to the outer layer.
   The blood pushes on the thinner side: inward when it lies near the channel, outward when it lies near the outer layer. */
export function split(depth, blood) { const T = blood * 1.75; return { lum: Math.max(.06, 1 - T * (1 - depth) * .56), push: T * depth }; }

/* ---- How a dissection causes a stroke ---- pressures in mmHg. route = how well the side routes carry blood. */
export function flowBeyond(narrow, route, map = 90) {
  const d = 4.4 * (1 - narrow / 100), need = P => P > 55 ? 220 : 220 * Math.max(0, P - 5) / 50; let lo = 5, hi = map;
  const through = dp => { if (d < .02 || dp <= 0) return 0; const r = d / 20, A = Math.PI * r * r, A0 = Math.PI * .22 * .22, a = 8 * .035 * 4 / (Math.PI * r ** 4), b = .8 * (1 / A - 1 / A0) ** 2 + 1e-9, p = dp * 1333.2; return (-a + Math.sqrt(a * a + 4 * b * p)) / (2 * b) * 60; };
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; through(map - m) + route * (map - m) > need(m) ? lo = m : hi = m; }
  const P = (lo + hi) / 2, q = through(map - P), side = route * (map - P); return { P, own: q, side, total: q + side, share: (q + side) / 220 };
}
