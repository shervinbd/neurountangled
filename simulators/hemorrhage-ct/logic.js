// Scoring and geometry, kept apart from the page so it can be tested in node.
export const HU = v => v - 40; // scan pixels store HU + 40, clipped to 0-255
export const len = ([a, b], mm) => Math.hypot(b[0] - a[0], b[1] - a[1]) * mm;
export const abc2 = (A, B, n, dz) => A * B * n * dz / 2000; // mm in, mL out
// End point of a line from p toward q, turned so that it runs at 90 degrees to line A.
export function square(A, p, q) {
  const dx = A[1][0] - A[0][0], dy = A[1][1] - A[0][1], n = Math.hypot(dx, dy); if (!n) return q;
  const t = ((q[0] - p[0]) * -dy + (q[1] - p[1]) * dx) / n; return [p[0] - dy / n * t, p[1] + dx / n * t];
}
export const near = (x, ref, pct, mm) => Math.abs(x - ref) <= Math.max(ref * pct, mm);
// One point each for the slice, A, B and the slice count. k is the slice measured on, counted from 0.
export function gradeMeasure(ref, { A, B, n, k }) {
  const a = near(A, ref.A, .15, 3), b = near(B, ref.B, .2, 3), s = Math.abs(n - ref.n) <= 1, slice = ref.ks.includes(k);
  return { a, b, s, slice, pts: slice + a + b + s, ok: slice && a && b && s, range: [abc2(ref.A - Math.max(ref.A * .15, 3), ref.B - Math.max(ref.B * .2, 3), ref.n - 1, ref.dz), abc2(ref.A + Math.max(ref.A * .15, 3), ref.B + Math.max(ref.B * .2, 3), ref.n + 1, ref.dz)], yours: abc2(A, B, n, ref.dz), ref: abc2(ref.A, ref.B, ref.n, ref.dz), weighted: ref.A * ref.B * ref.C / 2000, traced: ref.vol };
}
// A missed danger costs both points, a false alarm one.
export function gradeDanger({ danger: yes, dmaybe: maybe = [] }, picks) {
  const miss = yes.filter(s => !picks.includes(s)), extra = picks.filter(s => !yes.includes(s) && !maybe.includes(s));
  return { miss, extra, either: maybe.filter(s => picks.includes(s)), pts: miss.length ? 0 : extra.length ? 1 : 2, ok: !miss.length && !extra.length };
}
// Mean and the middle 80% of the pixels in the circle.
export function spread(v) { const s = [...v].sort((a, b) => a - b), q = p => Math.round(s[Math.round((s.length - 1) * p)]); return { hu: Math.round(s.reduce((a, x) => a + x, 0) / s.length), lo: q(.1), hi: q(.9) }; }
// Signs listed in `maybe` can be argued either way and are not counted.
export function gradeSigns({ yes, maybe = [] }, picks) {
  const hit = yes.filter(s => picks.includes(s)), miss = yes.filter(s => !picks.includes(s)), extra = picks.filter(s => !yes.includes(s) && !maybe.includes(s)), wrong = miss.length + extra.length;
  return { hit, miss, extra, either: maybe.filter(s => picks.includes(s)), pts: Math.max(0, 2 - wrong), ok: !wrong };
}
export function gradeWhere(c, side, site) { const s = side === c.side, p = [c.site, ...(c.alt || [])].includes(site); return { s, p, ok: s && p, pts: s && p ? 1 : 0 }; }
// The measuring task is five single actions. Which one is next follows from what has been filled in.
export const PHASES = ['slice', 'a', 'b', 'lo', 'hi', 'check'];
export const phase = m => m.az == null ? 'slice' : !m.A ? 'a' : !m.B ? 'b' : m.lo == null ? 'lo' : m.hi == null ? 'hi' : 'check';
// Fields to clear when one step back is taken.
export const undo = m => ({ slice: {}, a: { az: null }, b: { A: null, a: null, b: null }, lo: { B: null, b: null }, hi: { lo: null }, check: { hi: null } })[phase(m)];
