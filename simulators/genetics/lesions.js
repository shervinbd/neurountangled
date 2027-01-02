/* Lesions drawn into the MRI stack, per disease.
   x, y: pixels from the slice center (0.67 mm each); x < 0 is image left = patient right; y < 0 is anterior.
   s: slice index, 0 (medulla) to 39 (vertex), 3 mm apart. r: radius in pixels; rs: half-height in slices for white matter regions.
   from/to: first and last disease step. swi: skip on T2. cvm: contrast only. age 'acute': day-old blood; other hematomas are subacute. pv: reach of periventricular change in mm at each step. */
const two = l => [{ ...l }, { ...l, x: -l.x }];
const wm = (x, y, s, rx, ry, rs, from, o) => two({ t: 'wmh', x, y, s, rx, ry, rs, from, ...o });
const L1 = (t, r, o) => (x, y, s, from, p) => ({ t, x, y, s, r, from, ...o, ...p });
const lac = L1('lac', 3.6), mb = L1('mb', 2.3);
const LESIONS = {
  cadasil: [
    { t: 'pv', mm: [0, 1.5, 4, 6, 8, 11], from: 1 },
    ...wm(54, -38, 8.5, 22, 22, 3.4, 1, { uf: 1 }), ...wm(56, -20, 11, 13, 22, 2.4, 3, { uf: 1 }),
    ...wm(53, -26, 18, 4.5, 28, 4, 2, { ec: 1 }), ...wm(30, -72, 19, 13, 15, 3.5, 2), ...wm(42, 52, 19, 12, 30, 4, 2),
    ...wm(36, -28, 26, 15, 26, 4, 2), ...wm(36, 26, 26, 15, 28, 4, 2), ...wm(36, -4, 28, 19, 62, 4.5, 4),
    ...[[38, -34, 25], [-42, -12, 26], [44, 12, 27], [-34, 36, 26], [30, 40, 25], [-36, -48, 26]].map(([x, y, s], i) => ({ t: 'wmh', x, y, s, rx: 5 + i % 3, ry: 7 - i % 2, rs: 1.1, from: 1, to: 1 })), { t: 'wmh', x: 0, y: 14, s: 9, rx: 12, ry: 7, rs: 1.6, from: 4 },
    lac(-15, -2, 19, 3), lac(43, -24, 19, 4), lac(12, 6, 20, 4), lac(34, -34, 24, 4, { r: 3.2 }), lac(-36, 14, 26, 4), lac(-44, -14, 18, 4, { r: 3.1 }), lac(40, 20, 27, 5), lac(-32, -40, 25, 5), lac(7, 12, 9, 5, { r: 3 }),
    { t: 'acute', x: -38, y: -4, s: 25, r: 6, from: 3, to: 3 }, lac(-38, -4, 25, 4, { r: 4 }),
    mb(17, 4, 19, 3), mb(-19, 9, 18, 4), mb(-45, -18, 19, 4), mb(9, -4, 20, 4), mb(-6, 16, 10, 4), mb(47, -10, 18, 5), mb(-46, 70, 7, 5), mb(64, 40, 24, 5), mb(-12, -8, 21, 5)],
  carasil: [
    { t: 'pv', mm: [0, 9, 13, 17], from: 1 },
    ...wm(54, -36, 8.5, 24, 24, 3.6, 1, { uf: 1 }), ...wm(56, -18, 11, 15, 26, 3, 2, { uf: 1 }),
    ...wm(53, -26, 18, 5, 30, 4.5, 1, { ec: 1 }), ...wm(34, -70, 19, 22, 24, 5, 1), ...wm(44, 54, 19, 20, 42, 5, 1), ...wm(40, -4, 26, 28, 82, 6, 1), ...wm(32, -4, 31, 16, 60, 3.5, 2),
    { t: 'wmh', x: 0, y: 22, s: 7.5, rx: 27, ry: 6, rs: 2, from: 3, uf: 1 }, ...wm(30, 40, 6.5, 13, 16, 2.4, 3, { uf: 1 }),
    lac(15, 2, 19, 2), lac(-44, -28, 19, 2), lac(-14, -5, 20, 3), lac(38, -20, 25, 2), lac(-37, 20, 26, 3), mb(-18, 8, 18, 2), mb(46, -14, 18, 2), mb(34, 70, 6, 3)],
  htra1: [
    { t: 'pv', mm: [0, 4, 7], from: 1 }, ...wm(36, -20, 26, 15, 34, 4, 1), ...wm(42, 54, 19, 12, 28, 4, 1), ...wm(54, -36, 8.5, 9, 9, 1.6, 2, { uf: 1 }),
    lac(-15, 0, 19, 1), lac(41, -22, 20, 1), lac(-36, 12, 26, 2), lac(34, -30, 25, 2, { r: 3.1 }), mb(16, 6, 19, 1), mb(-19, 10, 18, 2), mb(-60, 58, 20, 2)],
  moyamoya: [
    ...two({ t: 'ivy', x: 72, y: -8, s: 27, r: 74, rs: 9, from: 2 }),
    ...two({ t: 'net', x: 33, y: -20, s: 16.5, r: 19, rs: 2.8, from: 2, to: 4 }),
    { t: 'old', x: -48, y: -58, s: 25, r: 11, rs: 2.4, from: 3 }, lac(-33, -22, 26, 3), lac(-36, -2, 27, 3, { r: 3.2 }), lac(-34, 18, 26, 4),
    { t: 'acute', x: 36, y: -34, s: 26, r: 7, sy: 2.2, rs: 2, from: 3, to: 4 }, { t: 'old', x: 58, y: 52, s: 26, r: 13, rs: 2.6, from: 5 },
    { t: 'ich', x: 17, y: 5, s: 19, r: 11, from: 5 }],
  ccm: [
    { t: 'cav', x: 42, y: -78, s: 19, r: 9, from: 0 }, { t: 'cav', x: -52, y: 34, s: 26, r: 7.5, from: 1 }, { t: 'cav', x: 7, y: 12, s: 9, r: 6.5, from: 1, to: 1 }, { t: 'ich', x: 7, y: 12, s: 9, r: 10, from: 2, to: 2 }, { t: 'cav', x: 7, y: 12, s: 9, r: 8, from: 3 },
    ...[[-34, 84, 19], [13, 2, 19], [-78, 26, 18], [30, -66, 26], [62, -8, 27], [-60, -8, 9], [46, 70, 6], [-34, -34, 25]].map(p => mb(...p, 1, { r: 3, swi: 1 })),
    ...[[-44, -76, 18, 3], [66, 50, 19, 3.6], [46, -20, 18, 4], [-26, -66, 21, 3], [-22, 66, 26, 3.6], [44, 40, 28, 4], [-66, -20, 27, 3], [64, 10, 10, 3.6], [-34, 82, 5, 4], [-22, -84, 15, 3], [22, 22, 30, 3.6], [80, 0, 20, 4], [-50, 10, 31, 3.4], [38, -40, 32, 3], [14, 88, 23, 3], [-70, 40, 14, 3.6]].map(([x, y, s, r]) => mb(x, y, s, 3, { r, swi: 1 })),
    { t: 'cav', x: 46, y: -44, s: 29, r: 8, from: 3 }, { t: 'cav', x: -56, y: 54, s: 15, r: 7, from: 3 }],
  col4: [
    { t: 'pv', mm: [4, 8, 9, 9], from: 0 }, ...wm(42, 54, 19, 13, 32, 4, 0), ...wm(36, 10, 26, 15, 46, 4, 0), ...wm(30, -70, 19, 13, 14, 3, 1),
    lac(13, 0, 19, 1), lac(-35, -14, 25, 1), mb(-17, 6, 18, 1), mb(45, -20, 18, 1, { to: 2 }), mb(-7, 12, 9, 1), mb(-40, 64, 6, 1),
    { t: 'ich', x: -44, y: -20, s: 19, r: 15, sy: 1.45, rs: 4, from: 2, to: 2 }, { t: 'por', x: 47, y: -8, s: 21.5, r: 25, sy: 1.35, rs: 6.5, from: 3 }],
  hht: [
    { t: 'nod', x: -52, y: -36, s: 26, r: 4, from: 1, to: 2, cvm: 1 }, { t: 'nidus', x: 60, y: 26, s: 26, r: 17, rs: 3.6, from: 2, to: 2 },
    { t: 'tube', pts: [[50, 34, 26], [36, 44, 27], [20, 52, 29], [8, 60, 32]], r: 3.6, from: 2, to: 2 },
    { t: 'acute', x: 66, y: -8, s: 27, r: 14, rs: 2.6, ctx: 1, from: 3 }, { t: 'acute', x: -70, y: 48, s: 21, r: 11, rs: 2, ctx: 1, from: 3 }, { t: 'acute', x: -42, y: 76, s: 5, r: 13, rs: 2, from: 3 }],
  fabry: [
    { t: 'tube', pts: [[0, 2, 4], [2, -3, 7], [1, -5, 9], [0, -7, 11]], r: 2.8, cis: 1, from: 1, to: 1 },
    { t: 'tube', pts: [[-2, 2, 4], [7, -1, 7], [6, -4, 9], [1, -8, 12]], r: 4.6, cis: 1, from: 2, to: 2 },
    { t: 'tube', pts: [[-6, 2, 4], [13, 2, 7], [11, -1, 9], [3, -8, 12]], r: 6.8, cis: 1, from: 3 },
    ...[[-40, -30, 26], [34, 6, 27], [-32, 32, 26], [42, 34, 25], [34, -68, 20], [-44, 52, 20], [38, -34, 28]].map(([x, y, s]) => ({ t: 'wmh', x, y, s, rx: 5.5, ry: 6, rs: 1.1, from: 1 })),
    { t: 'pv', mm: [0, 1, 2.5, 7], from: 1 }, ...wm(36, 0, 26, 15, 46, 4, 3), ...wm(42, 54, 19, 11, 26, 3.5, 3),
    { t: 'acute', x: -44, y: 74, s: 5, r: 17, rs: 3, from: 2, to: 2 }, { t: 'old', x: -46, y: 76, s: 5, r: 13, rs: 2.4, from: 3 }, lac(13, -2, 19, 2),
    ...two({ t: 't1b', x: 17, y: 13, s: 18.5, r: 7, sy: 1.1, rs: 1.6, from: 3 })],
  rvcl: [
    ...[[36, -18, 26], [-40, 22, 26], [44, 32, 25], [-32, -44, 27], [44, 56, 19], [-36, -70, 20], [38, -40, 24]].map(([x, y, s]) => ({ t: 'nod', x, y, s, r: 3.4, from: 1 })),
    { t: 'mass', x: -42, y: -24, s: 26, r: 14, rs: 3.4, ed: 24, from: 2 }, { t: 'mass', x: 44, y: 58, s: 20, r: 10, rs: 2.6, ed: 18, from: 3 },
    { t: 'ca', x: 34, y: 4, s: 26, r: 4, from: 2 }, { t: 'ca', x: 40, y: 14, s: 26, r: 3, from: 2 }, { t: 'ca', x: -34, y: -66, s: 19, r: 3.6, from: 3 }, { t: 'pv', mm: [0, 1, 2, 6], from: 1 }, ...wm(36, 20, 26, 12, 34, 3.5, 3)],
  dcaa: [
    { t: 'pv', mm: [1, 5, 6, 8], from: 0 }, ...wm(42, 60, 19, 13, 30, 4, 1), ...wm(36, 26, 26, 15, 38, 4, 1),
    ...[[-62, 72, 18], [44, 96, 19], [80, 44, 18], [-86, 22, 19], [-22, 104, 18], [68, 40, 26], [-74, 28, 26], [32, 82, 26], [-60, 60, 28], [54, 60, 30]].map(p => mb(...p, 1)),
    ...[[62, 80, 17], [-74, 54, 18], [88, 12, 19], [-46, 74, 26], [82, 4, 26], [-82, -6, 26], [80, 10, 11], [20, 92, 26], [-70, 40, 22], [70, 62, 21], [-40, -92, 20], [62, -60, 24]].map(p => mb(...p, 2)),
    { t: 'siderosis', x: 58, y: 60, s: 28, r: 32, rs: 5, from: 1 }, { t: 'siderosis', x: -62, y: 44, s: 28, r: 32, rs: 5, from: 3 },
    { t: 'ich', x: -44, y: 76, s: 18, r: 16, sy: 1.25, rs: 4.4, from: 2, to: 2 }, { t: 'slit', x: -46, y: 76, s: 18, r: 8, rot: 1.2, rs: 3, from: 3 }, { t: 'ich', x: 52, y: 44, s: 26, r: 16, sy: 1.25, rs: 4.2, from: 3 }],
  acta2: [
    { t: 'pv', mm: [6, 9, 12], from: 0 }, ...wm(36, 0, 26, 14, 48, 4, 0), ...wm(28, -66, 19, 12, 14, 3, 0), ...wm(42, 52, 19, 11, 28, 3.5, 1),
    lac(-34, -22, 26, 1), { t: 'acute', x: 38, y: 22, s: 26, r: 7, sy: 1.8, rs: 2, from: 1, to: 1 }, { t: 'old', x: -48, y: -58, s: 25, r: 11, rs: 2.4, from: 2 }, { t: 'old', x: 58, y: 50, s: 26, r: 13, rs: 2.6, from: 2 }]
};
/* Where each listed finding sits: [x, y, slice]. Angiogram findings keep their own positions. */
const SITES = {
  cadasil: [[-54, -38, 9], [53, -22, 18], [-15, -2, 19], [-38, -4, 25], [17, 4, 19]],
  carasil: [[-38, 4, 26], [54, -36, 9], [0, 22, 7], [15, 2, 19]],
  htra1: [[36, -10, 26], [-15, 0, 19], [16, 6, 19], [54, -36, 9]],
  moyamoya: [, , [33, -20, 17], [-76, -10, 26], [36, -34, 26], [17, 5, 19]],
  ccm: [[42, -78, 19], [13, 2, 19], [7, 12, 9], [-52, 34, 26]],
  col4: [[47, -8, 21], [-44, -20, 19], [36, 16, 26], ,],
  hht: [, , [60, 26, 26], [-52, -36, 26], [66, -8, 27]],
  fabry: [[12, 1, 8], [-44, 74, 5], [17, 13, 18], [-40, -30, 26]],
  rvcl: [[-42, -24, 26], [-40, 2, 26], [34, 4, 26], [36, -18, 26]],
  dcaa: [[-44, 76, 18], [44, 96, 19], [66, 58, 28], [-46, 76, 18]],
  acta2: [, , , [34, 4, 25]]
};
/* Case scans: one list per patient, independent of the disease modules. `at` freezes a module's drawing at one step;
   everything the case text does not explain is left out. */
const at = (id, step, drop = () => false) => LESIONS[id].filter(l => Scan.onAt(l, step) && !drop(l)).map(l => ({ ...l, from: 0, to: undefined, ...(l.mm ? { mm: [l.mm[step]] } : {}) }));
const pvs = mm => ({ t: 'pv', mm: [mm], from: 0 });
const CASE_SCAN = {
  cadasil: { l: at('cadasil', 3).concat(lac(43, -24, 19, 0)) },
  moyamoya: { l: at('moyamoya', 3, l => ['acute', 'old', 'lac'].includes(l.t)), a: { fork: .1, mca: .5, aca: .4, smoke: 1, eca: .3 }, child: 1 },
  ccm: { l: at('ccm', 1) }, carasil: { l: at('carasil', 2) }, hht: { l: at('hht', 3) }, rvcl: { l: at('rvcl', 2) },
  col4: { l: LESIONS.col4.filter(l => l.t === 'por').map(l => ({ ...l, from: 0 })), child: 1 },
  acta2: { l: at('acta2', 1, l => l.t === 'acute'), a: { straight: 1, prox: 1.6, fork: .3, mca: .75, aca: .75, ls: .4 }, child: 1 },
  fabry: { l: at('fabry', 2), a: { basilar: 1.6, tort: 1.9 } },
  dcaa: { l: at('dcaa', 2).map(l => l.t === 'ich' ? { ...l, age: 'acute' } : l).concat([mb(-60, 74, 6, 0), mb(52, 82, 5, 0), mb(30, 92, 7, 0)]) },
  dada2: { l: [lac(-14, -2, 19, 0), lac(39, -26, 20, 0), lac(12, 5, 20, 0), lac(-6, 10, 10, 0, { r: 3 }), { t: 'acute', x: -40, y: -12, s: 24, r: 5, from: 0 }], child: 1 },
  hethtra1: { l: [pvs(6), ...wm(36, -20, 26, 15, 34, 4, 0), ...wm(42, 54, 19, 12, 28, 4, 0), ...wm(54, -36, 8.5, 9, 9, 1.6, 0, { uf: 1 }), lac(-15, 0, 19, 0), lac(41, -22, 20, 0), lac(-36, 12, 26, 0), lac(34, -30, 25, 0, { r: 3.1 }), mb(16, 6, 19, 0), mb(-60, 58, 20, 0)] },
  htn: { l: [pvs(5), ...wm(36, 4, 26, 12, 26, 3, 0), lac(-15, 2, 19, 0), lac(42, -22, 19, 0), lac(5, 12, 8, 0, { r: 3 }), mb(17, 6, 19, 0), mb(-20, 10, 18, 0), mb(12, -2, 20, 0), mb(-45, -16, 19, 0), mb(46, -10, 18, 0), mb(48, -24, 18, 0), mb(-6, 15, 8, 0), mb(6, 18, 9, 0), mb(-28, 66, 6, 0)] },
  none: { l: [] }
};
for (const d of DISEASES) { d.lesions = LESIONS[d.id]; d.finds.forEach((f, i) => { const p = SITES[d.id][i]; if (p) [f.x, f.y, f.s] = p; }); }
for (const c of CASES) { const k = CASE_SCAN[c.scan]; c.dis = { steps: [0], lesions: k.l, angio: () => k.a || {} }; c.child = !!k.child; }
