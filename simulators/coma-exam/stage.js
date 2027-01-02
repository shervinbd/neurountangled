// The examination room. One WebGL canvas shows either the face close up or the patient in bed, with the examiner's gloved hands.
// The patient, room and hands come from the NIHSS simulator (face3d.js, body3d.js, stage.js). Every movement is worked out from the
// findings in logic.js, so the same action looks different in each patient.
// Units: the bed scene is in decimetres, the face scene in centimetres. +x is the patient's left.
function Stage(canvas, onLost) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => Math.max(a, Math.min(b, v)), ss = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * v * (v * (6 * v - 15) + 10); };
  const nz = (t, q) => Math.sin(t * 2.1 + q) + Math.sin(t * 3.7 + q * 2.3) * .6 + Math.sin(t * 5.9 + q * 1.7) * .35, M = { L: 1, R: -1 }, other = s => s === 'L' ? 'R' : 'L';
  const R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  R.outputEncoding = THREE.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = .82;
  const small = Math.min(innerWidth, innerHeight) < 700, ms = small ? 1024 : 2048;
  const env = (() => { const s = new THREE.Scene(); s.background = new THREE.Color(.42, .44, .46); for (const [x, y, z, w, h, b] of [[-7, 6, 7, 5, 5, 9], [8, 3, 5, 3, 6, 2.5], [0, 9, -2, 8, 4, 2], [0, -8, 0, 14, 14, .25]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(b, b, b * .98), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); } const g = new THREE.PMREMGenerator(R), t = g.fromScene(s, .03).texture; g.dispose(); return t; })();
  const lamp = (s, c, i, p, box) => { const l = new THREE.DirectionalLight(c, i); l.position.set(...p); if (box) { l.castShadow = true; l.shadow.mapSize.set(ms, ms); Object.assign(l.shadow.camera, box.cam); l.shadow.bias = box.bias; l.shadow.normalBias = box.nb; l.shadow.radius = box.r; } s.add(l); };
  const fs = new THREE.Scene(), bs = new THREE.Scene(); fs.environment = bs.environment = env;
  lamp(fs, 0xfff1e2, 1.55, [-24, 30, 40], { cam: { left: -19, right: 19, top: 19, bottom: -20, near: 10, far: 90 }, bias: -.0006, nb: .06, r: 5 }); lamp(fs, 0xe8eefc, .42, [32, 4, 26]); lamp(fs, 0xffffff, .35, [16, 22, -26]);
  lamp(bs, 0xfff1e2, 1.35, [-10, 21, 11], { cam: { left: -11, right: 11, top: 12, bottom: -12, near: 5, far: 50 }, bias: -.0008, nb: .03, r: 4 }); lamp(bs, 0xdfeaff, .5, [10, 6, 14]);
  const cam = new THREE.PerspectiveCamera(20, 1, 1, 400);
  let TX, F, B, head, G = {}, P = null, f = {}, act = null, clock = 0, mode = 'face', want = null, cur = null, orbit = [0, 0], fade = 0, alive = false;
  const face = { lid: { L: 0, R: 0 }, turn: 0, nod: 0, awake: -99 };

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
    // heart, breathing and rate. The breathing trace is the patient's own.
    let last = -1, phase = 0, was = 0; room.tick = t => { const k = Math.floor(t * 12); if (k === last) return; last = k; const v = f.vit || {}, hz = (v.hr || 74) / 60; phase += Math.min(.5, Math.max(0, t - was)) * hz; was = t; x.fillStyle = '#04090b'; x.fillRect(0, 0, 256, 180); const beat = u => Math.exp(-((u - .4) ** 2) / .0006) - .25 * Math.exp(-((u - .44) ** 2) / .0008) + .22 * Math.exp(-((u - .66) ** 2) / .004), line = (y, a, col, fn) => { x.strokeStyle = col; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 166; i += 2) x.lineTo(8 + i, y - a * fn(i)); x.stroke(); }, num = (s, y, c, z) => { x.font = `600 ${z}px sans-serif`; x.fillStyle = c; x.textAlign = 'right'; x.fillText(s, 248, y); };
      line(56, 32, '#5fe08a', i => beat(((phase - (166 - i) / 60 * hz) % 1 + 1) % 1)); line(164, 40, '#f2d458', i => { const q = t - (166 - i) / 12; return q < 0 ? 0 : vol(q); }); num(v.hr, 52, '#5fe08a', 38); num(v.bp, 94, '#ffffff', 24); num(v.o2 + '%', 134, '#58c7f2', 30); num('Resp', 166, '#f2d458', 17); st.needsUpdate = true; };
  }

  /* ---------- the examiner's hands: the arm of the body model, gloved ---------- */
  function Glove(D, s) {
    const b = BodyModel(D, { make: () => ({ G: new THREE.Group() }) }, TX), W = new THREE.Group(), mesh = b.G.children[1], g = mesh.geometry, p = g.attributes.position, r = g.attributes.r, k = M[s], ix = g.index.array, out = [], at = n => V(...D.bones.find(q => q[0] === n)[2]), hp = at('hand' + s), e0 = at('fore' + s), fd = hp.clone().sub(e0).normalize();
    for (let i = 0; i < ix.length; i += 3) { let ok = true; for (let j = 0; j < 3; j++) { const q = ix[i + j]; if (r.getX(q) < .6 || p.getX(q) * k < 0 || (p.getX(q) - e0.x) * fd.x + (p.getY(q) - e0.y) * fd.y + (p.getZ(q) - e0.z) * fd.z < .2) ok = false; } if (ok) out.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(out); b.gown.visible = false; b.G.children.forEach(o => { if (o.type === 'Group') o.visible = false; });
    b.bone.root.children.forEach(o => { if (o.isMesh) o.visible = false; });
    const slv = clothMat({ color: new THREE.Color(.10, .17, .165) }, TX, .42, .6), sg = new THREE.CylinderGeometry(.95, .74, 1, 28, 1, true); sg.translate(0, .5, 0); const upper = new THREE.Mesh(sg, slv), elbow = new THREE.Mesh(new THREE.SphereGeometry(.742, 28, 20), slv); upper.castShadow = elbow.castShadow = true; W.add(upper, elbow);
    const mat = new THREE.MeshPhysicalMaterial({ skinning: true, roughness: .40, clearcoat: .15, clearcoatRoughness: .45, envMapIntensity: .55, side: THREE.DoubleSide }); mat.onBeforeCompile = q => { q.uniforms.folds = { value: TX.folds }; q.uniforms.hp = { value: hp }; q.uniforms.fd = { value: fd }; q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ,vC,vCN;uniform vec3 hp,fd;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=vC=position;vCN=normal;float cq=dot(position-hp,fd);transformed+=objectNormal*(cq<-.62?.17:cq<-.34?.05:.012);'); q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ;uniform vec3 hp,fd;\n' + FOLD).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normal-normalMatrix*(cq<-.62?fd1*.55+fd2*.2:fd1*.20+fd2*.16));').replace('#include <map_fragment>', '#include <map_fragment>\nfloat cq=dot(vQ-hp,fd);vec3 fd1,fd2;float fh,fh2;foldAt(vQ*vec3(.62,.62,.62),fd1,fh);foldAt(vQ*1.9+.2,fd2,fh2);vec3 gl=vec3(.050,.105,.235)*(.80+.40*fh),sl=vec3(.10,.17,.165)*(.75+.5*fh);diffuseColor.rgb=cq<-.62?sl:cq<-.52?gl*.75:gl;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(dot(vQ-hp,fd)<-.62)roughnessFactor=.95;'); };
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

  /* ---------- things the examiner holds, all in the face scene ---------- */
  const kit = {};
  /* ---------- breathing tube ---------- */
  function Tube() {
    const g = new THREE.Group(), clear = new THREE.MeshPhysicalMaterial({ color: 0xe8f1f4, roughness: .15, transparent: true, opacity: .62, clearcoat: 1, envMapIntensity: .9 }), blue = new THREE.MeshStandardMaterial({ color: 0x2f7fb8, roughness: .5 }), white = new THREE.MeshStandardMaterial({ color: 0xf1f0ea, roughness: .95, side: THREE.DoubleSide });
    const c = new THREE.CatmullRomCurve3([V(.4, -3.9, 7), V(.5, -4.0, 10.6), V(.9, -4.6, 13.2), V(2.4, -7.4, 15.6), V(4.6, -12, 16.4), V(7.5, -19, 15)]), t = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .47, 20), clear), line = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c.points.map(p => p.clone().add(V(-.3, .33, .14)))), 60, .05, 6), blue), cp = new THREE.Mesh(new THREE.CylinderGeometry(.75, .66, 1.7, 24), blue); cp.position.set(4.5, -11.6, 16.4); cp.rotation.z = .42; g.add(t, line, cp);
    const pts = [V(-7.3, -2.2, 1.5), V(-6.2, -2.7, 5.4), V(-4.5, -3.0, 8.35), V(-2.4, -2.75, 10.35), V(0, -2.55, 11.35), V(2.4, -2.75, 10.35), V(4.5, -3.0, 8.35), V(6.2, -2.7, 5.4), V(7.3, -2.2, 1.5)], q = new THREE.CatmullRomCurve3(pts), n = 80, P = [], X = []; for (let i = 0; i <= n; i++) { const p = q.getPoint(i / n), d = V(p.x, 0, p.z).normalize().multiplyScalar(.16); P.push(p.x + d.x, p.y + .48, p.z + d.z, p.x + d.x, p.y - .42, p.z + d.z); if (i < n) X.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); sg.setIndex(X); sg.computeVertexNormals(); const st = new THREE.Mesh(sg, white); st.castShadow = true; g.add(st); g.visible = false; return g;
  }
  function props() {
    const m = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .45, envMapIntensity: .7, ...o }), clear = new THREE.MeshPhysicalMaterial({ color: 0xe6f2f6, transparent: true, opacity: .42, roughness: .12, clearcoat: 1 }), cyl = (a, b, h, y, mt) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 28), mt); g.position.y = y; return g; };
    // each one is built along +y with its working end at the origin
    kit.pen = new THREE.Group(); kit.pen.add(cyl(.42, .34, 1.1, .55, m(0x9aa4aa, { metalness: .7, roughness: .3 })), cyl(.46, .46, 8, 5.1, m(0x1d2b36))); const bulb = new THREE.Mesh(new THREE.CircleGeometry(.3, 24), new THREE.MeshBasicMaterial({ color: 0xfffbe8 })); bulb.rotation.x = Math.PI / 2; bulb.position.y = -.01; kit.pen.add(bulb);
    kit.lamp = new THREE.SpotLight(0xfff6dc, 0, 30, .24, .8, 1); fs.add(kit.lamp, kit.lamp.target);
    kit.swab = new THREE.Group(); { const c = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 16), m(0xf6f5f0, { roughness: 1 })); c.scale.y = 1.8; c.position.y = .3; kit.swab.add(c, cyl(.055, .055, 8, 4.5, m(0xe4d3b0))); }
    kit.syr = new THREE.Group(); kit.syr.add(cyl(.22, .1, 2.4, 1.2, m(0xb9dcea, { transparent: true, opacity: .75 })), cyl(1.15, 1.15, 7, 5.9, clear)); kit.water = cyl(1.02, 1.02, 1, 0, m(0x6fb9dc, { transparent: true, opacity: .72, roughness: .15 })); kit.plunger = new THREE.Group(); kit.plunger.add(cyl(1.05, 1.05, .5, 0, m(0x2a3238)), cyl(.3, .3, 7, 3.6, m(0xdfe6ea)), cyl(1.1, 1.1, .25, 7.1, m(0xdfe6ea))); kit.syr.add(kit.water, kit.plunger);
    kit.stream = new THREE.Mesh(new THREE.CylinderGeometry(.12, .16, 1, 12), m(0x9fd4ee, { transparent: true, opacity: .7, roughness: .1 }));
    kit.cath = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.4, -3.9, 7), V(.5, -4.0, 10.6), V(.9, -4.6, 13.2), V(2.4, -7.4, 15.6), V(4.6, -12, 16.4), V(6.4, -16, 17.4), V(9, -21, 19)]), 50, .19, 14), clear.clone()); kit.cath.material.opacity = .8; kit.cath.material.color.set(0xbfe0ea);
    for (const k of ['pen', 'swab', 'syr', 'stream', 'cath']) { kit[k].visible = false; kit[k].traverse(o => { o.castShadow = o.isMesh; }); fs.add(kit[k]); }
  }
  const aim = (o, p, back) => { o.visible = true; o.position.copy(p); o.quaternion.setFromUnitVectors(V(0, 1, 0), back.clone().normalize()); };

  /* ---------- loading ---------- */
  async function load(onp) {
    const get = async (u, w) => { const r = await fetch(u + '?v=261226p'); if (!r.ok) throw Error(u); const n = { 'face.json': 1927851, 'body.json': 641044, 'brain.json': 1849117, 'look.json': 309036 }[u], rd = r.body.getReader(), ch = []; let a = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); a += value.length; onp(w, Math.min(1, a / n)); } return JSON.parse(await new Blob(ch).text()); }, tex = u => new Promise((r, j) => new THREE.TextureLoader().load(u + '?v=261226p', r, undefined, j));
    const [fd, bd, br, lk, skin, body, folds, pores, h0, h1, b0] = await Promise.all([get('face.json', 0), get('body.json', 1), get('brain.json', 2), get('look.json', 3), ...['skin.jpg', 'bodyskin.jpg', 'cloth.webp', 'pores.webp', 'hair-short02.webp', 'hair-short04.webp', 'eyebrow012.webp'].map(tex)]); await new Promise(r => setTimeout(r, 30));
    skin.encoding = body.encoding = THREE.sRGBEncoding; folds.wrapS = folds.wrapT = pores.wrapS = pores.wrapT = THREE.RepeatWrapping; for (const q of [skin, body, folds, pores, h0, h1, b0]) q.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy());
    F = FaceModel(fd, lk, { skin, pores, hair: [['short02', h0], ['short04', h1]], brow: [['eyebrow012', b0]] }); head = F.make(true); fs.add(head.G); fs.background = backdrop(); B = BodyModel(bd, F, TX = { body, pores, folds }); bs.add(B.G, B.bed); room(); props(); B.bone.root.children.forEach(o => { if (o.isMesh) o.material.color.setRGB(.33, .42, .47); });
    for (const o of F.inst) { o.tube = Tube(); o.G.add(o.tube); }
    G = { L: Glove(bd, 'L'), R: Glove(bd, 'R'), lm: fd.lm, eye: { L: V(...fd.eye.L), R: V(...fd.eye.R) } }; api.brain = Brain(br, R); alive = true;
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; onLost && onLost(); });

  /* ---------- who is lying there ---------- */
  const TINT = [[.60, .565, .545], [.40, .335, .29], [.52, .47, .425], [.19, .155, .135]], GOWN = [[.36, .53, .60], [.62, .60, .52]];
  function patient(findings, look) {
    f = findings; P = look || { skin: 0, hair: 0, gown: 0 }; act = null; face.awake = -99; pupil.L = f.pup.L[0]; pupil.R = f.pup.R[0]; for (const s of ['L', 'R']) face.lid[s] = f.wake === 'open' ? 1 : 0;
    for (const o of F.inst) { o.E.skin.material.color.setRGB(...TINT[P.skin]); o.tube.visible = !!f.tube; } B.skin.color.setRGB(...TINT[P.skin]); B.cloth.color.setRGB(...GOWN[P.gown]);
    F.person({ cut: P.cut || 0, brow: P.soft ? .62 : 1, hair: P.hair === 2 ? [.115, .11, .105] : P.skin > 1 ? [.0065, .0055, .005] : [.020, .0125, .0085], gray: P.hair === 2 ? 1 : 0, beard: P.soft ? 0 : P.skin === 3 ? .9 : .75, iris: P.skin ? [.060, .030, .015] : [.070, .062, .042], relief: P.hair === 2 ? 1.25 : 1, matte: [0, .03, .02, .10][P.skin] });
  }
  const vol = t => f.breath ? Coma.BREATH[f.breath].at(Math.max(0, t)) : 0;

  /* ---------- eyes ---------- */
  const st = { L: { x: 0, y: 0 }, R: { x: 0, y: 0 } }, pupil = { L: 3.5, R: 3.5 }, bump = (a, b, c, d, T) => ss(a, b, T) * (1 - ss(c, d, T));
  // Push both eyes: h -1 to 1 (+ is the patient's left), v -1 to 1 (+ is up). Each eye follows as far as its muscles and nerves allow.
  function push(o, h, v) { for (const s of ['L', 'R']) { const g = f.move[s]; o[s].x += h * (h > 0 ? g.l : g.r); o[s].y += v * (v > 0 ? g.u : g.d); } }
  function eyes(t, T, k, a) {
    const o = { L: { x: f.rest.L[0], y: f.rest.L[1] }, R: { x: f.rest.R[0], y: f.rest.R[1] } }, test = k === 'turn' || k === 'cold' || k === 'nod' || k === 'cmd' || k === 'gaze';
    if (f.spont === 'rove' && !test) push(o, .62 * Math.sin(t * .62) + .1 * Math.sin(t * 1.4), 0);
    if (f.spont === 'bob' && !test) { const c = t % 3.4, y = c < .16 ? c / .16 : c < .7 ? 1 : c < 2.6 ? 1 - ss(.7, 2.6, c) : 0; o.L.y -= .85 * y; o.R.y -= .85 * y; }
    if (f.spont === 'fix' && f.look && !k) { const c = Math.floor(t / 2.7), h = [0, .35, 0, -.3, .1][c % 5]; push(o, h, [0, .1, 0, 0, -.1][c % 5]); }
    if (k === 'turn') push(o, -face.turn / .52, 0);
    if (k === 'nod') push(o, 0, face.nod / .34);
    if (k === 'cold') { const m = M[a.s], e = bump(2.6, 5.6, a.dur - 1.2, a.dur - .3, T); if (f.look) { const c = (t * 1.9) % 1, q = c < .8 ? c / .8 : 1 - (c - .8) / .2; push(o, m * e * (.12 + .42 * q), 0); } else push(o, m * e * .95, 0); }
    if (k === 'gaze' && f.look) push(o, .8 * bump(1.4, 1.54, 2.7, 2.8, T) - .8 * bump(2.8, 3, 4.4, 4.54, T), 0);
    if (k === 'cmd' && (f.aware || f.look)) push(o, 0, .95 * bump(3.1, 3.24, 5, 5.12, T)); if (k === 'name' && f.aware) push(o, 0, .5 * bump(1, 1.12, 3, 3.12, T));
    if (f.look && k !== 'light' && k !== 'cornea') { const n = Math.floor(t * 1.3); push(o, (hash(n) - .5) * .045, (hash(n + 9) - .5) * .04); }
    for (const s of ['L', 'R']) st[s] = { x: cl(o[s].x, -1.05, 1.05), y: cl(o[s].y, -1, 1) };
  }

  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const lidCurve = q => q < 0 || q > .34 ? 0 : q < .075 ? ss(0, .075, q) : q < .11 ? 1 : 1 - ss(.11, .34, q);
  function blinkAt(t) { const n = Math.floor(t / 3.6), a = n * 3.6 + .3 + hash(n) * 2.6; return Math.max(lidCurve(t - a), hash(n + 50) > .75 ? lidCurve(t - a - .42) : 0); }

  /* ---------- pose of the face ---------- */
  const LIFT = new Set(['lids', 'light', 'turn', 'nod', 'cold', 'cornea']);
  function drawFace(t, dt) {
    const T = act ? t - act.t0 : 99, k = act ? act.k : '', a = act || {}, shutNow = f.wake !== 'open'; let blink = !shutNow && !LIFT.has(k) && k !== 'cmd' ? blinkAt(t) : 0, wince = 0, cough = 0;
    if (f.wake === 'voice' && k === 'name' && T > 1.2) face.awake = act.t0 + 6.5; if ((f.wake === 'voice' || f.wake === 'pain') && a.pain && T > a.at + .4) face.awake = act.t0 + a.at + 3.2;
    const lift = LIFT.has(k) ? bump(0, .5, a.dur - .5, a.dur, T) : 0, own = shutNow ? (t < face.awake ? .7 : 0) : 1;
    face.turn = k === 'turn' ? .52 * (bump(1.0, 1.7, 3.0, 3.9, T) * -1 + (ss(3.0, 3.9, T)) * (1 - ss(5.2, 6, T))) : 0; face.nod = k === 'nod' ? .34 * (-bump(1.0, 1.7, 3.0, 3.9, T) + ss(3.0, 3.9, T) * (1 - ss(5.2, 6, T))) : 0;
    if (a.pain) wince = .95 * bump(a.at + .12, a.at + .5, a.at + 1.7, a.at + 3.1, T) * (1 + .05 * nz(T * 3, 1)); const gr = Coma.grimace(f); if (gr === 'none' || f.aware) wince = 0;
    if (k === 'cough' && (f.look || f.tube) && f.cough) for (const c of [2.0, 2.6]) cough = Math.max(cough, bump(c, c + .1, c + .16, c + .42, T));
    if (k === 'cmd' && (f.aware || f.look)) for (const c of [1.4, 2.1]) blink = Math.max(blink, lidCurve(T - c));
    eyes(t, T, k, a);
    // pupils: the light reaches both, each narrows as well as its own nerve allows
    const lit = k === 'light' ? bump(1.3, 1.35, a.dur - 1.1, a.dur - 1, T) : 0; for (const s of ['L', 'R']) { const p = f.pup[s], goal = lit > .5 ? Coma.lit(f, a.s)[s] : p[0], sp = lit > .5 ? (T < 1.55 ? 0 : p[1] > .6 ? 4.6 : 1.3) : 1.5; pupil[s] += (goal - pupil[s]) * Math.min(1, dt * sp); if (dt > .5) pupil[s] = goal; }
    const w = {}, o = { w, eye: {}, tongue: [0, 0], palate: [0, 0, 0], wr: [0, 0], fo: [0, 0] };
    for (const s of ['L', 'R']) {
      const lo = f.face[s], i = s === 'L' ? 0 : 1, y = st[s].y, base = Math.max(own * (1 - .72 * f.ptosis[s]), lift * .97); face.lid[s] += (base - face.lid[s]) * Math.min(1, dt * (base > face.lid[s] ? 9 : shutNow ? 2.6 : 8)); if (dt > .5) face.lid[s] = base;
      let clo = blink; if (k === 'cornea' && f.v5[a.s] && f.v7[s]) for (const c of [1.75, 2.15]) clo = Math.max(clo, lidCurve(T - c - (s === a.s ? 0 : .012))); if (cough) clo = Math.max(clo, cough * .8 * own);
      const op = face.lid[s] * (1 - clo), wi = wince * (1 - lo * .95);
      w['eyeBlink' + s] = cl(1 - op, 0, 1); w['eyeWide' + s] = .35 * op + .25 * lift * op + cl(y, 0, 1) * .35 * op; w['eyeLookDown' + s] = cl(-y, 0, 1) * .7 * op * (1 - .75 * lift); w['eyeLookUp' + s] = cl(y, 0, 1) * op; w['browOuterUp' + s] = w['browInnerUp' + s] = lift * .25;
      w['browDown' + s] = .85 * wi + .3 * cough; w['eyeSquint' + s] = wi * .8 + (clo && LIFT.has(k) ? .5 * clo : 0); w['cheekSquint' + s] = wi * .7 + (clo && LIFT.has(k) ? .3 * clo : 0); w['noseSneer' + s] = wi * .8; w['mouthUpperUp' + s] = wi * .5; w['mouthLowerDown' + s] = wi * .3 + .08 * lo; w['mouthStretch' + s] = wi * .6; w['mouthFrown' + s] = .45 * lo; o.fo[i] = (.45 + .4 * wi) * (1 - lo * .8);
      o.eye[s] = { x: st[s].x * .56 - M[s] * .03 * clo, y: y * (y > 0 ? .31 : .42) - .05 * clo, p: pupil[s] * .0338 };
    }
    const d = f.face.L - f.face.R; w[d > 0 ? 'mouthRight' : 'mouthLeft'] = Math.abs(d) * (.08 + .34 * wince); const say = k === 'name' && !f.tube && f.verbal > 2 && (f.wake === 'voice' || f.look) ? bump(1.7, 1.95, 3.3, 3.7, T) : 0, talk = say * cl(.45 + .5 * Math.sin(T * 15.5) * Math.sin(T * 5.1 + 1) + .15 * nz(T * 2.2, 2), 0, 1); if (say) { w.mouthFunnel = say * .3 * cl(Math.sin(T * 9.7), 0, 1); w.mouthPucker = say * .25 * cl(Math.sin(T * 7.3 + 2), 0, 1); }
    w.jawOpen = cl((f.wake === 'none' || f.wake === 'pain' ? .10 : 0) + .035 * vol(t) + wince * .12 + cough * .5 + (f.tube ? .28 : 0) + talk * .24, 0, 1);
    const moan = !f.tube && f.verbal > 1 && (a.pain && T > a.at ? bump(a.at + .35, a.at + .6, a.at + 1.2, a.at + 1.7, T) : k === 'name' && f.verbal === 2 && f.wake === 'voice' ? bump(1.8, 2.05, 2.8, 3.3, T) : 0); if (moan) { w.jawOpen = cl(w.jawOpen + (f.verbal > 2 ? .08 : .16) * moan, 0, 1); w.mouthFunnel = .35 * moan; } // a groan or a word
    F.set(o); face.cough = cough;
  }

  /* ---------- pose of the body ---------- */
  function drawBody(t) {
    const T = act ? t - act.t0 : 99, k = act ? act.k : '', a = act || {}, br = vol(t); const jolt = a.pain && !f.aware && Math.max(f.arm.L, f.arm.R) > 1 ? bump(a.at + .1, a.at + .5, a.at + 1.9, a.at + 3.2, T) : 0, hi = Math.max(f.arm.L, f.arm.R), away = a.s === 'L' ? -1 : 1;
    B.trunk({ breath: br * .75 + (face.cough || 0) * .7 + (hi > 3 ? 1.2 : .5) * jolt, turn: hi > 3 ? away * .16 * jolt + .02 * nz(t * 1.6, 4) * jolt : 0, nod: hi === 2 ? -.13 * jolt : hi > 3 ? .06 * jolt : 0 }); B.air.value = br + (face.cough || 0) * .8;
    const eOf = s => { if (!a.pain || a.k === 'nail' && s !== a.s) return 0; /* one nail tests one arm */ const A = f.arm[s], lag = hash(A * 7 + (s === 'L' ? 1 : 2)) * .16, q = A > 3 ? bump(a.at + .12 + lag, a.at + (A >= 5 ? .95 : .52) + lag, a.at + 2.3, a.at + 3.7, T) : bump(a.at + .25 + lag, a.at + 1.7 + lag, a.at + 2.7, a.at + 4.6, T); return q * (1 + (A === 2 || A === 3 ? .018 * Math.sin(T * 47 + lag * 40) + .012 * nz(T * 3, lag * 9) : A === 4 ? .05 * Math.sin((T - a.at) * 9) * Math.exp(-(T - a.at) * 1.4) : .02 * nz(T * 1.7, 3))); };
    for (const s of ['L', 'R']) {
      const e = eOf(s), m = M[s], u = other(s), A = f.arm[s], S = B.at('arm' + s), o = { to: V(m * 3.15, .42, 1), pole: V(m, .1, -.5), palm: V(-m * .25, -1, 0), curl: .34, wrist: 0 }, mix = (to, pole, palm, curl, wrist, q) => { o.to.lerp(to, q); o.pole.lerp(pole, q); o.palm.lerp(palm, q); o.curl += (curl - o.curl) * q; o.wrist += (wrist - o.wrist) * q; };
      if (f.look && !k) { const q = .5 + .5 * Math.sin(t * .5 + m); if (s === 'R') mix(V(m * 1.3, 2.3, -.4), V(m, -.2, .2), V(-m * .3, -1, -.3), .4, 0, ss(.75, 1, q)); }
      if (k === 'fist' && f.look) { const q = bump(.9, 1.5, 3.4, 4.2, T); mix(V(m * 2.7, 2.3, .6), V(m, -.6, .1), V(-m * .9, 0, .3), .3, 0, q); o.curl += 1.0 * bump(1.5, 1.8, 3.2, 3.5, T); }
      if (A === 3) { const q = .22 + .78 * e; mix(B.at('chest').add(V(m * 1.15, 1.75, .5)), V(m * 1, -.75, .25), V(-m * .25, -.75, -.6), 1.35, .95, q); o.to.y += 3.4 * q * (1 - q); o.to.x += m * 1.5 * q * (1 - q); }
      if (A === 2) { const q = .35 + .65 * e; mix(V(m * 2.75, .75, 1.75), V(m * .9, .25, -.5), V(m * 1, .15, .1), 1.05, .75, q); }
      if (A === 4) mix(a.k === 'nail' && a.s === s ? V(m * 2.5, 1.9, -1.3) : V(m * 2.75, 1.5, -.7), V(m, -.2, -.4), V(-m * .4, -1, .1), .75, 0, e);
      if (A >= 5 && a.pain) { // reach for the examiner's hand
        if (a.k === 'trap') mix(B.at('arm' + a.s).lerp(B.at('neck'), .45).add(V(f.arm[u] >= 5 ? m * .35 : 0, s === a.s ? .85 : 1.05, .65)), V(m, -.7, .5), V(-m * .2, -.8, -.6), .45, 0, e);
        else if (a.s === s) mix(V(m * 2.5, 1.9, -1.3), V(m, -.2, -.4), V(-m * .4, -1, .1), .75, 0, e);
        else { const q = Math.sin(e * Math.PI) * .9; mix(V(-m * 1.5, 3.15, -.55), V(m * .7, .8, .25), V(-m * .3, -1, -.1), .5, 0, e); o.to.y += q; } }
      o.to.y += .035 * br; B.arm(s, o);
      const post = A === 2 || A === 3 ? (A === 2 ? .35 : .22) + (A === 2 ? .65 : .78) * e : 0, lax = A === 1 ? .5 : f.weak[s] ? .35 * (1 - post) : .08, wd = A >= 4 && !f.look && !f.weak[s] ? .3 * e : 0;
      B.leg(s, { up: -.085 + wd * .5, knee: wd, out: 0, roll: lax * (1 - post) - .22 * post, drop: .10 + .12 * (A === 1 ? 1 : 0) + .42 * post });
    }
    B.G.updateMatrixWorld(true); F.uni.fW.value.set(0, 0);
  }

  /* ---------- the examiner ---------- */
  function hands(t) {
    const T = act ? t - act.t0 : 99, k = act ? act.k : '', a = act || {}; G.L.hide(); G.R.hide(); for (const n of ['pen', 'swab', 'syr', 'stream', 'cath']) kit[n].visible = false; kit.lamp.intensity = 0; if (!act || T > a.dur) return;
    const inn = bump(0, .75, a.dur - .7, a.dur, T), sway = V(nz(T * .9, 1), nz(T * .8, 5), nz(T * .7, 9)).multiplyScalar(.035);
    if (mode === 'face') {
      const m = M[a.s] || 1, rot = new THREE.Euler(face.nod, face.turn, 0), at = v => v.applyEuler(rot);
      if (k === 'light') { const on = T > 1.25 && T < a.dur - 1, e = G.eye[a.s], p = V(e.x + m * (1.2 + (1 - ss(.2, 1.25, T)) * 9 + ss(a.dur - 1, a.dur, T) * 12), e.y - 2.6, e.z + 8.5), d = V(e.x, e.y, e.z).sub(p).normalize(), back = d.clone().negate(); aim(kit.pen, p, back); kit.lamp.position.copy(p); kit.lamp.target.position.copy(e); kit.lamp.intensity = on ? 3.2 : 0; G.R.put(fs, 10, p.clone().addScaledVector(back, 3.2).add(V(0, .3, .4)), V(m * .55, -1, .7), V(-m * .4, .2, -1), { point: 1, curl: .8 }); }
      if (k === 'cornea') { const e = G.eye[a.s], tch = bump(1.35, 1.7, 2.0, 2.5, T), p = V(e.x + m * (.62 + (1 - inn) * 8), e.y - .12, e.z + 1.5 + (1 - tch) * 3.2), back = V(m * 1, -.25, .75); aim(kit.swab, p, back); G.R.put(fs, 10, p.clone().addScaledVector(back.clone().normalize(), 6.6), V(m * 1, -.7, .5), V(-m * .3, .2, -1), { point: 1, curl: .8 }); }
      if (k === 'cold') { const p = V(m * (8.4 + (1 - inn) * 12), 1.0, -.6), back = V(m * 1, .16, .36).normalize(), q = ss(1, 5.4, T), len = 5.8 * (1 - q) + .12; aim(kit.syr, p, back); kit.water.scale.y = len; kit.water.position.y = 2.5 + len / 2; kit.plunger.position.y = 2.75 + len; if (T > 1 && T < 5.4) { kit.stream.visible = true; kit.stream.position.set(m * 7.9, -.6 - .9, 0); kit.stream.scale.y = 3.2 + .3 * Math.sin(T * 23); kit.stream.rotation.z = -m * .10; } G.R.put(fs, 10, p.clone().addScaledVector(back, 9.6).add(V(0, -.9, 1.2)), V(m * 1, -.75, .5), V(0, -.1, -1), { point: 0, curl: .72 }); }
      if (k === 'turn' || k === 'nod') for (const s of ['L', 'R']) { const n = M[s]; G[s === 'L' ? 'R' : 'L'].put(fs, 10, at(V(n * (7.5 + (1 - inn) * 14), -3.4, 1.2)), at(V(n * .75, -1, .75)), at(V(-n, .05, -.12)), { point: 0, curl: .22 }); }
      if ((k === 'lids' || k === 'light' || k === 'cornea' || k === 'cold') && f.wake !== 'open') { const e = bump(.02, .5, a.dur - .5, a.dur, T), hold = (g, u) => { const x = u === 'R' ? -1 : 1; g.put(fs, 10, V(x * (3.5 + (1 - e) * 1.5), 5.75 + (1 - e) * 7, 9.0 + (1 - e) * 5), V(x * .75, 1, .55), V(-x * .1, .2, -1), { point: 1, curl: .9 }); }; if (e > .01) { if (k === 'lids') { hold(G.R, 'R'); hold(G.L, 'L'); } else hold(G.L, a.s); } } // a fingertip under the brow holds the lid
      if (k === 'cough') { const q = bump(.6, 1.7, a.dur - 1.3, a.dur - .5, T); if (!f.tube) return; kit.cath.visible = q > .01; kit.cath.position.set((1 - q) * 3, -(1 - q) * 7, (1 - q) * 2); G.R.put(fs, 10, V(5.4 + (1 - q) * 5, -13.6 - (1 - q) * 8, 17), V(.6, -1, .5), V(-.3, .3, -1), { point: 1, curl: .8 }); }
      return; }
    if (a.pain) { const m = M[a.s], j = bump(a.at - .3, a.at, a.at + 2.1, a.at + 2.6, T), out = V(m * (1 - inn) * 5, (1 - inn) * 2 + (1 - j) * .5, 0), g = G[a.s === 'L' ? 'R' : 'L'];
      if (k === 'trap') { if (!a.p) a.p = B.at('arm' + a.s).lerp(B.at('neck'), .5).add(V(0, .55, .1)); g.put(bs, 1, a.p.clone().add(out), V(m * 1, .75, -.05), V(-m * .2, -1, .1), { point: 0, curl: .35 + .6 * j }); }
      else { if (!a.p) a.p = B.at('fin2' + a.s).clone(); const p = (T < a.at + .2 ? a.p : B.at('fin2' + a.s).lerp(a.p, ss(a.at + .3, a.at + .9, T))); g.put(bs, 1, p.clone().add(V(m * .06, .16, .1)).add(out), V(m * .8, .55, 1), V(-m * .2, -.8, -.4), { point: 1 }); } }
  }

  /* ---------- actions ---------- */
  const ACT = {
    look: () => ({ view: 'whole', dur: 4 }), breathe: () => ({ view: 'chest', dur: 30 }), name: () => ({ view: 'face', dur: 5 }), cmd: () => ({ view: 'face', dur: 6 }), gaze: () => ({ view: 'face', dur: 5.6 }), fist: () => ({ view: 'upper', dur: 4.6 }),
    trap: s => ({ view: 'upper', s, dur: 6.6, at: 1.3, pain: 1 }), nail: s => ({ view: 'upper', s, dur: 6.6, at: 1.3, pain: 1 }), lids: () => ({ view: 'eyes', dur: 7 }), light: s => ({ view: 'eyes', s, dur: 5.4 }), turn: () => ({ view: 'faceW', dur: 6.8 }), nod: () => ({ view: 'faceW', dur: 6.8 }), cold: s => ({ view: 'faceE', s, dur: 14 }), cornea: s => ({ view: 'eyes', s, dur: 3.8 }), cough: () => ({ view: 'faceW', dur: 4.8 }), neck: () => ({ view: 'upper', dur: 3 }), ears: () => ({ view: 'faceE', dur: 3 })
  };
  const VIEW = { face: { s: 'f', w: 21, h: 26, c: [0, 1.4, 0] }, faceW: { s: 'f', w: 25, h: 26, c: [0, .4, 0] }, faceE: { s: 'f', w: 31, h: 20, c: [5.2, 1.6, 0] }, eyes: { s: 'f', w: 13.5, h: 8, c: [0, 3.6, 0] }, whole: { s: 'b', w: 11, h: 15.5, c: [0, 1.7, .9], az: .42, el: .62 }, upper: { s: 'b', w: 9.4, h: 10.4, c: [0, 2.9, -2.1], az: .08, el: .72 }, chest: { s: 'b', w: 8.6, h: 9, c: [0, 2.6, -1.4], az: .95, el: .26 } };
  function view(name, s) { const v = VIEW[name], k = s === 'R' ? -1 : 1; want = { ...v, c: [v.c[0] * k, v.c[1], v.c[2]], az: (v.az || 0) * k, name }; const m = v.s === 'f' ? 'face' : 'body'; if (m !== mode || !cur) { mode = m; cur = { ...want, c: [...want.c] }; fade = 1; orbit = [0, 0]; } }
  function camera(dt) {
    const q = Math.min(1, dt * 3.6); for (const k of ['w', 'h', 'az', 'el']) cur[k] = (cur[k] || 0) + ((want[k] || 0) - (cur[k] || 0)) * q; cur.c = cur.c.map((v, i) => v + (want.c[i] - v) * q); if (dt > .5) cur = { ...want, c: [...want.c] };
    const a = cam.aspect, h = Math.max(cur.h, cur.w / a), d = mode === 'face' ? 80 : 46; cam.fov = 2 * Math.atan(h / 2 / (mode === 'face' ? d - 8 : d)) * 180 / Math.PI; const az = cur.az + orbit[0], el = cl(cur.el + orbit[1], .06, 1.4), c = cur.c; if (mode === 'face') { const x = orbit[0] * .8, y = orbit[1] * .5; cam.position.set(c[0] + d * Math.sin(x), c[1] + d * Math.sin(y), d * Math.cos(x)); } else cam.position.set(c[0] + d * Math.cos(el) * Math.sin(az), c[1] + d * Math.sin(el), c[2] + d * Math.cos(el) * Math.cos(az)); cam.lookAt(...c); cam.updateProjectionMatrix(); }

  // On a slow phone the picture gets a little coarser instead of jerky: below about 28 frames a second for 45 frames, one step down.
  let sharp = 1, seen = 0, slow = 0, count = 0; const pace = now => { const gap = now - seen; seen = now; if (gap > 400) { slow = count = 0; return; } slow += gap; if (++count === 45) { if (slow / 45 > 36 && sharp > .5) { sharp *= .8; W = 0; } slow = count = 0; } };
  let W = 0, H = 0; function size() { const d = Math.max(.7, Math.min(devicePixelRatio || 1, 2) * sharp), w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return false; if (W !== w * d || H !== h * d) { W = w * d; H = h * d; R.setPixelRatio(d); R.setSize(w, h, false); cam.aspect = w / h; } return true; }
  function frame(t, dt) {
    if (!alive || !P || !size()) return; clock = t; pace(performance.now()); if (act && t - act.t0 > act.dur) { const a = act; act = null; a.done && a.done(); }
    camera(dt); drawFace(t, dt); { const v = mode === 'face' ? vol(t) : 0; head.G.rotation.set(face.nod - .006 * v, face.turn, 0); head.G.position.y = .05 * v; } if (mode === 'body') { drawBody(t); room.tick(t); } hands(t);
    for (const s of ['L', 'R']) { if (mode === 'face') { const [l, h] = F.lids(head, s); F.eyeM[s].u.shade.value.set(l, h, 0, 0); } else F.eyeM[s].u.shade.value.set(-99, 99, 0, 0); }
    api.brain.paint(); R.render(mode === 'face' ? fs : bs, cam); if (fade) { fade = Math.max(0, fade - dt * 4); canvas.style.opacity = 1 - fade * .9; } }
  { let on = null; canvas.addEventListener('pointerdown', e => { on = [e.clientX, e.clientY, ...orbit]; }); addEventListener('pointerup', () => { on = null; }); addEventListener('pointercancel', () => { on = null; }); canvas.addEventListener('pointermove', e => { if (!on || !e.buttons) return; orbit[0] = cl(on[2] - (e.clientX - on[0]) * .007, -1.1, 1.1); if (e.pointerType === 'mouse') orbit[1] = cl(on[3] + (e.clientY - on[1]) * .005, -.4, .7); }); canvas.addEventListener('dblclick', () => { orbit = [0, 0]; }); }
  const api = { load, patient, frame, view, vol, brain: null, get act() { return act; }, get clock() { return clock; }, get alive() { return alive; },
    run(k, s) { const a = ACT[k](s); a.k = k; a.t0 = clock; view(a.view, a.view === 'faceE' ? s : null); act = a; return a; }, stop() { act = null; } };
  return api;
}
