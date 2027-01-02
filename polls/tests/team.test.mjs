import test from 'node:test';
import assert from 'node:assert/strict';
import './hooks.mjs';
const M = await import('../../assets/mock/team.js'), { OCC, ASP } = await import('../../simulators/code-stroke/cases.js'), { band } = await import('../../simulators/code-stroke/engine.js');
const LYTIC = ['pressure', 'branch', 'walk', 'late', 'tongue', 'basilar', 'stay'], BED = { mild: 'unit', sugar: 'obs' };
/* A team that does everything its phones offer, and nothing else. extra: [minute, surprise]. skipTell: facts that nobody says */
function team(id, roles, { extra = [], silent = [], until = 1500, lytic, stop = false, force = false } = {}) {
  const here = new Set(roles), T = M.create(id), log = [], c = T.c, press = (who, a, o) => { const e = [T.k, who, a, ...(o ? [o] : [])]; log.push(e); M.apply(T, e); }, give = lytic ?? LYTIC.includes(id), X = [...extra];
  while (!T.s.over && T.k < until) {
    M.advance(T, T.k + 5); while (X.length && T.k >= X[0][0] * 10) press(0, X.shift()[1]);
    roles.forEach((role, i) => {
      const V = M.phone(T, role, here), w = i + 1;
      for (const f of V.say) if (!silent.includes(f.id)) press(w, 'tell', { n: f.n });
      for (const q of V.family) press(w, q);
      for (const x of V.now) if (!x.why && !(x.id === 'angio' && !c.evt) && !(x.id === 'asa') && !(x.id === 'prep' && !give) && !(x.id === 'ctp' && id !== 'late')) press(w, x.id);
      for (const k of V.cards) {
        if (k.id === 'r-blood') press(w, 'r-blood', { n: c.blood ? 1 : 0 }); if (k.id === 'r-asp') press(w, 'r-asp', { n: ASP.indexOf(c.read.asp) }); if (k.id === 'r-occ') press(w, 'r-occ', { n: OCC.indexOf(c.read.occ), z: 12 });
        if (k.id === 'nic') press(w, 'nic', { goal: c.blood ? '135' : '175' }); if (k.id === 'order' && !(T.surprises.some(x => x.id === 'x-surg' || x.id === 'x-gi') && T.did[T.weigh] == null) && (id !== 'late' || T.facts.some(f => f.id === 'ctp' && f.told != null)) && !(c.glu < 60 && !T.s.after)) press(w, 'order', { n: give && (force || !c.pills && !(stop && T.surprises.length)) ? 1 : 0 });
        if (k.id === 'order2' && !force && T.order && (stop && T.surprises.length || T.facts.some(f => f.id === 'pills' && f.told != null))) press(w, 'order', { n: 0 });
        if (k.id === 'dose' && /\d/.test(k.text)) press(w, 'dose', { mg: band(c.kg) }); if (k.id === 'lytic' && T.s.bp[0] < 184 && T.s.bp[1] < 109) press(w, 'lytic'); if (k.id === 'recheck') press(w, 'hold');
        if (k.id === 'send') { if (T.s.event) continue; if (c.evt) { if (T.s.at.angio != null && (!give || c.pills || stop && T.surprises.length || T.s.lytic)) press(w, 'go'); } else if (T.s.lytic ? T.s.t > T.s.lytic.t + 4 : c.blood ? (T.s.at.vitk != null || !(c.inr > 1.7)) && T.s.at.nic != null && T.s.at.nsgy != null : T.s.at.dapt != null && !c.sugarless || T.s.fixed && T.s.reglu && T.s.after) press(w, BED[id] || 'icu'); }
      }
    });
  }
  return { T, log, D: M.debrief(T) };
}
const TEAMS = { alone: ['lead'], two: ['lead', 'nurse'], three: ['lead', 'nurse', 'scan'], four: ['lead', 'nurse', 'scan', 'pharm'], five: ['lead', 'nurse', 'scan', 'pharm', 'family'], twelve: ['lead', 'nurse', 'scan', 'pharm', 'family', 'watch', 'nurse', 'scan', 'pharm', 'watch', 'lead', 'watch'], 'without a leader': ['nurse', 'pharm'] };
for (const [name, roles] of Object.entries(TEAMS)) test(`every patient can be treated well by a team: ${name}`, () => {
  for (const c of M.CASES) { const { T, D } = team(c.id, roles); assert.ok(T.s.over, c.id + ' ends'); assert.deepEqual(D.unsafe, [], c.id); assert.deepEqual(D.missed.filter(r => r.key).map(r => r.t), [], c.id); assert.ok(D.missed.length <= 2, `${c.id}: ${D.missed.map(r => r.t)}`); }
});
test('every screen gets the same patient from the list, also one that comes late', () => {
  for (const id of ['pressure', 'branch', 'warfarin']) { const { T, log } = team(id, TEAMS.five, { extra: [[3, 'x-bp'], [6, 'x-iv']] }), R = M.replay(id, JSON.parse(JSON.stringify(log)), T.k); assert.deepEqual(JSON.parse(JSON.stringify([R.s, R.facts, R.feed])), JSON.parse(JSON.stringify([T.s, T.facts, T.feed]))); }
});
test('the pressure drug can be made ready before the CT, but not started until the CT was read out', () => {
  const T = M.create('pressure'), here = new Set(['lead', 'nurse', 'scan', 'pharm']), ids = () => { const V = M.phone(T, 'nurse', here); return [...V.now, ...V.more, ...V.cards].map(x => x.id); };
  assert.ok(ids().includes('bpr')); assert.ok(!ids().includes('nic') && !ids().includes('lab')); M.apply(T, [1, 2, 'nic', { goal: '175' }]); M.apply(T, [1, 2, 'lab']); M.apply(T, [1, 2, 'bpr']); M.advance(T, 30); assert.equal(T.s.orders.length, 0); assert.ok(T.ready != null); assert.ok(ids().includes('wait'));
  M.apply(T, [30, 3, 'ct']); M.advance(T, 75); assert.ok(T.s.at.ct != null); assert.ok(!ids().includes('nic'), 'done but not read out'); M.apply(T, [75, 3, 'r-blood', { n: 0 }]); assert.ok(ids().includes('nic')); M.apply(T, [76, 2, 'nic', { goal: '175' }]); M.advance(T, 100); assert.ok(T.s.at.nic != null);
});
test('what one person finds out stays on that phone until it is said', () => {
  const T = M.create('doac'), here = new Set(['lead', 'nurse', 'scan', 'pharm']); M.apply(T, [0, 4, 'meds']); M.advance(T, 20);
  assert.ok(M.phone(T, 'pharm', here).say.some(f => /Apixaban/.test(f.title))); for (const r of ['lead', 'nurse', 'scan']) assert.ok(!JSON.stringify(M.phone(T, r, here)).includes('pixaban'), r); assert.ok(!M.known(T).length);
  M.apply(T, [20, 4, 'tell', { n: T.facts.findIndex(f => f.id === 'meds') }]); assert.equal(M.known(T).length, 1);
});
test('the read-back before the dose repeats only what was said', () => {
  const T = M.create('pressure'); M.apply(T, [0, 1, 'wt']); M.advance(T, 20); T.order = 1; T.dose = { drug: 'tnk', mg: 17.5 }; const at = k => M.readback(T).find(x => x[0] === k)[1];
  assert.equal(at('Weight'), 'Nobody has said it'); M.apply(T, [20, 2, 'tell', { n: T.facts.findIndex(f => f.id === 'wt') }]); assert.equal(at('Weight'), '62 kg'); assert.equal(at('Drugs'), 'Nobody has said it');
});
test('each surprise can be handled, and the review says how long it took', () => {
  for (const [id, x, t] of [['walk', 'x-bp', 6], ['pressure', 'x-iv', 5], ['pressure', 'x-scan', 0], ['pressure', 'x-pills', 7], ['walk', 'x-air', 4], ['walk', 'x-bleed', 8], ['walk', 'x-tongue', 8]]) {
    const { D, T } = team(id, TEAMS.four, { extra: [[t, x]] }); assert.equal(D.surprises.length, 1, `${x} happened, dose at ${T.s.lytic?.t}`); assert.ok(D.surprises[0].took != null, `${x} was handled`); assert.deepEqual(D.unsafe, [], x); assert.ok(T.s.over, x);
  }
});
test('a surprise that nobody passes on ends in a dose that should not have been given', () => {
  const { D, T } = team('pressure', TEAMS.five, { extra: [[4, 'x-pills']], silent: ['pills'] }); assert.ok(!T.s.lytic || D.unsafe.length); assert.equal(D.surprises[0].took, null); assert.ok(D.slow.some(f => /Apixaban/.test(f.title)));
});
test('nobody has too much on the phone at once', () => {
  for (const c of M.CASES) { const here = new Set(TEAMS.five), T = M.create(c.id); for (const r of here) { const V = M.phone(T, r, here); assert.ok(V.now.length + V.cards.length + V.say.length + V.family.length <= 6, `${c.id} ${r}: ${V.now.map(x => x.id)}`); } }
});
test('asking for the angiography suite again and again does not pile up the same answer', () => {
  const T = M.create('warfarin'); M.apply(T, [0, 1, 'cta']); for (let k = 5; k < 600; k += 5) { M.advance(T, k); if (T.s.at.ct != null && !T.s.at.angio) M.apply(T, [k, 1, 'angio']); M.apply(T, [k, 1, 'ct']); if (k > 200) M.apply(T, [k, 1, 'go']); }
  assert.equal(T.facts.filter(f => f.id === 'no' && f.told == null).length, 1);
});
const last = r => r.D.surprises[0];
test('the new surprises before the dose reach the right treatment', () => {
  for (const [id, x, t, given] of [['pressure', 'x-warf', 4, false], ['walk', 'x-warf', 4, false], ['pressure', 'x-time', 3, false], ['pressure', 'x-surg', 4, true], ['walk', 'x-gi', 3, true], ['walk', 'x-asks', 3, true], ['walk', 'x-seiz', 3, true], ['pressure', 'x-seiz', 1, true], ['pressure', 'x-ctb', 0, false], ['wake', 'x-ctb', 1, false], ['tongue', 'x-ctb', 1, false], ['late', 'x-ctb', 1, false]]) {
    const r = team(id, TEAMS.five, { extra: [[t, x]], stop: !given }), { D, T } = r, n = `${id} ${x}`; assert.equal(D.surprises.length, 1, n); assert.ok(last(r).took != null, `${n} was handled`); assert.equal(!!T.s.lytic, given, n); assert.deepEqual(D.unsafe, [], n); assert.deepEqual(D.missed.filter(m => m.key).map(m => m.t), [], n); assert.ok(T.s.over, n);
  }
});
test('a thrombolytic that no longer fits is called unsafe, or the key step missed', () => {
  for (const [id, x, t] of [['pressure', 'x-warf', 4], ['pressure', 'x-time', 3], ['pressure', 'x-pills', 4]]) {
    const { D, T } = team(id, TEAMS.five, { extra: [[t, x]], force: true }); assert.ok(T.s.lytic, x); assert.ok(D.unsafe.length || D.missed.some(m => m.key), x); }
});
test('with surgery or an ulcer, both choices are open', () => {
  for (const x of ['x-surg', 'x-gi']) { const { D, T } = team('pressure', TEAMS.five, { extra: [[4, x]], stop: true }); assert.ok(!T.s.lytic); assert.deepEqual(D.unsafe, []); assert.deepEqual(D.missed.filter(m => m.key), []); assert.ok(!D.times.some(t => /Thrombolytic/.test(t.t))); }
});
test('a surprise that does not fit yet waits, and can be taken back', () => {
  for (const x of ['x-bleed', 'x-tongue', 'x-drop']) { const r = team(x === 'x-drop' ? 'pressure' : 'walk', TEAMS.five, { extra: [[0, x]] }); assert.equal(r.D.surprises.length, 1, x); assert.ok(last(r).took != null, x); if (x !== 'x-drop') assert.ok(r.D.surprises[0].t >= r.D.times.find(t => /Thrombolytic/.test(t.t)).v + 3, x); assert.deepEqual(r.D.unsafe, [], x);
    const R = M.replay(r.T.c.id, JSON.parse(JSON.stringify(r.log)), r.T.k); assert.deepEqual(JSON.parse(JSON.stringify([R.s, R.facts, R.feed, R.surprises])), JSON.parse(JSON.stringify([r.T.s, r.T.facts, r.T.feed, r.T.surprises]))); }
  assert.equal(team('walk', TEAMS.five, { extra: [[0, 'x-bleed'], [2, 'x-bleed']] }).D.surprises.length, 0);
  const T = M.create('walk'); M.apply(T, [0, 0, 'x-tongue']); assert.ok(M.surprises(T).find(x => x.id === 'x-tongue').armed); assert.equal(T.surprises.length, 0);
});
test('a new start time stays out of sight until somebody says it', () => {
  const T = M.create('pressure'), here = new Set(TEAMS.five); M.apply(T, [0, 1, 'lkw']); M.apply(T, [1, 1, 'tell', { n: T.facts.findIndex(f => f.id === 'lkw') }]); const before = M.heard(T); M.apply(T, [20, 0, 'x-time']);
  assert.ok(Math.abs(M.heard(T) - before) < 3); assert.ok(M.phone(T, 'family', here).say.some(f => f.id === 'early')); assert.ok(!M.phone(T, 'lead', here).say.some(f => f.id === 'early')); M.apply(T, [21, 5, 'tell', { n: T.facts.findIndex(f => f.id === 'early') }]); assert.ok(M.heard(T) > 270); assert.ok(!M.known(T).some(f => f.id === 'lkw'));
});
test('the instructor can change the monitor and write a surprise', () => {
  const T = M.create('walk'), here = new Set(TEAMS.five); M.apply(T, [5, 0, 'x-set', { a: 999, b: 120, x: 86 }]); assert.deepEqual(T.s.bp, [260, 120]); assert.ok(M.phone(T, 'nurse', here).now.some(x => x.id === 'o2')); M.advance(T, 20); assert.ok(T.s.v.spo2 <= 88);
  M.apply(T, [21, 0, 'x-own', { s: 'The pump alarm rings', to: 'nurse' }]); assert.ok(M.phone(T, 'nurse', here).say.some(f => /pump/.test(f.title))); assert.ok(!M.phone(T, 'lead', here).say.length || !JSON.stringify(M.phone(T, 'lead', here).say).includes('pump'));
  M.apply(T, [22, 0, 'x-own', { s: 'The lights go out' }]); assert.equal(T.feed.at(-1).title, 'The lights go out'); assert.equal(M.debrief(T).surprises.filter(x => x.own).length, 3); M.apply(T, [23, 0, 'x-set', {}]); assert.equal(T.surprises.length, 3);
});
test('when a surprise ends the code before the artery is opened, the review does not blame the team', () => {
  for (const x of ['x-bleed', 'x-tongue']) { const { D } = team('pressure', TEAMS.five, { extra: [[0, x]] }); assert.ok(!D.missed.some(m => m.key), x); assert.ok(!D.times.some(t => t.t === 'Groin puncture'), x); }
});
test('nobody can start an unlisted action through a surprise', () => { const T = M.create('walk'); for (const id of ['x-nothing', 'constructor', 'toString']) M.apply(T, [1, 0, id]); assert.equal(T.surprises.length, 0); });
test('a thrombolytic after a CT with blood is called unsafe', () => {
  const T = M.create('pressure'), p = (k, a, o) => M.apply(T, [k, 1, a, ...(o ? [o] : [])]); M.apply(T, [0, 0, 'x-ctb']); for (const a of ['ct', 'iv', 'wt', 'glu']) p(0, a); p(80, 'r-blood', { n: 1 }); p(80, 'nic', { goal: '135' }); p(200, 'order', { n: 1 }); p(200, 'dose', { mg: 15.5 }); p(200, 'lytic'); M.advance(T, 400);
  const D = M.debrief(T); assert.ok(D.unsafe.some(t => /hemorrhage/.test(t) && !/your own reading/.test(t))); assert.ok(D.harm.length); assert.ok(!JSON.stringify([D, T.feed]).includes('warfarin'), 'no word about warfarin');
});
test('the big screen does not keep an old answer beside the new one', () => {
  for (const [x, old, now] of [['x-surg', 'risk', 'risk2'], ['x-warf', 'meds', 'pills']]) { const T = M.create('pressure'), say = id => M.apply(T, [T.k, 1, 'tell', { n: T.facts.findIndex(f => f.id === id) }]); M.apply(T, [0, 1, old]); say(old); assert.ok(M.known(T).some(f => f.id === old)); M.apply(T, [2, 0, x]); assert.ok(M.known(T).some(f => f.id === old)); say(now); assert.deepEqual(M.known(T).map(f => f.id), [now]); }
});
test('no sentence of the review is left without its reason when the treatment starts just after the patient left', () => {
  for (const blood of [['warfarin'], ['pressure', 'x-ctb']]) { const T = M.create(blood[0]), p = (k, a, o) => M.apply(T, [k, 1, a, ...(o ? [o] : [])]); if (blood[1]) M.apply(T, [0, 0, blood[1]]); for (const a of ['ct', 'iv', 'glu', 'meds']) p(0, a); p(80, 'r-blood', { n: 1 }); p(81, 'icu'); p(82, 'anyway'); p(83, 'nic', { goal: '135' }); M.advance(T, 900); assert.ok(T.s.over, blood[0]); assert.ok(!/while \.|while\s+The/.test(JSON.stringify(T.s.harm))); }
});
