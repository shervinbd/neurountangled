/* Scoring rules, kept apart from the page so they can be tested. */
export const aspects = picks => 10 - new Set(picks).size;
export function gradeAspects(c, side, picks) {
  const truth = c.core || [], same = !truth.length || side === c.side;
  const hit = same ? picks.filter(r => truth.includes(r)) : [], extra = picks.filter(r => !hit.includes(r)), miss = truth.filter(r => !hit.includes(r));
  const yours = aspects(picks), right = 10 - truth.length;
  return { hit, extra, miss, yours, right, wrongSide: !same && picks.length > 0, pts: !miss.length && !extra.length ? 2 : same && Math.abs(yours - right) <= 1 && miss.length + extra.length <= 2 ? 1 : 0 };
}
/* Positions are in mm: x to the patient's right, y to the front, z up. Plain CT and perfusion: 28 slices of 5 mm. CTA: 56 slices, 2.5 mm apart. */
const cap = (v, n) => Math.max(0, Math.min(n, v));
export const slice = z => cap(Math.floor((z + 52) / 5), 27), sliceA = z => cap(Math.round((z + 50.75) / 2.5), 55);
export const toAxial = p => [416 - (p[0] + 93.6) / .45, 516 - (p[1] + 136.1) / .45];
/* CTA planes, all drawn in a 416 x 516 frame. Coronal: 72 slabs from back to front. Sagittal: 55 from left to right, front of the head on the left. */
const SAG = 464 / 416, TOP = 88;
export const PLANES = {
  ax: { n: 56, at: p => sliceA(p[2]), mid: k => 2.5 * k - 50.75, to: p => toAxial(p), from: (x, y, k) => [(416 - x) * .45 - 93.6, (516 - y) * .45 - 136.1, 2.5 * k - 50.75] },
  cor: { file: 'coronal', n: 72, w: 416, box: [0, 91, 416, 150 / .45], crop: [0, 416], at: p => cap(Math.round((p[1] + 124) / 3), 71), mid: k => 3 * k - 124, to: p => [416 - (p[0] + 93.6) / .45, 91 + (TOP - p[2]) / .45], from: (x, y, k) => [(416 - x) * .45 - 93.6, 3 * k - 124, TOP - (y - 91) * .45] },
  sag: { file: 'sagittal', n: 55, w: 516, box: [0, 108, 416, 150 / .45 / SAG], crop: [25, 464], at: p => cap(Math.round((p[0] + 81) / 3), 54), mid: k => 3 * k - 81, to: p => [(516 - (p[1] + 136.1) / .45 - 25) / SAG, 108 + (TOP - p[2]) / .45 / SAG], from: (x, y, k) => [3 * k - 81, (516 - x * SAG - 25) * .45 - 136.1, TOP - (y - 108) * SAG * .45] },
};
/* tap: { view: 'cta', x, y, k } , { view: 'cor' or 'sag', x, y, k }, { view: '3d', p: [x, y, z] } or 'none'. */
export function gradeArtery(c, tap) {
  if (tap === 'none') return { ok: !c.occ };
  if (!c.occ) return { ok: false };
  const q = tap.view === '3d' ? tap.p : PLANES[tap.view === 'cta' ? 'ax' : tap.view].from(tap.x, tap.y, tap.k), x = q[0], wrongSide = Math.abs(x) > 5 && c.occ.every(o => Math.sign(o[0]) !== Math.sign(x));
  const ok = c.occ.some(o => { if (tap.view === '3d') return Math.hypot(...o.map((v, i) => v - tap.p[i])) <= 13; if (tap.view !== 'cta') { const t = tap.view === 'cor' ? 1 : 0; return Math.abs(q[t] - o[t]) <= 10 && Math.hypot(...o.map((v, i) => i === t ? 0 : v - q[i])) <= 12; } const [x, y] = toAxial(o); return Math.hypot(tap.x - x, tap.y - y) * .45 <= 12 && Math.abs(tap.k - sliceA(o[2])) <= 4; });
  return { ok, wrongSide: !ok && wrongSide, mm: Math.round(Math.min(...c.occ.map(o => Math.hypot(...o.map((v, i) => v - q[i]))))) };
}
/* Naming the artery is graded apart from the distance, because 12 mm can reach a neighboring segment. A mark on the wrong side earns nothing for the name. Two names are accepted where the block sits at the border of two segments. */
export const gradeName = (c, seg, wrongSide) => !wrongSide && !!c.seg?.includes(seg);
/* Two points for ASPECTS, two for the artery, one for perfusion. */
export const full = 5, total = res => res.reduce((a, r) => a + (r?.pts || 0), 0);
/* What the maps show, from unrounded volumes: 0 = little or no slow tissue, 1 = the core is less than half of it, 2 = the core is half or more. The 5 mL floor and the half-way line are this page's own, for describing the maps only. Missing or impossible volumes give null. */
export function mismatch([core, slow]) { if (![core, slow].every(v => Number.isFinite(v) && v >= 0) || core > slow) return null; return slow < 5 ? 0 : core < slow / 2 ? 1 : 2; }
