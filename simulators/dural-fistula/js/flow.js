// A small network of the brain's veins. Pressures and flows are worked out from it, so a vein turns around because
// the pressure tells it to, not because the page says so. The numbers are for teaching: flow is in units of about
// 100 mL a minute and pressure in rough mmHg. They were chosen to behave like the textbook, not measured.

// name: [from, to, conductance, kind]. "from" to "to" is the healthy direction.
// kinds: sinus, cortical (veins on or in the brain), out (leaves the skull), cord
export const PIPES = {
  sssA: ['front', 'top', 3.2, 'sinus'], sssM: ['top', 'back', 5, 'sinus'], sssP: ['back', 'conf', 6, 'sinus'],
  tsR: ['conf', 'jr', 3.4, 'sinus'], sigR: ['jr', 'neckR', 3, 'out'],
  tsL: ['conf', 'jl', 2.4, 'sinus'], sigL: ['jl', 'neckL', 2.4, 'out'],
  sts: ['gal', 'conf', 1.6, 'sinus'],
  icv: ['deep', 'gal', .5, 'cortical'], bvr: ['bas', 'gal', .35, 'cortical'], ver: ['ver', 'gal', .5, 'cortical'],
  unc: ['bas', 'syl', .06, 'cortical'], lmv: ['pet', 'bas', .3, 'cortical'], brg: ['pet', 'pk', .3, 'cortical'],
  lab: ['lab', 'jl', .4, 'cortical'], ana: ['syl', 'lab', .22, 'cortical'], smc: ['syl', 'cav', .16, 'cortical'], tro: ['syl', 'top', .3, 'cortical'],
  fro: ['fro', 'front', .4, 'cortical'], orb: ['fro', 'cav', .1, 'cortical'],
  ips: ['cav', 'neckL', .7, 'out'], sps1: ['cav', 'pk', .25, 'sinus'], sps2: ['pk', 'jl', .3, 'sinus'],
  sov: ['face', 'cav', 1.5, 'out'], pmv: ['pet', 'cord', .12, 'cord'], epi: ['cord', 'spine', .1, 'cord'],
};
const OUT = { neckR: 5, neckL: 5, face: 8.5, spine: 5 };
// blood that reaches each point from the brain's own capillaries
export const BEDS = { front: 1.1, top: 1.2, back: .7, conf: .8, jr: .9, deep: .55, bas: .25, ver: .2, lab: .4, syl: .8, fro: .3, pet: .12, cord: .03, cav: .05 };
const ART = 90, NORM = 12, FLOW = { small: 1.2, large: 5 };
export const PATENT = { open: 1, narrow: .1, closed: 0 };

// The places a fistula can be, the pipes each control narrows, and the veins that may balloon.
export const SITES = {
  ts: { at: 'jl', vein: 'lab', controls: { a: ['sigL'], b: ['tsL', 'sps2'] } },
  sss: { at: 'top', controls: { a: ['sssM'], b: ['tsL', 'tsR'] }, noClose: ['b'] },
  cav: { at: 'cav', controls: { a: ['ips', 'sps1'], b: ['sov'] } },
  fro: { at: 'fro', inVein: true, controls: { a: ['fro'] }, noClose: ['a'], narrow: .35 },
  ver: { at: 'ver', inVein: true, controls: { a: ['sts'] } },
  pet: { at: 'pet', inVein: true, controls: { a: ['brg'], b: ['lmv'] } },
};

function gauss(A, b) {
  const n = b.length;
  for (let i = 0; i < n; i++) {
    let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
    for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (f) { for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; } }
  }
  for (let i = n - 1; i >= 0; i--) { for (let c = i + 1; c < n; c++) b[i] -= A[i][c] * b[c]; b[i] /= A[i][i]; }
  return b;
}

// state: { site, size: 'none' | 'small' | 'large', a, b: 'open' | 'narrow' | 'closed', hole: 'sinus' | 'vein', balloon }
export function solve(state) {
  const site = SITES[state.site], g = Object.fromEntries(Object.entries(PIPES).map(([k, v]) => [k, v[2]]));
  const own = state.hole === 'vein' && !!site?.vein; // then the sinus itself is left open
  for (const [c, list] of Object.entries((!own && site?.controls) || {})) for (const k of list) g[k] *= state[c] === 'narrow' && site.narrow ? site.narrow : PATENT[state[c] || 'open'];
  const inVein = !!site && (site.inVein || (state.hole === 'vein' && !!site.vein)), at = !site ? null : inVein && site.vein ? site.vein : site.at;
  if (inVein && site.vein) g[site.vein] = 0; // the hole is in the vein, and its mouth into the sinus is shut
  if (!(state.site === 'pet' && state.a !== 'open' && state.b !== 'open')) g.pmv = 0; // the small veins to the cord open up only when both other ways are tight
  const names = Object.keys(BEDS).concat('gal', 'jl', 'pk'), id = Object.fromEntries(names.map((k, i) => [k, i])), n = names.length;
  const A = names.map(() => Array(n).fill(0)), b = Array(n).fill(0);
  for (const [k, [u, v]] of Object.entries(PIPES)) for (const [x, y] of [[u, v], [v, u]]) if (x in id) { A[id[x]][id[x]] += g[k]; if (y in id) A[id[x]][id[y]] -= g[k]; else b[id[x]] += g[k] * OUT[y]; }
  const inflow = {};
  for (const [k, q] of Object.entries(BEDS)) { const c = q / (ART - NORM); A[id[k]][id[k]] += c; b[id[k]] += c * ART; }
  const f = state.size && state.size !== 'none' && at ? FLOW[state.size] / (ART - NORM) : 0;
  if (f) { A[id[at]][id[at]] += f; b[id[at]] += f * ART; }
  const P = gauss(A, b), p = { ...OUT }; names.forEach((k, i) => { p[k] = P[i]; });
  const flow = {}; for (const [k, [u, v]] of Object.entries(PIPES)) flow[k] = g[k] * (p[u] - p[v]);
  for (const [k, q] of Object.entries(BEDS)) inflow[k] = q / (ART - NORM) * (ART - p[k]);
  const shunt = f ? f * (ART - p[at]) : 0;
  // the share of each stream that came straight through the fistula
  const C = names.map((_, i) => Array.from({ length: n }, (_, j) => +(i === j))), d = Array(n).fill(0);
  for (const k of names) {
    let tot = inflow[k] || 0; if (k === at) { tot += shunt; }
    const from = {}; for (const [e, [u, v]] of Object.entries(PIPES)) { const q = flow[e]; if (v === k && q > 0) { tot += q; from[u] = (from[u] || 0) + q; } if (u === k && q < 0) { tot -= q; from[v] = (from[v] || 0) - q; } }
    if (tot > 1e-9) { for (const [s, q] of Object.entries(from)) if (s in id) C[id[k]][id[s]] -= q / tot; if (k === at) d[id[k]] = shunt / tot; }
  }
  const S = gauss(C, d), share = {}; for (const [k, [u, v]] of Object.entries(PIPES)) { const s = flow[k] >= 0 ? u : v; share[k] = s in id ? Math.max(0, Math.min(1, S[id[s]])) : 0; }
  return { state, p, flow, share, shunt, at, inVein, g };
}

const back = (r, k, q = .005, s = .02) => r.flow[k] < -q && r.share[k] > s;

// What a reader of the angiogram would say about this drainage. The type goes by where fistula blood goes, with low cutoffs
// chosen for this model (they are not clinical ones). Fistula blood that reaches the veins of the cord makes it type V.
export function classify(r) {
  const { state } = r, on = r.shunt > 0, cortical = Object.keys(PIPES).filter(k => PIPES[k][3] === 'cortical');
  const reflux = on ? cortical.filter(k => back(r, k) || (r.at !== 'pet' && (k === 'lmv' || k === 'unc') && Math.abs(r.flow[k]) > .02 && r.share[k] > .05)) : [];
  if (r.inVein && r.at === 'lab') reflux.push(...['ana', 'smc', 'tro'].filter(k => !reflux.includes(k) && Math.abs(r.flow[k]) > .1 && r.share[k] > .2));
  const sinusBack = on ? ['tsL', 'sssA', 'sts', 'sps2', 'sps1'].filter(k => back(r, k, .15, .2)) : [];
  if (on && state.site === 'cav' && r.flow.sov < -.1) sinusBack.push('sov');
  const spinal = on && r.at === 'pet' && r.flow.pmv > 0, trapped = on && !r.inVein && state.a === 'closed' && state.b === 'closed' && r.flow.sssA >= -.15;
  const cvd = on && (r.inVein || reflux.length > 0), out = { on, reflux, sinusBack, spinal, trapped, cvd };
  if (!on) return { ...out, borden: '', cognard: '' };
  if (r.inVein) return { ...out, borden: 'III', cognard: spinal ? 'V' : state.balloon ? 'IV' : 'III' };
  return { ...out, borden: trapped && cvd ? 'III' : cvd ? 'II' : 'I', cognard: cvd ? (sinusBack.length && !trapped ? 'IIa+b' : 'IIb') : sinusBack.length ? 'IIa' : 'I' };
}

// The parts of the brain that feel the back pressure. Level 0 usual, 1 raised, 2 high.
export const AREAS = { temporal: 'lab', sylvian: 'syl', top: 'top', frontal: 'fro', deep: 'deep', stem: 'pet', vermis: 'ver', cord: 'cord', eye: 'cav' };
const BASE = solve({ site: 'ts', size: 'none' }).p;
export function strain(r) { const o = {}; for (const [k, n] of Object.entries(AREAS)) { const d = r.p[n] - BASE[n]; o[k] = d > 11 ? 2 : d > 4.5 ? 1 : 0; o[k + 'P'] = d; } return o; }
