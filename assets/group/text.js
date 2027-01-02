/* The screens of "Spot the error" for a class. The documents and what is wrong in them are in simulators/spot-the-error/cases.js.
   Each phone marks three lines. The big screen shows how many people marked each line, then the corrections. page.js calls this and keeps the connection. */
import { wrong, text, KINDS } from 'error-cases';
import { errors, mark, caught, tally } from 'error-logic';
export function textViews({ S, D, el, btn, send, draw, foot, top, phone, kick, step2, end, more, HOME, V, plural }) {
  const { st } = S, q = D.all[st.q], n = st.n, sent = st.mine?.at(-1)?.at, L = S.pick?.n === n ? S.pick.L : sent || [];
  const facts = c => el('div', { class: 'facts' }, el('p', {}, el('b', { text: c.who })), el('ul', {}, c.facts.map(t => el('li', { text: t }))));
  const pic = p => p && el('figure', { class: 'filmed' }, el('img', { src: `${HOME}simulators/spot-the-error/img/${p.f}.webp${V}`, width: p.w, height: p.h, alt: p.alt }), el('b', { class: 'r', text: 'R' }), el('b', { class: 'l', text: 'L' }), el('figcaption', { class: 'credit' }, 'Scan: ', el('a', { href: p.by[1], target: '_blank', rel: 'noopener', text: p.by[0] }), ', ', p.by[3] ? el('a', { href: p.by[3], target: '_blank', rel: 'noopener', text: p.by[2] }) : p.by[2]));
  /* o.count: people for each line, o.all: people in all, o.done: show the corrections, o.mine: the lines of this phone, o.tap: what a tap does */
  const paper = (c, o = {}) => el('article', { class: 'paper' }, el('h2', {}, el('small', { text: KINDS[c.kind] }), c.title), el('ol', {}, c.lines.map((l, i) => {
    const bad = o.done && wrong(l), on = o.mine?.includes(i), k = o.count?.[i], words = bad ? [el('s', { text: l.t }), el('ins', { text: l.ok }), o.mine && el('small', { text: on ? 'You found it' : 'You missed it' })] : [el('span', { text: text(l) }), o.done && on && el('small', { text: 'This was right' })];
    if (o.tap) return el('li', {}, el('button', { type: 'button', 'aria-pressed': String(!!on), 'data-k': 'l' + i, onclick: () => o.tap(i) }, words));
    const e = el('li', { class: [bad && 'bad', k > 0 && 'hit'].filter(Boolean).join(' ') }, el('div', {}, words), o.count && el('em', { text: k ? `${k} of ${o.all}` : '', 'aria-label': k ? `${k} of ${o.all} marked this line` : null })); if (k) e.style.setProperty('--w', `${k / o.all * 100}%`); return e;
  })));

  const tap = i => { const N = mark(L, i); if (N === L) { S.full = n; draw(); return; } S.full = 0; S.pick = { n, L: N }; if (N.length === 3) send({ t: 'mark', n, at: N }); draw(); };
  const found = (c, at) => at ? caught(c, at).length : 0;
  const person = {
    ask: () => [[L, sent, S.full === n], () => phone(el('h1', { class: 'ask', text: 'Mark the three lines that are wrong' }), facts(q), pic(q.pic), paper(q, { mine: L, tap }), el('p', { class: 'said', role: 'status', text: S.full === n ? 'You have three marks. Tap a marked line to take one back.' : L.length < 3 ? `${L.length} of 3 marked${sent ? '. Your last three still count' : ''}` : 'Sent. You can still change it.' }))],
    marks: () => ['', () => phone(top('Look at the big screen'), el('p', { class: 'big', text: 'What should these lines say? Be ready to answer.' }))],
    answer: () => ['', () => phone(top(sent ? `You found ${found(q, sent)} of 3` : 'You marked nothing this time'), paper(q, { mine: sent || [], done: true }), el('p', {}, el('b', { text: 'Remember: ' }), q.keep), pic(q.pic))],
    over: () => { const k = st.qs.reduce((s, id, i) => s + found(D.all[id], st.mine[i]?.at), 0); return ['', () => phone(top(`You found ${k} of ${st.n * 3} mistakes`), el('p', { text: 'Only you see this number.' }), more(st.qs))]; }
  };
  const show = () => {
    const done = st.step === 'answer', T = tally(q, st.rounds.at(-1).marks), E = errors(q);
    return ['', () => [el('main', { class: 'two texts' }, paper(q, { count: T.n, all: T.all, done }), el('div', {}, kick(), el('h1', { text: done ? 'What was wrong' : 'What the class marked' }), done ? el('dl', { class: 'whys' }, E.map(i => [el('dt', { text: q.lines[i].ok }), el('dd', { text: q.lines[i].why })])) : [el('p', { class: 'big', text: 'Who marked one of these lines, and what should it say?' }), pic(q.pic), facts(q)], done && el('p', { class: 'say' }, el('b', { text: 'Remember: ' }), q.keep))), foot(step2())]];
  };
  const host = {
    ask: () => [st.ready + '/' + st.people, () => [el('main', { class: 'two texts' }, paper(q), el('div', {}, kick(), el('h1', { text: 'Three lines are wrong. Which ones?' }), facts(q), pic(q.pic), el('p', { class: 'count' }, el('b', { text: st.ready }), ` of ${st.people} marked three lines`))), foot(btn('Show the marks', () => send({ t: 'marks' }), 'btn go', { 'data-k': 'next', disabled: !st.ready }))]],
    marks: show, answer: show,
    over: () => {
      const all = st.rounds.flatMap(r => { const c = D.all[r.q], T = tally(c, r.marks); return T.all ? errors(c).map(i => ({ c, l: c.lines[i], n: T.n[i], all: T.all })) : []; }).sort((a, b) => a.n / a.all - b.n / b.all).slice(0, 6);
      return ['', () => [el('main', { class: 'end' }, el('h1', { text: 'The mistakes that were hardest to see' }), el('ol', { class: 'final lines' }, all.map(x => { const e = el('li', {}, el('b', { text: x.l.t }), el('i'), el('strong', { text: `${x.n} of ${x.all}` })); e.style.setProperty('--w', `${x.n / x.all * 100}%`); return e; })), el('p', { class: 'soft', text: 'How many people found each one. The hardest is on top.' })), end()]];
    }
  };
  return { host, person };
}
