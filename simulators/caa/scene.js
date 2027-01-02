import * as THREE from './lib/three.module.min.js';
import { PLANES } from './mri.js?v=20261230rev14';
export { THREE };
export const COL = { ich: 0xff3347, cmb: 0xff3347, cbl: 0xb9a3a6, cbd: 0xb9a3a6, cssn: 0xc9a27e, cav: 0xe8e0e2, cal: 0xe8e0e2, dich: 0xc58bff, dcmb: 0xc58bff, css: 0xff9a4d, csah: 0xff5f8f, pvs: 0x6fd3ff, wmh: 0xfff0a8 };
const R = (x, y, z) => [x, z, -y]; // scanner mm to three.js axes

// Orbit control: one finger or mouse turns, vertical touch still scrolls the page, two fingers or ctrl+wheel zoom.
export class Orbit {
  constructor(el, cam, draw, { th = .7, ph = 1.25, r = 330, min = 120, max = 520, t = [0, 0, 0] } = {}) {
    Object.assign(this, { el, cam, draw, th, ph, r, min, max, t: new THREE.Vector3(...t), moved: 0 }); el.style.touchAction = 'pan-y'; const P = new Map(); let pd = 0;
    el.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); this.moved = 0; if (e.pointerType !== 'touch') el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { const q = P.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; P.set(e.pointerId, [e.clientX, e.clientY]); this.moved += Math.abs(dx) + Math.abs(dy);
      if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pd) this.zoom(pd / d); pd = d; } else { this.anim = 0; this.th -= dx * .008; this.ph -= dy * .008; this.put(); } });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) el.addEventListener(n, e => { P.delete(e.pointerId); pd = 0; });
    el.addEventListener('wheel', e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); this.zoom(Math.exp(e.deltaY * .004)); }, { passive: false });
    el.addEventListener('keydown', e => { const k = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { this.th += k[0]; this.ph += k[1]; } else if (e.key === '+' || e.key === '=') this.r *= .9; else if (e.key === '-') this.r *= 1.1; else return; e.preventDefault(); this.zoom(1); });
    this.put(1);
  }
  zoom(k) { this.r = Math.min(this.max, Math.max(this.min, this.r * k)); this.put(); }
  put(quiet) { this.ph = Math.min(3.08, Math.max(.06, this.ph)); const s = Math.sin(this.ph); this.cam.position.set(this.t.x + this.r * s * Math.sin(this.th), this.t.y + this.r * Math.cos(this.ph), this.t.z + this.r * s * Math.cos(this.th)); this.cam.lookAt(this.t); if (!quiet) this.draw(); }
  go(th, ph) { const a = this.th, b = this.ph, id = this.anim = Math.random(), t0 = performance.now(); let d = (th - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832;
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) { this.th = th; this.ph = ph; return this.put(); }
    const f = t => { if (this.anim !== id) return; const k = Math.min(1, (t - t0) / 500), e = k * k * (3 - 2 * k); this.th = a + d * e; this.ph = b + (ph - b) * e; this.put(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
}

function geo(m) { const g = new THREE.BufferGeometry(), p = new Float32Array(m.n * 3); for (let i = 0; i < m.n; i++) { const a = R(m.p[i * 3] / 100, m.p[i * 3 + 1] / 100, m.p[i * 3 + 2] / 100); p.set(a, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(m.i, 1)); g.computeVertexNormals(); return g; }

export class Brain3D {
  constructor(el, data, onPick) {
    this.el = el; this.onPick = onPick; this.S = { mode: 'glass', deep: true, find: true, label: false, plane: true }; this.ichm = data.ichm;
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.localClippingEnabled = true; const cv = r.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', '3D brain. Drag or use the arrow keys to turn it.'); el.prepend(cv);
    const sc = this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(32, 1, 10, 1500); sc.add(new THREE.HemisphereLight(0xffeef0, 0x3a2028, 1.5)); const L = new THREE.DirectionalLight(0xffffff, 2.1); this.key = L; sc.add(L, L.target);
    this.orb = new Orbit(cv, this.cam, () => this.draw(), { t: [0, 0, 18], th: 1.15, ph: 1.2, r: 345 });
    this.clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    const bg = this.bg = geo(data.brain), n = data.brain.n; this.dep = data.brain.d; bg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    this.solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, side: THREE.DoubleSide });
    this.glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(mix(vec3(.62,.42,.46),vec3(1.,.9,.9),f),.035+.30*pow(f,2.4));}' });
    this.brain = new THREE.Mesh(bg, this.glass); this.brain.renderOrder = 5; sc.add(this.brain); this.stain([]);
    const nm = c => new THREE.MeshStandardMaterial({ color: c, roughness: .7, transparent: true, opacity: .42, depthWrite: false });
    this.nuc = new THREE.Group(); for (const [k, c] of [['thal', 0xb58ad6], ['put', 0x9b7fd0], ['pal', 0x8a6cc4], ['caud', 0xa48fdd]]) this.nuc.add(new THREE.Mesh(geo(data.nuc[k]), nm(c))); sc.add(this.nuc);
    this.fg = new THREE.Group(); sc.add(this.fg);
    this.tex = new THREE.CanvasTexture(document.createElement('canvas')); this.tex.colorSpace = THREE.SRGBColorSpace; this.sl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, side: THREE.DoubleSide, alphaTest: .4 })); sc.add(this.sl);
    this.rg = [.06, .022].map(t => new THREE.TorusGeometry(1, t, 8, 64)); this.ring = new THREE.Mesh(this.rg[0], new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true })); this.ring.renderOrder = 20; this.ring.visible = false; sc.add(this.ring);
    this.lb = document.createElement('div'); this.lb.className = 'lb'; el.append(this.lb);
    const LB = [['Thalamus', 11, -20, 12], ['Putamen', -26, 4, 4], ['Caudate', 14, 12, 14], ['Pons', 0, -26, -30], ['Frontal lobe', -34, 46, 30], ['Parietal lobe', -34, -58, 54], ['Occipital lobe', -18, -98, 6], ['Temporal lobe', -60, -18, -16], ['Cerebellum', -30, -68, -48]];
    this.lab = LB.map(([t, ...p]) => { const e = document.createElement('span'); e.textContent = t; this.lb.append(e); return { e, p: new THREE.Vector3(...R(...p)) }; });
    cv.addEventListener('click', e => { if (this.orb.moved > 6) return; const b = cv.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); const h = rc.intersectObjects(this.fg.visible ? this.fg.children : [], false).find(h => h.object.userData.f); if (h) onPick(h.object.userData.f); });
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1 ? 38 : 32; this.cam.updateProjectionMatrix(); this.draw(); }); ro.observe(el);
  }
  stain(css) { // sulci darker; siderosis stains the pial surface inside its region
    const c = this.bg.attributes.color, p = this.bg.attributes.position, d = this.dep; for (let i = 0; i < c.count; i++) { const k = 1 - Math.sqrt(Math.min(1, d[i] / 90)) * .66; let r = .93 * k, g = .74 * k, b = .70 * k;
      for (const f of css) { const e = Math.hypot(p.getX(i) - f.p[0], p.getY(i) - f.p[2], p.getZ(i) + f.p[1]) / f.r; if (e < 1 && d[i] > 6) { const a = Math.min(1, (1 - e) * 3) * Math.min(1, (d[i] - 6) / 12); r += ((f.type === 'csah' ? .75 : .36) - r) * a; g += (.09 - g) * a; b += ((f.type === 'csah' ? .12 : .03) - b) * a; } }
      c.setXYZ(i, r, g, b); } c.needsUpdate = true; }
  finds(list) {
    for (const m of this.fg.children) m.geometry.dispose(); this.fg.clear(); const mat = k => new THREE.MeshStandardMaterial({ color: COL[k], roughness: .45, emissive: COL[k], emissiveIntensity: .35 });
    list = list.filter(f => COL[f.type]);
    for (const f of list) { let g; if (f.type === 'ich' || f.type === 'dich') g = geo(this.ichm[f.mesh]); else if (f.type === 'css' || f.type === 'cssn' || f.type === 'csah') g = this.patch(f); else if (f.type === 'cal') { this.many(f.spots.map(p => [p.slice(0, 3), null, 5]), f, mat('cal')); continue; } else if (f.type === 'wmh') { this.many(f.items.map(p => [p.slice(0, 3), null, p[3]]), f, mat('wmh')); continue; } else if (f.type === 'pvs') { this.many(f.items.map(s => [s.slice(0, 3), s.slice(3, 6), s[6]]), f, mat('pvs')); continue; } else g = new THREE.SphereGeometry(f.r * 1.35, 14, 10);
      const m = new THREE.Mesh(g, mat(f.type)); if (/cmb|cb[ld]|cav/.test(f.type)) m.position.set(...R(...f.p)); else if (f.scale) { m.scale.setScalar(f.scale); m.position.set(...R(...f.p.map(v => v * (1 - f.scale)))); } else if (f.type.startsWith('cs')) { m.material.side = THREE.DoubleSide; m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; } m.userData.f = f; this.fg.add(m); }
    this.stain(list.filter(f => /^cs/.test(f.type))); this.draw();
  }
  many(a, f, mat) { const I = new THREE.InstancedMesh(a[0][1] ? new THREE.CapsuleGeometry(1, 1, 3, 8) : new THREE.SphereGeometry(1, 10, 8), mat, a.length), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0); a.forEach(([p, q, r], i) => { const A = new THREE.Vector3(...R(...p)); if (q) { const B = new THREE.Vector3(...R(...q)), d = B.clone().sub(A), l = d.length(); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, d.normalize()); o.scale.set(r, l / 3, r); } else { o.position.copy(A); o.scale.setScalar(r); } o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.userData.f = f; this.fg.add(I); }
  patch(f) { const p = this.bg.attributes.position, ix = this.bg.index.array, d = this.dep, out = [], ok = i => d[i] > 7 && Math.hypot(p.getX(i) - f.p[0], p.getY(i) - f.p[2], p.getZ(i) + f.p[1]) < f.r * .92; for (let i = 0; i < ix.length; i += 3) if (ok(ix[i]) && ok(ix[i + 1]) && ok(ix[i + 2])) out.push(ix[i], ix[i + 1], ix[i + 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', p.clone()); g.setAttribute('normal', this.bg.attributes.normal.clone()); g.setIndex(out); return g; }
  slice(cv, pl, w, mri) { this.pl = pl; this.w = w; if (this.tex.image !== cv) { this.tex.dispose(); this.tex.image = cv; } this.tex.needsUpdate = true; const P = PLANES[pl], s = this.sl, d = mri.d, o = mri.o, c = i => o[i] + (d[i] - 1) / 2 * mri.sp; s.scale.set(d[P.u] * mri.sp, d[P.v] * mri.sp, 1);
    if (pl === 'axial') { s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, -1, 0))); s.position.set(...R(c(0), c(1), w)); } else if (pl === 'coronal') { s.rotation.set(0, Math.PI, 0); s.position.set(...R(c(0), w, c(2))); } else { s.rotation.set(0, -Math.PI / 2, 0); s.position.set(...R(w, c(1), c(2))); } this.draw(); }
  mark(f) { this.sel = f && f.p ? f : null; this.draw(); }
  set(k, v) { this.S[k] = v; this.draw(); }
  view(n) { this.orb.go(...{ left: [-Math.PI / 2, 1.45], right: [Math.PI / 2, 1.45], front: [Math.PI, 1.4], back: [0, 1.4], top: [0, .07], below: [Math.PI, 3.07] }[n]); }
  draw() { if (this.q) return; this.q = requestAnimationFrame(() => { this.q = 0; this.now(); }); }
  now() {
    const S = this.S, cut = S.mode === 'cut', b = this.brain; b.material = S.mode === 'glass' ? this.glass : this.solid; b.visible = S.mode !== 'off'; this.sl.visible = cut || (S.mode === 'glass' && S.plane);
    this.nuc.visible = S.deep && S.mode === 'glass'; this.fg.visible = S.find;
    let pl = null; if (cut && this.pl) { const n = this.clip.normal, c = this.cam.position; if (this.pl === 'axial') { const s = c.y > this.w ? -1 : 1; n.set(0, s, 0); this.clip.constant = -s * this.w; } else if (this.pl === 'coronal') { const s = c.z > -this.w ? -1 : 1; n.set(0, 0, s); this.clip.constant = s * this.w; } else { const s = c.x > this.w ? -1 : 1; n.set(s, 0, 0); this.clip.constant = -s * this.w; } pl = [this.clip]; }
    this.solid.clippingPlanes = pl;
    this.key.position.copy(this.cam.position).add(new THREE.Vector3(60, 160, 40)); this.key.target.position.set(0, 0, 0);
    this.ring.visible = !!(this.sel && S.find); if (this.ring.visible) { this.ring.position.set(...R(...this.sel.p)); this.ring.geometry = this.rg[this.sel.r > 4 ? 1 : 0]; this.ring.scale.setScalar(/cmb|cb[ld]|vein/.test(this.sel.type) ? 6.5 : this.sel.r * 1.25); this.ring.quaternion.copy(this.cam.quaternion); }
    this.r.render(this.sc, this.cam); this.lb.hidden = !S.label; if (S.label) { const w = this.el.clientWidth, h = this.el.clientHeight, v = new THREE.Vector3(), used = []; for (const l of this.lab) { v.copy(l.p).project(this.cam); l.e.style.transform = `translate(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`; const x = (v.x + 1) / 2 * w, y = (1 - v.y) / 2 * h, W = l.e.textContent.length * 3.6 + 9, hit = used.some(u => Math.abs(u[0] - x) < u[2] + W && Math.abs(u[1] - y) < 24) || x < W || x > w - W; l.e.style.visibility = hit ? 'hidden' : ''; if (!hit) used.push([x, y, W]); } }
  }
}

// ---- One cortical arteriole, cut open
export class Wall3D {
  constructor(el) {
    this.el = el; const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); const cv = r.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'Cut-open cortical arteriole. Drag or use the arrow keys to turn it.'); el.prepend(cv);
    const sc = this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, .1, 100); sc.add(new THREE.HemisphereLight(0xfff2f2, 0x402028, 1.7)); const L = new THREE.DirectionalLight(0xffffff, 2.4); L.position.set(4, 7, 9); sc.add(L);
    this.g = new THREE.Group(); this.g.rotation.z = .12; sc.add(this.g); this.orb = new Orbit(cv, this.cam, () => this.draw(), { th: .8, ph: 1.05, r: 14.5, min: 8, max: 26 });
    const ro = new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1.1 ? 40 : 30; this.cam.updateProjectionMatrix(); this.draw(); }); ro.observe(el);
  }
  draw() { if (this.q) return; this.q = requestAnimationFrame(() => { this.q = 0; this.r.render(this.sc, this.cam); }); }
  stage(n) {
    const G = this.g; G.traverse(o => o.geometry?.dispose()); G.clear(); let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, LEN = 7;
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, side: THREE.DoubleSide, ...o });
    const arc = (r0, r1, a0, a1, x0, len, mat, bulge) => { const sh = new THREE.Shape(); sh.absarc(0, 0, r1, a0, a1, false); sh.absarc(0, 0, r0, a1, a0, true); const g = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false, curveSegments: 40, steps: bulge ? 40 : 1 }); g.translate(0, 0, x0); if (bulge) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = bulge(Math.atan2(p.getY(i), p.getX(i)), p.getZ(i)); p.setX(i, p.getX(i) * k); p.setY(i, p.getY(i) * k); } g.computeVertexNormals(); } g.rotateY(Math.PI / 2); const m = new THREE.Mesh(g, mat); G.add(m); return m; };
    const A0 = 2.35, A1 = A0 + 4.45, lum = [1.25, 1.25, 1.2, 1.42, 1.5][n], AM = M(0x3fdc6d, { emissive: 0x0d5a26, emissiveIntensity: .7 }), SM = M(0xd8707c), bul = n === 4 ? (a, z) => 1 + .5 * Math.exp(-(((a - 4.4) / .8) ** 2)) * Math.exp(-(((z) / 1.2) ** 2)) : null, X0 = -LEN / 2;
    arc(lum, lum + .08, A0, A1, X0, LEN, M(0xf6c7c0), bul); // endothelium
    const w0 = lum + .1; // smooth muscle rings
    const cells = [14, 14, 0, 0, 0][n]; for (let i = 0; i < cells; i++) { const x = X0 + LEN * i / cells + .04; const lost = n === 1 && i % 5 === 3; if (!lost) arc(w0, w0 + .36, A0, A1, x, LEN / cells - .09, SM); }
    if (n === 1) { arc(w0 + .38, w0 + .5, A0, A1, X0, LEN, AM); for (let i = 3; i < 14; i += 5) arc(w0, w0 + .4, A0 + .4, A0 + 2.6, X0 + LEN * i / 14, LEN / 14, AM); }
    if (n === 2) arc(w0, w0 + .62, A0, A1, X0, LEN, AM);
    const FB = M(0xb3123a, { emissive: 0x50061a, emissiveIntensity: .6 });
    if (n === 4) { arc(w0, w0 + .22, A0, A1, X0, 2, AM, bul); arc(w0, w0 + .22, A0, A1, 1.5, 2, AM, bul); arc(w0, w0 + .34, A0, A1, X0 + 2, 3, FB, bul); }
    if (n >= 3) { if (n === 3) arc(w0, w0 + .22, A0, A1, X0, LEN, AM); if (n === 3) arc(w0 + .5, w0 + .76, A0, A1, X0, LEN, AM); else { arc(w0 + .42, w0 + .64, A0, A1, X0, 1.7, AM); arc(w0 + .42, w0 + .64, A0, A1, 1.8, 1.7, AM); } }
    const adv = w0 + [.42, .54, .66, .8, .68][n]; if (n < 4) arc(adv, adv + .1, A0, A1, X0, LEN, M(0xcdb8c6, { transparent: true, opacity: .55 })); else { arc(adv, adv + .1, A0, A1, X0, 2, M(0xcdb8c6, { transparent: true, opacity: .55 })); arc(adv, adv + .1, A0, A1, 1.7, 1.8, M(0xcdb8c6, { transparent: true, opacity: .55 })); }
    const rb = new THREE.LatheGeometry([[0, .035], [.1, .045], [.17, .075], [.21, .05], [.22, 0], [.21, -.05], [.17, -.075], [.1, -.045], [0, -.035]].map(p => new THREE.Vector2(...p)), 18), RM = M(0xe0283c, { roughness: .4 }), N = n === 4 ? 150 : 46, I = new THREE.InstancedMesh(rb, RM, N), o = new THREE.Object3D();
    for (let i = 0; i < N; i++) { if (i < 46) { const a = rnd() * 6.28, q = Math.sqrt(rnd()) * (lum - .28); o.position.set(X0 + .2 + rnd() * (LEN - .4), Math.sin(a) * q, Math.cos(a) * q); } else { const a = 4.4 + (rnd() - .5) * 1.5, q = 2.5 + rnd() ** 1.6 * 1.7; o.position.set((rnd() - .5) * 3.2, Math.sin(a) * q, -Math.cos(a) * q); } o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }
    G.add(I); this.draw();
  }
}
