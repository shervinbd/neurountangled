/* The cut-open artery. Its surfaces are traced from the distances in model.js, so what you see is what the numbers describe. */
import { T, Y0, TOP, LOW, tissue, skin, blood, clot, channel, outer, icaX, ecaX, flow, pocket, origin } from './model.js?v=20261227refs3';
const THREE = window.THREE;
export const COLORS = { [T.WALL]: [205, 128, 118], [T.FIBER]: [236, 218, 184], [T.LIPID]: [242, 200, 62], [T.BLEED]: [190, 22, 34], [T.CALC]: [255, 255, 255], [T.CLOT]: [128, 62, 148] };
const XA = -11, XB = 17;

/* naive surface nets: one point per crossed cell, joined across crossed edges. The grid is open at its last z layer. */
function nets(f, [xa, xb], [ya, yb], [za, zb], h) {
  const nx = Math.round((xb - xa) / h) + 1, ny = Math.round((yb - ya) / h) + 1, nz = Math.round((zb - za) / h) + 1, v = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[at(i, j, k)] = f(xa + i * h, ya + j * h, za + k * h);
  const id = new Int32Array(v.length).fill(-1), P = [], F = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let n = 0, sx = 0, sy = 0, sz = 0, inside = 0; const g = []; for (let c = 0; c < 8; c++) { g[c] = v[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (g[c] < 0) inside++; }
    if (!inside || inside === 8) continue;
    for (let c = 0; c < 8; c++) for (const b of [1, 2, 4]) if (!(c & b) && g[c] < 0 !== g[c | b] < 0) { const t = g[c] / (g[c] - g[c | b]); sx += (c & 1) + (b === 1 ? t : 0); sy += (c >> 1 & 1) + (b === 2 ? t : 0); sz += (c >> 2) + (b === 4 ? t : 0); n++; }
    id[at(i, j, k)] = P.length / 3; P.push(xa + (i + sx / n) * h, ya + (j + sy / n) * h, za + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? F.push(a, b, c, a, c, d) : F.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = v[at(i, j, k)] < 0;
    if (a !== v[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a);
    if (a !== v[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a);
    if (a !== v[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a);
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setIndex(F);
  const e = .05, N = new Float32Array(P.length); // smooth shading from the slope of the distance itself
  for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; }
  G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return G;
}

export function makeWall(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x161617);
  const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 500), ctl = new THREE.OrbitControls(cam, canvas);
  ctl.enablePan = false; ctl.enableZoom = false; ctl.minPolarAngle = .5; ctl.maxPolarAngle = 2.4; canvas.style.touchAction = 'pan-y';
  S.add(new THREE.HemisphereLight(0xffffff, 0x6b5a58, .72)); const sun = new THREE.DirectionalLight(0xffffff, .62); sun.position.set(-18, 34, 60); S.add(sun);
  const G = new THREE.Group(); S.add(G);
  const mat = (o = {}) => new THREE.MeshStandardMaterial({ roughness: .55, metalness: 0, side: THREE.DoubleSide, ...o });
  const none = new THREE.BufferGeometry(), M = { skin: new THREE.Mesh(none, mat({ color: 0xc9786f })), inner: new THREE.Mesh(none, mat({ vertexColors: true, roughness: .42 })), clot: new THREE.Mesh(none, mat({ color: 0x8a45a0, roughness: .7 })) };
  Object.values(M).forEach(m => G.add(m));
  const cc = document.createElement('canvas'), tex = new THREE.CanvasTexture(cc); tex.anisotropy = 4; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(XB - XA, TOP - LOW), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .5, side: THREE.DoubleSide })); face.position.set((XA + XB) / 2, (TOP + LOW) / 2, .02); G.add(face);
  const ring = new THREE.LineLoop(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x5fd6a6 })); G.add(ring);

  /* red cells */
  const N = 420, cells = new THREE.InstancedMesh(new THREE.SphereGeometry(.24, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd2222c, roughness: .4 }), N + 18), rnd = (() => { let a = 7; return () => (a = a * 16807 % 2147483647) / 2147483647; })();
  const C = Array.from({ length: N }, (_, i) => ({ ica: i % 10 < 7, u: Math.sqrt(rnd()) * .86, th: rnd() * 6.283, y: LOW + rnd() * (TOP - LOW) })), W = Array.from({ length: 18 }, () => ({ a: rnd() * 6.283, r: .35 + rnd() * .65, z: (rnd() - .5) * 1.4 })); cells.frustumCulled = false; G.add(cells);
  const O = new THREE.Object3D(), bit = new THREE.Mesh(new THREE.IcosahedronGeometry(.95, 1), mat({ color: 0xa55abd, roughness: .7 })); bit.visible = false; G.add(bit);
  let rest = null, beat = 0, seen = '', s = null, whole = false, level = null, share = 1, last = 0, live = false, bitAt = null, still = matchMedia('(prefers-reduced-motion: reduce)').matches, late;

  function paint(step) {
    const w = Math.round((XB - XA) / step), h = Math.round((TOP - LOW) / step), im = new ImageData(w, h), d = im.data; let last = COLORS[T.WALL];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const t = tissue(s, XA + (i + .5) * step, TOP - (j + .5) * step, 0), c = COLORS[t], hole = !c || t === T.CLOT, k = (j * w + i) * 4; if (!hole) last = c; d[k] = last[0]; d[k + 1] = last[1]; d[k + 2] = last[2]; d[k + 3] = hole ? 0 : 255; }
    cc.width = w; cc.height = h; const g = cc.getContext('2d'); g.putImageData(im, 0, 0); if (s.vasa) vessels(g, step); tex.needsUpdate = true; tex.dispose();
  }
  /* small vessels that grow in from the outer wall, drawn on the cut face */
  function vessels(g, step) {
    const o = outer(s, Y0), X = x => (x - XA) / step, Y = y => (TOP - y) / step, x0 = o.x + o.r + .1; g.save(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = '#d4202c'; g.lineCap = g.lineJoin = 'round';
    for (const [y, end, up] of [[Y0 - 5, 2.7, 2.6], [Y0 - 2.4, 3, .7], [Y0 + .6, 2.8, -1.4], [Y0 + 3.8, 2.6, -2.6]]) for (const b of [0, .9]) { g.lineWidth = (b ? .16 : .24) / step; g.beginPath(); for (let i = 0; i <= 20 * s.vasa; i++) { const u = i / 20, x = x0 - end * u, q = y + up * u + Math.sin(u * 9 + y) * .28 + b * Math.max(0, u - .4) * 1.6; i ? g.lineTo(X(x), Y(q)) : g.moveTo(X(x), Y(q)); } g.stroke(); }
    g.restore();
  }
  function shell(h) {
    const zb = whole ? 8.4 : h * .5, set = (m, g) => { m.geometry.dispose(); m.geometry = g; };
    const x = [XA - .6, XB + .6], y = [LOW, TOP];
    set(M.skin, nets((a, b, c) => skin(s, a, b, c), x, y, [zb - Math.ceil((zb + 8.4) / h) * h, zb], h));
    const g = nets((a, b, c) => blood(s, a, b, c), x, y, [h * .5 - Math.ceil((h * .5 + 5) / h) * h, h * .5], h), p = g.attributes.position.array, n = g.attributes.normal.array, col = new Float32Array(p.length);
    for (let i = 0; i < p.length; i += 3) { const t = tissue(s, p[i] + n[i] * .35, p[i + 1] + n[i + 1] * .35, p[i + 2] + n[i + 2] * .35), c = COLORS[t === T.CLOT ? T.WALL : t] || COLORS[T.WALL]; for (let k = 0; k < 3; k++) col[i + k] = c[k] / 255 * (t === T.WALL ? 1.05 : 1); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); set(M.inner, g);
    if (s.clot) { const a = icaX(14); set(M.clot, nets((q, b, c) => Math.max(clot(s, q, b, c), blood(s, q, b, c) - .05), [a - 5, a + 6], [5, 32], [-3, 3], .3)); rest = s.clot === 2 ? M.clot.geometry.attributes.position.array.slice() : null; } else rest = null, set(M.clot, new THREE.BufferGeometry());
  }
  function flowCells(dt) {
    const br = Math.max(.3, share); beat += dt; const push = .55 + .9 * Math.max(0, Math.sin(beat * 6.5)) ** 2; // a heartbeat about once a second
    if (rest && dt) { const p = M.clot.geometry.attributes.position, a = Y0 + .5; for (let i = 0; i < rest.length; i += 3) p.array[i] = rest[i] + Math.sin(beat * 6.5 - 1) * .75 * Math.max(0, Math.min(1, (rest[i + 1] - a) / 15)) ** 1.6; p.needsUpdate = true; }
    C.forEach((c, i) => {
      const q = channel(s, c.y), e = !c.ica, r = e ? (c.y < 0 ? 3.4 : Math.max(1.8, 3.2 - c.y * .2)) : q.r, v = Math.min(60, 13 * (e || c.y < 0 ? 1 : br) * (3 / r) ** 2) * (1 - .75 * c.u * c.u);
      c.y += v * push * dt; if (c.y > TOP - .3) c.y = LOW + rnd() * 2;
      O.position.set((e ? ecaX(c.y) : q.x) + r * c.u * Math.cos(c.th), c.y, r * c.u * Math.sin(c.th)); O.scale.setScalar(blood(s, O.position.x, O.position.y, O.position.z) > -.12 || !whole && O.position.z > 1.4 ? .001 : 1); O.updateMatrix(); cells.setMatrixAt(i, O.matrix);
    });
    const k = pocket(s); W.forEach((w, i) => { if (k) { w.a += dt * 1.3; O.position.set(k.x + Math.cos(w.a) * w.r * k.r, k.y + Math.sin(w.a) * w.r * k.r * 1.1, w.z); O.scale.setScalar(blood(s, O.position.x, O.position.y, O.position.z) > 0 ? .001 : 1); } else O.scale.setScalar(.001); O.updateMatrix(); cells.setMatrixAt(N + i, O.matrix); });
    cells.instanceMatrix.needsUpdate = true;
    if (bitAt) { bitAt.y += dt * 15; const q = channel(s, bitAt.y); bitAt.x += (q.x - bitAt.x) * Math.min(1, dt * 4); bit.position.set(bitAt.x, bitAt.y, 0); bit.rotation.x += dt * 3; bit.scale.setScalar(Math.min(1, q.r * .55)); if (bitAt.y > TOP + 1) { bit.visible = false; const f = bitAt.done; bitAt = null; f?.(); } }
  }
  function size() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; const q = R.getPixelRatio(); if (canvas.width !== Math.floor(w * q) || canvas.height !== Math.floor(h * q)) { R.setSize(w, h, false); cam.aspect = w / h; fit(); } return true; }
  function fit() { const need = Math.max(27, 15 / cam.aspect), d = need / Math.tan(13 * Math.PI / 180), dir = cam.position.clone().sub(ctl.target); if (dir.length() < 1) dir.set(-.36, .12, 1); ctl.target.set(1.5, 11, -1); cam.position.copy(dir.normalize().multiplyScalar(d).add(ctl.target)); cam.updateProjectionMatrix(); ctl.update(); }
  function frame(t) { if (!live) return; requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!s || !size()) return; if (!still || bitAt) flowCells(dt); R.render(S, cam); }
  const api = {
    set(n, fast) { s = { ...n }; seen = ''; if (!bitAt) bit.visible = false; share = flow(s).brain / 100; clearTimeout(late); shell(fast ? .8 : .5); paint(fast ? .22 : .09); if (fast) late = setTimeout(() => api.set(s), 180); flowCells(0); api.level(level); },
    whole(v) { whole = v; face.visible = !v; if (s) { shell(.5); flowCells(0); } },
    level(y) { level = y; ring.visible = y != null; if (!s || y == null) return; const p = []; let x0 = icaX(y); for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; let r = 0; while (r < 12 && skin(s, x0 + r * Math.cos(a), y, r * Math.sin(a)) < 0 && x0 + r * Math.cos(a) > XA) r += .15; p.push(x0 + (r + .25) * Math.cos(a), y, (r + .25) * Math.sin(a)); } ring.geometry.dispose(); ring.geometry = new THREE.BufferGeometry(); ring.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); },
    /* one moment of an animation: only what changed is rebuilt */
    play(n) { const k = JSON.stringify([n.kind, n.narrow, n.out, n.fill, n.ulcer, n.pit, n.cap === 2, n.tear, n.clot, n.grow]); s = { ...n }; share = flow(s).brain / 100; clearTimeout(late); if (k !== seen) { seen = k; shell(.8); } paint(.14); },
    bit(p) { if (bitAt) return; bit.visible = p != null; if (p == null) return; const o = origin(s), y = o.y + (TOP + 1 - o.y) * p, q = channel(s, y), u = Math.min(1, p * 2.5); bit.position.set(o.x + (q.x - o.x) * u, y, 0); bit.rotation.x = p * 7; bit.scale.setScalar(Math.min(1, q.r * .55)); },
    shed(done) { const o = origin(s); bitAt = { ...o, done }; bit.visible = true; }, busy: () => !!bitAt,
    view(v) { ctl.target.set(1.5, 11, -1); cam.position.set(...(v === 'side' ? [55, 20, 60] : [-36, 24, 100])); fit(); },
    run(v) { if (v && !live) { live = true; last = performance.now(); requestAnimationFrame(frame); } live = v; }, still(v) { still = v; },
    shot() { size(); flowCells(0); R.render(S, cam); }, turn(a) { cam.position.set(100 * Math.sin(a), 24, 100 * Math.cos(a)); fit(); }, tick(dt) { flowCells(dt); size(); R.render(S, cam); },
  };
  api.view('front'); return api;
}
