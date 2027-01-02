/* What a class got wrong: the most missed questions first, the wrong answer that most people chose, and where the site teaches the point again.
   It is worked out in the instructor's browser from the votes of a poll. A poll knows only how many chose each answer, so nobody is named here. */
import { el, plural } from 'board';
export const sum = L => (L || []).reduce((a, b) => a + b, 0);
/* qs: [{ id, q, o, a, counts }] from the poll server. find(id): what the site knows about that question, { s, e, w, slug, c, go }, or nothing.
   Returns { asked: how many questions had a right answer and votes, L: those that someone missed } */
export function missed(qs, find = () => null) {
  const L = qs.filter(q => q.a != null && sum(q.counts)).map(q => {
    const n = sum(q.counts), wrong = n - q.counts[q.a], most = Math.max(...q.counts.filter((_, i) => i !== q.a)), k = find(q.id) || {};
    return { id: q.id, q: q.q, s: k.s, right: q.o[q.a], n, wrong, most, e: k.e, link: again(k), top: wrong ? q.o.map((o, i) => ({ o, why: k.w?.[i], n: q.counts[i], i })).filter(x => x.i !== q.a && x.n === most) : [] };
  });
  return { asked: L.length, L: L.filter(x => x.wrong).sort((a, b) => b.wrong / b.n - a.wrong / a.n || b.wrong - a.wrong) };
}
/* the page that teaches the point again: [address, what the link says] */
export function again(k) {
  const at = k.go?.[0] || k.slug && `simulators/${k.slug}/${k.c != null ? `?open=${encodeURIComponent(k.c)}` : ''}`;
  return at ? [new URL('../' + at, import.meta.url).href, k.go?.[1] || (k.c != null ? 'Open the case' : 'Open the simulator')] : null;
}
/* back(id): goes to that question on the big screen, where that is possible */
export function missedList({ asked, L }, { back, first = 5 } = {}) {
  if (!asked) return el('p', { class: 'soft', text: 'Nothing to show yet. It needs a question that has a right answer and some votes.' });
  if (!L.length) return el('p', { text: `Everyone who answered was right on ${asked === 1 ? 'the question' : `all ${asked} questions`}.` });
  const item = x => el('li', {}, x.s && el('p', { class: 'soft', text: x.s }), el('h4', { text: x.q }),
    el('p', {}, el('b', { text: `${x.wrong} of ${x.n} missed it. ` }), x.top.length > 1 ? `The wrong answers chosen most: ${x.top.map(t => `“${t.o}”`).join(' and ')} (${x.most} each).` : `Most common wrong answer: “${x.top[0].o}” (${x.most}).`),
    x.top.filter(t => t.why).map(t => el('p', { class: 'maybe' }, el('b', { text: x.top.length > 1 ? `About “${t.o}”: ` : 'About that answer: ' }), t.why)),
    el('p', {}, el('b', { text: 'Right answer: ' }), x.right, /[.!?]$/.test(x.right) ? ' ' : '. ', x.e),
    (x.link || back) && el('div', { class: 'row' }, x.link && el('a', { href: x.link[0], target: '_blank', rel: 'noopener', text: x.link[1] }), back && el('button', { type: 'button', class: 'link', text: 'Show this question again', onclick: () => back(x.id) })));
  const more = L.slice(first);
  return el('div', { class: 'missed' }, el('ol', {}, L.slice(0, first).map(item)), more.length > 0 && el('details', {}, el('summary', { text: `${plural(more.length, 'more question')} that someone missed` }), el('ol', { start: first + 1 }, more.map(item))));
}
