/* A morning report on the big screen: lecture/morning/?t=report&m=5, 10 or 20. The reports are in morning-reports.js. This file turns one into scenes for the live lecture (lecture.js) */
import { start } from 'lecture';
import { el, qr, credit, question } from 'board';
import { available } from 'live';
import { Scan } from 'scan';
import { REPORTS, REFS, LENGTHS } from 'reports';

const Q = new URLSearchParams(location.search), ROOT = new URL('../../', location.href), R = REPORTS.find(r => r.id === Q.get('t')), M = LENGTHS[Q.get('m')] ? +Q.get('m') : 10, T = LENGTHS[M];
const doi = d => 'https://doi.org/' + d, simUrl = () => new URL(`simulators/${R.sim[0]}/?open=${encodeURIComponent(R.sim[1])}`, ROOT).href;
const BARS = '#neurountangled-bar,#neurountangled-strip{display:none!important}';
// two wide pictures stand one above the other, so that both use the width of the screen
const pictures = (L, k) => { const row = el('div', {}, L.map(([f, t]) => el('figure', {}, el('img', { src: new URL(f, ROOT).href, alt: t, onload: wide }), el('figcaption', { text: t })))); function wide() { const I = [...row.querySelectorAll('img')]; row.classList.toggle('stack', I.length === 2 && I.every(i => i.naturalWidth > 1.9 * i.naturalHeight)); } return el('div', { class: 'figs' }, row, k && credit(k)); };

/* ---------- what stands on the stage ---------- */
let scans = null; // the scans that are already open, so that a question after them keeps their slice
const card = c => c.show('case', el('div', { class: 'card talk report' }, el('p', { class: 'soft', text: R.who }), el('blockquote', { text: R.lead }), el('ul', {}, R.facts.map(t => el('li', { text: t })))));
function scan(c, fresh, mark) {
  if (scans && !fresh) return c.show('scan'); const S = R.scan;
  if (S.p) { scans = []; c.show('scan', pictures(S.p, S.credit)); }
  else { scans = S.k.map(([k, z, t]) => Scan(k, z, t)); c.show('scan', el('div', { class: 'figs' }, el('div', { class: 'scans' }, scans.map(s => s.box)), credit(S.credit))); }
  if (mark) circle();
}
const circle = () => { if (R.scan.mark != null) scans?.[R.scan.mark]?.mark(); };

/* ---------- the scenes ---------- */
const answer = (c, t, after) => c.go('Show the answer', () => { after?.(); c.add(c.why('', t)); c.next(); });
function scenes(B) {
  const seen = { case: false }, first = R.first === 'scan', one = R.one ?? 1, pick = T.n === 1 ? [one] : R.q.map((q, i) => i).slice(0, T.n);
  const theScan = { k: 'scan', t: 'The scan', min: T.scan, notes: `${R.scan.ask}\n\nAnswer: ${R.scan.find}${R.scan.k ? '\n\nScroll with the wheel, the slider or by dragging on the scan.' : ''}`, run(c) { scan(c, true); c.page('The scan', c.p(R.scan.ask, 'lead'), R.scan.k && c.p('Scroll through it. Ask someone to talk the room through the slices.', 'soft')); answer(c, R.scan.find, circle); } };
  const asked = pick.map((i, n) => {
    const x = R.q[i], late = first || i > 0, stage = (c, own) => own?.length ? c.show('q' + i, pictures(own, x.k)) : late ? scan(c, false, true) : card(c);
    if (x.talk) return { k: 'q' + i, t: 'To discuss', min: T.q, notes: `${x.talk[0]}\n\nAnswer: ${x.talk[1]}`, run(c) { stage(c); c.page('To discuss', c.p(x.talk[0], 'lead')); answer(c, x.talk[1]); } };
    const q = x.r ? question({ r: x.r }, 0, B) : { ...x, e: x.why }; if (!q) return null; const own = q.p?.filter(([f]) => !R.scan.p?.some(([g]) => g === f));
    return { k: 'q' + i, t: pick.length > 1 ? `Question ${n + 1}` : 'The question', min: T.q, notes: `${q.q}\n\nAnswer: ${q.o[q.a]}. ${q.e || ''}`, run(c) { own?.length ? c.show('q' + i, pictures(own, q.k)) : stage(c); c.page(q.q, x.s && c.p(x.s)); c.poll({ id: 'q' + i, q: q.q, o: q.o, a: q.a, why: q.e, know: q.id ? q : undefined }); } };
  }).filter(Boolean);
  const theCase = { k: 'case', t: 'The case', min: T.case, notes: `This report takes about ${M} minutes. Keep these notes on your own screen and put the other window on the projector.\n\nRead the case aloud, or let a learner present it. Then ask:\n${R.think[0]}\n\nAnswer: ${R.think[1]}\n\nEvery question works with raised hands. Start polls if the class should vote on phones.\n\nKeys: arrows or a clicker, D pen, B board, V ask, N these notes, F full screen.`, run(c) {
    card(c); const box = el('div'); c.page(R.t, c.p(R.think[0], 'lead'), box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
    const foot = () => c.go('Show the answer', () => { box.replaceChildren(); c.add(c.why('', R.think[1])); c.next(); }, available && !c.polls && c.alt('Vote on phones', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } })); foot();
  } };
  const live = T.live && { k: 'live', t: 'The same patient, live', min: T.live, notes: 'This part is the simulator itself. Let one person lead, and let the others say what to do next.\n\nThe large button goes on to the teaching point whenever you want to stop.', run(c) {
    c.frame('live', simUrl(), { title: 'The simulator', base: 1180, css: BARS }); c.show('live'); c.later(() => c.drop('live')); c.page('The same patient, live', c.p('Let one person lead. The others say what to do next.', 'lead'));
    const app = document.getElementById('app'), small = el('button', { type: 'button', class: 'alt back', text: 'Make it smaller', onclick: () => { app.classList.remove('large'); small.remove(); } }); c.later(() => small.onclick()); c.next(c.alt('Make it larger', () => { app.classList.add('large'); app.append(small); }));
  } };
  const point = { k: 'point', t: 'The teaching point', min: T.point, notes: `${R.big}\n\n${R.points.join('\n')}\n\nAsk one learner to say it in their own words. The code on the screen opens this patient on their phones.`, run(c) {
    const b = el('div', { class: 'card talk report last' }, el('blockquote', { text: R.big }), el('ul', {}, R.points.map(t => el('li', { text: t })))); c.show('point', b);
    c.page('Take this patient with you', c.p('Scan the code to work through this patient on your own phone.'), el('div', { class: 'take' }, qr(simUrl(), 'QR code that opens this patient in the simulator')), el('p', { class: 'small' }, el('a', { href: simUrl(), target: '_blank', rel: 'noopener', text: 'Open this patient here' }))); c.next(c.alt('More morning reports', () => location.assign(new URL('teach/#morning', ROOT))));
  } };
  const L = [theCase, ...(first || T.n === 1 && one > 0 ? [theScan, ...asked] : [asked[0], theScan, ...asked.slice(1)]), live, point].filter(Boolean); let at = 0; L.forEach((s, n) => { s.q = n + 1; s.at = at; at += s.min; }); return L;
}
const sources = () => [el('h2', { text: 'Sources and credits' }), el('ul', {}, R.src.map(k => el('li', {}, REFS[k][0] + '. ', el('a', { href: doi(REFS[k][1]), target: '_blank', rel: 'noopener', text: 'doi:' + REFS[k][1] })))), credit(R.scan.credit), el('p', { text: 'The simulator with this patient lists all of its sources at the bottom of its page. For education only.' })];

if (!R) location.replace(new URL('teach/#morning', ROOT)); else {
  let B = {}; if (R.q.some(q => q.r)) try { B = await (await fetch(new URL('teach/questions.json' + new URL(import.meta.url).search, ROOT))).json(); } catch { /* the questions of the bank are left out */ }
  document.documentElement.classList.add('morning'); document.title = 'Morning report | Neurountangled'; const S = scenes(B); // the name of the disease stays out of the title, because the class can read it
  start({ id: `morning-${R.id}-${M}`, title: R.t, minutes: S.reduce((n, s) => n + s.min, 0), questions: S.map(s => s.t), summary: [], scenes: S, room: false, notes: `?notes&t=${R.id}&m=${M}`, sources });
}
