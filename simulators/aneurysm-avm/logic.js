// Scores, rates and geometry. No page code here, so it can be tested on its own.

/* ---------- turning angiogram ---------- */
export const TURN = 48, STEP = 7.5;
// A projection from behind is the mirror image of one from the front, so 24 pictures cover the full turn.
export const cell = a => { a = ((a % TURN) + TURN) % TURN; return { k: a % 24, flip: a < 24 }; };
// Where a point (mm: x to the patient's right, y forward, z up) lands on the screen, in mm from the middle.
export const project = (p, a) => { const { k, flip } = cell(a), t = k * STEP * Math.PI / 180, X = p.x * Math.cos(t) - p.y * Math.sin(t); return { x: flip ? -X : X, y: p.z }; };
export const facing = a => { a = ((a % TURN) + TURN) % TURN; const n = ['Front', 'Right side', 'Back', 'Left side'], q = Math.round(a / 12) % 4, d = Math.abs(a - Math.round(a / 12) * 12) * STEP; return d === 0 ? n[q] : `${n[q]}, turned ${d}°`; };
export const edges = a => { const t = (((a % TURN) + TURN) % TURN) * STEP * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return c > .72 ? ['R', 'L'] : c < -.72 ? ['L', 'R'] : s > .72 ? ['back', 'front'] : s < -.72 ? ['front', 'back'] : ['', '']; };

/* ---------- aneurysms ---------- */
export const sizeBand = mm => mm < 7 ? 0 : mm < 10 ? 1 : mm < 20 ? 2 : 3;
export const BANDS = ['under 7 mm', '7 to 9.9 mm', '10 to 19.9 mm', '20 mm or more'];
// PHASES: Greving 2014
export const PHASES_RISK = ['0.4', '0.4', '0.4', '0.7', '0.9', '1.3', '1.7', '2.4', '3.2', '4.3', '5.3', '7.2', '17.8'];
export const PHASES_CI = ['0.1 to 1.5', '0.1 to 1.5', '0.1 to 1.5', '0.2 to 1.5', '0.3 to 2.0', '0.8 to 2.4', '1.1 to 2.7', '1.6 to 3.3', '2.3 to 4.4', '2.9 to 6.1', '3.5 to 8.0', '5.0 to 10.2', '15.2 to 20.7'];
export function phases({ pop = 'na', htn = false, age = 50, mm, sah = false, site }) {
  const parts = [['Population', { na: 0, jp: 3, fi: 5 }[pop]], ['Hypertension', htn ? 1 : 0], ['Age', age >= 70 ? 1 : 0], ['Size', [0, 3, 6, 10][sizeBand(mm)]], ['Earlier hemorrhage', sah ? 1 : 0], ['Site', { ica: 0, mca: 2, aca: 4, pcom: 4, post: 4 }[site]]];
  const score = parts.reduce((s, p) => s + p[1], 0);
  return { score, parts, risk: PHASES_RISK[Math.min(12, score)], ci: PHASES_CI[Math.min(12, score)] };
}
// ELAPSS: Backes 2017
export const ELAPSS_RISK = [[5, '5', '8.4'], [10, '7.8', '13'], [15, '11.7', '19.3'], [20, '17.5', '28.1'], [25, '25.8', '40'], [99, '42.7', '60.8']];
// shape: 'smooth', 'irregular' (lobes) or 'daughter'. ELAPSS counts lobes, blebs and wall protrusions alike.
export function elapss({ sah = false, site, age = 50, pop = 'na', mm, shape = 'smooth' }) {
  const parts = [['Earlier hemorrhage', sah ? 0 : 1], ['Site', { ica: 0, aca: 0, mca: 3, pcom: 5, post: 5 }[site]], ['Age', age <= 60 ? 0 : Math.min(8, Math.ceil((age - 60) / 5))], ['Population', { na: 0, cn: 0, jp: 1, fi: 7 }[pop]], ['Size', mm < 3 ? 0 : mm < 5 ? 4 : mm < 7 ? 10 : mm < 10 ? 13 : 22], ['Shape', shape === 'smooth' ? 0 : 4]];
  const score = parts.reduce((s, p) => s + p[1], 0), r = ELAPSS_RISK.find(q => score < q[0]);
  return { score, parts, y3: r[1], y5: r[2] };
}
// Each score with the facts it uses and the populations it has points for. The ELAPSS table lists China with North America and Europe.
const SCORES = { phases: { f: phases, uses: ['age', 'htn', 'sah', 'pop'], pops: ['na', 'jp', 'fi'] }, elapss: { f: elapss, uses: ['age', 'sah', 'pop', 'shape'], pops: ['na', 'cn', 'jp', 'fi'] } };
const UNKNOWN = { age: [40, 96], htn: [false, true], sah: [false, true], shape: ['smooth', 'irregular'] };
// Lowest and highest result when some facts are not known (null). A fact that the score does not use never widens the range.
// fits: false when the score has no points for this population. Then there is no result, only the points of the other items.
export function span(name, a) {
  const { f, uses, pops } = SCORES[name], fits = a.pop === null || pops.includes(a.pop);
  let all = [fits ? { ...a } : { ...a, pop: 'na' }]; for (const k of uses) if (a[k] === null) { const v = k === 'pop' ? pops : UNKNOWN[k]; all = all.flatMap(q => v.map(x => ({ ...q, [k]: x }))); }
  const r = all.map(f).sort((p, q) => p.score - q.score); return { lo: r[0], hi: r.at(-1), known: all.length === 1, fits };
}
// Cut-offs that a reading error of 1 mm either way would cross, and what uses them
export const CUTS = [[3, 'ELAPSS and UCAS'], [5, 'ELAPSS and UCAS'], [7, 'PHASES, ELAPSS, ISUIA and UCAS'], [10, 'PHASES, ELAPSS and UCAS'], [13, 'ISUIA'], [20, 'PHASES'], [25, 'ISUIA and UCAS']];
export const crossed = mm => CUTS.filter(([c]) => mm - 1 < c && c <= mm + 1);
// ISUIA 2003, five-year rupture in people with no earlier subarachnoid hemorrhage
export const ISUIA = { front: ['0', '2.6', '14.5', '40'], back: ['2.5', '14.5', '18.4', '50'] }, ISUIA_BANDS = ['under 7 mm', '7 to under 13 mm', '13 to under 25 mm', '25 mm or more'];
export const isuiaBand = mm => mm < 7 ? 0 : mm < 13 ? 1 : mm < 25 ? 2 : 3;
export const isuia = ({ site, mm }) => ISUIA[site === 'pcom' || site === 'post' ? 'back' : 'front'][isuiaBand(mm)];
// UCAS Japan 2012, table 3: percent per year with 95% CI, by size (3 to 4, 5 to 6, 7 to 9, 10 to 24, 25 mm or more).
// A missing interval is one that the paper prints with an error: 7 to 9 mm in all sites (1.13-5.93), and 10 to 24 mm on the
// anterior (197-13.95) and posterior (1.66-6.13 around 6.12) communicating arteries. Sites are left out at 25 mm or more: too few cases.
export const UCAS = {
  all: [['0.36', '0.23 to 0.54'], ['0.50', '0.29 to 0.84'], ['1.69'], ['4.37', '3.22 to 5.93'], ['33.40', '16.60 to 66.79']],
  mca: [['0.23', '0.09 to 0.54'], ['0.31', '0.10 to 0.96'], ['1.56', '0.74 to 3.26'], ['4.11', '2.22 to 7.66']],
  acom: [['0.90', '0.45 to 1.80'], ['0.75', '0.28 to 2.02'], ['1.97', '0.82 to 4.76'], ['5.24']],
  ica: [['0.14', '0.04 to 0.57'], ['0'], ['1.19', '0.30 to 4.77'], ['1.07', '0.27 to 4.28']],
  pcom: [['0.41', '0.15 to 1.10'], ['1.00', '0.37 to 2.66'], ['3.19', '1.66 to 6.12'], ['6.12']],
  bas: [['0.23', '0.03 to 1.61'], ['0.46', '0.06 to 3.27'], ['0.97', '0.24 to 3.89'], ['6.94', '3.74 to 12.90']]
};
export const ucas = (mm, site = 'all') => mm < 3 ? null : UCAS[site]?.[mm < 5 ? 0 : mm < 7 ? 1 : mm < 10 ? 2 : mm < 25 ? 3 : 4] ?? null;
// Parts of a drawn sac whose longest diameter, with every lobe included, is mm. along: outward from the artery, side: across it.
export function sacParts(mm, shape) {
  const k = { irregular: [.7, .75], daughter: [1.01, .42] }[shape], R = k ? mm / (1 + k[0] + k[1]) : mm / 2;
  return [{ along: 0, side: 0, r: R }, ...(k ? [{ along: R * k[0] * .54, side: R * k[0] * .84, r: R * k[1] }] : [])];
}

/* ---------- AVMs ---------- */
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export function spetzler({ cm, eloquent, deep }) {
  const size = cm < 3 ? 1 : cm <= 6 ? 2 : 3, parts = [['Size', size], ['Eloquent site', eloquent ? 1 : 0], ['Deep drainage', deep ? 1 : 0]], grade = size + parts[1][1] + parts[2][1];
  return { grade, roman: ROMAN[grade], parts, cls: grade < 3 ? 'A' : grade === 3 ? 'B' : 'C' };
}
// Lowest and highest grade when eloquence or drainage is not known (null)
export function gradeRange({ cm, eloquent, deep }) {
  const at = v => spetzler({ cm, eloquent: eloquent ?? v, deep: deep ?? v }), lo = at(0), hi = at(1), join = (a, b, w) => a === b ? `${a}` : `${a} ${w} ${b}`;
  return { lo, hi, known: lo.grade === hi.grade, roman: join(lo.roman, hi.roman, 'to'), cls: join(lo.cls, hi.cls, hi.cls === 'C' && lo.cls === 'A' ? 'to' : 'or'), parts: lo.parts.map(([n, k], i) => [n, k, hi.parts[i][1]]) };
}
// Chance of at least one bleed at a constant rate per 100 person-years
export const over = (rate, years) => 100 * (1 - Math.exp(-rate / 100 * years));
// First bleeds from AVMs that had not bled: MARS 2025 (3,030 people). Percent a year with 95% CI.
export const RATES = {
  first: [{ n: 'MARS, 2025', v: 1.4, lo: 1.2, hi: 1.64, person: true, t: '3,030 people, 159 first bleeds in 11,339 person-years' }, { n: 'Kim, 2014', v: 1.3, lo: 1, hi: 1.7, t: 'four cohorts pooled' }, { n: 'Gross and Du, 2013', v: 2.2, lo: 1.7, hi: 2.7, t: 'nine older studies pooled' }],
  again: [{ n: 'Kim, 2014', v: 4.8, lo: 3.9, hi: 5.9, t: 'four cohorts pooled' }, { n: 'Gross and Du, 2013', v: 4.5, lo: 3.7, hi: 5.5, t: 'nine older studies pooled' }]
};
export const marsFactors = ({ deepSite, cerebellum, aneurysm }) => [{ n: 'Deep in the brain, or in the cerebellum', hr: '1.9 times (1.2 to 3.0)', on: deepSite || cerebellum }, { n: 'An arterial aneurysm with it', hr: '1.7 times (1.1 to 2.6)', on: aneurysm }, { n: 'Age 60 or older, against under 20', hr: '2.0 times (1.1 to 3.6)' }];
// Pooled hazard ratios for ruptured and unruptured AVMs together, Gross and Du 2013
export function avmFactors({ bled, deepSite, drain, aneurysm }) {
  return [{ id: 'bled', n: 'It has bled before', hr: 3.2, on: bled }, { id: 'site', n: 'Deep in the brain', hr: 2.4, on: deepSite }, { id: 'drain', n: 'Drains only through deep veins', hr: 2.4, on: drain === 'deep' }, { id: 'an', n: 'An aneurysm with it', hr: 1.8, on: aneurysm }];
}
