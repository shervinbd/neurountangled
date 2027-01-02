// The flat pictures of the lab: the cut through the artery, the simulated MR angiogram and the simulated DWI.
import { SITES, WALL, footAt, lumenAt } from './logic.js?v=20261231side';
const rad = d => d * Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
// letters stay readable when the picture is small
const type = (cv, px) => `600 ${Math.round(px * Math.min(1.7, Math.max(1, 270 / (cv.clientWidth || 270))))}px "Figtree",system-ui,sans-serif`;
const fit = (cv, w, h) => { const k = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(w * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); } const g = cv.getContext('2d'); g.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0); return g; };

const own = name => window.simFiles?.[name] || new URL(name, import.meta.url).href;
/** Where the diseased artery lies in the brain of the scan, in mm: [to the left, up, forward]. The 3D view uses it too. */
export const AXIS = { basilar: [[-.6, -41, -11.2], [-.9, -32.5, -6], [-1.4, -23, -3.4], [-1.2, -11.5, -4.4]], mca: [[16, -10.4, 4.6], [22.5, -8.9, 4.9], [29.5, -8.7, 5.1], [36, -9.8, 4.9]] };
let tree;
export const arteries = () => tree ||= fetch(own('brain/arteries.json')).then(r => r.json());
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// smooth noise from 0 to 1
const cloud = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, f = a * a * (3 - 2 * a), g = b * b * (3 - 2 * b), h = (m, n) => rnd(m * 57 + n * 131); return mix(mix(h(i, j), h(i + 1, j), f), mix(h(i, j + 1), h(i + 1, j + 1), f), g); };
const made = {}, cloth = (name, paint) => made[name] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d'), d = g.createImageData(300, 300); for (let y = 0; y < 300; y++) for (let x = 0; x < 300; x++) d.data.set([...paint(x, y), 255], (y * 300 + x) * 4); g.putImageData(d, 0, 0); return c; })();
const tone = (a, b, t) => a.map((v, i) => mix(v, b[i], clamp(t)));

/* ---------- the cut ---------- */
// On the picture, 0 degrees is at the bottom for the basilar artery (axial cut, the pons is below) and at the top for M1 (sagittal cut, the brain is above).
export const toScreen = (site, p) => site === 'basilar' ? [p[1], p[0]] : [p[1], -p[0]];
const SHORT = { basilar: [['Ventral', 0, -1], ['Dorsal', 0, 1], ['Right', -1, 0], ['Left', 1, 0]], mca: [['Superior', 0, -1], ['Inferior', 0, 1], ['Ventral', -1, 0], ['Dorsal', 1, 0]] };
export function drawCut(cv, q, o) {
  const W = 300, g = fit(cv, W, W), c = W / 2, R = 58, at = p => { const [x, y] = toScreen(q.site, p); return [c + x * R, c + y * R]; }, fill = cn => { g.fillStyle = g.createPattern(cn, 'repeat'); g.fill(); };
  g.fillStyle = '#121317'; g.fillRect(0, 0, W, W);
  // the brain next to it, with its thin covering
  const brain = cloth('brain', (x, y) => tone([150, 118, 104], [186, 154, 134], cloud(x / 26, y / 26) * .7 + cloud(x / 4, y / 4) * .3 + (rnd(x * 311 + y * 17) - .5) * .12)), low = q.site === 'basilar'; g.beginPath(); for (let x = -5; x <= W + 5; x += 5) { const d = ((x - c) / 210) ** 2, y = (low ? W + 66 - 128 * Math.sqrt(1 - d) : -64 + 128 * Math.sqrt(1 - d)) + Math.sin(x * .07) * 1.6; g.lineTo(x, y); } g.lineTo(W + 5, low ? W + 5 : -5); g.lineTo(-5, low ? W + 5 : -5); g.closePath(); fill(brain); g.strokeStyle = '#7a4c46'; g.lineWidth = 1.6; g.stroke();
  const path = f => { g.beginPath(); for (let a = 0; a <= 360; a += 3) { const [x, y] = at(f(a)); a ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); }, pol = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))], foot = a => pol(footAt(q, q.pos, a), a), lumen = a => lumenAt(q, q.pos, a), way = (a, t) => { const f = foot(a), l = lumen(a); return [mix(f[0], l[0], t), mix(f[1], l[1], t)]; }, thick = a => { const f = foot(a), l = lumen(a); return Math.hypot(f[0] - l[0], f[1] - l[1]); };
  const near = o.list.filter(b => Math.abs(b.s - q.pos) < (o.st[b.id] === 'open' ? 2.8 : Math.max(2.8, q.len / 2))), pipe = (s, draw, w) => { const [dark, mid, lit] = s === 'shut' ? ['#48484d', '#77777c', '#a5a5aa'] : s === 'risk' ? ['#a26c00', '#ffb81f', '#ffe19a'] : ['#7d2227', '#cc4449', '#f0999a']; for (const [k, col] of [[1, dark], [.72, mid], [.2, lit]]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); draw(); g.stroke(); } };
  for (const b of near) { // the branches, from the wall outward
    const s = o.st[b.id], f = footAt(q, q.pos, b.a), side = b.a > 0 ? 1 : -1, m = at(pol(f + .02, b.a)), e = at(pol(f + .62, b.a)), t = at(pol(2.45, b.a * .8 + (Math.abs(b.a) > 60 ? -side * 16 : 0)));
    g.lineCap = 'round'; pipe(s, () => { g.moveTo(...m); g.quadraticCurveTo(...e, ...t); }, 9); }
  // the wall: loose outer coat, muscle in rings, and the thin elastic line inside it
  path(a => pol(footAt(q, q.pos, a) + .2 + (cloud(a / 9 + 40, 3) - .5) * (a > 340 ? (360 - a) / 20 : 1) * .035, a)); fill(cloth('coat', (x, y) => tone([196, 146, 134], [232, 196, 182], cloud(x / 3, y / 3) * .6 + cloud(x / 11 + 9, y / 11) * .5)));
  path(a => pol(footAt(q, q.pos, a) + .115, a)); fill(cloth('muscle', (x, y) => tone([158, 74, 76], [196, 108, 104], cloud(x / 5 + 4, y / 5) * .7 + rnd(x * 91 + y * 7) * .3)));
  for (let i = 0; i < 4; i++) { path(a => pol(footAt(q, q.pos, a) + .03 + i * .024 + (cloud(a / 14 + i * 9, 7) - .5) * (a > 340 ? (360 - a) / 20 : 1) * .02, a)); g.strokeStyle = i % 2 ? '#e2a49c66' : '#6d272c66'; g.lineWidth = .8; g.stroke(); }
  path(foot); fill(cloth('scar', (x, y) => tone([224, 178, 150], [246, 218, 194], cloud(x / 9, y / 4) * .7 + cloud(x / 3 + 5, y / 3) * .3))); g.strokeStyle = '#5d2430'; g.lineWidth = 1.3; g.stroke();
  // the plaque: a fatty core with crystals under a fibrous cap, and flecks of calcium
  const list = []; for (let a = 0; a < 360; a += 3) if (thick(a) > .2) list.push(a); const first = list.findIndex((a, i) => i && a - list[i - 1] > 3), run = first > 0 ? [...list.slice(first).map(a => a - 360), ...list.slice(0, first)] : list;
  if (run.length > 6) { const n = run.length - 1, all = n > 117, sh = i => all ? 1 : Math.sin(i / n * Math.PI) ** .5, wob = a => (cloud(a / 17 + 80, 2) - .5) * .1; g.beginPath(); run.forEach((a, i) => { const p = at(way(a, .46 - .34 * sh(i) + wob(a) * sh(i))); i ? g.lineTo(...p) : g.moveTo(...p); }); if (all) g.closePath(); const back = run.map((a, i) => at(way(a, .46 + (q.torn ? .36 : .24) * sh(i) + wob(a + 200) * sh(i)))).reverse(); back.forEach((p, i) => all && !i ? g.moveTo(...p) : g.lineTo(...p)); g.closePath();
    g.save(); g.fillStyle = g.createPattern(cloth('fat', (x, y) => { const k = cloud(x / 8, y / 8) * .6 + cloud(x / 3, y / 3) * .4, u = cloud(x / 2.2 + 30, (y + x * .7) / 11); return u > .8 ? [250, 244, 214] : tone([204, 142, 44], [244, 206, 104], k); }), 'repeat'); g.fill('evenodd'); if (q.torn) { g.fillStyle = '#8a1c1c66'; g.fill('evenodd'); } g.strokeStyle = '#9a5a2a88'; g.lineWidth = 1; g.stroke(); g.restore();
    for (let i = 0; i < 9; i++) { const k = Math.round((.12 + .76 * rnd(i + 5)) * n), a = run[k]; if (thick(a) < .3) continue; const [x, y] = at(way(a, .14 + .2 * rnd(i + 50))); g.fillStyle = '#f7f3ea'; g.beginPath(); g.ellipse(x, y, 2 + 3 * rnd(i + 9), 1.2 + 1.6 * rnd(i + 19), rnd(i) * 3, 0, 7); g.fill(); } }
  path(lumen); fill(cloth('blood', (x, y) => tone([112, 12, 22], [172, 34, 40], cloud(x / 3.2, y / 3.2) * .75 + cloud(x / 30, y / 30) * .35))); g.strokeStyle = '#f3dfda'; g.lineWidth = 1.5; g.stroke();
  for (const b of near) { const s = o.st[b.id], f = footAt(q, q.pos, b.a), a = at(pol(f + .24, b.a)), l = lumenAt(q, q.pos, b.a), i = at(s === 'open' ? [l[0] * .97, l[1] * .97] : pol(f - .04, b.a)); // the mouth crosses the wall
    g.lineCap = 'butt'; pipe(s, () => { g.moveTo(...i); g.lineTo(...a); }, 7.5); }
  if (q.torn && q.where === 'parent') { const [x, y] = at(lumenAt(q, q.pos, q.angle)); for (const [dx, dy, r] of [[0, 0, 8], [6, 4, 5], [-6, 4, 5], [2, -5, 5], [-3, -4, 4]]) { const k = g.createRadialGradient(x + dx - r * .3, y + dy - r * .3, 0, x + dx, y + dy, r); k.addColorStop(0, '#6d1a24'); k.addColorStop(1, '#2f060d'); g.fillStyle = k; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill(); } }
  g.font = type(cv, 14); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 6;
  for (const [n, x, y] of SHORT[q.site]) { g.textAlign = x < 0 ? 'left' : x > 0 ? 'right' : 'center'; for (let i = 0; i < 2; i++) g.fillText(n, x ? c + x * 146 : c, y ? c + y * 137 : c); } g.shadowBlur = 0;
}

/* ---------- wall MRI ---------- */
// The same cut as on a T1 black-blood scan, next to the same artery without disease. The scan is drawn small and then blurred, so it shows no more than a real one: branches are too fine.
const PX = 4, SCAN = [75 / 2, 75], RING = 30; // screen pixels per scan pixel, size of a panel in scan pixels, healthy radius on the screen
const soften = (a, w, h, r) => { const k = [], b = new Float32Array(a.length), n = Math.ceil(r * 3); let t = 0; for (let i = -n; i <= n; i++) { k.push(Math.exp(-i * i / 2 / r / r)); t += k[i + n]; } for (const [dx, dy, from, to] of [[1, 0, a, b], [0, 1, b, a]]) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let i = -n; i <= n; i++) s += k[i + n] * from[clamp(y + dy * i, 0, h - 1) * w + clamp(x + dx * i, 0, w - 1)]; to[y * w + x] = s / t; } };
export const WALLC = 75; // the middle of the left panel, from its left edge
export function drawWall(cv, q) {
  const W = 300, g = fit(cv, W, W), w = SCAN[1], small = document.createElement('canvas'), s = small.getContext('2d', { willReadFrequently: true }), low = q.site === 'basilar'; small.width = small.height = w;
  const grey = v => `rgb(${v},${v},${v})`, shape = (c, f, v) => { s.fillStyle = grey(v); s.beginPath(); for (let a = 0; a < 360; a += 4) { const [x, y] = toScreen(q.site, f(a)); s.lineTo((c + x * RING) / PX, (150 + y * RING) / PX); } s.fill(); }, pol = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  s.fillStyle = grey(34); s.fillRect(0, 0, w, w); // the fluid around the artery
  [q, { ...q, where: 'none' }].forEach((p, i) => { const c = WALLC + i * 150; s.save(); s.beginPath(); s.rect(i * SCAN[0], 0, SCAN[0], w); s.clip();
    const edge = (v, y0, bend, down) => { s.fillStyle = grey(v); s.beginPath(); for (let x = -80; x <= 80; x += 8) s.lineTo((c + x) / PX, (y0 + bend * x * x / 100 + Math.sin(x * .06 + y0) * 2) / PX); s.lineTo((c + 80) / PX, down ? w : 0); s.lineTo((c - 80) / PX, down ? w : 0); s.fill(); };
    if (low) { edge(132, 214, .16, true); edge(176, 30, .1, false); } else { edge(128, 86, -.1, false); edge(136, 236, .12, true); }
    shape(c, a => pol(footAt(p, p.pos, a) + WALL, a), 128); if (p.where === 'parent') shape(c, a => pol(footAt(p, p.pos, a), a), 168); shape(c, a => lumenAt(p, p.pos, a), 8); s.restore(); });
  const d = s.getImageData(0, 0, w, w), v = new Float32Array(w * w); for (let i = 0; i < v.length; i++) v[i] = d.data[i * 4] * (.9 + .2 * cloud(i % w / 5, i / w / 5)); soften(v, w, w, .85);
  for (let i = 0; i < v.length; i++) { const n = Math.hypot(v[i] + (rnd(i) + rnd(i + 7e4) + rnd(i + 3e4) - 1.5) * 15, (rnd(i + 5e4) - .5) * 18); d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = n; d.data[i * 4 + 3] = 255; }
  s.putImageData(d, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, W); g.fillStyle = '#000'; g.fillRect(149, 0, 2, W);
  if (q.where === 'parent') { g.strokeStyle = '#4fe0d6'; g.lineWidth = 1.6; g.setLineDash([4, 4]); g.beginPath(); g.arc(WALLC, 150, RING * (1 + WALL), 0, 7); g.stroke(); g.setLineDash([]); }
  g.font = type(cv, 14); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 5; const put = (t, x, y) => { for (let i = 0; i < 2; i++) g.fillText(t, x, y); };
  const top = low ? 284 : 16; put(low ? 'Pons' : 'Brain', WALLC, top); put('This artery', WALLC, 300 - top); put('Healthy', WALLC + 150, 300 - top); g.shadowBlur = 0;
}

/* ---------- MR angiogram ---------- */
// Two views of moving blood, 4 pixels to the mm. That is all that an angiogram shows: never the wall.
// Each panel: the pixel of a point of the scan. Forward is to the left in the side view and up in the view from above.
const VIEW = { basilar: [{ x: 0, y: 0, w: 149, h: 300, at: (l, u, f) => [77 + l * 4, 92 - (u + 12) * 4] }, { x: 151, y: 0, w: 149, h: 300, at: (l, u, f) => [36 - f * 4 - 10, 92 - (u + 12) * 4] }],
  mca: [{ x: 0, y: 0, w: 300, h: 149, at: (l, u, f) => [l * 4 + 12, 84 - (u + 10) * 4] }, { x: 0, y: 151, w: 300, h: 149, at: (l, u, f) => [l * 4 + 12, 78 - (f - 5) * 4] }] };
const spline = P => t => { const n = P.length - 1, i = Math.min(n - 1, Math.floor(clamp(t) * n)), f = clamp(t) * n - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((v, k) => v + .5 * f * (c[k] - a[k] + f * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + f * (3 * (v - c[k]) + d[k] - a[k])))); };
const stamp = (buf, V, p, r, k) => { const [x, y] = V.at(...p), R = r * 4, b = k * Math.min(1, (r / 1.15) ** .75); for (let j = Math.max(0, Math.floor(y - R - 1)); j <= Math.min(V.h - 1, y + R + 1); j++) for (let i = Math.max(0, Math.floor(x - R - 1)); i <= Math.min(V.w - 1, x + R + 1); i++) { const d = Math.hypot(i - x, j - y) / (R + .4); if (d >= 1) continue; const n = (j + V.y) * 300 + i + V.x, v = b * (1 - d * d) ** .4; if (v > buf[n]) buf[n] = v; } };
const near = {}; // the vessels around the artery do not change, so they are drawn once: before it and beyond it
const around = (site, art) => near[site] ||= (() => {
  const S = SITES[site], A = spline(AXIS[site]), a0 = A(0), a1 = A(1), R = S.r, pre = new Float32Array(90000), post = new Float32Array(90000);
  const get = (id, s) => { const b = art.find(b => b.id === id && b.s === s), P = []; for (let i = 0; i < b.p.length; i += 3) P.push([-b.p[i] / 10, b.p[i + 2] / 10, b.p[i + 1] / 10]); return { P, r: b.r }; };
  const put = (buf, { P, r }, to, r0) => { const d = to ? to.map((v, i) => v - P[0][i]) : [0, 0, 0], o = P[0]; P = P.map(p => { const e = Math.exp(-Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) / 9); return p.map((v, i) => v + d[i] * e); }); const f = spline(P), L = P.reduce((s, p, i) => i ? s + Math.hypot(...p.map((v, k) => v - P[i - 1][k])) : 0, 0), n = Math.ceil(L * 5); for (let i = 0; i <= n; i++) { const t = i / n, q = mix(r[0], r[1], t), w = q + ((r0 || q) - q) * Math.exp(-t * L / 8), p = f(t); for (const V of VIEW[site]) stamp(buf, V, p, w, 1 - .25 * t * Math.min(1, L / 60)); } return P[P.length - 1]; };
  const flip = v => ({ ...v, P: v.P.slice().reverse() });
  if (site === 'basilar') for (const s of [-1, 1]) { put(pre, flip(get('va', s)), a0, R * .8); const e = put(post, get('p1', s), a1, R * .75); put(post, get('p2', s), e, 1.1); put(post, get('cal', s)); put(post, get('pit', s)); put(post, get('sca', s), A(.93), .85); put(pre, get('aic', s), A(.3), .7); put(pre, get('pic', s)); }
  else { put(pre, flip(get('ica', -1)), a0, R * 1.35); put(pre, get('a1', -1), a0, 1.1); const u = put(post, get('sup', -1), a1, R * .85), d = put(post, get('inf', -1), a1, R * .85); for (const id of ['cen', 'apa', 'pre', 'prc', 'orb']) put(post, get(id, -1)); for (const id of ['ppa', 'ang', 'toc', 'pte', 'mte', 'ate']) put(post, get(id, -1)); void u; void d; }
  return { pre, post };
})();
let art; const queue = new Map();
export function drawMra(cv, q) {
  if (!art) { const first = !queue.size; queue.set(cv, q); if (first) arteries().then(a => { art = a; for (const [c, v] of queue) drawMra(c, v); queue.clear(); }).catch(() => {}); return; }
  const S = SITES[q.site], up = q.site === 'basilar', A = spline(AXIS[q.site]), { pre, post } = around(q.site, art), buf = new Float32Array(90000), sick = q.where === 'parent' ? q.narrow / 100 : 0, far = 1 - .45 * clamp((sick - .55) / .3);
  for (let i = 0; i < buf.length; i++) buf[i] = Math.max(pre[i], post[i] * far);
  // the artery itself: how much blood each ray crosses
  VIEW[q.site].forEach((V, v) => { const dim = up ? 1 - v : v, sg = up ? (v ? -1 : 1) : (v ? 1 : 1), N = 420;
    for (let i = 0; i <= N; i++) { const s = i / N * S.length, p = A(i / N), [x0, y0] = V.at(...p), poly = []; for (let a = 0; a < 360; a += 10) poly.push(lumenAt(q, s, a));
      // [toward 0 degrees, toward 90 degrees] on the axis across the vessel: basilar [back, left], M1 [up, back]
      const fast = clamp((sick - .5) / .35) * clamp((q.len / 2 + 2 - Math.abs(s - q.pos - 1)) / 3), k = (s < q.pos ? 1 : far) * (1 - .5 * fast);
      for (let j = -10; j <= 10; j++) { const e = j / (S.r * 4); let lo = 9, hi = -9; for (let m = 0; m < poly.length; m++) { const a = poly[m], b = poly[(m + 1) % poly.length], ea = a[dim], eb = b[dim]; if ((ea - e) * (eb - e) <= 0 && ea !== eb) { const z = mix(a[1 - dim], b[1 - dim], (e - ea) / (eb - ea)); lo = Math.min(lo, z); hi = Math.max(hi, z); } } if (hi <= lo) continue;
        const h = Math.min(1, ((hi - lo) / 2) ** .6) * k, x = Math.round(up ? x0 + j : x0), y = Math.round(up ? y0 : y0 + (v ? j : -j)); void sg; if (x < 0 || y < 0 || x >= V.w || y >= V.h) continue; const n = (y + V.y) * 300 + x + V.x; if (h > buf[n]) buf[n] = h; } } });
  const back = made['mra' + q.site] ||= Float32Array.from({ length: 90000 }, (_, i) => { const x = i % 300, y = i / 300 | 0; return 30 + 16 * cloud(x / 34 + 3, y / 34) + 13 * cloud(x / 9, y / 9 + 8) + 9 * (cloud(x / 2.4, y / 2.4) - .5); });
  const g = fit(cv, 300, 300), im = document.createElement('canvas'); im.width = im.height = 300; const x = im.getContext('2d'), d = x.createImageData(300, 300);
  for (let i = 0; i < buf.length; i++) { const e = Math.max(back[i], back[i] * .5 + buf[i] * 218 + (rnd(i) - .5) * 14); d.data.set([e, e, e, 255], i * 4); } x.putImageData(d, 0, 0);
  const k = cv.width / 300; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.filter = `blur(${.7 * k}px)`; g.drawImage(im, 0, 0, 300, 300); g.filter = 'none'; g.fillStyle = '#161617'; up ? g.fillRect(149, 0, 2, 300) : g.fillRect(0, 149, 300, 2);
  g.font = type(cv, 13); g.fillStyle = '#fff'; g.shadowColor = '#000'; g.shadowBlur = 5; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; for (let i = 0; i < 2; i++) if (up) { g.fillText('Front', 6, 292); g.fillText('Left side', 157, 292); } else { g.fillText('Front', 6, 141); g.fillText('Top', 6, 292); } g.shadowBlur = 0;
}

/* ---------- DWI ---------- */
// Slices of a real, healthy brain. left edge, top edge and pixel size in mm; x grows to the patient's right, y forward, z up.
const BOX = { b36: [48.38, 28.38, .1875, 512, 564], b32: [48.38, 28.38, .1875, 512, 564], b28: [48.38, 28.38, .1875, 512, 564], b24: [48.38, 28.38, .1875, 512, 564], b20: [48.38, 28.38, .1875, 512, 564], b0: [76.12, 69.62, .25, 606, 744], m6: [74.62, 71.12, .25, 603, 741], m16: [72.38, 70.38, .25, 582, 714], m26: [71.62, 66.62, .25, 579, 684], m36: [67.12, 62.88, .25, 540, 636], mc: [73.12, 74.88, .25, 561, 480] };
export const SLICES = { basilar: [['b36', -36, 'Lowest pons'], ['b32', -32, 'Lower pons'], ['b28', -28, 'Middle pons'], ['b24', -24, 'Upper pons'], ['b20', -20, 'Top of the pons'], ['b0', 2, 'Thalamus and occipital lobes']], mca: [['mc', -2, 'From the front'], ['m6', 6, 'Basal ganglia'], ['m16', 16, 'Lateral ventricles'], ['m26', 26, 'Above the basal ganglia'], ['m36', 36, 'Centrum semiovale']] };
const Z = [-36, -32, -28, -24, -20], MID = 1;
/** Infarcts as rounded sticks in mm: [[x, y, z, radius], ...]. The patient's left has the smaller x. */
export function lesions(q, o) {
  const L = [], cut = (p, f) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(f * n)), t = f * n - i; return [p[i].map((v, k) => mix(v, p[i + 1][k], t)), ...p.slice(i + 1)]; };
  const way = b => { const s = b.side === 'left' ? -1 : 1;
    if (b.kind === 'paramedian') return [[MID + s * 4.1, -11, Z[b.level], 3.3], [MID + s * 3.8, -19, Z[b.level] + .4, 3], [MID + s * 3, -28.5, Z[b.level] + .6, 2.1]];
    if (b.kind === 'short') return [[MID + s * 11, -13.5, Z[b.level], 2.8], [MID + s * 10, -21, Z[b.level] + .4, 2.4]];
    if (q.site === 'basilar') return [[MID + s * 16, -20, Z[b.level], 2.8], [MID + s * 12.6, -28, Z[b.level] + .6, 2.4]];
    const i = b.level, e = i > 2 ? i - 3 : i; return i > 2 ? [[-22 - e * 1.4, 0, -4, 2.4], [-26 - e, -2 - e * 2, 6, 3.6], [-26 - e * .5, -3 - e * 3, 16, 3.9], [-23.5, -4 - e * 3.4, 27, 3.4]] : [[-15 - e * 1.6, 3, -4, 2], [-18 - e * 1.4, 2 - e, 5, 2.8], [-19 - e, 2 - e * 2, 13, 2.9], [-18.5, 1 - e * 2, 19, 2.2]]; };
  for (const b of o.shut) L.push(way(b)); for (const b of o.deep) L.push(cut(way(b), .74).map(p => [p[0], p[1], p[2], q.site === 'mca' ? 2.5 : 1.8]));
  if (o.emboli) L.push(...(q.site === 'basilar' ? [[[34, -42, -36, 3]], [[-30, -58, -32, 2.6]], [[-36, -46, -28, 2.4]], [[27, -62, -28, 2.8]], [[14, -92, 2, 4]], [[-10, -14, 2, 2.6]], [[-17, -84, 2, 3]]] : [[[-58, -22, 16, 3.4]], [[-54, 14, 16, 2.6]], [[-56, -40, 26, 3.6]], [[-50, 14, 26, 2.8]], [[-46, -28, 36, 3]], [[-42, 22, 36, 2.4]], [[-60, -30, 6, 2.8]], [[-58, -3, 22, 3]]]));
  if (o.low) L.push(...(q.site === 'basilar' ? [[[33, -56, -36, 2.4]], [[-33, -56, -36, 2.6]], [[34, -52, -32, 2.4]], [[-34, -54, -32, 2.2]], [[6, -9, -20, 2.4]], [[28, -76, 2, 2.6]], [[-28, -76, 2, 2.8]]] : [[[-22, 25, 36, 2]], [[-26, 15, 36, 2.9]], [[-24, 3, 36, 2.2]], [[-28, -9, 36, 3.4]], [[-25, -24, 36, 2.4]], [[-29, -31, 36, 1.9]], [[-27, 20, 26, 2.2]], [[-30, -33, 26, 2.8]], [[-26, -2, 31, 2.4]]]));
  return L;
}
/** How far a point is from the edge of an infarct, in mm. Below 0 is inside. */
export const inside = (P, x, y, z) => { let d = 99; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[Math.min(i + 1, P.length - 1)], u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], n = u[0] ** 2 + u[1] ** 2 + u[2] ** 2, t = n ? clamp(((x - A[0]) * u[0] + (y - A[1]) * u[1] + (z - A[2]) * u[2]) / n) : 0; d = Math.min(d, Math.hypot(x - A[0] - u[0] * t, y - A[1] - u[1] * t, z - A[2] - u[2] * t) - mix(A[3], B[3], t)); } return d; };
/** The slice that shows most of it, so that the page can open there. */
export function bestSlice(q, L) { let best = [0, q.site === 'mca' ? 1 : 2]; SLICES[q.site].forEach(([k, z], i) => { let n = 0; for (const P of L) for (const p of P) if (k === 'mc' ? P.length > 1 && Math.abs(p[1] - z) < p[3] + 2 : Math.abs(p[2] - z) < p[3]) n += p[3] / (P.length > 1 ? P.length : 1) + (k === 'mc' ? -.2 : 0); if (n > best[0] + .01) best = [n, i]; }); return best[1]; }
const cache = {}, pic = k => cache[k] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0); ok(g.getImageData(0, 0, c.width, c.height)); }; i.onerror = no; i.src = own(`scans/${k}.webp`); });
export async function drawDwi(cv, q, L, i) {
  const [k, plane] = SLICES[q.site][i], token = cv.token = {}, src = await pic(k); if (cv.token !== token) return; const [x0, y0, sp, w, h] = BOX[k], out = new ImageData(new Uint8ClampedArray(src.data), w, h), D = out.data;
  for (let n = 0; n < D.length; n += 4) { const v = D[n] * .8; D[n] = D[n + 1] = D[n + 2] = v; }
  for (const P of L) { const co = k === 'mc', r = Math.max(...P.map(p => p[3])) + 3, X = P.map(p => p[0]), Y = P.map(p => p[co ? 2 : 1]), a = Math.max(0, Math.floor((x0 - Math.max(...X) - r) / sp)), b = Math.min(w - 1, Math.ceil((x0 - Math.min(...X) + r) / sp)), c = Math.max(0, Math.floor((y0 - Math.max(...Y) - r) / sp)), e = Math.min(h - 1, Math.ceil((y0 - Math.min(...Y) + r) / sp));
    for (let y = c; y <= e; y++) for (let x = a; x <= b; x++) { const mx = x0 - x * sp, my = y0 - y * sp, wob = Math.sin(mx * .62 + my * .35 + P[0][1]) + .7 * Math.sin(my * .55 - mx * .4 + P[0][0]), d = inside(P, mx, co ? plane : my, co ? my : plane) + wob * .55 + (cloud(mx * .7 + 60, my * .7 + 60) - .5) * 1.8, f = clamp(.5 - d / 2.4); if (!f) continue;
      const n = (y * w + x) * 4, t = clamp((src.data[n] - 34) / 50), v = D[n] + (206 + 40 * cloud(mx * .45 + 90, my * .45 + 90) + (src.data[n] - 110) * .5 - D[n]) * f * f * (3 - 2 * f) * t * .96; if (v > D[n]) D[n] = D[n + 1] = D[n + 2] = v; } }
  cv.width = w; cv.height = h; cv.getContext('2d').putImageData(out, 0, 0);
}
