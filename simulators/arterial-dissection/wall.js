import { ease, clamp, mix } from './model.js?v=20261231side';
import { el } from './dom.js?v=20261231side';
/* A cut-open artery in 3D. Every layer is a tube between two outlines, and the front quarter is left out so the inside shows.
   Radii: the healthy channel is 1. The layers are drawn thicker than they are, so that they can be told apart. */
const T = window.THREE, NS = 72, NA = 54, LEN = 15, A0 = 1.8, A1 = Math.PI * 2 - .5; /* the part of the circle that is drawn */
const LAYER = [['inner', '#f3dcc0', 'Inner layer'], ['mid1', '#b9474c', 'Muscle layer'], ['blood', '#5a0d1c', 'Blood in the wall'], ['mid2', '#b9474c', ''], ['outer', '#e3b39a', 'Outer layer']];
export const LEGEND = [['#f3dcc0', 'Inner layer'], ['#b9474c', 'Muscle layer'], ['#e3b39a', 'Outer layer'], ['#5a0d1c', 'Blood in the wall'], ['#e8323f', 'Flowing blood']];
const tone = c => new T.Color(c).convertSRGBToLinear();
const HM = 2.15; /* the side of the wall that holds the blood */
export class Wall {
  constructor(box) {
    this.c = el('canvas', { className: 'w3', role: 'img', tabIndex: 0, ariaLabel: 'Cut-open artery in 3D. Drag to turn it.' }); box.append(this.c);
    try { this.r = new T.WebGLRenderer({ canvas: this.c, antialias: true }); } catch { box.replaceChildren(el('p', { className: 'cap', textContent: 'The 3D artery needs WebGL, which is off in this browser.' })); return; }
    this.r.setPixelRatio(Math.min(2, devicePixelRatio)); this.r.outputEncoding = T.sRGBEncoding; this.s = new T.Scene(); this.s.background = new T.Color('#161617'); this.cam = new T.PerspectiveCamera(30, 1.6, .1, 100); this.cam.position.set(2.2, 7.5, 18);
    this.o = new T.OrbitControls(this.cam, this.c); this.o.enablePan = false; this.o.enableZoom = false; this.o.minDistance = 8; this.o.maxDistance = 40; this.o.addEventListener('change', () => { this.dirty = true; }); this.c.style.touchAction = 'pan-y';
    this.s.add(new T.HemisphereLight('#ffffff', '#4a3f3e', .8)); const k = new T.DirectionalLight('#fff', .75); k.position.set(4, 9, 10); this.s.add(k);
    this.m = LAYER.map(([n, c]) => { const g = new T.BufferGeometry(), nv = NS * NA * 2; g.setAttribute('position', new T.BufferAttribute(new Float32Array(nv * 3), 3)); g.setIndex(shell()); const o = new T.Mesh(g, new T.MeshStandardMaterial({ color: tone(c), roughness: n === 'blood' ? .35 : .7, side: T.DoubleSide, flatShading: false })); o.frustumCulled = false; this.s.add(o); return o; });
    const g = new T.SphereGeometry(.085, 8, 6); this.cells = new T.InstancedMesh(g, new T.MeshStandardMaterial({ color: tone('#e8323f'), roughness: .4 }), 420); this.cells.frustumCulled = false; this.s.add(this.cells); let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; this.p = Array.from({ length: 420 }, () => ({ u: R(), a: R() * 6.283, q: Math.sqrt(R()), v: .8 + .4 * R(), sac: R(), w: R() }));
    this.clot = new T.InstancedMesh(new T.IcosahedronGeometry(.2, 1), new T.MeshStandardMaterial({ color: tone('#7b1f2b'), roughness: .6 }), 14); this.clot.frustumCulled = false; this.s.add(this.clot); this.time = 0; this.M = new T.Matrix4(); this.set({});
    new ResizeObserver(() => { this.dirty = true; }).observe(this.c);
  }
  /* lum: channel width, push: how far the outer wall bulges, depth: 0 to 1, sac: aneurysm, tear: the inner layer is open, burst: the outer layer is open, thin: brain artery, clot: clot on the tear, shut: channel closed */
  set(o) { if (!this.r) return; this.q = { lum: 1, push: 0, depth: .3, sac: 0, tear: 0, burst: 0, thin: 0, clot: 0, ...o }; this.build(); this.dirty = true; }
  /* outlines at one point along the artery: for each angle the radius of every boundary, measured from the middle */
  lines(u, a) {
    const q = this.q, e = ease(u, .14, .36) * (1 - ease(u, .66, .9)), l = mix(1, q.lum, e), side = Math.max(0, Math.cos((a - HM) / 1)), c = Math.max(0, Math.cos((a - HM) / 2)) ** 3, ti = .07, tm = q.thin ? .17 : .34, ta = q.thin ? .06 : .17, dz = (u - .52) / .13, sac = q.sac * Math.exp(-dz * dz * 1.2) * side ** 1.6;
    const open = clamp(sac * 2.4), m1 = tm * q.depth, r0 = l + sac, r1 = r0 + ti * (1 - .85 * open), r2 = r1 + m1 * (1 - .9 * open), base = 1 + ti + m1 + q.push * e * c, r3 = open > .02 ? Math.max(r2, base) : base, r4 = r3 + tm * (1 - q.depth) * (1 - .55 * open), r5 = r4 + ta;
    return { r: [r0, r1, r2, r3, r4, r5], x: -(1 - l) }; /* the first three outlines belong to the channel, which is pushed away from the blood by x */
  }
  build() {
    const P = this.m.map(m => m.geometry.attributes.position.array), Y = [0, 0, 0, 0, 0, 0], Z = [0, 0, 0, 0, 0, 0], hs = Math.sin(HM), hc = Math.cos(HM);
    for (let i = 0; i < NS; i++) { const u = i / (NS - 1), x = (u - .5) * LEN; for (let j = 0; j < NA; j++) {
      const a = mix(A0, A1, j / (NA - 1)), L = this.lines(u, a), cs = Math.cos(a), sn = Math.sin(a), r = L.r; if (this.q.burst) { const g = ease(Math.exp(-(((u - .55) / .04) ** 2)) * clamp(1.5 - Math.abs(a - HM) * 1.8), .2, .6); r[5] = mix(r[5], r[3], g); r[4] = mix(r[4], r[3], g); }
      for (let k = 0; k < 6; k++) { const o = k < 3 ? L.x : 0; Y[k] = r[k] * sn + o * hs; Z[k] = r[k] * cs + o * hc; }
      if (this.q.tear) { const g = ease(Math.exp(-(((u - .29) / .035) ** 2)) * clamp(1.7 - Math.abs(a - HM) * 1.3), .15, .75) * .93; for (let k = 0; k < 3; k++) { Y[k] = mix(Y[k], Y[3], g); Z[k] = mix(Z[k], Z[3], g); } }
      for (let k = 0; k < 5; k++) for (const h of [0, 1]) { const n = ((h * NS + i) * NA + j) * 3; P[k][n] = x; P[k][n + 1] = Y[k + h]; P[k][n + 2] = Z[k + h]; } } }
    for (const m of this.m) { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); } this.m[2].visible = this.q.lum < .985 || this.q.push > .02;
  }
  move(dt) {
    this.time += dt; const q = this.q, X = new T.Vector3(), S = new T.Vector3(1, 1, 1), R = new T.Quaternion(), shut = q.lum < .09; this.p.forEach((p, i) => {
      p.u += dt * p.v * (shut ? 0 : .16); if (p.u > 1) p.u -= 1; let u = shut ? p.u * .22 : p.u, l, a = p.a, r, size = 1; const e = ease(u, .14, .36) * (1 - ease(u, .66, .9)); l = mix(1, q.lum, e);
      if (q.burst && p.w > .72) { const t = (this.time * .35 + p.sac) % 1; r = mix(1 + q.push, 1 + q.push + 2.2, t); a = HM + (p.a - 3.14) * .28 * (1 + t); u = .55 + (p.q - .6) * .16 * (1 + t); X.set((u - .5) * LEN, r * Math.sin(a), r * Math.cos(a)); }
      else if (q.sac > .1 && p.w < .3 && !shut) { const g = this.time * .8 + p.a; r = .8 + q.sac * .75 * Math.abs(Math.sin(p.a * 5)) * Math.exp(-(((p.q - .6) * 1.6) ** 2)) * (1 - Math.abs(p.sac - .5)); a = HM + (p.sac - .5) * 1.1 + .15 * Math.sin(g); u = .52 + (p.q - .6) * .2 * (p.a > 3 ? 1 : -1) * .5 + .02 * Math.cos(g); X.set((u - .5) * LEN, r * Math.sin(a), r * Math.cos(a)); }
      else { r = Math.max(0, l - .1) * p.q; X.set((u - .5) * LEN, r * Math.sin(a) - (1 - l) * Math.sin(HM), r * Math.cos(a) - (1 - l) * Math.cos(HM)); if (l < .5) size = Math.max(.45, l * 1.6); }
      S.setScalar(size); this.cells.setMatrixAt(i, this.M.compose(X, R, S)); }); this.cells.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 14; i++) { S.setScalar(0); if (q.clot) { if (i < 9) { const u = .3 + i * .012, a = HM + ((i * 7) % 5 - 2) * .2, L = this.lines(u, a), r = L.r[0] - .1; X.set((u - .5) * LEN, r * Math.sin(a) + L.x * Math.sin(HM), r * Math.cos(a) + L.x * Math.cos(HM)); S.setScalar(.8 + (i % 3) * .3); } else if (!shut) { const t = (this.time * .13 + i / 5) % 1, u = .33 + t * .66, e = ease(u, .14, .36) * (1 - ease(u, .66, .9)), l = mix(1, q.lum, e); X.set((u - .5) * LEN, -(1 - l) * Math.sin(HM), -(1 - l) * Math.cos(HM)); S.setScalar(t < .02 ? 0 : .75); } } this.clot.setMatrixAt(i, this.M.compose(X, R, S)); } this.clot.instanceMatrix.needsUpdate = true;
  }
  tick(now) {
    if (!this.r || !this.c.offsetWidth) return; const b = this.c.getBoundingClientRect(); if (b.bottom < 0 || b.top > innerHeight) return; const w = this.c.clientWidth, h = this.c.clientHeight; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.r.setSize(w, h, false); this.cam.aspect = w / h; const d = this.cam.position.length(), need = Math.max(13, 16.4 / Math.tan(Math.PI / 12) / 2 / this.cam.aspect); this.cam.position.multiplyScalar(need / d); this.cam.updateProjectionMatrix(); this.o.update(); this.dirty = true; }
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, dt = Math.min(.05, now - (this.last || now)); this.last = now; if (!calm || this.dirty) { this.move(calm ? 0 : dt); this.r.render(this.s, this.cam); this.dirty = false; }
  }
}
/* triangles of one layer: inside, outside, the two cut faces and the two ends */
function shell() { const I = [], at = (h, i, j) => (h * NS + i) * NA + j, quad = (a, b, c, d) => I.push(a, b, c, a, c, d); for (let i = 0; i < NS - 1; i++) { for (let j = 0; j < NA - 1; j++) for (const h of [0, 1]) quad(at(h, i, j), at(h, i + 1, j), at(h, i + 1, j + 1), at(h, i, j + 1)); for (const j of [0, NA - 1]) quad(at(0, i, j), at(0, i + 1, j), at(1, i + 1, j), at(1, i, j)); } for (const i of [0, NS - 1]) for (let j = 0; j < NA - 1; j++) quad(at(0, i, j), at(0, i, j + 1), at(1, i, j + 1), at(1, i, j)); return I; }
