// Draws the cut face of the cord on a canvas, as on an axial scan: front at the top, the patient's right on the left.
import { SEG, WIDE, DEEP, IX, gray, edge, inside, isGray, tracts } from './shape.js?v=20261229use';
export const HUE = { motor: '#2f6fd0', pain: '#e07a22', touch: '#12857c' }, DEAD = [91, 33, 166];
const cache = new Map(), W = 88, H = 66;
function grid(i) { if (!cache.has(i)) { const c = [], E = [...Array(96)].map((_, k) => edge(k / 48 * Math.PI, i)); for (let r = 0; r < H; r++) for (let q = 0; q < W; q++) { const x = (q + .5) / W * 2 - 1, y = 1 - (r + .5) / H * 2; c.push(inside(E, x * .985, y * .985) ? (isGray(i, x, y) ? 2 : 1) : 0); } cache.set(i, c); } return cache.get(i); }
/** Picture of the lost tissue, one pixel for each model point. Colors and opacity are given for full loss. */
export function lossImage(sim, i, rgb = DEAD, alpha = 190) {
  const g = grid(i), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), d = x.createImageData(W, H);
  for (let k = 0; k < g.length; k++) { const X = (k % W + .5) / W * 2 - 1, Y = 1 - ((k / W | 0) + .5) / H * 2, v = g[k] ? sim.dead(i, X, Y, g[k] === 2) : 0; d.data.set([...rgb, v * alpha], k * 4); } x.putImageData(d, 0, 0); return c;
}
/** x and y of a structure id's middle, left side positive. */
export const PLACES = i => { const t = tracts(i), g = gray(i), n = g.length, X = Math.max(...g.filter(p => p[1] > .15).map(p => p[0])); return { ah: [X * .55, .34], dh: [Math.max(...g.filter(p => p[1] < -.4).map(p => p[0])) * .86, -.55], iml: [Math.max(...g.filter(p => Math.abs(p[1]) < .1).map(p => p[0])) * .8, .05], cst: [t.cst.x, t.cst.y], stt: [t.stt.x, t.stt.y], gr: [.07, -.55], cu: [.17, -.5], com: [0, .06] }; };
/** Which structure lies under a point of the cut face. */
export function structureAt(i, x, y) {
  const X = Math.abs(x), s = x >= 0 ? 'L' : 'R', t = tracts(i), hit = (e, f = 1.15) => { const c = Math.cos(e.r), n = Math.sin(e.r), dx = X - e.x, dy = y - e.y; return ((dx * c + dy * n) / e.a) ** 2 + ((-dx * n + dy * c) / e.b) ** 2 < f * f; };
  if (Math.hypot(x, y) > 1.12) return null; if (isGray(i, x, y)) return X < .1 ? { id: 'com', s } : y > .14 ? { id: 'ah', s } : y < -.2 ? { id: 'dh', s } : { id: i >= 7 && i <= 21 ? 'iml' : i >= 26 && i <= 28 ? 'par' : 'mid', s };
  if (hit(t.cst)) return { id: 'cst', s }; if (hit(t.stt)) return { id: 'stt', s }; if (t.acst && hit(t.acst)) return { id: 'acst', s }; if (y < -.05 && X < .42) return { id: i <= IX.T6 && X > .11 ? 'cu' : 'gr', s }; return { id: y > .1 ? 'front' : 'side', s };
}
const mix = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t)), blood = f => f < .3 ? [38, 44, 52] : f > .8 ? [197, 29, 29] : mix([96, 30, 40], [197, 29, 29], (f - .3) / .5);
/** Draws segment i. o: {dark, sel, labels, scale} in canvas pixels; returns the placement for hit tests. */
export function drawSection(cv, sim, i, o = {}) {
  const d = o.dpr || 1, w = cv.width / d, h = cv.height / d, x = cv.getContext('2d'), wide = o.fill ? WIDE[i] * 1.02 : Math.max(9.4, WIDE[i] * 1.0) * (o.pad || 1.28), k = w / wide, a = WIDE[i] / 2 * k, b = DEEP[i] / 2 * k, cx = w / 2, cy = h / 2 + (o.fill ? 0 : 4), P = (u, v) => [cx + u * a, cy - v * b];
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = 'round'; const poly = p => { x.beginPath(); p.forEach((q, n) => x[n ? 'lineTo' : 'moveTo'](...P(...q))); x.closePath(); };
  const E = [...Array(160)].map((_, n) => edge(n / 80 * Math.PI, i)), g = gray(i), L = Math.max(.8, w / 340), sel = o.sel, on = (id, s) => sel && sel.id === id && (!sel.s || sel.s === s);
  if (o.fill) { x.fillStyle = '#ece0cd'; x.fillRect(0, 0, w, h); }
  poly(E); x.fillStyle = '#f6eddd'; x.fill(); x.save(); x.clip();
  // dorsal columns
  const back = g.filter(p => p[1] < 0), dx = Math.max(...back.map(p => p[0]));
  x.fillStyle = HUE.touch; x.globalAlpha = .30; x.beginPath(); x.moveTo(...P(-dx * .92, -1.05)); x.lineTo(...P(-dx * .82, -.72)); x.lineTo(...P(-.10, -.12)); x.lineTo(...P(.10, -.12)); x.lineTo(...P(dx * .82, -.72)); x.lineTo(...P(dx * .92, -1.05)); x.closePath(); x.fill(); x.globalAlpha = 1;
  x.strokeStyle = '#12857c99'; x.lineWidth = L; x.beginPath(); x.moveTo(...P(0, -1)); x.lineTo(...P(0, -.06)); if (i <= IX.T6) for (const m of [1, -1]) { x.moveTo(...P(m * .17, -1)); x.lineTo(...P(m * .05, -.22)); } x.stroke();
  const t = tracts(i), ell = (e, m, c, f) => { x.beginPath(); const N = 40; for (let n = 0; n <= N; n++) { const q = n / N * 6.2832, u = Math.cos(q) * e.a, v = Math.sin(q) * e.b, C = Math.cos(e.r), S = Math.sin(e.r); x[n ? 'lineTo' : 'moveTo'](...P(m * (e.x + u * C - v * S), e.y + u * S + v * C)); } x.globalAlpha = f; x.fillStyle = c; x.fill(); x.globalAlpha = 1; x.strokeStyle = c; x.lineWidth = L * 1.2; x.stroke(); };
  for (const [m, s] of [[1, 'L'], [-1, 'R']]) { ell(t.cst, m, HUE.motor, .42); ell(t.stt, m, HUE.pain, .42); if (t.acst) ell(t.acst, m, HUE.motor, .3); }
  poly(g); x.fillStyle = '#c9b4a2'; x.fill(); x.strokeStyle = '#8b7361'; x.lineWidth = L; x.stroke();
  x.beginPath(); x.ellipse(...P(0, (g[0][1] + g[(g.length / 2) | 0][1]) / 2), Math.max(1, .012 * a), Math.max(1.4, .03 * b), 0, 0, 7); x.fillStyle = '#fff'; x.fill();
  if (sim.hurt[i] > .02 || o.always) { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(lossImage(sim, i), cx - a, cy - b, 2 * a, 2 * b); }
  if (sel) { x.strokeStyle = '#12211d'; const at = t[sel.id]; for (const [m, s] of [[1, 'L'], [-1, 'R']]) { if (!on(sel.id, s)) continue; if (at) { ell(at, m, '#ffffff', .0); x.strokeStyle = '#fff'; x.lineWidth = L * 5; x.stroke(); x.strokeStyle = '#12211d'; x.lineWidth = L * 2.4; x.stroke(); } } }
  x.restore(); poly(E); x.strokeStyle = o.dark ? '#d8c8ad' : '#6d604f'; x.lineWidth = L * 1.6; if (!o.fill) x.stroke();
  // small arteries drawn over the face
  const vein = (pts, f, r) => { x.beginPath(); pts.forEach((p, n) => n ? x.quadraticCurveTo(...P(...pts[n - 1]), ...P((pts[n - 1][0] + p[0]) / 2, (pts[n - 1][1] + p[1]) / 2)) : x.moveTo(...P(...p))); x.lineTo(...P(...pts[pts.length - 1])); x.strokeStyle = `rgb(${blood(f)})`; x.lineWidth = r; x.lineCap = 'round'; x.stroke(); };
  const A = sim.a[i], y0 = Math.max(...g.map(p => p[1])), G0 = g[0][1]; for (const [m, s] of [[1, 'L'], [-1, 'R']]) { const f = Math.min(sim.su[s][i], 1); vein([[0, .95], [m * .012, .6], [m * .015, G0 + .08], [m * .12, G0 - .01], [m * .3, .16]], f, L * 1.7); vein([[m * .12, G0 - .01], [m * .26, .28], [m * .3, .44]], f, L * 1.3); if (!o.fill) { const n = 14; for (const [from, to, fl] of [[.98, .06, A], [.06, -.72, sim.p[s][i]]]) { const q = []; for (let z = 0; z <= n; z++) { const v = from + (to - from) * z / n, r = 1.035, u = Math.sqrt(Math.max(0, r * r - v * v)); q.push([m * u, v]); } vein(q, fl, L * 1.1); } vein([[m * .5, -.9], [m * .42, -.72], [m * .38, -.6]], sim.p[s][i], L * 1.2); vein([[m * .5, -.92], [m * .2, -.95], [m * .1, -.7]], sim.p[s][i], L * 1.1); } }
  if (!o.fill) { const dot = (u, v, r, f, clot) => { x.beginPath(); x.arc(...P(u, v), r, 0, 7); x.fillStyle = clot ? '#ffd21f' : `rgb(${blood(f)})`; x.fill(); x.lineWidth = L * 1.2; x.strokeStyle = clot ? '#5c4a00' : '#fff'; x.stroke(); }; const st = sim.st, span = i >= st.level && i < st.level + (st.kind === 'sulcal' ? 2 : st.len); dot(0, 1.06, L * 5, A, st.kind === 'asa' && span); for (const [m, s] of [[1, 'L'], [-1, 'R']]) dot(m * .5, -.98, L * 3.6, sim.p[s][i], st.kind === 'psa' && st.side === s && span); if (st.kind === 'sulcal' && span) dot(st.side === 'L' ? .03 : -.03, .55, L * 3.6, 0, true); }
  if (!o.fill && o.labels !== false) { x.fillStyle = o.dark ? '#eaf2ef' : '#12211d'; x.font = `700 ${Math.round(13 * Math.max(1, L * .9))}px Figtree,system-ui,sans-serif`; x.textAlign = 'center'; x.fillText('Front', cx, 15); x.fillText('Back', cx, h - 5); x.textAlign = 'left'; x.fillText('R', 6, cy + 4); x.textAlign = 'right'; x.fillText('L', w - 6, cy + 4); }
  return { at: (px, py) => structureAt(i, (px - cx) / a, (cy - py) / b) };
}
