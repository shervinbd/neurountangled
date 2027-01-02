// The 3D picture of the network in flow.js. The big sinuses and the brain's outline were traced from one patient's scan.
// The smaller veins, the feeding arteries, the eyes and the cord are drawn by hand.
import * as THREE from '../lib/three.module.min.js';
import { PIPES } from './flow.js?v=20261229use';
const gun = async (s, T) => new T(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const V = p => new THREE.Vector3(p[0] - 88, p[2] - 104, 122 - p[1]);
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const COL = { usual: '#6aa9f5', shunt: '#ff4d2e', forward: '#ffffff', back: '#ffd21f', artery: '#d8002f', strain: '#ffb08a' };
// which pipes each traced surface belongs to
const SKIN = { sss: ['sssA', 'sssM', 'sssP'], conf: ['sssP', 'tsL', 'tsR'], 'ts-l': ['tsL'], 'ts-r': ['tsR'], 'sig-l': ['sigL'], 'sig-r': ['sigR'], sts: ['sts'], vog: ['sts'] };
// camera: turn, tilt, distance, point it looks at
export const VIEW = { '': [2.25, 1.3, 517, [88, 122, 108]], ts: [2.05, 1.32, 440, [112, 140, 92]], sss: [2.0, 1.02, 473, [100, 125, 138]], cav: [.95, 1.3, 428, [112, 76, 86]], fro: [.85, 1.3, 416, [100, 50, 108]], ver: [2.35, 1.28, 414, [96, 150, 92]], pet: [1.2, 1.45, 444, [104, 125, 37]] };
const NAMES = { sssM: ['Superior sagittal sinus', .25], tsL: ['Left transverse sinus', .45], sigL: ['Left sigmoid sinus', .45], tsR: ['Right transverse sinus', .5], sts: ['Straight sinus', .55], lab: ['Vein of Labbé', .25], tro: ['Vein of Trolard', .45], smc: ['Sylvian vein', .3], sov: ['Eye vein', .35], ips: ['Lower petrosal sinus', .5], sps1: ['Upper petrosal sinus', .5], fro: ['Frontal vein', .5], ver: ['Vermian vein', .35], icv: ['Internal cerebral vein', .2], bvr: ['Basal vein', .3], lmv: ['Vein up the midbrain', .6], brg: ['Petrosal vein', .5], pmv: ['Veins on the cord', .85] };
export const LABELS = { '': ['sssM', 'tsL', 'tsR', 'sts'], ts: ['sssM', 'tsL', 'sigL', 'lab', 'sps1', 'tro', 'tsR'], sss: ['sssM', 'tro', 'smc', 'tsL', 'tsR'], cav: ['sov', 'smc', 'ips', 'tro'], fro: ['fro', 'sssM', 'tro'], ver: ['ver', 'sts', 'icv', 'bvr', 'tsL', 'tsR'], pet: ['brg', 'lmv', 'pmv', 'bvr', 'sigL'] };
const HOLE = { ts: ['tsL', 1], tsv: ['lab', .1], sss: ['sssM', 0], cav: ['smc', 1], fro: ['fro', 0], ver: ['ver', 0], pet: ['brg', 0] };
const BALLOON = { ts: ['ana', .55], sss: ['tro', .6], cav: ['smc', .35], fro: ['fro', .45], ver: ['ver', .5], pet: ['pmv', .3] };

export class Model {
  constructor(host, { labels = true } = {}) {
    this.host = host; host.classList.add('v3'); host.innerHTML = '<p class="wait" role="status">Loading the 3D veins</p><div class="lb" aria-hidden="true"></div>'; this.lb = host.querySelector('.lb');
    this.labels = labels; [this.th, this.ph, this.d, this.at] = [...VIEW['']]; this.site = ''; this.time = 0;
    this.ready = this.load().catch(e => { console.error(e); host.querySelector('.wait').textContent = 'The 3D model could not start in this browser. The text beside it still works.'; });
  }
  async load() {
    const [L, D] = await Promise.all(['data/veins.json', 'data/paths.json'].map(async f => (await fetch(f + '?v=20261226w')).json()));
    const r = this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio));
    const c = this.cv = r.domElement; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '3D model of the veins of the brain. Drag, or use the arrow keys, to turn it. Use plus and minus to zoom.'); this.host.prepend(c);
    const sc = this.sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight(0xffffff, 0x4a5a58, 1.9)); this.key = new THREE.DirectionalLight(0xffffff, 1.7); sc.add(this.key, this.key.target); this.cam = new THREE.PerspectiveCamera(28, 1, 10, 2000);
    this.pipe = {}; for (const [k, { r, p }] of Object.entries(D.pipes)) { const cv = new THREE.CatmullRomCurve3(p.map(V), false, 'centripetal'); this.pipe[k] = { cv, r, len: cv.getLength(), see: cv.getSpacedPoints(60), off: 0 }; }
    this.skin = [];
    for (const d of L) {
      const p = await gun(d.p, Int16Array), i = await gun(d.i, Uint16Array), q = new Float32Array(d.n * 3), g = new THREE.BufferGeometry(); for (let k = 0; k < d.n; k++) { q[k * 3] = p[k * 3] / 50 - 88; q[k * 3 + 1] = p[k * 3 + 2] / 50 - 104; q[k * 3 + 2] = 122 - p[k * 3 + 1] / 50; }
      g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeVertexNormals();
      if (d.k === 'shell') { const o = new THREE.Mesh(g, this.glass(.85, .95, .92, .04, .38)); o.renderOrder = 9; sc.add(o); }
      else if (d.k.startsWith('e:')) this.area({ 'e:ts-l': 'temporal', 'e:sss': 'top', 'e:deep': 'deep' }[d.k], g);
      else if (SKIN[d.k]) this.addSkin(g, SKIN[d.k]);
      else { const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x5b86b8, transparent: true, opacity: .42, roughness: .6 })); o.renderOrder = 3; sc.add(o); }
    }
    const drawn = Object.keys(this.pipe).filter(k => !Object.values(SKIN).flat().includes(k)); for (const k of drawn) this.addSkin(this.tube(this.pipe[k]), [k]);
    for (const k of ['sigL', 'sigR']) { const P = this.pipe[k], pts = P.cv.getSpacedPoints(40).slice(26); this.addSkin(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 3.4, 12), [k]); }
    this.feed = {}; for (const [k, list] of Object.entries(D.feed)) { const o = this.feed[k] = new THREE.Group(); for (const p of list) { const q = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(V)), 50, 1.15, 8), new THREE.MeshStandardMaterial({ color: COL.artery, roughness: .5, emissive: 0x4a0010 })); q.renderOrder = 1; o.add(q); } o.visible = false; sc.add(o); }
    const ball = (p, s, m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), m); o.position.copy(V(p)); o.scale.set(s[0], s[2], s[1]); sc.add(o); return o; };
    this.area('sylvian', null, ball([138, 96, 112], [20, 26, 22], this.fog())); this.area('frontal', null, ball([106, 32, 112], [17, 20, 26], this.fog())); this.area('stem', null, ball([89, 146, 30], [13, 11, 24], this.fog())); this.area('vermis', null, ball([88, 186, 48], [18, 17, 16], this.fog()));
    this.eyeR = ball([122, 8, 58], [13, 13, 13], this.glass(1, .9, .85, .1, .5)); this.eyeR.renderOrder = 8; const e2 = ball([56, 8, 58], [13, 13, 13], this.glass(.85, .95, .92, .05, .4)); e2.renderOrder = 8;
    const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[89, 146, 24], [89, 150, 4], [88, 151, -24], [88, 151, -66]].map(V)), 40, 7, 20), this.glass(.9, .95, .9, .07, .4)); cord.renderOrder = 8; sc.add(cord);
    const cordFog = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[88, 150, 2], [88, 151, -24], [88, 151, -52]].map(V)), 40, 5.6, 16), this.fog()); sc.add(cordFog); this.area('cord', null, cordFog);
    this.spot = new THREE.Mesh(new THREE.SphereGeometry(3.4, 20, 16), new THREE.MeshBasicMaterial({ color: 0xfff2c9 })); this.halo = new THREE.Mesh(new THREE.SphereGeometry(7, 20, 16), new THREE.MeshBasicMaterial({ color: 0xff7a3c, transparent: true, opacity: .4, depthWrite: false })); this.spot.renderOrder = 11; this.halo.renderOrder = 10; this.spot.material.depthTest = false; sc.add(this.spot, this.halo);
    this.pouch = new THREE.Mesh(new THREE.SphereGeometry(6.6, 26, 20), new THREE.MeshStandardMaterial({ color: COL.shunt, roughness: .35, emissive: 0x3a0800 })); this.pouch.renderOrder = 4; sc.add(this.pouch);
    this.plugs = [0, 1, 2, 3].map(() => { const o = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: .9 })); o.renderOrder = 6; o.visible = false; sc.add(o); return o; });
    const cone = new THREE.ConeGeometry(1, 2.5, 10); this.nmax = 420; this.cones = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ transparent: true }), this.nmax); this.cones.frustumCulled = false; this.cones.setColorAt(0, new THREE.Color(1, 1, 1)); this.cones.renderOrder = 6; sc.add(this.cones);
    this.lab = Object.entries(NAMES).map(([k, [t, u]]) => { const e = document.createElement('span'); e.textContent = t; this.lb.append(e); return { k, e, p: this.pipe[k].cv.getPointAt(u) }; });
    this.bind(c); this.host.querySelector('.wait').remove(); this.ok = true; if (this.next) this.show(...this.next); new ResizeObserver(() => this.size()).observe(this.host); this.size(); this.loop();
  }
  glass(r, g, b, a, e) { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color(r, g, b) }, a: { value: a }, e: { value: e } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a,e;varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),v));gl_FragColor=vec4(c,a+e*pow(f,2.4));}' }); }
  fog() { return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float a;varying vec3 n,v;void main(){float f=abs(dot(normalize(n),v));gl_FragColor=vec4(1.,.62,.42,a*pow(f,1.5));}' }); }
  area(k, g, o) { this.areas ??= {}; if (!o) { o = new THREE.Mesh(g, this.fog()); this.sc.add(o); } o.renderOrder = 7; o.visible = false; this.areas[k] = o; }
  tube({ cv, r, len }) { return new THREE.TubeGeometry(cv, Math.round(len / 2) + 8, r, 12); }
  addSkin(g, keys) { // remember, for every point of the surface, the vein it belongs to
    const q = g.attributes.position, n = q.count, own = new Uint8Array(n), v = new THREE.Vector3(); if (keys.length > 1) for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, i); let m = 1e9; keys.forEach((k, j) => { for (const s of this.pipe[k].see) { const d = s.distanceToSquared(v); if (d < m) { m = d; own[i] = j; } } }); }
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, opacity: .72, roughness: .4 })); o.renderOrder = 4; this.sc.add(o); this.skin.push({ o, keys, own, p0: q.array.slice(), n0: g.attributes.normal.array.slice() });
  }
  // r: the solved flow. t: what classify says. s: the strain on each area.
  show(r, t, s, { site = '', balloon = false, view } = {}) {
    this.next = [r, t, s, { site, balloon, view }]; if (!this.ok) return; Object.assign(this, { r, t, site });
    const a = new THREE.Color(COL.usual), b = new THREE.Color(COL.shunt), rest = this.rest ??= r, look = {};
    for (const k of Object.keys(PIPES)) { const e = Math.min(1, r.share[k] * 1.25), shut = r.g[k] === 0; look[k] = { c: shut ? new THREE.Color('#4a5257') : a.clone().lerp(b, e), w: shut ? -.45 : Math.min(1.5, Math.max(0, (r.p[PIPES[k][0]] + r.p[PIPES[k][1]]) / 2 - 9) * .07) * (PIPES[k][3] === 'sinus' ? .7 : 1) }; }
    for (const { o, keys, own, p0, n0 } of this.skin) { const p = o.geometry.attributes.position, c = o.geometry.attributes.color; for (let i = 0; i < own.length; i++) { const l = look[keys[own[i]]]; c.setXYZ(i, l.c.r, l.c.g, l.c.b); for (let j = 0; j < 3; j++) p.array[i * 3 + j] = p0[i * 3 + j] + n0[i * 3 + j] * l.w; } p.needsUpdate = c.needsUpdate = true; }
    for (const [k, o] of Object.entries(this.feed)) o.visible = t.on && k === site;
    const h = HOLE[r.inVein && site === 'ts' ? 'tsv' : site]; this.spot.visible = this.halo.visible = t.on; if (h) { const p = this.pipe[h[0]].cv.getPointAt(h[1]); this.spot.position.copy(p); this.halo.position.copy(p); }
    const z = BALLOON[site]; this.pouch.visible = !!(balloon && t.cvd && z); if (z) this.pouch.position.copy(this.pipe[z[0]].cv.getPointAt(z[1]));
    for (const [k, o] of Object.entries(this.areas)) { const v = !t.on || (k === 'temporal' && !t.cvd) ? 0 : s[k]; o.visible = v > 0; o.material.uniforms.a.value = v > 1 ? .8 : .42; }
    this.eyeR.material.uniforms.c.value.set((t.on && (r.flow.sov < -.3 || (site === 'cav' && r.flow.sov < -.1))) ? '#ff5a4a' : '#ffe6d8'); this.eyeR.material.uniforms.a.value = (t.on && (r.flow.sov < -.3 || (site === 'cav' && r.flow.sov < -.1))) ? .4 : .08;
    // a collar marks each narrowed or closed place
    let n = 0; for (const [k, v] of Object.entries(PIPES)) { if (r.g[k] >= v[2] * .99 || n > 3 || k === 'pmv' || k === 'sps1' || (k === 'sps2' && site === 'ts')) continue; const P = this.pipe[k], u = { tsL: .8, sigL: .3, lab: .92, sssM: .22, fro: .8, sov: .6, sts: .5, ips: .35, lmv: .5, brg: .6, tsR: .7 }[k] ?? .5, o = this.plugs[n++], q = P.cv.getPointAt(u); o.position.copy(q); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), P.cv.getTangentAt(u)); const R = Math.max(2.4, P.r * 1.35); o.scale.set(R, r.g[k] ? 2 : 4.5, R); o.visible = true; o.material.color.set(r.g[k] ? '#b9c4c2' : '#1d2321'); o.material.opacity = 1; }
    for (; n < 4; n++) this.plugs[n].visible = false;
    if (view) this.go(view); else this.draw();
  }
  arrows(dt) { // small cones that ride along each vein, faster where there is more flow
    let n = 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), s = new THREE.Vector3(), w = new THREE.Color(COL.forward), y = new THREE.Color(COL.back), inv = this.r.inVein && this.r.at === 'lab' ? ['ana'] : [];
    for (const [k, P] of Object.entries(this.pipe)) {
      const f = this.r.flow[k]; if (Math.abs(f) < .03 || !this.r.g[k]) continue; const dir = Math.sign(f), step = 10, cnt = Math.max(1, Math.floor(P.len / step)), sp = 5 + 11 * Math.min(1.6, Math.sqrt(Math.abs(f) / 1.4)); P.off = (P.off + dir * sp * dt / P.len + 1) % (1 / cnt);
      const bad = this.t.reflux.includes(k) || this.t.sinusBack.includes(k) || inv.includes(k), R = Math.min(2.6, P.r * .62 + .35) * (this.r.share[k] > .15 ? 1.12 : .92);
      for (let i = 0; i < cnt && n < this.nmax; i++) { const u = Math.min(.999, Math.max(.001, i / cnt + P.off)), p = P.cv.getPointAt(u), t = P.cv.getTangentAt(u).multiplyScalar(dir); q.setFromUnitVectors(up, t); s.setScalar(R); this.cones.setMatrixAt(n, m.compose(p, q, s)); this.cones.setColorAt(n++, bad ? y : w); }
    }
    this.cones.count = n; this.cones.instanceMatrix.needsUpdate = true; this.cones.instanceColor.needsUpdate = true;
  }
  loop() { let last = 0; const f = t => { requestAnimationFrame(f); if (this.still || !this.r || !this.host.offsetParent || !this.seen) return; const dt = Math.min(.05, (t - last) / 1000); last = t; if (calm()) { if (!this.once) { this.once = 1; this.draw(); } return; } this.time += dt; const k = 1 + .16 * Math.sin(this.time * 6.6); this.halo.scale.setScalar(k); this.pouch.scale.setScalar(1 + .05 * Math.sin(this.time * 6.6)); this.draw(dt); }; this.seen = true; new IntersectionObserver(e => { this.seen = e[0].isIntersecting; }).observe(this.host); requestAnimationFrame(f); }
  go(v) { const [th, ph, d, at] = v, a = [this.th, this.ph, this.d, ...this.at], t = performance.now(), id = this.an = Math.random(); let x = (th - a[0]) % 6.2832; if (x > Math.PI) x -= 6.2832; if (x < -Math.PI) x += 6.2832; const b = [a[0] + x, ph, d, ...at], set = k => { const z = a.map((u, i) => u + (b[i] - u) * k); [this.th, this.ph, this.d] = z; this.at = z.slice(3); this.draw(); }; if (calm()) return set(1); const f = n => { if (this.an !== id) return; const k = Math.min(1, Math.max(0, (n - t) / 700)); set(k * k * (3 - 2 * k)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  zoom(k) { this.an = 0; this.d = Math.min(620, Math.max(170, this.d * k)); this.draw(); }
  bind(c) {
    c.style.touchAction = 'pan-y'; const on = new Map(); let gap = 0; const turn = (a, b) => { this.an = 0; this.th += a; this.ph = Math.min(2.9, Math.max(.08, this.ph + b)); this.draw(); };
    c.addEventListener('pointerdown', e => { on.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType !== 'touch') c.setPointerCapture(e.pointerId); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(n, e => { on.delete(e.pointerId); gap = 0; });
    c.addEventListener('pointermove', e => { const s = on.get(e.pointerId); if (!s) return; on.set(e.pointerId, [e.clientX, e.clientY]); if (on.size > 1) { const [a, b] = [...on.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) this.zoom(gap / g); gap = g; return; } turn(-(e.clientX - s[0]) * .008, -(e.clientY - s[1]) * .008); });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { e.preventDefault(); turn(...k); } else if (e.key === '+' || e.key === '=') this.zoom(.88); else if (e.key === '-') this.zoom(1.14); });
  }
  size() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h || !this.ok) return; this.gl.setSize(w, h, false); this.asp = w / h; this.draw(); }
  draw(dt = 0) {
    if (!this.ok || !this.asp || !this.r) return; this.arrows(dt); const s = Math.sin(this.ph), r = this.asp < 1.1 ? this.d * 1.1 / this.asp : this.d, cam = this.cam, o = V(this.at); cam.aspect = this.asp; cam.position.set(o.x + r * s * Math.sin(this.th), o.y + r * Math.cos(this.ph), o.z + r * s * Math.cos(this.th)); cam.lookAt(o); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.key.position.copy(cam.position).add(new THREE.Vector3(80, 200, 0)); this.gl.render(this.sc, cam);
    const w = this.host.clientWidth, h = this.host.clientHeight, want = LABELS[this.site] || [], used = [];
    for (const { k, e, p } of this.lab) {
      const show = this.labels && want.includes(k) && (w > 520 || want.indexOf(k) < 5); e.hidden = !show; if (!show) continue; const q = p.clone().project(cam), X = (q.x + 1) / 2 * w, Y = (1 - q.y) / 2 * h, a = e.offsetWidth, b = e.offsetHeight; let x = Math.min(w - a - 4, Math.max(4, X + ((X > w / 2 && X + a + 26 < w) || X < a + 26 ? 22 : -a - 22))), y = Y - b / 2;
      for (let n = 0; n < 24; n++) { const v = used.find(([u, z, c, d]) => x < u + c + 4 && u < x + a + 4 && y < z + d + 2 && z < y + b + 2); if (!v) break; y = v[1] + v[3] + 3; } y = Math.max(x < 116 ? 44 : 2, Math.min(h - b - 2, y)); used.push([x, y, a, b]); e.style.transform = `translate(${x}px,${y}px)`; const ex = X > x + a / 2 ? x + a : x, dx = X - ex, dy = Y - y - b / 2; e.style.setProperty('--l', Math.hypot(dx, dy) + 'px'); e.style.setProperty('--a', Math.atan2(dy, dx) + 'rad'); e.style.setProperty('--x', ex - x + 'px');
    }
  }
}
