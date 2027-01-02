/* Six real carotids, two at a time. Each file holds the channel, the plaque and the simulated wall shear stress. */
import { PATHS } from './paths.js?v=20261227refs3';
const THREE = window.THREE;
const cache = {};
async function load(id) {
  return cache[id] ||= fetch(`plaques/${id}.bin`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => {
    const [nv, nf, pv, pf] = new Uint32Array(b, 0, 4); let o = 16; const pad = n => { const s = o; o += n + (4 - n % 4) % 4; return s; };
    const geo = (P, F) => { const g = new THREE.BufferGeometry(), a = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { a[i] = P[i] / 200; a[i + 1] = P[i + 2] / 200; a[i + 2] = -P[i + 1] / 200; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(new THREE.BufferAttribute(F, 1)); g.computeVertexNormals(); return g; };
    const P = new Int16Array(b, pad(nv * 6), nv * 3), W = new Uint8Array(b, pad(nv), nv), F = new Uint16Array(b, pad(nf * 6), nf * 3), Q = new Int16Array(b, pad(pv * 6), pv * 3), G = new Uint16Array(b, pad(pf * 6), pf * 3);
    const lumen = geo(P, F), red = new Float32Array(nv * 3), heat = new Float32Array(nv * 3), R = [[45, 60, 110], [70, 150, 160], [240, 214, 110], [226, 70, 40]];
    for (let i = 0; i < nv; i++) { const t = Math.max(0, W[i] - 1) / 254 * 3, k = Math.min(2, t | 0), f = t - k; red.set([.72, .2, .19], i * 3); heat.set(W[i] ? [0, 1, 2].map(c => (R[k][c] + (R[k + 1][c] - R[k][c]) * f) / 255) : [.42, .42, .44], i * 3); }
    lumen.computeBoundingBox(); return { lumen, plaque: geo(Q, G), red, heat, mid: lumen.boundingBox.getCenter(new THREE.Vector3()) };
  }).catch(e => { delete cache[id]; throw e; });
}
export function makeReal(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x161617);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 1, 900); S.add(new THREE.HemisphereLight(0xffffff, 0x554a48, .7)); const sun = new THREE.DirectionalLight(0xffffff, .62); sun.position.set(-30, 50, 90); S.add(sun);
  const slots = [-1, 1].map(k => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45, side: THREE.DoubleSide })), b = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xf0d79a, roughness: .7, side: THREE.DoubleSide })); g.add(a, b); S.add(g); return { g, a, b, k }; });
  /* moving blood: each cell follows a center line at its own place across the channel, and goes faster where the channel is narrow */
  const N = 260, rnd = Math.random, dot = new THREE.Object3D(), mat = new THREE.MeshStandardMaterial({ color: 0xff4a4a, roughness: .4 }); let on = false, last = 0;
  for (const s of slots) { s.c = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 8, 6), mat, N); s.c.frustumCulled = false; s.c.visible = false; s.g.add(s.c); s.cells = Array.from({ length: N }, (_, i) => ({ b: i % 10 < 7 ? 0 : 1, f: rnd(), u: Math.sqrt(rnd()) * .8, a: rnd() * 6.283 })); }
  function cells(dt, now) {
    const push = .55 + .9 * Math.max(0, Math.sin(now * .0065)) ** 2, A = new THREE.Vector3(), B = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1);
    for (const s of slots) { if (!s.path) continue; s.cells.forEach((c, i) => {
      const p = s.path[c.b], n = p.length / 4 - 1, k = Math.min(n - 1, c.f * n | 0), f = c.f * n - k, v = j => p[k * 4 + j] + (p[k * 4 + 4 + j] - p[k * 4 + j]) * f, r = v(3);
      c.f += dt * push * Math.min(90, 22 * (3 / r) ** 2) * (1 - .7 * c.u * c.u) / (n * 1.5); if (c.f >= 1) c.f = 0;
      A.set(v(0), v(1), v(2)); B.set(p[k * 4 + 4] - p[k * 4], p[k * 4 + 5] - p[k * 4 + 1], p[k * 4 + 6] - p[k * 4 + 2]).normalize(); X.crossVectors(B, up).normalize(); Y.crossVectors(B, X);
      dot.position.copy(A).addScaledVector(X, r * c.u * Math.cos(c.a)).addScaledVector(Y, r * c.u * Math.sin(c.a)); dot.updateMatrix(); s.c.setMatrixAt(i, dot.matrix); }); s.c.instanceMatrix.needsUpdate = true; }
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(now) { if (!on) return; requestAnimationFrame(frame); cells(Math.min(.05, Math.max(0, now - last) / 1000), now); last = now; render(); }
  function run(v) { v = v && !calm; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(frame); } on = v; }
  let turn = .5, tilt = .05, drag = null, o = { plaque: false, heat: false }, job = 0;
  function render() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; const d = Math.max(45, 31 / cam.aspect) / Math.tan(12 * Math.PI / 180); cam.position.set(0, 0, d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); const gap = Math.max(14, Math.min(22, 45 * cam.aspect * .46)); for (const s of slots) { s.g.position.x = s.k * gap; s.g.rotation.set(tilt, turn, 0); s.b.visible = o.plaque; } R.render(S, cam); }
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, turn, tilt]; canvas.setPointerCapture(e.pointerId); }); canvas.addEventListener('pointermove', e => { if (!drag) return; turn = drag[2] + (e.clientX - drag[0]) * .01; tilt = Math.max(-.7, Math.min(.7, drag[3] + (e.clientY - drag[1]) * .006)); render(); }); for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => drag = null);
  canvas.addEventListener('keydown', e => { const d = { ArrowLeft: -.15, ArrowRight: .15 }[e.key]; if (d) { turn += d; e.preventDefault(); render(); } });
  return { render, run, turn(a) { turn = a; render(); },
    async show(ids, opt) { const me = ++job; o = { ...opt }; const d = await Promise.all(ids.map(load)); if (me !== job) return; slots.forEach((s, i) => { s.a.geometry = d[i].lumen; s.a.geometry.setAttribute('color', new THREE.BufferAttribute(o.heat ? d[i].heat : d[i].red, 3)); s.b.geometry = d[i].plaque; for (const m of [s.a, s.b]) m.position.copy(d[i].mid).negate(); s.c.position.copy(s.a.position); s.path = PATHS[ids[i]]; s.c.visible = !!o.flow; s.a.material.transparent = !!o.flow; s.a.material.opacity = o.flow ? .3 : 1; s.a.material.depthWrite = !o.flow; s.a.material.needsUpdate = true; s.b.material.transparent = !!o.flow; s.b.material.opacity = o.flow ? .45 : 1; s.b.material.depthWrite = !o.flow; s.b.material.needsUpdate = true; }); if (o.flow) cells(0, 0); run(!!o.flow); render(); } };
}
