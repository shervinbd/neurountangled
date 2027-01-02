// A piece of artery in 3D with a wall that can hold anything: plaque, a flap, a hematoma, a false lumen.
// It knows no disease. You describe surfaces as functions, and it draws the space between two of them.
//
//   import { makeArtery } from '../../lib/artery3d.mjs';   // THREE is lib/three.r128.min.js, or any later module build
//   const art = makeArtery(THREE, { frame, nt: 96, na: 72 });
//   scene.add(art.group);
//   art.layer('wall',   { outer: (t, a) => 2.0, inner: (t, a) => 1.6, color: 0xd98f86, opacity: .35 });
//   art.layer('plaque', { outer: (t, a) => 1.6, inner: (t, a) => lumen(t, a), color: 0xf2c14e });
//   art.blood((t, a) => lumen(t, a));      // the red column, and where the blood cells may go
//   art.cells(120);                        // optional: moving blood cells
//   art.update();                          // after any change of the functions' inputs
//   art.step(dt);                          // each frame, moves the cells; faster where the lumen is narrow
//
// t     runs 0 to 1 along the artery.  a is the angle around it in radians.
// frame (t) => ({ c, u, v }): the center there, the direction of a = 0 and the direction of a = 90 degrees (arrays of 3).
// A surface function returns a radius from the center, or [x, y] in the u, v plane for a shape that is not a radius.
// A layer is drawn only where it is thicker than `eps`, so a plaque or clot can be local. Its ends are closed.
// art.range = [0.2, 1] and update() cuts the artery there, to look into it.
// art.mesh(name) is the mesh, for ray casting. art.pick(hit) gives { t, a } of a hit. art.at(fn, t, a) is a point in space.

const TAU = Math.PI * 2;
export const planar = (r, a) => typeof r === 'number' ? [r * Math.cos(a), r * Math.sin(a)] : r;

/** Area of the lumen (or any surface) at t, and its center in the u, v plane. */
export function section(fn, t, n = 72) {
  let s = 0, cx = 0, cy = 0, p = planar(fn(t, 0), 0);
  for (let i = 1; i <= n; i++) {
    const a = i / n * TAU, q = planar(fn(t, a), a), k = p[0] * q[1] - q[0] * p[1];
    s += k; cx += (p[0] + q[0]) * k; cy += (p[1] + q[1]) * k; p = q;
  }
  return Math.abs(s) < 1e-6 ? { area: 0, x: p[0], y: p[1] } : { area: Math.abs(s) / 2, x: cx / (3 * s), y: cy / (3 * s) };
}

export function makeArtery(THREE, { frame, nt = 96, na = 72 }) {
  const group = new THREE.Group(), layers = new Map(), N = na + 1, M = nt + 1;
  const self = { group, range: [0, 1] };
  let lumen = null, cells = null;

  const put = (arr, i, f, p) => { for (let k = 0; k < 3; k++) arr[i * 3 + k] = f.c[k] + p[0] * f.u[k] + p[1] * f.v[k]; };
  self.at = (fn, t, a) => { const o = [0, 0, 0]; put(o, 0, frame(t), planar(fn(t, a), a)); return o; };
  self.mesh = name => layers.get(name)?.mesh;
  self.material = name => layers.get(name)?.mesh.material;

  function shell(name, o) {
    // two skins, then the four rings of the end caps with their own corners so that the edge stays sharp
    const skins = o.outer && o.inner ? 2 : 1, count = skins * M * N + (skins === 2 ? 4 * N : 0);
    const g = new THREE.BufferGeometry(), pos = new Float32Array(count * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const mat = new THREE.MeshPhongMaterial({ color: o.color ?? 0xcccccc, opacity: o.opacity ?? 1, transparent: (o.opacity ?? 1) < 1, depthWrite: (o.opacity ?? 1) >= 1, side: THREE.DoubleSide, shininess: o.shininess ?? 30, specular: o.specular ?? 0x222222 });
    const mesh = new THREE.Mesh(g, mat); mesh.name = name; mesh.renderOrder = o.order ?? 0; mesh.frustumCulled = false;
    if (layers.has(name)) { const old = layers.get(name).mesh; group.remove(old); old.geometry.dispose(); old.material.dispose(); }
    layers.set(name, { ...o, mesh, skins }); group.add(mesh); return mesh;
  }
  self.layer = shell;
  self.blood = (fn, o = {}) => { lumen = fn; return shell('blood', { outer: fn, color: 0xb5202a, ...o }); };

  const tOf = i => self.range[0] + (self.range[1] - self.range[0]) * i / nt;
  self.pick = hit => {
    const l = layers.get(hit.object.name); if (!l || !hit.face) return null;
    const i = hit.face.a, k = i % (M * N); if (i >= l.skins * M * N) return { t: i - l.skins * M * N < 2 * N ? self.range[0] : self.range[1], a: (i % N) / na * TAU };
    return { t: tOf(Math.floor(k / N)), a: (k % N) / na * TAU };
  };

  self.update = () => {
    const F = Array.from({ length: M }, (_, i) => frame(tOf(i)));
    for (const l of layers.values()) {
      const g = l.mesh.geometry, pos = g.attributes.position.array, fns = [l.outer, l.inner].filter(Boolean), eps = l.eps ?? .02, thick = new Float32Array(M * N);
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
        const a = j / na * TAU, t = tOf(i), p = fns.map(f => planar(f(t, a), a));
        p.forEach((q, s) => put(pos, s * M * N + i * N + j, F[i], q));
        thick[i * N + j] = l.skins === 2 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 1;
        if (l.skins === 2 && (i === 0 || i === nt)) p.forEach((q, s) => put(pos, 2 * M * N + (i ? 2 * N : 0) + s * N + j, F[i], q));
      }
      const idx = [], quad = (a, b, c, d) => idx.push(a, b, c, b, d, c);
      for (let i = 0; i < nt; i++) for (let j = 0; j < na; j++) {
        const k = i * N + j; if (Math.max(thick[k], thick[k + 1], thick[k + N], thick[k + N + 1]) < eps) continue;
        for (let s = 0; s < l.skins; s++) { const o = s * M * N + k; s ? quad(o, o + N, o + 1, o + N + 1) : quad(o, o + 1, o + N, o + N + 1); }
      }
      if (l.skins === 2) for (const e of [0, 1]) for (let j = 0; j < na; j++) {
        const k = (e ? nt : 0) * N + j; if (Math.max(thick[k], thick[k + 1]) < eps) continue;
        const o = 2 * M * N + e * 2 * N + j; quad(o, o + 1, o + N, o + N + 1);
      }
      g.setIndex(idx); g.attributes.position.needsUpdate = true; g.computeVertexNormals();
      const n = g.attributes.normal; // close the seam where a = 0 meets a = 360 degrees
      for (let r = 0; r < l.skins * M; r++) {
        const p = r * N, q = p + na; let x = n.getX(p) + n.getX(q), y = n.getY(p) + n.getY(q), z = n.getZ(p) + n.getZ(q); const h = Math.hypot(x, y, z) || 1;
        n.setXYZ(p, x / h, y / h, z / h); n.setXYZ(q, x / h, y / h, z / h);
      }
      n.needsUpdate = true; g.computeBoundingSphere();
    }
    if (cells && lumen) { cells.sec = Array.from({ length: 41 }, (_, i) => section(lumen, i / 40, 36)); cells.free = Math.max(...cells.sec.map(s => s.area)); self.step(0); }
  };

  self.cells = (n = 120, { color = 0xff6b62, size = .16, speed = .12 } = {}) => {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshPhongMaterial({ color, shininess: 60 }), n);
    mesh.frustumCulled = false; group.add(mesh);
    // fixed pseudo-random places, so every visit looks the same
    const rnd = k => { const x = Math.sin(k * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
    cells = { mesh, speed, list: Array.from({ length: n }, (_, i) => ({ t: rnd(i), a: rnd(i + .3) * TAU, r: .85 * Math.sqrt(rnd(i + .6)) })), sec: null, free: 1 };
    return mesh;
  };
  const mat4 = new THREE.Matrix4();
  self.step = dt => {
    if (!cells?.sec) return;
    cells.list.forEach((c, i) => {
      const s = cells.sec[Math.round(c.t * 40)], fast = Math.min(5, cells.free / Math.max(s.area, cells.free * .05));
      c.t += dt * cells.speed * fast * (1.15 - c.r * .6) * (self.flow ?? 1); if (c.t > 1) c.t -= 1;
      const e = planar(lumen(c.t, c.a), c.a), f = frame(c.t), p = [s.x + (e[0] - s.x) * c.r, s.y + (e[1] - s.y) * c.r], v = [0, 0, 0]; put(v, 0, f, p);
      const show = c.t >= self.range[0] && c.t <= self.range[1] ? 1 : 0; mat4.makeScale(show, show, show); mat4.setPosition(v[0], v[1], v[2]); cells.mesh.setMatrixAt(i, mat4);
    });
    cells.mesh.instanceMatrix.needsUpdate = true;
  };
  self.dispose = () => { for (const l of layers.values()) { l.mesh.geometry.dispose(); l.mesh.material.dispose(); } cells?.mesh.geometry.dispose(); };
  return self;
}
