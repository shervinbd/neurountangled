// The 3D view of the plaque lab: a diseased artery drawn too thick, on the real brain of a healthy volunteer.
import { makeArtery } from '../../lib/artery3d.mjs';
import { AXIS, arteries, inside, lesions } from './flat.js?v=20261231side';
import { SITES, branches, footAt, lumenAt, turn } from './logic.js?v=20261231side';
const T = window.THREE, DEG = 180 / Math.PI, V = (x, y, z) => new T.Vector3(x, y, z), FAT = 1.75, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const COL = { open: 0xc2363b, risk: 0xffb81f, shut: 0x77777c, deep: 0xc2363b, infarct: 0xff7a45, plaque: 0xe3b95c };
// All places are in mm. x: the patient's left. y: up. z: forward. The same as looking at the person from the front.
// The scans use x to the right, y forward, z up, so a point of a scan moves here through S.
const S3 = p => V(-p[0], p[2], p[1]);
const curve = pts => { const c = new T.CatmullRomCurve3(pts.map(p => V(...p))); return t => c.getPoint(clamp(t)); };
const BA = curve(AXIS.basilar), M1 = curve(AXIS.mca);
const FRAME = {
  basilar: t => { const c = BA(t); return { c: [c.x, c.y, c.z], u: [0, 0, -1], v: [1, 0, 0] }; },
  mca: t => { const c = M1(t); return { c: [c.x, c.y, c.z], u: [0, 1, 0], v: [0, 0, -1] }; },
};
const CAM = { basilar: { th: .86, ph: 1.36, d: 112, at: V(4, -28, -14) }, mca: { th: .44, ph: 1.1, d: 164, at: V(37, 3, -8) } };

/* ---------- the real brain ---------- */
const FACE = { front: { w: 74.25, x: [.125, -74.375], v: [36.375, -52.375] }, top: { w: 74.25, x: [.125, -74.375], v: [-1.875, -112.375] } }, CUT = { y: -2, z: 36 };
const own = (name, kind) => window.simFiles?.[`brain/${name}`] || new URL(`brain/${name}`, import.meta.url).href;
const open = async (s, A) => new A(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const picture = name => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = own(name); });
let store; const anatomy = () => store ||= (async () => {
  const [d, art, front, top] = await Promise.all([fetch(own('anatomy.json')).then(r => r.json()), arteries(), picture('front.webp'), picture('top.webp')]), out = { art, front, top };
  for (const k of ['stem', 'hemi']) {
    const [p, i, dep] = await Promise.all([open(d[k].p, Int16Array), open(d[k].i, Uint16Array), open(d[k].d, Uint8Array)]), q = new Float32Array(p.length), j = new Uint16Array(i.length);
    for (let n = 0; n < p.length; n += 3) { q[n] = -p[n] / 100; q[n + 1] = p[n + 2] / 100; q[n + 2] = p[n + 1] / 100; } for (let n = 0; n < i.length; n += 3) { j[n] = i[n]; j[n + 1] = i[n + 1]; j[n + 2] = i[n + 2]; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(q, 3)); g.setIndex(new T.BufferAttribute(j, 1)); g.computeVertexNormals(); out[k] = { g, dep };
  }
  return out;
})();
const noise = (x, y, z) => Math.sin(x * 1.3 + Math.sin(y * .9) * 1.7) * Math.sin(y * 1.1 + Math.sin(z * 1.2) * 1.4) * Math.sin(z * .8 + x * .5);
// Wet tissue: solid at its edges, and as clear in the middle as `a` says.
const tissue = folia => new T.ShaderMaterial({ transparent: true, uniforms: { folia: { value: folia } }, side: T.FrontSide, vertexShader: 'attribute vec4 tint;varying vec4 t;varying vec3 n;varying vec3 p;varying float up;varying vec3 o;void main(){t=tint;o=position;n=normalize(normalMatrix*normal);up=normal.y;vec4 q=modelViewMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*q;}',
  fragmentShader: 'uniform float folia;varying vec3 o;varying vec4 t;varying vec3 n;varying vec3 p;varying float up;void main(){vec3 N=normalize(n),E=normalize(-p),L=normalize(vec3(-.35,.65,.75));float f=1.-abs(dot(N,E)),d=max(0.,dot(N,L)),s=pow(max(0.,dot(N,normalize(L+E))),38.);float k=folia*smoothstep(.75,1.,t.a)*smoothstep(-24.,-32.,o.z)*(1.-pow(abs(sin(o.y*2.5+1.3*sin(o.x*.17+1.)+1.2*sin(o.z*.15)+.5*sin(o.x*.6+o.z*.45))),.45))*(.6+.4*sin(o.x*.31+o.y*.8));vec3 c=t.rgb*(1.-.3*k)*(.3+.12*up+.72*d)+vec3(1.,.93,.88)*s*.2;gl_FragColor=vec4(c,mix(t.a,1.,f*f*.75));}' });

/* ---------- vessels ---------- */
// A tube that can taper, with round ends. r is a function of 0 to 1.
const vessel = (pts, r, mat, sides = 12, rough = 0) => {
  const c = new T.CatmullRomCurve3(pts, false, 'centripetal'), L = c.getLength(), n = Math.round(clamp(L * 1.6, 14, 160)), f = c.computeFrenetFrames(n, false), pos = [], idx = [], o = new T.Vector3();
  for (let i = 0; i <= n; i++) { const t = i / n, rr = r(t), e = Math.min(t, 1 - t) * L, cap = e < rr ? Math.sqrt(Math.max(0, 1 - (1 - e / rr) ** 2)) : 1; c.getPointAt(t, o);
    for (let j = 0; j < sides; j++) { const a = j / sides * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), N = f.normals[i], B = f.binormals[i], dx = N.x * x + B.x * y, dy = N.y * x + B.y * y, dz = N.z * x + B.z * y, k = rr * cap * (rough ? 1 + rough * noise(o.x * .5 + dx * 1.3, o.y * .5 + dy * 1.3, o.z * .5 + dz * 1.3) : 1); pos.push(o.x + dx * k, o.y + dy * k, o.z + dz * k); if (i < n) { const p = i * sides + j, q = i * sides + (j + 1) % sides; idx.push(p, q, p + sides, q, q + sides, p + sides); } } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.userData.curve = c; return m;
};
const phong = (color, opacity = 1, o = {}) => new T.MeshPhongMaterial({ color, opacity, transparent: opacity < 1, depthWrite: opacity >= 1, shininess: 55, specular: 0x4a3a38, side: T.DoubleSide, ...o });
// Spots and streaks on a material, from the place on the surface. `mix` is GLSL that changes `c`.
const grain = (m, mix) => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 c=diffuseColor.rgb;${mix}diffuseColor.rgb=c;}`); }; m.needsUpdate = true; };

export class Scene3d {
  constructor(el, { onDrag, onReady } = {}) {
    this.el = el; this.onDrag = onDrag; this.lab = [];
    const r = this.gl = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setClearColor(0x161617);
    const c = this.cv = r.domElement; c.tabIndex = 0; c.setAttribute('role', 'img'); el.append(c); this.over = document.createElement('div'); this.over.className = 'over'; el.append(this.over);
    this.sc = new T.Scene(); this.cam = new T.PerspectiveCamera(28, 1, 5, 600); this.ray = new T.Raycaster();
    this.sc.add(new T.HemisphereLight(0xfff4ee, 0x54403c, .72)); const a = new T.DirectionalLight(0xfffaf4, .66); this.light = a; this.sc.add(a);
    this.still = matchMedia('(prefers-reduced-motion:reduce)').matches; this.clots = [];
    this.bind(c); new ResizeObserver(() => this.size()).observe(el); this.size();
    let last = 0; const loop = t => { requestAnimationFrame(loop); if (!el.isConnected || !el.offsetParent || document.hidden) { last = t; return; } const dt = Math.min(.05, (t - last) / 1000); last = t; if (!this.still) this.move(dt); else if (!this.dirty) return; this.draw(); };
    requestAnimationFrame(loop); onReady?.();
  }
  build(site, vary) {
    this.key = site + vary; if (this.root) { this.sc.remove(this.root); this.root.traverse(m => { if (m.geometry && !m.userData.keep) m.geometry.dispose(); }); } if (this.site !== site) Object.assign(this, structuredClone({ th: CAM[site].th, ph: CAM[site].ph, d: CAM[site].d })), this.look = CAM[site].at.clone();
    this.site = site; this.size(); const S = SITES[site], R = this.R = S.r * FAT, root = this.root = new T.Group(), f = FRAME[site]; this.sc.add(root); this.brain = null;
    const art = this.art = makeArtery(T, { frame: f, nt: 100, na: 64 }), q = () => this.q, sc = (p, k = R) => [p[0] * k, p[1] * k], deg = a => a * DEG;
    const mm = t => t * S.length, foot = (t, a) => R * footAt(q(), mm(t), deg(a));
    art.layer('wall', { outer: (t, a) => foot(t, a) + R * .2, inner: foot, color: 0xdf9f94, opacity: .26, order: 6, shininess: 70, specular: 0x8a7a76 });
    art.layer('plaque', { outer: foot, inner: (t, a) => sc(lumenAt(q(), mm(t), deg(a))), color: COL.plaque, opacity: .96, eps: R * .004, order: 4, shininess: 45, specular: 0x554a38 });
    grain(art.material('plaque'), 'float a=n3(vP*1.1),b=n3(vP*3.1+7.),e=n3(vP*.75+31.);c=mix(c,vec3(.93,.80,.66),smoothstep(.45,.75,a)*.75);c=mix(c,vec3(.70,.38,.20),smoothstep(.62,.8,b*.6+a*.4)*.55);c=mix(c,vec3(.97,.95,.90),smoothstep(.68,.76,e)*.85);');
    grain(art.material('wall'), 'float a=n3(vP*vec3(2.6,2.6,2.6)),b=n3(vP*7.);c*=.86+.22*a+.1*b;');
    art.blood((t, a) => sc(lumenAt(q(), mm(t), deg(a)), R * .985), { opacity: .5, order: 3, color: 0xa5141d }); const cells = this.cells = art.cells(150, { size: R * .1, speed: .1, color: 0xe0484a }); root.add(art.group);
    // red cells: discs that are thinner in the middle, each lying its own way
    { const k = R * .115, pr = [[0, .1], [.35, .13], [.62, .3], [.85, .3], [1, 0]], P = [...pr.map(([x, y]) => new T.Vector2(x * k, -y * k)), ...pr.slice(0, -1).reverse().map(([x, y]) => new T.Vector2(x * k, y * k))]; cells.geometry.dispose(); cells.geometry = new T.LatheGeometry(P, 12); this.spin = Array.from({ length: 150 }, (_, i) => ({ a: V(Math.sin(i * 7.1), Math.cos(i * 3.7), Math.sin(i * 1.9 + 2)).normalize(), p: i * 2.4 })); }
    // a wide invisible sleeve, so that a finger can hold the artery
    const mid = Array.from({ length: 9 }, (_, i) => V(...f(i / 8).c)), hold = this.hold = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(mid), 24, R * 1.9, 12), new T.MeshBasicMaterial({ visible: false })); root.add(hold);
    this.parts = []; this.spots = new T.Group(); root.add(this.spots);
    const at = this.at = (s, a, k) => { const o = f(s / S.length), n = a / DEG, c = Math.cos(n) * k, z = Math.sin(n) * k; return V(o.c[0] + o.u[0] * c + o.v[0] * z, o.c[1] + o.u[1] * c + o.v[1] * z, o.c[2] + o.u[2] * c + o.v[2] * z); };
    for (const b of branches(site, vary)) {
      const m = at(b.s, b.a, R * .98), o = at(b.s, b.a, R * 1.7), home = lesions({ site }, { shut: [b], deep: [], emboli: false, low: false })[0], w = i => Math.sin(b.s * 5.3 + b.a + i * 2.1) * .55; let line;
      if (site === 'basilar') { const h = home.map(S3), k = b.side === 'left' ? 1 : -1; line = b.kind === 'paramedian' ? [m, o, h[0].clone().add(V(w(1) * .5, w(2), 3)), ...h.map((p, i) => p.clone().add(V(w(i), w(i + 3), 0)))]
        : b.kind === 'short' ? [m, o, V(k * 7.6, h[0].y + w(1) * .6, -7), h[0].clone().add(V(k * 1.4, w(2), 3)), h[0].clone().add(V(0, w(3), -2)), h[1].clone().add(V(w(4), 0, -2))]
        : [m, o, V(k * 8, h[0].y + w(1) * .6, -6.2), V(k * 14.4, h[0].y + w(2) * .6, -10.5), h[0].clone().add(V(k * .6, w(3), 1)), h[1].clone().add(V(0, w(4), -2))]; }
      else line = [m, o, ...home.map((p, i) => V(-p[0] + w(i) * .8, p[2] + (i ? 0 : 1.5), CUT.y + (i ? .55 : 1.4)))]; // laid on the cut face, as in a dissection
      const mat = phong(COL.open), t = vessel(line, x => (site === 'basilar' ? .5 : .52) * (1 - .55 * x), mat, 10), body = site === 'basilar' ? home : home.map(p => [p[0], CUT.y - .4, p[2], p[3]]), halo = phong(COL.risk, .34, { depthWrite: false, side: T.FrontSide }), lobe = vessel(body.map(S3), x => this.fat(body, x), halo, 16, .14); lobe.renderOrder = 1; lobe.visible = false;
      const ring = new T.Mesh(new T.TorusGeometry(.75, .15, 10, 28), new T.MeshBasicMaterial({ color: 0xffffff })); ring.position.copy(at(b.s, b.a, R * 1.28)); ring.lookAt(at(b.s, b.a, R * 3)); ring.renderOrder = 9;
      root.add(t, lobe, ring); this.parts.push({ b, mat, lobe, ring });
    }
    this.clots = Array.from({ length: 7 }, (_, i) => { const g = new T.IcosahedronGeometry(R * .22, 2), p = g.attributes.position; for (let n = 0; n < p.count; n++) { const k = 1 + .35 * noise(p.getX(n) * 6 + i, p.getY(n) * 6, p.getZ(n) * 6); p.setXYZ(n, p.getX(n) * k * 1.3, p.getY(n) * k, p.getZ(n) * k); } g.computeVertexNormals(); const m = new T.Mesh(g, phong(0x5f0f18)); m.visible = false; root.add(m); return { m, t: -i * .37, w: i }; });
    this.tear = new T.Group(); for (const [x, y, z, r] of [[0, 0, 0, .34], [.3, .1, .16, .22], [-.26, .08, -.14, .24], [.08, .16, -.3, .18]]) { const m = new T.Mesh(this.clots[0].m.geometry, phong(0x4c0b13)); m.position.set(x * R, y * R, z * R); m.scale.setScalar(r * 4); m.renderOrder = 5; this.tear.add(m); } root.add(this.tear);
    this.routes = [];
    this.names = site === 'basilar' ? [['Pons', V(9, -31, -9)], ['Right', V(-23, -24, -12)], ['Left', V(24, -41, -9)], ['Cerebellum', V(26, -45, -26)], ['Posterior cerebral', V(17, -5, -14)], ['Vertebral arteries', V(-14, -49, -8)]] : [['Basal ganglia', V(17, 21, -1)], ['Carotid', V(10, -26, 3)], ['Border zone', V(27, 38, -13)], ['Cortex', V(66, 14, -20)], ['Division', V(47, -16, 4)]];
    this.over.replaceChildren(); this.tags = this.names.map(([n, p]) => { const e = document.createElement('span'); e.textContent = n; this.over.append(e); return [e, p]; });
    this.grip = document.createElement('i'); this.grip.className = 'grip'; this.grip.textContent = '↻'; this.over.append(this.grip);
    const key = this.key; anatomy().then(A => { if (this.key === key) { this.tissue(A, site); this.wear(); this.dirty = true; if (this.still) this.draw(); } }).catch(() => {}); // the lab works without it
  }
  fat(P, x) { const n = P.length - 1, i = Math.min(n - 1, Math.floor(x * n)), t = x * n - i; return n ? P[i][3] + (P[i + 1][3] - P[i][3]) * t : P[0][3]; }
  /** The real brain, and the arteries that lead to and from the diseased one. */
  tissue(A, site) {
    const root = this.root, R = this.R, B = this.brain = { skins: [], faces: [] }, skin = (k, see) => {
      const { g, dep } = A[k], p = g.attributes.position, n = p.count, base = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = 1 - soft(dep[i] / 20 / 7) * .62, v = 1 + .07 * noise(x * .8, y * .8, z * .8) + .04 * noise(x * 3, y * 3, z * 3); base[i * 4] = .93 * d * v; base[i * 4 + 1] = .72 * d * d * v; base[i * 4 + 2] = .64 * d * d * v; base[i * 4 + 3] = see(x, y, z); }
      if (!g.attributes.tint) g.setAttribute('tint', new T.BufferAttribute(new Float32Array(n * 4), 4));
      const pre = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, transparent: true })), m = new T.Mesh(g, tissue(k === 'stem' ? 1 : 0)); pre.userData.keep = m.userData.keep = true; pre.renderOrder = 1.2; m.renderOrder = 1.3; root.add(pre, m); B.skins.push({ g, base });
    };
    const red = phong(0xa52228), way = (id, s, o = {}) => { const b = A.art.find(b => b.id === id && b.s === s), P = []; for (let i = 0; i < b.p.length; i += 3) P.push(S3([b.p[i] / 10, b.p[i + 1] / 10, b.p[i + 2] / 10])); return { P, r: b.r, n: b.n, ...o }; };
    // the courses belong to an artery of normal width, so their first part is moved to the thick one
    const draw = (w, to, r0) => { let P = w.P; if (to) { const d = to.clone().sub(P[0]), a = P[0].clone(); P = P.map(p => p.clone().addScaledVector(d, Math.exp(-p.distanceTo(a) / 9))); } if (w.keep) P = P.filter(w.keep); if (P.length < 2) return P; const L = new T.CatmullRomCurve3(P).getLength(), [a, b] = w.r; root.add(vessel(P, x => { const r = a + (b - a) * x; return Math.max(.42, r + ((r0 || r * 1.15) - r) * Math.exp(-x * L / 12)); }, red)); return P; };
    const end = V(...FRAME[site](1).c), start = V(...FRAME[site](0).c), join = (...a) => new T.CatmullRomCurve3(a.flat());
    if (site === 'basilar') {
      skin('stem', (x, y, z) => .3 + .66 * soft((-21 - z + Math.max(0, Math.abs(x) - 13) * 1.2) / 12) + .4 * soft((-40 - y) / 9));
      for (const s of [-1, 1]) {
        const v = way('va', s); v.P.reverse(); draw({ ...v, keep: p => p.y > -66 }, start, R * .74);
        const p1 = way('p1', s), p2 = draw({ ...p1, P: [...p1.P, ...way('p2', s).P.slice(1)] }, end, R * .6), cal = draw(way('cal', s)), pt = draw(way('pit', s)); this.routes.push(join(end, p2, cal));
        const sca = draw(way('sca', s), this.at(27.5, s < 0 ? 90 : -90, R * .8), R * .34), s2 = draw(way('sca2', s)); this.routes.push(join(end, sca)); void s2; void pt;
        draw(way('aic', s), this.at(9, s < 0 ? 95 : -95, R * .9), R * .28); draw(way('pic', s));
      }
    } else {
      skin('hemi', () => 1); const ica = way('ica', -1); ica.P.reverse(); draw({ ...ica, keep: p => p.y > -44 }, start, R * 1.12); draw(way('a1', -1), start.clone().add(V(-1.5, .4, .4)), R * .6);
      // the division runs into the fissure between the lobes, and its branches come out on the surface behind the cut
      const upper = [end, V(42.5, -8.6, 3.4), V(47.5, -5.6, 0), V(49.5, -3.4, -5)], lower = [end, V(41.5, -12, 2.6), V(46, -12.4, -.4), V(48, -11, -5)], mid = V(18, 6, -30); root.add(vessel(upper, x => R * (.8 - .3 * x), red), vessel(lower, x => R * (.78 - .3 * x), red));
      for (const [id, from] of [['cen', upper], ['apa', upper], ['ppa', lower], ['ang', lower], ['toc', lower], ['pte', lower], ['mte', lower]]) { const w = way(id, -1); w.P = w.P.map(p => p.clone().add(p.clone().sub(mid).normalize().multiplyScalar(1.5))); w.r = [1.25, .6]; this.routes.push(join(from, draw({ ...w, keep: p => p.y < CUT.z + .5 && p.z < CUT.y - 1.5 }))); }
      // the two cut faces
      for (const [k, d] of [['front', 1], ['top', 0]]) {
        const im = A[k], F = FACE[k], c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const t = new T.CanvasTexture(c); t.anisotropy = 8; t.minFilter = T.LinearFilter; t.generateMipmaps = false;
        const x0 = -F.x[0], x1 = -F.x[1], [a, b] = F.v, P = d ? [[x0, a, CUT.y + .3], [x1, a, CUT.y + .3], [x0, b, CUT.y + .3], [x1, b, CUT.y + .3]] : [[x0, CUT.z + .3, a], [x1, CUT.z + .3, a], [x0, CUT.z + .3, b], [x1, CUT.z + .3, b]], g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals();
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, alphaTest: .5, color: d ? 0xe4e0de : 0xffffff })); root.add(m); const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.canvas.width = im.width; x.canvas.height = im.height; x.drawImage(im, 0, 0); B.faces.push({ k, F, c, t, src: x.getImageData(0, 0, im.width, im.height) });
      }
    }
  }
  /** Paints the infarcts into the brain: on its surface, on the cut faces and inside the brainstem. */
  wear() {
    const L = this.sick; for (const m of [...this.spots.children]) { this.spots.remove(m); m.geometry.dispose(); }
    if (this.site === 'basilar' || !this.brain) for (const P of L) { const Q = P.length > 1 ? P : [P[0], [P[0][0] + .8, P[0][1] - .6, P[0][2] + .4, P[0][3]]], m = vessel(Q.map(S3), x => this.fat(Q, x), phong(COL.infarct, .86, { shininess: 8, side: T.FrontSide }), 18, .22); m.renderOrder = 1; this.spots.add(m); }
    if (!this.brain) return; const dead = [1, .43, .22];
    for (const { g, base } of this.brain.skins) {
      const a = g.attributes.tint, t = a.array, p = g.attributes.position, near = L.filter(P => this.site === 'mca' || P.length === 1); t.set(base); const box = near.map(P => [0, 1, 2].flatMap(k => { const v = P.map(q => q[k]), m = Math.max(...P.map(q => q[3])) + 7; return [Math.min(...v) - m, Math.max(...v) + m]; }));
      for (let i = 0; i < p.count; i++) { const x = -p.getX(i), y = p.getZ(i), z = p.getY(i); let w = 0; for (let n = 0; n < near.length; n++) { const P = near[n], B = box[n]; if (x < B[0] || x > B[1] || y < B[2] || y > B[3] || z < B[4] || z > B[5]) continue; w = Math.max(w, clamp(.5 - (inside(P, x, y, z) - (this.site === 'mca' ? 4.2 : 4) + .9 * noise(x, y, z)) / 2)); } if (w) { const k = .6 + .4 * base[i * 4]; for (let c = 0; c < 3; c++) t[i * 4 + c] += (dead[c] * k - t[i * 4 + c]) * w * .92; } }
      a.needsUpdate = true;
    }
    for (const { k, F, c, t, src } of this.brain.faces) {
      const im = new ImageData(new Uint8ClampedArray(src.data), src.width, src.height), D = im.data, w = im.width, h = im.height, px = (F.x[0] - F.x[1]) / w;
      for (const P of L) { const Q = k === 'front' && P.length > 1 ? P.map(p => [p[0], CUT.y, p[2], p[3]]) : P, e0 = k === 'front' ? 2 : 1, m = Math.max(...Q.map(p => p[3])) + 3, X = Q.map(p => p[0]), Y = Q.map(p => p[e0]), i0 = Math.max(0, Math.floor((F.x[0] - Math.max(...X) - m) / px)), i1 = Math.min(w, (F.x[0] - Math.min(...X) + m) / px), j0 = Math.max(0, Math.floor((F.v[0] - Math.max(...Y) - m) / px)), j1 = Math.min(h, (F.v[0] - Math.min(...Y) + m) / px);
        if (Q.every(p => Math.abs((k === 'front' ? p[1] - CUT.y : p[2] - CUT.z)) > p[3] + 3)) continue;
        for (let j = j0; j < j1; j++) { const v = F.v[0] - (j + .5) * px; for (let i = i0; i < i1; i++) { const n = (j * w + i) * 4, x = F.x[0] - (i + .5) * px, y = k === 'front' ? CUT.y : v, z = k === 'front' ? v : CUT.z; const e = clamp(.5 - (inside(Q, x, y, z) + .8 * noise(x * 1.2, y * 1.2, z * 1.2)) / 1.5) * clamp((D[n] - 60) / 70) * .8; if (e) { const s = src.data[n] / 235; D[n] += (255 * s - D[n]) * e; D[n + 1] += (118 * s - D[n + 1]) * e; D[n + 2] += (62 * s - D[n + 2]) * e; } } } }
      c.getContext('2d').putImageData(im, 0, 0); t.needsUpdate = true;
    }
  }
  set(q, o) {
    this.q = q; this.o = o; if (this.key !== q.site + q.vary) this.build(q.site, q.vary); this.art.flow = o.low ? .45 : 1; this.art.update(); this.tumble();
    for (const p of this.parts) { const s = o.st[p.b.id]; p.mat.color.setHex(COL[s]); p.lobe.visible = s === 'risk'; p.ring.visible = s === 'shut' || s === 'risk' || p.b === o.mark && q.where !== 'parent'; p.ring.material.color.setHex(s === 'shut' ? COL.infarct : COL.risk); }
    const L = lesions(q, o), id = q.site + q.vary + JSON.stringify(L); this.sick = L; if (id !== this.was) { this.was = id; this.wear(); }
    this.tear.visible = q.torn && q.where === 'parent'; if (this.tear.visible) { const l = lumenAt(q, q.pos, q.angle), n = Math.hypot(...l); this.tear.position.copy(this.at(q.pos, Math.atan2(l[1], l[0]) * DEG, this.R * n * .96)); }
    for (const c of this.clots) c.m.visible = false; this.art.material('plaque').color.setHex(q.torn ? 0xd98a4a : COL.plaque);
    this.dirty = true; if (this.still) this.draw();
  }
  tumble() { const m = new T.Matrix4(), r = new T.Matrix4(); this.spin.forEach((s, i) => { this.cells.getMatrixAt(i, m); m.multiply(r.makeRotationAxis(s.a, s.p)); this.cells.setMatrixAt(i, m); }); this.cells.instanceMatrix.needsUpdate = true; }
  move(dt) {
    if (!this.art) return; this.art.step(dt); for (const s of this.spin) s.p += dt * 1.6; this.tumble(); if (!this.o?.emboli || !this.routes.length) return;
    const L = SITES[this.site].length, s0 = this.q.pos / L, f = FRAME[this.site];
    for (const c of this.clots) { c.t += dt * .26; if (c.t > 1) { c.t = -.25; c.w += 3; } c.m.visible = c.t > 0; if (c.t <= 0) continue; const k = .35; if (c.t < k) { const o = f(s0 + (1 - s0) * c.t / k); c.m.position.set(...o.c); } else c.m.position.copy(this.routes[c.w % this.routes.length].getPoint((c.t - k) / (1 - k))); c.m.rotation.x += dt * 4; }
  }
  size() { const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return; this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = 28 * Math.max(1, (this.site === 'mca' ? 1.2 : 1.12) / this.cam.aspect); this.cam.updateProjectionMatrix(); this.dirty = true; }
  place() { const s = Math.sin(this.ph), d = this.d; this.cam.position.set(this.look.x + d * s * Math.sin(this.th), this.look.y + d * Math.cos(this.ph), this.look.z + d * s * Math.cos(this.th)); this.cam.lookAt(this.look); this.cam.updateMatrixWorld(); this.light.position.copy(this.cam.position).add(V(-20, 40, 0)); }
  draw() {
    if (!this.root) return; this.dirty = false; this.place(); this.gl.render(this.sc, this.cam); const w = this.el.clientWidth, h = this.el.clientHeight, put = (e, p) => { const q = p.clone().project(this.cam); e.style.transform = `translate(${((q.x + 1) / 2 * w).toFixed(1)}px,${((1 - q.y) / 2 * h).toFixed(1)}px) translate(-50%,-50%)`; };
    for (const [e, p] of this.tags) put(e, p); put(this.grip, this.spot(this.q.angle, this.q.pos, 2.6));
  }
  spot(a, s, k = 1) { const L = SITES[this.site].length, o = FRAME[this.site](s / L), n = a / DEG, c = Math.cos(n) * this.R * k, z = Math.sin(n) * this.R * k; return V(...[0, 1, 2].map(i => o.c[i] + o.u[i] * c + o.v[i] * z)); }
  view(th, ph) { this.th = th; this.ph = ph; this.dirty = true; if (this.still) this.draw(); }
  home() { const c = CAM[this.site]; this.d = c.d; this.view(c.th, c.ph); }
  bind(c) {
    const xy = e => { const r = c.getBoundingClientRect(); return new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); };
    const over = e => { this.ray.setFromCamera(xy(e), this.cam); return this.hold && this.ray.intersectObject(this.hold).length > 0; };
    const px = p => { const q = p.clone().project(this.cam); return [(q.x + 1) / 2 * c.clientWidth, (1 - q.y) / 2 * c.clientHeight]; };
    let g = null;
    c.addEventListener('pointerdown', e => {
      c.setPointerCapture(e.pointerId); const h = over(e); g = { x: e.clientX, y: e.clientY, h, a: this.q.angle, s: this.q.pos };
      if (h) { // the side that faces the viewer has to follow the finger
        const best = Array.from({ length: 36 }, (_, i) => i * 10 - 180).map(a => [this.spot(a, this.q.pos).distanceTo(this.cam.position), a]).sort((x, y) => x[0] - y[0])[0][1];
        const o = px(this.spot(best, this.q.pos)), A = px(this.spot(best + 6, this.q.pos)), B = px(this.spot(best, this.q.pos + .5)); g.A = [(A[0] - o[0]) / 6, (A[1] - o[1]) / 6]; g.B = [(B[0] - o[0]) * 2, (B[1] - o[1]) * 2];
      } });
    c.addEventListener('pointermove', e => {
      if (!g) { c.style.cursor = over(e) ? 'grab' : 'move'; return; } const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.h) { this.th -= dx * .008; this.ph = Math.min(2.9, Math.max(.2, this.ph - dy * .008)); g.x = e.clientX; g.y = e.clientY; this.dirty = true; if (this.still) this.draw(); return; }
      c.style.cursor = 'grabbing'; const D = g.A[0] * g.B[1] - g.A[1] * g.B[0]; if (Math.abs(D) < .5) return; const a = (dx * g.B[1] - dy * g.B[0]) / D, s = (g.A[0] * dy - g.A[1] * dx) / D;
      this.onDrag?.(Math.round(turn(g.a + a * .8)), Math.min(SITES[this.site].length, Math.max(0, g.s + s))); });
    for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, () => { g = null; });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, .5], ArrowDown: [0, -.5] }[e.key]; if (!k) return; e.preventDefault(); this.onDrag?.(turn(this.q.angle + k[0]), Math.min(SITES[this.site].length, Math.max(0, this.q.pos + k[1]))); });
  }
}
