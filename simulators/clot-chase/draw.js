/* Draws the two x-ray views. Vessels are light, as on a road map. The wire is black, and contrast runs dark. */
import { flow, at } from './map.js?v=20261229clot4';
import { here, edge, along, tip, options } from './logic.js?v=20261229clot4';

const VIEW = { front: p => [-p[0], -p[2]], side: p => [-p[1], -p[2]] }, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const BACK = '#85888c', TIP = '#ffb81f';

/* A soft picture of the body behind the vessels: drawn small and enlarged, so that every edge is blurred */
function body(side) {
  const S = .42, X = side ? 170 : 290, Y0 = -125, H = 1400, c = document.createElement('canvas'); c.width = 2 * X * S; c.height = H * S;
  const g = c.getContext('2d'); g.scale(S, S); g.translate(X, -Y0); g.lineCap = g.lineJoin = 'round';
  const shape = (a, f) => { g.beginPath(); f(); g.fillStyle = `rgba(28,30,33,${a})`; g.fill(); }, bone = (a, w, ...P) => { g.beginPath(); g.moveTo(...P[0]); for (let i = 1; i < P.length; i++) { const p = P[i], q = P[i + 1]; if (q) g.quadraticCurveTo(...p, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); else g.lineTo(...p); } g.strokeStyle = `rgba(24,26,29,${a})`; g.lineWidth = w; g.stroke(); };
  const oval = (x, y, a, b) => g.ellipse(x, y, a, b, 0, 0, 7);
  if (!side) {
    shape(.13, () => { oval(0, -22, 84, 100); }); shape(.13, () => { g.moveTo(-48, 60); g.lineTo(-54, 150); g.quadraticCurveTo(-90, 200, -190, 214); g.lineTo(-262, 560); g.lineTo(-250, 780); g.lineTo(-205, 780); g.lineTo(-160, 330); g.lineTo(-150, 640); g.lineTo(-172, 960); g.lineTo(-160, 1270); g.lineTo(160, 1270); g.lineTo(172, 960); g.lineTo(150, 640); g.lineTo(160, 330); g.lineTo(205, 780); g.lineTo(250, 780); g.lineTo(262, 560); g.lineTo(190, 214); g.quadraticCurveTo(90, 200, 54, 150); g.lineTo(48, 60); });
    g.beginPath(); oval(0, -24, 74, 80); g.strokeStyle = 'rgba(24,26,29,.32)'; g.lineWidth = 7; g.stroke();
    for (const m of [-1, 1]) { g.save(); g.scale(m, 1); bone(.2, 8, [12, 22], [34, 14], [66, 32]); bone(.18, 5, [14, 10], [32, -6], [50, 8], [40, 30], [18, 26], [14, 10]); bone(.2, 9, [58, 40], [54, 84], [20, 108], [0, 110]); bone(.2, 9, [8, 222], [70, 210], [160, 206]);
      for (let i = 0; i < 10; i++) bone(.13, 8, [12, 226 + i * 27], [92 + i * 5, 206 + i * 27], [128 + i * 3, 262 + i * 29], [70, 312 + i * 26 - i * i]);
      bone(.2, 20, [180, 226], [196, 380], [208, 505]); bone(.18, 11, [204, 522], [222, 640], [234, 740]); bone(.18, 11, [220, 522], [212, 640], [216, 742]); bone(.17, 26, [26, 690], [100, 640], [120, 720], [84, 790]); bone(.2, 24, [104, 795], [142, 800], [130, 1270]); bone(.15, 14, [12, 800], [46, 812], [70, 850]); g.restore(); }
    for (let i = 0; i < 25; i++) { const y = i < 7 ? 38 + i * 19 : 176 + (i - 7) * 28.5, h = i < 7 ? 14 : 23, w = i < 7 ? 17 : 17 + (i - 7) * .7; g.fillStyle = 'rgba(24,26,29,.17)'; g.fillRect(-w, y, 2 * w, h); }
  } else {
    shape(.13, () => { oval(6, -22, 104, 100); }); shape(.12, () => { g.moveTo(-44, 70); g.lineTo(-40, 160); g.quadraticCurveTo(-110, 230, -112, 380); g.lineTo(-96, 700); g.lineTo(-86, 960); g.lineTo(-80, 1270); g.lineTo(60, 1270); g.lineTo(70, 960); g.lineTo(100, 760); g.lineTo(80, 560); g.lineTo(98, 300); g.quadraticCurveTo(84, 190, 60, 130); g.lineTo(66, 50); });
    g.beginPath(); oval(6, -24, 94, 82); g.strokeStyle = 'rgba(24,26,29,.32)'; g.lineWidth = 7; g.stroke(); bone(.22, 9, [-72, 14], [-34, 12], [-8, 26], [20, 36], [70, 38]); bone(.2, 10, [-8, 34], [-14, 84], [-76, 100]); bone(.16, 10, [-78, 56], [-40, 58]);
    for (let i = 0; i < 25; i++) { const y = i < 7 ? 38 + i * 19 : 176 + (i - 7) * 28.5, h = i < 7 ? 14 : 23, x = i < 7 ? 22 + Math.sin(i / 2) * 3 : 26 + Math.sin((i - 7) / 5.4) * 24 - (i > 18 ? (i - 18) * 5 : 0); g.fillStyle = 'rgba(24,26,29,.17)'; g.fillRect(x, y, i < 7 ? 19 : 32, h); g.fillRect(x + 36, y + 4, 26, h * .4); }
  }
  return { c, x: -X, y: Y0, w: 2 * X, h: H };
}

export function screen(canvas, which, map) {
  const V = VIEW[which], g = canvas.getContext('2d'), pic = body(which === 'side'), L = [], cam = { x: 0, y: 0, h: 300 };
  // every vessel as flat points, cut into pieces with one width each
  const add = (key, o) => { const q = o.p.map(V); for (let i = 0; i < q.length - 1; i += 6) { const z = Math.min(q.length - 1, i + 6), P = q.slice(i, z + 1), r = o.r.slice(i, z + 1).reduce((a, b) => a + b, 0) / (z + 1 - i); L.push({ key, i, z, P, w: Math.max(.5, r * 2), d: o.d, x0: Math.min(...P.map(p => p[0])), x1: Math.max(...P.map(p => p[0])), y0: Math.min(...P.map(p => p[1])), y1: Math.max(...P.map(p => p[1])) }); } };
  for (const e of Object.values(map.edges)) add(e.id, e); map.small.forEach((s, i) => add(i, s));
  const all = new Map(), widths = l => Math.round(l.w * 5) / 5; for (const l of L) { const w = widths(l); if (!all.has(w)) all.set(w, new Path2D()); const p = all.get(w); l.P.forEach((q, i) => i ? p.lineTo(...q) : p.moveTo(...q)); }
  const layer = document.createElement('canvas'), q = layer.getContext('2d'); // vessels are drawn solid here and laid over the picture as a whole, so that crossings do not add up
  let W = 1, H = 1, k = 1;
  const place = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = Math.max(1, r.width); H = Math.max(1, r.height); if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); } if (layer.width !== canvas.width || layer.height !== canvas.height) { layer.width = canvas.width; layer.height = canvas.height; } k = H / cam.h; return d; };
  const to = p => { const q = V(p); return [(q[0] - cam.x) * k + W / 2, (q[1] - cam.y) * k + H / 2]; };
  const me = {
    cam, to, size: () => [W, H],
    look(p, h, t = 1) { const q = V(p); cam.x += (q[0] - cam.x) * t; cam.y += (q[1] - cam.y) * t; cam.h *= (h / cam.h) ** t; },
    /* f: contrast, as flow() gives it. front: how far it has run in mm. ink: how dark it is */
    draw(s, { f, front = 0, ink = 0, clot = null, chips = [], held = null } = {}) {
      const d = place(); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = BACK; g.fillRect(0, 0, W, H); const mx = W / 2 - cam.x * k, my = H / 2 - cam.y * k;
      g.imageSmoothingQuality = 'high'; g.drawImage(pic.c, mx + pic.x * k, my + pic.y * k, pic.w * k, pic.h * k);
      const lay = (G, ink, a, m = 1) => { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, layer.width, layer.height); q.setTransform(k * d, 0, 0, k * d, mx * d, my * d); q.lineCap = q.lineJoin = 'round'; q.strokeStyle = ink; for (const [w, p] of G) { q.lineWidth = Math.max(w * m, 1.1 / k); q.stroke(p); } g.globalAlpha = a; g.drawImage(layer, 0, 0, W, H); g.globalAlpha = 1; };
      lay(all, '#eef1f4', .5);
      if (f && ink > .01) {
        const X0 = cam.x - W / 2 / k - 5, X1 = cam.x + W / 2 / k + 5, Y0 = cam.y - H / 2 / k - 5, Y1 = cam.y + H / 2 / k + 5, G = new Map();
        for (const l of L) {
          if (l.x1 < X0 || l.x0 > X1 || l.y1 < Y0 || l.y0 > Y1) continue; const a = (typeof l.key === 'string' ? f.A : f.B).get(l.key); if (a === undefined) continue;
          const from = l.key === f.from ? f.d : 0, stop = f.stop?.e === l.key && !(l.key === f.from && f.d > f.stop.d) ? f.stop.d : 1e9, end = Math.min(front - a, stop); if (l.d[l.i] >= end || l.d[l.z] <= from) continue;
          const w = widths(l); if (!G.has(w)) G.set(w, new Path2D()); const p = G.get(w); let on = false;
          for (let j = 0; j < l.P.length; j++) { const D = l.d[l.i + j]; if (D < from - 2.5) continue; if (D > end) { if (on && j) { const E = l.d[l.i + j - 1], t = clamp((end - E) / (D - E || 1), 0, 1), A = l.P[j - 1], B = l.P[j]; p.lineTo(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t); } break; } on ? p.lineTo(...l.P[j]) : p.moveTo(...l.P[j]); on = true; }
        }
        lay(G, '#101113', .86 * ink, .92);
      }
      // the wire, from the skin to the tip
      const Q = []; if (s) for (const [i, w] of s.path.entries()) { const e = s.map.edges[w.e], end = i === s.path.length - 1 ? s.pos : e.len, n = e.p.length; for (let j = 0; j < n; j++) { const q = w.dir > 0 ? j : n - 1 - j, D = w.dir > 0 ? e.d[q] : e.len - e.d[q]; if (D <= end) Q.push(to(e.p[q])); } } if (s) Q.push(to(tip(s)));
      const line = (P, w, c) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
      if (Q.length > 1) { let c = Q.length - 1, n = 0; while (c > 0 && n < 70) { n += Math.hypot(Q[c][0] - Q[c - 1][0], Q[c][1] - Q[c - 1][1]); c--; } line(Q, 2.2, '#0d0e10'); if (c > 0) line(Q.slice(0, c + 1), 4.6, '#0d0e10'); }
      if (clot) { const [x, y] = to(clot), r = Math.max(6, 2.6 * k); g.beginPath(); g.ellipse(x, y, r, r * .78, .5, 0, 7); g.fillStyle = '#8c1f2b'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
      if (s) { const [x, y] = Q.at(-1); if (held) { g.save(); g.strokeStyle = '#0d0e10'; g.lineWidth = 1.6; g.beginPath(); for (let i = -1; i < 2; i++) { g.moveTo(x - 9, y + i * 5); g.quadraticCurveTo(x, y - i * 5, x + 9, y + i * 5); } g.stroke(); g.restore(); } g.beginPath(); g.arc(x, y, which === 'front' ? 6 : 5, 0, 7); g.fillStyle = TIP; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0d0e10'; g.stroke(); }
      for (const c of chips) {
        const [x, y] = to(c.from), X = c.x, Y = c.y, on = c.on; line([[x + (X - x) * .3, y + (Y - y) * .3], [X, Y]], 3, on ? TIP : '#fff'); g.beginPath(); g.arc(X, Y, 17, 0, 7); g.fillStyle = on ? TIP : '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#0d0e10'; g.stroke();
        g.fillStyle = '#141416'; g.font = '800 17px Figtree,system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.n, X, Y + 1);
      }
    }
  };
  return me;
}

/* The numbers at a fork: one for each opening, set around the fork in the direction in which the artery leaves on the front view */
export function chips(s, scr) {
  const O = options(s); if (O.length < 2 || s.phase !== 'drive' || edge(s).len - s.pos > 30 && s.aim === null) return [];
  const from = at(edge(s), here(s).dir > 0 ? edge(s).len : 0), [x, y] = scr.to(from), [W, H] = scr.size();
  const C = O.map(o => { const e = s.map.edges[o.e], q = scr.to(at(e, o.dir > 0 ? Math.min(e.len, 16) : Math.max(0, e.len - 16))); return { ...o, from, a: Math.atan2(q[1] - y, q[0] - x) }; }).sort((p, q) => p.a - q.a);
  for (let n = 0; n < 30; n++) for (let i = 0; i < C.length; i++) { const p = C[i], q = C[(i + 1) % C.length]; if (p === q) continue; const g = ((q.a - p.a) % 6.2832 + 6.2832) % 6.2832; if (g < .85) { p.a -= (.85 - g) / 2; q.a += (.85 - g) / 2; } }
  C.forEach(c => { c.x = clamp(x + Math.cos(c.a) * 58, 22, W - 22); c.y = clamp(y + Math.sin(c.a) * 58, 22, H - 22); c.on = c.e === s.aim; });
  // numbered from left to right on the screen
  return C.sort((p, q) => p.x - q.x || p.y - q.y).map((c, i) => ({ ...c, n: i + 1 }));
}

/* The small map of the whole body */
export function mini(canvas, map) {
  const g = canvas.getContext('2d'), d = 2, W = canvas.width = 74 * d, H = canvas.height = 150 * d, k = H / 1010, X = p => [W / 2 - p[0] * k, (100 - p[2]) * k + 4], P = new Path2D();
  for (const e of Object.values(map.edges)) e.p.forEach((p, i) => i % 3 && i < e.p.length - 1 ? 0 : i ? P.lineTo(...X(p)) : P.moveTo(...X(p)));
  return s => { g.clearRect(0, 0, W, H); g.lineWidth = 2; g.lineJoin = 'round'; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke(P); g.beginPath(); s.path.forEach((w, i) => { const e = s.map.edges[w.e], end = i === s.path.length - 1 ? s.pos : e.len; for (let D = 0; D <= end; D += 8) { const q = X(at(e, w.dir > 0 ? D : e.len - D)); i || D ? g.lineTo(...q) : g.moveTo(...q); } }); g.strokeStyle = TIP; g.lineWidth = 4; g.stroke(); const q = X(tip(s)); g.beginPath(); g.arc(...q, 7, 0, 7); g.fillStyle = TIP; g.fill(); };
}
export { flow };
