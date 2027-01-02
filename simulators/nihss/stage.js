// The examination room. One WebGL canvas shows either the face close up or the patient in bed, with the examiner's gloved hands.
// The patient's face and body are the models of the Stroke syndrome simulator (face3d.js, body3d.js). Every movement below is worked out
// from the findings in cases.js, so the same action looks different in each patient.
// Units: the bed scene is in decimetres, the face scene in centimetres. +x is the patient's left.
function Stage(canvas, onLost) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const nz = (t, q) => Math.sin(t * 2.1 + q) + Math.sin(t * 3.7 + q * 2.3) * .6 + Math.sin(t * 5.9 + q * 1.7) * .35, M = { L: 1, R: -1 }, other = s => s === 'L' ? 'R' : 'L';
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .82;
  const small = Math.min(innerWidth, innerHeight) < 700, ms = small ? 1024 : 2048;
  const env = (() => { const s = new THREE.Scene(); s.background = new THREE.Color(.42, .44, .46); for (const [x, y, z, w, h, b] of [[-7, 6, 7, 5, 5, 9], [8, 3, 5, 3, 6, 2.5], [0, 9, -2, 8, 4, 2], [0, -8, 0, 14, 14, .25]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(b, b, b * .98), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } const g = new THREE.PMREMGenerator(R), t = g.fromScene(s, .03).texture; g.dispose(); return t; })();
  const lamp = (s, c, i, p, box) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); if (box) { l.castShadow = true; l.shadow.mapSize.set(ms, ms); Object.assign(l.shadow.camera, box.cam); l.shadow.bias = box.bias; l.shadow.normalBias = box.nb; l.shadow.radius = box.r; } s.add(l); };
  const fs = new THREE.Scene(), bs = new THREE.Scene(); fs.environment = bs.environment = env;
  lamp(fs, 0xfff3e6, 1.7, [-22, 26, 42], { cam: { left: -19, right: 19, top: 19, bottom: -20, near: 10, far: 90 }, bias: -.0006, nb: .06, r: 5 }); lamp(fs, 0xdfeaff, .5, [30, 6, 30]); lamp(fs, 0xffffff, .8, [12, 20, -30]);
  lamp(bs, 0xfff3e6, 1.65, [-9, 22, 10], { cam: { left: -11, right: 11, top: 12, bottom: -12, near: 5, far: 50 }, bias: -.0008, nb: .03, r: 4 }); lamp(bs, 0xdfeaff, .5, [10, 6, 14]);
  const cam = new THREE.PerspectiveCamera(20, 1, 1, 400);
  let F, B, head, G = {}, P = null, f = {}, act = null, clock = 0, mode = 'face', want = null, cur = null, orbit = [0, 0], fade = 0, alive = false;
  const face = { gx: 0, gy: 0, lid: 0, turn: 0, awake: 0 };

  /* ---------- the room ---------- */
  function backdrop() {
    const c = document.createElement('canvas'); c.width = 640; c.height = 400; const x = c.getContext('2d'); x.filter = 'blur(16px)';
    let g = x.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, '#8d9a9b'); g.addColorStop(1, '#73807f'); x.fillStyle = g; x.fillRect(-40, -40, 720, 480);
    x.fillStyle = '#a9b3b1'; x.fillRect(0, 0, 150, 400); x.fillStyle = '#c3cbc8'; x.fillRect(470, 20, 120, 190); x.fillStyle = '#5b686a'; x.fillRect(60, 60, 70, 90); x.fillStyle = '#7fae9d'; x.fillRect(70, 72, 50, 40);
    x.fillStyle = '#e6e7e3'; x.beginPath(); x.ellipse(320, 340, 250, 150, 0, 0, 7); x.fill(); x.fillStyle = '#d5d8d5'; x.beginPath(); x.ellipse(320, 400, 330, 90, 0, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function room() {
    const m = (r, g, b, o) => new THREE.MeshStandardMaterial({ color: new THREE.Color(r, g, b), roughness: .9, envMapIntensity: .45, ...o });
    bs.background = new THREE.Color(.36, .40, .40); bs.fog = new THREE.Fog(bs.background, 60, 130);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), m(.30, .335, .33)); fl.rotation.x = -Math.PI / 2; fl.position.y = -6.4; fl.receiveShadow = true; bs.add(fl);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(140, 50), m(.50, .55, .53)); wall.position.set(0, 18, -17); wall.receiveShadow = true; bs.add(wall);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(140, 1.6, .3), m(.40, .32, .23)); rail.position.set(0, 3.2, -16.8); bs.add(rail);
    // curtain
    const g = new THREE.PlaneGeometry(16, 26, 120, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 3.1) * .42 + Math.sin(p.getX(i) * 1.3) * .3); g.computeVertexNormals(); const cu = new THREE.Mesh(g, m(.42, .55, .54, { side: THREE.DoubleSide })); cu.position.set(-15.5, 6.6, -9); cu.rotation.y = .9; cu.receiveShadow = true; bs.add(cu);
    // bed base and wheels
    const base = new THREE.Mesh(new THREE.BoxGeometry(6, 1.1, 12), m(.52, .56, .57, { roughness: .5 })); base.position.set(0, -4.6, 2); base.castShadow = true; bs.add(base); const post = new THREE.Mesh(new THREE.BoxGeometry(3, 3.6, 5), m(.40, .44, .45)); post.position.set(0, -3, 2); bs.add(post);
    for (const x of [-3.4, 3.4]) for (const z of [-3, 8]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .45, 24), m(.06, .07, .08)); w.rotation.z = Math.PI / 2; w.position.set(x, -5.6, z); w.castShadow = true; bs.add(w); }
    // monitor
    const sc = document.createElement('canvas'); sc.width = 256; sc.height = 180; const st = new THREE.CanvasTexture(sc); st.encoding = THREE.sRGBEncoding; const x = sc.getContext('2d'), mo = new THREE.Group(), box = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, .7), m(.12, .13, .14, { roughness: .4 })), scr = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.9), new THREE.MeshBasicMaterial({ map: st })); scr.position.z = .36; box.castShadow = true; mo.add(box, scr);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.13, .13, 14, 12), m(.6, .62, .63, { metalness: .5, roughness: .4 })); pole.position.y = -7; mo.add(pole); mo.position.set(8.4, 7.4, -8.5); mo.rotation.y = -.5; bs.add(mo);
    let last = -1; room.tick = t => { const k = Math.floor(t * 12); if (k === last) return; last = k; x.fillStyle = '#04090b'; x.fillRect(0, 0, 256, 180); const w = (y, a, col, fn) => { x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 170; i += 2) { const u = ((t * .55 + i / 120) % 1); if (Math.abs(i - (t * 60) % 170) < 8) { x.moveTo(i, y); continue; } x.lineTo(8 + i, y - a * fn(u)); } x.stroke(); }; w(52, 30, '#5fe08a', u => Math.exp(-((u - .4) ** 2) / .0006) - .25 * Math.exp(-((u - .44) ** 2) / .0008) + .22 * Math.exp(-((u - .66) ** 2) / .004)); w(112, 24, '#58c7f2', u => Math.exp(-((u - .5) ** 2) / .012) + .35 * Math.exp(-((u - .72) ** 2) / .008)); w(160, 12, '#f2d458', u => Math.sin(u * 6.28)); x.font = '600 34px sans-serif'; x.fillStyle = '#5fe08a'; x.fillText('74', 196, 52); x.fillStyle = '#58c7f2'; x.fillText('97', 196, 112); x.fillStyle = '#f2d458'; x.fillText('16', 196, 168); st.needsUpdate = true; };
  }

  /* ---------- the examiner's hands: the arm of the body model, gloved ---------- */
  function Glove(D, s) {
    const b = BodyModel(D, { make: () => ({ G: new THREE.Group() }) }), W = new THREE.Group(), mesh = b.G.children[1], g = mesh.geometry, p = g.attributes.position, r = g.attributes.r, k = M[s], ix = g.index.array, out = [], at = n => V(...D.bones.find(q => q[0] === n)[2]), hp = at('hand' + s), e0 = at('fore' + s), fd = hp.clone().sub(e0).normalize();
    for (let i = 0; i < ix.length; i += 3) { let ok = true; for (let j = 0; j < 3; j++) { const q = ix[i + j]; if (r.getX(q) < .6 || p.getX(q) * k < 0 || (p.getX(q) - e0.x) * fd.x + (p.getY(q) - e0.y) * fd.y + (p.getZ(q) - e0.z) * fd.z < .2) ok = false; } if (ok) out.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(out); b.gown.visible = false; b.G.children.forEach(o => { if (o.type === 'Group') o.visible = false; });
    b.bone.root.children.forEach(o => { if (o.isMesh) o.visible = false; });
    const slv = new THREE.MeshStandardMaterial({ color: new THREE.Color(.035, .075, .13), roughness: .95, envMapIntensity: .6 }), sg = new THREE.CylinderGeometry(.95, .74, 1, 28, 1, true); sg.translate(0, .5, 0); const upper = new THREE.Mesh(sg, slv), elbow = new THREE.Mesh(new THREE.SphereGeometry(.742, 28, 20), slv); upper.castShadow = elbow.castShadow = true; W.add(upper, elbow);
    const mat = new THREE.MeshPhysicalMaterial({ skinning: true, roughness: .42, clearcoat: .25, clearcoatRoughness: .5, envMapIntensity: .6, side: THREE.DoubleSide }); mat.onBeforeCompile = q => { q.uniforms.hp = { value: hp }; q.uniforms.fd = { value: fd }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;uniform vec3 hp,fd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=position;float cq=dot(position-hp,fd);transformed+=objectNormal*(cq<-.62?.17:cq<-.34?.05:.012);'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;uniform vec3 hp,fd;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat cq=dot(vQ-hp,fd);vec3 gl=vec3(.075,.17,.44)*(.92+.16*sin(vQ.x*37.)*sin(vQ.z*31.)),sl=vec3(.035,.075,.13)*(.9+.2*sin(cq*60.)*.3);diffuseColor.rgb=cq<-.62?sl:cq<-.52?gl*.75:gl;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(dot(vQ-hp,fd)<-.62)roughnessFactor=.95;'); };
    mesh.material = mat; W.add(b.G); W.matrixAutoUpdate = false; W.visible = false;
    const tip0 = V(...D.tip[s]).sub(at('ind2' + s)), I = new THREE.Matrix4(), C = new THREE.Matrix4(), T = new THREE.Matrix4(), basis = (a, c) => { const z = a.clone().normalize(), x = V(0, 0, 0).crossVectors(c, z).normalize(), y = V(0, 0, 0).crossVectors(z, x); return new THREE.Matrix4().makeBasis(x, y, z); };
    const pin = new THREE.Group(); { const st = new THREE.MeshStandardMaterial({ color: 0xd9dee2, metalness: .9, roughness: .25 }), n = new THREE.Mesh(new THREE.CylinderGeometry(.018, .004, .8, 10), st), h = new THREE.Mesh(new THREE.SphereGeometry(.11, 20, 14), new THREE.MeshPhysicalMaterial({ color: 0xd8212f, roughness: .3, clearcoat: 1 })); n.position.y = .4; h.position.y = .85; pin.add(n, h); pin.visible = false; }
    // put: point is where the fingertip (or palm) goes, from is the direction back to the elbow, palm is the way the palm faces
    return { W, pin, put(scene, scale, point, from, palm, o = {}) {
      W.matrix.identity(); W.updateMatrixWorld(true); b.trunk({ t: 0 }); const S = b.at('arm' + s), pt = o.point === undefined ? 1 : o.point; b.arm(s, { to: S.clone().add(V(0, 0, pt ? 5.4 : 4.3)), pole: V(k, -.3, 0), palm: V(0, -1, 0), curl: o.curl === undefined ? .3 : o.curl, point: pt }); if (o.tuck) tuck(b, s, 1); if (o.wig) { b.bone['ind1' + s].rotateOnAxis(V(1, 0, 0), 0); b.bone['ind1' + s].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(V(.6 * k, .1, 0).normalize(), o.wig)); }
      b.G.updateMatrixWorld(true); const a = pt ? b.bone['ind2' + s].localToWorld(tip0.clone()) : b.at('hand' + s).lerp(b.at('fin1' + s), .75).add(V(0, -.28, 0)), e = b.at('fore' + s), fwd = (pt ? a : b.at('hand' + s)).clone().sub(e), sh = e.clone().sub(b.at('hand' + s));
      upper.position.copy(e); elbow.position.copy(e); upper.quaternion.setFromUnitVectors(V(0, 1, 0), sh.clone().normalize()); upper.scale.set(1, sh.length() * 4, 1);
      T.copy(basis(from.clone().negate(), palm)).multiply(C.copy(basis(fwd, V(0, -1, 0))).transpose()); W.matrix.copy(I).makeTranslation(point.x, point.y, point.z).multiply(T).multiply(new THREE.Matrix4().makeScale(scale, scale, scale)).multiply(new THREE.Matrix4().makeTranslation(-a.x, -a.y, -a.z));
      if (W.parent !== scene) scene.add(W); W.visible = true; W.matrixWorldNeedsUpdate = true; W.updateMatrixWorld(true); }, hide() { W.visible = false; pin.visible = false; } };
  }

  /* ---------- breathing tube ---------- */
  function Tube() {
    const g = new THREE.Group(), clear = new THREE.MeshPhysicalMaterial({ color: 0xe8f1f4, roughness: .15, transparent: true, opacity: .62, clearcoat: 1, envMapIntensity: .9 }), blue = new THREE.MeshStandardMaterial({ color: 0x2f7fb8, roughness: .5 }), white = new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: .95, side: THREE.DoubleSide });
    const c = new THREE.CatmullRomCurve3([V(.4, -3.9, 7), V(.5, -4.0, 10.6), V(.9, -4.6, 13.2), V(2.4, -7.4, 15.6), V(4.6, -12, 16.4), V(7.5, -19, 15)]), t = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .47, 20), clear), line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.points.map(p => p.clone().add(V(-.3, .33, .14)))), 60, .05, 6), blue), cp = new THREE.Mesh(new THREE.CylinderGeometry(.75, .66, 1.7, 24), blue); cp.position.set(4.5, -11.6, 16.4); cp.rotation.z = .42; g.add(t, line, cp);
    const pts = [V(-7.3, -2.2, 1.5), V(-6.2, -2.7, 5.4), V(-4.5, -3.0, 8.35), V(-2.4, -2.75, 10.35), V(0, -2.55, 11.35), V(2.4, -2.75, 10.35), V(4.5, -3.0, 8.35), V(6.2, -2.7, 5.4), V(7.3, -2.2, 1.5)], q = new THREE.CatmullRomCurve3(pts), n = 80, P = [], X = []; for (let i = 0; i <= n; i++) { const p = q.getPoint(i / n), d = V(p.x, 0, p.z).normalize().multiplyScalar(.16); P.push(p.x + d.x, p.y + .48, p.z + d.z, p.x + d.x, p.y - .42, p.z + d.z); if (i < n) X.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setIndex(X); sg.computeVertexNormals(); const st = new THREE.Mesh(sg, white); st.castShadow = true; g.add(st); g.visible = false; return g;
  }

  /* ---------- loading ---------- */
  async function load(onp) {
    const get = async (u, w) => { const r = await fetch(u + '?v=261226h'); if (!r.ok) throw Error(u); const n = { 'face.json': 1927851, 'body.json': 570423 }[u], rd = r.body.getReader(), ch = []; let a = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); a += value.length; onp(w, Math.min(1, a / n)); } return JSON.parse(await new Blob(ch).text()); }, tex = u => new Promise((r, j) => new THREE.TextureLoader().load(u, r, undefined, j));
    const [fd, bd, skin, bump] = await Promise.all([get('face.json', 0), get('body.json', 1), tex('skin.jpg'), tex('skinbump.jpg')]); await new Promise(r => setTimeout(r, 30));
    skin.encoding = THREE.sRGBEncoding; skin.anisotropy = bump.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    F = FaceModel(fd, { skin, bump }); head = F.make(true); fs.add(head.G); fs.background = backdrop(); B = BodyModel(bd, F); D3 = bd; bs.add(B.G, B.bed); room(); B.bone.root.children.forEach(o => { if (o.isMesh) o.material.color.setRGB(.33, .42, .47); });
    for (const o of F.inst) { const m = o.hm.material; m.uniforms.dark = { value: 1 }; m.uniforms.grey = { value: 0 }; m.fragmentShader = m.fragmentShader.replace('uniform vec3 L;', 'uniform vec3 L;uniform float grey,dark;').replace('void main(){', 'void main(){vec3 vC2=mix(vC,vec3(dot(vC,vec3(.33))*2.6+.10),grey)*dark;').replace(/vC\*/g, 'vC2*'); o.tube = Tube(); o.G.add(o.tube); }
    G = { L: Glove(bd, 'L'), R: Glove(bd, 'R') }; bs.add(G.L.pin, G.R.pin); G.nose = V(...fd.lm.nose).multiplyScalar(.1).add(B.head.G.position); G.lm = fd.lm; { let z = -1e9; B.head.G.updateMatrixWorld(true); const inv = B.bone.head.matrixWorld.clone().invert(), p = V(0, 0, 0); B.head.G.traverse(o => { const q = o.isMesh && o.geometry.attributes.position; if (q) for (let i = 0; i < q.count; i++) { p.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); if (Math.abs(p.x) < .05 && p.z > z) { z = p.z; G.tip = p.clone(); } } }); G.tip.y -= .07; } ownScene(); alive = true;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; onLost && onLost(); });

  /* ---------- who is lying there ---------- */
  const TINT = [[1, 1, 1], [.66, .50, .42], [.86, .74, .66], [.40, .315, .275]], GOWN = [[.36, .53, .60], [.62, .60, .52]];
  function patient(c) {
    P = c; f = c ? c.f : {}; act = null; if (!alive) return; face.awake = 0; face.gx = face.gy = 0; const k = c || { skin: 0, hair: 0, gown: 0 };
    for (const o of F.inst) { o.E.skin.material.color.setRGB(...TINT[k.skin]); o.hm.material.uniforms.grey.value = k.hair === 2 ? .85 : 0; o.hm.material.uniforms.dark.value = k.skin === 3 ? .42 : 1; o.tube.visible = !!f.tube; } B.skin.color.setRGB(...TINT[k.skin]); B.cloth.color.setRGB(...GOWN[k.gown]);
  }
  const lv = (o, s) => (f[o] || {})[s], num = v => v === 'UN' ? 0 : v || 0, fw = s => (f.face || {})[s] || [0, 0], sens = (s, z) => ((f.sens || {})[s] || {})[z] || 0;

  /* ---------- eyes ---------- */
  const st = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } };
  function eyes(gx, gy, t) { // gx, gy: where the patient tries to look, -1 to 1. Returns each eye after the gaze palsy.
    const g = f.gaze || {}; if (g.total) { gx = 0; if (f.loc === 3) gy = 0; } if (g.dev) { const d = M[g.dev]; gx = gx * d < (g.over ? -.4 : .5) ? (g.over ? -.4 : .5) * d : gx; }
    const o = { L: gx, R: gx }; if (g.vi) { const s = g.vi, k = M[s]; if (o[s] * k > -.08) o[s] = -.1 * k + Math.min(0, o[s] * k + .1) * k; } if (f.ny) { const d = M[f.ny], c = (t * 2.4) % 1, a = ((c < .82 ? -c / .82 : -1 + (c - .82) / .18) + .5) * d * .15 * (1 + .6 * Math.max(0, gx * d)); o.L += a; o.R += a; }
    st.L = { x: o.L, y: gy }; st.R = { x: o.R, y: gy }; }

  /* ---------- pose of the face ---------- */
  function drawFace(t, dt) {
    const T = act ? t - act.t0 : 99, k = act ? act.k : '', a = act || {}; let gx = 0, gy = 0, shut = 0, teeth = 0, brow = 0, wince = 0, open = 0, turn = 0, blink = (t % 4.3) < .14 || (t % 9.7) < .13 ? 1 : 0;
    const g = f.gaze || {}, comp = !f.noComp && f.loc < 2; if (g.dev) gx = .72 * M[g.dev]; if (f.blind) { gx = .25 * Math.sin(t * .4); gy = .12 * Math.sin(t * .7); }
    // waking
    let lid = f.loc ? 0 : 1; if (f.loc === 1) { if ((k === 'hi' || k === 'loud') && T > 1.1) face.awake = t + 60; if (t < face.awake) lid = .72; } if (f.loc === 2 && a.pain && T > .9 && T < 4.6) lid = .62 * ss(.9, 1.3, T) * (1 - ss(3.4, 4.6, T)); if (f.loc === 2 && k === 'loud') wince = .22 * ss(.8, 1.2, T) * (1 - ss(1.6, 2.2, T));
    if (a.lids && f.loc) { lid = Math.max(lid, .95 * ss(0, .4, T) * (1 - ss(a.dur - .5, a.dur, T))); if (lid > .5) blink = 0; } if (P && f.loc && t < face.awake && f.loc === 1 && !a.lids && lid) blink = (t % 3.1) < .3 ? 1 : 0;
    if (k === 'follow') { const q = a.fx(T); if (!f.blind && f.loc < 2) gx = q; }
    if (k === 'up' && comp) gy = ss(.8, 1.2, T) * (1 - ss(3, 3.4, T));
    if (k === 'turn') { turn = .52 * (ss(.4, 1.2, T) * (1 - ss(2.2, 3.2, T)) * 1 - ss(2.2, 3.2, T) * (1 - ss(4.4, 5.2, T))); const h = -turn / .52; if (g.total) gx = 0; else if (g.dev && !g.over) gx = Math.max(.5, .72 + h * M[g.dev] * .3) * M[g.dev]; else gx = h * .95; }
    if (k === 'field' && a.sees && P && !f.loc && a.hit) { const w = ss(1.5, 1.7, T) * (1 - ss(2.3, 2.6, T)); if (f.noComp) { gx = w * M[a.hit] * .8; gy = w * (a.q[0] === 'U' ? .5 : a.q[0] === 'L' ? -.5 : 0); } }
    if (k === 'threat' && a.sees && T > .72 && T < .95) blink = 1;
    const doIt = c => comp || (a.demo && T > 2.4 && f.loc < 2); const T2 = !comp && a.demo ? T - 2.2 : T;
    if (k === 'eyes' && f.cmd && (f.cmd[0])) { const q = f.noComp ? T - 2.4 : T; shut = ss(.9, 1.1, q) * (1 - ss(1.9, 2.1, q)) + ss(2.6, 2.8, q) * (1 - ss(3.5, 3.7, q)); }
    if (k === 'teeth' && doIt()) teeth = ss(.9, 1.4, T2) * (1 - ss(3.6, 4.1, T2)); if (k === 'brows' && doIt()) brow = ss(.8, 1.2, T2) * (1 - ss(3.2, 3.6, T2)); if (k === 'shut' && doIt()) shut = ss(.8, 1.1, T2) * (1 - ss(3.4, 3.8, T2));
    if (k === 'teeth' && f.noComp && f.loc === 1) teeth *= .6; if (a.eyesShut) shut = Math.max(shut, comp ? ss(0, .4, T) * (1 - ss(a.dur - .4, a.dur, T)) : 0);
    if (a.wince && f.loc < 3) wince = a.wince * ss(a.at, a.at + .35, T) * (1 - ss(a.at + 1.3, a.at + 2.2, T));
    face.gx += (gx - face.gx) * Math.min(1, dt * (k === 'turn' ? 30 : 9)); face.gy += (gy - face.gy) * Math.min(1, dt * 9); face.lid += (lid - face.lid) * Math.min(1, dt * 7); face.turn = turn; if (dt > .5) { face.gx = gx; face.gy = gy; face.lid = lid; } eyes(face.gx, face.gy, t);
    const w = {}, o = { w, eye: {}, tongue: [0, 0], palate: [0, 0, 0], wr: [0, 0], fo: [0, 0] }, sp = Math.min(1, (api.mouth ? api.mouth() : 0) / 9), smile = teeth;
    for (const s of ['L', 'R']) { const [up, lo] = fw(s), i = s === 'L' ? 0 : 1, horn = f.horner === s ? 1 : 0, tight = shut * (1 - up), clo = Math.max(shut * (1 - up * .62), blink * (1 - up * .6)), base = face.lid * (1 - horn * .26), op = base * (1 - clo), sm = smile * (1 - lo), wi = wince * (1 - lo * .95), wu = wince * (1 - up * .95), y = st[s].y;
      const awake = 1 - cl(op, 0, 1); w['eyeBlink' + s] = cl(1 - op, 0, 1); w['eyeWide' + s] = .4 * op + .22 * up * op; w['eyeLookDown' + s] = cl(-y, 0, 1) * .7 * op; w['eyeLookUp' + s] = cl(y, 0, 1) * op; w['eyeWide' + s] += cl(y, 0, 1) * .35 * op;
      w['browInnerUp' + s] = brow * (1 - up); w['browOuterUp' + s] = brow * (1 - up); w['browDown' + s] = .42 * up + .35 * tight + .85 * wu; w['eyeSquint' + s] = tight * .6 + sm * .3 + wu * .8; w['cheekSquint' + s] = tight * .55 + sm * .5 + wi * .7; w['noseSneer' + s] = tight * .2 + wi * .8;
      w['mouthSmile' + s] = sm * .95 - .15 * lo; w['mouthUpperUp' + s] = sm * .45 + wi * .5; w['mouthDimple' + s] = sm * .25; w['mouthFrown' + s] = .6 * lo; w['mouthLowerDown' + s] = sm * .4 + .12 * lo + wi * .3; w['mouthStretch' + s] = wi * .6;
      o.wr[i] = brow * (1 - up); o.fo[i] = ((P && P.hair === 2 ? .7 : .5) + .4 * Math.max(sm, wi)) * (1 - lo * .95); const roll = up * Math.max(shut, blink) * .8;
      o.eye[s] = { x: cl(st[s].x, -1.2, 1.2) * .56, y: y * (y > 0 ? .31 : .42) + roll * .45, p: horn ? .1 : .165 }; }
    const d = fw('L')[1] - fw('R')[1]; w[d > 0 ? 'mouthRight' : 'mouthLeft'] = Math.abs(d) * (.11 + .36 * Math.max(smile, wince)); w.jawOpen = cl(sp * .4 + smile * .1 + (f.loc > 1 ? .10 : 0) + (f.tube ? .30 : 0) + wince * .1, 0, 1); w.mouthFunnel = sp * (.25 + .25 * Math.sin(t * 9)); w.mouthPucker = sp * .2 * (1 + Math.sin(t * 6.3));
    F.set(o); return o; }

  /* ---------- pose of the body ---------- */
  const rest = k => V(k * 3.15, .42, 1.0), LEN = 5;
  const surf = (() => { const rc = new THREE.Raycaster(), dn = V(0, -1, 0); return (x, z, face) => { rc.set(V(x, 14, z), dn); const h = rc.intersectObjects(face ? [B.head.E.skin] : [B.G.children[1], B.G.children[2]]); return h[0] ? h[0].point : V(x, 1, z); }; })();
  const hold = (lvl, h, len) => lvl === 'UN' ? 0 : lvl === 0 ? 1 : lvl === 1 ? 1 - .5 * ss(len * .12, len * .92, h) : lvl === 2 ? Math.max(0, 1 - ss(len * .04, len * .62, h) + .07 * Math.sin(h * 5) * (h < len * .55 ? 1 : 0)) : Math.max(0, 1 - (h / .42) ** 2);
  function drawBody(t, dt) {
    const T = act ? t - act.t0 : 99, k = act ? act.k : '', a = act || {}, comp = !f.noComp && f.loc < 2; B.trunk({ lean: 0, t, turn: 0 }); const nose = B.bone.head.localToWorld(G.nose.clone().add(V(0, 0, .05))), noseTip = B.bone.head.localToWorld(G.tip.clone());
    let g1 = null, ftn = null;
    for (const s of ['L', 'R']) {
      const m = M[s], A = lv('arm', s), an = num(A), Ln = num(lv('leg', s)), at = rest(m), S = B.at('arm' + s), mine = a.s === s, ax = ((f.atx || {})['a' + s] || 0), o = { to: at.clone(), pole: V(m, .1, -.5), palm: V(-m * .25, -1, 0), curl: .32 + (an > 2 ? .18 : 0), point: 0 };
      const bn = B.bone; bn['fore' + s].scale.setScalar(A === 'UN' ? .001 : 1); bn['arm' + s].scale.setScalar(A === 'UN' ? .86 : 1);
      const up = V(m * .16, .70, .70).normalize(), high = S.clone().addScaledVector(up, 4.75), raise = q => { const r0 = at.clone().sub(S), l0 = r0.length(), d0 = r0.clone().normalize(), an2 = d0.angleTo(up), dir = d0.clone().multiplyScalar(Math.sin((1 - q) * an2)).addScaledVector(up, Math.sin(q * an2)).normalize(); o.to = S.clone().addScaledVector(dir, l0 + (4.75 - l0) * q); const h = ss(0, .4, q); o.pole = V(m, .1 - .4 * h, -.5 + .3 * h); o.palm.lerp(V(0, -.7, .7), h).normalize(); return dir; };
      if (k === 'arm' && mine && A !== 'UN') { const h = T - a.rel, q = T < a.rel ? ss(.5, a.rel - .5, T) : T < a.end ? hold(an, h, 10) : hold(an, a.end - a.rel, 10) * (1 - ss(a.end, a.end + 1, T)), dir = raise(q); if (an === 1 && h > 0) o.palm.applyAxisAngle(dir, -m * .9 * ss(2, 9, h)); if (T > a.rel) { o.curl = an > 1 ? .5 : .12; o.to.x += .03 * nz(t, m); } else o.curl = .3; }
      if (k === 'armtry' && mine && A !== 'UN') { const e = ss(.9, 1.6, T) * (1 - ss(3.4, 4.2, T)); if (an < 3) raise(e * (an < 2 ? .8 : .35)); else if (an === 3) { o.to.x += m * e * (.75 + .45 * Math.sin(T * 3)); o.to.z -= e * .3; o.curl += .35 * e; } }
      if (k === 'grip' && mine) { const e = ss(.3, .9, T) * (1 - ss(a.dur - .7, a.dur, T)), can = f.cmd && f.cmd[1] && an < 4; o.to.y += .7 * e; o.to.z += .5 * e; o.palm = V(-m * .55, .8, .2).lerp(V(-m * .25, -1, 0), 1 - e).normalize(); const q = can ? ss(1.3, 1.6, T) * (1 - ss(2.4, 2.7, T)) + ss(3.1, 3.4, T) * (1 - ss(4, 4.3, T)) : 0; o.curl += q * (an === 3 ? .35 : an === 2 ? .7 : 1.05); g1 = { s, e }; }
      if ((k === 'nose' || k === 'nose2') && mine && comp && A !== 'UN') ftn = finger(s, m, S, an, ax, o, a, T, t, noseTip);
      if (k === 'whose' && mine && A !== 'UN') { const e = ss(.5, 1.5, T) * (1 - ss(a.dur - 1, a.dur, T)); o.to.lerp(V(m * 1.7, nose.y + 1.0, nose.z + 3.0), e); o.palm.lerp(V(-m * .2, .1, -1), e).normalize(); o.curl = .3; }
      if (a.pull && a.pull.s === s && A !== 'UN' && an < 4 && f.loc < 3) { const e = ss(a.at + .05, a.at + .4, T) * (1 - ss(a.at + 1.3, a.at + 2.2, T)) * a.pull.a; o.to.x -= m * .9 * e; o.to.y += .9 * e; o.to.z -= .6 * e; o.curl += .4 * e; }
      B.arm(s, o); if (ftn && mine) ftn(o); if (k === 'grip' && mine) G.gp = B.at('hand' + s).lerp(B.at('fin1' + s), 1.1);
      // legs
      let la = 0, kn = 0, out = 0, drop = .10 + (Ln > 2 ? .18 : 0), roll = Ln > 2 ? .55 : 0;
      if (k === 'leg' && mine) { const h = T - a.rel, q = T < a.rel ? ss(.5, a.rel - .5, T) : T < a.end ? hold(Ln, h, 5) : hold(Ln, a.end - a.rel, 5) * (1 - ss(a.end, a.end + .9, T)); la = .56 * q; kn = .05 * q; roll *= 1 - q; if (T > a.rel && T < a.end) la += .008 * nz(t, m); }
      if (k === 'legtry' && mine) { const e = ss(.9, 1.6, T) * (1 - ss(3.4, 4.2, T)); if (Ln < 3) la = .5 * e * (Ln < 2 ? 1 : .4); else if (Ln === 3) { out = .10 * e * (1 + .5 * Math.sin(T * 3)); la = .10 * e; kn = .22 * e; } }
      if (a.pull && a.pull.leg === s && Ln < 4 && f.loc < 3) { const e = ss(a.at + .05, a.at + .4, T) * (1 - ss(a.at + 1.3, a.at + 2.2, T)) * a.pull.a; la = .22 * e; kn = .5 * e; }
      const L = { up: -.085 + la, knee: kn, out, roll, drop };
      if (k === 'heel' && mine && comp && Ln < 3) { const e = ss(.5, 1.3, T) * (1 - ss(a.dur - .9, a.dur, T)), c = (T - 1.3) / 2.6, q = c < 0 ? 0 : .5 - .5 * Math.cos(c * Math.PI), H = B.at('leg' + s), u = other(s), K0 = B.at('shin' + u), F0 = B.at('foot' + u), w = ((f.atx || {})['l' + s] || 0) * e, tg = K0.clone().lerp(F0, .06 + .86 * q).add(V(0, .92, .25)); tg.x += nz(t * 1.7, m) * .55 * w; tg.y += Math.abs(nz(t * 1.9, m + 2)) * .5 * w; tg.y += (Ln ? .1 : 0);
        const r0 = B.rest[s], A1 = r0.thigh.length(), B1 = r0.shin.length(), d = tg.sub(H), r = Math.hypot(d.x, d.z), l = cl(Math.hypot(r, d.y), Math.abs(A1 - B1) + .3, A1 + B1 - .02), ba = Math.atan2(d.y, r), al = Math.acos(cl((A1 * A1 + l * l - B1 * B1) / (2 * A1 * l), -1, 1)), u1 = ba + al, e2 = Math.atan2(l * Math.sin(ba) - A1 * Math.sin(u1), l * Math.cos(ba) - A1 * Math.cos(u1)); const az = Math.atan2(m * d.x, d.z);
        L.up += (u1 - L.up) * e; L.knee += (u1 - e2 - L.knee) * e; L.out = (az - .045) * e; L.roll = -.10 * e; L.drop = -.15 * e; }
      B.leg(s, L);
      const c = m > 0 ? 'x' : 'y'; void c;
    }
    B.G.updateMatrixWorld(true); F.uni.fW.value.set(0, 0); return { nose, noseTip, g1 };
  }

  /* ---------- finger to nose ---------- */
  // The index fingertip goes from the examiner's fingertip to the tip of the nose and back. The elbow stays out to the side and
  // the finger comes at the nose from in front. After the arm is posed, the fingertip is measured and the arm is corrected until it lands.
  let D3 = null;
  // Lays the thumb across the bent middle finger, b is the body or glove whose hand is pointing.
  function tuck(b, s, amount) { b.G.updateMatrixWorld(true); const a = b.at('thumb1' + s), c = b.at('thumb2' + s), d = b.at('fin2' + s).lerp(b.at('ind1' + s), .15), to = d.sub(a).normalize(), q = new THREE.Quaternion().setFromUnitVectors(c.sub(a).normalize(), to), B1 = b.bone['thumb1' + s], w = B1.getWorldQuaternion(new THREE.Quaternion()), p = B1.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); B1.quaternion.slerp(p.multiply(q.multiply(w)), amount); b.bone['thumb2' + s].quaternion.identity(); b.bone['fin2' + s].quaternion.slerp(new THREE.Quaternion(), .28 * amount); }
  const tipOf = s => { const e = D3.tip[s], j = D3.bones.find(b => b[0] === 'ind2' + s)[2]; B.G.updateMatrixWorld(true); return B.bone['ind2' + s].localToWorld(V(e[0] - j[0], e[1] - j[1], e[2] - j[2])); };
  const front = () => B.bone.head.localToWorld(V(0, 0, 1)).sub(B.bone.head.localToWorld(V(0, 0, 0))).normalize();
  function finger(s, m, S, an, ax, o, a, T, t, nose) {
    const F3 = front(), start = 1.2, half = an ? 1.9 : 1.5, c = Math.max(0, (T - start) / half), tri = c % 2 < 1 ? c % 1 : 1 - c % 1, g = ss(.06, .94, tri), e = ss(.3, start, T) * (1 - ss(a.dur - .8, a.dur, T)) * (an > 2 ? 0 : an === 2 ? .5 : 1);
    const far = a.far(S, m, nose, F3), touch = nose.clone().addScaledVector(F3, .03), q = far.clone().lerp(touch, g).addScaledVector(F3, Math.sin(g * Math.PI) * .25);
    if (ax) { // misses both ends, and shakes more the closer it gets
      const close = Math.max(ss(.55, .95, g), .7 * (1 - ss(.05, .45, g))), n = Math.floor((c + .5) / 2), miss = [V(m * .50, -.28, -.05), V(-m * .48, -.42, -.05)][n % 2].applyQuaternion(B.bone.head.getWorldQuaternion(new THREE.Quaternion())), w = (f, p) => Math.sin(t * f + p) * .7 + nz(t * 2.2 + p, m) * .5;
      q.addScaledVector(miss, ax * ss(.4, 1, g)).add(V(w(15, 0) * .20, w(17, 2) * .20, 0).multiplyScalar(ax * close)).addScaledVector(F3, ax * (.12 * close * Math.abs(w(11, 4)) + .10 * g)); q.add(V(m * .5, .25, 0).multiplyScalar(ax * (1 - ss(0, .35, g)))); }
    const at0 = o.to.clone(); o.to.lerp(q, e); o.to.addScaledVector(F3, Math.sin(e * Math.PI) * .8); o.point = ss(.1, .7, e);
    const p1 = V(m * .8, -.75, .55), p2 = V(m * .75, -.15, .75); o.pole = o.pole.clone().lerp(p1.lerp(p2, g), ss(0, .5, e)); o.palm = o.palm.clone().lerp(V(-m * .75, -.5, -.45), ss(0, .6, e)).normalize(); o.wrist = .28 * e * g; void at0;
    const goal = o.to.clone();
    return o => { if (o.point > .05) for (let i = 0; i < 5; i++) { const d = goal.clone().sub(tipOf(s)); if (d.length() < .01) break; o.to.add(d.multiplyScalar(o.point)); B.arm(s, o); }
      // the thumb lies against the fist
      tuck(B, s, o.point); };
  }
  /* ---------- the examiner ---------- */
  function hands(t, info) {
    const T = act ? t - act.t0 : 99, k = act ? act.k : '', a = act || {}; G.L.hide(); G.R.hide(); if (!act || T > a.dur) return; const back = V(.35, -.5, 1).normalize();
    if (mode === 'face') {
      const inn = ss(0, .5, T) * (1 - ss(a.dur - .45, a.dur, T)), away = v => v.multiplyScalar(1);
      if (k === 'follow') { const x = a.fx(T); G.R.put(fs, 10, V(x * 11, 3.4 - (1 - inn) * 22, 20), V(.25 + x * .2, -1, .35), V(0, .3, -1), { point: 1 }); }
      if (k === 'field') { const sides = a.q === 'B' ? ['L', 'R'] : [a.q[1]]; for (const s of ['L', 'R']) { const m = M[s], on = sides.includes(s), row = a.q[0] === 'U' ? 1 : a.q[0] === 'L' ? -1 : 0, y = 3.8 + row * 6.2, wig = on ? .55 * Math.max(0, Math.sin((T - .9) * 17)) * ss(.9, 1.1, T) * (1 - ss(2.3, 2.5, T)) : 0; G[s === 'L' ? 'R' : 'L'].put(fs, 10, V(m * (11.6 + (1 - inn) * 14), y, 13), V(m * 1, -.32, .55), V(0, 0, -1), { point: 1, wig }); } }
      if (k === 'threat') { const m = M[a.s], j = ss(.45, .72, T) * (1 - ss(1.0, 1.5, T)); G[a.s === 'L' ? 'R' : 'L'].put(fs, 10, V(m * (14.5 - 7.6 * j + (1 - inn) * 14), 4, 15 - j), V(m * 1, -.35, .75), V(-m * .8, 0, -.6), { point: 0, curl: .05 }); }
      return; }
    const toG = (h, p, from, palm, o) => h.put(bs, 1, p, from, palm, o);
    if ((k === 'arm' || k === 'leg') && T < a.rel + .7 && !(k === 'arm' && lv('arm', a.s) === 'UN')) { const m = M[a.s], j = ss(a.rel - .05, a.rel + .6, T), i = 1 - ss(0, .5, T), n = k === 'arm' ? B.at('twist' + a.s).lerp(B.at('hand' + a.s), .6) : B.at('foot' + a.s).add(V(0, .1, -.55)); if (!G.last || T < a.rel) G.last = n.clone(); const p = (T < a.rel ? n : G.last).clone().add(V(m * (.1 + 4 * (i + j)), k === 'arm' ? -.42 - .6 * j : -.5 - .5 * j, .3 * j)); toG(G[a.s === 'L' ? 'R' : 'L'], p, V(m * 1, -.12, .5), V(0, 1, 0), { point: 0, curl: .5 }); }
    if (k === 'grip') { const m = M[a.s], e = info.g1 ? info.g1.e : 0, p = G.gp.clone().add(V(m * (.1 + (1 - e) * 4), .12, .35)); toG(G[a.s === 'L' ? 'R' : 'L'], p, V(m * .55, .35, 1), V(-m * .3, -.8, -.3), { point: 1 }); }
    if (k === 'nose' && !f.noComp && f.loc < 2) { const S = B.at('arm' + a.s), m = M[a.s], e = ss(.1, .7, T) * (1 - ss(a.dur - .5, a.dur, T)); const F3 = front(); toG(G.R, a.far(S, m, info.noseTip, F3).add(V(m * (1 - e) * 6, 0, 0)).addScaledVector(F3, .04), V(m * .15, .2, 1), V(0, -1, 0), { point: 1, tuck: 1 }); }
    if (k === 'pin' || k === 'nail') { const e = ss(.1, .7, T) * (1 - ss(a.dur - .5, a.dur, T)), j = ss(a.at - .25, a.at, T) * (1 - ss(a.at + .5, a.at + .8, T)), m = M[a.s]; if (!a.p) a.p = a.spot(); const n = V(m * .25, 1, .55).normalize(), h = a.p.clone().addScaledVector(n, .06 + (1 - j) * .9 + (1 - e) * 5); const g = G.R; toG(g, h.clone().addScaledVector(n, .78), V(m * .9, .45, .9), V(-m * .2, -.8, -.4), { point: 1 }); if (k === 'pin') { g.pin.visible = true; g.pin.position.copy(h); g.pin.quaternion.setFromUnitVectors(V(0, 1, 0), n); } }
    if (k === 'touch') { const e = ss(.1, .7, T) * (1 - ss(a.dur - .5, a.dur, T)), j = ss(a.at - .25, a.at, T) * (1 - ss(a.at + .7, a.at + 1, T)); for (const s of ['L', 'R']) { if (a.q !== 'B' && a.q !== s) continue; const m = M[s], w = B.at('fore' + s).lerp(B.at('twist' + s), .9), p = surf(w.x, w.z).clone().add(V(m * (1 - e) * 4, .03 + (1 - j) * 1.0 + (1 - e), 0)); toG(G[s === 'L' ? 'R' : 'L'], p, V(m * .7, .55, .9), V(0, -1, -.3), { point: 1 }); } }
    if (k === 'whose' && lv('arm', a.s) !== 'UN') { const m = M[a.s], e = ss(.1, .6, T) * (1 - ss(a.dur - .5, a.dur, T)); toG(G[a.s === 'L' ? 'R' : 'L'], B.at('twist' + a.s).lerp(B.at('hand' + a.s), .7).add(V(m * (.1 + (1 - e) * 4), -.42, .05)), V(m * 1, -.3, .5), V(-m * .1, 1, 0), { point: 0, curl: .55 }); }
  }

  /* ---------- actions ---------- */
  const fx = T => T < .8 ? 0 : -Math.sin((T - .8) / 6.4 * Math.PI * 2) * ss(.8, 1.4, T), reach = (S, d) => S.clone().addScaledVector(d.normalize(), 6.35), near = (S, m, n, F) => reach(S, n.clone().addScaledVector(F, 6.5).add(V(m * .5, -.6, 0)).sub(S)), wide = (S, m) => reach(S, V(m * 4.6, 1.6, 2.4));
  const seen = q => { const v = new Set(f.vf || []); return !v.has(q); };
  const react = (s, z) => { const l = sens(s, z); return l === 0 ? 1 : l === 1 ? .38 : 0; };
  const spots = { f: s => surf0('f', s), a: s => surf0('a', s), t: s => surf0('t', s), l: s => surf0('l', s) };
  function surf0(z, s) { const m = M[s]; if (z === 'f') { const p = B.bone.head.localToWorld(V(m * .40, -.12, .86).add(B.head.G.position)); return p; } const q = z === 'a' ? B.at('arm' + s).lerp(B.at('fore' + s), .72) : z === 't' ? B.at('spine2').lerp(B.at('arm' + s), .45) : B.at('leg' + s).lerp(B.at('shin' + s), .72); return surf(q.x, q.z); }
  // Each action returns how long it lasts and, where the patient answers, what happens at which second.
  const ACT = {
    hi: () => ({ view: 'face', dur: 4.5 }), loud: () => ({ view: 'face', dur: 4 }), nail: () => ({ view: 'upper', dur: 6, at: 1.4, pain: 1, wince: f.loc ? .9 : .7, pull: { s: num(lv('arm', 'L')) < 4 ? 'L' : 'R', a: f.loc === 3 ? 0 : 1 }, s: num(lv('arm', 'L')) < 4 || f.loc === 3 ? 'L' : 'R', spot() { return B.at('fin2' + this.s).add(V(0, .15, 0)); } }),
    talk: () => ({ view: 'face', dur: 3 }), eyes: () => ({ view: 'face', dur: f.noComp ? 7 : 4.5, demo: 1 }), up: () => ({ view: 'face', dur: 4 }), grip: s => ({ view: 'hand', s, dur: 5.2 }),
    follow: () => ({ view: 'faceW', dur: 8, fx, lids: 1 }), turn: () => ({ view: 'face', dur: 5.6, lids: 1 }),
    field: q => { const hits = q === 'B' ? ['L', 'R'].filter(s => seen('U' + s) || seen('L' + s)) : seen(q) ? [q[1]] : []; let ans = hits; if (q === 'B' && f.ext && f.ext.vis && hits.length === 2) ans = [other(f.ext.vis)]; return { view: 'faceX', q, hits: hits.length, dur: 3.6, sees: ans.length, hit: ans.length === 1 ? ans[0] : ans.length ? (f.noComp ? 'L' : null) : null, ans, at: 1.6, lids: 1 }; },
    threat: s => ({ view: 'faceX', s, dur: 2.2, lids: 1, sees: f.loc < 3 && (seen('U' + s) || seen('L' + s)) }),
    teeth: () => ({ view: 'face', dur: f.noComp ? 6.8 : 4.6, demo: 1 }), brows: () => ({ view: 'face', dur: f.noComp ? 6.4 : 4.2, demo: 1 }), shut: () => ({ view: 'face', dur: f.noComp ? 6.4 : 4.2, demo: 1 }), grimace: () => ({ view: 'face', dur: 4, at: .7, pain: 1, wince: .95 }),
    arm: s => { const l = lv('arm', s), fall = l === 'UN' ? 0 : l === 2 ? 6.3 : l > 2 ? .5 : 10; return { view: 'arm', s, rel: 2.2, end: 2.2 + fall, dur: l === 'UN' ? 2.5 : 2.2 + fall + 1.4, count: 10, fall }; },
    armtry: s => ({ view: 'arm', s, dur: 4.6 }), leg: s => { const l = num(lv('leg', s)), fall = l === 2 ? 3.2 : l > 2 ? .5 : 5; return { view: 'leg', s, rel: 2.2, end: 2.2 + fall, dur: 2.2 + fall + 1.3, count: 5, fall }; }, legtry: s => ({ view: 'leg', s, dur: 4.6 }),
    nose: s => ({ view: 'nose', s, dur: 8.2, far: near }), nose2: s => ({ view: 'nose', s, dur: 8.2, far: wide }), heel: s => ({ view: 'leg', s, dur: 8 }),
    pin: (s, z) => ({ view: z === 'l' ? 'legs' : 'pin', s, z, dur: 3.2, at: 1.1, wince: f.noComp ? .85 * react(s, z) : 0, pain: f.loc === 2 ? 1 : 0, pull: f.noComp && z !== 'f' && z !== 't' ? (z === 'a' ? { s, a: react(s, z) } : { leg: s, a: react(s, z) }) : null, spot: () => spots[z](s) }),
    touch: q => { let ans = (q === 'B' ? ['L', 'R'] : [q]).filter(s => sens(s, 'a') < 2); if (q === 'B' && f.ext && f.ext.tact && ans.length === 2) ans = [other(f.ext.tact)]; return { view: 'upper', q, dur: 3.4, at: 1.1, ans, eyesShut: 1 }; },
    whose: s => ({ view: 'upper', s, dur: 5.5 })
  };
  const VIEW = { face: { s: 'f', w: 21, h: 26, c: [0, 1.4, 0] }, faceW: { s: 'f', w: 34, h: 28, c: [0, 1.0, 0] }, faceX: { s: 'f', w: 40, h: 30, c: [0, 6, 0] }, whole: { s: 'b', w: 11, h: 15.5, c: [0, 1.7, .9], az: .42, el: .62 }, upper: { s: 'b', w: 9.6, h: 9.2, c: [0, 2.7, -2.2], az: .12, el: .62 },
    pin: { s: 'b', w: 7.4, h: 7.4, c: [1.1, 3.1, -2.6], az: .3, el: .6 }, arm: { s: 'b', w: 9.5, h: 10.6, c: [1.0, 3.5, -1.3], az: .62, el: .34 }, leg: { s: 'b', w: 9.5, h: 9.5, c: [.7, 2.0, 4.2], az: .8, el: .3 }, legs: { s: 'b', w: 9, h: 9, c: [0, 1.4, 3.2], az: .3, el: .62 }, hand: { s: 'b', w: 5, h: 5, c: [2.9, 1.2, 1.2], az: .35, el: .62 }, nose: { s: 'b', w: 8.6, h: 8.2, c: [-.5, 5.3, -1.5], az: -.75, el: .36 } };
  function view(name, s) { const v = VIEW[name], k = s === 'R' ? -1 : 1; want = { ...v, c: [v.c[0] * k, v.c[1], v.c[2]], az: (v.az || 0) * k, name }; const m = v.s === 'f' ? 'face' : 'body'; if (m !== mode || !cur) { mode = m; cur = { ...want, c: [...want.c] }; fade = 1; orbit = [0, 0]; } }
  function camera(dt) {
    const q = Math.min(1, dt * 3.6); for (const k of ['w', 'h', 'az', 'el']) cur[k] = (cur[k] || 0) + ((want[k] || 0) - (cur[k] || 0)) * q; cur.c = cur.c.map((v, i) => v + (want.c[i] - v) * q); if (dt > .5) cur = { ...want, c: [...want.c] };
    const a = cam.aspect, h = Math.max(cur.h, cur.w / a), d = mode === 'face' ? 80 : 46; cam.fov = 2 * Math.atan(h / 2 / (mode === 'face' ? d - 8 : d)) * 180 / Math.PI; const az = cur.az + orbit[0], el = cl(cur.el + orbit[1], .06, 1.4), c = cur.c; if (mode === 'face') { const x = orbit[0] * .8, y = orbit[1] * .5; cam.position.set(c[0] + d * Math.sin(x), c[1] + d * Math.sin(y), d * Math.cos(x)); } else cam.position.set(c[0] + d * Math.cos(el) * Math.sin(az), c[1] + d * Math.sin(el), c[2] + d * Math.cos(el) * Math.cos(az)); cam.lookAt(...c); cam.updateProjectionMatrix(); }

  /* ---------- the patient's own view ---------- */
  // Drawn from between his eyes, looking at the examiner, so his left is on the left of the picture. The camera turns with his eyes:
  // a field loss moves with the gaze, so it always starts at the middle of the picture. examiner.webp is made by build/examiner.py.
  let vs = null; const vcam = new THREE.PerspectiveCamera(1, 1.6, 1, 400), look = [0, 0], loss = { key: null, c: document.createElement('canvas') };
  function ownScene() {
    vs = new THREE.Scene(); vs.environment = env; vs.background = new THREE.Color(.56, .59, .58); lamp(vs, 0xfff3e6, 1.5, [20, 30, -20]); lamp(vs, 0xdfeaff, .6, [-20, 10, -10]);
    new THREE.TextureLoader().load('examiner.webp', t => { t.encoding = THREE.sRGBEncoding; const m = new THREE.Mesh(new THREE.PlaneGeometry(2.86 * 120, 1.34 * 120), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.z = 120; m.rotation.y = Math.PI; vs.add(m); }, undefined, e => console.error('examiner.webp', e));
  }
  // The missing part, from the same list of lost quadrants that decides the answers and the score. u: to his right, v: up.
  function lossMap() {
    const v = f.loc === 3 ? ['UL', 'LL', 'UR', 'LR'] : f.vf || [], key = v.join(); if (loss.key === key) return loss.c; loss.key = key;
    const w = 160, h = 100, c = loss.c; c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h);
    for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { const R = ss(-1.6, 1.6, k + .5 - w / 2), U = ss(-1.6, 1.6, h / 2 - j - .5); let a = 0; for (const q of v) a += (q[0] === 'U' ? U : 1 - U) * (q[1] === 'R' ? R : 1 - R); d.data[i] = 74; d.data[i + 1] = 73; d.data[i + 2] = 76; d.data[i + 3] = 255 * Math.min(1, a); }
    x.putImageData(d, 0, 0); return c;
  }
  // The examiner's hands as he sees them. s is his side, so the examiner's other hand comes up there.
  function ownHands(T, skip) {
    G.L.hide(); G.R.hide(); const a = act; if (!a || T > a.dur || a.k !== 'field' && a.k !== 'threat') return; const inn = ss(0, .5, T) * (1 - ss(a.dur - .45, a.dur, T));
    for (const s of ['L', 'R']) { const m = M[s], g = G[s === 'L' ? 'R' : 'L']; if (s === skip) continue;
      if (a.k === 'field') { const on = a.q === 'B' || a.q[1] === s, row = a.q[0] === 'U' ? 1 : a.q[0] === 'L' ? -1 : 0, wig = on ? .55 * Math.max(0, Math.sin((T - .9) * 17)) * ss(.9, 1.1, T) * (1 - ss(2.3, 2.5, T)) : 0; g.put(vs, 10, V(m * 19, 3 + row * 9.5 - (1 - inn) * 34, 44), V(m * .12, -1, .42), V(0, .3, -1), { point: 1, wig }); }
      else if (a.s === s) { const j = ss(.45, .72, T) * (1 - ss(1.0, 1.5, T)); g.put(vs, 10, V(m * (24 - 13 * j), -1 - (1 - inn) * 34, 46 - 16 * j), V(m * .35, -.75, .8), V(-m * .35, .2, -1), { point: 0, curl: .05 }); } }
  }
  function ownView(t, dt) {
    const c = api.own; if (!c || !c.isConnected || !P) return; const T = act ? t - act.t0 : 99, x = c.getContext('2d'), k = Math.min(1, W / c.width, H / c.height), w = Math.floor(c.width * k), h = Math.floor(c.height * k), pr = R.getPixelRatio();
    const q = dt > .5 ? 1 : Math.min(1, dt * 7); look[0] += ((st.L.x + st.R.x) / 2 - look[0]) * q; look[1] += (face.gy - look[1]) * q;
    vcam.aspect = c.width / c.height; vcam.fov = 2 * Math.atan(.76 / vcam.aspect) * 180 / Math.PI; vcam.updateProjectionMatrix(); const az = cl(look[0], -1, 1) * .31, el = cl(look[1], -1, 1) * .17; vcam.position.set(0, 0, 0); vcam.lookAt(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const draw = alpha => { R.render(vs, vcam); x.globalAlpha = alpha; x.drawImage(canvas, 0, H - h, w, h, 0, 0, c.width, c.height); x.globalAlpha = 1; };
    R.setViewport(0, 0, w / pr, h / pr); R.setScissor(0, 0, w / pr, h / pr); R.setScissorTest(true); ownHands(T); draw(1);
    // Extinction: with both sides together, one hand does not reach him. It fades, although that part of the field works.
    const gone = act && act.k === 'field' && act.q === 'B' && act.ans.length === 1 && act.hits === 2 ? other(act.ans[0]) : null; if (gone) { ownHands(T, gone); draw(.88 * ss(.5, .9, T) * (1 - ss(2.7, 3.1, T))); }
    R.setScissorTest(false); R.setViewport(0, 0, W / pr, H / pr); G.L.hide(); G.R.hide(); x.imageSmoothingEnabled = true; x.drawImage(lossMap(), 0, 0, c.width, c.height);
  }

  let W = 0, H = 0; function size() { const d = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; if (W !== w * d || H !== h * d) { W = w * d; H = h * d; R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; } return true; }
  function frame(t, dt, dry) {
    if (!alive || !P && !api.idle || !size()) return; clock = t; if (act && t - act.t0 > act.dur) { const a = act; act = null; a.done && a.done(); }
    camera(dt); drawFace(t, dt); if (!dry) ownView(t, dt); head.G.rotation.y = face.turn; let info = null; if (mode === 'body') { info = drawBody(t, dt); room.tick(t); } hands(t, info || {});
    for (const s of ['L', 'R']) { if (mode === 'face') { const [l, h] = F.lids(head, s); F.eyeM[s].u.shade.value.set(l, h, 0, 0); } else F.eyeM[s].u.shade.value.set(-99, 99, 0, 0); }
    if (dry) return; R.render(mode === 'face' ? fs : bs, cam); if (fade) { fade = Math.max(0, fade - dt * 4); canvas.style.opacity = 1 - fade * .9; } }
  { let on = null; canvas.addEventListener('pointerdown', e => { on = [e.clientX, e.clientY, ...orbit]; }); addEventListener('pointerup', () => { on = null; }); addEventListener('pointercancel', () => { on = null; }); canvas.addEventListener('pointermove', e => { if (!on || !e.buttons) return; orbit[0] = cl(on[2] - (e.clientX - on[0]) * .007, -1.1, 1.1); if (e.pointerType === 'mouse') orbit[1] = cl(on[3] + (e.clientY - on[1]) * .005, -.4, .7); }); canvas.addEventListener('dblclick', () => { orbit = [0, 0]; }); }
  const api = { load, patient, frame, view, idle: true, mouth: null, own: null, get act() { return act; }, get clock() { return clock; }, get alive() { return alive; },
    run(k, ...x) { const a = ACT[k](...x); a.k = k; a.t0 = clock; G.last = null; if (!a.view) a.view = 'face'; view(a.view, a.view === 'upper' || a.view === 'legs' ? null : a.s); if (a.lids && !f.loc) a.lids = 0; act = a; return a; }, stop() { act = null; } };
  return api;
}
