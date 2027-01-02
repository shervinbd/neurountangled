export const MAX = { read: 2, tap: 1, a: 2, b: 2 }, FULL = 7;
/* a verdict one step away from the best answer earns half */
export const gradeVerdict = (best, v) => 2 - Math.min(2, Math.abs(best - v));
/* x and y are fractions of the clip. The small margin is for fingers. */
export const inside = (hit, x, y, pad = .02) => hit.some(([cx, cy, rx, ry]) => ((x - cx) / (rx + pad)) ** 2 + ((y - cy) / (ry + pad)) ** 2 <= 1);
/* does a 10-second strip that starts at second t hold at least 3 seconds of one of these runs? */
export const holds = (runs, t, need = 3) => runs.some(([a, b]) => Math.min(b, t + 10) - Math.max(a, t) >= need);
export const total = r => Object.keys(MAX).reduce((s, k) => s + (r[k]?.pts || 0), 0);
/* clock on the recording: 3725 s is 1 h 02 min */
export const clock = s => `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')} min`;
