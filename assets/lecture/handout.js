/* A lecture as a page to print or to save as a PDF. It is text and the teacher's own pictures: nothing in it runs */
import { el, btn, credit, sources, question } from 'board';
import { STEPS, PIECES, REASON } from 'pieces';
import * as K from 'course';
const rows = t => (t || '').split('\n').map(x => x.trim()).filter(Boolean), list = t => rows(t).length ? el('ul', {}, rows(t).map(x => el('li', { text: x }))) : null;
const get = async f => { const r = await fetch(new URL(f + new URL(import.meta.url).search, K.ROOT)); if (!r.ok) throw Error(r.status); return r.json(); };
export const LIMITS = 'It leaves out the live patients, the moving scans, the simulators and the votes. Those need the website.';

export async function handout(C, back) {
  const parts = C.parts.filter(K.ready), src = [...new Set(parts.filter(p => p.kind === 'part').map(p => p.r.split('/')[0]))];
  const [{ LECTURES }, polls, B] = await Promise.all([import('lecture'), src.length ? get('assets/lecture/polls.json').then(x => x.parts) : {}, parts.some(p => p.kind === 'bank') ? K.loadBank() : {}, ...src.map(s => import('from-' + s))]);
  const has = r => parts.some(p => p.r === r);
  // the answer sits in an element of its own, so that a copy for the class can leave it out
  const ask = (q, o, a, lead, why) => el('div', { class: 'ask' }, el('p', { class: 'asked', text: q }), el('ol', { type: 'A' }, o.map(t => el('li', { text: t }))), (a != null || lead || why) && el('p', { class: 'teacher' }, a != null && el('b', { text: `Answer: ${'ABCDEF'[a]}. ` }), [lead, why].filter(Boolean).join(' ')));
  const pics = L => el('div', { class: 'pics' }, L.map(([src, t]) => el('figure', {}, el('img', { src, alt: t || '' }), t && el('figcaption', { text: t }))));
  const notes = (...t) => { const L = t.filter(Boolean).join('\n\n').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean); return L.length ? el('div', { class: 'teacher notes' }, el('b', { text: 'Notes' }), L.map(x => el('p', { text: x }))) : null; };
  const body = p => {
    if (p.kind === 'part') { const [s, k] = p.r.split('/'), more = PIECES[p.r][4] || {}, late = more.back && !has(more.back) && REASON[p.r] || []; return [el('p', { class: 'teacher', text: PIECES[p.r][3] }), list(p.points), ...(polls[p.r] || []).map(q => ask(q.q, q.o, more.back && has(more.back) ? null : q.a, q.whyb || late[0], q.why || late[1])), more.back && has(more.back) && el('p', { class: 'teacher', text: `The answer comes in “${PIECES[more.back][0]}”.` }), notes(p.notes, LECTURES[s].scenes.find(x => x.k === k)?.notes)]; }
    if (p.kind === 'site') { const u = new URL(p.url, 'https://neurountangled.com/').href; return [el('p', {}, `Simulator${p.sub ? `, ${p.sub}` : ''}. It runs only on the website: `, el('a', { href: u, text: u.replace('https://', '') })), list(p.points), notes(p.notes)]; }
    if (p.kind === 'bank') { const q = question({ r: p.r }, 0, B); return q ? [q.s && el('p', { text: q.s }), q.p && pics(q.p.map(([f, t]) => [new URL(f, K.ROOT).href, t])), q.p && q.k && credit(q.k), list(p.points), ask(q.q, q.o, q.a, '', q.e), q.src && el('div', { class: 'teacher' }, sources(q.src)), notes(p.notes)] : [el('p', { text: p.t })]; }
    if (p.kind === 'slide') return [list(p.lines), p.img && pics([[p.img]]), notes(p.notes)];
    const map = p.o.map((t, i) => [t.trim(), i]).filter(x => x[0]), a = map.findIndex(x => x[1] === p.a); return [p.img && pics([[p.img]]), ask(p.t, map.map(x => x[0]), a < 0 ? null : a, '', p.why), notes(p.notes)];
  };
  const total = parts.reduce((a, p) => a + p.min, 0), paper = el('article', { class: 'paper' }), all = el('input', { type: 'checkbox', checked: true, onchange: () => paper.classList.toggle('class', !all.checked) });
  paper.append(...[el('h1', { text: C.title || 'A lecture' }), el('p', { class: 'by', text: `${C.by ? `${C.by}. ` : ''}For ${C.who.toLowerCase()}, ${total} minutes.` }),
    el('p', { class: 'limits' }, el('b', { text: 'This handout is very limited. ' }), LIMITS, ' To teach the full lecture, open neurountangled.com/lecture/build.'),
    ...STEPS.map((s, i) => { const L = parts.filter(p => p.step === i); return L.length && el('section', {}, el('h2', { text: s.name }), L.map(p => el('div', { class: `part${p.kind === 'part' ? '' : ' keep'}` }, el('h3', {}, p.kind === 'poll' || p.kind === 'bank' ? 'Question' : K.nameOf(p), el('small', { class: 'teacher', text: `${p.min} min` })), body(p).filter(Boolean)))); }),
    el('p', { class: 'end', text: `Made with Neurountangled, neurountangled.com.${parts.some(p => p.kind === 'part') ? ' The sources of the ready-made parts are in the menu of the live lecture.' : ''} For education only, not for the care of a patient.` })].filter(Boolean));
  document.title = `${C.title || 'Lecture'}, handout`; document.body.classList.add('printing');
  return [el('div', { class: 'tools' }, el('p', {}, el('a', { href: back, text: 'Back to the lecture' })), el('h1', { text: 'Handout' }), el('p', { class: 'lead', text: `A very limited version of the lecture. ${LIMITS}` }), el('label', { class: 'tick' }, all, el('span', {}, 'Include the notes and the answers', el('small', { text: 'Turn this off for a copy to give to the class.' }))), el('div', { class: 'row' }, btn('Print or save as PDF', () => print())), el('p', { class: 'soft small', text: 'To keep a file, choose “Save as PDF” as the printer.' })), paper];
}
