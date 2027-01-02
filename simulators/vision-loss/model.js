/* What happens inside, as numbers. No drawing here, so the tests can read it.
   The retina is a small network of blood vessels: central artery, four quadrants, central vein.
   Close or narrow a part of it, and the flow and pressures of the rest follow from the pressure balance.
   Whitening, bleeding and fluid then build up from low flow or high pressure. t runs from 0 to 1. */
export const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const PA = 62, PV = 14, RCA = 1, RCV = .6, RA = 3, RC = 3, RV = 2;         /* pressures in mmHg, resistances relative */
/* quadrants: 0 upper temporal, 1 lower temporal, 2 upper nasal, 3 lower nasal */
export function flow({ ca = 1, cv = 1, a = [1, 1, 1, 1], v = [1, 1, 1, 1] } = {}) {
  const r = a.map((x, i) => RA * x + RC + RV * v[i]), G = r.reduce((s, x) => s + 1 / x, 0), Q = (PA - PV) / (RCA * ca + RCV * cv + 1 / G), a0 = PA - Q * RCA * ca, v0 = PV + Q * RCV * cv, q = r.map(x => (a0 - v0) / x);
  return { Q, q, pv: q.map((x, i) => v0 + x * RV * v[i]), pc: q.map((x, i) => v0 + x * (RV * v[i] + RC / 2)) };
}
const N0 = flow();
const mul = (t, a, b, k) => Math.exp(Math.log(k) * sm(a, b, t)), one = (i, k) => [0, 1, 2, 3].map(j => j === i ? k : 1);
/* what each disease does to the vessels. white, leak: how fast damage builds up on the time scale of that disease */
export const PLAN = {
  crao: { at: t => ({ ca: mul(t, .12, .16, 400) }), white: 3.2, leak: 0 },
  brao: { at: t => { const k = mul(t, .12, .16, 400); return { a: [k, 1, k ** .75, 1] }; }, white: 3.2, leak: 0 },
  crvo: { at: t => ({ cv: mul(t, .08, .45, 16) }), white: 0, leak: 2.6 },
  brvo: { at: t => ({ v: one(0, mul(t, .08, .45, 34)) }), white: 0, leak: 2.8 },
  fugax: { at: t => ({ ca: t < .5 ? mul(t, .12, .17, 400) : 400 / mul(t, .62, .72, 400) }), white: 0, leak: 0 },
};
const memo = {};
/* state of the retina at time t: flow (1 is normal), pressures, w whitening, h hemorrhage, e fluid, d vein widening */
export function retina(id, t) {
  const p = PLAN[id]; if (!p) return { Q: 1, q: [1, 1, 1, 1], pv: N0.pv, pc: N0.pc, w: [0, 0, 0, 0], h: [0, 0, 0, 0], e: [0, 0, 0, 0], d: [0, 0, 0, 0] };
  const N = 240, S = memo[id] ||= (() => { const out = [], z = () => [0, 0, 0, 0], w = z(), h = z(), e = z(), d = z(), dt = 1 / N;
    for (let i = 0; i <= N; i++) { const f = flow(p.at(i / N)), q = f.q.map((x, j) => x / N0.q[j]); for (let j = 0; j < 4; j++) { const hi = Math.max(0, f.pc[j] - 36) / 20; w[j] += dt * p.white * Math.max(0, .3 - q[j]) / .3 * (1 - w[j]); h[j] += dt * p.leak * hi * (1 - h[j]); e[j] += dt * p.leak * .8 * hi * (1 - e[j]); d[j] += dt * 9 * (Math.min(1, Math.max(0, f.pv[j] - N0.pv[j]) / 26) - d[j]); }
      out.push({ Q: f.Q / N0.Q, q, pv: f.pv, pc: f.pc, w: [...w], h: [...h], e: [...e], d: [...d] }); } return out; })();
  return S[Math.round(Math.min(1, Math.max(0, t)) * N)];
}
const pct = v => Math.round(v * 100) + '%', mm = v => Math.round(v) + ' mmHg', avg = a => a.reduce((s, x) => s + x, 0) / a.length;
/* single numbers for the other diseases */
export const N = {
  naion: t => { const night = sm(.08, .22, t), sw = sm(.2, .6, t); return { flow: 1 - .45 * night - .37 * sw, sw, pale: 0, csf: 0, stasis: sw, loss: .62 * sm(.25, .6, t) }; },
  aaion: t => { const n = sm(.05, .45, t); return { flow: 1 - .96 * n ** 1.6, sw: .8 * sm(.4, .75, t), pale: sm(.4, .7, t), csf: 0, stasis: sm(.4, .7, t), loss: .97 * sm(.42, .62, t), wall: n }; },
  papi: t => { const c = sm(.05, .5, t); return { flow: 1 - .12 * c, sw: sm(.15, .85, t), pale: 0, csf: c, stasis: sm(.1, .6, t), loss: .06 * sm(.6, 1, t) }; },
  on: t => { const inf = sm(.06, .3, t) * (1 - .8 * sm(.65, .95, t)), my = 1 - .9 * sm(.12, .42, t) + .45 * sm(.68, 1, t); return { inf, my, pass: Math.min(1, .12 + .88 * sm(.1, .55, my)) }; },
  chiasm: t => ({ mass: .35 + .65 * sm(.25, .5, t), blood: sm(.22, .4, t), pass: 1 - .95 * sm(.35, .6, t) }),
  clot: t => ({ q: 1 - .97 * sm(.12, .17, t), core: sm(.2, .95, t) }),
  vbtia: t => { const k = sm(.12, .2, t) * (1 - sm(.6, .75, t)); return { q: 1 - .85 * k, core: 0, loss: k }; },
  aura: t => ({ x: -.08 + 1.25 * t, mm: 45 * Math.max(0, t) }),
  seiz: t => ({ on: sm(.1, .2, t) * (1 - sm(.72, .78, t)), reach: .1 + .5 * sm(.12, .6, t), tired: sm(.74, .8, t) * (1 - .8 * sm(.88, 1, t)) }),
  pres: t => ({ bp: 122 + 82 * sm(.05, .35, t) - 62 * sm(.75, 1, t), leak: sm(.28, .6, t) * (1 - .7 * sm(.82, 1, t)), fluid: sm(.32, .75, t) * (1 - .35 * sm(.85, 1, t)) }),
  rd: t => ({ pull: sm(.02, .2, t), tear: sm(.2, .28, t), fluid: sm(.3, 1, t) }),
  vh: t => ({ grow: sm(.0, .3, t), burst: sm(.36, .42, t), blood: sm(.38, .95, t) }),
  acg: t => ({ block: sm(.1, .3, t), shut: sm(.22, .42, t), iop: 16 + 42 * sm(.3, .85, t), haze: sm(.55, .95, t) }),
};
export const loss = { rd: t => .75 * N.rd(t).fluid };
/* two or three numbers shown under the pictures: name, 0 to 1, text */
export function meters(id, t) {
  if (PLAN[id]) { const s = retina(id, t), k = id === 'brao' || id === 'brvo' ? 0 : -1, q = k < 0 ? s.Q : s.q[k], p = k < 0 ? avg(s.pc) : s.pc[k], w = k < 0 ? avg(s.w) : s.w[k], e = k < 0 ? avg(s.e) : s.e[k], where = k < 0 ? '' : ' in that branch'; return [['Blood flow' + where, q, pct(q)], ['Pressure in the capillaries', p / 62, mm(p)], id === 'crvo' || id === 'brvo' ? ['Fluid and blood in the retina', e, pct(e)] : ['Retina turned white', w, pct(w)]]; }
  const n = N[id]?.(t) || (['occ', 'temp', 'par', 'tip', 'cort'].includes(id) ? N.clot(t) : null);
  switch (id) {
    case 'naion': case 'aaion': return [['Blood flow to the disc', n.flow, pct(n.flow)], ['Disc swelling', n.sw, pct(n.sw)], ['Nerve fibers lost', n.loss, pct(n.loss)]];
    case 'papi': return [['Pressure around the nerve', (10 + 25 * n.csf) / 40, Math.round(15 + 25 * n.csf) + ' cmH₂O'], ['Disc swelling', n.sw, pct(n.sw)], ['Blood flow to the disc', n.flow, pct(n.flow)]];
    case 'on': return [['Myelin', n.my, pct(n.my)], ['Signals that get through', n.pass, pct(n.pass)]];
    case 'chiasm': return [['Size of the mass', n.mass, pct(n.mass)], ['Signals from the outer fields', n.pass, pct(n.pass)]];
    case 'occ': case 'temp': case 'par': case 'tip': case 'cort': return [['Blood flow past the clot', n.q, pct(n.q)], ['Brain tissue lost', n.core, pct(n.core)]];
    case 'vbtia': return [['Blood flow to both sides', n.q, pct(n.q)], ['Brain tissue lost', 0, '0%']];
    case 'aura': return [['Distance the wave has traveled', n.mm / 50, Math.round(n.mm) + ' mm'], ['Brain tissue lost', 0, '0%']];
    case 'seiz': return [['Neurons firing together', n.on * n.reach / .6, pct(n.on * n.reach / .6)]];
    case 'pres': return [['Blood pressure, upper number', n.bp / 220, mm(n.bp)], ['Fluid in the tissue', n.fluid, pct(n.fluid)]];
    case 'rd': return [['Retina lifted off', n.fluid * .7, pct(n.fluid * .7)]];
    case 'vh': return [['Blood in the gel', n.blood, pct(n.blood)]];
    case 'acg': return [['Eye pressure', n.iop / 65, mm(n.iop)], ['Drain open', 1 - n.shut, pct(1 - n.shut)]];
    default: return [['Signals that arrive', 1, '100%']];
  }
}
/* the story: [t where it starts, clock, what happens]. pans: which pictures to draw (see sim.js) */
export const STORY = {
  crao: { pans: ['vessel', 'front', 'layers'], s: [[0, 'Before', 'Blood enters through the central artery and leaves through the central vein beside it.'], [.12, 'Seconds', 'An embolus sticks where the artery is narrowest, as it enters the nerve. Flow stops in the whole inner retina, and so does sight.'], [.3, 'About 1 to 4 hours', 'The inner retina starves, swells and turns white. In monkeys, damage began after about 100 minutes and was complete by 4 hours.'], [.65, 'Hours to a day', 'The fovea has no inner layers. It is fed by the choroid behind it, stays red, and stands out as the cherry-red spot. No blood leaks, because pressure in the vessels is low.']] },
  brao: { pans: ['vessel', 'front', 'layers'], s: [[0, 'Before', 'The central artery splits into branches. Each one feeds its own sector, with no backup.'], [.12, 'Seconds', 'A small embolus passes the main artery and sticks at a fork. Only the retina past the fork loses its blood.'], [.3, 'Hours', 'That sector swells and turns white. The rest keeps working.'], [.65, 'Hours to a day', 'The white area ends sharply at the horizontal midline, because upper and lower arteries do not cross it.']] },
  crvo: { pans: ['vessel', 'front', 'layers'], s: [[0, 'Before', 'Artery and vein share a tight sleeve as they pass through the nerve.'], [.1, 'Hours', 'A stiff artery presses on the vein. Flow slows, and a clot forms in the vein.'], [.35, 'Days', 'Blood still comes in but cannot get out. Pressure rises in every vein and capillary. The veins widen and wind.'], [.65, 'Days to weeks', 'Blood and fluid are pushed out in all four quadrants. Fluid collects in the macula and blurs the center.']] },
  brvo: { pans: ['vessel', 'front', 'layers'], s: [[0, 'Before', 'Where an artery crosses a vein, the two share one outer coat.'], [.1, 'Hours', 'A hardened artery squeezes the vein beneath it. A clot forms at the crossing.'], [.35, 'Days', 'Pressure rises only in the part that this vein drains.'], [.65, 'Days to weeks', 'Blood and fluid leak into one wedge, with its tip at the crossing.']] },
  fugax: { pans: ['vessel', 'front', 'layers'], s: [[0, 'Before', 'A piece of plaque or clot is on its way from the carotid artery or the heart.'], [.12, 'Seconds', 'It sticks in the central artery. Flow stops and the eye goes dark.'], [.3, 'Minutes', 'The retina stops working, but it is still alive.'], [.62, 'After a few minutes', 'The embolus breaks up and moves on. Flow and sight return, and the retina looks normal. If it had stayed, this would be a CRAO.']] },
  naion: { pans: ['disc', 'front'], s: [[0, 'Before', 'The disc is small and crowded. Its front part is fed by short arteries from behind the eye, not by the central artery.'], [.1, 'At night', 'Blood pressure drops, and so does flow to the disc.'], [.25, 'Hours', 'Starved fibers swell. There is no room, so they squeeze the capillaries and starve more.'], [.6, 'Days', 'The disc is swollen and red, with small hemorrhages. The upper part often suffers most, so the lower field is lost. The retina is not white, because the central artery is open.']] },
  aaion: { pans: ['wall', 'disc', 'front'], s: [[0, 'Before', 'The same short arteries feed the disc and part of the choroid.'], [.08, 'Weeks', 'Immune cells and giant cells enter the artery wall. The lining thickens and the channel narrows. Vision may go dark for minutes.'], [.42, 'Suddenly', 'The arteries close completely.'], [.65, 'Hours', 'The disc has no blood at all, so it swells white instead of red. Almost all fibers die. The other eye has the same disease, so it is at risk too.']] },
  papi: { pans: ['disc', 'front'], s: [[0, 'Before', 'The nerve is wrapped in the same fluid as the brain. Material flows along its fibers in both directions.'], [.1, 'Days', 'Pressure around the brain rises and is passed down the sleeve to the back of the eye.'], [.35, 'Days to weeks', 'Transport along the fibers jams at the disc. The fibers swell, on both sides. Flow is only slightly reduced, so the fibers still work.'], [.7, 'Weeks', 'The swollen disc pushes the retina aside, which enlarges the blind spot. On bending, flow dips for seconds and vision grays out.']] },
  on: { pans: ['fiber', 'path'], s: [[0, 'Before', 'Myelin lets signals jump along the nerve fibers.'], [.08, 'Days', 'Immune cells enter the nerve behind the eye and strip the myelin. The nerve swells, and moving the eye hurts.'], [.4, 'About a week', 'Signals slow down or die out. Fine and color vision in the center suffer first. The disc looks normal because the damage is behind it.'], [.7, 'Weeks to months', 'Inflammation settles and part of the myelin returns, so vision often recovers.']] },
  chiasm: { pans: ['path', 'mri'], s: [[0, 'Before', 'A pituitary tumor has grown quietly below the chiasm.'], [.22, 'Minutes', 'It bleeds into itself and swells at once.'], [.4, 'Hours', 'It pushes up into the middle of the chiasm. The crossing fibers, which carry both outer fields, stop working first.'], [.7, 'Hours to days', 'The fibers that do not cross are spared. The gland itself is also damaged, so cortisol can fall.']] },
  occ: { pans: ['vessel', 'mri', 'path'], s: [[0, 'Before', 'The posterior cerebral artery feeds the visual cortex.'], [.12, 'Seconds', 'An embolus, often from the heart, blocks it on the left. Everything to the right disappears in both eyes.'], [.25, 'Hours', 'The cortex dies from the middle outward and turns bright on DWI.'], [.65, 'Hours to a day', 'The pole may survive on blood from the middle cerebral artery, which spares the center of vision. The eyes and pupils are untouched.']] },
  tip: { pans: ['vessel', 'mri', 'path'], s: [[0, 'Before', 'The pole at the back of the occipital lobe serves only the center of vision.'], [.12, 'Seconds', 'A small embolus blocks the last branch, right at the pole.'], [.25, 'Hours', 'A small area dies.'], [.65, 'Hours to a day', 'The gap in vision is small, beside the center, and the same in both eyes.']] },
  temp: { pans: ['vessel', 'mri', 'path'], s: [[0, 'Before', 'Fibers for the upper field loop through the temporal lobe.'], [.12, 'Seconds', 'An embolus blocks the lower branch of the middle cerebral artery.'], [.25, 'Hours', 'The temporal lobe dies, and the loop with it.'], [.65, 'Hours to a day', 'The upper quarter is lost on the opposite side, in both eyes.']] },
  par: { pans: ['vessel', 'mri', 'path'], s: [[0, 'Before', 'Fibers for the lower field run straight back through the parietal lobe.'], [.12, 'Seconds', 'An embolus blocks a parietal branch of the middle cerebral artery.'], [.25, 'Hours', 'The parietal lobe dies, and these fibers with it.'], [.65, 'Hours to a day', 'The lower quarter is lost on the opposite side, in both eyes.']] },
  cort: { pans: ['vessel', 'mri', 'path'], s: [[0, 'Before', 'The basilar artery splits into the two arteries that feed both visual cortices.'], [.12, 'Seconds', 'An embolus stops at the split and blocks both sides at once.'], [.25, 'Hours', 'Both visual cortices die.'], [.65, 'Hours to a day', 'Signals arrive from healthy eyes, and nothing receives them. The pupils still react, because their fibers leave earlier.']] },
  vbtia: { pans: ['vessel', 'mri', 'path'], s: [[0, 'Before', 'The basilar artery is narrowed by plaque.'], [.12, 'Seconds', 'Flow drops in both posterior cerebral arteries. Both eyes dim together.'], [.3, 'Minutes', 'The cortex stops working, but it is still alive. The brainstem is short of blood too, which adds vertigo or slurred speech.'], [.62, 'After a few minutes', 'Flow returns and nothing is lost. MRI can be normal.']] },
  aura: { pans: ['cortex', 'mri'], s: [[0, 'Start', 'A group of neurons at the back of the brain discharges by itself.'], [.08, 'First minutes', 'The discharge spreads to its neighbors, about 3 mm each minute. The front of the wave makes the shimmering zigzag.'], [.4, '5 to 20 minutes', 'Behind the front, neurons are silent for a while. That is the blind patch.'], [.8, 'By 60 minutes', 'The wave runs out and the neurons recover. No artery is blocked.']] },
  seiz: { pans: ['cortex', 'mri'], s: [[0, 'Before', 'A small, irritable patch lies in the visual cortex.'], [.1, 'Seconds', 'Its neurons fire together, over and over. Colored circles appear at the same place each time.'], [.35, 'Under a minute', 'Neighbors join in, and the circles multiply or move.'], [.75, 'After', 'The neurons are exhausted for a while. Vision may be dim, and a headache may follow.']] },
  pres: { pans: ['leak', 'mri'], s: [[0, 'Before', 'Small arteries tighten when blood pressure rises, which protects the capillaries.'], [.08, 'Hours', 'Pressure climbs too high or the lining is damaged. The arteries at the back of the brain give way first.'], [.35, 'Hours', 'The joints between the wall cells open, and water leaks into the tissue.'], [.75, 'Days', 'It is swelling, not cell death. That is why FLAIR is bright, DWI mostly is not, and vision usually returns. Some patients are left with damage.']] },
  rd: { pans: ['globe', 'front', 'layers'], s: [[0, 'Before', 'The gel inside the eye shrinks with age and pulls on the retina, which causes flashes.'], [.2, 'Minutes', 'It tears the retina. A few drops of blood and pigment appear as floaters.'], [.3, 'Hours to days', 'Fluid slips through the tear and lifts the retina off the layer that feeds it.'], [.65, 'Days', 'The detachment spreads. The lifted part stops working, and a shadow grows from the opposite side. If the fovea lifts, acuity falls.']] },
  vh: { pans: ['globe', 'front'], s: [[0, 'Weeks before', 'Starved retina, from diabetes or an old vein occlusion, grows new vessels. They are thin and stick to the gel.'], [.34, 'In a moment', 'The gel tugs and a vessel breaks.'], [.42, 'Minutes', 'Blood runs into the gel and swirls when the eye moves.'], [.75, 'Hours', 'Light cannot get in, and you cannot see in. The retina behind it may be healthy, so there is no RAPD.']] },
  acg: { pans: ['angle'], s: [[0, 'Before', 'Fluid is made behind the iris, passes through the pupil and drains in the angle.'], [.1, 'Minutes', 'In a small eye with a half-open pupil, the iris sticks to the lens. Fluid collects behind it.'], [.25, 'Minutes to hours', 'The iris bulges forward and closes the drain.'], [.5, 'Hours', 'Pressure climbs. The cornea fills with water, which blurs vision and puts colored rings around lights. The iris muscle is starved and the pupil stays half open.']] },
  func: { pans: ['fiber', 'path'], s: [[0, 'All the time', 'The eye, the nerves and the visual cortex are intact, and every signal arrives.'], [.5, 'All the time', 'The change is in how the brain uses these signals, not in the pathway. That is why pupils, stereo vision and MRI are normal. If an eye or brain disease is there too, both need care.']] },
};
export const stage = (id, t) => { const s = STORY[id].s; let k = 0; for (let i = 0; i < s.length; i++) if (t >= s[i][0] - 1e-6) k = i; return k; };
