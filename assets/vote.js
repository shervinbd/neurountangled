/* The poll on a phone */
import { available, connect, SAY } from 'live';
const main = document.getElementById('main'), CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) if (v == null || v === false) continue; else if (a === 'text') e.textContent = v; else if (a.startsWith('on')) e[a] = v; else if (a === 'value') e.value = v; else e.setAttribute(a, v === true ? '' : v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
const mem = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k) || ''; sessionStorage.setItem(k, v); } catch { /* private window */ } return ''; };
const own = {}; const token = code => own[code] ||= mem('poll-' + code) || (() => { const t = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); mem('poll-' + code, t); return t; })();
let sock, pending = null, last = '';
const page = (...k) => main.replaceChildren(...k.filter(Boolean));

function start(error, code = '', name = mem('poll-name')) {
  sock?.close(); sock = null; last = ''; document.getElementById('who').textContent = '';
  const out = el('p', { class: 'say', role: 'alert', text: error || '' });
  const c = el('input', { class: 'code', id: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: code, required: true, oninput: e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); } }), n = el('input', { id: 'nick', maxlength: 24, autocomplete: 'off', value: name, required: true });
  page(el('h1', { text: 'Join the poll' }), el('form', { novalidate: true, onsubmit: e => { e.preventDefault(); const code = c.value.toUpperCase(); if (!CODE.test(code)) { out.textContent = 'The code has five letters. It is on the big screen.'; c.focus(); return; } if (!n.value.trim()) { out.textContent = SAY.name; n.focus(); return; } mem('poll-name', n.value.trim()); join(code, n.value.trim()); } },
    el('p', {}, el('label', { class: 'field', for: 'code', text: 'Class code' }), c), el('p', {}, el('label', { class: 'field', for: 'nick', text: 'Nickname' }), n), el('button', { class: 'btn', text: 'Join' })), out);
  (code ? n : c).focus();
}
function join(code, name) {
  page(el('h1', { text: 'Joining…' })); history.replaceState(null, '', '#' + code); sock?.close();
  sock = connect(code, () => ({ t: 'join', name, token: token(code) }), { state: v => { pending = null; draw(v, true); }, link: up => { if (!up && view) draw(view, false); }, ended: () => { sock = null; view = null; page(el('h1', { text: 'The poll has ended' }), el('p', { class: 'say', text: 'Thank you for taking part. The answers have been deleted.' })); }, error: e => { view = null; start(SAY[e] || SAY.bad, e === 'gone' ? '' : code, name); } });
}
let view = null;
function draw(v, up) {
  view = v; document.getElementById('who').textContent = v.name || ''; const q = v.q, mine = pending ?? v.mine, key = JSON.stringify([v, up, pending]); if (key === last) return; last = key;
  const off = !up && el('p', { class: 'say', role: 'status', text: 'The connection was lost. Trying again…' });
  if (!q) return page(el('h1', { text: 'You are in' }), el('p', { class: 'say', text: 'The question will appear here.' }), off);
  const story = q.s && el('p', { class: 'story', text: q.s }), total = q.counts?.reduce((a, b) => a + b, 0), done = q.counts && (mine != null || !q.open);
  if (done) return page(story, el('h1', { text: q.q }), el('ul', { class: 'bars' }, q.o.map((o, i) => el('li', { class: q.a === i ? 'right' : q.a != null ? 'pale' : '' }, el('b', { text: o + (q.a === i ? ' ✓' : '') + (mine === i ? ' (your answer)' : '') }), el('span', { text: total ? `${Math.round(q.counts[i] / total * 100)}%` : '' }), el('i', { style: `--w:${total ? q.counts[i] / total * 100 : 0}%` })))), q.a != null && mine != null && el('p', { class: 'say', text: mine === q.a ? 'You had it right.' : 'Not this time.' }), q.e && el('p', { class: 'why', text: q.e }), off);
  page(story, el('h1', { text: q.q }), el('div', { class: 'opts' }, q.o.map((o, i) => el('button', { type: 'button', 'aria-pressed': String(mine === i), disabled: !q.open || !up, text: o, onclick: () => { if (sock?.send({ t: 'vote', n: v.n, c: i })) { pending = i; draw(v, up); } } }))),
    el('p', { class: 'say', role: 'status', text: !q.open ? mine != null ? 'Voting has stopped. Your answer is in.' : 'Voting has stopped.' : pending != null ? 'Sending…' : mine != null ? 'Your answer is in. You can still change it.' : 'Choose one answer.' }), off);
}
if (!available) page(el('h1', { text: 'Live polls are not open yet' }), el('p', {}, el('a', { href: '../', text: 'Go to the simulators' })));
else {
  const boot = () => { const c = location.hash.slice(1).toUpperCase(), code = CODE.test(c) ? c : '', name = mem('poll-name'); if (code && name && mem('poll-' + code)) join(code, name); else start('', code); };
  boot(); addEventListener('hashchange', boot); // the next class, in the same tab
}
