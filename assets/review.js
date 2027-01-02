/* The page of the daily review: one question at a time, the answer straight after it, and at the end what was missed. assets/daily.js chooses the questions. */
import { open, answer, swap, waiting, missed, read, current, KNOWN, TOPICS } from 'daily';
const main = document.getElementById('main'), S = JSON.parse(document.getElementById('data').textContent), V = new URL(import.meta.url).search, HOME = new URL('../', import.meta.url);
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) if (v == null || v === false) continue; else if (a === 'text') e.textContent = v; else if (a.startsWith('on')) e[a] = v; else e.setAttribute(a, v === true ? '' : v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
const LICENSE = { CC0: 'publicdomain/zero/1.0/', 'CC BY 3.0': 'licenses/by/3.0/', 'CC BY 4.0': 'licenses/by/4.0/', 'CC BY-NC 3.0': 'licenses/by-nc/3.0/' };
const LEAD = 'Five questions a day from different simulators. The ones you miss come back.';
let Q, R;
const get = id => { const [s, i] = id.split('/'); const x = Q[s].find(x => x.i === i); return { slug: s, ...x, ...x.d }; }; // d: the words of the daily review, where they differ from the polls
const at = f => new URL(f, HOME).href, caseUrl = q => at(`simulators/${q.slug}/${q.c != null ? `?open=${encodeURIComponent(q.c)}` : ''}`);
const page = (...k) => main.replaceChildren(...k.flat().filter(Boolean));
const go = e => { scrollTo({ top: 0, behavior: 'instant' }); e.focus({ preventScroll: true }); };

// five knots on a thread: right, missed, this one, still to come
const knots = now => el('ol', { class: 'knots', 'aria-label': 'Today’s questions' }, R.today.ids.map((id, i) => { const a = R.today.a[i], ok = a != null && a === get(id).a; return el('li', { class: a == null ? i === now ? 'now' : '' : ok ? 'ok' : 'no', 'aria-current': i === now && 'step' }, el('span', { text: `Question ${i + 1}: ${a == null ? i === now ? 'this one' : 'to come' : ok ? 'right' : 'missed'}` })); }));

function big(src, alt) { // scans are wide, so a tap shows them at full size
  const d = el('dialog', { class: 'big', 'aria-label': alt, onclick: e => { if (e.target === d) d.close(); }, onclose: () => d.remove() }, el('button', { type: 'button', class: 'btn', text: 'Close', onclick: () => d.close() }), el('div', { tabindex: 0 }, el('img', { src, alt }))); document.body.append(d); d.showModal();
}
function pictures(q, n) {
  if (!q.p) return null; const [who, url, license, changed] = q.k; let failed = false;
  const box = el('div', { class: `pics n${Math.min(q.p.length, 3)}` }, q.p.map(([f, t]) => el('figure', {}, el('button', { type: 'button', 'aria-label': `Enlarge: ${t}`, onclick: () => big(at(f), t) }, el('img', { src: at(f), alt: t, onerror: () => { if (failed || R.today.a[n] != null) return; failed = true; box.before(el('p', { class: 'note', role: 'status' }, 'A picture did not load. Check your connection, or ', el('button', { type: 'button', class: 'link', text: 'take another question', onclick: () => { R = swap(Q, S, n); ask(n); } }), '.')); } })), el('figcaption', { text: t }))),
    el('p', { class: 'credit' }, q.p.length > 1 ? 'Pictures: ' : 'Picture: ', el('a', { href: url, target: '_blank', rel: 'noopener', text: who }), ', ', el('a', { href: 'https://creativecommons.org/' + LICENSE[license], target: '_blank', rel: 'noopener', text: license }), changed ? `. ${changed}.` : '.')); return box;
}

// which topic the five come from. During a set a choice starts five others, at the end it waits for the button
const topics = (label, change) => el('p', { class: 'topic' }, el('label', { for: 'topic', text: label }), el('select', { id: 'topic', onchange: change && (e => { const v = e.target.value; R = open(Q, S, true, v); next(); document.getElementById('topic').focus({ preventScroll: true }); }) }, [['', 'Mixed'], ...Object.entries(TOPICS).map(([k, [t]]) => [k, t])].map(([k, t]) => el('option', { value: k, selected: (R.today.t || '') === k, text: t }))));

function ask(n) {
  const id = R.today.ids[n], q = get(id), old = R.q[id], first = !Object.keys(R.q).length, h = el('h2', { tabindex: -1, text: q.q });
  const out = el('div', { class: 'out' }), opts = el('div', { class: 'opts', role: 'group', 'aria-label': 'Answers' }, q.o.map((o, i) => el('button', { type: 'button', text: o, onclick: () => { R = answer(n, i, i === q.a); told(n, q, opts, out); } })));
  // the simulator's name stays hidden until the answer, because it can give the diagnosis away
  page(el('h1', { text: 'Daily review' }), n === 0 && first && el('p', { class: 'lead', text: LEAD }), topics('Topic', true), knots(n), old && el('p', { class: 'note', text: missed(old) ? 'You missed this one before.' : 'You have seen this one before.' }), el('div', { class: q.p ? 'q seen' : 'q' }, pictures(q, n), el('div', {}, q.s && el('p', { class: 'story', text: q.s }), h, opts, out)));
  if (n || !first) go(h);
}
function told(n, q, opts, out) {
  const mine = R.today.a[n], ok = mine === q.a, last = R.today.a.every(a => a != null), step = R.q[R.today.ids[n]]?.[0];
  [...opts.children].forEach((b, i) => { b.disabled = true; if (i === q.a) { b.className = 'right'; b.append(el('small', { text: i === mine ? 'Your answer, and the right one' : 'The right answer' })); } else if (i === mine) { b.className = 'wrong'; b.append(el('small', { text: 'Your answer' })); } });
  main.querySelector('.knots').replaceWith(knots(n));
  const v = el('h3', { tabindex: -1, class: ok ? 'ok' : 'no', text: ok ? 'Right' : 'Not this time' });
  out.append(...[v, el('p', { text: q.e }), q.src && el('p', { class: 'credit' }, 'Sources: ', q.src.flatMap(([t, u], i) => [i ? ', ' : '', el('a', { href: u, target: '_blank', rel: 'noopener', text: t })])), (!ok || step < KNOWN) && el('p', { class: 'note', text: ok ? `It comes back once more, in ${missed([step]) ? 'a week' : 'three weeks'} or later.` : 'It comes back another day, tomorrow at the earliest.' }), from(q), el('button', { type: 'button', class: 'btn', text: last ? 'See how you did' : 'Next question', onclick: next })].filter(Boolean));
  v.focus({ preventScroll: true }); const r = out.getBoundingClientRect(); if (r.bottom > innerHeight) out.scrollIntoView({ block: r.height > innerHeight * .8 ? 'start' : 'end', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
}
const from = q => el('p', { class: 'from', style: `--c:var(--${S[q.slug].group})` }, 'From ', el('a', { href: caseUrl(q), text: S[q.slug].title }), '. ', el('a', { class: 'fix', href: at(`?sim=${q.slug}#feedback`), text: 'Report a mistake' }));

function next() { R = read(); if (!current(R)) return start(); const n = R.today.a.indexOf(null); n < 0 ? end() : ask(n); }
function end() {
  const T = R.today, L = T.ids.map((id, i) => ({ q: get(id), ok: T.a[i] === get(id).a })), n = L.filter(x => x.ok).length, w = waiting(R), h = el('h2', { tabindex: -1, text: `${n} of ${L.length} right` });
  page(el('h1', { text: 'Daily review' }), knots(-1), h, el('p', { class: 'lead', text: w ? `${w === 1 ? 'One question you missed is' : `${w} questions you missed are`} waiting to come back, at most three a day.` : 'No missed questions are waiting. Five more questions come tomorrow.' }),
    el('ul', { class: 'list' }, L.map(({ q, ok }) => el('li', { class: ok ? 'ok' : 'no' }, el('b', { text: ok ? 'Right' : 'Missed' }), el('div', {}, q.s?.length < 170 && el('p', { class: 'story', text: q.s }), el('p', { class: 'ask', text: q.q }), el('p', { text: q.o[q.a] }), from(q))))),
    topics('Topic for the next five'), el('div', { class: 'go' }, el('button', { type: 'button', class: 'btn', text: 'Five more now', onclick: () => { R = open(Q, S, true, document.getElementById('topic').value); next(); } }), el('a', { class: 'btn quiet', href: at('#simulators'), text: 'Go to the simulators' }))); go(h);
}
function start() { R = open(Q, S); next(); }

try { const r = await fetch(new URL('teach/questions.json' + V, HOME)); if (!r.ok) throw 0; Q = await r.json(); start(); }
catch { page(el('h1', { text: 'Daily review' }), el('p', { class: 'lead', role: 'alert', text: 'The questions did not load. Check your connection and try again.' }), el('button', { type: 'button', class: 'btn', text: 'Try again', onclick: () => location.reload() })); }
// a page left open overnight starts the new day's set, but never in the middle of reading an answer
document.addEventListener('visibilitychange', () => { if (!document.hidden && Q && !current(R) && !main.querySelector('.out h3')) start(); });
