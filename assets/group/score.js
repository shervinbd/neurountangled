/* How close a mark is to the answer, for both group activities. No screen code here, so the tests use the same file. The answers come from group/place.json and group/scans.json, made by tools/group-bake.py */

/* ---------- Localize it. A grid over the brain holds, for each place: 4 in the infarct, 3 fed by the same artery, 2 same side, 1 other side, 0 not brain ---------- */
export const unpack = async s => new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
export function near(G, cells, at) { const i = at.map((v, d) => Math.round((v - G.org[d]) / G.sp)); return i.some((v, d) => v < 0 || v >= G.dim[d]) ? 0 : cells[(i[2] * G.dim[1] + i[1]) * G.dim[0] + i[0]]; }
export const POINTS = [0, 0, 1, 2, 3], WORDS = ['Not on the brain', 'Wrong side', 'Correct side, wrong artery', 'Correct artery', 'In the infarct'];
/* marks: { team: { at, lock } }. The first team that locked its mark inside the infarct gets one point more. Gives [{ team, at, how, first, points }], best first */
export function grade(G, cells, marks) {
  const L = Object.entries(marks).map(([k, m]) => ({ team: +k, at: m.at, lock: m.lock, how: near(G, cells, m.at) })), quick = L.filter(x => x.how === 4 && x.lock != null).sort((a, b) => a.lock - b.lock)[0];
  return L.map(x => ({ team: x.team, at: x.at, how: x.how, first: x === quick, points: POINTS[x.how] + (x === quick ? 1 : 0) })).sort((a, b) => b.points - a.points || a.team - b.team);
}

/* ---------- Read the scan together. An answer is a ring (spot), one or more outlines (area), or nothing at all ---------- */
const inside = (P, x, y) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) o = !o; } return o; };
/* the distance to an outline, in percent of the width. f: height / width */
const edge = (P, x, y, f) => { let m = Infinity; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[j], [c, d] = P[i], u = c - a, v = (d - b) * f, w = x - a, z = (y - b) * f, t = Math.max(0, Math.min(1, (w * u + z * v) / (u * u + v * v || 1))); m = Math.min(m, Math.hypot(w - t * u, z - t * v)); } return m; };
export const empty = s => !s.spot && !s.area?.length;
/* true when the tap is right. 2% around an outline still counts, because a finger is wide */
export function right(s, at) {
  if (at === 'none') return empty(s); if (empty(s) || !at) return false; const [x, y] = at, f = s.h / s.w;
  return s.spot ? Math.hypot(x - s.spot.x, (y - s.spot.y) * f) <= s.spot.r : s.area.some(P => inside(P, x, y) || edge(P, x, y, f) <= 2);
}
export function count(s, marks) { const L = Object.values(marks).map(m => m.at); return { all: L.length, right: L.filter(a => right(s, a)).length, none: L.filter(a => a === 'none').length }; }
