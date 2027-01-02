import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import * as E from '../engine.js';
import { CASES, SOURCES, byId } from '../cases.js';

const play = (id, script) => {
  const s = E.create(byId(id));
  for (const step of script) {
    if (typeof step === 'number') { E.tick(s, step); continue; }
    const [act, opt, force] = [].concat(step);
    const r = E.act(s, act, opt, force !== false);
    if (r === false) throw new Error(`${id}: ${act} was blocked: ${E.block(s, act)}`);
    E.tick(s, 0.5);
  }
  return s;
};
const titles = s => E.review(s).map(r => r.title);
const ok = (s, t) => { const r = E.review(s).find(x => x.title.startsWith(t)); assert.ok(r, `no step "${t}" in: ${titles(s).join(' | ')}`); return r.ok; };
const kinds = P => (Array.isArray(P) ? P : []).map(p => p.k);

test('every case starts, and its scan key has a sheet', () => {
  for (const c of CASES) {
    const s = E.create(c);
    assert.equal(s.t, 0);
    assert.ok(s.log.length >= 2);
    assert.ok(['deep', 'lobar', 'xa', 'ivh', 'vka', 'apl', 'cereb'].includes(c.scan), c.id);
    assert.ok(c.vol > 0 && c.gcs >= 3 && c.gcs <= 15, c.id);
    assert.ok(c.opText.none, `${c.id} needs opText.none`);
  }
});

test('a dependency blocks an order until it is met', () => {
  const s = E.create(byId('deep'));
  assert.equal(E.block(s, 'cta'), 'Needs IV access');
  assert.equal(E.act(s, 'cta'), false);
  assert.equal(E.block(s, 'ct'), '');
});

test('warfarin: PCC with vitamin K inside the hour passes, plasma does not', () => {
  const good = play('vka', [['ct'], 6, ['iv'], ['meds'], ['inr'], 6, ['stopac'], ['pcc', { dose: 'a' }], 8, ['vitk'], ['nic', { goal: '135' }], ['nsgy'], 40, ['icu'], 60]);
  assert.equal(ok(good, 'Reversing'), true);
  assert.equal(good.rev <= 60, true);
  const bad = play('vka', [['ct'], 6, ['iv'], 70, ['ffp'], 60]);
  assert.equal(ok(bad, 'Reversing'), false);
  const s = E.create(byId('vka'));
  E.act(s, 'ct'); E.tick(s, 8); E.act(s, 'iv'); E.tick(s, 3);
  assert.ok(kinds(E.act(s, 'ffp')).includes('ffp'), 'plasma should draw an objection');
});

test('apixaban: andexanet is refused and PCC at 50 units/kg is the answer', () => {
  const s = E.create(byId('xa'));
  E.act(s, 'ct'); E.tick(s, 8); E.act(s, 'iv'); E.tick(s, 3);
  assert.ok(kinds(E.act(s, 'andex')).includes('andex'));
  assert.ok(kinds(E.act(s, 'pcc', { dose: 'a' })).includes('dose'));
  assert.equal(E.act(s, 'pcc', { dose: 'c' }), true);
  E.tick(s, 10);
  assert.equal(E.reversed(s), true);
  assert.equal(kinds(E.act(s, 'ida')).includes('rev'), true);
});

test('antiplatelet: platelets draw the PATCH objection and are scored as a miss', () => {
  const s = E.create(byId('apl'));
  E.act(s, 'ct'); E.tick(s, 8); E.act(s, 'iv'); E.tick(s, 3);
  assert.ok(kinds(E.act(s, 'plt')).includes('patch'));
  E.act(s, 'plt', null, true); E.tick(s, 25);
  assert.equal(ok(s, 'Platelets'), false);
  const clean = play('apl', [['ct'], 8, ['iv'], ['nic', { goal: '135' }], ['nsgy'], 40, ['ipc'], ['icu'], 60]);
  assert.equal(ok(clean, 'Platelets'), true);
});

test('blood pressure falls toward the goal and the band is recorded', () => {
  const s = E.create(byId('deep'));
  E.act(s, 'iv'); E.tick(s, 3);
  E.act(s, 'nic', { goal: '135' }, true);
  E.tick(s, 60);
  assert.ok(s.bp[0] < 150, `systolic stayed at ${s.bp[0]}`);
  assert.ok(s.hit130 != null, 'never reached the band');
});

test('a hematoma grows when nothing is done, and less when it is', () => {
  const idle = E.create(byId('vka'));
  E.tick(idle, 180);
  const treated = play('vka', [['ct'], 6, ['iv'], ['pcc', { dose: 'a' }], 8, ['nic', { goal: '135' }], 170]);
  assert.ok(idle.vol > treated.vol + 3, `${idle.vol} vs ${treated.vol}`);
  assert.ok(idle.harm.some(h => h.k === 'grow'), 'the untreated clot should grow');
});

test('lobar: minimally invasive evacuation is the right operation and conventional craniotomy is not', () => {
  const good = play('lobar', [['ct'], 8, ['iv'], ['nic', { goal: '135' }], ['nsgy'], 10, ['mis'], 120]);
  assert.equal(ok(good, 'The operation'), true);
  const worse = play('lobar', [['ct'], 8, ['iv'], ['nsgy'], 10, ['conv'], 120]);
  assert.equal(ok(worse, 'The operation'), false);
  const none = play('lobar', [['ct'], 8, ['iv'], ['nic', { goal: '135' }], 450]);
  assert.equal(ok(none, 'The operation'), false);
  assert.ok(none.harm.some(h => h.k === 'hern'), 'the unoperated lobar clot should herniate');
});

test('cerebellar: the suboccipital route is accepted, the supratentorial ones are questioned', () => {
  const s = E.create(byId('cereb'));
  E.act(s, 'ct'); E.tick(s, 8); E.act(s, 'nsgy'); E.tick(s, 4);
  assert.ok(kinds(E.act(s, 'mis')).includes('route'));
  const good = play('cereb', [['ct'], 8, ['nsgy'], 6, ['post'], 120]);
  assert.equal(ok(good, 'The cerebellar'), true);
  const late = play('cereb', [['ct'], 8, ['nsgy'], 300]);
  assert.ok(late.harm.some(h => h.k === 'hern'));
});

test('flooded ventricles: a drain lifts the coma scale and alteplase is scored', () => {
  const s = E.create(byId('ivh'));
  E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 6); E.act(s, 'nic', { goal: '135' }, true); E.act(s, 'nsgy'); E.tick(s, 5);
  const before = s.gcs;
  E.act(s, 'evd'); E.tick(s, 36);
  assert.ok(s.drained != null, 'the drain never went in');
  assert.ok(s.gcs > before, `the drain should lift the coma scale, got ${s.gcs} from ${before}`);
  E.act(s, 'ivtpa'); E.tick(s, 12);
  assert.equal(ok(s, 'The drain'), true);
  const none = play('ivh', [['ct'], 8, ['iv'], 200]);
  assert.equal(ok(none, 'The drain'), false);
  assert.ok(none.harm.some(h => h.k === 'hydro'));
});

test('a CT angiogram is expected in every patient, never called a wasted test', () => {
  for (const c of CASES) {
    assert.ok(c.ctarep && c.ctarep.length > 20, `${c.id} needs an angiogram report`);
    const s = E.create(c);
    E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 8);
    assert.equal(E.act(s, 'cta'), true, `${c.id}: the angiogram should go straight through`);
    E.tick(s, 12);
    assert.equal(s.waste.some(w => w.id === 'cta'), false, `${c.id}: the angiogram must not be scored as waste`);
    assert.ok(s.log.some(l => l.title.includes('CT angiogram')), `${c.id}: no angiogram report`);
    const r = E.review(s).find(x => x.title === 'The CT angiogram');
    assert.ok(r && r.ok, `${c.id}: the angiogram should be scored as right`);
  }
  const none = E.create(byId('deep'));
  E.act(none, 'ct'); E.tick(none, 400);
  assert.equal(E.review(none).find(x => x.title === 'The CT angiogram').ok, false);
});

test('an angiogram ordered late is still the right call', () => {
  const s = E.create(byId('deep'));
  E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 200);
  assert.equal(E.act(s, 'cta'), true);
  E.tick(s, 12);
  assert.equal(s.waste.length, 0);
});

test('things the guideline advises against all draw an objection', () => {
  const s = E.create(byId('deep'));
  E.act(s, 'ct'); E.tick(s, 8); E.act(s, 'iv'); E.act(s, 'nsgy'); E.tick(s, 4);
  for (const id of ['dex', 'lev', 'cool', 'ins', 'stock', 'rfa', 'ddavp', 'trach', 'lavage', 'nip', 'hyd', 'dnar']) {
    const r = E.act(s, id);
    assert.ok(Array.isArray(r) && r.length, `${id} should be questioned`);
  }
});

test('a deep bleed with no anticoagulant is questioned if given PCC', () => {
  const s = E.create(byId('deep'));
  E.act(s, 'ct'); E.tick(s, 8); E.act(s, 'iv'); E.tick(s, 3);
  assert.ok(kinds(E.act(s, 'pcc', { dose: 'a' })).includes('rev'));
});

test('lowering the pressure below the band is questioned, and a crash is recorded', () => {
  const s = E.create(byId('deep'));
  E.act(s, 'iv'); E.tick(s, 3); E.act(s, 'nic', { goal: '135' }, true); E.tick(s, 70);
  assert.ok(kinds(E.act(s, 'lab')).includes('low'), 'below the band, more drug should be questioned');
  s.bp[0] = 118; s.aim = 108;
  E.tick(s, 20);
  assert.ok(s.harm.some(h => h.k === 'crash'), 'a large fall should be recorded');
});

test('a general ward is questioned for a sick patient and the review marks the bed', () => {
  const s = play('ivh', [['ct'], 8, ['iv'], ['nsgy'], 8, ['evd'], 40]);
  assert.ok(kinds(E.act(s, 'ward')).some(k => k === 'bed'));
  const good = play('deep', [['ct'], 8, ['iv'], ['nic', { goal: '135' }], ['nsgy'], 50, ['icu'], 30]);
  assert.equal(ok(good, 'The right bed'), true);
});

test('skip moves the clock forward and the day ends at 24 hours', () => {
  const s = E.create(byId('deep'));
  const t0 = s.t;
  E.skip(s);
  assert.ok(s.t > t0);
  E.tick(s, 1500);
  assert.equal(s.over, true);
  assert.ok(s.t <= 1440.0001);
});

test('above 220 the first target is a careful fall, not the band', () => {
  const c = byId('deep');
  assert.ok(c.bp[0] > 220, 'the deep case should start above 220');
  const s = E.create(c);
  E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 8);
  assert.ok(kinds(E.act(s, 'nic', { goal: '135' })).includes('fast'), 'a jump to 130 should be questioned above 220');
  assert.equal(E.act(s, 'nic', { goal: '160' }), true);
  E.tick(s, 60);
  assert.ok(s.hit160 != null, 'the careful fall was never reached');
  const m = E.metrics(s).find(x => x.k === 'bptarget');
  assert.ok(m.t.includes('30 percent'), m.t);
  assert.equal(ok(s, 'Pressure lowered carefully'), true);
  // 220 exactly is still the ordinary band
  const mild = E.create(byId('vka'));
  assert.ok(mild.c.bp[0] <= 220);
  assert.ok(E.metrics(mild).find(x => x.k === 'bptarget').t.includes('130 to 140'));
});

test('a pressure that crashes loses the blood pressure step', () => {
  const s = E.create(byId('vka'));
  E.act(s, 'iv'); E.tick(s, 3); E.act(s, 'nic', { goal: '135' }, true); E.tick(s, 40);
  assert.equal(ok(s, 'Pressure to 130'), true);
  s.bp[0] = 96; s.aim = 95; E.tick(s, 20);
  assert.ok(s.harm.some(h => h.k === 'crash'));
  assert.equal(ok(s, 'Pressure to 130'), false);
});

test('a drain alone gets full credit, and alteplase has its own conditions', () => {
  const only = E.create(byId('ivh'));
  E.act(only, 'ct'); E.act(only, 'iv'); E.tick(only, 8); E.act(only, 'nsgy'); E.tick(only, 4);
  E.act(only, 'evd'); E.tick(only, 40);
  assert.equal(ok(only, 'The drain'), true);
  assert.equal(ok(only, 'Alteplase down the drain, or not'), true, 'a drain alone should be a complete answer');
  // straight to alteplase, with nothing checked
  const rash = E.create(byId('ivh'));
  E.act(rash, 'ct'); E.act(rash, 'iv'); E.tick(rash, 8); E.act(rash, 'nsgy'); E.tick(rash, 4);
  E.act(rash, 'evd'); E.tick(rash, 40);
  const P = E.act(rash, 'ivtpa');
  assert.deepEqual(kinds(P).sort(), ['lesion', 'share', 'stable']);
  E.act(rash, 'ivtpa', null, true); E.tick(rash, 14);
  assert.equal(ok(rash, 'Alteplase down the drain, or not'), false);
  // done properly
  const good = E.create(byId('ivh'));
  E.act(good, 'ct'); E.act(good, 'iv'); E.tick(good, 8); E.act(good, 'cta'); E.act(good, 'nsgy'); E.tick(good, 8);
  E.act(good, 'evd'); E.act(good, 'fam'); E.tick(good, 40); E.act(good, 'ct2'); E.tick(good, 8);
  assert.equal(E.act(good, 'ivtpa'), true, 'with everything in place there should be no objection');
  E.tick(good, 12);
  assert.equal(ok(good, 'Alteplase down the drain, or not'), true);
});

test('a do-not-resuscitate order does not stop the rest of the treatment', () => {
  const s = E.create(byId('apl'));
  E.act(s, 'ct'); E.tick(s, 8);
  assert.ok(kinds(E.act(s, 'dnar')).includes('dnar'));
  E.act(s, 'dnar', null, true); E.tick(s, 8);
  assert.equal(E.block(s, 'air'), '', 'an airway must still be available after a do-not-resuscitate order');
  assert.equal(E.block(s, 'nsgy'), '', 'neurosurgery must still be available');
  assert.equal(ok(s, 'A do-not-resuscitate order is not do-not-treat'), true);
  // withholding everything is the class 3 harm
  const w = E.create(byId('apl'));
  E.act(w, 'ct'); E.tick(w, 8);
  assert.ok(kinds(E.act(w, 'limit')).includes('limit'));
  E.act(w, 'limit', null, true); E.tick(w, 6);
  assert.equal(E.block(w, 'nsgy'), 'Care was limited');
  assert.equal(ok(w, 'A do-not-resuscitate order is not do-not-treat'), false);
});

test('a written directive from before today is not a new limit', () => {
  const s = E.create({ ...byId('apl'), directive: true });
  E.act(s, 'ct'); E.tick(s, 8);
  assert.equal(E.act(s, 'dnar'), true, 'an existing directive should not be argued with');
  E.tick(s, 8);
  assert.equal(ok(s, 'Nothing decided too early'), true);
});

test('the stent is held and cardiology are called', () => {
  const s = E.create(byId('apl'));
  E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 8);
  assert.equal(E.act(s, 'stopac'), true);
  assert.equal(E.act(s, 'cards'), true);
  E.tick(s, 8);
  assert.equal(ok(s, 'The stent'), true);
  const none = E.create(byId('deep'));
  E.act(none, 'ct'); E.tick(none, 8);
  assert.ok(kinds(E.act(none, 'cards')).includes('why'), 'no stent, no cardiology call');
  assert.ok(kinds(E.act(none, 'stopac')).includes('rev'), 'nothing to stop');
});

test('the INR can be repeated and reads corrected after the factor concentrate', () => {
  const s = E.create(byId('vka'));
  E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 8); E.act(s, 'inr'); E.tick(s, 5);
  assert.ok(s.log.some(l => l.title.includes('3.4')));
  E.act(s, 'pcc', { dose: 'a' }, true); E.tick(s, 10);
  assert.equal(E.block(s, 'inr'), '', 'the INR should be repeatable');
  E.act(s, 'inr'); E.tick(s, 5);
  assert.ok(s.log.some(l => l.title.includes('1.2')), 'the repeat INR should have corrected');
});

test('glucose is checked but not chased', () => {
  const good = E.create(byId('deep'));
  E.act(good, 'glu'); E.tick(good, 3);
  assert.equal(ok(good, 'The sugar'), true);
  const tight = E.create(byId('deep'));
  E.act(tight, 'glu'); E.act(tight, 'iv'); E.tick(tight, 4);
  E.act(tight, 'ins', null, true); E.tick(tight, 6);
  assert.equal(ok(tight, 'The sugar'), false);
});

test('the review covers every case without throwing, and the metrics are finite', () => {
  for (const c of CASES) {
    const s = play(c.id, [['ct'], 8, ['iv'], ['nsgy'], 40, ['icu'], 60]);
    const R = E.review(s);
    assert.ok(R.length >= 7, c.id);
    for (const r of R) { assert.equal(typeof r.title, 'string'); assert.ok(r.text.length > 20, `${c.id}: ${r.title}`); }
    for (const m of E.metrics(s)) assert.ok(m.at == null || Number.isFinite(m.at), c.id);
  }
});

test('every reference the review cites exists', () => {
  for (const c of CASES) {
    const s = E.create(c);
    E.act(s, 'ct'); E.act(s, 'iv'); E.tick(s, 10); E.act(s, 'cta'); E.tick(s, 20);
    for (const r of E.review(s)) for (const n of r.src) assert.ok(SOURCES[n - 1], `${c.id}: "${r.title}" cites source ${n}, which does not exist`);
    for (const n of c.surgSrc || []) assert.ok(SOURCES[n - 1], `${c.id}: surgSrc ${n}`);
  }
  for (const x of SOURCES) assert.ok(/^https?:\/\//.test(x.u), x.t);
});

test('time and pressure are written the way a person reads them', () => {
  assert.equal(E.span(45), '45 min');
  assert.equal(E.span(95), '1 h 35 min');
  assert.equal(E.hm(610), '10:10');
  const s = E.create(byId('deep'));
  assert.equal(E.bp(s), '232/126');
});

test('a paper named in the review is one of the links under it', () => {
  const named = { 'NICE-SUGAR': /NICE-SUGAR/, PATCH: /PATCH/, 'CLEAR III': /CLEAR III/, 'ANNEXA-I': /ANNEXA-I/, ENRICH: /ENRICH/, '2024 performance measures': /performance and quality measures/, Stockings: /stockings/ };
  let seen = 0;
  for (const c of CASES) {
    const s = E.create(c);
    for (const a of ['ct', 'iv', 'glu', 'evd', 'ivtpa', 'plt', 'ipc']) { E.act(s, a, undefined, true); E.tick(s, 12); }
    for (const r of E.review(s)) for (const [w, re] of Object.entries(named)) if (r.text.includes(w)) { seen++; assert.ok(r.src.some(n => re.test(SOURCES[n - 1].t)), `${c.id}: "${r.title}" names ${w} without linking it`); }
  }
  assert.ok(seen > 10);
  assert.match(readFileSync(new URL('../app.js', import.meta.url), 'utf8'), /SOURCES\[n - 1\]/);
});

test('charcoal is not part of this simulator', () => {
  for (const f of ['engine.js', 'cases.js', 'app.js', 'index.html']) assert.doesNotMatch(readFileSync(new URL('../' + f, import.meta.url), 'utf8'), /charcoal/i);
});

test('the report and the case agree about blood in the ventricles and hydrocephalus', () => {
  const says = c => /blood (?:fills|filling) (?:both|all|the)|filling the right occipital horn/i.test(c.rep);
  assert.ok(says(byId('ivh')) && byId('ivh').ivh && byId('ivh').hydro);
  const xa = byId('xa');
  assert.ok(!xa.ivh && !xa.hydro && /No blood in the ventricles/.test(xa.rep));
  assert.ok(!/ventric/.test(xa.ctshort));
});

test('blood only in the ventricles is never called a hematoma of 30 mL, and there is no clot to remove', () => {
  const c = byId('ivh');
  assert.ok(!E.bandFor(c).includes('hematoma'), E.bandFor(c));
  const s = play('ivh', [['ct'], 8, ['iv'], ['nsgy'], 8]);
  assert.ok(kinds(E.act(s, 'mis')).includes('why'));
  const consult = E.review(s).find(r => r.title === 'The neurosurgical consult').text;
  assert.ok(!/\d+ mL/.test(consult), consult);
});
