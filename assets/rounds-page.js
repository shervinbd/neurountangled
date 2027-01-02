/* Teaching on rounds. The teacher's phone and every learner's phone open this page. It keeps the connection, and holds the simulator in a frame.
   Each phone runs the simulator itself. The teacher's frame says what was tapped (rounds.js), and the learners' frames do the same, so there is no picture to send and a weak signal is enough.
   The teacher's page keeps every step since the topic was opened, and sends again what did not reach the server. */
import { available, connect, create, SAY } from 'live';
import { el, btn, qr, copy, newKey, plural } from 'board';
const $ = id => document.getElementById(id), HOME = new URL('../', location.href).pathname, CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/, PAGE = /^(simulators\/[a-z0-9-]+|trials)\/([?#]|$)/, D = JSON.parse($('data').textContent), MINE = 'neurountangled-rounds';
const mine = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem(MINE)); if (v) localStorage.setItem(MINE, JSON.stringify(v)); else localStorage.removeItem(MINE); } catch { /* private window: the session lasts as long as this page */ } return null; };
const topic = url => url.startsWith('trials/') ? 'Stroke trials lab' : D.sims.find(s => s.slug === url.split('/')[1])?.title || 'the simulator';
const view = $('view'), page = $('page'), main = $('main'), note = $('note'), newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0] >>> 1;
let S = null, frame = null; // S: this phone's session

/* ---------- the frame ---------- */
function show(url, start) {
  S.start = start; const f = el('iframe', { title: topic(url), src: HOME + url, allow: 'autoplay; fullscreen' }); S.now = S.doc = null; view.replaceChildren(f); frame = f; view.hidden = false;
  f.addEventListener('load', () => {
    if (f !== frame) return; let d = null; try { d = f.contentDocument; } catch { /* another website */ }
    d?.addEventListener('click', e => { const a = e.target.closest?.('a[href]'); if (a && a.origin !== location.origin && /^http/.test(a.protocol)) { a.target = '_blank'; a.rel = 'noopener'; } }, true); // other websites do not open in a frame
    if (S && d !== S.doc) { S.now = null; away(); } // a page without the bar, such as the home page
  });
}
const cover = on => { view.querySelector('.cover')?.remove(); if (on) view.append(el('div', { class: 'cover', text: 'Bringing your page back…' })); };
/* A page that cannot be shared, or that a learner went to alone */
function away() { cover(false); if (S.teacher) S.private = true; else S.alone = true; paint(); }
/* bar.js calls this first in every simulator that opens in the frame */
window.rounds = { join({ doc, off, at }) {
  if (!S || S.over) return null; S.doc = doc; const start = S.start; S.start = null;
  if (S.teacher ? off : !start) { S.now = null; away(); return null; }
  if (S.teacher) {
    const back = start?.steps; S.private = false; if (!back) { S.log = { url: at, seed: newSeed(), steps: [] }; S.sock.send({ t: 'page', url: at, seed: S.log.seed }); } else cover(back.length);
    const seed = S.log.seed; S.now = { role: 'teacher', seed, steps: [...back || []], ready: () => cover(false), step: (n, s) => { if (S?.log?.seed !== seed) return; S.log.steps.push([n, s]); S.sock.send({ t: 'do', seed, n, s }); } };
  } else { S.alone = S.moved = false; const now = S.now = { role: 'learner', seed: start.seed, steps: start.steps, ready() {}, again: () => S.sock.send({ t: 'again' }), alone: () => { if (S.now === now) { S.alone = true; paint(); } }, take() {} }; }
  paint(); return S.now;
} };

/* ---------- the line at the bottom ---------- */
function paint() {
  if (!S) { note.hidden = true; return; }
  const p = note.querySelector('p'), b = note.querySelector('div'), set = (text, ...k) => { if (p.textContent !== text) p.textContent = text; const now = k.map(x => x.textContent).join('|'); if (b.dataset.now !== now) { b.dataset.now = now; b.replaceChildren(...k); } };
  note.hidden = false; note.className = S.teacher ? 'teacher' : '';
  if (S.over) return set(S.teacher ? 'The teaching has ended.' : 'The teaching has ended. You can keep looking.', btn('Close', leave, ''));
  if (S.teacher) {
    if (S.ending) return set('End it for everyone?', btn('Keep teaching', () => { S.ending = false; paint(); }, 'quiet'), btn('End', end, ''));
    return set(!S.up ? 'No signal. Your taps are sent when it returns.' : S.private ? S.log ? `This page is not shared. The others still see: ${topic(S.log.url)}.` : 'This page is not shared.' : S.n == null ? 'Connecting…' : S.n ? `${S.n === 1 ? '1 person is' : `${S.n} people are`} watching` : 'Nobody has joined yet', btn('Link', invite, 'quiet'), btn('End', () => { S.ending = true; paint(); }, ''));
  }
  const back = btn('Back to the teacher', () => { S.seed = null; S.sock.send({ t: 'again' }) || paint(); }, '');
  if (!S.up) return set('No signal. Trying again…'); if (S.alone) return set(S.moved ? 'The teacher moved to another topic.' : 'You are looking on your own.', back); set('You see what the teacher opens.');
}
const leave = () => { let at = ''; try { at = frame.contentWindow.location.href; } catch { /* another website */ } location.href = at.startsWith('http') ? at : HOME; }; // the same page, now without the frame

/* ---------- the connection ---------- */
function begin(code, key) {
  S?.sock?.close(); const me = S = { code, key, teacher: !!key, up: false, n: null }; if (location.hash.slice(1) !== code) history.replaceState(null, '', '#' + code); awake();
  me.sock = connect(code, () => key ? { t: 'teach', key } : { t: 'watch' }, {
    link: up => { if (S === me && me.up !== up) { me.up = up; paint(); } },
    state: m => { if (S === me) key ? hearTeacher(m) : hearLearner(m); },
    ended: () => { if (S !== me) return; me.over = true; if (key) mine(null); if (me.now) me.now.take = () => {}; if (frame) { page.hidden = true; paint(); } else { S = null; paint(); say('The teaching has ended', 'Thank you for taking part.'); } },
    error: e => { if (S !== me) return; const want = me.want; S = null; frame = null; view.replaceChildren(); view.hidden = true; paint(); if (key && (e === 'gone' || e === 'key')) mine(null);
      if (e === 'gone' && key && want) return start(want);
      if (e === 'key') return begin(code);
      say(...{ gone: ['This teaching has ended', 'Or the letters are wrong. Ask your teacher for the link.'], full: ['This teaching is full', 'Up to 100 people can watch at once.'], moved: ['You are teaching in another window', 'Go on there, or open the link here again to take over.'] }[e] || ['Something went wrong', 'Reload the page to try again.']); }
  }, 'rounds');
  return me;
}
function hearTeacher(m) {
  if (m.t === 'people') { S.n = m.n; return paint(); } if (m.t !== 'state') return;
  if (S.want) { const url = S.want; S.want = null; show(url); return; } // a topic that was just chosen
  const L = S.log; if (!L) { if (m.page) { S.log = { ...m.page, steps: m.steps }; show(m.page.url, { steps: m.steps }); page.hidden = true; } return; } // this page was closed or reloaded
  if (m.page?.seed !== L.seed) S.sock.send({ t: 'page', url: L.url, seed: L.seed }); // the connection was lost: send what is missing
  for (const [n, s] of L.steps) if (m.page?.seed !== L.seed || n > m.n) S.sock.send({ t: 'do', seed: L.seed, n, s });
}
function hearLearner(m) {
  if (m.t === 'do') { if (m.seed === S.seed && !S.alone) S.now?.take(m); return; } if (m.t !== 'state') return;
  if (!m.page) return say('You are in', 'The topic appears here as soon as your teacher opens it.');
  if (m.page.seed === S.seed) { if (!S.alone) S.now?.take(m); return; }
  if (S.alone && S.seed != null) { S.moved = true; return paint(); }
  S.seed = m.page.seed; page.hidden = true; show(m.page.url, { seed: m.page.seed, steps: m.steps }); paint();
}

/* ---------- the teacher starts, shares and ends ---------- */
async function start(url) {
  const old = mine(); if (old && CODE.test(old.code)) { begin(old.code, old.key).want = url; return invite(); } // a session that is still open goes on with the new topic
  say('Making your link…'); const key = newKey();
  try { const { code } = await create(key, 'rounds'); mine({ code, key }); begin(code, key).want = url; invite(); }
  catch (e) { say('The link could not be made', e.message === 'slow' ? 'Too many were made from your network. Wait a minute and try again.' : navigator.onLine === false ? 'There is no connection.' : SAY.busy.replace('poll server', 'server')); main.append(btn('Try again', () => start(url))); }
}
function invite() {
  const url = new URL(`#${S.code}`, location.href).href, short = url.replace(/^https?:\/\//, ''), b = btn('Copy the link', () => copy(url, b), 'btn line'), share = navigator.share && btn('Share the link', () => navigator.share({ url }).catch(() => { /* closed without sharing */ }));
  if (!share) b.className = 'btn'; page.hidden = false; page.className = 'over';
  main.replaceChildren(...[el('h1', { tabindex: '-1', text: 'Send this to your team' }), el('p', { text: 'Everyone who opens the link sees the topics you open and what you press, on their own phone. No app and no account.' }), el('p', { class: 'link-text', text: short }), share, b, btn('Start teaching', close, 'btn' + (share ? ' line' : ' line')),
    qr(url, 'QR code that opens the teaching'), el('p', { class: 'soft', text: 'People next to you can scan this.' }), el('p', { class: 'soft' }, 'Nothing you type is sent. The teaching ends when you press End, or by itself after 45 minutes without a tap. ', el('a', { href: `${HOME}privacy/#rounds`, target: '_blank', text: 'Privacy' }))].filter(Boolean));
  page.scrollTop = 0; main.querySelector('h1').focus({ preventScroll: true });
}
const close = () => { page.hidden = true; frame?.focus(); };
function end() { if (!S.sock.send({ t: 'end' })) { S.ending = false; paint(); note.querySelector('p').textContent = 'No signal, so it could not end. Try again.'; } }

/* ---------- pages without a simulator ---------- */
function say(title, text) { page.hidden = false; page.className = ''; main.replaceChildren(...[el('h1', { text: title }), text && el('p', { text }), !S && el('p', {}, el('a', { href: HOME, text: 'Go to the simulators' }))].filter(Boolean)); }
function ask() {
  const c = el('input', { class: 'code', id: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', oninput: e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); } }), out = el('p', { class: 'say', role: 'alert' });
  page.hidden = false; page.className = ''; main.replaceChildren(el('h1', { text: 'Teaching on rounds' }), el('form', { novalidate: true, onsubmit: e => { e.preventDefault(); if (CODE.test(c.value)) open(c.value); else { out.textContent = 'The code has five letters. It is at the end of your teacher’s link.'; c.focus(); } } }, el('p', {}, el('label', { class: 'field', for: 'code', text: 'Code from your teacher' }), c), el('button', { class: 'btn', text: 'Join' })), out,
    el('p', { style: 'margin-top:34px' }, 'To teach, open any ', el('a', { href: `${HOME}#simulators`, text: 'simulator' }), ' and press Teach.'));
}
const open = code => { const old = mine(); say('Connecting…'); begin(code, old?.code === code ? old.key : undefined); };
let lock; async function awake() { try { if (S && !S.over && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* the phone saves its battery */ } } // the screen stays on while the teaching lasts
document.addEventListener('visibilitychange', awake);

function boot() {
  const h = location.hash.slice(1); if (S && h === S.code) return; if (S) { S.sock?.close(); S = null; frame = null; view.replaceChildren(); view.hidden = true; paint(); }
  let url = ''; try { url = h.startsWith('teach=') ? decodeURIComponent(h.slice(6)) : ''; } catch { /* a broken link */ }
  if (!available) say('Teaching on rounds is not open yet'); else if (PAGE.test(url)) start(url); else if (CODE.test(h.toUpperCase())) open(h.toUpperCase()); else ask();
}
addEventListener('hashchange', boot); boot();
