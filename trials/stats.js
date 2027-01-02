// The statistics behind every chart. Nothing here touches the page, so tests/logic.test.mjs can check it.
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const sum = a => a.reduce((x, y) => x + y, 0);

// Normal distribution, Abramowitz and Stegun 26.2.17
export function phi(z) {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804 * Math.exp(-z * z / 2);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z > 0 ? 1 - p : p;
}
export const pTwo = z => Math.min(1, 2 * (1 - phi(Math.abs(z))));

// Difference between two proportions: a of n against b of m
export function compare(a, n, b, m) {
  const p = a / n, q = b / m, d = p - q, se = Math.sqrt(p * (1 - p) / n + q * (1 - q) / m), all = (a + b) / (n + m);
  const s0 = Math.sqrt(all * (1 - all) * (1 / n + 1 / m)), z = s0 ? d / s0 : 0;
  return { p, q, d, se, lo: d - 1.96 * se, hi: d + 1.96 * se, z, P: pTwo(z), rr: p / q, or: p / (1 - p) / (q / (1 - q)) };
}

// 95% interval for an odds ratio, from the logarithm of the ratio
export function orCI(a, n, b, m) { const l = Math.log(a / (n - a) / (b / (m - b))), h = 1.96 * Math.sqrt(1 / a + 1 / (n - a) + 1 / b + 1 / (m - b)); return [Math.exp(l - h), Math.exp(l + h)]; }

// Newcombe's interval for a difference: stays sensible when counts are small or a group has none
const wilson = (a, n, z = 1.96) => { const p = a / n, k = z * z / n, m = (p + k / 2) / (1 + k), h = z * Math.sqrt(p * (1 - p) / n + k / (4 * n)) / (1 + k); return [Math.max(0, m - h), Math.min(1, m + h)]; };
export function newcombe(a, n, b, m) {
  const p = a / n, q = b / m, d = p - q, [l1, u1] = wilson(a, n), [l2, u2] = wilson(b, m);
  return [d - Math.hypot(p - l1, u2 - q), d + Math.hypot(u1 - p, q - l2)];
}
// Fisher's exact test, two-sided: adds up every table no more likely than the one seen
const LF = [0]; const lf = n => { while (LF.length <= n) LF.push(LF.at(-1) + Math.log(LF.length)); return LF[n]; }, lch = (n, k) => lf(n) - lf(k) - lf(n - k);
export function fisher(a, n, b, m) {
  const k = a + b, of = x => Math.exp(lch(n, x) + lch(m, k - x) - lch(n + m, k)), seen = of(a) * (1 + 1e-7); let P = 0;
  for (let x = Math.max(0, k - m); x <= Math.min(n, k); x++) { const p = of(x); if (p <= seen) P += p; }
  return Math.min(1, P);
}
// What this page reports for two groups: Newcombe's interval, with a z test, or Fisher's exact test when any expected count is below 5
export function judge(a, n, b, m) {
  const c = compare(a, n, b, m), [lo, hi] = newcombe(a, n, b, m), few = Math.min(a + b, n + m - a - b) * Math.min(n, m) / (n + m) < 5;
  return { ...c, lo, hi, exact: few, P: few ? fisher(a, n, b, m) : c.P };
}

// Generalized odds ratio: pick one person from each group at random. How often the first did better against how often worse, ties split evenly.
export function genOR(A, B) {
  let win = 0, lose = 0, tie = 0; A.forEach((a, i) => B.forEach((b, j) => { if (i < j) win += a * b; else if (i > j) lose += a * b; else tie += a * b; }));
  return { win, lose, tie, or: (win + tie / 2) / (lose + tie / 2) };
}
// Wilcoxon rank-sum test on two lists of counts per score, best score first. Positive z: the first group did better.
export function shiftTest(A, B) {
  const n = sum(A), m = sum(B), N = n + m; let before = 0, W = 0, ties = 0;
  A.forEach((a, i) => { const t = a + B[i]; W += a * (before + (t + 1) / 2); ties += t ** 3 - t; before += t; });
  const v = n * m / 12 * (N + 1 - ties / (N * (N - 1))), z = v ? (n * (N + 1) / 2 - W) / Math.sqrt(v) : 0;
  return { z, P: pTwo(z) };
}

// Move a distribution by a common odds ratio (proportional odds)
export function shift(dist, or) {
  let c = 0, last = 0;
  return dist.map((x, i) => { c += x; const q = i === dist.length - 1 ? 1 : c * or / (1 - c + c * or), y = q - last; last = q; return y; });
}
export const mix = (a, b, w) => a.map((x, i) => x * w + b[i] * (1 - w));
export const good = (counts, cut = 2) => sum(counts.slice(0, cut + 1));

export function draw(dist, n, R) {
  const out = dist.map(() => 0);
  for (let k = 0; k < n; k++) { let u = R(), i = 0; while (i < dist.length - 1 && (u -= dist[i]) > 0) i++; out[i]++; }
  return out;
}

// ---- The invented trial on the first tab ----
export const USUAL = [.08, .14, .14, .16, .20, .10, .18];
export const EFFECT = { harm: .7, none: 1, small: 1.3, medium: 1.7, large: 2.6 };
export const ENTRY = {
  any: { can: .40, pass: .60 },
  severe: { can: .60, pass: .35 },
  scan: { can: .95, pass: .15 },
};
export function setup(effect, entry) {
  const treated = mix(shift(USUAL, EFFECT[effect]), USUAL, ENTRY[entry].can);
  return { usual: USUAL, treated, truth: good(treated) - good(USUAL) };
}
export function runTrial(s, n, R) {
  const A = draw(s.treated, n / 2, R), B = draw(s.usual, n / 2, R);
  return { A, B, ...judge(good(A), n / 2, good(B), n / 2), shift: shiftTest(A, B) };
}
export function runMany(s, n, R, times = 1000) {
  const all = []; for (let i = 0; i < times; i++) all.push(runTrial(s, n, R));
  const won = all.filter(t => t.P < .05 && t.d > 0), lost = all.filter(t => t.P < .05 && t.d < 0), mean = a => a.length ? sum(a.map(t => t.d)) / a.length : null;
  return { all, won: won.length / times, lost: lost.length / times, wonShift: all.filter(t => t.shift.P < .05 && t.shift.z > 0).length / times, lostShift: all.filter(t => t.shift.P < .05 && t.shift.z < 0).length / times, meanAll: mean(all), meanWon: mean(won), meanLost: mean(lost) };
}

// ---- Number needed to treat ----
// Rounded toward caution: up for benefit, down for harm
export const nnt = d => Math.ceil(1 / Math.abs(d) - 1e-9), nnh = d => Math.floor(1 / Math.abs(d) + 1e-9);

// ---- Noninferiority. All values are differences, new minus standard, where higher is better. ----
export function verdict(lo, hi, margin) {
  if (lo > 0) return 'superior';
  if (hi < margin) return 'inferior';
  if (lo > margin) return hi < 0 ? 'ni-worse' : 'ni';
  return 'open';
}
// An odds ratio margin, as a difference from a given standard rate
export const orMargin = (or, q) => { const o = q / (1 - q) * or; return o / (1 + o) - q; };

// ---- Interim looks: 800 patients, five looks, 40% good outcomes with usual care ----
export const LOOKS = 5, TOTAL = 800, BASE = .40, PLAN = .10;
export const OBF = [1, 2, 3, 4, 5].map(k => 2.04 * Math.sqrt(LOOKS / k));
export const EASY = [1.96, 1.96, 1.96, 1.96, 1.96];
// Chance of a win at the end if the planned effect is real, given the data so far
export function conditionalPower(z, k) {
  const t = k / LOOKS, avg = BASE + PLAN / 2, drift = PLAN / Math.sqrt(avg * (1 - avg) * 4 / TOTAL);
  return t >= 1 ? +(z > OBF[LOOKS - 1]) : 1 - phi((OBF[LOOKS - 1] - z * Math.sqrt(t) - drift * (1 - t)) / Math.sqrt(1 - t));
}
export function looks(effect, R) {
  const step = TOTAL / 2 / LOOKS, out = []; let a = 0, b = 0;
  for (let k = 1; k <= LOOKS; k++) {
    for (let i = 0; i < step; i++) { a += R() < BASE + effect; b += R() < BASE; }
    const c = compare(a, step * k, b, step * k); out.push({ k, n: 2 * step * k, a, b, ...c, cp: conditionalPower(c.z, k) });
  }
  return out;
}
export function advice(l, rule, futility) {
  const line = (rule === 'strict' ? OBF : EASY)[l.k - 1];
  if (l.z > line) return 'benefit';
  if (l.z < -line) return 'worse';
  if (futility && l.k < LOOKS && l.cp < .2) return 'futility';
  return l.k === LOOKS ? 'end' : 'go';
}
export function boardMany(effect, rule, futility, R, times = 1000) {
  const r = { benefit: Array(LOOKS).fill(0), worse: 0, futility: 0, end: 0, early: [], n: 0 };
  for (let i = 0; i < times; i++) for (const l of looks(effect, R)) {
    const w = advice(l, rule, futility); if (w === 'go') continue;
    if (w === 'benefit') { r.benefit[l.k - 1]++; if (l.k < LOOKS) r.early.push(l.d); } else r[w]++;
    r.n += l.n / times; break;
  }
  return { ...r, wins: sum(r.benefit), meanEarly: r.early.length ? sum(r.early) / r.early.length : null, times };
}
