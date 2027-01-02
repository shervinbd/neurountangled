// Flow through the arteries of the cord, the tissue that loses it, and the signs that follow. No page or drawing code.
import { SEG, IX, N, isGray, samples } from './shape.js?v=20261229use';
export const SIDES = ['L', 'R'], other = s => s === 'L' ? 'R' : 'L';
const sm = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, band = (i, a, b) => i >= a && i <= b;
export const START = { kind: null, side: 'L', level: IX.T8, len: 4, bp: 0, coll: false, aka: IX.T10, akaSide: 'L' };
export const PRESSURE = [1, .58, .42];
// Where feeding arteries reach the back of the cord. They are many and small.
export const BACK = { L: [3, 6, 9, 12, 15, 17, 19, 21, 24], R: [2, 5, 8, 11, 14, 16, 18, 20, 23] };
export const CERV = IX.C6, UPPER = IX.T4;
/**
 * Every feeding artery, with two places kept apart. `origin` is the vertebra where it starts. `entry` is the cord segment it joins.
 * It follows the nerve root of its own number up the canal, so both carry the same name, but cord segment L2 lies near vertebra T11, well above vertebra L2.
 */
export const feeders = st => { const at = (id, row, entry, g) => ({ id, row, entry, origin: SEG[entry], g }); return [at('cerv', 0, CERV, 4), at('upper', 0, UPPER, 1), at('aka', 0, st.aka, 6), ...SIDES.flatMap(s => BACK[s].map(i => at('back' + s, s === 'L' ? 30 : 60, i, 1.2))), ...(st.coll ? [13, 16, 19, 22].map(i => at('extra', 0, i, 1.6)) : [])]; };
/** The aortic setting closes the branches that start at vertebrae T4 to L2. It asks for the origin, not for the cord segment. */
export const AORTIC = SEG.slice(IX.T4, IX.L2 + 1), closed = (st, f) => st.kind === f.id || st.kind === 'aorta' && AORTIC.includes(f.origin);
// Share of its normal flow that tissue needs to survive. Gray matter needs more than white, and the lumbar and sacral cord most.
const NEEDG = i => i >= 20 ? .62 : i >= 18 ? .56 : i >= 16 ? .48 : .41, NEEDW = i => i >= 19 ? .44 : .36;

/** Pressure at every segment of the front artery (0-29) and the two back arteries (30-59 left, 60-89 right). */
function flow(st) {
  const n = 90, A = Array.from({ length: n }, () => new Float64Array(n)), b = new Float64Array(n), P = PRESSURE[st.bp || 0], k = st.kind;
  const link = (i, j, g) => { A[i][i] += g; A[j][j] += g; A[i][j] -= g; A[j][i] -= g; }, feed = (i, g) => { A[i][i] += g; b[i] += g * P; };
  const span = (i) => i >= st.level && i < st.level + (st.len || 1), shut = i => k === 'asa' && i < 30 ? span(i) : k === 'psa' && i >= 30 ? span(i % 30) && (i < 60 ? 'L' : 'R') === st.side : false;
  const axial = i => band(i, 9, 15) ? 2 : i < 9 ? 7 : 9, use = i => band(i, 3, 8) ? .22 : i >= 20 ? .28 : .09;
  for (let i = 0; i < 29; i++) { if (!shut(i) && !shut(i + 1)) link(i, i + 1, axial(i)); for (const o of [30, 60]) if (!shut(o + i) && !shut(o + i + 1)) link(o + i, o + i + 1, 4.5); }
  for (let i = 0; i < 30; i++) { A[i][i] += use(i); A[30 + i][30 + i] += .08; A[60 + i][60 + i] += .08; }
  const va = s => k === 'va' && st.side === s; for (const s of SIDES) if (!va(s)) { if (!shut(0)) feed(0, 3); const o = s === 'L' ? 30 : 60; if (!shut(o)) feed(o, 2); }
  for (const f of feeders(st)) if (!closed(st, f) && !shut(f.row + f.entry) && !(f.id === 'cerv' && va('R'))) feed(f.row + f.entry, f.g);
  for (const s of SIDES) { const o = s === 'L' ? 30 : 60; if (!shut(28) && !shut(o + 28)) link(28, o + 28, st.coll ? 2.6 : .35); }
  for (let i = 0; i < n; i++) if (!A[i][i]) A[i][i] = 1; for (let i = 0; i < n; i++) if (shut(i)) { A[i].fill(0); A[i][i] = 1; b[i] = 0; }
  for (let c = 0; c < n; c++) { const d = A[c][c]; for (let r = c + 1; r < n; r++) { const f = A[r][c] / d; if (!f) continue; for (let q = c; q < n; q++) A[r][q] -= f * A[c][q]; b[r] -= f * b[c]; } }
  const x = new Float64Array(n); for (let r = n - 1; r >= 0; r--) { let v = b[r]; for (let q = r + 1; q < n; q++) v -= A[r][q] * x[q]; x[r] = v / A[r][r]; } return x;
}
const HOLD = new Map(), base = st => { const key = [st.aka, !!st.coll].join(); if (!HOLD.has(key)) HOLD.set(key, flow({ ...START, aka: st.aka, coll: st.coll })); return HOLD.get(key); };

/** Runs the model. dead(i, x, y) says how much of a point is lost, 0 to 1. */
export function simulate(st) {
  st = { ...START, ...st }; const now = flow(st), was = base(st), r = i => Math.min(1.05, now[i] / was[i]);
  const a = [...Array(N)].map((_, i) => r(i)), p = { L: a.map((_, i) => r(30 + i)), R: a.map((_, i) => r(60 + i)) }, su = { L: a.slice(), R: a.slice() };
  if (st.kind === 'sulcal') for (let i = st.level; i < Math.min(N, st.level + 2); i++) su[st.side][i] = 0;
  const supply = (i, x, y) => { const X = Math.abs(x), s = x >= 0 ? 'L' : 'R', back = sm(0, .16, -.10 - .62 * sm(.16, .55, X) - y), rim = sm(.80, 1.02, Math.hypot(x, y)) * (1 - back), share = .55 * sm(.25, -.3, y), mid = sm(-.03, .03, x), c = su.L[i] * mid + su.R[i] * (1 - mid); return back * p[s][i] + (1 - back) * ((1 - rim) * c + rim * ((1 - share) * a[i] + share * p[s][i])); };
  const dead = (i, x, y, g = isGray(i, x, y)) => { const n = g ? NEEDG(i) : NEEDW(i); return sm(n + .015, n - .015, supply(i, x, y)); };
  const frac = {}; for (const s of SIDES) { const m = s === 'L' ? 1 : -1; frac[s] = {}; for (let i = 0; i < N; i++) { const q = SAMPLES[i]; for (const k in q) (frac[s][k] ||= [])[i] = q[k].length ? q[k].reduce((v, [x, y]) => v + dead(i, x * m, y, GRAYS.has(k)), 0) / q[k].length : 0; } }
  const hurt = [...Array(N)].map((_, i) => Math.max(...SIDES.flatMap(s => ['ah', 'cst', 'stt', 'gr', 'cu', 'dh'].map(k => frac[s][k][i])))), list = hurt.flatMap((v, i) => v > .5 ? [i] : []);
  return { st, a, p, su, supply, dead, frac, hurt, list, runs: runs(list), top: list.length ? list[0] : null, end: list.length ? list[list.length - 1] : null };
}
/** Splits a rising list of segments into unbroken stretches: [[first, last], ...]. */
export const runs = l => l.reduce((o, i) => { const e = o[o.length - 1]; if (e && e[1] === i - 1) e[1] = i; else o.push([i, i]); return o; }, []);
const GRAYS = new Set(['ah', 'dh', 'com', 'iml', 'par']), SAMPLES = SEG.map((_, i) => samples(i));

// Key muscles of the international standards for spinal cord injury (ISNCSCI).
export const MUSCLES = [['C5', 'Elbow bends'], ['C6', 'Wrist lifts'], ['C7', 'Elbow straightens'], ['C8', 'Fingers bend'], ['T1', 'Little finger spreads'], ['L2', 'Hip bends'], ['L3', 'Knee straightens'], ['L4', 'Foot lifts'], ['L5', 'Big toe lifts'], ['S1', 'Foot pushes down']];
export const REFLEXES = [['Biceps', [4, 5]], ['Triceps', [6]], ['Knee', [22, 23]], ['Ankle', [25]]];
/** Everything the bedside exam finds. phase is 'acute' (first days) or 'late' (weeks later). */
export function exam(sim, phase = 'acute') {
  const f = sim.frac, o = { pin: {}, vib: {}, weak: {}, lmn: {}, umn: {}, power: {}, reflex: {}, plantar: {}, horner: {}, sacral: {} }, any = (v, a, b) => { let m = 0; for (let i = Math.max(0, a); i <= Math.min(N - 1, b); i++) m = Math.max(m, v[i]); return m; };
  for (const s of SIDES) {
    const q = f[s], x = f[other(s)]; o.pin[s] = []; o.vib[s] = []; o.weak[s] = []; o.lmn[s] = []; o.umn[s] = [];
    for (let d = 0; d < N; d++) {
      const across = any(d >= 27 ? x.sac : x.stt, 0, d - 2); // fibers rise one or two segments before they cross
      o.pin[s][d] = Math.max(across, q.dh[d], any(q.com, d - 2, d - 1)) > .5 ? 1 : 0;
      o.vib[s][d] = any(d >= IX.T7 ? q.gr : q.cu, 0, d) > .5 ? 1 : 0;
      o.lmn[s][d] = q.ah[d]; o.umn[s][d] = any(q.cst, 0, d - 1); o.weak[s][d] = Math.max(o.lmn[s][d], o.umn[s][d]);
    }
    o.power[s] = MUSCLES.map(([r]) => { const w = o.weak[s][IX[r]]; return w > .85 ? 0 : w > .65 ? 1 : w > .5 ? 2 : w > .35 ? 3 : w > .2 ? 4 : 5; });
    o.reflex[s] = REFLEXES.map(([, l]) => l.some(i => o.lmn[s][i] > .5 || q.dh[i] > .5) ? 'absent' : l.some(i => o.umn[s][i] > .5) ? phase === 'acute' ? 'varies' : 'brisk' : 'normal');
    o.plantar[s] = o.lmn[s][25] > .5 ? 'none' : o.umn[s][25] > .5 ? phase === 'acute' ? 'varies' : 'up' : 'down';
    o.sacral[s] = { pin: !o.pin[s][29], vib: !o.vib[s][29] }; // S4-5 is read from its own fibers, never from the name of the pattern
    o.horner[s] = Math.max(any(q.sym, 0, IX.C8), any(q.iml, IX.C8, IX.T2)) > .5;
  }
  const both = (k, a, b) => { for (let i = a; i <= b; i++) if (Math.min(f.L[k][i], f.R[k][i]) > .5) return true; return false; };
  o.bladder = both('par', 26, 28) ? 'low' : both('cst', 0, 25) || both('sym', 0, 25) ? 'high' : null;
  const phr = SIDES.filter(s => Math.max(...[2, 3, 4].map(i => f[s].ah[i])) > .5); o.breath = both('cst', 0, 2) || phr.length === 2 ? 'both' : phr.length ? phr[0] : null;
  o.dys = both('sym', 0, IX.T5) || both('iml', IX.T1, IX.T5); o.chest = !o.breath && (both('cst', 3, 13) || both('ah', 9, 14));
  o.level = s => { const i = o.pin[s].findIndex(Boolean); return i < 0 ? null : i; };
  o.name = title(sim); return o;
}
/** Names the pattern of the whole result. Separate stretches with different damage are not forced into one syndrome. */
export function title(sim) { const p = new Set(sim.runs.map(r => pattern(sim, r).name)); return !p.size ? 'none' : p.size === 1 && sim.runs.length === 1 ? [...p][0] : 'several'; }
/** Side of the damage in a stretch, read from the lost tissue and never from the side that was picked: L, R, or LR for both. */
export const sideOf = (sim, [a, b]) => SIDES.filter(s => ['ah', 'cst', 'stt', 'gr', 'cu', 'dh'].some(k => sim.frac[s][k].some((v, i) => i >= a && i <= b && v > .5))).join('');
/** Names the damage in one stretch. Transverse needs front and back tracts lost at one segment, not spread over several. */
export function pattern(sim, r) { const list = sim.list.filter(i => i >= r[0] && i <= r[1]); return { name: kindOf(sim, list, r[0], r[1]), side: sideOf(sim, r) }; }
function kindOf(sim, list, top, end) {
  const f = sim.frac, has = (s, k) => list.some(i => f[s][k][i] > .5), two = k => has('L', k) && has('R', k), one = k => has('L', k) || has('R', k), at = (i, k) => Math.min(f.L[k][i], f.R[k][i]) > .5;
  const dc = two('gr') || two('cu'), long = two('cst') || two('stt');
  if (list.some(i => (at(i, 'cst') || at(i, 'stt')) && (at(i, 'gr') || at(i, 'cu')))) return 'transverse'; if (long || two('ah')) { if (!long) return end < 12 ? 'barrel' : 'central'; return top >= IX.L4 ? 'conus' : 'anterior'; }
  if (one('ah') || one('cst')) return 'half'; if (one('gr') || one('cu') || one('dh')) return 'posterior'; return 'central';
}
