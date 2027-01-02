/* The "Morning report" tab of the page for instructors: a length, a topic, and one click. The reports are in lecture/morning-reports.js, and lecture/morning/ shows them */
import { el, btn, loadBank, question, plural } from 'board';
import { REPORTS, TOPICS, LENGTHS, has } from 'reports';
const KEEP = 'neurountangled-morning', read = () => { try { return { m: 10, seen: {}, ...JSON.parse(localStorage.getItem(KEEP)) }; } catch { return { m: 10, seen: {} }; } }, write = s => { try { localStorage.setItem(KEEP, JSON.stringify(s)); } catch { /* a private window */ } };

export function morning(box, HOME) {
  let S = read(); if (!LENGTHS[S.m]) S.m = 10; const url = r => new URL(`lecture/morning/?t=${r.id}&m=${S.m}`, HOME).href, last = r => S.seen[r.id] || 0, links = [];
  const shown = r => { S = { ...read(), m: S.m }; S.seen[r.id] = Date.now(); write(S); }, oldest = L => { const t = Math.min(...L.map(last)), P = L.filter(r => last(r) === t); return P[Math.random() * P.length | 0]; }; // the case that was not shown for the longest time, or any of those never shown
  // get: which report this link opens now
  const link = (get, cls, text) => { let r = get(); const a = el('a', { class: cls, text }), draw = again => { if (again) r = get(); a.href = url(r); }; a.addEventListener('click', () => shown(r)); a.addEventListener('auxclick', () => shown(r)); links.push(draw); draw(); return a; };
  const what = el('p', { class: 'soft', role: 'status' }), draw = again => { what.textContent = has(S.m) + '.'; links.forEach(f => f(again)); };
  const length = el('fieldset', { class: 'lengths' }, el('legend', { text: 'How long do you have?' }), Object.keys(LENGTHS).map(m => el('label', {}, el('input', { type: 'radio', name: 'morning', value: m, checked: +m === +S.m, onchange: () => { S.m = +m; write(S); draw(); } }), el('span', { text: `${m} minutes` }))));
  const ask = q => el('li', {}, el('b', { text: q.q || q.talk[0] }), el('span', { text: q.talk ? q.talk[1] : `${q.o[q.a]}. ${q.e || q.why || ''}` }));
  function inside(r) {
    const qs = el('ol'), d = el('details', { class: 'inside' }, el('summary', {}, el('b', { text: r.t }), el('span', { text: r.who })), el('p', { text: r.lead }), el('p', { class: 'soft', text: r.scan.find }), qs, el('p', {}, el('b', { text: r.big })), el('p', {}, link(() => r, 'btn line', 'Show this case')));
    d.addEventListener('toggle', async () => { if (!d.open || qs.children.length) return; let B = {}; if (r.q.some(q => q.r)) try { B = await loadBank(); } catch { qs.replaceWith(el('p', { text: 'The questions could not be loaded.' })); return; } qs.replaceChildren(...r.q.map(q => q.r ? question(q, 0, B) : q).filter(Boolean).map(ask)); }); return d;
  }
  const rows = TOPICS.map(t => { const L = REPORTS.filter(r => r.topic === t); return el('li', {}, link(() => oldest(L), 'btn', t), el('details', {}, el('summary', { text: L.length > 1 ? `Look at the ${plural(L.length, 'case')}` : 'Look at the case' }), L.map(inside))); });
  box.replaceChildren(el('div', { class: 'split' },
    el('div', {}, el('h2', { text: 'Morning report' }), el('p', { class: 'soft', text: 'Choose a length, then click a topic. It opens on the big screen, ready to show.' }), length, what, el('p', { class: 'any' }, link(() => oldest(REPORTS), 'btn line', 'Choose a topic for me')), el('ul', { class: 'reports' }, rows)),
    el('aside', { class: 'note' }, el('h3', { text: 'How it works' }), el('p', { text: 'The screen shows only the patient, not the diagnosis. The large button, a clicker or the arrow keys move you on.' }), el('p', { text: 'Every question works with raised hands. To vote on phones, start the polls on the first screen.' }), el('p', { text: 'Press N for your notes. They open in a second window with the answers.' }), el('p', { text: 'A topic with two cases starts with the one you have not shown lately. This browser remembers it, and nothing is sent.' }), el('p', { text: 'To change the slides or add your own, open Menu during the report and choose “Make it yours.” Your changes stay in this browser, for this case and this length.' }))));
  draw(); addEventListener('pageshow', e => { if (e.persisted) { S = { ...read(), m: S.m }; draw(true); } });
}
