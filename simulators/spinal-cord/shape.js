// Shape of the cord at each of its 30 segments. Pure geometry, no drawing.
// Plane coordinates: x from -1 (patient's right edge) to 1 (left edge), y from -1 (back) to 1 (front).
export const SEG = [...Array(8)].map((_, i) => 'C' + (i + 1)).concat([...Array(12)].map((_, i) => 'T' + (i + 1)), [...Array(5)].map((_, i) => 'L' + (i + 1)), [...Array(5)].map((_, i) => 'S' + (i + 1)));
export const IX = Object.fromEntries(SEG.map((s, i) => [s, i])), N = 30;
// Width, depth (mm) and share of cord length (cumulative %) of each segment: Frostell 2016.
export const WIDE = [11.3, 11.5, 12, 12.8, 13.3, 13.1, 12.5, 11.3, 10.7, 10, 9.6, 9.5, 9.2, 8.7, 8.4, 8.3, 8.6, 8.6, 8.3, 8.2, 8.6, 9.1, 9.4, 9.3, 8.8, 8.4, 7.1, 6.3, 5.5, 4.7];
export const DEEP = [8.3, 8.2, 8, 7.7, 7.4, 7, 6.9, 6.8, 6.9, 6.9, 6.8, 6.6, 6.4, 6.4, 6.3, 6.3, 6.5, 6.5, 6.4, 6.4, 6.7, 7.2, 7.5, 7.5, 7.1, 6.8, 5.8, 5.2, 4.6, 3.9];
export const CUM = [1.6, 3.9, 7.3, 10.8, 14.3, 17.6, 20.8, 24.1, 27.7, 31.6, 36, 41, 46.1, 51.8, 57.4, 62.7, 67.8, 72.4, 76.7, 80.6, 84.2, 87, 89.4, 91.6, 93.3, 94.9, 96.4, 97.8, 99.1, 100];
// The drawn cord starts at the dens, a little below the real start of the cord. This lift puts the neck and chest segments at the height
// where they lie in people (C8 near the C7 vertebra) and leaves the lower end alone (lumbar from T11, sacral from L1: Canbay 2014).
const lift = f => f - .035 * Math.min(1, f / .12) * Math.min(1, (1 - f) / .3);
/** Middle of segment i as a fraction of cord length; i may be fractional. */
export const along = i => { const m = k => ((k ? CUM[k - 1] : 0) + CUM[k]) / 200, a = Math.max(0, Math.min(N - 1, Math.floor(i))), b = Math.min(N - 1, a + 1); return lift(m(a) + (m(b) - m(a)) * (i - a)); };
/** The segment at a fraction of cord length, as a fractional index. */
export const segmentAt = f => { for (let i = 0; i < N - 1; i++) if (f <= along(i + 1)) return Math.max(0, i + (f - along(i)) / (along(i + 1) - along(i))); return N - 1; };

// Half outlines of the gray matter, from the front commissure around the front horn and back horn to the back commissure.
const KEYS = [
  [2, [[0, .13], [.10, .17], [.12, .40], [.24, .56], [.42, .50], [.50, .30], [.38, .09], [.25, -.06], [.25, -.30], [.38, -.58], [.43, -.74], [.34, -.76], [.22, -.52], [.13, -.18], [0, -.01]]],
  [5, [[0, .12], [.10, .16], [.12, .44], [.26, .63], [.54, .59], [.68, .33], [.55, .08], [.32, -.06], [.29, -.30], [.40, -.58], [.44, -.75], [.33, -.77], [.20, -.50], [.13, -.18], [0, -.03]]],
  [9, [[0, .10], [.07, .14], [.09, .38], [.17, .54], [.29, .50], [.32, .28], [.40, .06], [.21, -.06], [.18, -.30], [.25, -.58], [.30, -.76], [.22, -.78], [.13, -.52], [.08, -.18], [0, -.03]]],
  [16, [[0, .10], [.07, .14], [.08, .38], [.15, .54], [.27, .50], [.30, .28], [.37, .05], [.20, -.07], [.17, -.30], [.23, -.56], [.28, -.74], [.20, -.76], [.12, -.50], [.08, -.18], [0, -.04]]],
  [20, [[0, .13], [.09, .18], [.11, .42], [.22, .60], [.42, .55], [.48, .30], [.44, .06], [.28, -.08], [.26, -.32], [.34, -.58], [.37, -.75], [.26, -.77], [.16, -.52], [.11, -.20], [0, -.05]]],
  [23, [[0, .17], [.10, .22], [.12, .48], [.28, .68], [.58, .64], [.70, .36], [.58, .08], [.40, -.08], [.40, -.32], [.48, -.60], [.46, -.78], [.32, -.79], [.17, -.54], [.12, -.24], [0, -.09]]],
  [27, [[0, .20], [.10, .26], [.13, .48], [.28, .66], [.56, .60], [.66, .34], [.62, .06], [.54, -.12], [.54, -.36], [.56, -.62], [.48, -.78], [.32, -.79], [.17, -.58], [.11, -.30], [0, -.16]]],
  [29, [[0, .20], [.10, .25], [.13, .44], [.26, .58], [.48, .54], [.58, .32], [.58, .06], [.54, -.12], [.52, -.36], [.50, -.58], [.42, -.72], [.30, -.73], [.16, -.56], [.10, -.32], [0, -.18]]]];
const mixAt = i => { let k = 0; while (k < KEYS.length - 2 && i > KEYS[k + 1][0]) k++; const [a, A] = KEYS[k], [b, B] = KEYS[k + 1], u = Math.max(0, Math.min(1, (i - a) / (b - a))), e = u * u * (3 - 2 * u); return A.map((p, j) => [p[0] + (B[j][0] - p[0]) * e, p[1] + (B[j][1] - p[1]) * e]); };
/** Closed smooth curve through points, as a denser list of points. */
export function smooth(p, k = 5) { const n = p.length, o = []; for (let i = 0; i < n; i++) { const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n]; for (let j = 0; j < k; j++) { const t = j / k, q = t * t, r = q * t; o.push([0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * q + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * r))); } } return o; }
/** Gray matter of segment i as one closed polygon. */
export function gray(i) { const h = mixAt(i), l = h.slice(1, -1); return smooth([h[0], ...l, h[h.length - 1], ...l.map(p => [-p[0], p[1]]).reverse()], 4); }
/** Edge of the cord at angle t (0 = left, quarter turn = front), with the front fissure and a shallow back groove. */
export function edge(t, i = 5) { const c = Math.cos(t), s = Math.sin(t), g = w => Math.exp(-c * c / w), r = 1 - (s > 0 ? .10 * g(.012) : .035 * g(.01)); return [Math.sign(c) * Math.pow(Math.abs(c), .94) * r, Math.sign(s) * Math.pow(Math.abs(s), .94) * r]; }
export const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
const GRAY = SEG.map((_, i) => gray(i)); export const isGray = (i, x, y) => inside(GRAY[i], x, y);

// Fiber tracts on the left side as ellipses: x, y, half width, half height, turn.
const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
/** Tracts and cell groups at segment i, for the left side. Mirror x for the right. */
export function tracts(i) {
  const g = mixAt(i), low = (i - 20) / 9, neckX = Math.max(g[7][0], g[8][0]), out = {};
  const hornX = g[5][0], cx = lerp(Math.max(.58, neckX + .24), .72, low), k = lerp(1, .72, (i - 4) / 22);
  out.cst = { x: cx, y: lerp(-.26, -.30, low), a: .15 * k + .02, b: .23 * k, r: -.25 };
  out.stt = { x: Math.min(.76 + .14 * Math.max(0, low), Math.max(.66, hornX + .15)), y: .34, a: .10, b: .22, r: .75 };
  if (i < 14) out.acst = { x: .055, y: .56, a: .035, b: .17, r: 0 };
  return out;
}
/** Points that stand for each structure when the model asks how much of it is lost. Left side. */
export function samples(i) {
  const g = mixAt(i), t = tracts(i), ell = (e, f = .7) => [...Array(12)].map((_, k) => { const a = k * 2.4, r = Math.sqrt((k + .5) / 12) * f, u = Math.cos(a) * r * e.a, v = Math.sin(a) * r * e.b, c = Math.cos(e.r), s = Math.sin(e.r); return [e.x + u * c - v * s, e.y + u * s + v * c]; });
  const mid = (a, b, u = .5) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ah = [(g[2][0] + g[4][0] + g[5][0]) / 3, (g[3][1] + g[6][1]) / 2], o = {};
  o.ah = [ah, mid(ah, g[3], .5), mid(ah, g[4], .55), mid(ah, g[5], .5), mid(ah, g[2], .4)];
  o.cst = ell(t.cst); o.stt = ell(t.stt); const q = Math.atan2(t.stt.y, t.stt.x); o.sac = [-.18, 0, .18].map(v => [.95 * Math.cos(q + v), .95 * Math.sin(q + v)]); // sacral fibers lie at the outer edge
  const dx = g[12][0]; o.gr = [[.05, -.45], [.06, -.65], [.05, -.82], [.04, -.3]].map(p => [Math.min(p[0], dx * .5), p[1]]); o.cu = i <= IX.T6 ? [[dx * .75, -.5], [dx * .8, -.68], [dx * .7, -.35], [dx, -.85]] : []; // the outer part exists from T6 upward
  o.dh = [mid(g[9], g[12]), mid(g[10], g[11]), mid(g[8], g[13], .4)]; o.com = [[.02, (g[0][1] + g[14][1]) / 2], [.06, (g[1][1] + g[13][1]) / 2], [.01, g[0][1] - .02]];
  o.iml = i >= 7 && i <= 21 ? [[g[6][0] * .85, .05], [g[6][0] * .7, .04]] : []; o.par = i >= 26 && i <= 28 ? [mid(g[7], g[6]), mid(g[8], g[7])].map(p => [p[0] * .85, p[1]]) : []; o.sym = [[t.cst.x - t.cst.a * .6, -.04], [t.cst.x - .02, 0]];
  return o;
}
