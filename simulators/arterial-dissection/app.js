import { loadTree, lesion, COURSE, DAYS, numbers, bright, middle, split, clamp, onDay } from './model.js?v=20261231side';
import { loadScan, Scan, TESTS } from './scan.js?v=20261231side';
import { loadBones } from './angio.js?v=20261231side';
import { Wall, LEGEND } from './wall.js?v=20261231side';
import { strokeLab } from './strokes.js?v=20261231side';
import { REF, PIC, today, VERDICT, WHEN, SERIES, WALLS, wallSays, MYTH, NECKBRAIN, PROOF, AGES, URGENT, MIMICS, ALSO, CASES } from './content.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
import { $, el, put, btn, press } from './dom.js?v=20261231side';
const PAGES = { learn: 'Learn', wall: 'The wall', strokes: 'Strokes', mimics: 'Look-alikes', practice: 'Practice' }, NAME = Object.fromEntries(TESTS), SIDE = { R: 'right', L: 'left' };
const P = (t, c = '') => el('p', { textContent: t, className: c }), H = (t, n = 'h3') => el(n, { textContent: t }), doi = d => 'https://doi.org/' + d;
const link = (t, h) => el('a', { textContent: t, href: h }), between = L => L.flatMap((x, i) => i ? [', ', x] : [x]);
const cites = L => L?.length ? el('p', { className: 'cites' }, 'Source: ', between(L.map(k => link(REF[k][0], doi(REF[k][1]))))) : null;
const credit = (...L) => el('p', { className: 'credit' }, 'Pictures: ', between(L.filter(Boolean).map(k => link(PIC[k][0], doi(PIC[k][1])))), k0(L));
const k0 = L => `. CC BY 4.0. Cropped. ${L[0] ? 'Marks are the authors’ own.' : ''}`;
const table = L => el('div', { className: 'tw' }, el('table', { className: 'cmpt' }, el('thead', {}, el('tr', {}, L[0].map(t => el('th', { scope: 'col', textContent: t })))), el('tbody', {}, L.slice(1).map(r => el('tr', {}, r.map((t, i) => el(i ? 'td' : 'th', i ? { textContent: t } : { scope: 'row', textContent: t })))))));
const when = t => t < .5 ? 'First day' : t < 14 ? `Day ${Math.round(t)}` : t < 57 ? `Week ${Math.round(t / 7)}` : t > 350 ? '1 year' : `Month ${Math.round(t / 30.4)}`;
const pics = (L, alt) => el('div', { className: 'pics' + (L.length < 2 ? ' solo' : '') }, L.map(([f, c]) => el('figure', {}, el('img', { src: `real/${f}.webp`, alt: `${alt} ${c}` }), el('figcaption', { textContent: c }))));
const legend = () => el('p', { className: 'key' }, LEGEND.map(([c, n]) => { const i = el('i'); i.style.background = c; return el('span', {}, i, n); }));
let page = '', clock = 0;

/* ---- Learn: one artery through a year ---- the time bar gives the early days more room */
const learn = { course: 'heal', side: 'R', t: 14, on: false }, STEP = 100, TOP = (DAYS.length - 1) * STEP;
const toDay = v => { const i = Math.min(DAYS.length - 2, v / STEP | 0); return DAYS[i] + (DAYS[i + 1] - DAYS[i]) * (v / STEP - i); }, toBar = t => { let i = 0; while (i < DAYS.length - 2 && t > DAYS[i + 1]) i++; return (i + (t - DAYS[i]) / (DAYS[i + 1] - DAYS[i])) * STEP; };
let scan, wall, queued;
/* the wall in 3D for this day */
function wallOf(les, side, t) { const n = numbers(les, side, t), wide = n.outer / n.normal, sac = clamp(n.sac * .25, 0, 1.5), shut = n.lumen < .2; return { lum: shut ? .06 : clamp(1 - n.narrow / 100, .06, 1), push: clamp((wide - 1) * 1.6, 0, 1.2), depth: les.course === 'sac' || les.course === 'fade' ? .85 : .25, sac, tear: t < 100 || sac > .3 || shut ? 1 : 0, clot: t < 30 ? 1 : 0 }; }
function headline(n, b, t) { const shut = n.lumen < .2; if (shut) return t > 100 ? 'Closed, and the artery has shrunk' : 'Closed by blood in its wall'; if (n.sac > 1.5) return n.narrow > 15 ? 'Narrowed, with an aneurysm' : 'Open, with an aneurysm'; if (n.narrow > 45) return n.blood < .9 && t > 60 ? 'Settled, but still narrow' : 'A narrow channel'; if (n.narrow > 12) return n.blood > .9 && t < 40 ? 'Blood in the wall, channel almost open' : 'Opening up'; return n.blood > .7 ? t > 60 ? 'Channel open, wall still thick' : 'Channel open, blood still in the wall' : 'Looks healed'; }
function showDay() {
  const les = learn.les, { side, t } = learn, n = numbers(les, side, t), b = bright(les, t), S = today(n, b, t), mm = v => v < .2 ? 'Closed' : `${v.toFixed(1)} mm`;
  $('day').value = when(t); $('t').value = toBar(t); $('t').setAttribute('aria-valuetext', when(t)); for (const m of $('marks').children) press(m, Math.abs(+m.value - t) < .5);
  $('hd').textContent = headline(n, b, t); wall?.set(wallOf(les, side, t));
  put($('nm'), [['Channel', mm(n.lumen)], ['Whole artery', mm(n.outer)], ['Healthy width', mm(n.normal)], n.sac > 1 ? ['Aneurysm', mm(n.sac)] : null].filter(Boolean).map(([a, v]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: v }))));
  put($('sees'), TESTS.map(([id, name]) => { const [v, w] = S[id], q = el('button', { type: 'button', onclick: () => { scan.show(side, id === 'cta' && n.sac > 1.5 ? les.sacAt : middle(les), id); marks(); } }, el('b', { textContent: name }), el('em', { className: v, textContent: VERDICT[v] }), el('span', { textContent: w })); q.value = id; press(q, scan.test === id); return q; }));
}
const marks = () => { for (const q of $('sees').children) press(q, q.value === scan.test); };
function setDay(t, now) { learn.t = clamp(t, 0, 365); showDay(); if (queued && !now) return; const f = () => { queued = 0; scan.load({ [learn.side]: learn.les }, learn.t); }; if (now) f(); else queued = setTimeout(f, 30); }
function setCourse(c, side = learn.side) { const same = side === learn.side && learn.les; learn.course = c; learn.side = side; learn.les = lesion(c, side === 'L' ? { turn: .9 } : {}); for (const b of $('course').children) press(b, b.value === c); for (const b of $('side').children) press(b, b.value === side); showDay(); scan.load({ [side]: learn.les }, learn.t, same ? {} : { look: side }); }
function play(on = !learn.on) { learn.on = on; if (on && learn.t > 360) learn.t = 0; $('play').textContent = on ? 'Pause' : 'Play'; }
function buildLearn() {
  scan = new Scan($('v-learn'), { on: () => { marks(); showDay(); } }); put($('course'), Object.entries(COURSE).map(([k, c]) => btn(c.n, () => setCourse(k), '', { value: k }))); put($('side'), btn('Right carotid', () => setCourse(learn.course, 'R'), '', { value: 'R' }), btn('Left carotid', () => setCourse(learn.course, 'L'), '', { value: 'L' }));
  $('t').max = TOP; $('t').oninput = () => { play(false); setDay(toDay(+$('t').value)); }; $('play').onclick = () => play();
  put($('marks'), DAYS.map((d, i) => { const b = btn(['Day 0', '3', '7', '14', '30', 'Month 2', '3', '6', '1 year'][i], () => { play(false); setDay(d); }, '', { value: d, ariaLabel: when(d) }); b.style.left = i / (DAYS.length - 1) * 100 + '%'; return b; }));
  wall = new Wall($('w3')); $('w3').after(legend());
  put($('whens'), WHEN.map(([h, t, r]) => el('div', {}, H(h), P(t), cites(r))));
  put($('ages'), table(AGES), cites(['habs'])); put($('urgent'), URGENT.map(([h, t, r]) => el('div', {}, H(h), P(t), cites(r)))); put($('series'), SERIES.map(s => el('figure', {}, el('a', { className: 'pic', href: `real/${s.f}.webp` }, el('img', { src: `real/${s.f}.webp`, alt: s.alt, loading: 'lazy' })), H(s.t), P(s.d), el('p', { className: 'cites' }, link(PIC[s.p][0], doi(PIC[s.p][1])), ', CC BY 4.0, cropped'))));
  setCourse('heal');
}

/* ---- The wall ---- */
const W = { depth: .08, blood: .8, tear: true, brain: false, burst: false }; let wall2;
function drawWall() {
  const q = split(W.depth, W.blood), burst = W.burst && W.blood > .08; for (const k of ['depth', 'blood']) $('wl-' + k).value = W[k] * 100; press($('wl-tear'), W.tear); press($('wl-burst'), burst); $('wl-burst').disabled = W.blood <= .08; press($('wl-brain'), W.brain); press($('wl-neck'), !W.brain);
  $('wl-deep').value = W.depth < .3 ? 'Under the inner layer' : W.depth > .7 ? 'Under the outer layer' : 'In the middle'; $('wl-much').value = W.blood < .08 ? 'None' : W.blood < .4 ? 'A little' : W.blood < .7 ? 'Some' : 'A lot';
  for (const b of $('wl-set').children) { const o = WALLS.find(x => x.id === b.value).o; press(b, Math.abs(o.depth - W.depth) < .02 && Math.abs(o.blood - W.blood) < .02); }
  wall2.set({ ...q, depth: W.depth, tear: W.tear && W.blood > .08 ? 1 : 0, clot: W.tear && W.blood > .08 ? 1 : 0, thin: W.brain ? 1 : 0, burst: burst ? 1 : 0 }); const s = wallSays(W, { ...q, burst }); put($('wl-say'), H(burst ? 'It has burst' : s.h, 'h2'), s.T.map(t => P(t)), el('dl', { className: 'facts' }, [['Channel narrowed by', `${Math.round(s.narrow)}%`], ['Artery widened by', `${Math.round(s.bulge)}%`]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))));
}
function buildWall() {
  wall2 = new Wall($('w3b')); $('w3b').after(legend()); put($('wl-set'), WALLS.map(x => btn(x.n, () => { Object.assign(W, x.o); drawWall(); }, '', { value: x.id }))); for (const k of ['depth', 'blood']) $('wl-' + k).oninput = e => { W[k] = e.target.value / 100; drawWall(); };
  $('wl-tear').onclick = () => { W.tear = !W.tear; drawWall(); }; $('wl-burst').onclick = () => { W.burst = !W.burst; drawWall(); }; $('wl-brain').onclick = () => { W.brain = true; drawWall(); }; $('wl-neck').onclick = () => { W.brain = false; drawWall(); }; put($('t-myth'), table(MYTH), cites(['mayer'])); put($('t-neck'), table(NECKBRAIN), cites(['park', 'kuwa', 'eso', 'aha'])); drawWall();
}

/* ---- Look-alikes ---- */
let mscan, mim = 0;
function showMimic(i) {
  mim = i; const m = MIMICS[i]; [...$('mlist').children].forEach((b, j) => press(b, i === j)); $('m-sim').hidden = !m.sim; $('m-img').hidden = !!m.sim;
  if (m.sim) { mscan ||= new Scan($('m-sim')); mscan.load(m.sim, m.day, { test: m.test, look: m.side }); mscan.show(m.side, m.at, m.test); } else put($('m-img'), el('p', { className: 'chip', textContent: 'Published patients' }), pics(m.img, m.n + '.'), credit(m.p, m.p2));
  put($('m-say'), H(m.n, 'h2'), P(m.fool, 'lead'), H('How to tell'), el('ul', { className: 'tell' }, m.tell.map(t => el('li', { textContent: t }))), cites(m.refs), m.link ? el('p', { className: 'cites' }, 'More on this: ', link(m.link[1], `../${m.link[0]}/`)) : null);
}
function buildMimics() { put($('mlist'), MIMICS.map((m, i) => btn(m.n, () => showMimic(i)))); put($('also'), ALSO.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))); showMimic(0); }

/* ---- Practice ---- */
let pscan, cs = 0, at = 0; const done = {}; const log = i => done[i] ||= [];
const total = i => CASES[i].visits.length, score = i => log(i).filter((v, k) => v === CASES[i].visits[k].a).length;
function openCase(i) { cs = i; at = Math.min(log(i).filter(v => v != null).length, total(i) - 1); visit(at); }
function visit(k) {
  at = k; const c = CASES[cs], v = c.visits[k], L = log(cs), got = L[k], open = L.length; [...$('clist').children].forEach((b, j) => { press(b, j === cs); b.classList.toggle('done', log(j).length === total(j)); });
  put($('p-who'), H(`Patient ${cs + 1}`, 'h2'), P(c.who, 'lead')); const twice = c.visits.filter(x => x.w === v.w).length > 1;
  put($('p-steps'), el('div', { className: 'steps tabs', role: 'group', ariaLabel: 'Visits' }, c.visits.map((x, j) => c.visits.findIndex(y => y.w === x.w) === j ? btn(x.w, () => visit(c.visits.findLastIndex((y, m) => y.w === x.w && m <= open)), '', { disabled: j > open, ariaPressed: x.w === v.w }) : null)), el('p', { className: 'chip', textContent: c.sim ? 'Simulated' : 'Published patient' }));
  $('p-sim').hidden = !c.sim; $('p-img').hidden = !!c.sim;
  if (c.sim) { pscan ||= new Scan($('p-sim')); const side = c.sim.R ? 'R' : 'L', fresh = pscan.case !== cs || pscan.w !== v.w + v.tests + v.first; if (fresh) { pscan.case = cs; pscan.w = v.w + v.tests + v.first; pscan.load(c.sim, v.t, { tests: v.tests, test: v.first, look: side }); if (c.sim[side].kind) pscan.go(pscan.k); } } else put($('p-img'), pics(v.pics, `${v.w}.`), credit(c.p));
  const box = $('p-q'), kids = [v.say ? P(v.say) : null, H(v.q), el('div', { className: 'opts' }, v.o.map((o, j) => btn(o, () => { L[k] = j; if (L.length === total(cs)) window.Neurountangled?.done(c.id, score(cs) / total(cs)); visit(k); $('p-a').firstElementChild?.focus?.(); }, got == null ? '' : j === v.a ? 'yes' : j === got ? 'no' : '', { disabled: got != null })))]; put(box, kids);
  const last = k === total(cs) - 1, all = CASES.every((_, i) => log(i).length === total(i));
  put($('p-a'), got == null ? null : [el('p', { className: 'v ' + (got === v.a ? 'ok' : 'bad'), textContent: got === v.a ? 'Correct' : 'Not quite', tabIndex: -1 }), P(v.e), v.see ? btn('Show me on the scan', () => { pscan.show(...v.see); $('v-prac').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 'ghost') : null,
    !last ? btn(c.visits[k + 1].w === v.w ? 'Next question' : `Go to: ${c.visits[k + 1].w}`, () => { visit(k + 1); $('v-prac').scrollIntoView({ block: 'nearest' }); }, 'go') : [el('p', { className: 'v', textContent: `${score(cs)} of ${total(cs)} correct in this patient` }), debrief(c), el('div', { className: 'btns' }, btn('Try again', () => { delete done[cs]; if (pscan) pscan.case = -1; openCase(cs); }, 'ghost'), cs < CASES.length - 1 ? btn('Next case', () => { openCase(cs + 1); $('clist').scrollIntoView({ block: 'nearest' }); }, 'go') : null)],
    all ? P(`All patients: ${CASES.reduce((a, _, i) => a + score(i), 0)} of ${CASES.reduce((a, _, i) => a + total(i), 0)} correct`, 'v') : null].flat());
}
const debrief = c => window.Neurountangled?.graded?.({ id: c.id, ...DEBRIEFS[c.id] }, c.visits.map((v, k) => [`${v.w}: ${v.q}`, v.o[log(cs)[k]], v.o[v.a]]), 'Nothing. You answered every question correctly.');
function buildPractice() { put($('clist'), CASES.map((c, i) => btn(String(i + 1), () => openCase(i), '', { ariaLabel: `Patient ${i + 1}` }))); openCase(0); }

/* ---- Pages ---- */
let lab; const BUILD = { learn: buildLearn, wall: buildWall, strokes: () => { lab = strokeLab($('lab')); put($('proof'), PROOF.map(([h, t, r]) => el('div', {}, H(h), P(t), cites(r)))); put($('two'), pics([['two-dwi', 'Left: DWI. Right: MRA. Top: first scan. Bottom: two days later']], 'Brain MRI.'), credit('two')); }, mimics: buildMimics, practice: buildPractice }, built = {};
function go(p) { if (!PAGES[p]) p = 'learn'; page = p; for (const k in PAGES) $('p-' + k).hidden = k !== p; for (const b of $('modes').children) press(b, b.value === p); if (!built[p]) { built[p] = 1; BUILD[p](); } if (p !== 'learn' && built.learn) play(false); }
put($('modes'), Object.entries(PAGES).map(([k, n]) => btn(n, () => { go(k); history.replaceState(null, '', '#' + k); }, '', { value: k }))); addEventListener('hashchange', () => go(location.hash.slice(1)));
let next = 0; function tick(ms) { const s = ms / 1000; clock = s; if (page === 'learn') { if (learn.on && s > next) { next = s + .16; const v = toBar(learn.t) + 5; if (v >= TOP) play(false); setDay(toDay(Math.min(v, TOP))); } scan.tick(s); wall.tick(s); } if (page === 'wall') wall2.tick(s); if (page === 'mimics' && MIMICS[mim].sim) mscan?.tick(s); if (page === 'practice' && CASES[cs].sim) pscan?.tick(s); requestAnimationFrame(tick); }
(async () => { loadTree(await (await fetch('scans/tree.json')).json()); await Promise.all([loadScan(), loadBones()]); go(location.hash.slice(1) || 'learn'); $('load').hidden = true; requestAnimationFrame(tick); })().catch(e => { $('load').textContent = 'The scan did not load. Reload the page to try again.'; console.error(e); });
