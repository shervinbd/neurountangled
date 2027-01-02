import * as THREE from './lib/three.module.min.js';
import { AVM_SITES } from './cases.js?v=20261230rev14';
// x to the right, y forward, z up in mm; three.js has y up.
const V = p => new THREE.Vector3(p[0], p[2], -p[1]);
const text = async u => { const e = document.querySelector(`script[data-file="${u}"]`); return e ? JSON.parse(e.textContent) : (await fetch(u)).json(); };
const gun = async (s, T) => new T(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const VIEWS = { front: [Math.PI, 1.42], left: [-Math.PI / 2, 1.42], right: [Math.PI / 2, 1.42], top: [Math.PI, .25] };
const RED = '#ff5a4d', VEIN = '#6f9bff', NIDUS = '#ffb347';
// The time each normal artery begins to fill, in seconds, by its order in the tree.
const vert = 'attribute float t;varying float vT;varying vec3 vN;varying vec3 vP;void main(){vT=t;vN=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);vP=q.xyz;gl_Position=projectionMatrix*q;}';
const frag = 'uniform vec3 c;uniform float clock;uniform float all;varying float vT;varying vec3 vN;varying vec3 vP;void main(){float f=max(all,smoothstep(vT,vT+.12,clock));float l=.35+.65*abs(dot(normalize(vN),normalize(-vP)));gl_FragColor=vec4(mix(vec3(.26,.3,.4),c,f)*l,1.);}';

export class Avm3d {
  constructor(el) { this.el = el; [this.th, this.ph] = [-.75, 1.3]; this.clock = 9; this.ready = this.load(); }
  async load() {
    const [b, art, vein] = await Promise.all(['data/brain.json', 'data/arteries.json', 'data/veins.json'].map(text)), p = await gun(b.p, Int16Array), i = await gun(b.i, Uint32Array), q = new Float32Array(b.n * 3);
    for (let k = 0; k < b.n; k++) { q[k * 3] = p[k * 3] / 100; q[k * 3 + 1] = p[k * 3 + 2] / 100; q[k * 3 + 2] = -p[k * 3 + 1] / 100; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeVertexNormals();
    const r = this.gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setClearColor(0x0b0b0c); const c = this.cv = r.domElement; c.tabIndex = 0; c.setAttribute('role', 'img'); this.el.prepend(c);
    this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(30, 1, 10, 1500);
    // Glass brain: only its edges show, so the vessels stay visible.
    const glass = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);vP=q.xyz;gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 vN;varying vec3 vP;void main(){float e=1.-abs(dot(normalize(vN),normalize(-vP)));gl_FragColor=vec4(.72,.73,.76,.05+.3*pow(e,2.2));}' });
    const m = new THREE.Mesh(g, glass); m.renderOrder = 2; this.sc.add(m);
    this.art = art; this.vein = vein; this.g = new THREE.Group(); this.sc.add(this.g); this.mats = [];
    const paths = art.map(v => { const n = v.p.length / 3; return { pts: Array.from({ length: n }, (_, k) => V([v.p[k * 3] / 10, v.p[k * 3 + 1] / 10, v.p[k * 3 + 2] / 10])), r: v.r }; });
    art.forEach((v, j) => { let t = 0, k = j; const seen = new Set(); while (art[k].a >= 0 && !seen.has(k)) { seen.add(k); t++; k = art[k].a; } paths[j].t = [t * .16, t * .16 + .22]; });
    this.paths = paths; this.sc.add(this.tubes(paths, RED));
    const s = (pts, r, t) => ({ pts: new THREE.CatmullRomCurve3(pts.map(V)).getPoints(50), r: [r, r], t });
    this.normal = [s(vein.sss, 2.6, [3.6, 4.4]), s([vein.gal, [0, -70, -2], vein.tor], 2, [3.9, 4.4]), ...vein.trans.map(q => s(q, 2.7, [4.4, 5]))];
    this.sc.add(this.tubes(this.normal, VEIN)); this.bind(c); this.ok = true; this.el.querySelector('.load')?.remove(); new ResizeObserver(() => this.size()).observe(this.el); this.size(); if (this.s) this.set(this.s);
  }
  // One mesh for a set of paths. t: when contrast enters and leaves, in seconds.
  tubes(list, col) {
    const S = 8, pos = [], nor = [], T = [], idx = [];
    for (const { pts: P, r, t } of list) { const n = P.length, o = pos.length / 3; let u = new THREE.Vector3(.3, .8, .5);
      for (let k = 0; k < n; k++) { const d = P[Math.min(n - 1, k + 1)].clone().sub(P[Math.max(0, k - 1)]).normalize(); u = u.clone().addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), f = k / (n - 1), R = r[0] + (r[1] - r[0]) * f;
        for (let a = 0; a < S; a++) { const q = u.clone().multiplyScalar(Math.cos(a / S * 6.2832)).addScaledVector(w, Math.sin(a / S * 6.2832)); nor.push(q.x, q.y, q.z); pos.push(P[k].x + q.x * R, P[k].y + q.y * R, P[k].z + q.z * R); T.push(t[0] + (t[1] - t[0]) * f); if (k < n - 1) { const b = (a + 1) % S, A = o + k * S; idx.push(A + a, A + b, A + S + a, A + b, A + S + b, A + S + a); } } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('t', new THREE.Float32BufferAttribute(T, 1)); g.setIndex(idx); const m = this.mat(col), q = new THREE.Mesh(g, m); q.renderOrder = 1; return q;
  }
  mat(col) { const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: vert, fragmentShader: frag, uniforms: { c: { value: new THREE.Color(col).convertLinearToSRGB() }, clock: { value: 9 }, all: { value: 0 } } }); this.mats.push(m); return m; }
  set(s) {
    this.s = s; if (!this.ok) return; for (const o of [...this.g.children]) { o.geometry.dispose(); this.mats.splice(this.mats.indexOf(o.material), 1); this.g.remove(o); }
    const site = this.vein.sites[s.site], side = Math.sign(site.c[0]), R = s.cm * 5, C = V(site.c), feed = { frontal: ['pre'], motor: ['prc', 'cen'], language: ['ang', 'pte'], temporal: ['ate'], visual: ['cal'], deep: ['m1'], cerebellum: ['bas'] }[s.site];
    // Larger ones grow inward, so that they stay inside the head.
    const mid = V([side * 28, -20, 5]), c = C.clone().addScaledVector(mid.clone().sub(C).normalize(), s.site === 'deep' ? 0 : Math.max(0, R - 14) * .75), feeders = [], tang = [], veins = [];
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, ball = () => { let q; do q = new THREE.Vector3(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); while (q.length() > 1); return q; };
    const n = Math.round(9 + s.cm * 4); for (let k = 0; k < n; k++) { const pts = Array.from({ length: 7 }, () => c.clone().addScaledVector(ball(), R * .96)); tang.push({ pts: new THREE.CatmullRomCurve3(pts).getPoints(46), r: [.55 + s.cm * .07, .55 + s.cm * .07], t: [.55, .75] }); }
    let ends = 0;
    for (const id of feed) { const j = this.art.findIndex(v => v.id === id && (v.s === side || id === 'bas')), P = this.paths[j].pts; const k = s.site === 'deep' ? Math.floor(P.length * .5) : s.site === 'cerebellum' ? P.length - 8 : P.reduce((b, q, i) => { const d = q.distanceTo(c) - R; return Math.abs(d - 9) < Math.abs(P[b].distanceTo(c) - R - 9) ? i : b; }, 0);
      const a = P[k], to = c.clone().addScaledVector(a.clone().sub(c).normalize(), R * .7), way = s.site === 'cerebellum' ? [a, V([14, -24, -20]), V([27, -40, -24]), to] : [a, a.clone().lerp(to, .5).add(new THREE.Vector3(0, 2, 2)), to];
      for (const w of s.site === 'deep' ? [-3, 0, 3] : [0]) feeders.push({ pts: new THREE.CatmullRomCurve3(way.map((q, i) => i && i < way.length ? q.clone().add(new THREE.Vector3(0, w * .6, w)) : q)).getPoints(40), r: s.site === 'deep' ? [.7, .6] : [1.7 + s.cm * .12, 1.3], t: [.4, .58] });
      // The feeding branch itself is wide.
      if (!['deep', 'cerebellum'].includes(s.site)) feeders.push({ pts: P.slice(0, k + 1), r: [this.paths[j].r[0] + .7, 1.7 + s.cm * .12], t: this.paths[j].t.map(x => Math.min(x, .45)) });
      if (!ends++) this.an = way[1] && new THREE.CatmullRomCurve3(way).getPoint(.55); }
    const vr = 1.6 + s.cm * .22, curve = (pts, t) => veins.push({ pts: new THREE.CatmullRomCurve3(pts).getPoints(60), r: [vr * 1.15, vr], t });
    if (s.drain && s.drain !== 'deep') { const pts = site.sup.map(V), j = this.sinus(site.sup.at(-1)); curve([c.clone().lerp(pts[0], Math.min(.6, R / (c.distanceTo(pts[0]) + .1))), ...pts], [.72, 1.1]); if (j) veins.push(j); }
    if (s.drain && s.drain !== 'surface') { const g = V(this.vein.gal), w = s.site === 'cerebellum' ? [V([10, -46, -20]), V([2, -42, -6])] : [c.clone().lerp(g, .5).add(new THREE.Vector3(0, -6, 0)), V([side * 4, -30, 10])]; curve([c.clone().lerp(w[0], .3), ...w, g], [.72, 1.05]); veins.push({ ...this.normal[1], t: [1.05, 1.3], r: [2.25, 2.25] }); }
    this.g.add(this.tubes(feeders, RED), this.tubes(tang, NIDUS), this.tubes(veins, VEIN));
    if (s.aneurysm && this.an) { const r = 3.4, q = new THREE.SphereGeometry(r, 20, 16); q.translate(this.an.x, this.an.y + r * .8, this.an.z); q.setAttribute('t', new THREE.Float32BufferAttribute(new Float32Array(q.attributes.position.count).fill(.5), 1)); this.g.add(new THREE.Mesh(q, this.mat(RED))); }
    this.cv.setAttribute('aria-label', `Glass 3D brain with a drawn AVM of ${s.cm} cm: ${AVM_SITES[s.site].n}. Drag or use the arrow keys to turn it.`); this.tick(this.clock);
  }
  sinus(end) { const n = this.normal, trans = Math.abs(end[0]) > 5; const p = trans ? n[end[0] < 0 ? 2 : 3].pts : n[0].pts, e = V(end); let k = 0; p.forEach((q, i) => { if (q.distanceTo(e) < p[k].distanceTo(e)) k = i; }); const pts = p.slice(k); return pts.length > 3 && { pts, r: [2.9, 2.9], t: [1.1, 1.5] }; }
  tick(t) { this.clock = t; for (const m of this.mats) m.uniforms.clock.value = t; this.draw(); }
  look(v) { [this.th, this.ph] = VIEWS[v]; this.draw(); }
  bind(c) {
    c.style.touchAction = 'pan-y'; let s = null; c.addEventListener('pointerdown', e => { s = [e.clientX, e.clientY]; if (e.pointerType !== 'touch') c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!s) return; this.th -= (e.clientX - s[0]) * .008; this.ph = Math.min(3, Math.max(.1, this.ph - (e.clientY - s[1]) * .008)); s = [e.clientX, e.clientY]; this.draw(); this.onturn?.(); });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(n, () => { s = null; });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (!k) return; e.preventDefault(); this.th += k[0]; this.ph = Math.min(3, Math.max(.1, this.ph + k[1])); this.draw(); this.onturn?.(); });
  }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.draw(); }
  draw() { if (!this.ok || this.q) return; this.q = requestAnimationFrame(() => { this.q = 0; const r = 330 / Math.min(1, this.cam.aspect * .92), m = new THREE.Vector3(0, 3, 22); this.cam.position.set(m.x + r * Math.sin(this.ph) * Math.sin(this.th), m.y + r * Math.cos(this.ph), m.z + r * Math.sin(this.ph) * Math.cos(this.th)); this.cam.lookAt(m); this.gl.render(this.sc, this.cam); }); }
}
