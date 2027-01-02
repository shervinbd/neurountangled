// The lesion model: where language functions sit in this brain (mm, left is negative x), and what is lost when they are hit.
export const NODES = {
  F1: { n: 'Inferior frontal gyrus', s: 'Broca’s area', p: [-48, 18, 12], lab: [-52, 20, 14] },
  F2: { n: 'Lower precentral gyrus', p: [-46, 2, 22], lab: [-52, 0, 34] },
  I: { n: 'Insula', p: [-38, 4, 6] },
  D1: { n: 'Supplementary motor area', p: [-9, 12, 50], lab: [-10, 10, 62] },
  D2: { n: 'Frontal border zone', p: [-30, 30, 34], lab: [-34, 32, 42] },
  P: { n: 'Posterior superior temporal gyrus', s: 'Wernicke’s area', p: [-57, -40, 12], lab: [-62, -38, 10] },
  S: { n: 'Supramarginal gyrus', p: [-53, -36, 30], lab: [-58, -38, 32] },
  T: { n: 'Temporo-occipital border zone', p: [-54, -57, -8], lab: [-58, -58, -8] },
  A: { n: 'Angular gyrus', p: [-43, -65, 33], lab: [-46, -64, 36] },
};
const TMA = [[-10, 14, 50, 11, 24, 18], [-28, 30, 35, 12, 16, 15]], TSA = [[-53, -58, -8, 14, 15, 12], [-42, -66, 33, 14, 15, 14], [-36, -70, 12, 11, 13, 16]];
export const LESIONS = {
  broca: [[-47, 17, 13, 15, 18, 17], [-44, 1, 22, 14, 15, 17], [-38, 4, 7, 10, 18, 12]],
  wernicke: [[-56, -40, 10, 15, 20, 13], [-52, -55, 10, 15, 13, 14]],
  conduction: [[-52, -36, 32, 14, 14, 12], [-43, -36, 23, 10, 10, 8]],
  global: [[-46, 4, 14, 26, 32, 27], [-48, -36, 14, 24, 32, 28], [-30, -8, 14, 13, 28, 17]],
  tma: TMA, tsa: TSA, mixed: [...TMA, ...TSA], anomic: [[-54, -36, -14, 12, 15, 9]],
};
export const VIEW = { tma: 'inner' }; // where the default left view hides the lesion
// The artery behind each lesion. at: [branch, how far along it the clot sits]. low: branch ends that starve when flow is low.
const BACK = ['ang', 'toc', 'pit', 'poc'], FRONT = ['pre', 'aif', 'sma'];
export const BLOCK = {
  broca: { at: ['sup', .1], t: 'superior division, left MCA', d: 'Superior division of the left middle cerebral artery.' },
  wernicke: { at: ['inf', .12], t: 'inferior division, left MCA', d: 'Inferior division of the left middle cerebral artery.' },
  conduction: { at: ['ppa', .12], t: 'posterior parietal branch, left MCA', d: 'Posterior parietal branch of the left middle cerebral artery.' },
  global: { at: ['m1', .3], t: 'M1 trunk, left MCA', d: 'Trunk (M1) of the left middle cerebral artery. A blocked left internal carotid artery can do the same.' },
  tma: { at: ['a2', .3], t: 'A2, left ACA', d: 'Left anterior cerebral artery, in its A2 part. A border zone stroke can look the same with no blocked artery.' },
  tsa: { low: BACK, t: 'low flow, no clot', d: 'Often none. The picture shows a border zone stroke: blood flow drops and the far ends of the middle and posterior cerebral branches fail first. A blocked branch of the posterior cerebral artery is another cause.' },
  mixed: { at: ['ica', .06], narrow: true, low: [...BACK, ...FRONT], t: 'left internal carotid', d: 'In the example shown, a severely narrowed left internal carotid artery with low blood pressure. The far ends of its branches fail, in front and behind.' },
  anomic: { at: ['pte', .12], t: 'posterior temporal branch, left MCA', d: 'For the example shown, the posterior temporal branch of the left middle cerebral artery. Many other branches can cause it.' },
};
const wob = (x, y, z) => .5 * Math.sin(x * .31 + y * .17) * Math.cos(z * .27 - x * .11) + .5 * Math.sin(y * .23 + z * .19 + 1.7);
export const below = (x, y, z) => y < -36 && z < -10 - Math.abs(x) * .36 - Math.max(0, -y - 55) * .3; // cerebellum and brainstem
export function inside(L, x, y, z) { // 0 to 1 with a soft, uneven edge; a lesion does not cross the midline or, when placed by hand, the tentorium
  let m = 0; for (const [a, b, c, r, s, t, low] of L) { if (a * x < 0 || low !== undefined && low !== below(x, y, z)) continue; const d = Math.sqrt(((x - a) / r) ** 2 + ((y - b) / s) ** 2 + ((z - c) / t) ** 2); if (d < 1.4) m = Math.max(m, 1 / (1 + Math.exp((d - 1 + .1 * wob(x, y, z)) / .045))); } return m;
}
export function hits(L) { const o = {}; for (const k in NODES) { const [x, y, z] = NODES[k].p; let s = 0, n = 0; for (const i of [-6, 0, 6]) for (const j of [-6, 0, 6]) for (const l of [-6, 0, 6]) { s += inside(L, x + i, y + j, z + l); n++; } o[k] = s / n; } return o; }
export function deficits(L) { const h = hits(L), out = (h.F1 + h.F2 + h.I) / 3 > .5, init = (h.D1 + h.D2) / 2 > .45, comp = h.P > .5 || (h.T + h.A) / 2 > .5; const o = { h, fluent: !(out || init), comp: !comp, rep: !(out || h.P > .5 || h.S > .5) }, top = Math.max(...Object.values(h));
  o.name = o.fluent && o.comp && o.rep && top < .5; o.any = !o.name; o.touch = o.name && top > .12; return o; } // name: naming is spared. touch: a language area is grazed, too little to call aphasia
export const byFeatures = (fluent, comp, rep) => fluent ? comp ? rep ? 'anomic' : 'conduction' : rep ? 'tsa' : 'wernicke' : comp ? rep ? 'tma' : 'broca' : rep ? 'mixed' : 'global';
export const FEAT = { broca: [0, 1, 0], wernicke: [1, 0, 0], conduction: [1, 1, 0], global: [0, 0, 0], tma: [0, 1, 1], tsa: [1, 0, 1], mixed: [0, 0, 1], anomic: [1, 1, 1] };
// Western Aphasia Battery cut-offs: fluency, comprehension, repetition, each 0 to 10
export const byWab = (f, c, r) => f < 5 ? c < 4 ? r < 5 ? 'global' : 'mixed' : r < 8 ? 'broca' : 'tma' : c < 7 ? r < 8 ? 'wernicke' : 'tsa' : r < 7 ? 'conduction' : 'anomic';
export const reach = (L, p) => Math.min(...L.map(([a, b, c, r, s, t]) => { const k = Math.hypot((p[0] - a) / r, (p[1] - b) / s, (p[2] - c) / t); return k <= 1 ? 0 : (1 - 1 / k) * Math.hypot(p[0] - a, p[1] - b, p[2] - c); })); // mm from a point to the lesion edge

// ---- arteries: V is the list in mri/vessels.json, each with a parent a and the point k on it where it starts
const DEEP = new Set(['ica', 'm1', 'sup', 'inf', 'a1', 'a2', 'bas', 'p1']);
export function downstream(V, i, k) { const o = new Map([[i, k]]); for (let j = i + 1; j < V.length; j++) if (o.has(V[j].a) && V[j].k >= o.get(V[j].a)) o.set(j, 0); return o; } // branch -> first point without flow
export function flow(V, B, side = -1) { // what one entry of BLOCK does to the tree
  const i = B.at ? V.findIndex(b => b.id === B.at[0] && b.s === side) : -1, k = i < 0 ? 0 : Math.round(B.at[1] * (V[i].p.length / 3 - 1)), dry = i < 0 || B.narrow ? new Map() : downstream(V, i, k); for (const id of B.low || []) { const j = V.findIndex(b => b.id === id && b.s === side); dry.set(j, Math.round(V[j].p.length / 3 * .62)); } return { i, k, dry, narrow: !!B.narrow };
}
export function supply(V, L) { // the single blockage whose dry branches best match a stroke placed by hand
  const [a, b, c, r] = L[0], R = r + 5, hit = V.map(v => { const o = []; if (!DEEP.has(v.id)) for (let q = 0; q < v.p.length / 3; q++) o.push(Math.hypot(v.p[q * 3] / 10 - a, v.p[q * 3 + 1] / 10 - b, v.p[q * 3 + 2] / 10 - c) < R ? 1 : 0); return o; }), all = hit.flat().reduce((s, x) => s + x, 0); if (!all) return null;
  let best = { f: 0 }; for (let i = 0; i < V.length; i++) for (const u of [.12, .35, .55, .7]) { const k = Math.round(u * (V[i].p.length / 3 - 1)), d = downstream(V, i, k); let n = 0, g = 0; for (const [j, q] of d) for (let x = q; x < hit[j].length; x++) { n++; g += hit[j][x]; } const f = 2 * g / (n + all); if (f > best.f + 1e-9) best = { f, i, k, dry: d }; } return best;
}
