/* Pure functions, tested in tests/ */
import { GRADES } from './cases.js?v=20261231side';
export const frameAt = (t, n) => Math.min(n - 1, Math.max(0, Math.round(t * (n - 1))));
const seg = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy); };
export const lineDist = (p, lines) => Math.min(...lines.flatMap(l => l.length < 2 ? [Math.hypot(p[0] - l[0][0], p[1] - l[0][1])] : l.slice(1).map((b, i) => seg(p, l[i], b))));
export const NEAR = 4, SPOT = 7;
/* Which vessel did the click land on? The target wins a near tie, because vessels cross. */
export function hitVessel(p, vessels, target) {
  const d = vessels.map(v => lineDist(p, v[1])), min = Math.min(...d);
  if (d[target] <= NEAR && d[target] <= min + 1.5) return target;
  return min <= NEAR ? d.indexOf(min) : -1;
}
export const hitSpot = (p, spot) => Math.hypot(p[0] - spot[0], p[1] - spot[1]) <= SPOT;
export const gradeScore = (a, b) => [1, .5][Math.abs(GRADES.indexOf(a) - GRADES.indexOf(b))] ?? 0;
export const oneView = run => !!run.spot && !run.spot[0];
/* Grade on both scales for a share of the territory, in whole percent. Only for the slider: real runs are not measured. */
export const byShare = p => p <= 0 ? ['0 or 1', '0 or 1'] : p < 50 ? ['2a', '2a'] : p >= 100 ? ['3', '3'] : [p === 50 ? '2a or 2b (it does not place exactly half)' : p < 90 ? '2b' : '2b, or 2c where it is used', p < 67 ? '2b50' : p < 90 ? '2b67' : '2c'];
/* Score for an answer to a run. "?" is "cannot tell": the best answer where the run leaves the grade open, right too where there is only one view, and never wrong. A definite grade there is close at best. */
export const answerScore = (a, run) => a === '?' ? (run.open || oneView(run) ? 1 : 'unsure') : run.also?.includes(a) ? .5 : run.open ? Math.min(.5, gradeScore(a, run.grade)) : gradeScore(a, run.grade);
/* 2b or better is the usual line for successful reperfusion */
export const crosses = (a, b) => [a, b].sort().join() === '2a,2b';
/* Middle of a vessel's first line, for its label */
export function middle(lines) {
  const l = lines[0]; if (l.length < 2) return l[0]; const d = l.slice(1).map((b, i) => Math.hypot(b[0] - l[i][0], b[1] - l[i][1])); let h = d.reduce((a, b) => a + b) / 2;
  for (let i = 0; i < d.length; i++) { if (h <= d[i]) { const k = h / d[i]; return [l[i][0] + k * (l[i + 1][0] - l[i][0]), l[i][1] + k * (l[i + 1][1] - l[i][1])]; } h -= d[i]; }
  return l.at(-1);
}
/* Same mixed order on every visit, so the right option is not always first */
export function mix(list, key) { let s = [...key].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const a = [...list]; for (let i = a.length - 1; i > 0; i--) { s = (s * 1664525 + 1013904223) >>> 0; const j = Math.floor(s / 2 ** 32 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
