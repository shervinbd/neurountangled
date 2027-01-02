// The 3D veins: surfaces traced from one patient's contrast CT, in the same voxel grid as that scan.
import * as THREE from '../lib/three.module.min.js';
const gun = async (s, T) => new T(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
const C0 = [88, 122, 104], W = p => new THREE.Vector3(p[0] - C0[0], p[2] - C0[2], C0[1] - p[1]);
export const CLOT = { sss: ['sss'], 'ts-r': ['ts-r', 'sig-r'], 'ts-l': ['ts-l', 'sig-l', 'lab'], cort: ['tro'], deep: ['sts', 'vog', 'icv'], cav: ['cav'] };
export const UP = { sss: ['cr', 'cl', 'tro'], 'ts-r': ['conf', 'sss'], 'ts-l': ['cl'], cort: [], deep: ['bvr'], cav: [] };
const SITE = { sss: 'sss', conf: 'sss', 'ts-r': 'ts-r', 'sig-r': 'ts-r', 'ts-l': 'ts-l', 'sig-l': 'ts-l', lab: 'ts-l', tro: 'cort', cr: 'cort', cl: 'cort', sts: 'deep', vog: 'deep', icv: 'deep', bvr: 'deep', cav: 'cav' };
export const VIEW = { '': [-2.2, 1.25], sss: [-.95, .9], 'ts-r': [-2.35, 1.4], 'ts-l': [2.2, 1.35], cort: [-1.45, 1.1], deep: [1.75, 1.3], cav: [-.45, 1.25] };
const NAMES = { sss: 'Superior sagittal sinus', conf: 'Confluence', 'ts-r': 'Right transverse sinus', 'sig-r': 'Right sigmoid sinus', 'ts-l': 'Left transverse sinus', 'sig-l': 'Left sigmoid sinus', sts: 'Straight sinus', vog: 'Vein of Galen', icv: 'Internal cerebral veins', bvr: 'Basal veins', tro: 'Vein of Trolard', lab: 'Vein of Labbé', cav: 'Cavernous sinus' };
const COL = { vein: 0x8fc4ff, full: 0x4b7fe0, clot: 0xff5533, edema: 0xffe1a3, blood: 0xb3122e };
export class Veins {
  constructor(host) { this.host = host; host.classList.add('v3'); host.innerHTML = '<p class="wait" role="status">Loading the veins</p><div class="lb" aria-hidden="true"></div>'; this.lb = host.querySelector('.lb'); [this.th, this.ph] = VIEW['']; this.site = ''; this.stage = 0; this.labels = true; this.M = {}; this.ready = this.load().catch(e => { console.error(e); host.querySelector('.wait').textContent = 'The 3D view could not start in this browser. The scans below still work.'; }); }
  async load() {
    const L = await (await fetch('mesh/veins.json')).json(), r = this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(Math.min(2, devicePixelRatio));
    const c = this.cv = r.domElement; c.tabIndex = 0; c.setAttribute('role', 'img'); c.setAttribute('aria-label', '3D model of the brain veins. Drag or use the arrow keys to turn it. Press a vein to choose it.'); this.host.prepend(c);
    this.sc = new THREE.Scene(); this.sc.add(new THREE.HemisphereLight(0xffffff, 0x35606a, 1.6)); this.key = new THREE.DirectionalLight(0xffffff, 2); this.sc.add(this.key, this.key.target); this.cam = new THREE.PerspectiveCamera(28, 1, 10, 2000);
    for (const d of L) {
      const p = await gun(d.p, Int16Array), i = await gun(d.i, d.n > 65535 ? Uint32Array : Uint16Array), q = new Float32Array(d.n * 3), g = new THREE.BufferGeometry(); for (let k = 0; k < d.n; k++) { q[k * 3] = p[k * 3] / 50 - C0[0]; q[k * 3 + 1] = p[k * 3 + 2] / 50 - C0[2]; q[k * 3 + 2] = C0[1] - p[k * 3 + 1] / 50; }
      g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setIndex(new THREE.BufferAttribute(i, 1)); g.computeVertexNormals(); g.computeBoundingSphere(); const k = d.k, [t, s] = k.split(':'); let m;
      if (k === 'shell') m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.FrontSide, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);n=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),v));gl_FragColor=vec4(.86,.95,.97,.05+.42*pow(f,2.4));}' });
      else if (s) m = new THREE.MeshStandardMaterial({ color: t === 'e' ? COL.edema : COL.blood, transparent: t === 'e', opacity: t === 'e' ? .55 : 1, depthWrite: t !== 'e', roughness: .8 });
      else m = new THREE.MeshStandardMaterial({ color: COL.vein, roughness: .45, transparent: k === 'cav', opacity: 1 });
      const o = new THREE.Mesh(g, m); o.name = k; o.renderOrder = k === 'shell' ? 9 : t === 'e' ? 5 : 1; if (!s && k !== 'shell') { o.userData.p0 = q.slice(); const n = g.attributes.normal.array, f = q.slice(); for (let j = 0; j < f.length; j++) f[j] += n[j] * .75; o.userData.p1 = f; } this.M[k] = o; this.sc.add(o);
    }
    this.lab = Object.entries(NAMES).map(([k, t]) => { const e = document.createElement('span'); e.textContent = t; this.lb.append(e); return { k, e, p: this.anchor(k) }; }); this.bind(c); this.host.querySelector('.wait').remove(); this.ok = true; this.paint(); new ResizeObserver(() => this.size()).observe(this.host); this.size();
  }
  anchor(k) { // the vertex nearest the middle of the vein, so the label's dot sits on it
    const q = this.M[k].geometry.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3(), b = new THREE.Vector3(); let m = Infinity; if (k === 'sss') c.copy(W([86, 150, 195])); else this.M[k].geometry.boundingBox || this.M[k].geometry.computeBoundingBox(), k !== 'sss' && this.M[k].geometry.boundingBox.getCenter(c);
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const d = v.distanceToSquared(c); if (d < m) { m = d; b.copy(v); } } return b;
  }
  bind(c) {
    c.style.touchAction = 'pan-y'; let s = null, mv = 0; const turn = (a, b) => { this.an = 0; this.th += a; this.ph = Math.min(2.9, Math.max(.08, this.ph + b)); this.draw(); };
    c.addEventListener('pointerdown', e => { s = [e.clientX, e.clientY]; mv = 0; if (e.pointerType !== 'touch') c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (!s) return; const x = e.clientX - s[0], y = e.clientY - s[1]; s = [e.clientX, e.clientY]; mv += Math.abs(x) + Math.abs(y); turn(-x * .008, -y * .008); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c.addEventListener(n, () => { s = null; });
    c.addEventListener('keydown', e => { const k = { ArrowLeft: [-.15, 0], ArrowRight: [.15, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (k) { e.preventDefault(); turn(...k); } });
    c.addEventListener('click', e => { if (mv > 6 || !this.onpick) return; const b = c.getBoundingClientRect(), rc = new THREE.Raycaster(), hit = new Set(); for (const [u, v] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) { rc.setFromCamera(new THREE.Vector2((e.clientX + u - b.left) / b.width * 2 - 1, 1 - (e.clientY + v - b.top) / b.height * 2), this.cam); const h = rc.intersectObjects(Object.values(this.M).filter(m => m.visible && SITE[m.name]))[0]; if (h) { hit.add(SITE[h.object.name]); break; } } const [k] = hit; if (k) this.onpick(k); });
  }
  set({ site = this.site, stage = this.stage, labels = this.labels, view }) { Object.assign(this, { site, stage, labels }); if (!this.ok) { if (view) [this.th, this.ph] = view; return; } this.paint(); if (view) this.go(...view); else this.draw(); }
  paint() {
    const { site, stage } = this, cl = stage ? CLOT[site] || [] : [], up = stage ? UP[site] || [] : [];
    for (const [k, m] of Object.entries(this.M)) {
      if (k === 'shell') continue; const [t, s] = k.split(':'); if (s) { m.visible = s === site && stage > (t === 'e' ? 1 : 2); continue; }
      const on = cl.includes(k), full = up.includes(k), pick = !stage && (CLOT[site] || []).includes(k); m.material.color.setHex(on ? COL.clot : full ? COL.full : pick ? 0xffffff : COL.vein); m.material.emissive.setHex(on ? 0x5a1200 : 0); if (k === 'cav') { m.visible = site === 'cav'; m.material.opacity = on ? .75 : .4; }
      const p = m.geometry.attributes.position, w = full ? m.userData.p1 : m.userData.p0; if (m.userData.now !== w) { p.array.set(w); p.needsUpdate = true; m.userData.now = w; }
    }
  }
  go(th, ph) { const a = this.th, b = this.ph, id = this.an = Math.random(), t0 = performance.now(); let d = (th - a) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; if (matchMedia('(prefers-reduced-motion:reduce)').matches) { this.th = th; this.ph = ph; return this.draw(); } const f = t => { if (this.an !== id) return; const k = Math.min(1, Math.max(0, (t - t0) / 600)), e = k * k * (3 - 2 * k); this.th = a + d * e; this.ph = b + (ph - b) * e; this.draw(); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }
  size() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h || !this.ok) return; this.gl.setSize(w, h, false); this.asp = w / h; this.draw(); }
  draw() {
    if (!this.ok || !this.asp) return; const s = Math.sin(this.ph), r = this.asp < 1.1 ? 475 * 1.1 / this.asp : 475, cam = this.cam; cam.aspect = this.asp; cam.position.set(r * s * Math.sin(this.th), r * Math.cos(this.ph), r * s * Math.cos(this.th)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); this.key.position.copy(cam.position).add(new THREE.Vector3(80, 200, 0)); this.gl.render(this.sc, cam);
    const w = this.host.clientWidth, h = this.host.clientHeight, want = this.site && (this.stage || this.site === 'cav') ? CLOT[this.site] : ['sss', 'ts-r', 'ts-l', 'tro', 'lab', 'sts', 'icv', 'conf'], used = [];
    for (const { k, e, p } of this.lab) {
      const show = this.labels && want.includes(k) && (this.stage || w > 560 || !['icv', 'conf'].includes(k)); e.hidden = !show; if (!show) continue; const q = p.clone().project(cam), X = (q.x + 1) / 2 * w, Y = (1 - q.y) / 2 * h, a = e.offsetWidth, b = e.offsetHeight; let x = Math.min(w - a - 4, Math.max(4, X + (X > w / 2 || X < a + 20 ? 16 : -a - 16))), y = Y - b / 2;
      for (let n = 0; n < 24; n++) { const o = used.find(([u, v, c, d]) => x < u + c + 4 && u < x + a + 4 && y < v + d + 2 && v < y + b + 2); if (!o) break; y = o[1] + o[3] + 3; } y = Math.max(2, Math.min(h - b - 2, y)); used.push([x, y, a, b]); e.style.transform = `translate(${x}px,${y}px)`; const ex = X > x + a / 2 ? x + a : x, dx = X - ex, dy = Y - y - b / 2; e.style.setProperty('--l', Math.hypot(dx, dy) + 'px'); e.style.setProperty('--a', Math.atan2(dy, dx) + 'rad'); e.style.setProperty('--x', ex - x + 'px'); 
    }
  }
}
