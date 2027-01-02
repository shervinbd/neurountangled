/* The beating left heart, cut open: a painted picture (build/heart.py) that bends with each beat, with the valves, blood and growths drawn on top.
   It is a teaching drawing. Timing follows a normal beat at 70 a minute: a short pause with all valves closed, ejection, relaxation, early filling, rest, atrial kick. */
import { rng, fit, lump } from './draw.js?v=20261227refs3';
export const HEART = [420, 440];
const TAU = Math.PI * 2, BEAT = .86, FONT = '"Figtree",system-ui,sans-serif', mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, step = (a, b, v) => ease((v - a) / (b - a)), P = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
const key = K => p => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const [a, x] = K[i], [b, y] = K[i + 1]; return mix(x, y, ease((p - a) / (b - a))); };
const SQUEEZE = key([[0, 0], [.05, .06], [.34, 1], [.42, .94], [.58, .28], [.82, .14], [1, 0]]), OPEN = key([[0, 0], [.43, 0], [.5, 1], [.64, .42], [.8, .4], [.89, .78], [.995, 0], [1, 0]]), OUT = key([[0, 0], [.045, 0], [.1, 1], [.3, .85], [.365, 0], [1, 0]]), KICK = key([[0, .8], [.12, .1], [.4, 0], [.82, 0], [.95, 1], [1, .8]]), FILL = key([[0, 0], [.36, 1], [.44, .9], [.62, .1], [1, 0]]);
/* how much blood has crossed a valve so far in this beat, 0 to 1 */
const sum = f => { const A = [0]; for (let i = 0; i < 100; i++) A.push(A[i] + f((i + .5) / 100)); const all = A[100]; return p => { const x = clamp(p) * 100, i = Math.min(99, x | 0); return mix(A[i], A[i + 1], x - i) / all; }; };
const inSum = sum(OPEN), outSum = sum(OUT), phase = t => { const n = Math.floor(t / BEAT); return [n, t / BEAT - n]; }, passed = (f, t) => { const [n, p] = phase(t); return n + f(p); };
export function beat(t) { const p = phase(t)[1]; return { p, open: OPEN(p), squeeze: SQUEEZE(p), out: OUT(p), kick: KICK(p), fill: FILL(p) }; }

/* Where a point of the resting heart is now. The base moves down toward the apex, the walls thicken inward, the atrium fills and empties. */
const HALF = [[184, 92], [232, 99], [284, 99], [338, 80], [384, 42], [402, 8], [440, 4]], half = y => { let i = 0; while (i < HALF.length - 2 && y > HALF[i + 1][0]) i++; const [a, u] = HALF[i], [b, v] = HALF[i + 1]; return mix(u, v, clamp((y - a) / (b - a))); };
export function bend(x, y, b) {
  const q = b.squeeze, down = y > 190 ? clamp((400 - y) / 210) : 1 - step(0, 1, (190 - y) / 165); let u = x, v = y + 15 * q * down;
  const w = step(180, 240, y), r = x - 206, a = Math.abs(r), h = half(y);
  if (w) { const f = a < h ? .27 * a : a < h + 21 ? mix(.27 * h, .075 * h, (a - h) / 21) : .075 * h * clamp(1 - (a - h - 21) / 30); u -= Math.sign(r) * f * q * w; v -= 10 * q * step(300, 400, y) * (1 - step(400, 424, y)); }
  const at = (1 - step(1, 1.55, Math.hypot((x - 285) / 90, (y - 118) / 74))) * step(192, 216, x) * (1 - step(168, 196, y)); if (at) { const z = .05 * b.fill - .075 * b.kick; u += (x - 285) * z * at; v += (y - 118) * z * at; }
  if (x < 200 && y < 186) u += (x - 150) * .07 * b.out * step(200, 188, x);
  return [u, v];
}
let pic, G; export const loadHeart = () => pic ||= fetch('img/heart.webp').then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).then(im => pic = im).catch(e => { pic = null; throw e; });
const NX = 42, NY = 44;
function setup() {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return { cv: null };
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a,b;varying vec2 u;void main(){u=b;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 u;uniform sampler2D s;void main(){gl_FragColor=vec4(texture2D(s,u).rgb,1.);}')); gl.linkProgram(pr); gl.useProgram(pr);
  const uv = [], ix = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) uv.push(i / NX, j / NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const k = j * (NX + 1) + i; ix.push(k, k + 1, k + NX + 1, k + 1, k + NX + 2, k + NX + 1); }
  const put = (n, d, how) => { const o = gl.createBuffer(), l = gl.getAttribLocation(pr, n); gl.bindBuffer(gl.ARRAY_BUFFER, o); gl.bufferData(gl.ARRAY_BUFFER, d, how); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return o; };
  put('b', new Float32Array(uv), gl.STATIC_DRAW); const at = new Float32Array(uv.length), buf = put('a', at, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  cv.addEventListener('webglcontextlost', () => { G = null; }); return { cv, gl, at, buf, n: ix.length };
}
function flesh(g, w, h, b) {
  const [W, H] = HEART; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); if (!pic || pic.then) return; G ||= setup(); if (!G.cv) { g.drawImage(pic, 0, 0, W, H); return; }
  const { cv, gl, at, buf, n } = G; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h);
  let k = 0; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const [x, y] = bend(i / NX * W, j / NY * H, b); at[k++] = x / W; at[k++] = y / H; }
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, at); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); g.drawImage(cv, 0, 0, W, H);
}

/* ---------- valves ---------- */
const cub = (c, k) => { const j = 1 - k, [a, b, d, e] = c; return [0, 1].map(m => j * j * j * a[m] + 3 * j * j * k * b[m] + 3 * j * k * k * d[m] + k * k * k * e[m]); };
const hue = (a, b, k) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], clamp(k)))).join()})`, CREAM = [240, 218, 196], ROSE = [168, 104, 92], DARK = [92, 40, 40];
/* the mitral ring: the near ends are where the cut passes, the far side curves up behind */
const ring = (A, B, u) => [mix(A[0], B[0], u) + 1.5 * Math.sin(u * TAU), mix(A[1], B[1], u) - 15 * Math.sin(u * Math.PI)];
const SHUT = [[[0, 0], [17, 3], [45, 1], [54, 17]], [[0, 0], [-13, 2], [-33, 1], [-42, 17]]], WIDE = [[[0, 0], [5, 19], [3, 41], [15, 60]], [[0, 0], [-1, 13], [-1, 28], [-11, 42]]], MEET = .57, FAR = 16;
function mitral(t) {
  const b = beat(t), late = beat(t - .022), A = bend(203, 190, b), B = bend(301, 191, b), slices = [0, 1].map(m => { const H0 = m ? B : A, o = b.open, e = late.open, far = ring(A, B, MEET), S = [];
    for (let i = 0; i <= FAR; i++) { const d = i / FAR, hinge = ring(A, B, m ? mix(1, MEET, d) : MEET * d), flap = Math.sin(t * 31 + m * 2) * 1.1 * o * (1 - o) * 4, near = SHUT[m].map((q, j) => { const k = j < 3 ? o : e, z = WIDE[m][j]; return [mix(q[0], z[0], k) + (j === 3 ? flap : 0), mix(q[1], z[1], k)]; });
      const s = 1 - d ** 2.2, lobes = (m ? 2.6 : 1.3) * Math.abs(Math.sin(d * Math.PI * (m ? 3 : 1.5))); S.push(near.map((q, j) => [hinge[0] + q[0] * s + (j / 3) * (far[0] - hinge[0]) * (1 - s), hinge[1] + q[1] * mix(1, .45, d) + (j === 3 ? lobes * (1 - d) : 0)])); } return S; });
  return { A, B, b, slices };
}
function sheet(g, S, m, o) { // the leaflet behind the cut, from far to near
  const N = 12; for (let i = S.length - 2; i >= 0; i--) for (let j = 0; j < N; j++) { const k = j / N, k2 = (j + 1) / N, a = cub(S[i], k), b = cub(S[i], k2), c = cub(S[i + 1], k2), d = cub(S[i + 1], k), slope = (b[0] - a[0]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1), lit = .64 - i * .031 + .2 * Math.abs(slope) - (m ? 0 : .1 * o) - .16 * k * o + .035 * Math.sin(i * .9 + m);
    g.fillStyle = g.strokeStyle = hue(lit < .5 ? DARK : ROSE, lit < .5 ? ROSE : CREAM, lit < .5 ? lit * 2 : lit * 2 - 1); g.lineWidth = .6; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.closePath(); g.fill(); g.stroke(); }
}
function ribbon(g, f, w0, w1, end = 1.15) { // a cut edge: thick, pale, lit from the upper left
  const L = [], R = [], M = [], n = 18; for (let i = 0; i <= n; i++) { const k = i / n, p = f(k), q = f(Math.min(1, k + .02)), o = f(Math.max(0, k - .02)), dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1, w = mix(w0, w1, Math.sin(k * Math.PI / 2)) * (k > .86 ? mix(1, end, (k - .86) / .14) : 1) / 2; L.push([p[0] - dy / l * w, p[1] + dx / l * w]); R.push([p[0] + dy / l * w, p[1] - dx / l * w]); M.push(p); }
  g.save(); g.shadowColor = '#1a0506b0'; g.shadowBlur = 5; g.shadowOffsetX = 1.5; g.shadowOffsetY = 2.5; g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); const e = M[n]; g.quadraticCurveTo(e[0] + (e[0] - M[n - 1][0]) * .5, e[1] + (e[1] - M[n - 1][1]) * .5, ...R[n]); R.slice(0, n).reverse().forEach(p => g.lineTo(...p)); g.closePath(); g.fillStyle = '#d3a68e'; g.fill(); g.restore(); g.strokeStyle = '#8c5548'; g.lineWidth = .7; g.stroke();
  g.beginPath(); M.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] - .4, p[1] - .5)); g.strokeStyle = '#f6e2cf'; g.lineWidth = Math.min(w0, w1) * .5; g.stroke();
}
function chords(g, V, back) {
  const { b, slices: S } = V, tips = [[166, 313], [176, 327], [254, 315], [245, 331]].map(p => bend(...p, b)), o = b.open; g.lineCap = 'round';
  for (const m of [0, 1]) for (let i = 0; i < (back ? 11 : 7); i++) { const R = rng(i * 31 + m * 7 + (back ? 400 : 1)), d = back ? 1 + (R() * 11 | 0) : 0, k = back ? .82 + .18 * R() : [1, .98, .93, .86, .76, .66, .55][i], e = cub(S[m][d], k), s = tips[(back && d > 6 ? 2 - 2 * m : 2 * m) + (R() > .45 ? 0 : 1)], x = s[0] + (R() - .5) * 7, y = s[1] + R() * 3, sag = (4 + 9 * o) * (R() - .3) * (m ? 1 : -1), c = [(x + e[0]) / 2 + sag, (y + e[1]) / 2 + 3 * o];
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(...c, ...e); const w = back ? .45 : i > 4 ? 1.05 : .6 + .3 * R(); g.lineWidth = w + .8; g.strokeStyle = '#2a0a0c70'; g.stroke(); g.lineWidth = w; g.strokeStyle = back ? '#a97e70cc' : '#dfc0ad'; g.stroke();
    if (!back && i < 5) { const f = [mix(c[0], e[0], .55), mix(c[1], e[1], .55)], z = cub(S[m][0], Math.max(.5, k - .09)); g.beginPath(); g.moveTo(...f); g.quadraticCurveTo(mix(f[0], z[0], .5), mix(f[1], z[1], .4), ...z); g.lineWidth = .5; g.strokeStyle = '#d8b9a6cc'; g.stroke(); } }
}
function aortic(g, b, t) {
  const o = b.out, L = bend(127, 193, b), R = bend(187, 191, b), c = [(L[0] + R[0]) / 2 - .5, L[1] - 11], buzz = Math.sin(t * 40) * .8 * o;
  // the third cusp, at the back
  const top = mix(-9, -35, o); g.beginPath(); g.moveTo(L[0] + 3, L[1] - 24); g.quadraticCurveTo(c[0], L[1] + mix(16, 5, o), R[0] - 3, R[1] - 24); g.quadraticCurveTo(c[0] + 9, L[1] + top - mix(-4, 4, o), c[0], L[1] + top); g.quadraticCurveTo(c[0] - 9, L[1] + top - mix(-4, 4, o), L[0] + 3, L[1] - 24); const k = g.createLinearGradient(0, L[1] - 34, 0, L[1] + 6); k.addColorStop(0, '#e0bba4'); k.addColorStop(1, '#a3665a'); g.fillStyle = k; g.globalAlpha = .92; g.fill(); g.globalAlpha = 1; g.strokeStyle = '#7e463d'; g.lineWidth = .7; g.stroke();
  for (const [h, s] of [[L, 1], [R, -1]]) { const w = s * (c[0] - h[0]), A = [h, [h[0] + s * mix(5, 1, o), h[1] + mix(9, -9, o)], [h[0] + s * mix(w - 4, -2, o), h[1] + mix(5, -22, o)], [h[0] + s * mix(w - 1.2, 6 + buzz, o), h[1] + mix(-14, -37, o)]]; ribbon(g, k => cub(A, k), 3.6, 2.4, 1.5); }
}

/* ---------- blood ---------- */
const bez = (Q, k) => { const n = Q.length - 1, x = clamp(k, 0, .9999) * n, i = x | 0, f = x - i, q = j => Q[clamp(j, 0, n)], [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1, 2].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f)); };
const IN = [[[408, 72, 7], [352, 90, 8], [308, 112, 30], [268, 150, 34], [257, 196, 26], [252, 250, 26], [236, 312, 34], [206, 356, 40], [176, 338, 40]], [[412, 138, 6], [354, 134, 7], [312, 128, 26], [274, 156, 30], [257, 198, 24], [250, 252, 26], [228, 318, 34], [196, 356, 38], [170, 326, 38]]], AWAY = [[232, 336, 44], [196, 342, 48], [166, 296, 40], [156, 244, 28], [156, 196, 22], [155, 158, 25], [149, 112, 23], [144, 56, 23], [147, -8, 23], [152, -30, 23]];
const CELLS = Array.from({ length: 420 }, (_, i) => { const R = rng(i * 77 + 5); return { away: i % 9 < 4, k: R(), side: R() * 2 - 1, z: R(), w: R() * TAU, path: R() < .5 ? 0 : 1 }; });
function cell(c, t) { const k = (c.k + passed(c.away ? outSum : inSum, t) / 2.6) % 1, [x, y, w] = bez(c.away ? AWAY : IN[c.path], k), j = 1.6; return [x + c.side * w + Math.sin(t * 2.3 + c.w) * j, y + Math.cos(t * 1.9 + c.w * 2) * j, k]; }
function blood(g, t, b, near) {
  g.lineCap = 'round'; for (const c of CELLS) { if (c.z > .55 !== near) continue; const p = cell(c, t), q = cell(c, t - .017); if (p[2] < q[2]) continue; const fade = Math.min(1, p[2] / .06, (1 - p[2]) / .14), u = bend(p[0], p[1], b), v = bend(q[0], q[1], b), s = .85 + .75 * c.z, far = Math.hypot(u[0] - v[0], u[1] - v[1]);
    if (far > 1.5) for (const [k, a, w] of [[1, .22, 1.5], [.5, .3, 1.9]]) { g.globalAlpha = fade * a * (near ? 1 : .7); g.beginPath(); g.moveTo(mix(u[0], v[0], k), mix(u[1], v[1], k)); g.lineTo(...u); g.lineWidth = s * w; g.strokeStyle = '#c4312b'; g.stroke(); }
    g.globalAlpha = fade * (near ? .9 : .55); g.fillStyle = near ? '#b3221f' : '#7d1a1b'; g.beginPath(); g.ellipse(u[0], u[1], s, s * (.62 + .38 * Math.abs(Math.sin(t * 3 + c.w))), c.w + t, 0, TAU); g.fill(); if (near) { g.fillStyle = '#e07a6a'; g.globalAlpha = fade * .6; g.beginPath(); g.arc(u[0] - s * .3, u[1] - s * .35, s * .32, 0, TAU); g.fill(); } } g.globalAlpha = 1;
}
function jet(g, x, y, t, a) { // blood that leaks back through a hole, in blue so that it stands out
  if (a <= .02) return; g.save(); g.globalCompositeOperation = 'lighter'; const tip = [x + 34, y - 112], j = g.createRadialGradient(x, y, 1, x + 14, y - 50, 78); j.addColorStop(0, `rgba(70,170,230,${.5 * a})`); j.addColorStop(.55, `rgba(40,120,200,${.17 * a})`); j.addColorStop(1, 'rgba(20,80,160,0)');
  g.beginPath(); g.moveTo(x - 1.5, y); g.bezierCurveTo(x, y - 40, x - 14, y - 74, x - 2, tip[1] + 6); g.quadraticCurveTo(tip[0] - 8, tip[1] - 12, tip[0] + 16, tip[1] + 14); g.bezierCurveTo(x + 38, y - 60, x + 10, y - 30, x + 2.5, y); g.fillStyle = j; g.fill();
  for (let i = 0; i < 90; i++) { const R = rng(i * 13 + 3), k = (R() + t * (1.9 + R())) % 1, s = (R() - .5) * 2, r = k * 112, an = -1.3 + s * .36 * (.35 + k) + Math.sin(t * 17 + i) * .16 * k; g.fillStyle = `rgba(140,215,255,${a * (1 - k) * .75})`; g.beginPath(); g.arc(x + Math.cos(an) * r, y + Math.sin(an) * r, .9 + 1.5 * k, 0, TAU); g.fill(); } g.restore();
}

/* ---------- growths ---------- */
function clump(g, x, y, r, seed, C, turn) { // one lobe: a rough body, then soft grains with their own light
  const c = g.createRadialGradient(x - r * .4, y - r * .5, r * .1, x, y, r * 1.25); c.addColorStop(0, C[0]); c.addColorStop(.5, C[1]); c.addColorStop(1, C[2]); g.fillStyle = c; lump(g, x, y, r, seed, .5, .88, turn); g.fill();
  const R = rng(seed * 5 + 1), n = Math.min(34, 8 + r * 2.4 | 0); for (let i = 0; i < n; i++) { const a = R() * TAU + turn, d = r * (.15 + .82 * R() ** .6), s = r * (.12 + .2 * R() ** 2), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d * .9, lit = clamp(.52 - (Math.cos(a) * .45 + Math.sin(a) * .6) * d / r * .75 + (R() - .5) * .25), red = R() < .16;
    const e = g.createRadialGradient(u - s * .4, v - s * .45, s * .05, u, v, s * 1.15), top = red ? C[3] : lit > .55 ? C[0] : C[1]; g.globalAlpha = .35 + .5 * lit; e.addColorStop(0, top); e.addColorStop(.55, red ? C[3] : C[1]); e.addColorStop(1, C[2]); g.fillStyle = e; lump(g, u, v, s, seed + i, .45); g.fill(); } g.globalAlpha = 1;
}
const RAW = ['#ead2a4', '#b98a5c', '#6b3a2a', '#8e3226'], WART = ['#f6dccb', '#cf9682', '#80473b', '#b06a5c'];
/* the free edge of the front leaflet, and how open the valve is */
const tipAt = t => { const b = beat(t), h = bend(203, 190, b), c = SHUT[0].map((q, j) => P(q, WIDE[0][j], j < 3 ? b.open : beat(t - .022).open)).map(q => [h[0] + q[0], h[1] + q[1]]); return [cub(c, .93), b.open]; };
function infected(g, t, r) { // lobes hang on the free edge and follow it late, the outer ones latest
  const L = [[.05, .56, 11], [.45, .5, 23], [.55, .44, 17], [.9, .48, 19], [1, .36, 27], [1.32, .38, 33], [1.7, .27, 39]], side = [0, .42, -.45, .08, .55, -.22, .1], [e] = tipAt(t); let last = null; const at = L.map(([d, f, seed], i) => { const o = tipAt(t - .01 - d * .026)[1], want = mix(-1.75, 1.2, ease(o * 1.15)) + Math.sin(t / BEAT * TAU * 2 + d) * .1 * d, a = last == null ? want : clamp(want, last - .3, last + .3), k = d * r, w = side[i] * r; last = a; return [e[0] + Math.cos(a) * k - Math.sin(a) * w, e[1] + Math.sin(a) * k + Math.cos(a) * w, f * r, seed, a]; });
  g.lineCap = 'round'; const web = (col, k) => { for (let i = 6; i > 0; i--) for (const j of [i - 1, Math.max(0, i - 2)]) { const a = at[i], b = at[j]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = Math.min(a[2], b[2]) * k; g.strokeStyle = col; g.stroke(); } };
  g.save(); g.shadowColor = '#14040599'; g.shadowBlur = 7; g.shadowOffsetX = 2; g.shadowOffsetY = 3; g.fillStyle = RAW[2]; for (const a of at) { lump(g, a[0], a[1], a[2], a[3], .5, .88, a[4]); g.fill(); } g.restore(); web(RAW[2], 1.5); web('#94643f', 1.1);
  for (const i of [6, 5, 4, 3, 2, 1, 0]) clump(g, ...at[i].slice(0, 4), RAW, at[i][4]);
  const R = rng(8); for (let i = 0; i < 14; i++) { const a = at[i % 7], an = R() * TAU, l = a[2] * (1.05 + .45 * R()), w = .2 * Math.sin(t * 9 + i); g.beginPath(); g.moveTo(a[0] + Math.cos(an) * a[2] * .6, a[1] + Math.sin(an) * a[2] * .6); g.quadraticCurveTo(a[0] + Math.cos(an + .3) * l, a[1] + Math.sin(an + .3) * l, a[0] + Math.cos(an + w) * l * 1.2, a[1] + Math.sin(an + w) * l * 1.2); g.lineWidth = .6; g.strokeStyle = '#dcc093b0'; g.stroke(); }
}
function sterile(g, V, r, near) { // smooth beads on the atrial side, along the line where the leaflets meet
  const L = near ? [[0, 0, .76, .5, 37], [1, 0, .74, .42, 43], [0, 0, .93, .72, 31], [1, 0, .92, .62, 41]] : [[0, 9, .85, .3, 51], [1, 9, .85, .28, 53], [0, 6, .85, .4, 57], [1, 6, .85, .36, 59], [0, 3, .86, .5, 61], [1, 3, .86, .44, 67]];
  for (const [m, d, k, f, seed] of L) { const c = V.slices[m][d], p = cub(c, k), q = cub(c, k - .06), dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1, s = m ? -1 : 1, n = r * f, x = p[0] + s * dy / l * n * .62, y = p[1] - s * dx / l * n * .62; g.save(); g.shadowColor = '#1a050688'; g.shadowBlur = 4; g.shadowOffsetX = 1.5; g.shadowOffsetY = 2; g.fillStyle = WART[2]; lump(g, x, y, n, seed, .25, .85); g.fill(); g.restore();
    const z = g.createRadialGradient(x - n * .35, y - n * .4, n * .08, x, y, n * 1.1); z.addColorStop(0, WART[0]); z.addColorStop(.5, WART[1]); z.addColorStop(1, WART[2]); g.fillStyle = z; lump(g, x, y, n, seed, .25, .85); g.fill(); const R = rng(seed); for (let i = 0; i < 4; i++) { const a = R() * TAU, u = x + Math.cos(a) * n * .5, v = y + Math.sin(a) * n * .4, w = n * (.28 + .16 * R()), e = g.createRadialGradient(u - w * .4, v - w * .4, .2, u, v, w); e.addColorStop(0, WART[0]); e.addColorStop(1, '#cf968200'); g.fillStyle = e; g.beginPath(); g.arc(u, v, w, 0, TAU); g.fill(); } }
}

/* s: { kind: 'infected' | 'sterile' | 'none', size in mm, damage 0-1, emboli: [[start time, seed]] } */
export function drawHeart(cv, t, s) {
  const [W, H] = HEART, g = fit(cv, W, H), b = beat(t), V = mitral(t), r = s.size * 1.2, S = V.slices; g.lineJoin = 'round'; flesh(g, cv.width, cv.height, b);
  blood(g, t, b, false); aortic(g, b, t); chords(g, V, true); sheet(g, S[1], 1, b.open); sheet(g, S[0], 0, b.open);
  const hole = s.damage > .05 ? cub(S[0][2], .56) : null; if (hole) { const h = 1.6 + 3.2 * s.damage; g.fillStyle = '#7d3a2f'; lump(g, ...hole, h + 1.4, 7, .5, .7); g.fill(); g.fillStyle = '#22070a'; lump(g, ...hole, h, 7, .5, .7); g.fill(); }
  if (s.kind === 'sterile' && r > 0) sterile(g, V, r, false); chords(g, V, false); for (const m of [1, 0]) ribbon(g, k => cub(S[m][0], k), 6, 3.8, 1.3);
  if (hole) jet(g, ...hole, t, s.damage * b.squeeze ** .5 * (b.p > .02 && b.p < .43 ? Math.sin((b.p - .02) / .41 * Math.PI) ** .6 : 0));
  if (s.kind === 'sterile' && r > 0) sterile(g, V, r, true); if (s.kind === 'infected' && r > 0) infected(g, t, r); blood(g, t, b, true);
  // pieces on their way to the brain: they drift, and each beat pushes them on
  const way = [[246, 206], [228, 262], [196, 316], [167, 270], [157, 214], [156, 168], [150, 112], [144, 52], [148, -24]];
  for (const [t0, seed] of s.emboli || []) { if (t < t0) continue; const k = .16 * (t - t0) + (passed(outSum, t) - passed(outSum, t0)) * .34; if (k > 1) continue; const p = bez(way.map(w => [...w, 0]), k), [x, y] = bend(p[0], p[1], b), h = g.createRadialGradient(x, y, 3, x, y, 14); h.addColorStop(0, '#ffd08aaa'); h.addColorStop(1, '#ffb36b00'); g.fillStyle = h; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); clump(g, x, y, 4.8, seed + 1, s.kind === 'infected' ? RAW : WART, t * 3 + seed); }
  g.font = `600 14px ${FONT}`; g.fillStyle = '#fff'; g.shadowColor = '#000c'; g.shadowBlur = 5; g.textAlign = 'center'; g.fillText('Left atrium', 284, 84); g.fillText('Left ventricle', 206, 372); g.save(); g.translate(147, 78); g.rotate(-Math.PI / 2 + .04); g.fillText('Aorta', 0, 5); g.restore(); g.textAlign = 'start'; g.shadowBlur = 0; g.shadowColor = 'transparent';
}
