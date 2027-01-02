import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { CASES, VERDICTS } from '../cases.js';
import { LESSONS } from '../lessons.js';
import { CREDITS, REFS } from '../sources.js';
import { CLIPS, IMGS } from '../media.js';
import { DEBRIEFS } from '../debriefs.js';
import { FULL, MAX, total, testPoints, verdictPoints, lean, duke } from '../logic.js';
const here = f => fs.existsSync(new URL('../' + f, import.meta.url)), owner = n => Object.entries(CREDITS).find(([, c]) => c[5].includes(n))?.[0];
const names = ([, kind, n]) => kind === 'img' ? [].concat(n) : kind === 'clip' || kind === 'stack' ? [n] : [], all = c => [...c.views, ...c.tests.flatMap(t => t.view || []), ...c.after || []];
test('cases are complete', () => {
  assert.equal(new Set(CASES.map(c => c.id)).size, CASES.length);
  for (const c of CASES) {
    assert.match(c.id, /^[a-z0-9-]+$/); assert.equal(c.opts.filter(o => o[1]).length, 1, c.id); assert.equal(c.tests.length, 6, c.id); assert.equal(c.tests.filter(t => t.key).length, 3, c.id);
    assert(VERDICTS.some(v => v[0] === c.v) && c.v !== 'open' && c.early && c.sure && c.first.o.length > 2 && new Set(c.first.o).size === c.first.o.length && c.guide.o.length > 2 && new Set(c.guide.o).size === c.guide.o.length && c.why && c.learn && c.real && DEBRIEFS[c.id], c.id);
    for (const r of c.ref) assert(REFS[r], r); for (const v of all(c)) for (const n of names(v)) assert.equal(owner(n), String(c.pmc), `${c.id} shows ${n} from another person`);
  }
});
test('every picture and clip exists, is credited and is used', () => {
  const used = new Set([...CASES.flatMap(all), ...LESSONS.flatMap(l => l.view)].flatMap(names));
  for (const n of used) assert(IMGS[n] || CLIPS[n], n);
  for (const n of [...Object.keys(IMGS), ...Object.keys(CLIPS)]) if (n !== 'brain') { assert(owner(n), n); assert(used.has(n), `${n} is not used`); assert(here(IMGS[n] ? `img/${n}.webp` : `clips/${n}-0.webp`), n); }
});
test('lessons cite known sources', () => { for (const l of LESSONS) { assert(l.p.length && l.view.length); for (const r of l.ref || []) assert(REFS[r], r); } });
test('the hints in assignments do not give the answer away', () => { for (const c of CASES) assert.doesNotMatch(c.hint, /infect|sterile|NBTE|marantic|aneurysm|fibroelast|Bartonella|leukemia|cancer/i, c.id); });
test('both kinds are common and one case is neither', () => { const n = v => CASES.filter(c => c.v === v).length; assert(n('inf') >= 5 && n('ster') >= 5 && n('other') >= 1); });
test('scores', () => { assert.equal(Object.values(MAX).reduce((a, b) => a + b), FULL); assert.equal(total({ read: { pts: 2 }, first: { pts: 2 }, tests: { pts: 3 }, verdict: { pts: 3 }, guide: { pts: 2 } }), FULL); assert.equal(total({}), 0); });
test('the three key tests score three and tip the balance the right way', () => { for (const c of CASES) { const k = c.tests.flatMap((t, i) => t.key ? [i] : []); assert.equal(testPoints(c, k), 3); if (c.v !== 'other') assert(lean(c, k) * (c.v === 'inf' ? 1 : -1) > .2, `${c.id} ${lean(c, k)}`); } });
test('caution earns part of the points', () => { for (const c of CASES) { assert.equal(verdictPoints(c, c.v), 3); assert([1, 2].includes(verdictPoints(c, 'open'))); } });
test('Duke-ISCVID 2023 rules', () => {
  const is = (on, x) => assert.equal(duke(on)[0], x, on.join());
  is(['path'], 'Definite'); is(['micro', 'image'], 'Definite'); is(['image', 'fever', 'vessel', 'risk'], 'Definite'); is(['fever', 'vessel', 'risk', 'immune', 'weak'], 'Definite');
  is(['image', 'vessel'], 'Possible'); is(['fever', 'vessel', 'risk'], 'Possible'); is(['image'], 'Not met'); is(['fever', 'risk'], 'Not met'); is(['micro', 'image', 'else'], 'Rejected'); is([], 'Not met');
  is(['knife', 'micro'], 'Definite'); is(['knife', 'image'], 'Not met'); is(['knife', 'image', 'vessel'], 'Possible'); is(['micro', 'weak'], 'Not met');
});
