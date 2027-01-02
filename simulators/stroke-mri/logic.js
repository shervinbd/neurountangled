/* Scoring and geometry, kept apart from the page so they can be tested.
   Scan points are in pixels of 0.9 mm: x from the patient's right (0) to the left (207), y from front (0) to back (257). */
export const FULL = 6;
/* The same point on the other side. The head is turned by `ang` degrees and its midline sits at `mid`. */
export function mirror(c, x, y) {
  const a = c.ang * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), u = x - 103.5, v = y - 128.5;
  const p = 2 * (c.mid - 103.5) - (C * u - S * v), q = S * u + C * v;
  return [Math.round(C * p + S * q + 103.5), Math.round(-S * p + C * q + 128.5)];
}
/* Lowest and highest ADC in the same circle as readAt. A wide range means that the circle covers more than one tissue. */
export const MIXED = 500;
export function spread(at, x, y, r = 2) {
  const v = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1) { const q = at(x + a, y + b); if (q != null) v.push(q); }
  return v.length > 8 ? [Math.round(Math.min(...v) / 10) * 10, Math.round(Math.max(...v) / 10) * 10] : null;
}
/* Average ADC in a small circle. `at(x, y)` gives the ADC, or null outside the brain. */
export function readAt(at, x, y, r = 2) {
  let s = 0, n = 0;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1) { const v = at(x + a, y + b); if (v != null) { s += v; n++; } }
  return n > 8 ? Math.round(s / n / 10) * 10 : null;
}
/* A tap counts if it lands within about 7 mm of the marked tissue on that slice. */
export function hits(on, x, y, r = 8) {
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r && on(Math.round(x) + a, Math.round(y) + b)) return true;
  return false;
}
/* One point for each of the three signals. A case can accept two answers where the finding is borderline. */
export const gradeSignals = (c, picks) => { const ok = picks.map((p, i) => c.sig[i].includes(p)); return { ok, pts: ok.filter(Boolean).length }; };
/* Feedback on confidence. The true age is never known, so high confidence in an age goes beyond the scans. */
export function sureSay(c, r, how) {
  if (!how) return '';
  if (c.none && r.ok) return how === 'high' ? 'Be very sure only that you see no lesion. Whether this patient had a stroke stays open.' : 'That suits this scan. You see no lesion, and the diagnosis stays open.';
  if (r.open) return how === 'high' ? 'You were very sure that the scans cannot date it, and that is right.' : 'Doubt about the exact age is right here.';
  const age = ['hours', 'week1', 'week2', 'mixed'].includes(c.read);
  if (!r.ok && !r.pts) return how === 'high' ? 'You were very sure, and the reading does not match. Go back to the signal that misled you.' : 'You had doubts, and they were right. Use them: say which scan or test would settle it.';
  if (how === 'high') return age ? 'You were very sure. The signal fits this range, but it cannot confirm it, so medium is as far as these scans go.' : c.made ? 'You were very sure. The pattern is typical, but the diagnosis still needs the story and the tests.' : 'You were very sure, and the scan supports what you can see. The cause still needs other tests.';
  return how === 'medium' ? 'Medium confidence suits these scans.' : 'You were not sure. The three signals agree more than you gave them credit for, but the doubt about the exact age or cause is fair.';
}
/* Two points for the best reading, and also for saying that the scans cannot date a recent infarct, because the true onset is unknown.
   One point for another age that the scan does not exclude. */
export const gradeRead = (c, id) => { const open = id === 'recent' && c.read !== id && (c.near || []).includes(id), ok = id === c.read || open; return { ok, open, pts: ok ? 2 : (c.near || []).includes(id) ? 1 : 0 }; };
/* ADC practice: does the circle sit on the tissue that was asked for? `mask(x, y)` says whether a point is inside the outline. */
export function gradeSpot(kind, mask, x, y, avg, range) {
  if (avg == null || !range) return false;
  let i = 0, n = 0, near = false; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const m = mask(x + a, y + b); if (m) near = true; if (a * a + b * b <= 5) { n++; if (m) i++; } }
  if (kind === 'center') return i === n && range[1] - range[0] <= MIXED;
  if (kind === 'edge') return i > 0 && i < n;
  if (kind === 'normal') return !near && range[1] - range[0] <= MIXED && avg > 550 && avg < 1000;
  return i === 0 && range[0] >= 1800;
}
export const total = res => res.reduce((a, r) => a + (r?.pts || 0), 0);
