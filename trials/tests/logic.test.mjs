import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../stats.js';
import fs from 'node:fs';
import { CHARTS, POINT, NI, VERDICTS, STOPPED, REFS, everyday, plain, matcher, named, squash, closest, isRate, unit } from '../trials.js';
import { CASES } from '../cases.js';
import { AREAS, LANDMARKS } from '../landmarks.js';
import { GLANCE, TOPICS } from '../glance.js';
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} is not within ${e} of ${b}`);
const pct = (a, n, d = 0) => +(100 * a / n).toFixed(d);

test('normal distribution', () => { near(S.phi(1.96), .975, 1e-4); near(S.phi(-1), .15866, 1e-5); near(S.pTwo(2.5758), .01, 1e-4); });

test('Rankin counts reproduce the published percentages and totals', () => {
  const P = { defuse: [[10, 16, 18, 15, 18, 8, 14], [8, 4, 4, 16, 27, 16, 26], 92, 90, 0], ims: [[12.8, 16.6, 13.3, 17.1, 15.4, 4.8, 20.0], [8.9, 18.2, 13.1, 16.4, 14.0, 7.0, 22.4], 415, 214, 1], atach: [[5.0, 19.8, 19.1, 17.5, 26.0, 5.8, 6.9], [7.1, 19.6, 17.3, 18.3, 26.5, 4.2, 7.1], 481, 480, 1], angel: [[3.9, 8.3, 17.8, 17.0, 19.6, 11.7, 21.7], [0, 3.6, 8.0, 21.8, 26.7, 20.0, 20.0], 230, 225, 1] };
  for (const [k, [a, b, n, m, d]] of Object.entries(P)) {
    const c = CHARTS[k]; assert.equal(S.sum(c.A), n); assert.equal(S.sum(c.B), m);
    c.A.forEach((x, i) => assert.equal(pct(x, n, d), a[i], `${k} A${i}`)); c.B.forEach((x, i) => assert.equal(pct(x, m, d), b[i], `${k} B${i}`));
  }
  assert.equal(S.good(CHARTS.defuse.A), 41); assert.equal(S.good(CHARTS.defuse.B), 15);
  assert.equal(pct(S.good(CHARTS.ims.A), 434, 1), 40.8); assert.equal(pct(S.good(CHARTS.ims.B), 222, 1), 38.7);
  assert.equal(434 - 415 + 222 - 214, 27);
  assert.equal(481 - S.good(CHARTS.atach.A, 3), 186); assert.equal(480 - S.good(CHARTS.atach.B, 3), 181);
});

test('published comparisons are reproduced', () => {
  const D = CHARTS.defuse; assert.ok(S.shiftTest(D.A, D.B).P < .001 && S.shiftTest(D.A, D.B).z > 0);
  near(S.compare(41, 92, 15, 90).rr, 2.67, .01);
  const I = S.compare(121, 2432, 160, 2449), B = S.compare(23, 2432, 10, 2449);
  assert.equal(S.nnt(I.d), 65); assert.equal(S.nnh(B.d), 186); assert.equal(Math.round(I.p * 1000), 50); assert.equal(Math.round(I.q * 1000), 65); assert.equal(Math.round(B.p * 1000), 9); assert.equal(Math.round(B.q * 1000), 4);
  const d = S.compare(63, 116, 55, 118), s = S.compare(60, 101, 59, 103);
  near(d.d, .077, .0005); near(d.lo, NI.devt.lo, .0005); near(s.d, .021, .0005); near(s.lo, NI.skip.lo, .0005); near(s.or, 1.09, .005);
  near(S.orMargin(.74, 59 / 103), -.075, .001);
});

test('ANGEL-ASPECT: the generalized odds ratio and the published cut-offs are reproduced', () => {
  const { A, B } = CHARTS.angel, g = S.genOR(A, B); assert.deepEqual([g.win, g.lose, g.tie], [25422, 17362, 8966]); near(g.or, 1.37, .005);
  assert.equal(S.good(A), 69); assert.equal(S.good(B), 26); assert.equal(S.good(A, 3), 108); assert.equal(S.good(B, 3), 75);
  assert.equal(S.nnt(S.compare(69, 230, 26, 225).d), 6); assert.equal(S.nnt(S.compare(108, 230, 75, 225).d), 8);
  const or = [1, 2, 3, 4, 5].map(k => S.compare(S.good(A, k), 230, S.good(B, k), 225).or); assert.ok(or[0] > 3 && or[4] < 1); // far from one common ratio
});

test('intervals and exact tests hold up when nobody, or everybody, has the outcome', () => {
  // Newcombe 1998, method 10: 56/70 against 48/80 gives 0.0524 to 0.3339; 9/10 against 3/10 gives 0.1705 to 0.8090; 10/10 against 0/20 gives 0.6791 to 1
  for (const [x, lo, hi] of [[[56, 70, 48, 80], .0524, .3339], [[9, 10, 3, 10], .1705, .8090], [[10, 10, 0, 20], .6791, 1]]) { const [l, h] = S.newcombe(...x); near(l, lo, 1e-3); near(h, hi, 1e-3); }
  for (const [a, b] of [[0, 0], [20, 20], [0, 20], [20, 0]]) { const c = S.judge(a, 20, b, 20); assert.ok([c.lo, c.hi, c.P].every(Number.isFinite) && c.lo >= -1 && c.hi <= 1 && c.lo <= c.d && c.d <= c.hi); }
  near(S.fisher(3, 4, 1, 4), .4857, 1e-4); near(S.fisher(8, 10, 1, 6), .0350, 1e-4); near(S.judge(0, 20, 0, 20).P, 1, 1e-12);
});

test('shift test agrees with a hand calculation', () => {
  // A = {1,1,2}, B = {2,3,3}: ranks 1.5 1.5 3.5 | 3.5 5.5 5.5; W = 6.5, mean 10.5, variance 9/12*(7 - 18/30)
  near(S.shiftTest([2, 1, 0], [0, 1, 2]).z, 4 / Math.sqrt(.75 * (7 - 18 / 30)), 1e-9);
});

test('proportional odds shift', () => {
  const t = S.shift(S.USUAL, 1.7); near(S.sum(t), 1, 1e-12); near(S.sum(S.USUAL), 1, 1e-12);
  for (let c = 0; c < 6; c++) { const p = S.good(t, c), q = S.good(S.USUAL, c); near(p / (1 - p) / (q / (1 - q)), 1.7, 1e-9); }
});

test('simulated trials: false positives, power and exaggeration', () => {
  const none = S.runMany(S.setup('none', 'scan'), 400, S.rng(1), 6000); near(none.won + none.lost, .05, .012);
  const s = S.setup('small', 'scan'), small = S.runMany(s, 200, S.rng(2), 3000), big = S.runMany(s, 2000, S.rng(3), 1500);
  assert.ok(big.won > .7 && small.won < .25); near(small.meanAll, s.truth, .005); assert.ok(small.meanWon > 1.8 * s.truth); assert.ok(big.meanWon < 1.3 * s.truth);
  const bad = S.setup('harm', 'scan'), hurt = S.runMany(bad, 1500, S.rng(12), 800); assert.ok(bad.truth < 0 && hurt.lost > .5 && hurt.won < .01 && hurt.meanLost < 0);
  for (let k = 0; k < 40; k++) { const m = S.runMany(S.setup('none', 'any'), 40, S.rng(100 + k), 5); assert.equal(m.meanWon === null, m.won === 0); } // no winners means no average, not zero
  const loose = S.runMany(S.setup('medium', 'any'), 400, S.rng(4), 2000), tight = S.runMany(S.setup('medium', 'scan'), 400, S.rng(4), 2000); assert.ok(tight.won > 2 * loose.won);
});

test('interim looks: repeated testing inflates false positives, strict boundaries hold them', () => {
  const easy = S.boardMany(0, 'easy', false, S.rng(5), 8000), strict = S.boardMany(0, 'strict', false, S.rng(6), 8000);
  near((easy.wins + easy.worse) / 8000, .142, .015); near((strict.wins + strict.worse) / 8000, .05, .01);
  const real = S.boardMany(.1, 'strict', true, S.rng(7), 4000); assert.ok(real.wins / 4000 > .74); assert.ok(real.n < 760);
  assert.ok(S.boardMany(0, 'strict', true, S.rng(8), 2000).futility > 1200);
  near(S.boardMany(0, 'strict', true, S.rng(10), 8000).worse / 8000, 0, .003);
  const bad = S.boardMany(-.05, 'strict', false, S.rng(11), 3000); assert.ok(bad.worse > 5 * bad.wins); assert.ok(bad.worse / 3000 > .2);
  assert.ok(S.boardMany(.05, 'easy', false, S.rng(9), 4000).meanEarly > .08);
});

test('noninferiority verdicts', () => {
  assert.equal(S.verdict(.01, .1, -.1), 'superior'); assert.equal(S.verdict(-.05, .1, -.1), 'ni'); assert.equal(S.verdict(-.08, -.01, -.1), 'ni-worse'); assert.equal(S.verdict(-.12, .1, -.1), 'open'); assert.equal(S.verdict(-.3, -.15, -.1), 'inferior');
  // exactly on the margin is not clear of it
  assert.equal(S.verdict(-.1, .05, -.1), 'open'); assert.equal(S.verdict(-.0999, .05, -.1), 'ni'); assert.equal(S.verdict(-.033, .10, -.03), 'open'); assert.equal(S.verdict(-.02, .12, -.03), 'ni');
  assert.equal(VERDICTS.length, 3); assert.equal(LANDMARKS.find(t => t.name === 'TASTE').v, 'M');
});

test('cases are complete', () => {
  assert.equal(new Set(CASES.map(c => c.id)).size, CASES.length);
  for (const c of CASES) { assert.ok(c.t && c.q && c.why, c.id); if (c.num) assert.ok(c.num.every(([a, b]) => a <= b) && c.num.some(([a, b]) => +c.show >= a && +c.show <= b)); else { assert.ok(c.o.length >= 3 && c.o[c.a], c.id); assert.equal(c.o.every(o => o.length === 2), true); } }
  for (const s of STOPPED) assert.ok(REFS[s.k] && s.n < s.of);
  const nnt = CASES.find(c => c.id === 'nnt').num, ok = x => nnt.some(([a, b]) => x >= a && x <= b); assert.ok(ok(9) && ok(8.33) && !ok(8));
  near(1 - .95 ** 12, .46, .005); near(1 - .96 ** 12, .39, .005);
  assert.equal(CASES.filter(c => c.A).every(c => S.sum(c.A) === S.sum(c.B)), true);
});

test('landmark trials: every record is complete, and noninferior and harmful results are not mixed up', () => {
  const seen = new Set();
  for (const t of LANDMARKS) {
    assert.ok(AREAS[t.area], t.name); assert.match(t.v, /^[BNWIXME]$/); assert.ok(t.year >= 1978 && t.n > 0 && t.tested && t.ref.includes(String(t.year)), t.name);
    assert.ok(!seen.has(t.name), 'twice: ' + t.name); seen.add(t.name); if (!/^CREST-2/.test(t.name)) { assert.ok(!seen.has(t.pmid), 'twice: ' + t.name); seen.add(t.pmid); } // CREST-2 is two trials in one paper
    assert.ok(t.bars ? t.outcome && t.bars.length >= 2 && t.bars.length <= 4 && t.bars.every(([n, v]) => n && +v >= 0 && +v <= 100) : t.effect, t.name);
    // No doses in the entries, with one exception that Shervin asked for: the two arms of RE-LY differ only by dose
    const words = JSON.stringify([t.tested, t.found, t.method, t.pop, t.harm, t.since]);
    assert.doesNotMatch(t.name === 'RE-LY' ? words.replace(/\b(150|110) mg\b/g, '') : words, /\bmg\b|\bshould be (given|used|treated)/, t.name);
    // A ratio with an interval that excludes 1 cannot sit under "no clear difference", and the reverse for a clear result
    const m = /^(?:Common |Generalized )?(?:OR|RR|HR) ([\d.]+), (?:95|96|97\.5|98\.3)% CI ([\d.]+) to ([\d.]+)$/.exec(t.effect || '');
    if (m) { const clear = +m[2] > 1 || +m[3] < 1; assert.ok(+m[2] <= +m[1] && +m[1] <= +m[3], t.name); if (t.v === 'N') assert.ok(!clear, t.name); if (t.v === 'B' || t.v === 'W') assert.ok(clear, t.name); }
  }
  for (const t of LANDMARKS) { if (t.more) assert.ok(t.harm, 'no harm named: ' + t.name); assert.equal(!t.since, !t.link, t.name); }
  // Bars that show another outcome never stand alone: the primary outcome and its effect are named beside them
  for (const t of LANDMARKS) if (t.prim) assert.ok(t.bars && t.effect && t.outcome, t.name);
  for (const t of LANDMARKS) if (t.bars && /^(Common|Generalized) OR/.test(t.effect || '')) assert.ok(t.prim, 'primary outcome not named: ' + t.name);
  // Every trial on the short list says who, how, for how long, what was measured and what the harm was, and names the group of each number
  for (const t of LANDMARKS) if (t.core) { for (const k of ['pop', 'des', 'fu', 'effect', 'harm']) assert.ok(t[k], `${k}: ${t.name}`); assert.ok(t.prim || t.outcome, t.name); assert.doesNotMatch(t.harm + ' ' + t.found, / against (\d|none)/, t.name); }
  assert.equal(LANDMARKS.filter(t => t.core).length, 99); assert.deepEqual(LANDMARKS.filter(t => t.v === 'E').map(t => t.name), ['ELAN']);
  for (const g of GLANCE) if (g.facts) for (const r of g.facts.rows) { assert.equal(r.length, g.facts.cols.length + 1); assert.ok(LANDMARKS.some(t => t.name === r[0]), r[0]); }
  // The home page states how many trials and questions there are
  const card = JSON.parse(fs.readFileSync(new URL('../build/simulators-entry.json', import.meta.url), 'utf8')); assert.equal(JSON.stringify(card).match(/\d+ landmark trials, \d+ practice questions/)?.[0], `${LANDMARKS.length} landmark trials, ${CASES.length} practice questions`);
  // Every topic has trials, and opens with at least one landmark trial
  for (const k of Object.keys(AREAS)) assert.ok(LANDMARKS.some(t => t.area === k && t.core), 'no landmark trial in ' + k);
  const topic = name => LANDMARKS.find(t => t.name === name)?.area;
  for (const n of ['CLOSURE I', 'PC Trial', 'RESPECT', 'CLOSE', 'REDUCE', 'DEFENSE-PFO']) assert.equal(topic(n), 'pfo', n);
  for (const n of ['TO-ACT', 'RE-SPECT CVT', 'SECRET', 'Heparin for cerebral venous thrombosis']) assert.equal(topic(n), 'cvt', n);
});

test('the page uses scientific terms, and the search still understands everyday words', () => {
  const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8') + fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8') + JSON.stringify([CASES, CHARTS, VERDICTS, STOPPED, AREAS, LANDMARKS.map(t => ({ ...t, ref: '', name: '' })), GLANCE.map(g => ({ ...g, meta: { ...g.meta, ref: '' } }))]);
  assert.doesNotMatch(page, /\bclots?\b|clot-|heart attack|brain (bleed|hemorrhage)|blocked (large )?artery|torn neck|part of the skull|blood sugar|broken bones|good outcome|main outcome|front circulation|back circulation/i);
  const text = t => plain([t.name, t.tested, t.outcome, t.ref, t.year, everyday(t), AREAS[t.area], (t.bars || []).map(b => b[0]).join(' ')].join(' ')), texts = LANDMARKS.map(text);
  const find = (words, name) => LANDMARKS.some(t => t.name === name && plain(words).split(' ').map(w => matcher(w, texts)).every(f => f(text(t))));
  for (const [words, names] of [['TNK', ['AcT', 'TRACE-2', 'ORIGINAL', 'TIMELESS']], ['DOAC', ['RE-LY', 'ARISTOTLE', 'ROCKET AF', 'ENGAGE AF', 'PRESTIGE-AF', 'ELAN']], ['tPA', ['NINDS']], ['AF', ['RE-LY', 'AFASAK']], ['haemorrhage', ['INTERACT2']], ['ischaemic', ['CAPRIE']], ['rehab', ['EXCITE']], ['ICH', ['STICH']]]) for (const n of names) assert.ok(find(words, n), `${words}: ${n}`);
  for (const [words, name] of [['AF', 'NINDS'], ['ICH', 'CAPRIE'], ['clot', 'STICH'], ['TNK', 'NINDS'], ['DOAC', 'CAPRIE']]) assert.ok(!find(words, name), `${words} should not find ${name}`);
  for (const [words, name] of [['clot dissolving', 'NINDS'], ['clot-dissolving', 'AcT'], ['clot', 'DAWN'], ['blocked artery', 'BAOCHE'], ['heart attack', 'CREST'], ['brain bleeding', 'INTERACT2'], ['brain bleeding', 'RESTART'], ['blood sugar', 'SHINE'], ['torn neck artery', 'CADISS'], ['two drugs', 'CHANCE'], ['skull', 'DESTINY'], ['hole heart', 'CLOSE'], ['mini-stroke', 'POINT'], ['blood thinner', 'ARISTOTLE'], ['ambulance', 'RACECAT'], ['pfo', 'REDUCE'], ['cvst', 'TO-ACT'], ['blood pressure', 'CATIS-2'], ['watchman', 'CLOSURE-AF'], ['cholesterol', 'PIPERS']]) assert.ok(find(words, name), `${words}: ${name}`);
});

test('every trial is found by its name, however it is spaced, and by a close misspelling', () => {
  for (const t of LANDMARKS) {
    for (const q of [t.name, t.name.toLowerCase(), t.name + ' trial', t.name.replace(/[- ]/g, ''), t.name.replace(/-/g, ' '), t.name.replace(/ /g, '-')]) assert.ok(named(q, t.name), q);
    const n = squash(t.name); if (n.length < 4) continue;
    for (const q of [n.slice(0, 2) + 'q' + n.slice(3), n.slice(0, -1), n[1] + n[0] + n.slice(2)]) if (q.length > 3) assert.ok(LANDMARKS.some(x => named(q, x.name)) || closest(q, LANDMARKS).length, `${q} for ${t.name}`);
  }
  for (const [q, n] of [['ELON', 'ELAN'], ['elon trial', 'ELAN'], ['optimus', 'OPTIMAS'], ['aristotel', 'ARISTOTLE'], ['mr claen', 'MR CLEAN'], ['samppris', 'SAMMPRIS'], ['find-af randomized', 'Find-AF randomised']]) assert.deepEqual(closest(q, LANDMARKS).map(t => t.name), [n], q);
  for (const q of ['xyzzyx', 'af', 'ist']) assert.deepEqual(closest(q, LANDMARKS), [], q);
});

test('bars: only shares of people are drawn, and each rate keeps its own unit', () => {
  const by = n => LANDMARKS.find(t => t.name === n);
  for (const n of ['SSaSS', 'RESPECT', 'PRESTIGE-AF', 'APACHE-AF', 'RE-LY', 'CATS', 'SPRINT']) assert.ok(isRate(by(n)), n);
  for (const n of ['NINDS', 'STROKE AF', 'CLOSURE I', 'SPARCL', 'BASIS']) assert.ok(!isRate(by(n)), n);
  for (const n of ['SSaSS', 'RESPECT', 'PRESTIGE-AF']) assert.equal(unit(by(n)), '', n);
  for (const n of ['APACHE-AF', 'RE-LY', 'NINDS']) assert.equal(unit(by(n)), '%', n);
  for (const t of LANDMARKS) if (t.bars && /per year|a year\b/.test(t.outcome) && !/within a year|at a year|about a year|after a year/.test(t.outcome)) assert.ok(isRate(t), t.name);
});

test('trials at a glance: every number in a comparison names its group', () => {
  for (const g of GLANCE) {
    assert.doesNotMatch(JSON.stringify(g), /(\d%?|none|people|person|events)(?: of \d+)? against (\d|none|under|less)/i, g.k);
    for (const [t, ...v] of g.harm.rows) for (const x of v) { const lines = x.split('|').filter(l => /^(None|(under )?\d)/.test(l)); if (x.includes('|')) assert.ok(lines.length > 1 && lines.every(l => / (with|after|in) /.test(l)), `${t}: ${x}`); }
  }
});

test('odds ratio interval', () => { const [lo, hi] = S.orCI(60, 101, 59, 103); near(lo, .63, .005); assert.ok(hi > 1.8 && hi < 2); const [a, b] = S.newcombe(210, 500, 150, 500); assert.equal(S.nnt(b), 6); assert.equal(S.nnt(a), 17); });

test('trials at a glance: each number is the one in the trial list, and only like measures share a plot', () => {
  const by = n => { const t = LANDMARKS.find(x => x.name === n); assert.ok(t, 'not in the list: ' + n); return t; };
  const kind = { 'Generalized odds ratio': /^Generalized OR/, 'Common odds ratio': /^Common OR/, 'Risk ratio': /^(RR|Rate ratio)/, 'Hazard ratio': /HR/, 'Odds ratio': /^OR/, 'Difference in percentage points': /^Difference/ };
  // The trial list calls these by another short name, although the paper compares the whole scale
  const shift = { REVASCAT: /^OR for a one-point gain/, TWIST: /^OR/, 'ECASS-4': /^OR/, 'TICH-2': /^OR/ };
  // Results that are not the main effect in the list. Each was read in the paper or its abstract.
  const second = { ACST: [-5.4, -7.8, -3], 'CREST-2, stenting trial': [-3.2, -5.9, -.6], 'CREST-2, endarterectomy trial': [-1.6, -4.3, 1.1], 'TREAT-CAD': [-8, -21, 4], 'PRESTIGE-AF|afich|1': [10.89, 1.95, 60.72], 'EXTEND|latelysis|1': [1.55, .96, 2.49], 'PC Trial|stroke': [.20, .02, 1.72], 'RESCUE-Japan LIMIT': [2.42, 1.46, 4.01], 'SWIFT PRIME': [2.63, 1.57, 4.40], 'EXTEND-IA': [2.1, 1.2, 3.8], THRACE: [1.39, .99, 1.97], 'ESCAPE-MeVO': [.92, .80, 1.05], SAMMPRIS: [7.1, .2, 13.8], 'TRACE-III|latelysis|1': [1.33, .98, 1.81], 'HOPE|latelysis|1': [1.51, 1.04, 2.18], 'OPTION|latelysis|1': [1.39, 1.04, 1.86], 'EXPECTS|latelysis|0': [1.16, .98, 1.36], 'EXPECTS|latelysis|1': [2.12, 1.31, 3.43], NINDS: [1.7, 1.1, 2.6], 'WAKE-UP': [1.62, 1.17, 2.23], INTERACT2: [.87, .77, 1], 'INTERACT4|ichbp': [.75, .60, .92], CATIS: [.99, .86, 1.15], SCAST: [1.17, 1, 1.38] };
  // These papers give the difference the other way round. The numbers are the same, with the opposite sign
  for (const t of ['ACST', 'CREST-2, stenting trial', 'CREST-2, endarterectomy trial', 'TREAT-CAD']) { const [e, a, b] = by(t).effect.replace(/−/g, '-').replace(/95% CI/, '').match(/-?\d+(\.\d+)?/g).map(Number); assert.deepEqual(second[t], [-e, -b, -a], t); }
  const seen = new Set();
  for (const g of GLANCE) {
    assert.ok(!seen.has(g.k) && TOPICS[g.area] && g.title && g.q && g.a && g.b && g.differ.length, g.k); seen.add(g.k);
    g.groups.forEach((x, i) => {
      const [min, max, ticks] = x.axis || g.axis; assert.ok(ticks.every(v => v >= min && v <= max) && (x.lin ? min < 0 : min > 0), g.k); assert.ok(kind[x.name] && x.outcome, x.name); assert.equal(!!x.lin, /^Difference/.test(x.name));
      x.rows.forEach(({ t, r, who }) => {
        const [e, lo, hi] = r, { effect: eff } = by(t); assert.ok(who && lo <= e && e > min && e < max && (hi === null ? /no upper limit/.test(who) : e <= hi && hi <= max), t);
        const other = second[`${t}|${g.k}|${i}`] || second[t] || second[`${t}|${g.k}`] || (g.k === 'pfo' && i === 0 && second[`${t}|stroke`]); if (other) return assert.deepEqual(r, other, t);
        assert.match(eff, shift[t] || kind[x.name], t); const text = eff.replace(/^.*?(?=HR )/, '').replace(/−/g, '-').replace(/[\d.]+% CI/, '');
        assert.deepEqual(text.match(/-?\d+(\.\d+)?/g).slice(0, 3).map(Number), r.filter(v => v !== null), t);
        if (/97\.5%|96%/.test(eff)) assert.match(who, /97\.5%/, t); // another width of interval is named beside the trial
      });
    });
    for (const [t, , why] of g.out) { by(t); assert.ok(why); assert.ok(!g.groups.some(x => x.rows.some(r => r.t === t)), t); }
    for (const [t, ...v] of g.harm.rows) { by(t); assert.equal(v.length, g.harm.cols.length, t); assert.ok(v.some(Boolean), t); }
    const m = g.meta; assert.ok(/^10\./.test(m.doi) && m.ref.includes(String(m.year)) && m.of && m.name, g.k); assert.ok(m.main || (m.r[1] <= m.r[0] && m.r[0] <= m.r[2] && m.measure), g.k);
    if (m.group != null) { const x = g.groups[m.group]; assert.ok(m.measure.toLowerCase().includes(x.name.toLowerCase()), m.name); assert.ok(m.r[2] <= (x.axis || g.axis)[1]); } // never on a scale of another measure
  }
  for (const k of Object.keys(TOPICS)) assert.ok(GLANCE.some(g => g.area === k), k);
});

// Pooled analyses have no card. Their rates are listed here, checked against the paper, and count only after the link to that paper and before the next named trial or link.
const POOLED = {
  '10.1016/S0140-6736(25)00439-8': ['2.5% and 3.0%'], // CATALYST, table 2: recurrent ischemic stroke at 90 days, 68 of 2,678 and 82 of 2,738
};
const pooledRate = (ev, at, pair) => { const src = [...ev.slice(0, at).matchAll(/\{[^}]+\}|href="https:\/\/doi\.org\/([^"]+)"/g)].at(-1); return !!src?.[1] && !!POOLED[src[1]]?.includes(pair); };

test('takeaways: every named trial has a card, and every rate is the one in the trial list', async () => {
  const { TAKEAWAYS, FIT, GUIDES, SETS, PRACTICE } = await import('../takeaways.js'), { simulators } = JSON.parse(fs.readFileSync(new URL('../../simulators.json', import.meta.url), 'utf8'));
  for (const t of TAKEAWAYS) for (const [s, name] of Object.entries(PRACTICE[t.k])) assert.equal(simulators.find(x => x.slug === s)?.title, name);
  assert.equal(new Set(TAKEAWAYS.map(t => t.k)).size, TAKEAWAYS.length);
  for (const t of TAKEAWAYS) { assert.ok(SETS[t.set], t.k); for (const g of t.g) assert.ok(GUIDES[g], g); }
  for (const t of TAKEAWAYS) for (const i of t.items) {
    assert.ok(i.who && i.act && i.ev && i.gl && FIT[i.fit], i.who); if (i.fit !== 'same') assert.ok(i.but?.length, 'limits are named: ' + i.who);
    assert.ok(i.grade?.[0], 'strength of the guideline: ' + i.who); assert.equal(!!i.key, !!i.but, 'a limit is visible on the closed row: ' + i.who);
    const full = [i.ev, ...i.but || []].join('\n').replace(/<[^>]+>|[{}]/g, ''); for (const x of i.key || []) assert.ok(full.includes(x), 'word for word: ' + x);
    const cards = [...i.ev.matchAll(/\{([^}]+)\}/g)].map(([, n]) => { const c = LANDMARKS.find(x => x.name === n); assert.ok(c, n); return JSON.stringify(c); }).join(' '); assert.ok(cards, i.who);
    for (const { 0: pair, 1: a, 2: b, index } of i.ev.matchAll(/([\d.]+)% and ([\d.]+)%/g)) assert.ok(pooledRate(i.ev, index, pair) || cards.includes(`"${+a}"`) || cards.includes(`"${a}"`) || cards.includes(a + '%'), `${a} and ${b}: ${i.who}`);
  }
});
