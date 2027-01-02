/* The before-and-after quiz: the questions of a poll, asked once before the teaching and once after it, on the same phones.
   To the server it is an ordinary poll. The first round has the id "before:…" and is sent without its right answer, so no phone can receive it. The second has "after:…".
   Between the two the instructor can open a lecture, whose own polls join the same class code. The screen follows from what the server knows, so a closed page loses nothing. */
import { create, connect, SAY } from 'live';
import { el, btn, qr, plural, board, caseLink } from 'board';
import { missed, missedList, sum } from 'missed';
const HOME = new URL('../', location.href), B4 = 'before:', AF = 'after:';
export const MOST = 15; // the server keeps 40 questions for one class, and a lecture in between needs some of them
const key = q => q.id.replace(/^own\/\d+-/, 'own/'); // the place of an own question may change between the rounds
const share = (q, a) => { const n = q ? sum(q.counts) : 0; return n && a != null ? Math.round(q.counts[a] / n * 100) : null; };
/* [{ q, before, after }] for the questions L of a poll */
export const rounds = (qs, L) => L.map(q => ({ q, before: qs.find(x => x.id === B4 + key(q)), after: qs.find(x => x.id === AF + key(q)) }));
/* the class as a whole: votes that were right, of all votes, over the questions that have both rounds */
export function gain(R) {
  const both = R.filter(r => r.q.a != null && r.before && r.after && sum(r.before.counts) && sum(r.after.counts)), all = k => Math.round(both.reduce((s, r) => s + r[k].counts[r.q.a], 0) / both.reduce((s, r) => s + sum(r[k].counts), 0) * 100);
  return both.length ? { n: both.length, before: all('before'), after: all('after') } : null;
}
export const wrongAfter = R => missed(R.filter(r => r.after).map(r => ({ ...r.after, a: r.q.a })), id => R.find(r => r.after?.id === id)?.q);
const bar = (n, cls) => el('i', { class: cls, style: `--w:${n || 0}%` }), told = n => n == null ? 'no votes' : n + '%';
export function result(R) {
  const g = gain(R);
  return [el('h2', { text: g ? `${g.before}% right before, ${g.after}% after` : 'Before and after' }),
    el('ul', { class: 'bars both' }, R.filter(r => r.q.a != null && (r.before || r.after)).map(r => { const b = share(r.before, r.q.a), a = share(r.after, r.q.a); return el('li', {}, el('b', { text: r.q.q }), el('span', { text: `${told(b)} → ${told(a)}` }), bar(b, 'was'), bar(a)); })),
    el('p', { class: 'soft small', text: 'The share of votes that were right. People who came late or left early are in one round only.' })];
}

/* E: { stage, people(view, send), keep(name, value), done(rounds, view), left(why) } from the instructor's page */
export function quiz(E) {
  let S = null;
  async function start(k, L, lecture) { const { code } = await create(k); E.keep('teach-quiz', { code, at: Date.now() });
    S = { code, k, L, lecture, view: null, up: true, panel: '' };
    S.sock = connect(code, () => ({ t: 'host', key: k }), { state: v => { S.view = v; S.up = true; draw(); }, link: up => { if (S && S.up !== up) { S.up = up; draw(); } }, error: e => leave(SAY[e] || SAY.bad, e === 'gone' || e === 'key'), ended: () => leave('The quiz has ended. Its questions, nicknames and answers are deleted from the server.', true) }); }
  function leave(why, over) { const s = S; S = null; s?.sock?.close(); if (over) E.keep('teach-quiz', null); E.stage(null); E.left(why || ''); if (over && s?.view) E.done(rounds(s.view.qs, s.L), s.view); }
  const send = m => { if (!S.sock.send(m)) { S.up = false; draw(); return false; } return true; };
  function ask(q, pre) {
    const old = S.view.qs.find(x => x.id === pre + key(q)); S.panel = '';
    // the first round never carries its right answer. A question whose answer was shown stays closed
    if (send({ t: 'ask', id: pre + key(q), q: q.q, s: q.s, o: q.o, a: pre === AF ? q.a : null, e: pre === AF ? q.e : '' }) && old && !old.open && !old.answer) send({ t: 'open', on: true });
  }
  function draw() {
    const v = S.view; if (!v) return; const { L } = S, R = rounds(v.qs, L), cur = v.qs[v.n], i1 = R.findIndex(r => r.before && r.before.id === cur?.id), i2 = R.findIndex(r => r.after && r.after.id === cur?.id), second = R.some(r => r.after), first = R.some(r => r.before);
    const mode = S.panel === 'result' ? 'result' : i2 >= 0 ? 'after' : i1 >= 0 && cur.open ? 'before' : first || second ? 'between' : 'lobby';
    const url = new URL('vote/#' + v.code, HOME), short = url.host.replace(/^www\./, '') + url.pathname.replace(/\/$/, ''), here = v.people.filter(p => p.on).length, now = v.people.filter(p => p.now).length, asking = mode === 'before' || mode === 'after';
    const join = el('div', { class: 'join' }, mode !== 'lobby' && qr(url.href, 'QR code that opens the quiz'), el('p', {}, 'Go to ', el('strong', { text: short })), el('b', { text: v.code, 'aria-label': `Code ${v.code.split('').join(' ')}` }), el('p', { class: 'n', text: asking ? `${now} of ${Math.max(here, now)} answered` : `${here} here` }));
    const at = asking && R[mode === 'after' ? i2 : i1], q = at?.q, done = mode === 'after' && (cur.answer || q.a == null && !cur.open), step = (n, k) => el('p', { class: 'round', text: `${n === 1 ? 'Before' : 'After'}: question ${k + 1} of ${L.length}` });
    let mid, act;
    if (mode === 'lobby') { mid = el('div', { class: 'mid wait' }, qr(url.href, 'QR code that opens the quiz'), el('div', {}, el('h2', { text: 'Join on your phone' }), el('p', { text: `Scan the code, or go to ${short} and type ${v.code}.` }), el('p', { class: 'soft', text: 'Choose a nickname. It does not have to be your name.' }), el('p', { class: 'soft', text: `${plural(L.length, 'question')} now, and the same ones again at the end.` })));
      act = [btn('Ask the first question', () => ask(L[0], B4))]; }
    if (mode === 'before') { const next = L[i1 + 1]; mid = el('div', { class: 'quizbox' }, step(1, i1), board(q, cur, { hide: true, note: 'The answer and the votes come after the second round.' }));
      act = [i1 > 0 && btn('Back', () => ask(L[i1 - 1], B4), 'btn line'), next ? btn('Next question', () => ask(next, B4)) : btn('Finish the first round', () => send({ t: 'open', on: false }))]; }
    if (mode === 'between') { const open = R.findIndex(r => !r.after || (r.q.a == null ? r.after.open : !r.after.answer));
      mid = el('div', { class: 'mid' }, el('h2', { text: second ? 'The second round is waiting' : 'The first round is done' }), el('p', { class: 'big', text: second ? 'Go on where you stopped.' : 'Now teach. Everyone can put the phone away and keep the page open.' }), !second && el('p', { class: 'soft small', text: 'The same questions come back at the end, and then you see the answers. The quiz stays open for 24 hours after it started.' }));
      act = [btn(second ? 'Go on with the second round' : 'Start the second round', () => ask(L[Math.max(0, open)], AF)), S.lecture && btn('Open the lecture', () => { try { sessionStorage.setItem('neurountangled-lecture', S.k); } catch { /* the lecture then makes its own code */ } window.open(new URL(`lecture/${S.lecture}/`, HOME)); }, 'btn line'), !second && btn('Back to the first round', () => ask(L[Math.max(0, R.findLastIndex(r => r.before))], B4), 'btn line')]; }
    if (mode === 'after') { const next = L[i2 + 1]; mid = el('div', { class: 'quizbox' }, step(2, i2), board(q, cur, { hide: !done, note: 'The votes are hidden until you show them.', was: done && at.before }));
      const show = () => q.a == null ? send({ t: 'open', on: false }) : send({ t: 'answer', on: true }), on = next ? btn('Next question', () => ask(next, AF)) : btn('See the result', () => { S.panel = 'result'; draw(); });
      act = [i2 > 0 && btn('Back', () => ask(L[i2 - 1], AF), 'btn line'), done ? on : btn('Show before and after', show)]; }
    if (mode === 'result') { const W = wrongAfter(R.filter(r => r.after !== cur || cur.answer || !cur.open)); mid = el('div', { class: 'mid' }, ...result(R), el('h3', { text: 'What the class still got wrong' }), missedList(W, { back: id => ask(R.find(r => r.after?.id === id).q, AF) }));
      act = [btn('Back to the questions', () => { S.panel = ''; draw(); }, 'btn line')]; }
    if (S.panel === 'people') mid = E.people(v, send);
    const see = q?.x && el('a', { class: 'btn line', href: caseLink(q), target: '_blank', text: q.c != null ? 'Open the case' : 'Open the simulator' });
    const ctl = el('div', { class: 'ctl' }, act, see, second && mode !== 'result' && !(mode === 'after' && done && i2 === L.length - 1) && btn('See the result', () => { S.panel = 'result'; draw(); }, 'btn line'),
      btn(S.panel === 'people' ? 'Close the list' : 'Who is here', () => { S.panel = S.panel === 'people' ? '' : 'people'; draw(); }, 'btn line gap'), btn('Leave the screen', () => leave(''), 'btn line'), S.panel === 'end' ? btn('Yes, end it and delete the answers', () => send({ t: 'end' })) : btn('End the quiz', () => { S.panel = 'end'; draw(); }, 'btn line'));
    const held = document.activeElement?.closest?.('#stage') ? document.activeElement.textContent : null;
    E.stage(el('div', {}, !S.up && el('p', { class: 'off', role: 'status', text: 'The connection was lost. Trying again…' }), join), mid, ctl);
    if (held) [...document.querySelectorAll('#stage button')].find(b => b.textContent === held)?.focus({ preventScroll: true });
    const face = mode + S.panel + v.n; if (S.face !== face) { S.face = face; document.getElementById('stage').scrollTop = 0; }
  }
  return { start };
}
