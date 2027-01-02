/* Writes teach/questions.json: the questions that the simulators already ask, for live polls in class.
   Run after a question changes: node tools/questions.mjs. Pictures that only a viewer can draw come from tools/poll-pics.mjs.
   { slug: [{ i, c, s, q, o, a, e, p, k, x, w, go }] }, and under "class" the questions of the ready-made sets that belong to no simulator. teach/sets.json lists those sets
     i  id, used in saved polls and links, so keep it stable     c  the case it belongs to, for "Open the case"
     s  the story     o  the answers     a  the right one     e  why
     k  who made the pictures: [credit, link, license, what was changed]. A question with pictures and no credit stops the build
     p  pictures: [file from the site root, caption]     x  1 when the case has to be opened first, because the question needs the whole scan
     w  what may be behind each wrong answer, in the order of o, null where the site says nothing about it. From the simulator's own replies, or tools/class-sets.mjs
     go another place on the site that teaches the point: [address from the site root, what the link says]
     src  sources of the explanation: [name, link]. Only the questions of tools/topic-questions.mjs have them so far
     m  the cases it follows, from tools/topic-cases.mjs: a low score in one of them brings the question into the daily review. Unlike c, nothing shows it
     d  only for a question that the daily review may ask: 1, or the words it uses there { s, q, e }, from tools/daily-questions.mjs. The polls use these words too
   A later step of a case that is not in the daily review gets words that stand alone from tools/poll-stems.mjs */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import vm from 'node:vm'; import DAILY from './daily-questions.mjs'; import ALONE from './poll-stems.mjs'; import { OWN, SETS, WHY, ITEM } from './class-sets.mjs'; import { TOPICS } from './topic-questions.mjs'; import FOLLOWS from './topic-cases.mjs';
const R = new URL('../', import.meta.url), S = new URL('simulators/', R), load = f => import(new URL(f, S));
const classic = (f, name) => { const c = vm.createContext({}); c.window = c.root = c.self = c; return vm.runInContext(`${readFileSync(new URL(f, S), 'utf8')}\n;${name}`, c); };
const text = t => String(t ?? '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
const out = {}, add = (slug, i, c, o) => (out[slug] ||= []).push({ i, c: c == null ? undefined : String(c), ...o });
// Many of these lists keep the right answer first. The order is mixed the same way every time, so a saved poll never changes.
const mix = (id, o, a) => {
  if (o.length < 3 || o.every(x => /^\W*\d/.test(x))) return { o, a };
  let h = 2166136261; const r = () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; }; for (const x of id) h = Math.imul(h ^ x.charCodeAt(0), 16777619);
  const L = o.map((_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return { o: L.map(i => o[i]), a: L.indexOf(a) };
};
const replies = (L, say, ok) => Object.fromEntries(L.filter(o => !o[ok] && o[say]).map(o => [text(o[0]), text(o[say])])); // what the simulator answers to each wrong choice
const pic = (slug, id) => { const f = `teach/pics/${slug}-${id}.webp`; return existsSync(new URL(f, R)); };
const drawn = (slug, id, caption, k) => pic(slug, id) ? { p: [[`teach/pics/${slug}-${id}.webp`, caption]], k } : { x: 1 };
const doi = d => /^http/.test(d) ? d : 'https://doi.org/' + d, short = t => { const m = t.match(/^(.+?)\. .*?\. ([A-Z][A-Za-z ]+)\. (\d{4});/); if (!m) throw new Error('cannot shorten: ' + t); return `${m[1].split(',')[0]}, et al. ${m[2]} ${m[3]}`; };

{ const { CASES } = await load('venous-thrombosis/js/cases.js'), { SRC } = await load('venous-thrombosis/js/refs.js'), k = c => [SRC[c.src][0], doi(SRC[c.src][1]), `CC BY ${SRC[c.src][2]}`, 'Converted to WebP, some panels cut out'];
  for (const c of CASES) c.steps.forEach((s, n) => { const id = `${c.id}-${n + 1}`; add('venous-thrombosis', id, 'case-' + c.id, { s: (n ? `${c.who}. ` : `${c.who}. `) + s.say, q: s.ask, ...mix('v' + id, s.opts.map(o => o[0]), s.opts.findIndex(o => o[2])), w: replies(s.opts, 1, 2), e: s.opts.find(o => o[2])[1], p: s.fig?.map(f => [`simulators/venous-thrombosis/img/${f[0]}.webp`, f[1]]), k: s.fig && k(c) }); }); }
{ const { CASES, REFS } = await load('young-and-pregnancy/data.js');
  for (const c of CASES) c.steps.forEach((s, n) => { const id = `${c.id}-${n + 1}`; add('young-and-pregnancy', id, c.id, { s: `${c.who}. ${s.poll ? s.poll + ' ' : ''}${s.say}`, q: s.ask, ...mix('y' + id, s.opts.map(o => o[0]), s.opts.findIndex(o => o[2])), w: replies(s.opts, 1, 2), e: s.opts.find(o => o[2])[1], p: s.fig?.map(f => [`simulators/young-and-pregnancy/figs/${f[0]}.webp`, f[1]]), k: s.fig && [short(REFS[c.src][0]), doi(REFS[c.src][1]), `CC ${(REFS[c.src][3] || 'by').toUpperCase()} ${REFS[c.src][2] || '4.0'}`, 'White borders trimmed'] }); }); }
{ const { CASES, SOURCES } = await load('intracranial-atherosclerosis/content.js');
  for (const c of CASES) { let more = false; c.steps.forEach((s, n) => { more ||= !!s.more; const id = `${c.id}-${n + 1}`, p = [...more && c.more || [], ...c.pics], k = SOURCES[p[0][2]]; add('intracranial-atherosclerosis', id, c.id, { s: c.who, q: s.q, ...mix('i' + id, s.o, s.a), e: s.e, p: p.map(([f, t]) => [`simulators/intracranial-atherosclerosis/real/${f}.webp`, `Real scan. ${t}`]), k: [k[0], k[1], k[2], 'Cropped'] }); }); } }
{ const { READ, SOURCES } = await load('aneurysm-avm/cases.js');
  for (const c of READ) c.steps.forEach((s, n) => { if (s.o) add('aneurysm-avm', `${c.id}-${n + 1}`, 'read-' + c.id, { s: c.about, q: s.q, o: s.o.map(o => o[1]), a: s.o.findIndex(o => o[0] === s.a), e: s.say, p: c.pics.map(([f, t]) => [`simulators/aneurysm-avm/img/${f}.webp`, `Real catheter angiogram. ${t}`]), k: [SOURCES[c.src][0], doi(SOURCES[c.src][1]), 'CC BY 4.0', c.src === 'fsg' ? 'Cropped, enlarged and brightened' : 'Cropped and enlarged'] }); }); }
{ const { CASES } = await load('thrombectomy/cases.js'), D = JSON.parse(readFileSync(new URL('teach/cases.json', R))).thrombectomy.cases;
  CASES.forEach((c, n) => { if (c.q) add('thrombectomy', c.id, 'find-' + c.id, { s: `Angiogram before treatment${n >= 24 ? ', with the block added by computer' : ''}.`, q: c.q, ...mix('t' + c.id, c.opt, 0), e: c.why, ...drawn('thrombectomy', c.id, `${c.sim ? 'Simulated block in a real angiogram' : 'Real angiogram'}. Front view and side view`, ['Liu W, et al. DIAS dataset', doi('10.5281/zenodo.11637181'), 'CC BY 4.0', c.sim ? 'One frame, with vessels erased by computer to make the block' : 'One frame of the run']) }); if (!D.some(d => d[0] === 'find-' + c.id)) throw new Error('thrombectomy: ' + c.id); }); }
{ const L = classic('malignant-edema/cases.js', 'CASES');
  for (const c of L) c.q.forEach((q, n) => add('malignant-edema', `${c.id}-${n + 1}`, c.id, { q: q.t, ...mix('m' + c.id + n, q.o, q.a), e: q.w, ...drawn('malignant-edema', c.id, 'Real CT, one slice', ['Teruelo Diaz R, et al. Head CT for stroke triage, 2026', doi('10.5281/zenodo.21162781'), 'CC BY 4.0', 'One slice, cropped and resized']) })); }
{ const L = classic('genetics/data.js', 'CASES');
  L.forEach((c, k) => c.q.forEach((q, n) => add('genetics', `${k + 1}-${n + 1}`, k, { s: c.hx, q: q[0], ...mix('g' + k + n, q[1], 0), e: q[2], ...drawn('genetics', String(k), /angio/i.test(c.seq) ? 'Angiogram drawn by code' : `Real scan of a healthy volunteer, lesions added. ${c.seq || ''}`, /angio/i.test(c.seq) ? ['Shervin Badihian', 'https://neurountangled.com/simulators/genetics/', 'CC BY 4.0'] : ['MPI-Leipzig Mind-Brain-Body dataset', doi('10.18112/openneuro.ds000221.v1.0.0'), 'CC0', 'Lesions added by computer']) }))); }
{ const { CASES } = await load('small-vessel/data.js'), SET = { s: ['Stroke Outcome Optimization Project', 'https://doi.org/10.18112/openneuro.ds004889.v1.1.2'], p: ['Precision Aging Network', 'https://openneuro.org/datasets/ds007522'], d: ['Dallas Lifespan Brain Study', 'https://openneuro.org/datasets/ds004856'], l: ['MPI-Leipzig Mind-Brain-Body dataset', 'https://doi.org/10.18112/openneuro.ds000221.v1.0.0'] }; SET.t = SET.s;
  for (const c of CASES) add('small-vessel', c.id, c.id, { s: `${c.who}. ${c.ctx}`, q: c.q[0], ...mix('s' + c.id, c.q[1], c.q[2]), e: c.q[3], ...drawn('small-vessel', c.id, 'Real scans at the level of the finding', [...SET[c.view.scan[0]], 'CC0', 'Straightened, resliced and brightness scaled']) }); }
{ const { CASES, PIC } = await load('arterial-dissection/content.js');
  for (const c of CASES) c.visits.forEach((v, n) => { if (c.sim) { if (!n) add('arterial-dissection', `${c.id}-1`, c.id, { s: `${c.who} ${v.say || ''}`, q: v.q, o: v.o, a: v.a, e: v.e, x: 1 }); } else add('arterial-dissection', `${c.id}-${n + 1}`, c.id, { s: `${c.who} ${v.w}.`, q: v.q, o: v.o, a: v.a, e: v.e, p: v.pics.map(([f, t]) => [`simulators/arterial-dissection/real/${f}.webp`, t]), k: [PIC[c.p][0], doi(PIC[c.p][1]), 'CC BY 4.0', 'Panels cut out, some resized'] }); }); }
{ const { REAL, CASES } = await load('carotid-occlusion/content.js');
  REAL.forEach((c, n) => add('carotid-occlusion', `scan-${n + 1}`, `scan-${n + 1}`, { q: c.tair ? 'What do the two carotids show on this CT angiogram?' : c.q, o: c.o, a: c.a, e: c.why, ...(c.tair ? { x: 1 } : { p: [[`simulators/carotid-occlusion/real/${c.f}.webp`, `Published scan`]], k: [...[c.src].map(s => [s[0], doi(s[1])])[0], 'CC BY 4.0', c.f.startsWith('johansson') ? 'Converted to WebP' : 'Panels cut out, some enlarged'] }) }));
  CASES.forEach((c, n) => { if (c.o) add('carotid-occlusion', `patient-${n + 1}`, `patient-${n + 1}`, { s: c.st, q: 'What do these tests show?', o: c.o, a: c.a, e: c.why, x: 1 }); }); }
{ const { QUIZ } = await load('subarachnoid-hemorrhage/quiz.js');
  QUIZ.forEach((c, n) => add('subarachnoid-hemorrhage', `quiz-${n + 1}`, null, { s: c.q, q: 'What do you do?', ...mix('h' + n, c.o.map(o => o[0]), c.o.findIndex(o => o[1])), w: replies(c.o, 2, 1), e: `${c.o.find(o => o[1])[2].replace(/^Right\. /, '')} ${c.p}`, t: c.h })); }
{ const { CASES } = await load('doppler/cases.js');
  for (const c of CASES) c.q.forEach((q, n) => add('doppler', `${c.id}-${n + 1}`, null, { s: c.story, q: q[0], ...mix('d' + c.id + n, q[1], 0), e: q[2], t: c.topic, ...(n ? {} : { x: 1 }) })); }
{ const { CASES, byId } = await load('vasculopathies/data.js');
  for (const c of CASES) add('vasculopathies', c.id, null, { s: c.story, q: 'What is the most likely diagnosis?', ...mix('w' + c.id, c.opts.map(k => byId[k].name), c.opts.indexOf(c.dx)), e: c.why, x: 1 }); }
{ const { CASES, CAUSE } = await load('spinal-cord/facts.js');
  CASES.forEach((c, n) => add('spinal-cord', `case-${n + 1}`, null, { s: c.q, q: c.mimic ? 'What fits best?' : 'Which mechanism fits best?', ...(c.mimic ? { o: c.o, a: c.a } : { o: c.o.map(k => CAUSE[k]), a: c.o.indexOf(c.a) }), e: c.w })); }
{ const { QUIZ } = await load('stroke-recovery/facts.js');
  QUIZ.forEach((c, n) => { if (!c.sim && !c.real) add('stroke-recovery', `quiz-${n + 1}`, null, { q: c.q, o: c.a, a: c.ok, e: c.w }); }); }
{ const L = classic('nihss/logic.js', 'RULES');
  // A rule that already ends with a question is asked in its own words.
  const ruleText = t => { const item = t.match(/ Score (\S+)\.$/), own = t.match(/^(.*[.!?]) ([^.!?]+\?)$/); return own ? { s: own[1], q: own[2] } : { s: item ? t.slice(0, item.index) : t, q: item ? `What is the score for item ${item[1]}?` : 'What is the score?' }; };
  L.forEach((c, n) => c && add('nihss', `rule-${n + 1}`, null, { ...ruleText(c[0]), o: c[1].map(String), a: c[2], e: c[3] })); }
{ const { CASES } = await load('vision-loss/cases.js'), { byId, COND } = await load('vision-loss/conditions.js'), nm = k => (typeof byId === 'function' ? byId(k) : byId?.[k] || COND.find(c => c.id === k)).name;
  for (const c of CASES) add('vision-loss', c.id, c.id, { s: `${c.who}. “${c.say}” ${c.when}.`, q: 'What is the most likely diagnosis?', ...mix('e' + c.id, c.opt.map(nm), c.opt.indexOf(c.c)), e: c.why, x: 1 }); }
{ const { CASES, CATS } = await load('caa/logic.js'), K = Object.keys(CATS).filter(k => k !== 'support'); // seven choices do not fit on a phone screen: the one that needs tissue is left out where it is not the answer
  CASES.forEach((c, n) => { const k = c.a === 'support' ? Object.keys(CATS).filter(k => k !== 'unsure' && k !== 'unknown').slice(0, 6) : K; add('caa', String(n + 1), n, { s: `Age ${c.s.age}. ${c.v}`, q: 'How do you classify this with the Boston criteria 2.0?', o: k.map(k => k === 'mixed' ? 'Mixed lobar and deep, no category' : CATS[k].short), a: k.indexOf(c.a), e: c.t, x: 1 }); }); }
{ const { CASES, DX } = await load('stroke-or-mimic/cases.js'), k = Object.keys(DX);
  // the clues that settle each case, by their titles. Without them the story alone does not allow an answer
  const KEY = { aura: ['What did you see?', 'How did it start?', 'Then what happened?', 'Has this happened before?'], pca: ['What did you see?', 'How did it start?', 'Then what happened?'], focal: ['Ask his brother how it started', 'Look at the eyes'], rmca: ['Ask his brother how it started', 'Look at the arm', 'Look at the eyes', 'Blood pressure and glucose'],
    todd: ['Ask his brother how it started', 'Ask about his health', 'Hold the right arm up, on arrival', 'Hold it up again, 15 minutes later'], onset: ['Was there a seizure?', 'What came first?', 'Hold the left arm up, two hours later'], hypo: ['Ask his brother how it started', 'Glucose', 'Glucose and arm again, 30 minutes later'], dmstroke: ['First glucose, in the ambulance', 'Glucose since then', 'Hold the right arm up now'],
    functional: ['Hoover sign', 'Hold the left arm up'], parietal: ['How did it start?', 'Any pain before this?', 'Hoover sign', 'Touch both arms', 'Whose hand is this?'] };
  const clues = c => KEY[c.id].map(t => { const q = c.clues.find(q => q.t === t); if (!q) throw new Error(`stroke-or-mimic ${c.id}: no clue "${t}"`); return q.g === 'story' ? q.see : `${t}${t.endsWith('?') ? '' : ':'} ${q.see}`; }).join(' ');
  for (const c of CASES) add('stroke-or-mimic', c.id, c.id, { s: `Age ${c.age}. ${/^Patient \d/.test(c.title) ? '' : c.title + '. '}${c.intro} ${clues(c)}`, q: 'What is the best explanation?', o: k.map(k => DX[k]), a: k.indexOf(c.dx), e: c.written, x: 1 }); }
{ const { CLUES, CAUSES } = await load('hemorrhage-ct/cases.js'); // six of its eleven causes: the right one and five that are mixed in
  for (const c of CLUES) { const id = c.id, L = [c.right, ...CAUSES.map((_, i) => i).filter(i => i !== c.right)], m = mix('c' + id, L.slice(1).map(i => CAUSES[i]), 0).o.slice(0, 5), z = mix('z' + id, [CAUSES[c.right], ...m], 0); add('hemorrhage-ct', id, id, { s: `${c.who}. Created case: the pathology was added to a real scan.`, q: 'What is the most likely cause?', ...z, e: `${[].concat(c.say)[0]} ${c.why}`, x: 1 }); } }

for (const { i, ...q } of OWN) add('class', i, null, q);
// they stand alone, so the daily review may ask them too, except those for fellows
// a topic with an approved set is asked from that set only. The NIHSS keeps its drills on single items, which the set leaves to them
for (const slug in TOPICS) if (slug !== 'nihss') DAILY[slug] = {};
for (const [slug, L] of Object.entries(TOPICS)) for (const { i, lev, s, q, o, a, e, p, k, src } of L) { const n = i.replace('topic-', ''), m = FOLLOWS[slug]?.[n]?.split(' '); if (m) delete FOLLOWS[slug][n]; add(slug, i, null, { s, q, o, a, e, p, k: k?.map(t => t.replace(/\.$/, '')), src, m: lev === 'F' ? undefined : m }); if (lev !== 'F') (DAILY[slug] ||= {})[i] = 0; }
const all = [...JSON.parse(readFileSync(new URL('simulators.json', R))).simulators, { slug: 'class' }], C = JSON.parse(readFileSync(new URL('teach/cases.json', R))), res = {};
let n = 0, daily = 0; const LIMIT = { q: 300, o: 180, s: 900, options: 7 };
for (const s of all) {
  const L = out[s.slug]; if (!L) continue; const seen = new Set();
  res[s.slug] = L.map(x => {
    const name = x.t || C[s.slug]?.cases?.find(c => c[0] === x.c)?.[1], y = { i: x.i, c: x.c, t: name, s: text(x.s) || undefined, q: text(x.q), o: x.o.map(text), a: x.a, e: text(x.e).replace(/^(Right|Yes|Correct)\. /, ''), p: x.p?.map(([f, t]) => [f, text(t)]), k: x.p && x.k, x: x.x, w: undefined, go: x.go, src: x.src, m: x.m }, bad = m => { throw new Error(`${s.slug} ${x.i}: ${m}`); };
    const P = ALONE[s.slug]?.[x.i]; if (P) { const [ps, pq] = P; if (y.x) bad('it needs its case open, so tools/poll-stems.mjs cannot make it stand alone'); if (DAILY[s.slug]?.[x.i] != null) bad('it has words in both tools/poll-stems.mjs and tools/daily-questions.mjs'); if (ps) y.s = text(typeof ps === 'function' ? ps(y.s) : ps); if (pq) y.q = text(pq); delete ALONE[s.slug][x.i]; }
    if (seen.has(y.i)) bad('the id is used twice'); seen.add(y.i);
    if (!/^[\w-]+$/.test(y.i) || /_/.test(y.i)) bad('the id may hold only letters, digits and hyphens');
    if (!(y.a >= 0 && y.a < y.o.length)) bad('no right answer');
    if (y.o.length < 2 || y.o.length > LIMIT.options || new Set(y.o).size !== y.o.length) bad(`${y.o.length} answers`);
    if (y.q.length > LIMIT.q || (y.s || '').length > LIMIT.s || y.o.some(o => !o || o.length > LIMIT.o)) bad('too long: ' + Math.max(...y.o.map(o => o.length)));
    if (/undefined|\[object/.test(JSON.stringify(y))) bad('a text is missing');
    if (y.src && !y.src.every(r => r[0] && /^https:/.test(r[1]))) bad('a source without a link');
    if (y.c != null && C[s.slug]?.cases && !C[s.slug].cases.some(c => c[0] === y.c)) bad('no such case: ' + y.c);
    for (const c of y.m || []) if (!C[s.slug]?.cases?.some(x => x[0] === c)) bad('it follows a case that is not there: ' + c);
    if (y.p && !(y.k?.length > 2 && y.k[0] && /^https:/.test(y.k[1]) && /^CC(0| BY(-NC(-SA)?)? (3|4)\.0)$/.test(y.k[2]))) bad('the pictures have no credit, or a license that does not allow changes');
    for (const [f] of y.p || []) if (!existsSync(new URL(f, R))) bad('no such picture: ' + f);
    const D = DAILY[s.slug]?.[x.i]; if (D != null) { // how the daily review asks it
      if (y.x) bad('the daily review cannot ask it, because it needs its case'); const [ds, dq, de] = (D || []).map((v, i) => typeof v === 'function' ? v([y.s, y.q, y.e][i]) : v), d = { s: ds && text(ds), q: dq && text(dq), e: de && text(de) };
      if ((d.q || '').length > LIMIT.q || (d.s || '').length > LIMIT.s || /undefined|\[object/.test(JSON.stringify(d))) bad('the text for the daily review'); y.d = ds || dq || de ? d : 1; daily++; delete DAILY[s.slug][x.i];
    }
    const W = { ...x.w, ...WHY[s.slug]?.[x.i] }; if (WHY[s.slug]) delete WHY[s.slug][x.i]; // each reply has to belong to an answer that is there and wrong
    for (const k of Object.keys(W)) if (!y.o.includes(k) || k === y.o[y.a]) bad('a reply to an answer that is not there or not wrong: ' + k); if (Object.keys(W).length) y.w = y.o.map(o => W[o] || null);
    if (s.slug === 'nihss') { const item = y.q.match(/item (\d+\w?)\?$/)?.[1], part = item ? ITEM[item] : /Score the arm\.$/.test(y.s) ? 'Arm' : /Score the leg\.$/.test(y.s) ? 'Leg' : ''; if (part) y.go = [`simulators/nihss/?go=nihss-item-${part.toLowerCase().replace(/ /g, '-')}`, `Open the item: ${part}`]; }
    if (y.go && !existsSync(new URL(y.go[0].replace(/\?.*/, 'index.html'), R))) bad('no such page: ' + y.go[0]);
    const open = y.go?.[0].match(/^simulators\/([\w-]+)\/\?open=(.+)$/); if (open && !C[open[1]].cases.some(c => c[0] === open[2])) bad('no such case: ' + y.go[0]);
    n++; return y;
  });
}
{ const left = Object.entries(FOLLOWS).flatMap(([s, L]) => Object.keys(L).map(i => `${s} ${i}`)); if (left.length) throw new Error('tools/topic-cases.mjs names questions that are gone: ' + left.join(', ')); }
{ const left = Object.entries(DAILY).flatMap(([s, L]) => Object.keys(L).map(i => `${s} ${i}`)); if (left.length) throw new Error('tools/daily-questions.mjs names questions that are gone: ' + left.join(', ')); }
{ const left = Object.entries(ALONE).flatMap(([s, L]) => Object.keys(L).map(i => `${s} ${i}`)); if (left.length) throw new Error('tools/poll-stems.mjs names questions that are gone: ' + left.join(', ')); }
{ const left = Object.entries(WHY).flatMap(([s, L]) => Object.keys(L).map(i => `${s} ${i}`)); if (left.length) throw new Error('tools/class-sets.mjs names questions that are gone: ' + left.join(', ')); }
for (const x of SETS) for (const id of x.q) { const [s, i] = id.split('/'), q = res[s]?.find(q => q.i === i); if (!q || q.x) throw new Error(`ready-made set "${x.t}": ${id} is gone or needs its case open`); }
writeFileSync(new URL('teach/sets.json', R), JSON.stringify(SETS) + '\n');
writeFileSync(new URL('teach/questions.json', R), '{\n' + Object.entries(res).map(([k, v]) => `${JSON.stringify(k)}:[\n${v.map(x => JSON.stringify(x)).join(',\n')}\n]`).join(',\n') + '\n}\n');
console.log(n, 'poll questions from', Object.keys(res).length - 1, 'simulators and the ready-made sets,', Object.values(res).flat().filter(x => x.p).length, 'with pictures,', daily, 'also in the daily review');
