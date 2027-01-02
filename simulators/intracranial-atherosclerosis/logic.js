// The model behind the plaque lab. No page and no 3D here, so that the tests can run it.
// Angles are in degrees around the artery. 0 faces the brain: dorsal for the basilar artery, superior for the middle cerebral artery.
const rad = d => d * Math.PI / 180, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const turn = d => { d = ((d + 180) % 360 + 360) % 360 - 180; return d; }; // -180 up to 180

/** s is the distance along the artery in mm. a is the angle of the mouth. */
const bas = () => {
  const out = [], add = (kind, s, a, level) => { for (const side of ['right', 'left']) out.push({ id: `${kind[0]}${level}${side[0]}`, kind, side, level, s, a: side === 'left' ? a : -a }); };
  [4, 9.5, 15, 20.5, 26].forEach((s, i) => add('paramedian', s, 20, i));
  [[10, 1], [20, 3]].forEach(([s, l]) => add('short', s, 55, l));
  [[12.5, 1], [22.5, 3]].forEach(([s, l]) => add('lateral', s, 88, l));
  return out;
};
const mca = [[4, 12], [6.2, 34], [8.4, 18], [11, 36], [13.4, 20], [16, 32]].map(([s, a], i) => ({ id: `l${i}`, kind: i < 3 ? 'medial' : 'lateral', side: 'left', level: i, s, a }));

export const SITES = {
  basilar: { name: 'Basilar artery', length: 30, r: 1.6, walls: ['dorsal', 'left lateral', 'ventral', 'right lateral'], branches: bas(), ends: ['Vertebral arteries', 'Top of the basilar'], far: 'the cerebellum, the thalamus and the occipital lobes' },
  mca: { name: 'Left middle cerebral artery (M1)', length: 20, r: 1.4, walls: ['superior', 'dorsal', 'inferior', 'ventral'], branches: mca, ends: ['Carotid end', 'Division'], far: 'the cortex of the left middle cerebral artery' },
};
export const START = { site: 'basilar', where: 'parent', angle: 180, pos: 15, len: 12, arc: 'side', narrow: 10, torn: false, weak: false, vary: 0 };

/** The same artery in another person: the mouths move a little. Seeds 1, 2, 3 ... Seed 0 is the drawing's own. */
export function branches(site, vary = 0) {
  if (!vary) return SITES[site].branches;
  let x = vary * 7919 + 17; const rnd = () => { x = (x * 16807) % 2147483647; return x / 2147483647 - .5; };
  const L = SITES[site].length;
  return SITES[site].branches.map(b => ({ ...b, s: clamp(b.s + rnd() * 3.4, 1.5, L - 2), a: turn(b.a + rnd() * (b.kind === 'paramedian' ? 22 : 34)) }));
}
export const wallOf = (site, a) => SITES[site].walls[Math.round(((a % 360) + 360) % 360 / 90) % 4];

// The side of the channel that the plaque forms: how round it is, 0 flat and 1 as round as the wall
const ROUND = { narrow: .05, side: .6 };
/** Where that side meets the wall, in degrees from the middle of the plaque, for a narrowing n from 0 to 1. */
const edge = (arc, n) => { const k = ROUND[arc], c = 1 - 2 * n - k; return Math.acos(clamp(c >= 0 ? c / (1 - k) : c / (1 + k), -1)) * 180 / Math.PI; };
/** Half of the plaque's width in degrees. A tighter plaque needs a wider foot, or the channel would stay open beside it. */
export const half = q => q.arc === 'round' ? 180 : Math.max(q.arc === 'narrow' ? 62 + q.narrow * .25 : 100 + q.narrow * .3, Math.min(178, edge(q.arc, q.narrow / 100) + 4));
const along = (q, s) => smooth((q.len / 2 + .6 - Math.abs(s - q.pos)) / Math.min(2.2, q.len / 3));
/** How much plaque lies at a point of the wall: 0 none, 1 the thickest part. */
export function cover(q, s, a) {
  if (q.where !== 'parent') return 0;
  const l = along(q, s); if (!l) return 0;
  if (q.arc === 'round') return l;
  const d = Math.abs(turn(a - q.angle)), h = half(q); return d >= h ? 0 : l * Math.cos(d / h * Math.PI / 2) ** 2;
}
export const SHUT = .7, TOUCH = .2;

// surfaces in units of the healthy inner radius, [toward angle 0, toward angle 90]
/** The channel. Seen from the side that shows the plaque best, its width is the healthy width less q.narrow percent. */
export function lumenAt(q, s, a) {
  const c = Math.cos(rad(a)), z = Math.sin(rad(a)), n = q.where === 'parent' ? q.narrow / 100 * along(q, s) : 0; if (!n) return [c, z];
  if (q.arc === 'round') return [c * (1 - n), z * (1 - n)];
  const d = turn(a - q.angle), e = edge(q.arc, n); if (Math.abs(d) >= e) return [c, z];
  const y = Math.sin(rad(e)) * Math.sin(d / e * Math.PI / 2), x = 1 - 2 * n - ROUND[q.arc] * (1 - Math.sqrt(1 - y * y)), C = Math.cos(rad(q.angle)), Z = Math.sin(rad(q.angle)); // x points at the plaque
  return [x * C - y * Z, x * Z + y * C];
}
/** Plaque between a mouth and the channel, along the plaque's axis, in healthy radii. */
const gap = (q, s, a) => { const n = q.narrow / 100 * along(q, s); if (!n || q.arc === 'round') return n; const d = turn(a - q.angle), y = Math.sin(rad(d)); return Math.abs(d) < edge(q.arc, n) ? Math.cos(rad(d)) - (1 - 2 * n - ROUND[q.arc] * (1 - Math.sqrt(1 - y * y))) : 0; };
/** The old inner edge of the wall. It bulges outward under a plaque, so a plaque can sit there with an open channel. */
export const footAt = (q, s, a) => 1 + (q.arc === 'round' ? .28 : .42) * cover(q, s, a);

/** Thickness of the wall outside footAt, in healthy radii. */
export const WALL = .2;
/** The cut through the middle of the plaque, next to the same artery without disease: areas of the whole artery and of its channel, 1 when healthy. */
export function growth(q) {
  const area = f => { let s = 0, p = f(0); for (let a = 1; a <= 360; a++) { const n = f(a); s += p[0] * n[1] - p[1] * n[0]; p = n; } return s / 2; }, ring = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  return { whole: area(a => ring(footAt(q, q.pos, a) + WALL, a)) / area(a => ring(1 + WALL, a)), channel: area(a => lumenAt(q, q.pos, a)) / area(a => ring(1, a)) };
}

const near = (list, q) => list.map(b => [Math.hypot((b.s - q.pos) / 3, turn(b.a - q.angle) / 30), b]).sort((x, y) => x[0] - y[0])[0][1];

export function outcome(q) {
  const site = SITES[q.site], list = branches(q.site, q.vary), st = {};
  let mark = null;
  if (q.where === 'parent') for (const b of list) {
    const w = cover(q, b.s, b.a); st[b.id] = w >= SHUT || (q.torn && w >= TOUCH) ? 'shut' : w >= TOUCH || gap(q, b.s, b.a) > .1 ? 'risk' : 'open';
  } else { mark = near(list, q); for (const b of list) st[b.id] = b === mark ? (q.where === 'mouth' ? 'shut' : 'deep') : 'open'; }
  const shut = list.filter(b => st[b.id] === 'shut'), risk = list.filter(b => st[b.id] === 'risk'), deep = list.filter(b => st[b.id] === 'deep');
  const emboli = q.where === 'parent' && q.torn, low = q.where === 'parent' && q.narrow >= 70 && q.weak;
  const signs = [];
  if (shut.length) signs.push(q.where === 'mouth' ? 'mouth' : 'ostial'); if (deep.length) signs.push('deep'); if (emboli) signs.push('emboli'); if (low) signs.push('low');
  return { site, list, st, shut, risk, deep, emboli, low, ways: signs, mark,
    angiogram: q.where !== 'parent' || q.narrow < 15 ? 'normal' : q.narrow < 50 ? 'mild' : q.narrow < 70 ? 'moderate' : 'severe' };
}
export const sidesOf = list => [...new Set(list.map(b => b.side))];

const LEVEL = ['lowest pons', 'lower pons', 'middle pons', 'upper pons', 'top of the pons'];
export const nameOf = b => b.kind === 'paramedian' ? `${b.side} paramedian branch, ${LEVEL[b.level]}` : b.kind === 'short' ? `${b.side} short circumferential branch, ${LEVEL[b.level]}` : b.kind === 'lateral' && b.id[0] === 'l' && /\d$/.test(b.id) ? 'lateral lenticulostriate artery' : b.kind === 'medial' ? 'medial lenticulostriate artery' : `${b.side} lateral pontine branch, ${LEVEL[b.level]}`;

/** Practice: does the plaque that was set cause the target and nothing more? */
export const TASKS = [
  { id: 'place-paramedian', site: 'basilar', start: { angle: 180, pos: 8, narrow: 60 }, title: 'One side of the midline',
    ask: 'The scan shows an infarct in the right upper pons, next to the midline. It reaches the front surface. The angiogram looks normal. Set the plaque.',
    want: { shut: b => b.kind === 'paramedian' && b.side === 'right' && b.level === 3, only: b => b.kind === 'paramedian' && b.side === 'right', angiogram: ['normal'], not: ['emboli', 'low'] },
    show: { angle: -28, pos: 20.5, len: 7, arc: 'narrow', narrow: 5 }, why: 'The mouths of the paramedian branches lie on the dorsal wall, a little to each side of the midline. The plaque has to be dorsal and slightly to the right. It can grow outward, so the channel stays open and the angiogram looks normal.' },
  { id: 'place-lateral', site: 'basilar', start: { angle: 0, pos: 15, narrow: 20 }, title: 'Away from the midline',
    ask: 'The infarct is in the left side of the lower pons, away from the midline. Tissue next to the midline is spared on both sides. Set the plaque.',
    want: { shut: b => b.kind !== 'paramedian' && b.side === 'left' && b.level === 1, only: b => b.kind !== 'paramedian' && b.side === 'left', not: ['emboli', 'low'] },
    show: { angle: 80, pos: 12, len: 8, arc: 'narrow', narrow: 20 }, why: 'The branches to the side of the pons leave from the side walls of the basilar artery. A plaque on the left wall closes them and leaves the paramedian branches open.' },
  { id: 'place-tall', site: 'mca', start: { angle: 180, pos: 6, narrow: 65 }, title: 'A tall infarct above an open artery',
    ask: 'An infarct runs from the base of the brain up through the left putamen, over several slices. The angiogram looks normal. Close at least one lateral lenticulostriate artery at its mouth.',
    want: { shut: b => b.kind === 'lateral', only: b => true, angiogram: ['normal'], not: ['emboli', 'low'] },
    show: { angle: 28, pos: 13.4, len: 5, arc: 'narrow', narrow: 5 }, why: 'The lenticulostriate arteries leave from the upper and back side of M1. A plaque there can close a mouth without narrowing the artery. The infarct is tall because the branch is closed at its start.' },
  { id: 'place-border', site: 'mca', start: { angle: 25, pos: 10, narrow: 30 }, title: 'Only the border zone',
    ask: 'The scan shows a chain of small infarcts in the left border zone. The basal ganglia are spared. The plaque surface is smooth. Set the plaque and the collaterals.',
    want: { shut: null, only: b => false, need: ['low'], not: ['emboli'] },
    show: { angle: 200, pos: 10, len: 8, arc: 'narrow', narrow: 80, weak: true, torn: false }, why: 'Low flow needs two things here: a severe stenosis and weak collaterals. The plaque sits on the lower wall, away from the mouths, so the basal ganglia are spared.' },
  { id: 'place-emboli', site: 'mca', start: { angle: 20, pos: 10, narrow: 40 }, title: 'Scattered in the cortex',
    ask: 'Small infarcts are scattered in the cortex of the left middle cerebral artery. The basal ganglia and the border zone are spared. Set the plaque.',
    want: { shut: null, only: b => false, need: ['emboli'], not: ['low'] },
    show: { angle: 200, pos: 11, len: 8, arc: 'narrow', narrow: 50, torn: true }, why: 'Clot from a torn plaque surface travels downstream and lodges in branches in the cortex. On the lower wall the plaque does not touch the lenticulostriate mouths.' },
  { id: 'place-deep', site: 'basilar', start: { angle: 0, pos: 15, narrow: 40 }, title: 'Small and deep',
    ask: 'The infarct is small, deep in the left middle pons, and does not reach the surface. The wall of the basilar artery is clean. Choose where the disease is, and move the marker to the right branch.',
    want: { deep: b => b.kind === 'paramedian' && b.side === 'left' && b.level === 2, where: 'deep' },
    show: { where: 'deep', angle: 20, pos: 15 }, why: 'Disease deep inside one small branch closes only its last part. That is the pattern of small vessel disease. The parent artery and the mouth of the branch are clean.' },
];
export function check(task, q) {
  const o = outcome(q), w = task.want, miss = [];
  if (w.where && q.where !== w.where) miss.push('where');
  if (w.deep && !o.deep.some(w.deep)) miss.push('branch');
  if (w.shut && !o.shut.some(w.shut)) miss.push('branch');
  if (w.only && o.shut.some(b => !w.only(b))) miss.push('extra');
  if (w.angiogram && !w.angiogram.includes(o.angiogram)) miss.push('angiogram');
  for (const n of w.need || []) if (!o.ways.includes(n)) miss.push(n);
  for (const n of w.not || []) if (o.ways.includes(n)) miss.push('no-' + n);
  return { ok: !miss.length, miss, o };
}
