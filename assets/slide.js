/* One question on a PowerPoint slide, or in any page that can hold another page. Every slide of a poll has the same key, so they all join one poll. */
import { el, btn, qr, loadBank, question, decodePoll, board, widths, grow } from 'board';
import { available, create, connect, SAY } from 'live';
const box = document.getElementById('stage'), HOME = new URL('../', location.href), KEY = 'neurountangled-slides';
const mem = (k, v) => { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(k)) || {}; sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* it still works, and each slide then asks for the code itself */ } return {}; };
let office = null, P, q, sock = null, view = null, up = true, busy = false, note = '', last = '';

// inside PowerPoint the link is saved with the slide, in the file itself
if (new URLSearchParams(location.search).has('office')) await new Promise(ok => { const s = el('script', { src: 'https://appsforoffice.microsoft.com/lib/1/hosted/office.js', onload: () => Office.onReady(i => { office = i.host ? Office.context.document.settings : null; ok(); }), onerror: ok }); document.head.append(s); });
const B = await loadBank().catch(() => ({}));
function load(text) { const p = decodePoll(text || ''), x = p && question(p.L[0], 0, B); if (!x) return false; P = p; q = x; return true; }

function setup(error) {
  const i = el('input', { id: 'link', 'aria-label': 'Slide link', placeholder: 'https://neurountangled.com/slide/#…', autocomplete: 'off' });
  box.replaceChildren(el('form', { class: 'mid paste', onsubmit: e => { e.preventDefault(); if (!load(i.value)) return setup('That is not a slide link. On neurountangled.com/teach, make your poll and press “Copy slide link”.'); office?.set('link', i.value); office?.saveAsync(() => {}); start(); } },
    el('h2', { text: 'Which question goes here?' }), el('p', { text: 'Paste its slide link from neurountangled.com/teach.' }), i, el('button', { class: 'btn', text: 'Show the question' }), el('p', { class: 'say', role: 'alert', text: error || '' })));
}
const send = m => { if (!sock?.send(m)) { up = false; draw(); } };
const ask = () => send({ t: 'ask', id: q.id, q: q.q, s: q.s, o: q.o, a: q.a, e: q.e });
function join(code, first) {
  sock?.close(); let asked = !first;
  sock = connect(code, () => ({ t: 'host', key: P.k }), { state: v => { view = v; up = true; busy = false; note = ''; if (!asked) { asked = true; if (v.qs[v.n]?.id !== q.id) return ask(); } draw(); }, link: x => { if (up !== x) { up = x; draw(); } }, error: e => { sock = view = null; busy = false; mem(KEY, {}); note = e === 'gone' ? '' : SAY[e] || SAY.bad; draw(); }, ended: () => { sock = view = null; mem(KEY, {}); note = 'The poll has ended and its answers are deleted.'; draw(); } });
}
async function open() {
  if (sock && view) return ask(); busy = true; note = ''; draw();
  try { const r = await create(P.k); mem(KEY, { [P.k]: r.code }); join(r.code, true); } catch (x) { busy = false; note = SAY[x.message] || SAY.busy; draw(); }
}
function draw() {
  const n = view ? view.qs.findIndex(x => x.id === q.id) : -1, cur = n >= 0 ? view.qs[n] : null, on = cur && view.n === n, key = JSON.stringify([view && { ...view, people: view.people.map(p => [p.on, p.now]) }, up, busy, note]); if (key === last) return; last = key;
  const url = view && new URL('vote/#' + view.code, HOME), votes = cur?.counts.reduce((a, b) => a + b, 0), here = view?.people.filter(p => p.on).length, old = widths(box);
  const join = view && el('div', { class: 'join' }, qr(url.href, 'QR code that opens the poll'), el('p', {}, 'Go to ', el('strong', { text: url.host.replace(/^www\./, '') + url.pathname.replace(/\/$/, '') })), el('b', { text: view.code }), el('p', { class: 'n', text: cur ? `${votes} of ${Math.max(here, votes)} answered` : `${here} here` }));
  const mid = board(q, cur), off = !up && 'The connection was lost. Trying again…';
  box.replaceChildren(join || el('div'), mid, el('div', { class: 'ctl' }, !on && btn(busy ? 'Starting…' : cur ? 'Show this question on phones' : 'Open voting', open, 'btn', { disabled: busy || !available }), on && btn(cur.open ? 'Stop voting' : 'Open voting again', () => send({ t: 'open', on: !cur.open }), 'btn line'), on && !cur.answer && btn(cur.show ? 'Hide results on phones' : 'Show results on phones', () => send({ t: 'show', on: !cur.show }), 'btn line'), on && cur.a != null && !cur.answer && btn('Show the right answer', () => send({ t: 'answer', on: true }), 'btn line'), (off || note || !available) && el('p', { role: 'status', text: off || note || 'Live polls are not open yet.' })));
  grow(old, box); fit(); box.querySelectorAll('.pictures img').forEach(i => { if (!i.complete) i.onload = fit; });
}
/* The buttons stay on the slide: the question shrinks until all of it fits */
function fit() {
  const mid = box.querySelector('.mid'), join = box.querySelector('.join'); if (!mid) return;
  if (join) for (let z = 1; z > .45; z -= .04) { join.style.zoom = z; if (join.lastChild.getBoundingClientRect().right <= join.getBoundingClientRect().right - 8) break; } // PowerPoint can draw this line larger than its size here says
  for (let z = 1; z > .45; z -= .04) { mid.style.zoom = z; if (box.scrollHeight <= box.clientHeight + 1) break; }
}
addEventListener('resize', fit); document.fonts?.ready.then(fit);
function start() { last = ''; const code = mem(KEY)[P.k]; draw(); if (code && available) join(code, false); } // an earlier slide of this talk opened the poll

if (load(office ? office.get('link') : location.hash)) start(); else setup(location.hash.length > 1 ? 'This slide link is damaged. Copy it again.' : '');
// after a click on the poll PowerPoint sends the keys and the clicker here, so they are passed back to the slide show
if (office) addEventListener('keydown', e => {
  const to = { ArrowRight: 'Next', ArrowDown: 'Next', PageDown: 'Next', ArrowLeft: 'Previous', ArrowUp: 'Previous', PageUp: 'Previous' }[e.key], d = Office.context.document; if (!to || e.target.tagName === 'INPUT') return;
  d.getActiveViewAsync(r => { if (r.value === 'read') d.goToByIdAsync(Office.Index[to], Office.GoToType.Index, () => {}); });
});
if (!office) addEventListener('hashchange', () => location.reload());
