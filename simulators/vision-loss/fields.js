/* The visual field model. One function per patient gives the loss at any point, for each eye and moment.
   The field charts, the "what the patient sees" view and the tests all read from it, so they cannot disagree.
   x: degrees to the patient's right. y: degrees up. (0, 0) is where the patient looks.
   Result: l = light loss 0 to 1, b = blur 0 to 1, d = color loss 0 to 1. */
export const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hyp = Math.hypot, Z = { l: 0, b: 0, d: 0 };
const spot = (x, y, cx, cy, r, e = 2) => 1 - sm(r - e, r + e, hyp(x - cx, y - cy));

/* Retina photographs. f = fovea, d = optic disc, in pixels of the 900 px picture. The fovea and disc are 15.5 degrees apart. */
export const PHOTO = {
  v91: { e: 'L', f: [375, 435], d: [52, 372] }, r892: { e: 'R', f: [450, 468], d: [775, 432] }, v217: { e: 'R', f: [490, 385], d: [800, 345] }, v547: { e: 'L', f: [550, 560], d: [205, 510] },
  t136: { e: 'R', f: [455, 490], d: [765, 445] }, v218: { e: 'R', f: [450, 458], d: [808, 400] }, v339: { e: 'R', f: [455, 555], d: [800, 505] }, t91: { e: 'R', f: [440, 440], d: [795, 440] },
  r953: { e: 'R', f: [448, 450], d: [790, 385] }, v16: { e: 'L', f: [770, 560], d: [420, 525] }, t71: { e: 'L', f: [455, 440], d: [120, 400] }, t61: { e: 'R', f: [445, 450], d: [758, 432] },
  l953: { e: 'L', f: [452, 450], d: [110, 385] }, v135: { e: 'R', f: [445, 448], d: [775, 435] }, t278: { e: 'L', f: [450, 447], d: [148, 410] }, v150: { e: 'R', f: [440, 460], d: [782, 438] }, t276: { e: 'L', f: [545, 375], d: [190, 370] },
  v329: { e: 'L', f: [520, 470], d: [160, 455] }, rd: { e: 'R', f: [460, 470], d: [800, 400] },
};
for (const p of Object.values(PHOTO)) p.s = hyp(p.f[0] - p.d[0], p.f[1] - p.d[1]) / 15.5;
/* The lens turns the picture upside down: upper retina sees the lower field. Seen by the examiner, left and right then match the patient's own. */
export const toField = (p, px, py) => [(px - p.f[0]) / p.s, (py - p.f[1]) / p.s];
export const toPhoto = (p, x, y) => [p.f[0] + x * p.s, p.f[1] + y * p.s];

const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [e, f] = P[j]; if (b > y !== f > y && x < (e - a) * (y - b) / (f - b) + a) c = !c; } return c; };
const soft = (P, x, y) => { let n = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) n += inside(P, x + a, y + b); return n / 9; };
const line = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (x < P[i][0]) { const [a, b] = P[i - 1], [c, d] = P[i]; return b + (d - b) * (x - a) / (c - a); } return P[P.length - 1][1]; };
const onPhoto = (id, pts) => pts.map(([a, b]) => toField(PHOTO[id], a, b));
/* the edge of the white retina, traced on the photographs */
const MAC = onPhoto('v217', [[172, 330], [330, 250], [420, 200], [560, 188], [690, 240], [682, 312], [648, 345], [642, 440], [600, 430], [560, 385], [525, 345], [455, 345], [410, 372], [370, 440], [342, 560], [290, 582], [205, 500]]), MAC2 = onPhoto('v217', [[420, 420], [520, 425], [515, 495], [450, 480]]);
const SUP = onPhoto('v547', [[0, 440], [120, 490], [215, 400], [300, 408], [360, 345], [440, 290], [490, 290], [540, 405], [610, 420], [660, 450], [710, 430], [760, 505], [900, 505]]);
const only = (eye, f) => (e, x, y, t) => e === eye ? f(x, y, t) : Z;
const nasal = (e, x) => e === 'R' ? -x : x;            /* positive toward the nose */
const hemi = x => sm(-.5, .5, x);
const wob = (x, y) => .5 + .25 * Math.sin(x * .31 + 1.7 * Math.sin(y * .17)) + .25 * Math.sin(y * .37 + 1.3 * Math.sin(x * .13 + 2));

export const FIELD = {
  none: () => Z,
  crao: only('L', (x, y) => ({ l: .985 - .72 * sm(34, 52, -x) * (1 - sm(24, 40, Math.abs(y))), b: .8, d: .9 })),
  braoR: only('R', (x, y) => ({ l: .97 * sm(2, 4.2, -y - .03 * Math.max(0, x)) * (1 - .55 * sm(9, 22, -x)), b: 0, d: 0 })),
  braoMac: only('R', (x, y) => ({ l: .95 * Math.max(soft(MAC, x, y), .8 * soft(MAC2, x, y)), b: .06, d: 0 })),
  braoL: only('L', (x, y) => ({ l: .97 * sm(-.8, .8, line(SUP, x) - y), b: 0, d: 0 })),
  crvo: only('R', (x, y) => { const r = hyp(x, y); return { l: Math.max(.9 * (1 - sm(7, 19, r)), .3 * (1 - sm(20, 45, r))), b: .85, d: .55 }; }),
  crvoMild: only('R', (x, y) => { const r = hyp(x, y); return { l: .28 * (1 - sm(3, 12, r)), b: .42 * (1 - sm(6, 30, r)) + .12, d: .15 }; }),
  brvoS: only('R', (x, y) => ({ l: (.52 + .36 * wob(x * 1.6, y * 1.6)) * sm(.5, 4, -y) * (1 - sm(3, 13, x - .35 * y * (wob(y, x) - .2))) * (1 - .8 * sm(17, 34, hyp(x, y) + 9 * (wob(x, y) - .5))) + .22 * (1 - sm(2, 7, hyp(x, y))), b: .42 * (1 - sm(4, 14, hyp(x, y))), d: .1 })),
  brvoI: only('R', (x, y) => ({ l: (.58 + .36 * wob(x * 1.6, y * 1.6)) * sm(4, 8.5, y + 3 * (wob(x * 1.5, y) - .5)) * (1 - .75 * sm(18, 32, hyp(x, y) + 8 * (wob(x, y) - .5))) * (1 - sm(12, 24, x)) * (1 - .8 * sm(9, 24, -x)), b: .05, d: 0 })),
  /* a shade comes down over 20 seconds, stays, then lifts */
  fugax: only('L', (x, y, t) => { if (t == null) return Z; const c = t < .12 ? sm(0, .12, t) : t > .72 ? 1 - sm(.72, .95, t) : 1; return { l: .97 * sm(-5, 5, y - (46 - 96 * c)), b: 0, d: 0 }; }),
  rd: only('R', (x, y) => ({ l: .96 * sm(-1.3, 1.6, -5.2 - .009 * x * x - y + .8 * Math.sin(x * .33)), b: .05, d: 0 })),
  vh: only('L', (x, y) => ({ l: .42 + .34 * wob(x * 1.4, y * 1.4) + .12 * sm(0, 25, y), b: .75, d: .5 })),
  acg: only('R', () => ({ l: .3, b: .85, d: .25 })),
  naion: only('R', (x, y) => { const n = nasal('R', x); return { l: Math.max(.62 * sm(-.5, 4, -y), .97 * sm(0, 3, -y) * sm(-3, 6, n), .3 * (1 - sm(3, 9, hyp(x, y)))), b: .16, d: .35 }; }),
  aaion: only('L', (x, y) => ({ l: .97 - .5 * spot(x, y, -40, 22, 14, 8), b: .9, d: .95 })),
  on: only('L', (x, y) => { const r = hyp(x * .85, y); return { l: .86 * (1 - sm(4, 17, r)) + .12, b: .5 * (1 - sm(8, 30, r)) + .1, d: .82 }; }),
  papi: (e, x, y, t) => { const s = e === 'R' ? 1 : -1, big = .9 * (1 - sm(.7, 1.15, hyp((x - s * 15.5) / 9, (y + 1.5) / 11))), g = t == null ? 0 : sm(.1, .3, t) * (1 - sm(.68, .92, t)); return { l: Math.max(big, .93 * g), b: .3 * g, d: g }; },
  chiasm: (e, x, y) => ({ l: .95 * hemi(e === 'R' ? x : -x) * (1 - .18 * sm(8, 30, -y)), b: .05, d: .2 * hemi(e === 'R' ? x : -x) }),
  occ: (e, x, y) => ({ l: .98 * hemi(x) * sm(3.6, 5.4, hyp(x, y)), b: 0, d: 0 }),
  temp: (e, x, y) => { const a = Math.atan2(y, -x) * 57.3 + (e === 'R' ? 4 : 0); return { l: .96 * hemi(-x) * sm(6, 22, a) * sm(1, 3, hyp(x, y)) * (y > -6 ? 1 : 0), b: 0, d: 0 }; },
  par: (e, x, y) => { const a = Math.atan2(-y, x) * 57.3 + (e === 'R' ? 0 : 4); return { l: .96 * hemi(x) * sm(-3, 9, a) * sm(1, 3, hyp(x, y)) * (y < 6 ? 1 : 0), b: 0, d: 0 }; },
  tip: (e, x, y) => ({ l: .97 * hemi(x) * (1 - sm(6.2, 7.8, hyp(x, y * .95))), b: 0, d: 0 }),
  cort: () => ({ l: .985, b: .9, d: .9 }),
  vbtia: (e, x, y, t) => { if (t == null) return Z; const g = sm(.02, .12, t) * (1 - sm(.72, .95, t)); return { l: g * (.8 + .14 * sm(4, 40, hyp(x, y))), b: .55 * g, d: g }; },
  /* scotoma that grows from the center into the left field behind the zigzag edge (drawn in view.js) */
  aura: (e, x, y, t) => { if (t == null) return Z; const R = auraR(t), r = hyp(x + 1, y); return { l: .82 * hemi(-x + 1) * (1 - sm(R - 2.5, R - .5, r)) * sm(R - 15, R - 9, r) * (1 - sm(.86, 1, t)), b: 0, d: 0 }; },
  seiz: (e, x, y, t) => { if (t == null) return Z; const g = sm(.55, .7, t) * (1 - sm(.86, 1, t)); return { l: .55 * g * hemi(-x), b: .5 * g, d: 0 }; },
  pres: (e, x, y) => { const w = wob(x * .7, y * .7 + 3); return { l: .3 + .62 * sm(.3, .75, w), b: .75, d: .45 }; },
  func: only('R', (x, y) => ({ l: .98 * sm(8.5, 10, hyp(x, y)), b: 0, d: 0 })),
};
FIELD.naionL = only('L', (x, y) => FIELD.naion('R', -x, y));
FIELD.occR = (e, x, y) => FIELD.occ(e, -x, y);
export const auraR = t => 3 + 44 * t ** 1.35;
/* natural blind spot, shown on the charts only: nobody notices it */
export const blindSpot = (e, x, y) => 1 - sm(.8, 1.15, hyp((x - (e === 'R' ? 15.5 : -15.5)) / 2.9, (y + 1.5) / 3.8));
/* both eyes open: the better eye wins at each point */
export const both = (f, x, y, t) => { const a = f('R', x, y, t), b = f('L', x, y, t); return { l: Math.min(a.l, b.l), b: Math.min(a.b, b.b), d: Math.min(a.d, b.d) }; };

/* Pupils. a = how well each eye reports light (1 normal). The two pupils always share the same command. */
export function pupilStep(s, a, fixed, lit, dt) { /* s = {R, L, w}; lit = 'R', 'L' or null */
  const drive = lit ? a[lit] : 0; s.w += (drive - s.w) * Math.min(1, dt / (drive > s.w ? .16 : .34));
  for (const e of ['R', 'L']) { const goal = fixed?.[e] ? fixed[e] - .25 * s.w : 6.3 - 3.7 * s.w; s[e] += (goal - s[e]) * Math.min(1, dt / .13); } return s;
}

/* fields for the practice round. None of them belongs to a case, so the charts are new to the learner. at: the place that explains it */
const quarter = (sx, sy) => (e, x, y) => ({ l: .96 * hemi(sx * x) * sm(-1, 2, sy * y), b: 0, d: 0 }), temporal = (e, x) => hemi(e === 'R' ? x : -x);
export const PRACTICE = [
  { id: 'q1', at: 'right', f: (e, x) => ({ l: .97 * hemi(-x), b: 0, d: 0 }), why: 'The left half is gone in both eyes, so the lesion is behind the chiasm on the right. A complete loss does not say how far back.' },
  { id: 'q2', at: 'left', f: quarter(1, 1), why: 'The right upper quarter is gone in both eyes: lower fibers on the left side of the brain, in the occipital or temporal lobe.' },
  { id: 'q3', at: 'right', f: quarter(-1, -1), why: 'The left lower quarter is gone in both eyes: upper fibers on the right side of the brain, in the occipital or parietal lobe.' },
  { id: 'q4', at: 'chiasm', f: (e, x, y) => ({ l: .95 * temporal(e, x) * sm(-4, 5, y), b: 0, d: 0 }), why: 'The upper outer quarter is gone in each eye. The loss is on opposite sides, so it is the chiasm, pressed from below.' },
  { id: 'q5', at: 'chiasm', f: (e, x, y) => ({ l: e === 'L' ? .9 * (1 - sm(9, 17, hyp(x, y))) : .95 * temporal(e, x) * sm(-1, 4, y), b: 0, d: 0 }), why: 'The center is gone on the left, and the upper outer quarter on the right. This is a junctional scotoma, from the front of the chiasm where the left nerve joins. Testing only the left eye would miss it.' },
  { id: 'q6', at: 'eyeR', f: only('R', (x, y) => ({ l: .92 * (1 - sm(6, 12, hyp(x, y))), b: 0, d: 0 })), why: 'Only the right eye has a gap, in the center. That is the macula or the optic nerve. An RAPD would favor the nerve.' },
  { id: 'q7', at: 'eyeL', f: only('L', (x, y) => ({ l: .95 * sm(-.5, 2.5, y), b: 0, d: 0 })), why: 'Only the left eye is affected, and the edge is horizontal. That points to the retina or the optic nerve, not to the brain.' },
  { id: 'q8', at: 'right', f: (e, x, y) => ({ l: .97 * hemi(-x) * (1 - sm(8, 10, hyp(x, y))), b: 0, d: 0 }), why: 'Both eyes have the same small gap, just left of the center, with a straight vertical edge. That is the right occipital pole.' },
  { id: 'q9', at: 'right', f: (e, x, y) => ({ l: .95 * hemi(-x - (e === 'R' ? 9 + .35 * y : 1)) , b: 0, d: 0 }), why: 'The left side is affected in both eyes, but unequally. It is still behind the chiasm on the right. Unequal loss favors the optic tract or the fibers in front of the occipital lobe, but does not prove it.' },
  { id: 'q10', at: 'both', f: (e, x, y) => ({ l: Math.max(quarter(1, -1)(e, x, y).l, quarter(-1, 1)(e, x, y).l), b: 0, d: 0 }), why: 'The right lower and the left upper quarters are gone in both eyes. One lesion cannot do that, so both sides of the brain are involved.' },
];
