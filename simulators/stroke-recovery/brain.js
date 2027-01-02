// The 3D view: a healthy brain, the nerve fibers inside it, and up to two lesions.
import * as THREE from './lib/three.module.min.js';
import { gun } from './model.js?v=20261227refs3'; import { ROWS } from './facts.js?v=20261227refs3';
const V = (x, y, z) => new THREE.Vector3(x, z, -y), MID = V(0, -18, 12), calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const VIEWS = { left: ['Left', -Math.PI / 2, 1.45], right: ['Right', Math.PI / 2, 1.45], front: ['Front', Math.PI, 1.45], top: ['Top', Math.PI, .02] };
const HUE = Object.fromEntries(ROWS.map(r => [r.n, new THREE.Color(r.c).toArray()])), GONE = [.93, .95, 1], RAMP = [[.80, .77, .74], [.98, .80, .36], [.93, .42, .16], [.60, .06, .16]];
export const SHADE = { A: 0x9a5cf0, B: 0x2fa7c9 };

/** Smooth skin around a lesion (surface nets). */
export function skin(T, hard) {
  const { n, nx, ny } = T, D = T.st, b = [1e9, 1e9, 1e9, -1, -1, -1]; for (let i = 0; i < n; i++) if (hard[i]) [i % nx, (i / nx | 0) % ny, i / D[2] | 0].forEach((v, k) => { if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }); if (b[3] < 0) return { P: [], I: [] };
  let s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = hard[i]; const lo = b.slice(0, 3).map(v => Math.max(1, v - 2)), hi = b.slice(3).map((v, k) => Math.min([nx, ny, T.nz][k] - 2, v + 2));
  for (const d of D) { const q = new Float32Array(n); for (let z = lo[2]; z <= hi[2]; z++) for (let y = lo[1]; y <= hi[1]; y++) for (let x = lo[0]; x <= hi[0]; x++) { const i = x + y * nx + z * D[2]; q[i] = (s[i - d] + 2 * s[i] + s[i + d]) / 4; } s = q; }
  const w = hi.map((h, k) => h - lo[k] + 1), id = new Int32Array(w[0] * w[1] * w[2]).fill(-1), at = (x, y, z) => ((z - lo[2]) * w[1] + y - lo[1]) * w[0] + x - lo[0], P = [], I = [], L = .42;
  for (let z = lo[2]; z < hi[2]; z++) for (let y = lo[1]; y < hi[1]; y++) for (let x = lo[0]; x < hi[0]; x++) {
    const i = x + y * nx + z * D[2], S = Array.from({ length: 8 }, (_, c) => s[i + (c & 1) + (c >> 1 & 1) * D[1] + (c >> 2) * D[2]]), m = S.reduce((a, v, c) => a | (v > L) << c, 0); if (!m || m === 255) continue; const p = [0, 0, 0]; let k = 0;
    for (let c = 0; c < 8; c++) for (let d = 0; d < 3; d++) if (!(c >> d & 1)) { const e = c | 1 << d; if ((m >> c & 1) === (m >> e & 1)) continue; const t = (L - S[c]) / (S[e] - S[c]); for (let q = 0; q < 3; q++) p[q] += (c >> q & 1) + (d === q ? t : 0); k++; }
    id[at(x, y, z)] = P.length / 3; const g = [x, y, z].map((v, q) => T.o[q] + (v + p[q] / k) * T.sp); P.push(g[0], g[2], -g[1]);
  }
  for (let z = lo[2] + 1; z < hi[2]; z++) for (let y = lo[1] + 1; y < hi[1]; y++) for (let x = lo[0] + 1; x < hi[0]; x++) { const i = x + y * nx + z * D[2], q = s[i] > L, g = [x, y, z]; for (let d = 0; d < 3; d++) { if (q === s[i + D[d]] > L) continue; const u = (d + 1) % 3, v = (d + 2) % 3, c = (a, e) => { const h = [...g]; h[u] -= a; h[v] -= e; return id[at(...h)]; }, A = c(0, 0), B = c(1, 0), C = c(1, 1), E = c(0, 1); if (Math.min(A, B, C, E) < 0) continue; if (q) I.push(A, B, C, A, C, E); else I.push(A, C, B, A, E, C); } }
  return { P, I };
}

export class Brain {
  constructor(el) { this.el = el; this.lb = el.querySelector('.lb'); this.th = -Math.PI / 2 - .45; this.ph = 1.35; this.r = 330; this.mode = 'fibers'; this.off = new Set(['CC']); this.L = {}; }
  async load(d, T, tr) {
    this.T = T; this.tr = tr; const [p, ix, dep] = await Promise.all([gun(d.p, Int16Array), gun(d.i, Uint32Array), gun(d.d, Uint8Array)]), n = this.n = d.n, q = new Float32Array(n * 3); this.dep = dep; this.vox = new Int32Array(n);
    for (let k = 0; k < n; k++) { const x = p[k * 3] / 100, y = p[k * 3 + 1] / 100, z = p[k * 3 + 2] / 100; q.set([x, z, -y], k * 3); this.vox[k] = T.at([x, y, z]); } this.pos = q;
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const r = this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); const cv = this.cv = r.domElement; cv.tabIndex = 0; cv.id = 'brain-canvas'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '3D brain with nerve fibers and the simulated strokes. Drag or use the arrow keys to turn it.'); this.el.prepend(cv);
    const S = this.sc = new THREE.Scene(); S.add(new THREE.HemisphereLight(0xffffff, 0x55606e, 1.5)); this.key = new THREE.DirectionalLight(0xffffff, 1.9); S.add(this.key, this.key.target); this.key.target.position.copy(MID); this.cam = new THREE.PerspectiveCamera(30, 1, 10, 1500);
    this.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }); this.glass = new THREE.MeshStandardMaterial({ color: 0xcfd0d2, roughness: .5, transparent: true, opacity: .1, depthWrite: false }); this.mesh = new THREE.Mesh(g, this.glass); this.mesh.renderOrder = 5; S.add(this.mesh);
    this.lines = {}; for (const nm of new Set(ROWS.map(r => r.n))) { const b = tr.names.indexOf(nm), ids = []; for (let i = 0; i < tr.n; i++) if (tr.b[i] === b) ids.push(i); const m = tr.m, P = new Float32Array(ids.length * (m - 1) * 6); let o = 0; for (const i of ids) for (let k = 0; k < m - 1; k++) for (const e of [k, k + 1]) { const a = (i * m + e) * 3; P[o++] = tr.P[a]; P[o++] = tr.P[a + 2]; P[o++] = -tr.P[a + 1]; }
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length), 3)); const l = new THREE.LineSegments(G, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .62, depthWrite: false })); l.renderOrder = 2; S.add(l); this.lines[nm] = { ids, G, l }; }
    this.sk = {}; for (const k of 'AB') { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: SHADE[k], roughness: .45, side: THREE.DoubleSide, emissive: SHADE[k], emissiveIntensity: .25 })); m.renderOrder = 1; S.add(m); this.sk[k] = m; }
    this.tag = {}; for (const k of 'AB') { const e = document.createElement('span'); e.className = 'tag t' + k; e.textContent = 'Stroke ' + k; this.lb.append(e); this.tag[k] = e; } this.ends = [0, 1].map(i => { const e = document.createElement('span'); e.className = 'end e' + i; this.lb.append(e); return e; });
    this.bind(cv); this.ok = true; new ResizeObserver(() => this.size()).observe(this.el); this.size();
  }
  bind(c) {
    c.style.touchAction = 'pan-y'; const pt = new Map(); let gap = 0; const end = e => { pt.delete(e.pointerId); gap = 0; };
    c.addEventListener('pointerdown', e => { pt.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType !== 'touch') c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { const s = pt.get(e.pointerId); if (!s) return; const x = e.clientX - s[0], y = e.clientY - s[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(gap / d); gap = d; return; } this.turn(-x * .008, -y * .008); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(n, end); c.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.zoom(Math.exp(e.deltaY * .004)); }, { passive: false });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (!k) return; e.preventDefault(); this.turn(...k); });
  }
  turn(a, b) { this.an = 0; this.th += a; this.ph = Math.min(3, Math.max(.02, this.ph + b)); this.onturn?.(); this.draw(); }
  zoom(f) { this.r = Math.min(420, Math.max(120, this.r * f)); this.draw(); }
  look(k) { const v = VIEWS[k]; this.r = 330; this.go(v[1], v[2]); }
  go(th, ph) { const a = this.th, b = this.ph, id = this.an = Math.random(), t0 = performance.now(); let d = (th - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; if (calm() || !this.ok) { this.th = a + d; this.ph = ph; return this.draw(); } const f = t => { if (this.an !== id) return; const k = Math.min(1, Math.max(0, (t - t0) / 450)), e = k * k * (3 - 2 * k); this.th = a + d * e; this.ph = b + (ph - b) * e; this.draw(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  /** L: {A, B} lesions from Tissue.grow with .cut; act: the one whose fibers and map are shown */
  show(L, act) { this.L = L; this.act = act; if (!this.ok) return; for (const k of 'AB') { const m = this.sk[k], l = L[k]; if (!l) { m.visible = false; m.for = null; continue; } if (m.for !== l) { const { P, I } = skin(this.T, l.hard), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); m.geometry.dispose(); m.geometry = g; m.for = l; } } this.wear(); }
  wear() {
    if (!this.ok) return; const F = this.mode === 'fibers', c = this.L[this.act]?.cut; this.mesh.material = F ? this.glass : this.solid;
    for (const k of 'AB') this.sk[k].visible = !!this.L[k] && F;
    for (const nm in this.lines) { const { ids, G, l } = this.lines[nm]; l.visible = F && !this.off.has(nm); if (!l.visible) continue; const a = G.attributes.color, h = HUE[nm], w = (this.tr.m - 1) * 2; ids.forEach((i, j) => { const v = c?.[i] ? GONE : h; for (let e = 0; e < w; e++) a.array.set(v, (j * w + e) * 3); }); a.needsUpdate = true; }
    if (!F) this.map(); this.draw();
  }
  /** Colors the cortex by the share of nearby fibers that lost their link. */
  map() {
    const L = this.L[this.act]; if (!L) return; const tr = this.tr, S = 4.5, N = [36, 44, 34], O = [-79, -120, -66], tot = new Float32Array(N[0] * N[1] * N[2]), bad = new Float32Array(tot.length), id = (x, y, z) => x + N[0] * (y + N[1] * z);
    for (let i = 0; i < tr.n; i++) for (const k of [0, tr.m - 1]) { const a = (i * tr.m + k) * 3, p = [tr.P[a], tr.P[a + 1], tr.P[a + 2]], c = p.map((v, e) => Math.round((v - O[e]) / S)); if (p[2] < -45) continue; for (let z = -2; z <= 2; z++) for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const g = [c[0] + x, c[1] + y, c[2] + z]; if (g.some((v, e) => v < 0 || v >= N[e])) continue; const q = g.map((v, e) => O[e] + v * S), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2; if (d > 121 || q[0] * p[0] < 0) continue; const w = Math.exp(-d / 40), j = id(...g); tot[j] += w; if (L.cut[i]) bad[j] += w; } }
    const n = this.n, w = new Float32Array(n), P = this.pos; for (let i = 0; i < n; i++) { const g = [P[i * 3], -P[i * 3 + 2], P[i * 3 + 1]].map((v, e) => (v - O[e]) / S), f = g.map(Math.floor); let a = 0, b = 0; for (let e = 0; e < 8; e++) { const q = [e & 1, e >> 1 & 1, e >> 2], c = q.map((v, k) => f[k] + v); if (c.some((v, k) => v < 0 || v >= N[k])) continue; const u = q.reduce((s, v, k) => s * (v ? g[k] - f[k] : 1 - g[k] + f[k]), 1), j = id(...c); a += u * bad[j]; b += u * tot[j]; } w[i] = a / (b + .35); }
    const C = this.g.attributes.color, col = [0, 0, 0], v = new THREE.Color(SHADE[this.act]).toArray(); for (let i = 0; i < n; i++) { const k = 1 - Math.sqrt(Math.min(1, this.dep[i] / 90)) * .55, u = Math.min(1, w[i] * 1.1) * 3, a = Math.min(2, u | 0), f = u - a, q = this.vox[i], hit = q >= 0 && L.hard[q]; for (let e = 0; e < 3; e++) col[e] = (hit ? v[e] : RAMP[a][e] + (RAMP[a + 1][e] - RAMP[a][e]) * f) * k; C.array.set(col, i * 3); } C.needsUpdate = true;
  }
  size() { if (!this.ok) return; const w = this.cv.clientWidth, h = this.cv.clientHeight; if (!w || !h) return; this.gl.setSize(w, h, false); this.asp = w / h; this.draw(); }
  draw() { if (!this.ok || !this.asp) return; const s = Math.sin(this.ph), r = this.asp < 1.05 ? this.r * 1.05 / this.asp : this.r; this.cam.aspect = this.asp; this.cam.position.set(MID.x + r * s * Math.sin(this.th), MID.y + r * Math.cos(this.ph), MID.z + r * s * Math.cos(this.th)); this.cam.lookAt(MID); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld(); this.key.position.copy(this.cam.position).add(V(60, 0, 170)); this.gl.render(this.sc, this.cam); this.label(); }
  label() {
    const w = this.cv.clientWidth, h = this.cv.clientHeight, y0 = []; for (const k of 'AB') { const e = this.tag[k], l = this.L[k]; e.hidden = !l; if (!l) continue; const q = V(...l.mid).project(this.cam), W = e.offsetWidth, x = Math.min(w - W / 2 - 6, Math.max(W / 2 + 6, (q.x + 1) / 2 * w)); let y = Math.min(h - 16, Math.max(30, (1 - q.y) / 2 * h + (k === 'A' ? -26 : 26))); if (y0.length && Math.abs(y - y0[0]) < 28 && Math.abs(x - y0[1]) < W) y = y0[0] + 30; y0.push(y, x); e.style.transform = `translate(${x - W / 2}px,${y - 12}px)`; e.classList.toggle('dimmed', k !== this.act); }
    const a = this.cam.matrixWorld.elements, x = a[0], z = a[2], P = "Patient's ", t = Math.abs(x) > .5 ? [P + (x > 0 ? 'left' : 'right'), P + (x > 0 ? 'right' : 'left')] : z > 0 ? ['Front', 'Back'] : ['Back', 'Front']; this.ends.forEach((e, i) => { e.textContent = t[i]; });
  }
}
