/* One model behind every test. A lesion says how wide the channel is, what fills it and what the wall is made of at each point of the artery.
   The CT, the angiogram and the ultrasound all read from it. Lengths in mm. s = distance above the bifurcation. */
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const ease = (x, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const bump = (s, at, half) => { const d = Math.abs(s - at) / half; return d >= 1 ? 0 : (1 + Math.cos(Math.PI * d)) / 2; };
export const other = x => x === 'L' ? 'R' : 'L';
/* The artery tree of the scanned person: points [x from the patient's right, y from the front, z from the top, radius]. */
export let TREE = null, MARK = null;
const SCALE = { cca: .95, ica: .86, eca: .86, m1: 1, a1: 1 }, EVEN = { L: s => 1 + .12 * ease(s, 50, 66), R: () => 1 }; /* the two sides made about equal, so that any difference on the page comes from disease */
export function loadTree(j) {
  TREE = { size: j.mm, slices: j.n, col: j.col, L: {}, R: {} }; MARK = {};
  for (const side of ['L', 'R']) {
    for (const [k, p] of Object.entries(j.t[side])) { let s = 0; TREE[side][k] = p.map((q, i) => { if (i) s += Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1], q[2] - p[i - 1][2]); return { x: q[0], y: q[1], z: q[2], r: Math.max(k === 'eca' ? 1.42 : 0, q[3] * (SCALE[k] || 1) * (k === 'ica' ? EVEN[side](s) : 1)), s }; }); }
    const c = TREE[side].cca, end = c.at(-1).s; for (const q of c) q.s -= end; /* below the bifurcation is negative */
    const i = TREE[side].ica, up = z => i.find(q => q.z <= z).s;
    MARK[side] = { base: up(53), petrous: up(42), cavernous: up(27), eye: up(16), pcom: up(11), top: i.at(-1).s };
  }
}
export const pointAt = (side, v, s) => { const a = TREE[side][v]; let b = a[0]; for (const q of a) if (Math.abs(q.s - s) < Math.abs(b.s - s)) b = q; return b; };
/* Lesion fields, all optional:
   tight: { at, half, r }     a short narrowing with channel radius r
   far: { r, from }           the artery above "from" has shrunk to radius r
   whole: r factor            small along its whole length since birth
   end: { s, taper }          the channel ends here
   column: { early, late }    how far up contrast has climbed on the first pass and on the late scan
   clot: [a, b]               clot fills the channel here
   again: { from, fill }      the channel holds contrast again above here
   thread: { from, to, r }    long narrow channel in a split wall
   plaque: { from, to, calc } plaque in the wall
   canal: true                narrow bony canal */
export function sample(les, side, v, s, late = false) {
  const n = pointAt(side, v, s).r, o = { r: n, out: n, f: 1, wall: 55, soft: 0, layer: 0, clot: false };
  if (!les) return o; const M = MARK[side];
  if (v === 'eca') { o.r = o.out = n * (les.eca || 1); return o; }
  if (v === 'cca') { if (les.whole) o.r = o.out = n * (1 + (les.whole - 1) * .45); return o; }
  if (v !== 'ica') { o.f = les.head ?? 1; if (les.clotHead) { o.f = 0; o.clot = true; } if (les.m1clot && v === 'm1' && s >= les.m1clot) { o.f = 0; o.clot = true; } if (les.whole && v === 'a1') o.r = o.out = n * .45; return o; }
  if (les.whole) { o.r = o.out = Math.max(.75, n * les.whole * (1 - .25 * ease(s, 20, 60))); return o; }
  if (les.far) { const k = ease(s, les.far.from, les.far.from + 12), neck = les.far.r, r = n + (Math.min(n, neck) - n) * k, back = ease(s, M.cavernous, M.eye); o.r = o.out = r + (Math.min(n, neck * 1.25) - r) * back; }
  if (les.plaque) { const k = bump(s, (les.plaque.from + les.plaque.to) / 2, (les.plaque.to - les.plaque.from) / 2 + 3); o.out = Math.max(o.out, o.r + (n * 1.06 - o.r) * Math.min(1, k * 1.5)); o.soft = k; }
  if (les.tight) { const k = Math.min(1, bump(s, les.tight.at, les.tight.half) * 1.35); o.r = o.r + (les.tight.r - o.r) * k; }
  if (les.thread) { const t = les.thread, k = ease(s, t.from, t.from + 22) * (1 - ease(s, t.to - 8, t.to)); o.r = n + (t.r - n) * k; o.out = n * (1 + .22 * k); o.wall = 88; o.split = k; o.f = 1 - .18 * k; }
  if (les.end) { const e = les.end, k = 1 - ease(s, e.s - e.taper, e.s); if (s >= e.s) { o.r = 0; o.f = 0; } else if (s > e.s - e.taper) o.r = Math.max(.25, o.r * (e.taper > 6 ? .15 + .85 * k : Math.sqrt(1 - ((s - e.s + e.taper) / e.taper) ** 2))); /* long taper = beak, short = blunt */ if (s > e.s - 2) { o.wall = e.hu || 60; } if (s >= e.s) o.out = n * ease(M.top - s, -8, 8) * (e.shrink ? 1 - (1 - e.shrink) * ease(s, 12, 45) : 1); }
  if (les.column) { const h = late ? les.column.late : les.column.early, fade = les.column.fade || 26; o.f = clamp(1 - (s - (h - fade)) / fade) ** 1.15; o.layer = les.column.flat ? 0 : 1 - Math.abs(2 * clamp((s - (h - fade * 1.5)) / (fade * 1.6)) - 1); if (o.f < .02) o.f = 0; }
  if (les.clot && s >= les.clot[0] && s <= les.clot[1]) { o.f = 0; o.clot = true; }
  if (les.again && s >= les.again.from) { o.r = n * .92; o.out = n; o.f = les.again.fill * (late ? 1.15 : 1) * ease(s, les.again.from - .1, les.again.from + 5); }
  if (les.pale && s > (les.tight?.at || 0) + 6) o.f *= late ? 1.12 : les.pale;
  return o;
}
export const widthAt = (les, side, v, s, late = false) => { const q = sample(les, side, v, s, late); return q.f < .12 && !q.layer ? 0 : 2 * q.r; };
/* What a measurement here is worth: mm = the width in the model, sure = contrast fills the channel and the wall is not split. */
export const reading = (les, side, v, s, late = false) => { const q = sample(les, side, v, s, late), mm = widthAt(les, side, v, s, late); return { mm, sure: mm > 0 && q.f >= .6 && !(q.layer > .25) && !(q.split > .3) }; };
/* The place in the neck where the two sides are compared: well above the bulb, below the skull. */
export const NECK_AT = side => MARK[side].base - 27;

/* ---- Lesions ---- vary = small differences between patients */
export const KIND = {
  normal: () => ({}),
  severe: (side, v = {}) => ({ tight: { at: 8, half: 9, r: v.r ?? .6 }, plaque: { from: -1, to: 18, calc: v.calc ?? 3, seed: v.seed || 1 }, far: { r: v.far ?? 1.98, from: 14 } }),
  near: (side, v = {}) => ({ tight: { at: 8, half: 10, r: v.r ?? .42 }, plaque: { from: -1, to: 19, calc: v.calc ?? 4, seed: v.seed || 2 }, far: { r: v.far ?? 1.4, from: 13 }, pale: .92 }),
  collapse: (side, v = {}) => ({ tight: { at: 8, half: 11, r: v.r ?? .3 }, plaque: { from: -2, to: 20, calc: v.calc ?? 5, seed: v.seed || 3 }, far: { r: v.far ?? .6, from: 11 }, pale: .8 }),
  occluded: (side, v = {}) => ({ end: { s: v.stump ?? 9, taper: v.taper ?? 3, hu: 62, shrink: .72 }, plaque: { from: -2, to: 20, calc: v.calc ?? 6, seed: v.seed || 4 }, again: { from: MARK[side].eye - 3, fill: .72 }, head: .85 }),
  pseudo: (side, v = {}) => { const M = MARK[side], at = v.clot === 'neck' ? M.base - 22 : v.clot === 'petrous' ? M.petrous : M.cavernous; return { column: { early: v.early ?? 46, late: v.late ?? at, fade: v.fade || 26 }, clot: [at, M.top + 1], clotHead: v.tee ?? true }; },
  /* the neck artery is closed at a plaque, and a second clot sits in the middle cerebral artery */
  tandem: (side, v = {}) => ({ ...KIND.occluded(side, v), m1clot: v.m1 ?? 5 }),
  /* contrast stops above a plaque in a way that fits more than one cause, and a clot covers the top of the carotid */
  unsure: (side, v = {}) => ({ tight: { at: 8, half: 9, r: v.r ?? 1.5 }, plaque: { from: -1, to: 17, calc: v.calc ?? 5, seed: v.seed || 5 }, column: { early: v.early ?? 27, late: v.early ?? 27, fade: 9, flat: true }, clot: [MARK[side].eye - 6, MARK[side].top + 1], clotHead: true }),
  dissect: (side, v = {}) => ({ thread: { from: v.from ?? 16, to: MARK[side].petrous + 4, r: v.r ?? .55 }, head: .95 }),
  small: (side, v = {}) => ({ whole: v.whole ?? .42, canal: true })
};
/* A patient: which side is ill, what each side has. */
export const patient = (kind, side, v = {}, far = {}) => ({ kind, side, v, farKind: far.kind, [side]: KIND[kind](side, v), [other(side)]: far.kind ? KIND[far.kind](other(side), far) : {} });

/* ---- Contrast on the angiogram ---- seconds after the injection starts */
const SPEED = { cca: 380, ica: 240, eca: 260, m1: 190, a1: 190 };
const bolus = (dt, hold = 2.6, tau = .7) => dt <= 0 ? 0 : (1 - Math.exp(-dt / .18)) * (dt < hold ? 1 : Math.exp(-(dt - hold) / tau));
export function onAngio(les, side, v, s, t, kind) {
  if (kind === 'tandem') { if (v === 'm1' && s >= les.m1clot) return { r: 1, f: 0 }; kind = 'occluded'; }
  const q = v === 'ext' ? { r: 0 } : sample(les, side, v, s), M = MARK[side], t0 = .25, bif = t0 + 54 / SPEED.cca; let dt, hold = 2.6, tau = .7;
  if (v === 'cca') return { r: q.r, f: bolus(t - t0 - (s + 54) / SPEED.cca) };
  if (v === 'eca' || v === 'ext') return { r: q.r, f: bolus(t - bif - s / SPEED.eca) };
  const slow = { near: 2.1, collapse: 7, severe: 1.25, dissect: 1.9, small: 1.5 }[kind] || 1, L = v === 'ica' ? s : M.top + s;
  if (kind === 'pseudo') { if (v !== 'ica' || q.clot) return { r: q.r, f: 0 }; const top = les.clot[0], h = 18 + (top - 18) * (1 - Math.exp(-Math.max(0, t - bif) / 2.6)), fade = 22; dt = t - bif - Math.min(s, 18) / SPEED.ica; return { r: q.r, f: bolus(dt, 5.5, 5) * clamp(1 - (s - (h - fade)) / fade) }; }
  if (kind === 'occluded') { if (v === 'ica' && s < les.end.s) return { r: q.r, f: bolus(t - bif - s / SPEED.ica, 3.4, 1.6) }; if (v === 'ica' && s < les.again.from) return { r: 0, f: 0 }; dt = t - 2.5 - Math.abs(L - M.eye) / 90; return { r: q.r, f: .5 * bolus(dt, 2.2, 1) }; }
  dt = t - bif - L * slow / SPEED.ica; if (slow > 1.8) { hold = 2.9; tau = 1.1; } const thin = { near: .82, collapse: .55, dissect: .85 }[kind] || 1, mixed = v !== 'ica' || s > M.eye; /* above the circle of Willis clear blood from the other side dilutes the contrast */
  return { r: q.r, f: bolus(dt, hold, tau) * (mixed && thin < 1 ? thin * .75 : thin) };
}

/* ---- Speeds on ultrasound, cm/s ---- typical examples for each pattern */
const NORM = { cca: { psv: 85, edv: 22 }, ica: { psv: 72, edv: 26 }, icad: { psv: 70, edv: 26 }, eca: { psv: 88, edv: 13, k: 'ext' } };
const BUSY = { cca: { psv: 98, edv: 30 }, ica: { psv: 98, edv: 39 }, icad: { psv: 94, edv: 38 } };
const FLOW = {
  normal: {}, severe: { cca: { psv: 66, edv: 15 }, ica: { psv: 385, edv: 142 }, icad: { psv: 92, edv: 34 } },
  near: { cca: { psv: 58, edv: 10 }, ica: { psv: 340, edv: 135 }, icad: { psv: 52, edv: 21, k: 'blunt' }, eca: { psv: 112, edv: 20 } },
  tandem: { cca: { psv: 48, edv: 4 }, ica: { psv: 18, edv: 0, k: 'stump' }, icad: { psv: 0, edv: 0 }, eca: { psv: 104, edv: 22 } },
  collapse: { cca: { psv: 52, edv: 7 }, ica: { psv: 48, edv: 15, k: 'blunt' }, icad: { psv: 17, edv: 7, k: 'parvus' }, eca: { psv: 128, edv: 28 } },
  occluded: { cca: { psv: 50, edv: 5 }, ica: { psv: 20, edv: 0, k: 'stump' }, icad: { psv: 0, edv: 0 }, eca: { psv: 118, edv: 36, k: 'low' } },
  pseudo: { cca: { psv: 54, edv: 4, k: 'ext' }, ica: { psv: 20, edv: 0, k: 'stump' }, icad: { psv: 12, edv: 0, k: 'spike' }, eca: { psv: 98, edv: 16 } },
  dissect: { cca: { psv: 74, edv: 11 }, ica: { psv: 46, edv: 5, k: 'ext' }, icad: { psv: 34, edv: 3, k: 'ext' } },
  small: { cca: { psv: 64, edv: 15 }, ica: { psv: 58, edv: 22 }, icad: { psv: 56, edv: 22 } }
};
const PLAQUE = { severe: { sten: .76 }, near: { sten: .86, long: true, slim: true }, collapse: { sten: .92, long: true, slim: true }, occluded: { sten: 1, long: true }, tandem: { sten: 1, long: true }, small: { sten: 0, thin: true } };
const COUPLED = ['near', 'collapse', 'occluded', 'tandem', 'pseudo'];
export function study(p) {
  const o = other(p.side), k = p.kind, mk = (kind, busy) => { const b = structuredClone(NORM), f = { ...FLOW[kind], ...(busy ? BUSY : {}) }; for (const v in f) b[v] = { ...b[v], ...f[v] }; return b; };
  const s = { hr: p.v.hr || 72, plaque: {} }; s[p.side] = mk(k); const fk = p.farKind || 'normal'; s[o] = mk(fk, fk === 'normal' && COUPLED.includes(k)); for (const [x, q] of [[p.side, k], [o, fk]]) if (PLAQUE[q]) s.plaque[x] = { ...PLAQUE[q], calc: q === 'occluded' || q === 'tandem' }; const w = p.v.speed; if (w) for (const v in w) Object.assign(s[p.side][v], w[v]); return s;
}

/* ---- The two "why" labs ---- */
/* Blood pressure drives blood through the narrowing and through side routes. Pressures in mmHg, flow in mL/min.
   route = how much the side routes can carry for each mmHg of pressure difference. */
export const NEED = 220, PA = 90;
export function throughNarrow(d, len, dp) { /* flow for a pressure drop, channel diameter d mm */
  if (d < .02 || dp <= 0) return 0; const r = d / 20, A = Math.PI * r * r, A0 = Math.PI * .24 * .24, p = dp * 1333.2, a = 8 * .035 * (len / 10) / (Math.PI * r ** 4) * 1.15, b = 1.06 / 2 * 1.52 * (1 / A - 1 / A0) ** 2 + 1e-9; return (-a + Math.sqrt(a * a + 4 * b * p)) / (2 * b) * 60;
}
/* The NASCET way: how much narrower the channel is than the artery well above it. */
export const percent = (channel, above) => Math.max(0, 100 * (1 - channel / above));
export function narrow(d, route) {
  const need = Pd => Pd > 55 ? NEED : NEED * Math.max(0, Pd - 5) / 50; let lo = 5, hi = PA; /* pressure beyond the narrowing at which inflow equals use */
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; throughNarrow(d, 12, PA - m) + route * (PA - m) > need(m) ? lo = m : hi = m; }
  const Pd = (lo + hi) / 2, q = throughNarrow(d, 12, PA - Pd), side = route * (PA - Pd), shut = d < .05, dist = shut ? 0 : Math.max(.1, 4.2 * Math.cbrt(q / NEED)), cm = mm => Math.PI * (mm / 20) ** 2 * 60, jet = shut ? 0 : 1.75 * q / cm(d), far = shut ? 0 : 1.75 * q / cm(dist);
  return { Pd, q, side, brain: q + side, need: NEED, dist, jet, far, shut, ratio: dist / 4.2, percent: shut ? 100 : percent(d, dist) };
}
export const narrowName = (d, m) => m.shut ? 'Occlusion' /* only a closed channel is an occlusion, however little gets through */ : m.dist <= 2 || m.ratio <= .42 ? 'Near-occlusion with full collapse' : m.dist < 3.35 && d < 1.6 ? 'Near-occlusion without full collapse' : m.percent >= 50 ? 'Conventional stenosis' : 'Narrowing under 50%';
/* Clot higher up. Contrast can only climb as fast as blood leaves below the clot, plus slow mixing from each heartbeat. */
export const STOPS = [
  { id: 'neck', n: 'Upper neck', at: M => M.base - 20, out: 0 },
  { id: 'petrous', n: 'In the skull base', at: M => M.petrous, out: 0 },
  { id: 'cavernous', n: 'Below the eye artery', at: M => M.cavernous, out: 1 },
  { id: 'eye', n: 'Between eye artery and PCOM', at: M => M.eye + 3, out: 12 },
  { id: 'pcom', n: 'Above the PCOM', at: M => M.pcom + 4, out: 60 },
  { id: 'open', n: 'No clot', at: M => M.top + 1, out: 220 }
];
export function climb(stop, sec, side = 'L') { /* height of the contrast in mm, sec = seconds since contrast reached the neck */
  const M = MARK[side], top = STOPS[stop].at(M), out = STOPS[stop].out, area = Math.PI * 2.1 * 2.1; const mm = out * 1000 / 60 / area * sec, mix = 24 + 9.5 * Math.sqrt(sec); return { top, h: Math.min(top + 20, mix + mm), full: mix + mm >= top + 20 };
}
