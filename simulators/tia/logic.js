// The spells over time, the scoring and the blood flow model. No page code here, so node can test it.
const COL = { loss: '#3d6fb0', added: '#e08a00', general: '#7b6a96' };
// How strong a symptom is at time m, from 0 to 1.
const level = (tr, m) => Math.max(0, ...tr.spans.map(([a, b]) => m < a ? 0 : m < b ? Math.min(1, (m - a) / tr.r) : Math.max(0, 1 - (m - b) / tr.f)));
const EASY = { loc: 0, cmd: [1, 1], lang: 0, dys: 0 };
// What the patient is like at time m: f moves the 3D patient, w holds what cannot be seen on the body.
function state(c, m) {
  const f = { ...EASY, hw: {} }, w = { on: [] };
  for (const t of c.tr) { const l = level(t, m), [k, a, b] = t.fx; if (l > .2) w.on.push(t.t); if (l < .02 || !k) continue;
    if (k === 'arm') { f.hw = { ...f.hw, [a]: l * [0, .42, .75, 1, 1][b] }; f.arm = { ...f.arm, [a]: Math.round(l * b) }; }
    else if (k === 'leg') f.leg = { ...f.leg, [a]: Math.round(l * b) };
    else if (k === 'face') f.face = { ...f.face, [a]: [0, l * b] };
    else if (k === 'numb' || k === 'tingle') (w[k] = w[k] || {})[a] = l;
    else if (k === 'atx') f.atx = { ...f.atx, ['a' + a]: l * .8, ['l' + a]: l * .8 };
    else if (k === 'clumsy') f.atx = { aL: l * .7, aR: l * .7 };
    else if (k === 'double') w.double = l; // no named eye muscle: from outside a small misalignment is hard to see
    
    else if (k === 'spin') { w.spin = l; if (l > .3 && a) f.ny = a; } // the eyes beat only where the patient's lesion gives the direction
    
    else if (k === 'horner') { if (l > .5) f.horner = a; }
    else if (k === 'shake') { w.shake = l; if (l > .25) f.jerk = { s: a, limb: 1 }; }
    else w[k] = l; }
  return { f, w };
}
// Does the patient speak as in the spell?
const inSpell = w => ['words', 'slur', 'loop', 'shake'].some(k => w[k] > .35);
const NEED_MORE = 1; // questions beyond the ones marked needed
const lacking = (c, asked) => c.q.filter((q, i) => q.need && !asked[i]);
const ready = (c, asked) => !lacking(c, asked).length && Object.keys(asked).length >= c.q.filter(q => q.need).length + NEED_MORE;
const fairCall = (c, v) => v === c.call || (c.callOk || []).includes(v);
// A tap on the scan: right if it is on a marked spot. It counts only on the diffusion scan (q: series tapped). ans: { none: true }, { unsure: true }, { z, x, y, q } or { i: option }.
const hit = (spots, a) => (!a.q || a.q === 'dwi') && (spots || []).some(([z, x, y, r]) => Math.abs(z - a.z) < 1 && Math.hypot(a.x - x, (a.y - y) * 456 / 384) <= r + .012);
const readRight = (r, a) => r.kind === 'scan' ? (a.unsure ? !!r.unsure : r.none ? !!a.none : !a.none && hit(r.spots, a)) : a.i === r.right;
const fairName = (c, v) => v === c.dx || (c.dxOk || []).includes(v);
const score = (c, s) => (fairCall(c, s.call) + readRight(c.read, s.read) + fairName(c, s.dx)) / 3;

/* Blood flow and time, after the limits measured in awake monkeys (Jones 1981): below about 23 the limb stops working; infarcts below 10 to 12
   when that lasts 2 to 3 hours, and below 17 to 18 when flow never returned; tiny dead patches after as little as 15 to 30 minutes.
   Between SAFE and DEAD nothing is claimed. Both lines are drawn by eye through these points. */
const WORKS = 23, SAFE = [[2, 3], [5, 6], [15, 10], [30, 12], [150, 14], [1440, 20]], DEAD = [[30, 0], [60, 6], [120, 10], [180, 11], [360, 14], [1440, 17]];
const along = (P, min) => { if (min < P[0][0]) return 0; for (let i = 1; i < P.length; i++) if (min <= P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * (Math.log(min) - Math.log(a)) / (Math.log(b) - Math.log(a)); } return P[P.length - 1][1]; };
const fate = (flow, min) => flow >= WORKS ? 'works' : flow >= along(SAFE, min) ? 'quiet' : flow < along(DEAD, min) ? 'dead' : 'mid';
if (typeof module !== 'undefined') module.exports = { COL, level, state, inSpell, lacking, ready, fairCall, hit, readRight, fairName, score, along, fate, WORKS, SAFE, DEAD };
