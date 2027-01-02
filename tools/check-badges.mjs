/* Checks assets/badges.js: the rules of a row, and that every badge can be earned with the cases that its simulators have. */
import assert from 'node:assert/strict'; import { existsSync, readFileSync, readdirSync } from 'node:fs';
const R = new URL('../', import.meta.url), { BADGES, KEY, WEEK, keep, read, row, all, carry, blend } = await import(new URL('assets/badges.js', R)), S = JSON.parse(readFileSync(new URL('simulators.json', R))).simulators;
const store = () => { const m = new Map; return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; }, H = 36e5, T = Date.UTC(2026, 11, 1), of = id => BADGES.find(b => b.id === id), at = (s, id) => all(read(s)).find(b => b.id === id);

for (const b of BADGES) {
  assert(existsSync(new URL('assets/' + b.art, R)), `${b.id}: no picture`); const D = b.sims.map(k => S.find(s => s.slug === k)); assert(D.every(Boolean), `${b.id}: a simulator is gone`);
  assert(b.need <= D.reduce((a, s) => a + s.track.total, 0) && b.each * b.sims.length <= b.need && D.every(s => s.track.total >= b.each), `${b.id} cannot be earned`);
  for (const s of b.sims) { // a simulator that only hands over its best results has to report each try
    const d = new URL(`simulators/${s}/`, R), t = ['', 'js/'].flatMap(f => existsSync(new URL(f, d)) ? readdirSync(new URL(f, d)).filter(x => x.endsWith('.js')).map(x => readFileSync(new URL(f + x, d), 'utf8')) : []).join('\n'); assert(/Neurountangled\?*\.(done|tried)(\?\.)?\(/.test(t), `${s} does not report its tries`);
  }
}
{ const L = BADGES.flatMap(b => b.sims); assert.equal(new Set(L).size, L.length, 'a simulator belongs to two badges'); assert.equal(new Set(BADGES.map(b => b.id)).size, BADGES.length); }

const play = (s, sim, n, from, t, v = 1) => { let out = []; for (let i = 0; i < n; i++) out.push(...keep(s, sim, 'x' + (from + i), v, 0, t + i * H)); return out; };
{ // ten in a row, with enough from both simulators
  const s = store(); assert(!play(s, 'hemorrhage-ct', 10, 0, T).some(x => x.won)); assert.deepEqual([at(s, 'ct').have, at(s, 'ct').lack], [7, { 'stroke-ct': 3 }]); const w = play(s, 'stroke-ct', 3, 0, T + 20 * H); assert.deepEqual(w.map(x => x.won), [false, false, true]);
  play(s, 'stroke-ct', 1, 7, T + 40 * H, 0); assert(at(s, 'ct').got, 'an earned badge stays after a miss'); assert.equal(at(s, 'ct').have, 0); assert(!play(s, 'stroke-ct', 1, 4, T + 50 * H)[0].won);
}
{ // a miss starts again, the same case waits a week, and a repeat never counts twice in a row
  const s = store(); play(s, 'code-stroke', 4, 0, T); play(s, 'code-stroke', 1, 9, T + 5 * H, .79); assert.equal(at(s, 'code').have, 0); assert.deepEqual(keep(s, 'code-stroke', 'x9', 1, 0, T + 6 * H), []); assert.equal(at(s, 'code').have, 0);
  keep(s, 'code-stroke', 'x9', .8, 0, T + 5 * H + WEEK); assert.equal(at(s, 'code').have, 1); keep(s, 'code-stroke', 'x9', 1, 0, T + 6 * H + 2 * WEEK); assert.equal(at(s, 'code').have, 1);
}
{ // the NIHSS asks for 13 of 15, no score is no try, other simulators are left alone, and a case done shortly before there were badges has to wait
  const s = store(); keep(s, 'nihss', 'a', 12 / 15, 0, T); assert.equal(at(s, 'scale').have, 0); keep(s, 'nihss', 'b', 13 / 15, 0, T); assert.equal(at(s, 'scale').have, 1);
  assert.deepEqual([keep(s, 'nihss', 'c', null, 0, T), keep(s, 'one-patient', 'c', 1, 0, T), keep(s, 'nihss', 'd', 1, T - H, T)], [[], [], []]); assert.equal(keep(s, 'nihss', 'e', 1, T - 2 * WEEK, T).length, 1);
}
{ // two devices: the tries fall into one row, a miss on one of them counts, and nothing earned is lost
  const a = store(), b = store(); play(a, 'code-stroke', 3, 0, T); play(b, 'code-stroke', 2, 5, T + 9 * H); const n = blend(read(b), carry(a, T + 20 * H)); assert(n.got.code); assert.deepEqual(blend(n, carry(a, T + 20 * H)), n);
  const c = store(); play(c, 'code-stroke', 1, 8, T + 5 * H, 0); assert.equal(row(of('code'), blend(blend(read(a), read(b)), read(c)).log).have, 2); assert.equal(blend({ log: [], got: { code: T } }, { log: [], got: { code: T + 9, junk: 1 } }).got.junk, undefined);
}
{ const s = store(); s.setItem(KEY, '{"log":[1,["x"],null],"got":[]}'); assert.deepEqual(read(s), { log: [], got: {} }); s.setItem(KEY, 'x'); assert.deepEqual(read(s), { log: [], got: {} }); }
console.log(`badges: ${BADGES.length} badges, all checks passed`);
