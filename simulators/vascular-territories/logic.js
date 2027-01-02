// The model: which arteries still get blood when one is blocked, and what is lost where they run dry.
// Nothing here draws. A node is a short piece (about 4 mm) of one artery; every brain voxel belongs to one node.
export const WILLIS = { aco: 1, a1L: 1, a1R: 1, pcoL: 0, pcoR: 0, p1L: 1, p1R: 1 }; // 1 = wide enough to carry useful flow
const S = s => s < 0 ? 'L' : s > 0 ? 'R' : 'M';
export function model(tree) {
  let n = 0; const B = tree.map((b, i) => { const c = { ...b, i, n0: n, len: b.p.length / 3, side: S(b.s) }; n += b.m; return c; });
  const own = new Uint16Array(n); B.forEach(b => own.fill(b.i, b.n0, b.n0 + b.m));
  const at = (b, k) => b.n0 + Math.round(k / (b.len - 1) * (b.m - 1)), find = (id, side = 'M') => B.find(b => b.id === id && b.side === side);
  return { B, n, own, at, find };
}
/** clots: [{b: branch index, k: point on it, long}]. Returns per node: dead (no flow) and col (fed only through the circle of Willis). */
export function flow(T, { clots = [], willis = WILLIS, percheron = false } = {}) {
  const block = new Set(); for (const c of clots) { const b = T.B[c.b], j = T.at(b, c.k), r = c.long ? 2 : 0; for (let x = Math.max(b.n0, j - r); x <= Math.min(b.n0 + b.m - 1, j + r); x++) block.add(x); }
  const run = W => {
    const E = Array.from({ length: T.n }, () => []), link = (a, b) => { E[a].push(b); E[b].push(a); };
    for (const b of T.B) {
      const cut = b.id === 'aco' && !W.aco ? 0 : b.id === 'a1' && !W['a1' + b.side] ? 0 : (b.id === 'pco' && !W['pco' + b.side]) || (b.id === 'p1' && !W['p1' + b.side]) ? b.m - 2 : -1;
      for (let j = 0; j < b.m - 1; j++) if (j !== cut) link(b.n0 + j, b.n0 + j + 1);
      if (b.a >= 0) { const p = percheron && b.id === 'prf' && b.side === 'L' ? T.find('prf', 'R').n0 : T.at(T.B[b.a], b.k); link(p, b.n0); }
      if (b.e >= 0) link(T.at(T.B[b.e], b.ek), b.n0 + b.m - 1);
    }
    const on = new Uint8Array(T.n), q = T.B.filter(b => b.a < 0).map(b => b.n0).filter(x => !block.has(x)); q.forEach(x => on[x] = 1);
    while (q.length) for (const y of E[q.pop()]) if (!on[y] && !block.has(y)) { on[y] = 1; q.push(y); } on.E = E; return on;
  };
  const all = run(willis), W = willis, own = run({ ...W, aco: W.aco && !(W.a1L && W.a1R) ? 1 : 0, pcoL: W.pcoL && !W.p1L ? 1 : 0, pcoR: W.pcoR && !W.p1R ? 1 : 0 });
  // steps from the clot, so that the page can let the artery run dry outward
  const hop = new Uint16Array(T.n), seen = new Uint8Array(T.n); let ring = [...block]; ring.forEach(x => seen[x] = 1); for (let h = 1; ring.length; h++) { const next = []; for (const x of ring) for (const y of all.E[x]) if (!seen[y] && !all[y]) { seen[y] = 1; hop[y] = h; next.push(y); } ring = next; }
  return { hop, dead: all.map(x => 1 - x), col: all.map((x, i) => x && !own[i] ? 1 : 0), block };
}
/** Share of one function that is lost, 0 to 1, and the node that explains most of it. Tracts fail at their worst point, areas by their average. */
const AREA = new Set(['broca', 'wern', 'smg', 'ang', 'bpt', 'fef', 'sma', 'cing', 'legm', 'armm', 'facem', 'insula', 'v1', 'v1u', 'v1l', 'pole', 'att', 'fus', 'splen', 'hip', 'amy', 'cau', 'lent', 'tha', 'thm', 'vpl', 'pul', 'cbs', 'cbi', 'nod', 'floc', 'dent', 'basp']);
export function loss(fn, F, low, k, s) {
  let top = { v: 0, n: -1 }, sum = 0; const P = fn[k][s]; for (const [a, z] of P) { let v = 0, m = 0, n = -1; for (let i = 0; i < a.length; i += 2) if (F.dead[a[i]]) { v += a[i + 1] / 100; if (a[i + 1] > m) { m = a[i + 1]; n = a[i]; } } if (low && z) { let c = 0; for (let i = 0; i < a.length; i += 2) if (F.col[a[i]]) { c += a[i + 1] / 100; if (n < 0) n = a[i]; } v = Math.max(v, Math.min(1, .85 * c * z.reduce((x, y) => x + y, 0))); } sum += v; if (v > top.v) top = { v, n }; }
  return AREA.has(k) ? { v: P.length ? sum / P.length : 0, n: top.n } : top;
}
/** The atlas is about 2 mm off the midline in the brainstem. A pathway next to the midline is fed by the small branches of its own side, so a branch from the other side is swapped for its mirror image. */
export function ownSide(T, f) {
  for (const s of ['L', 'R']) for (const q of f[s]) { const a = Array.isArray(q[0]) ? q[0] : q; for (let i = 0; i < a.length; i += 2) { const b = T.B[T.own[a[i]]]; if (b.side === s || b.side === 'M') continue; const m = T.find(b.id, s); if (m) a[i] = m.n0 + Math.min(m.m - 1, a[i] - b.n0); } }
}
export const MIDLINE = ['gazep', 'mlf', 'n3', 'n12'];
const NAME = { L: 'left', R: 'right' }, OPP = { L: 'R', R: 'L' }, cap = t => t[0].toUpperCase() + t.slice(1), join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
/** Everything found at the bedside. body: numbers for the figure. list: {t: finding, w: why, n: node to blame, r: rank} */
export function exam(T, fn, F, low = false, D = 'L') { // D: the side that handles language
  const L = {}; for (const k in fn) L[k] = { L: loss(fn, F, low, k, 'L'), R: loss(fn, F, low, k, 'R') };
  const v = (k, s) => L[k][s].v, out = [], add = (r, t, w, x) => out.push({ r, t, w, n: x?.n ?? -1 }), hit = .45;
  const body = { face: {}, arm: {}, leg: {}, dc: {}, st: {}, tri: {}, atax: {}, vf: { L: [0, 0], R: [0, 0] }, spare: {}, gaze: 0, awake: 1, eye: {}, lmn: {}, horner: {}, tongue: '' };
  const coma = Math.min(v('thm', 'L'), v('thm', 'R')) > .5 || Math.min(v('teg', 'L'), v('teg', 'R')) > .5, both = k => Math.min(v(k, 'L'), v(k, 'R')), only = x => low && x.n >= 0 && !F.dead[x.n];
  if (coma) { body.awake = 0; add(0, 'Drowsy or in coma', both('teg') > .5 ? 'Both sides of the upper pons, where the arousal pathway starts' : 'Both sides of the inner thalamus, which keeps us awake', L[both('teg') > .5 ? 'teg' : 'thm'].L); }
  const locked = both('arm') > .5 && both('leg') > .5 && both('basp') > .4;
  if (locked) add(.5, coma ? 'All four limbs and the face paralyzed' : 'Locked in: awake, but only up and down eye movements remain', 'Both corticospinal tracts in the front of the pons. Hearing and feeling may be spared when only the front is hit', L.arm.L);
  for (const s of ['L', 'R']) {
    const c = OPP[s], C = NAME[c], I = NAME[s];
    for (const p of ['face', 'arm', 'leg']) body[p][c] = v(p, s) > .25 ? v(p, s) : 0; body.dc[c] = v('dc', s) > .3 && !only(L.dc[s]) ? v('dc', s) : 0; body.st[c] = v('st', s) > .35 && !only(L.st[s]) ? v('st', s) : 0;
    const weak = ['face', 'arm', 'leg'].filter(p => v(p, s) > hit); if (weak.length && !locked) { const q = weak.reduce((a, b) => v(a, s) >= v(b, s) ? a : b), g = T.B[T.own[L[q][s].n]]?.g; if (only(L[q][s])) { body.face[c] = 0; body.arm[c] = body.leg[c] = .5; add(1, `Weak ${C} shoulder and hip, with a stronger hand and face`, 'Border zone between the front and middle cerebral arteries, where the shoulder and hip areas lie', L[q][s]); } else if (weak.length === 3 && SURF.has(g)) { body.leg[c] = .4; add(1, `Weak ${C} face and arm, leg less so`, 'Face and arm area on the outer surface, plus some deeper leg fibers', L[q][s]); } else add(1, `Weak ${C} ${join(weak)}`, whyWeak(weak, g), L[q][s]); }
    const lone = v('leg', c) > .3 && v('leg', s) < .3, dc = v('dc', s) > hit && !only(L.dc[s]) && !(lone && T.B[T.own[L.dc[s].n]]?.g === 'mme'), st = v('st', s) > hit && !only(L.st[s]); if (dc && (st || SURF.has(T.B[T.own[L.dc[s].n]]?.g))) add(2, `Numb ${C} side`, whyNumb(v('vpl', s), T.B[T.own[L.dc[s].n]]?.g), L.dc[s]); else if (dc) add(2, `Touch and position sense lost on the ${C}`, 'Medial lemniscus or its cortex', L.dc[s]); else if (st) add(2, `Pain and temperature lost on the ${C} side of the body`, 'Spinothalamic tract, which crosses in the spinal cord', L.st[s]);
    // vision
    const whole = Math.max(v('opt', s), v('v1', s) > .65 ? v('v1', s) : 0), up = Math.max(whole, v('orl', s), v('v1u', s)), lo = Math.max(whole, v('oru', s), v('v1l', s)); body.vf[c] = [up > .5 ? 1 : 0, lo > .5 ? 1 : 0]; const spare = up > .5 && lo > .5 && v('v1', s) > .5 && v('bpt', s) < .5; body.spare[c] = spare;
    if (up > .5 && lo > .5) add(3, `Cannot see the ${C} half of the visual field`, v('v1', s) > .5 ? 'Visual cortex' : v('opt', s) > .5 ? 'Optic tract' : 'Optic radiation', v('v1', s) > .5 ? L.v1[s] : v('opt', s) > .5 ? L.opt[s] : L.oru[s]); else if (up > .5) add(3, `Cannot see the ${C} upper quarter of the visual field`, 'Lower fibers of the optic radiation, or visual cortex below the calcarine fissure', L.orl[s]); else if (lo > .5) add(3, `Cannot see the ${C} lower quarter of the visual field`, 'Upper fibers of the optic radiation, or visual cortex above the calcarine fissure', L.oru[s]);
    const ch = T.find('pch', s), sector = up <= .5 && lo <= .5 && F.dead[ch.n0]; if (sector) { body.wedge = { ...body.wedge, [c]: 1 }; add(3, `Cannot see a wedge in the middle of the ${C} half of the visual field`, 'Middle of the lateral geniculate body, the relay between optic tract and visual cortex', { n: ch.n0 }); }
    // eyes
    if (v('gazep', s) > .5 && !(both('gazep') > .5)) { body.gaze = c === 'L' ? -1 : 1; add(4, `Eyes cannot turn to the ${I}`, 'Horizontal gaze center in the pons, so the eyes rest away from the stroke', L.gazep[s]); } else if (v('fef', s) > .55 && v('fef', c) < .5) { body.gaze = s === 'L' ? -1 : 1; add(4, `Eyes turn to the ${I}, toward the stroke`, 'Frontal eye field', L.fef[s]); }
    if (v('n3', s) > .5) { body.eye[s] = 3; add(4, `${cap(I)} third nerve palsy: droopy lid, eye down and out`, 'Oculomotor nerve fibers in the midbrain', L.n3[s]); }
    const far = Math.max(v('arm', c), v('leg', c)) > .3 && Math.max(v('arm', s), v('leg', s)) < .3; // the two bundles touch in the midline: a clot on one side takes its own
    if (v('mlf', s) > .5 && v('gazep', s) > .5 && both('gazep') <= .5) add(4.05, `${cap(I)} eye does not turn in either (one-and-a-half syndrome)`, 'Medial longitudinal fasciculus, next to the gaze center', L.mlf[s]); else if (v('mlf', s) > .5 && !far && v('gazep', s) <= .5 && v('n3', s) <= .5) add(4.2, `${cap(I)} eye does not turn in (internuclear ophthalmoplegia)`, 'Medial longitudinal fasciculus', L.mlf[s]);
    // cranial nerves and the lateral brainstem: same side as the stroke
    const a2 = T.find('aic2', s), v7 = Math.max(v('n7', s), F.dead[a2.n0 + a2.m - 1] ? .7 : 0); if (v7 > .55) { body.lmn[s] = 1; add(5, `${cap(I)} side of the whole face weak, forehead too`, 'Facial nerve fibers in the pons', v('n7', s) > .55 ? L.n7[s] : { n: a2.n0 + a2.m - 1 }); }
    const lab = T.find('lab', s), deaf = F.dead[lab.n0 + lab.m - 1]; if (deaf) add(5, `Sudden deafness in the ${I} ear, with vertigo`, 'Inner ear. Its artery is usually a branch of the AICA', { n: lab.n0 + lab.m - 1 });
    if (!deaf && Math.max(v('vest', s), v('nod', s)) > .5) add(5, 'Vertigo, vomiting and nystagmus', v('vest', s) > .5 ? 'Vestibular nuclei' : 'Nodulus of the cerebellum', v('vest', s) > .5 ? L.vest[s] : L.nod[s]);
    if (v('tri', s) > .5) { body.tri[s] = v('tri', s); add(5.2, `Pain and temperature lost on the ${I} side of the face`, 'Spinal trigeminal tract', L.tri[s]); }
    if (v('amb', s) > .45) add(5.3, 'Hoarse voice and trouble swallowing', 'Nucleus ambiguus', L.amb[s]);
    if (v('n12', s) > .6) body.tongue = s; if (v('n12', s) > .6) add(5.4, `Tongue points to the ${I}`, 'Hypoglossal nerve fibers', L.n12[s]);
    if (v('sym', s) > .6) body.horner[s] = 1; if (v('sym', s) > .6) add(5.5, `${cap(I)} Horner syndrome: small pupil, slight droop`, 'Sympathetic fibers in the side of the brainstem', L.sym[s]);
    // ataxia: cerebellum and its inflow on the same side, outflow above the crossing on the opposite side
    const cb = v('cbs', s) > .5 ? 'cbs' : ['icp', 'mcp', 'dent', 'scp'].reduce((a, b) => v(a, s) >= v(b, s) ? a : b), cbi = v('cbi', s); if (v(cb, s) > .5 && !(cb === 'scp' && v('arm', c) > hit)) { body.atax[s] = 1; add(6, `Clumsy ${I} arm and leg`, cb === 'icp' ? 'Inferior cerebellar peduncle' : cb === 'mcp' ? 'Middle cerebellar peduncle' : cb === 'scp' ? 'Outflow of the cerebellum, on its way to the opposite thalamus' : 'Cerebellum, which works for its own side', L[cb][s]); } else if (cbi > .5) add(6, `Falls to the ${I}, cannot walk straight`, 'Lower cerebellum', L.cbi[s]);
    if (v('cbs', s) > .5) add(6.5, 'Slurred speech', 'Upper cerebellum', L.cbs[s]);
    if (v('cpc', s) > .5 && v('arm', s) > .3 && v('arm', s) <= 1 && ['pp', 'scp'].includes(T.B[T.own[L.arm[s].n]]?.g) && !locked) add(6.2, `${cap(C)} arm and leg also clumsy`, 'Fibers from cortex to cerebellum, which run beside the motor fibers in the pons', L.cpc[s]);
    if (v('cau', s) > .7 && v('arm', s) < hit) { body.face[c] = body.arm[c] = .3; add(1.1, `Slurred speech and slight weakness of the ${C} face and arm`, 'Head of the caudate and the front of the internal capsule', L.cau[s]); }
    if (v('tha', s) > .6 && v('face', s) < hit) add(7.5, `${cap(C)} face moves less when smiling`, 'Front of the thalamus', L.tha[s]);
    if (v('hip', s) > .6 && s === 'R') add(9, 'Trouble remembering places and faces', 'Right hippocampus', L.hip.R);
  }
  // both-sided or higher functions
  if (both('vg') > .5 || v('vg', 'L') + v('vg', 'R') > 1.1) add(4.1, 'Cannot look up or down', 'Vertical gaze center at the top of the midbrain', L.vg.L.v > L.vg.R.v ? L.vg.L : L.vg.R);
  if (both('v1') > .6) add(2.5, 'Blind in both eyes, and may deny it', 'Visual cortex on both sides', L.v1.L);
  const nonfl = (v('broca', D) + v('facem', D) + v('insula', D)) / 3 > .5 || v('broca', D) > .8, init = v('sma', D) > .6, comp = v('wern', D) > .5, rep = nonfl || comp || v('smg', D) > .55; let ap = '';
  if (nonfl && comp) ap = 'Global aphasia: hardly speaks or understands'; else if (nonfl) ap = 'Broca aphasia: short, effortful speech, understands most of it'; else if (comp) ap = 'Wernicke aphasia: fluent speech that makes little sense, poor understanding'; else if (init) ap = 'Transcortical motor aphasia: says little, but repeats well'; else if (v('smg', D) > .55) ap = 'Conduction aphasia: speaks and understands, cannot repeat'; else if ((v('ang', D) + v('bpt', D)) / 2 > .6) ap = 'Transcortical sensory aphasia: fluent, poor understanding, repeats well'; 
  const edge = low && [L.ang[D], L.bpt[D], L.sma[D]].some(x => x.v > .3 && only(x)); if (!ap && edge) ap = 'Mixed transcortical aphasia: little speech, poor understanding, but can repeat';
  if (v('ang', D) > .6 && !comp && !nonfl) add(1.6, 'Trouble with writing, sums, naming fingers and telling left from right (Gerstmann syndrome)', `${cap(NAME[D])} angular gyrus`, L.ang[D]);
  if (ap) add(1.5, ap, `Language areas on the ${NAME[D]}${D === 'L' ? ', the usual side' : ', as in a few people'}. Mixed forms are common`, nonfl ? L.broca[D] : comp ? L.wern[D] : edge ? [L.ang[D], L.bpt[D], L.sma[D]].sort((a, b) => b.v - a.v)[0] : init ? L.sma[D] : v('smg', D) > .55 ? L.smg[D] : L.ang[D]); body.aph = ap ? ap.split(':')[0] : '';
  if (v('v1', D) > .5 && v('splen', D) > .4 && !comp) add(3.5, 'Can write but cannot read', `${cap(NAME[D])} visual cortex plus the splenium, so words seen on the ${NAME[D]} never reach the language areas`, L.splen[D]);
  const O = OPP[D]; if (v('att', O) > .5 || v('ang', O) > .5) { body.neglect = 1; add(1.5, `Ignores the ${NAME[D]} side (neglect)`, `${cap(NAME[O])} parietal lobe. This is a loss of attention, not of vision`, v('att', O) > .5 ? L.att[O] : L.ang[O]); }
  const abu = Math.max(v('sma', 'L'), v('sma', 'R')) > .6, cau = Math.max(v('cau', 'L'), v('cau', 'R')) > .7; if (both('sma') > .6) add(1.2, 'Awake but does not move or speak (akinetic mutism)', 'Inner frontal lobes on both sides', L.sma.L); else if (abu) add(7, 'Slow to start speaking and moving (abulia)', 'Inner frontal lobe and cingulate', v('sma', 'L') > .6 ? L.sma.L : L.sma.R); else if (cau && !nonfl) add(7, 'Flat, slowed or restless behavior', 'Head of the caudate', v('cau', 'L') > .7 ? L.cau.L : L.cau.R);
  if (!coma && (v('hip', 'L') > .6 || v('tha', 'L') > .6 || v('thm', 'L') > .6)) add(8, 'New memories do not stick', v('hip', 'L') > .6 ? 'Left hippocampus' : 'Left thalamus', v('hip', 'L') > .6 ? L.hip.L : v('tha', 'L') > .6 ? L.tha.L : L.thm.L);
  for (const s of ['L', 'R']) if (!coma && v('thm', s) > .6 && v('thm', OPP[s]) < .5) add(.8, 'Sleepy at first', `${cap(NAME[s])} inner thalamus`, L.thm[s]);
  return { list: tidy(out.sort((a, b) => a.r - b.r), coma, locked, both('v1') > .6), body, L };
}
const SURF = new Set(['m1', 'sup', 'inf', 'pre', 'prc', 'cen', 'apa', 'ppa', 'ang', 'orb']);
const BOTH = [[/^Weak # face and arm, leg less/, 'Both arms and both sides of the face weak, legs less so'], [/^Weak # shoulder/, 'Both shoulders and hips weak, with stronger hands and face'], [/^Cannot see a wedge/, 'Cannot see a wedge on each side of the visual field'], [/^Weak # face, arm and leg/, 'All four limbs and both sides of the face weak'], [/^Weak # face and arm/, 'Both arms and both sides of the face weak'], [/^Weak # leg/, 'Both legs weak'], [/^Weak # arm and leg/, 'All four limbs weak'], [/^Weak # arm/, 'Both arms weak'], [/^Numb/, 'Numb on both sides'], [/^Cannot see the # half/, 'Both halves of the visual field are lost'], [/^Cannot see the # upper/, 'The upper half of the visual field is lost'], [/^Cannot see the # lower/, 'The lower half of the visual field is lost'], [/^# third/, 'Third nerve palsy on both sides: droopy lids, eyes down and out'], [/^# side of the whole/, 'Both sides of the whole face weak, forehead too'], [/^Sudden deaf/, 'Sudden deafness in both ears, with vertigo'], [/^Pain and temperature lost on the # side of the face/, 'Pain and temperature lost on both sides of the face'], [/^Pain/, 'Pain and temperature lost on both sides of the body'], [/^# Horner/, 'Small pupils on both sides'], [/^Clumsy/, 'Clumsy on both sides'], [/^Eyes cannot/, 'Eyes cannot turn to either side'], [/^# eye does not/, 'Neither eye turns in fully (internuclear ophthalmoplegia)'], [/^Touch/, 'Touch and position sense lost on both sides'], [/^Slurred/, 'Slurred speech and slight weakness on both sides'], [/^# face moves/, 'Both sides of the face move less when smiling']];
function tidy(out, coma, locked, blind) {
  const by = new Map(), res = []; for (const x of out) { const k = x.t.replace(/left|right/gi, '#'); const o = by.get(k); if (!o) { by.set(k, x); res.push(x); } else if (o.t !== x.t && !o.two) { const m = BOTH.find(([q]) => q.test(k)); if (m) { o.t = m[1]; o.two = 1; } else res.push(x); } }
  // a person in coma cannot be tested for these, and four paralyzed limbs hide clumsiness
  return res.filter(x => !(blind && /visual field|cannot read/.test(x.t)) && !(coma && (x.r >= 6 || x.r === 5 && /Vertigo/.test(x.t) || x.r === 5.3 || (x.r > 1.4 && x.r < 4))) && !(locked && (x.r >= 6 || x.r === 5.3 || /side of the whole face/.test(x.t) || (x.r > 1.1 && x.r < 1.5))));
}
const whyNumb = (vpl, g) => vpl > .5 ? 'Sensory nucleus of the thalamus' : ['pp', 'scp', 'mid', 'mme', 'sca', 'tec'].includes(g) ? 'Sensory pathways in the brainstem' : ['ach', 'lsa', 'tge'].includes(g) ? 'Sensory fibers deep in the brain' : 'Sensory cortex or the fibers that lead to it';
function whyWeak(w, g) {
  if (g === 'ach' || g === 'lsa') return 'Motor fibers packed together in the internal capsule'; if (g === 'mid' || g === 'p2') return 'Motor fibers in the front of the midbrain'; if (g === 'pp' || g === 'scp') return 'Motor fibers in the front of the pons'; if (g === 'mme') return 'Pyramid of the medulla, above where it crosses'; if (g === 'heu') return 'Front part of the internal capsule';
  return w.includes('leg') && w.length === 1 ? 'Leg area, on the inner surface of the brain' : w.length === 3 ? 'Motor cortex and the fibers below it' : 'Face and arm area, on the outer surface of the brain';
}
/** Compares a guess with the case. The signs decide, and overlap of the two territories is only extra information.
 * truth and guess: { c: clot, signs: [text], F }. size: voxels per node. */
export function grade(T, truth, guess, size) {
  let both = 0, a = 0, b = 0; for (let i = 0; i < T.n; i++) { const x = truth.F.dead[i] * size[i], y = guess.F.dead[i] * size[i]; a += x; b += y; if (x && y) both += x; }
  const A = T.B[truth.c.b], B = T.B[guess.c.b], missed = truth.signs.filter(x => !guess.signs.includes(x)), extra = guess.signs.filter(x => !truth.signs.includes(x)), overlap = 2 * both / (a + b || 1);
  return { right: !missed.length && !extra.length, missed, extra, overlap, side: A.side === 'M' || B.side === 'M' ? null : A.side === B.side, artery: A.id === B.id };
}
export const side = b => b.s < 0 ? 'Left ' : b.s > 0 ? 'Right ' : '';
