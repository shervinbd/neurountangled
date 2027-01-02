// The brain beside the patient. It shares the patient's WebGL canvas: a frame is drawn there, copied to its own 2D canvas, then the
// patient is drawn over it. Model: BodyParts3D. Millimeters, +x is the patient's left, y is up, z is forward.
function Brain(list, R) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 10, 2000), root = new THREE.Group(), dec = (b, C) => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new C(u.buffer); };
  S.add(root, new THREE.HemisphereLight(0xffffff, 0x505054, .75)); const sun = new THREE.DirectionalLight(0xffffff, .8); sun.position.set(-60, 90, 120); S.add(sun);
  const PART = [['thalamus', 'dien'], ['colliculus', 'mid'], ['midbrain', 'mid'], ['peduncles', 'mid'], ['pineal', 'mid'], ['pons', 'pons'], ['medulla', 'med'], ['cerebellum', 'cbl'], ['fusiform', 'temp'], ['temporal', 'temp'], ['optic', 'optic']], mesh = [];
  for (const m of list) {
    const q = dec(m.v, Uint16Array), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = m.lo[i % 3] + q[i] / 65535 * (m.hi[i % 3] - m.lo[i % 3]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(dec(m.i, Uint16Array), 1)); g.computeVertexNormals();
    const part = (PART.find(x => m.n.includes(x[0])) || [0, 'cortex'])[1], ghost = part === 'cortex' || part === 'cbl' || part === 'temp', o = new THREE.Mesh(g, ghost ? new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: new THREE.Color() }, a: { value: 1 } }, vertexShader: 'varying vec3 n,v;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 c;uniform float a;varying vec3 n,v;void main(){float f=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,a*(.05+.95*pow(f,2.4)));}' }) : new THREE.MeshPhongMaterial({ shininess: 18, specular: 0x222222 }));
    if (part === 'optic') o.visible = false; o.renderOrder = ghost ? 5 : 0; o.userData = { part, side: m.n.endsWith('_L') ? 'L' : m.n.endsWith('_R') ? 'R' : '' }; mesh.push(o); root.add(o);
  }
  // pathways, right side; the left is the mirror image
  const flip = p => [-p[0], p[1], p[2]], PATH = {
    third: { c: 0xffc400, r: .85, both: 1, p: [[-1.6, 1.5, -7], [-2.6, -1, 0], [-4, -5, 8], [-6.5, -6, 14], [-10, -6.5, 21], [-13, -8, 30]] },
    gaze: { c: 0x2fd0c0, r: .62, both: 1, p: [[-3, -24, -13], [-2.2, -21, -13.6], [-1.2, -14, -13], [-1.2, -6, -11], [-1.6, 1.5, -8]] },
    motor: { c: 0xff7f50, r: .8, both: 1, p: [[-26, 46, -8], [-20, 24, 0], [-14, 6, 6], [-11, -4, 8.5], [-7, -14, 8], [-5, -26, 7], [-4, -36, 0], [-3.4, -50, -9], [-3, -66, -20]] },
    arouse: { c: 0xb48cff, r: 1.05, both: 1, p: [[-3, -24, -9], [-3, -12, -8], [-3.5, 0, -7], [-6, 10, -6], [-12, 24, 0], [-20, 42, 8]] }
  }, tube = {};
  for (const k in PATH) for (const s of ['R', 'L']) { const d = PATH[k], o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(d.p.map(p => V(...(s === 'L' ? flip(p) : p)))), 48, d.r, 10), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false })); o.renderOrder = 8; tube[k + s] = o; root.add(o); }
  const breath = new THREE.Mesh(new THREE.SphereGeometry(3, 20, 14), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false })); breath.position.set(0, -44, -8); breath.scale.set(1.5, 1.6, .8); breath.renderOrder = 8; root.add(breath);
  // where the push comes from
  const arrow = () => { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3347).convertSRGBToLinear(), transparent: true, opacity: .95, depthTest: false }), a = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 11, 18), m), b = new THREE.Mesh(new THREE.ConeGeometry(4.4, 8, 22), m); a.position.y = 13; b.position.y = 4; b.rotation.x = Math.PI; a.renderOrder = b.renderOrder = 9; g.add(a, b); root.add(g); return g; }, arrows = [arrow(), arrow()];
  const mass = new THREE.Mesh(new THREE.SphereGeometry(13, 32, 24), new THREE.MeshPhongMaterial({ color: new THREE.Color(0xd0283c).convertSRGBToLinear(), transparent: true, opacity: .88, shininess: 30 })); root.add(mass);

  let view = [-.62, .16], cv = null, x = null, dirty = 1, st = null, dark = false;
  const OK = { dien: [0xf0b58a], mid: [0xf2cf72], pons: [0x8fcf9a], med: [0x86b8ee] }, OFF = () => dark ? 0x5b6872 : 0x39434c, lin = h => new THREE.Color(h).convertSRGBToLinear(), mix = (a, b, q) => lin(a).lerp(lin(b), q);
  // st: { fail: Set of parts that no longer work, dim: Set under pressure, only: side of a one-sided loss, half: paths working badly, lost: { thirdL, motorR, ... }, push: 'central' | 'L' | 'R' | null, breath: true }
  function set(s) {
    st = s; dirty = 1; const f = s.fail; for (const o of mesh) { const { part, side } = o.userData, u = o.material.uniforms; if (OK[part]) o.material.color.copy(f.has(part) && (!s.only || !side || side === s.only) ? lin(OFF()) : s.dim.has(part) ? mix(OK[part][0], 0x8a3b32, .5) : lin(OK[part][0])); else if (u) { const hot = part === 'temp' && s.push === side; u.c.value.setHex(hot ? 0xff6b6b : dark ? 0xc9d6df : 0x7c93a4); u.a.value = part === 'cortex' ? .30 : hot ? .85 : .34; } }
    for (const k in tube) { const lost = s.lost[k], m = tube[k].material; m.color.copy(lin(lost ? (dark ? 0x0b1116 : 0x20272d) : PATH[k.slice(0, -1)].c)); m.opacity = lost ? .75 : s.half[k] ? .4 : 1; } breath.material.color.copy(lin(s.breath ? 0x5ad1ff : 0x20272d)); breath.material.opacity = s.breath ? .85 : .75;
    arrows.forEach(a => { a.visible = false; }); mass.visible = false; const put = (a, p, d) => { a.visible = true; a.position.set(...p); a.quaternion.setFromUnitVectors(V(0, 1, 0), V(...d).negate().normalize()); };
    if (s.push === 'central') { put(arrows[0], [-9, 23, -4], [.2, -1, 0]); put(arrows[1], [9, 23, -4], [-.2, -1, 0]); } else if (s.push) { const k = s.push === 'L' ? 1 : -1; put(arrows[0], [k * 14, -5, 6], [-k, -.12, 0]); mass.visible = true; mass.position.set(k * 44, 12, -2); }
  }
  // labels: part, text, point, side of the picture
  const LAB = [['dien', 'Thalamus', [0, 16, -4]], ['mid', 'Midbrain', [0, 0, -2]], ['pons', 'Pons', [0, -20, 0]], ['med', 'Medulla', [0, -48, -10]]];
  function paint() {
    if (!cv || !st || !dirty) return; const d = Math.min(devicePixelRatio || 1, 2), src = R.domElement; let w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; dirty = 0; const W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const k = Math.min(1, src.width / W, src.height / H), pw = Math.floor(W * k), ph = Math.floor(H * k), pr = R.getPixelRatio(); cam.aspect = w / h; const D = 520, c = V(0, -13, -2); cam.fov = 2 * Math.atan(Math.max(112, 112 / cam.aspect) / 2 / D) * 180 / Math.PI; cam.position.set(c.x + D * Math.sin(view[0]) * Math.cos(view[1]), c.y + D * Math.sin(view[1]), c.z + D * Math.cos(view[0]) * Math.cos(view[1])); cam.lookAt(c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const tone = R.toneMapping, bg = dark ? 0x2c2c2f : 0xf0f0f1; R.toneMapping = THREE.NoToneMapping; S.background = new THREE.Color(bg); R.setViewport(0, 0, pw / pr, ph / pr); R.setScissor(0, 0, pw / pr, ph / pr); R.setScissorTest(true); R.render(S, cam); R.setScissorTest(false); R.setViewport(0, 0, src.width / pr, src.height / pr); R.toneMapping = tone;
    x = cv.getContext('2d'); x.drawImage(src, 0, src.height - ph, pw, ph, 0, 0, W, H); x.setTransform(d, 0, 0, d, 0, 0); x.font = '600 14px "Figtree",system-ui,sans-serif'; x.textBaseline = 'middle';
    for (const [p, t, q] of LAB) { const v = V(...q).project(cam), X = (v.x + 1) / 2 * w, Y = (1 - v.y) / 2 * h, off = st.fail.has(p), tx = w - 12; x.strokeStyle = dark ? '#b9b9be' : '#5c5c61'; x.lineWidth = 1; x.textAlign = 'right'; const label = t + (off ? ' affected' : st.dim.has(p) ? ' under pressure' : ''), tw = x.measureText(label).width; x.beginPath(); x.moveTo(X + 13, Y); x.lineTo(tx - tw - 8, Y); x.stroke(); x.fillStyle = dark ? '#2c2c2fe0' : '#f0f0f1e0'; x.fillRect(tx - tw - 5, Y - 10, tw + 8, 20); x.fillStyle = off ? (dark ? '#ff8c97' : '#b3122a') : dark ? '#f0f0f1' : '#1c1c1e'; x.fillText(label, tx, Y); }
    x.setTransform(1, 0, 0, 1, 0, 0);
  }
  function mount(c, isDark) { cv = c; dark = isDark; if (st) set(st); dirty = 1; let on = null; c.onpointerdown = e => { on = [e.clientX, e.clientY, ...view]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (!on) return; view = [on[2] - (e.clientX - on[0]) * .01, Math.max(-.5, Math.min(.9, on[3] + (e.clientY - on[1]) * .008))]; dirty = 1; }; c.onpointerup = c.onpointercancel = () => { on = null; }; c.ondblclick = () => { view = [-.62, .16]; dirty = 1; }; c.onkeydown = e => { const q = { ArrowLeft: -.15, ArrowRight: .15 }[e.key]; if (q) { view[0] += q; dirty = 1; e.preventDefault(); } }; }
  return { set, paint, mount, redraw() { dirty = 1; } };
}
