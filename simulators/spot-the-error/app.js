import { CASES, REFS, KINDS, HABITS, wrong, text } from './cases.js?v=20261231side';
import * as G from './logic.js?v=20261231side';
const $ = q => document.querySelector(q), el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) k.startsWith('on') ? e.addEventListener(k.slice(2), v) : v === true ? e.setAttribute(k, '') : v === false || v == null || e.setAttribute(k, v); e.append(...c.flat(9).filter(x => x != null && x !== false)); return e; };
const KEY = 'spot-the-error-scores', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, put = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private window */ } };
const doc = $('#doc'), panel = $('#panel'), phone = () => innerWidth < 1000, sources = l => l.ref ? [' (', l.ref.map((r, i) => [i ? ', ' : '', el('a', { href: REFS[r][1] }, REFS[r][2])]), ')'] : null;
/* S: the open case. step: 'find', 'fix' or 'end'. L: marked lines. fixes: { line: true or false }. at: which mistake is being put right */
let S = null;

function strip() {
  const D = get(); for (const b of document.querySelectorAll('#mode button')) b.setAttribute('aria-pressed', String((b.dataset.v === 'cases') === !!S));
  $('#strip').hidden = !S; $('#strip').replaceChildren(...CASES.map((c, i) => { const n = D[c.id]; return el('button', { type: 'button', 'aria-pressed': String(S?.c === c), 'aria-label': `Case ${i + 1}, ${KINDS[c.kind].toLowerCase()}${n == null ? '' : `, best ${Math.round(n * 6)} of 6`}`, onclick: () => open(i) }, String(i + 1), el('small', { 'aria-hidden': 'true' }, n == null ? '–' : `${Math.round(n * 6)}/6`)); }));
}
function learn() {
  S = null; window.Neurountangled?.at?.(null); strip(); $('#play').hidden = true; $('#learn').hidden = false;
  $('#habits').replaceChildren(...HABITS.map(([h, line, why, right]) => { const li = el('li', {}, el('h3', {}, h), el('p', { class: 'ex' }, line), el('button', { type: 'button', class: 'ghost', onclick: e => { e.currentTarget.replaceWith(el('p', { class: 'fixed', tabindex: '-1' }, right), el('p', {}, why)); li.querySelector('.fixed').focus({ preventScroll: true }); } }, 'What should it say?')); return li; }));
}
function open(i) {
  const c = CASES[i]; S = { c, i, step: 'find', L: [], fixes: {}, at: 0 }; window.Neurountangled?.at?.(c.id); $('#play').hidden = false; $('#learn').hidden = true; strip(); draw();
}
const facts = c => el('section', { class: 'know' }, el('h2', {}, c.topic), el('p', { class: 'who' }, c.who), el('h3', {}, 'What you know for sure'), el('ul', {}, c.facts.map(f => el('li', {}, f))));
const picture = p => p && el('figure', {}, el('img', { src: `img/${p.f}.webp`, width: p.w, height: p.h, alt: p.alt }), el('b', { class: 'r', 'aria-hidden': 'true' }, 'R'), el('b', { class: 'l', 'aria-hidden': 'true' }, 'L'), el('figcaption', {}, 'Scan: ', el('a', { href: p.by[1] }, p.by[0]), ', ', p.by[3] ? el('a', { href: p.by[3] }, p.by[2]) : p.by[2]));

/* the document, with the marks of the learner and later the corrections in red */
function line(l, i) {
  const { step, L, fixes, c } = S, on = L.includes(i);
  if (step === 'find') return el('li', {}, el('button', { type: 'button', 'aria-pressed': String(on), 'data-i': i, onclick: () => { const N = G.mark(L, i); if (N === L) { $('#left').textContent = 'You have used all three marks. Tap a marked line to take one back.'; return; } S.L = N; draw(i); } }, text(l)));
  const bad = wrong(l), now = step === 'fix' && G.errors(c)[S.at] === i && fixes[i] == null, done = bad && fixes[i] != null, tag = bad ? on ? 'You found it' : 'Missed' : on ? 'This was right' : '';
  return el('li', { class: [bad ? on ? 'got' : 'miss' : on ? 'false' : '', now && 'now'].filter(Boolean).join(' ') || null }, el('div', {}, done ? [el('s', {}, l.t), el('ins', {}, l.ok)] : text(l), tag && el('small', {}, tag), step === 'end' && !bad && l.fine && el('em', {}, l.fine)));
}
function sheet() {
  const { c, step } = S; doc.className = step === 'end' ? 'over' : step; doc.replaceChildren(el('p', { class: 'kind' }, KINDS[c.kind]), el('h2', {}, c.title), el('ol', {}, c.lines.map(line)));
}
function draw(focus) {
  const { c, step, L } = S; $('#pic').replaceChildren(...[picture(c.pic)].filter(Boolean)); sheet();
  if (step === 'find') panel.replaceChildren(facts(c), el('section', { class: 'ask' }, el('h3', {}, 'Three lines are wrong. Tap them.'), el('p', { id: 'left', role: 'status' }, L.length < G.MAX ? `${L.length} of 3 marked` : 'All three marked. Ready?'), el('button', { type: 'button', class: 'main', disabled: L.length < G.MAX, onclick: check }, 'Check my marks')));
  if (focus != null) doc.querySelector(`[data-i="${focus}"]`)?.focus({ preventScroll: true });
}
const say = n => ['You found none of the three', 'You found one of the three', 'You found two of the three', 'You found all three'][n];
function check() { S.step = 'fix'; sheet(); fix(true); }
/* one mistake after the other: what should the line say? */
function fix(first) {
  const { c, L } = S, E = G.errors(c), i = E[S.at], l = c.lines[i]; sheet();
  const out = el('div', { role: 'status' }), box = el('section', { class: 'ask' }, el('p', { class: 'dim' }, `Mistake ${S.at + 1} of 3`), el('h3', { tabindex: '-1' }, 'What should this line say?'), el('p', { class: 'ex' }, l.t), el('div', { class: 'opts' }, G.options(c, i).map(o => el('button', { type: 'button', 'data-ok': o.ok ? '1' : null, onclick: e => {
    S.fixes[i] = o.ok; for (const b of box.querySelectorAll('.opts button')) { b.disabled = true; if (b.dataset.ok) b.classList.add('yes'); } if (!o.ok) e.currentTarget.classList.add('no'); sheet();
    const next = el('button', { type: 'button', class: 'main', onclick: () => { if (S.at < 2) { S.at++; fix(); } else end(); } }, S.at < 2 ? 'Next mistake' : 'See the result');
    out.append(el('p', {}, el('b', { class: o.ok ? 'ok' : 'bad' }, o.ok ? 'Yes. ' : 'No. '), l.why, sources(l)), el('p', {}, el('b', {}, 'If nobody had noticed: '), l.harm), next); next.focus({ preventScroll: true }); if (phone()) next.scrollIntoView({ block: 'nearest' });
  } }, o.t))), out);
  panel.replaceChildren(...[first && el('p', { class: 'big', role: 'status' }, say(G.caught(c, L).length) + '.'), box].filter(Boolean)); box.querySelector('h3').focus({ preventScroll: true }); if (phone()) panel.scrollIntoView({ block: 'start' });
}
function end() {
  const { c, L, fixes, i } = S, E = G.errors(c), n = G.caught(c, L).length, m = E.filter(k => fixes[k]).length, v = G.score(c, L, fixes), D = get(); S.step = 'end'; if (!(D[c.id] >= v)) put({ ...D, [c.id]: v }); window.Neurountangled?.done?.(c.id, v); strip(); sheet();
  const false_ = G.falseAlarms(c, L), last = i === CASES.length - 1;
  panel.replaceChildren(el('section', { class: 'end-of' }, el('h2', { tabindex: '-1' }, n === 3 ? 'Nothing got through' : n === 0 ? 'All three got through' : `${n} caught, ${3 - n} got through`), el('ul', { class: 'sum' }, el('li', {}, el('b', {}, `${n} of 3`), ' mistakes found'), el('li', {}, el('b', {}, `${m} of 3`), ' lines put right')),
    n < 3 && [el('h3', {}, 'What reached the patient'), el('ul', { class: 'harm' }, E.filter(k => !L.includes(k)).map(k => el('li', {}, c.lines[k].harm)))],
    false_.length > 0 && el('p', {}, false_.length > 1 ? `You also marked ${false_.length} lines that were right. ` : 'You also marked a line that was right. ', 'They are labeled in the document.'.replace('They are', false_.length > 1 ? 'They are' : 'It is')),
    el('h3', {}, 'What to remember'), el('p', {}, c.keep), el('div', { class: 'btns' }, el('button', { type: 'button', class: 'main', onclick: () => { open(last ? 0 : i + 1); scrollTo({ top: 0 }); } }, last ? 'Back to case 1' : 'Next case'), el('button', { type: 'button', class: 'ghost', onclick: () => { open(i); scrollTo({ top: 0 }); } }, 'Try again'))));
  panel.querySelector('h2').focus({ preventScroll: true }); if (phone()) panel.scrollIntoView({ block: 'start' });
}
for (const b of document.querySelectorAll('#mode button')) b.onclick = () => b.dataset.v === 'learn' ? learn() : open(Math.max(0, CASES.findIndex(c => get()[c.id] == null)));
$('#go').onclick = () => { open(Math.max(0, CASES.findIndex(c => get()[c.id] == null))); scrollTo({ top: 0 }); };
$('#refs').replaceChildren(...REFS.map(([t, u]) => el('li', {}, t + ' ', el('a', { href: u }, u.replace(/^https:\/\/(www\.)?/, '').replace(/^doi\.org\//, 'doi:').split('/drug')[0]))));
learn();
