/* The arteries from the groin and the wrist to the brain, as a map that a wire can travel.
   Neck and brain: traced on one real healthy scan (arteries.json, the same tree as in CNS vasculopathies). Below the neck: drawn by hand here.
   Distances are in mm. x points to the patient's right, y to the front, z up. Blood runs along each edge from `from` to `to`. */

/* id: [name, what it feeds, speed of the wire in mm a second, height of the view in mm] */
export const ARTERIES = {
  aao: ['Ascending aorta', 'It leads down to the heart.', 60, 210],
  arch: ['Aortic arch', 'All arteries to the arms and the head start here.', 45, 190],
  dao: ['Descending aorta', 'It runs down behind the heart to the belly and the legs.', 130, 330],
  ilr: ['Right iliac and femoral artery', 'It feeds the right leg.', 90, 300],
  ill: ['Left iliac artery', 'It feeds the left leg.', 90, 300],
  bct: ['Brachiocephalic trunk', 'It splits into the arteries for the right arm and the right side of the head.', 40, 170],
  rcca: ['Right common carotid artery', 'It feeds the right side of the face and the brain.', 50, 160],
  lcca: ['Left common carotid artery', 'It feeds the left side of the face and the brain.', 50, 160],
  rsa: ['Right subclavian artery', 'It feeds the right arm and gives off the right vertebral artery.', 50, 170],
  lsa: ['Left subclavian artery', 'It feeds the left arm and gives off the left vertebral artery.', 50, 170],
  arm: ['Right arm arteries', 'Radial, brachial and axillary artery, from the wrist to the shoulder.', 120, 330],
  larm: ['Left arm arteries', 'They feed the left arm.', 90, 300],
  rva: ['Right vertebral artery', 'It climbs through the neck bones to the back of the brain.', 50, 150],
  lva: ['Left vertebral artery', 'It climbs through the neck bones to the back of the brain.', 50, 150],
  rica: ['Right internal carotid artery', 'It has no branches in the neck. It feeds the front of the brain on the right.', 38, 130],
  lica: ['Left internal carotid artery', 'It has no branches in the neck. It feeds the front of the brain on the left.', 38, 130],
  reca: ['Right external carotid artery', 'It feeds the face and the scalp, not the brain.', 38, 140],
  leca: ['Left external carotid artery', 'It feeds the face and the scalp, not the brain.', 38, 140],
  rm1: ['Right middle cerebral artery, M1', 'It feeds the deep nuclei and the side of the brain.', 14, 95],
  lm1: ['Left middle cerebral artery, M1', 'It feeds the deep nuclei and the side of the brain.', 14, 95],
  rm2s: ['Right M2, upper division', 'It feeds the frontal lobe, with the face and arm areas.', 14, 95],
  rm2i: ['Right M2, lower division', 'It feeds the temporal and parietal lobes.', 14, 95],
  lm2s: ['Left M2, upper division', 'It feeds the frontal lobe, with the face, arm and speech output areas.', 14, 95],
  lm2i: ['Left M2, lower division', 'It feeds the temporal and parietal lobes, with the area for understanding words.', 14, 95],
  ra: ['Right anterior cerebral artery', 'It feeds the inner side of the brain, with the leg area.', 14, 95],
  la: ['Left anterior cerebral artery', 'It feeds the inner side of the brain, with the leg area.', 14, 95],
  ba: ['Basilar artery', 'It feeds the brainstem and ends in the two posterior cerebral arteries.', 16, 100],
  rpca: ['Right posterior cerebral artery', 'It feeds the right occipital lobe and part of the thalamus.', 14, 95],
  lpca: ['Left posterior cerebral artery', 'It feeds the left occipital lobe and part of the thalamus.', 14, 95],
};
const SAME = { arch1: 'arch', arch2: 'arch', arch3: 'arch', bct1: 'bct', bct2: 'bct' };
export const about = id => ARTERIES[SAME[id] || id];

/* The ways the arch can branch */
export const ARCHES = {
  usual: ['Usual arch', 'Three branches: the brachiocephalic trunk, the left common carotid and the left subclavian. From the groin you meet them in the opposite order.'],
  shared: ['Shared trunk', 'The left common carotid starts from the brachiocephalic trunk. Many call it a “bovine” arch, although cattle have a different one.'],
  lva: ['Left vertebral from the arch', 'The left vertebral starts straight from the arch, between the left carotid and the left subclavian.'],
  arsa: ['Right subclavian comes last', 'The right subclavian starts beyond the left one and crosses behind the esophagus to the right arm.'],
};

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* A smooth line through points, one every 2 mm (Catmull-Rom) */
export function smooth(P, step = 2, next = null) {
  const out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || next || c, n = Math.max(1, Math.round(dist(b, c) / step));
    for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); }
  }
  return [...out, P.at(-1)];
}

export function build(json, arch = 'usual', thin = []) {
  const T = json.b.map(b => ({ p: Array.from({ length: b.t.length }, (_, k) => [b.p[3 * k] / 20, b.p[3 * k + 1] / 20, b.p[3 * k + 2] / 20]), r: b.r.map(x => x / 100), a: b.a }));
  const E = {}, N = {}, small = [], where = T.map(() => []); // where[b][k]: the edge and the distance of point k of traced branch b
  // parts: pieces of a line, each { p: points, r: radius or list, b: traced branch, k: its first point }
  const edge = (id, from, to, parts) => {
    const e = { id, from, to, name: about(id)[0], feeds: about(id)[1], v: about(id)[2], view: about(id)[3], p: [], r: [], d: [] };
    for (const s of parts) s.p.forEach((q, k) => {
      const r = Array.isArray(s.r) ? s.r[k] : s.r, last = e.p.at(-1), g = last ? dist(last, q) : 0;
      if (!last || g > .01) { e.d.push(last ? e.d.at(-1) + g : 0); e.p.push(q); e.r.push(r); }
      if (s.b !== undefined) where[s.b][s.k + k] = [id, e.d.at(-1)];
    });
    e.len = e.d.at(-1); E[id] = e; (N[from] ||= []).push(id); (N[to] ||= []).push(id); return e;
  };
  const real = (b, k = 0, z = T[b].p.length - 1) => ({ p: T[b].p.slice(k, z + 1), r: T[b].r.slice(k, z + 1), b, k });
  const line = (r, ...P) => ({ p: smooth(P), r });
  const into = (r, b, ...P) => ({ p: smooth([...P, T[b].p[0]], 2, T[b].p[9]), r }); // a drawn start that runs on smoothly into traced branch b
  const taper = (a, b, ...P) => { const p = smooth(P); return { p, r: p.map((_, i) => a + (b - a) * i / (p.length - 1)) }; };

  // points where arteries meet
  const heart = [2, 14, -338], jb = [11, -8, -266], jc = [-5, -20, -258], jv = [-14, -29, -260], js = [-23, -38, -266], jx = [-29, -47, -279], jil = [0, -35, -665], jrs = [27, -14, -229], jrv = [40, -25, -221], jlv = [-42, -28, -221], up = [15, -10, -249];
  const far = arch === 'arsa' ? jx : null, trunk = { shared: 1 }[arch];
  edge('aao', 'heart', 'jb', [line(14, heart, [18, 8, -312], [19, 0, -286], jb)]);
  edge('arch1', 'jb', trunk ? 'js' : 'jc', [trunk ? line(12, jb, jc, jv, js) : line(12, jb, [3, -14, -260], jc)]);
  if (!trunk) { if (arch === 'lva') { edge('arch2', 'jc', 'jv', [line(11.5, jc, jv)]); edge('arch3', 'jv', 'js', [line(11.5, jv, js)]); } else edge('arch2', 'jc', 'js', [line(11.5, jc, jv, js)]); }
  if (far) edge('arch3', 'js', 'jx', [line(11, js, jx)]);
  edge('dao', far ? 'jx' : 'js', 'jil', [taper(11, 8, far || js, [-31, -52, -292], [-31, -58, -330], [-24, -56, -420], [-9, -46, -560], jil)]);
  edge('ilr', 'jil', 'groin', [taper(5, 3.6, jil, [20, -42, -712], [46, -36, -762], [62, -4, -808], [65, 14, -850])]);
  edge('ill', 'jil', 'leg', [taper(5, 3.6, jil, [-20, -42, -712], [-46, -36, -762], [-62, -4, -808], [-65, 14, -850])]);
  // the carotids: the traced line starts at the lower neck
  const fork = b => { const z = T[b].p.findIndex(q => q[2] > -137); return z; };
  const R = fork(0), L = fork(16), eca = (t, b, k) => [taper(T[t].r[k] * .6, T[b].r[4], T[t].p[k], T[t].p[k].map((x, i) => (x + T[b].p[4][i]) / 2 + (i === 1 ? 1.5 : 0)), T[b].p[4]), real(b, 5)];
  const rc = arch === 'arsa' ? ['jb', [into(3.7, 0, jb, [18, -10, -246], [27, -8, -218])]] : ['jrs', [into(3.6, 0, jrs, [31, -8, -206])]];
  edge('rcca', rc[0], 'jrb', [...rc[1], real(0, 1, R)]);
  if (trunk) { edge('bct1', 'jb', 'jt', [line(6.5, jb, up)]); edge('bct2', 'jt', 'jrs', [line(5.6, up, [20, -12, -239], jrs)]); edge('lcca', 'jt', 'jlb', [into(3.5, 16, up, [6, -7, -234], [-12, -2, -212], [-26, 3, -188]), real(16, 1, L)]); }
  else { if (!far) edge('bct', 'jb', 'jrs', [line(5.8, jb, [18, -12, -247], jrs)]); edge('lcca', 'jc', 'jlb', [into(3.5, 16, jc, [-9, -14, -236], [-22, -4, -206]), real(16, 1, L)]); }
  // the subclavians and the arms
  edge('rsa', far ? 'jx' : 'jrs', 'jrv', [far ? line(4.4, jx, [-18, -62, -266], [4, -60, -246], [26, -42, -228], jrv) : line(4.6, jrs, [33, -20, -223], jrv)]);
  edge('arm', 'jrv', 'wrist', [taper(4, 1.5, jrv, [68, -30, -217], [108, -26, -232], [150, -20, -262], [180, -15, -330], [197, -12, -430], [206, -4, -520], [214, 8, -610], [224, 15, -700], [228, 18, -748])]);
  if (arch === 'lva') edge('lsa', 'js', 'armpit', [taper(4.6, 1.8, js, [-29, -34, -242], jlv, [-68, -30, -217], [-108, -26, -232], [-150, -20, -262], [-180, -15, -330], [-197, -12, -430], [-206, -4, -520])]);
  else { edge('lsa', 'js', 'jlv', [line(4.6, js, [-29, -34, -242], jlv)]); edge('larm', 'jlv', 'armpit', [taper(4, 1.8, jlv, [-68, -30, -217], [-108, -26, -232], [-150, -20, -262], [-180, -15, -330], [-197, -12, -430], [-206, -4, -520])]); }
  // the vertebrals meet where the left one touches the right one
  const end = T[32].p.at(-1); let V = 0; T[28].p.forEach((q, k) => { if (k < 183 && dist(q, end) < dist(T[28].p[V], end)) V = k; });
  edge('rva', 'jrv', 'jvb', [into(1.7, 28, jrv, [34, -23, -203]), real(28, 1, V)]);
  edge('lva', arch === 'lva' ? 'jv' : 'jlv', 'jvb', [arch === 'lva' ? into(1.9, 32, jv, [-17, -26, -236], [-24, -19, -202]) : into(1.9, 32, jlv, [-35, -23, -203]), real(32, 1), { p: [T[28].p[V]], r: 1.4 }]);
  edge('ba', 'jvb', 'jbt', [real(28, V, 183)]); edge('rpca', 'jbt', 'x1', [real(28, 183)]); edge('lpca', 'jbt', 'x2', [{ p: [T[28].p[183]], r: 1.3 }, real(30)]);
  edge('rica', 'jrb', 'jrt', [real(0, R, 186)]); edge('reca', 'jrb', 'x3', eca(0, 33, R)); edge('lica', 'jlb', 'jlt', [real(16, L, 190)]); edge('leca', 'jlb', 'x4', eca(16, 35, L));
  edge('rm1', 'jrt', 'jrm', [real(0, 186, 221)]); edge('ra', 'jrt', 'x5', [{ p: [T[0].p[186]], r: 1.3 }, real(13)]); edge('rm2i', 'jrm', 'x6', [real(0, 221)]); edge('rm2s', 'jrm', 'x7', [{ p: [T[0].p[221]], r: .95 }, real(4)]);
  edge('lm1', 'jlt', 'jlm', [real(16, 190, 222)]); edge('la', 'jlt', 'x8', [{ p: [T[16].p[190]], r: 1.3 }, real(26, 0, 12), real(27)]); edge('lm2i', 'jlm', 'x9', [real(16, 222)]); edge('lm2s', 'jlm', 'x10', [{ p: [T[16].p[222]], r: .85 }, real(20)]);
  for (const id of thin) { E[id].thin = true; E[id].r = E[id].r.map(r => r * .42); }
  // every other traced branch: too small for the wire, drawn and filled with contrast. on: the edge, or the number of the small branch, that it leaves from, and where
  T.forEach((b, i) => {
    if (i >= 436 && i % 4) return; // the fine deep arteries: one in four, so that the forks stay visible
    const seen = where[i], miss = b.p.findIndex((_, k) => !seen[k]); if (miss < 0) return;
    const k = miss && seen[miss - 1] ? miss - 1 : 0, [pb, pk] = b.a, start = miss ? seen[k] : pb < 0 ? null : where[pb][pk]; if (!start) return;
    const s = { p: b.p.slice(k), r: b.r.slice(k), d: [0], on: start }; if (!miss) { const q = T[pb].p[pk]; if (dist(q, s.p[0]) > .01) { s.p.unshift(q); s.r.unshift(b.r[0]); } }
    for (let j = 1; j < s.p.length; j++) s.d.push(s.d[j - 1] + dist(s.p[j - 1], s.p[j]));
    s.len = s.d.at(-1); const n = small.push(s) - 1, add = s.p.length - (b.p.length - k); for (let j = k; j < b.p.length; j++) if (!seen[j]) seen[j] = [n, s.d[j - k + add]];
  });
  return { edges: E, nodes: N, small, arch };
}

/* The point at distance d along a line, and its direction */
export function at(e, d) {
  let i = 1; const D = e.d; if (d >= e.len) i = D.length - 1; else { let lo = 1, hi = D.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (D[m] < d) lo = m + 1; else hi = m; } i = lo; }
  const g = D[i] - D[i - 1] || 1, t = Math.min(1, Math.max(0, (d - D[i - 1]) / g)); return e.p[i].map((x, j) => e.p[i - 1][j] + (x - e.p[i - 1][j]) * t);
}

/* How far contrast has to travel from a point to the start of each line, following the blood. Lines that it never reaches are missing. stop: { e, d }, a clot */
export function flow(map, e, d, stop) {
  const A = new Map([[e, -d]]), B = new Map(), todo = [e]; // A: edge -> distance at its start (negative on the edge where the contrast goes in). B: the same for small branches
  while (todo.length) { const id = todo.shift(), x = map.edges[id], a = A.get(id); if (stop && stop.e === id && (id !== e || d < stop.d)) continue; for (const n of map.nodes[x.to]) if (map.edges[n].from === x.to && !A.has(n)) { A.set(n, a + x.len); todo.push(n); } }
  map.small.forEach((s, i) => { const [o, w] = s.on, a = typeof o === 'string' ? A.get(o) : B.get(o); if (a === undefined || typeof o === 'string' && (o === e && w < d || stop?.e === o && w > stop.d && !(o === e && d > stop.d))) return; B.set(i, a + w); });
  return { A, B, from: e, d, stop };
}
