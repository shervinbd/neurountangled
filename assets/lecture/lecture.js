/* A live lecture that is one long simulation. This file runs any such lecture: the stage with the simulators, the panel with the question,
   polls on the students' phones, the summary the class fills in, and the presenter's window with notes. The scenes are in a file of their own. */
import { available, create, connect, SAY } from 'live';
import { el, qr, newKey } from 'board';
import { missed, missedList } from 'missed';
import { load, arrange, points, Pen, askNow, editor } from 'mine';
const $ = i => document.getElementById(i), SIMS = '../../simulators/', still = matchMedia('(prefers-reduced-motion:reduce)').matches;
export { el, $ };
export const wait = s => new Promise(r => setTimeout(r, s * 1000));

export async function start(L) {
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('neurountangled-' + L.id) : { postMessage() { } };
  if (/^\?notes/.test(location.search)) return notes(L, chan);
  // a lecture that a teacher built brings its own points and notes (L.own) and is changed in the builder (L.edit), not in "Make it yours"
  const base = L.scenes, M = L.own || await load(L.id); if (!L.own) L.scenes = arrange(base, M);
  document.body.innerHTML = '<div id="app"><div id="stage"></div><section id="panel" aria-live="polite"></section><div id="rail"><ol id="sum"></ol><div id="tools"></div></div></div><dialog id="dlg"></dialog>';
  let i = -1, began = 0, primary = null, cleanup = [], alive = 0; const frames = {}, stages = {}, panel = $('panel');

  /* ---------- simulators on the stage ---------- */
  const keys = e => {
    if (e.key === 'Escape' && !pen.on) return; if (e.target.closest?.('input,select,textarea,dialog') && e.key !== 'PageDown' && e.key !== 'PageUp' || e.ctrlKey || e.metaKey || e.altKey) return; const on = e.target.closest?.('button,a') && [' ', 'Enter'].includes(e.key); if (on) return;
    const k = { ArrowRight: next, PageDown: next, ' ': next, Enter: next, ArrowLeft: back, PageUp: back, n: openNotes, f: full, d: () => pen.pen(), b: () => pen.board(), v: ask, Escape: () => pen.off() }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { e.preventDefault(); k(); }
  }; addEventListener('keydown', keys);
  const slot = (id, node) => { const d = stages[id] = el('div', { class: 'off' }, node); $('stage').append(d); return d; };
  function frame(id, url, o = {}) {
    if (frames[id]) return frames[id].ready; const f = el('iframe', { src: url, title: o.title || 'Simulator', allow: 'autoplay' }), d = slot(id, f), F = frames[id] = { f, get win() { return f.contentWindow; }, get doc() { return f.contentDocument; } };
    if (o.base) { const fit = () => { const k = Math.max(.2, d.clientWidth / o.base) || 1; if (!d.clientWidth) return; f.style.width = 100 / k + '%'; f.style.height = 100 / k + '%'; f.style.transform = `scale(${k})`; }; new ResizeObserver(fit).observe(d); }
    return F.ready = new Promise((done, fail) => { f.onerror = fail; f.onload = async () => { try { F.doc.addEventListener('keydown', keys); if (o.css) F.doc.head.append(Object.assign(F.doc.createElement('style'), { textContent: o.css })); F.doc.documentElement.dataset.theme = 'dark'; await o.ready?.(F.win, F.doc); } catch (e) { console.error(e); } done(F); }; });
  }
  let shown = ''; function show(id, node) {
    if (node) { stages[id]?.remove(); slot(id, node); } const d = stages[id]; if (shown === id && !node) return; shown = id;
    if (frames.room) frames.room.win.Room && (frames.room.win.Room.still = id !== 'room');
    d.classList.remove('off'); d.offsetWidth; for (const [k, s] of Object.entries(stages)) if (s !== d) { s.classList.remove('on'); setTimeout(() => shown !== k && s.classList.add('off'), still ? 0 : 480); } requestAnimationFrame(() => shown === id && d.classList.add('on'));
  }

  const pen = Pen($('app')), au = new Audio(); let muted = false;

  /* ---------- the panel ---------- */
  const later = f => cleanup.push(f);
  const ctx = {
    L, SIMS, frame, show, frames, later, el, wait, get live() { const me = alive; return () => me === alive; },
    drop(id) { setTimeout(() => { if (shown === id) return; stages[id]?.remove(); delete stages[id]; delete frames[id]; }, 600); }, // frees a simulator that is not needed again
    room: () => frames.room?.win.Room,
    patient(who, view = 'face') { show('room'); const go = () => ctx.room().show(who, view), me = alive; ctx.room() ? go() : frames.room.ready.then(() => me === alive && go()); },
    page(title, ...k) { panel.className = ''; panel.replaceChildren(...[scene().q && el('p', { class: 'kick', text: `${scene().q}. ${L.questions[scene().q - 1]}` }), el('h1', { text: title }), ...k, points(M.points[scene().k]), el('div', { class: 'foot' })].filter(Boolean)); panel.scrollTop = 0; },
    add(...k) { panel.lastChild.before(...k.filter(Boolean)); const l = k.filter(Boolean).at(-1); l?.scrollIntoView?.({ block: 'nearest' }); say(); },
    p: (t, c) => el('p', { class: c, text: t }), why: (b, t) => el('div', { class: 'why' }, b && el('b', { text: b + ' ' }), t),
    // the one large button. It always does the next thing, so a clicker is enough for the whole lecture
    go(label, f, ...more) { primary = f; panel.lastChild.replaceChildren(el('button', { type: 'button', class: 'go', text: label, onclick: () => f() }), ...more.filter(Boolean)); say(); },
    alt: (label, f) => el('button', { type: 'button', class: 'alt', text: label, onclick: f }), next: (...more) => detour ? ctx.go('Back to the lecture', () => go(i)) : ctx.go(L.scenes[i + 1] ? `Next: ${L.scenes[i + 1].t}` : 'Back to the start', () => go(L.scenes[i + 1] ? i + 1 : 0), ...more), again: () => go(i),
    sound(url) { au.pause(); au.src = url; au.muted = muted; au.play().catch(() => { }); later(() => au.pause()); },
    clear(n) { const li = $('sum').children[n]; if (!li) return; li.className = ''; li.lastChild.textContent = ''; filled[n] = null; },
    // things to do in the simulation. Each keeps what it showed: { t, see, run }
    acts(list, two) { const u = el('ul', { class: `acts${two ? ' two' : ''}` }); for (const a of list) { const b = el('button', { type: 'button' }, a.t); b.onclick = async () => { const me = alive; u.querySelectorAll('.live').forEach(x => x.classList.remove('live')); b.classList.add('live'); b.dataset.used = 1; const r = await a.run?.(b); if (me !== alive) return; if (a.see && r !== 'no') { b.classList.add('did'); if (!b.querySelector('small')) b.append(el('small', { text: a.see })); } a.done?.(b); say(); }; a.b = b; u.append(el('li', {}, b)); } return u; },
    // things the class answers aloud before the screen does: { t, run, see, show }. The large button shows the answer, then opens the next one
    reveal(list, end, two) {
      const u = el('ul', { class: `acts${two ? ' two' : ''}` }), open = a => { u.querySelectorAll('.live').forEach(x => x.classList.remove('live')); a.b.classList.add('live'); a.run?.(); if (a.did) return a.show?.();
        ctx.go(a.go || 'Show the answer', async () => { if (a.did) return; a.did = 1; const me = alive; await a.show?.(); if (me !== alive) return; const see = typeof a.see === 'function' ? await a.see() : a.see; if (me !== alive) return; a.b.classList.add('did'); a.b.append(el('small', { text: see })); const n = list.find(x => !x.did); n ? ctx.go(n.t, () => open(n)) : end(); }); };
      for (const a of list) { a.b = el('button', { type: 'button', onclick: () => open(a) }, a.t); u.append(el('li', {}, a.b)); } ctx.add(u); ctx.go(list[0].t, () => open(list[0])); },
    fill(n, text) { const li = $('sum').children[n]; if (!li) return; li.className = 'full new'; li.lastChild.textContent = text; filled[n] = [i, text]; },
    timer(sec, onend) { let left = sec, id = 0; const b = el('b'), c = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); c.setAttribute('viewBox', '0 0 100 100'); c.innerHTML = '<circle cx="50" cy="50" r="44" fill="none" stroke="#46224a" stroke-width="9"/><circle cx="50" cy="50" r="44" fill="none" stroke="var(--c)" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="100"/>'; const box = el('div', { class: 'ring', role: 'timer' }, c, b);
      const draw = () => { b.textContent = `${left / 60 | 0}:${String(left % 60).padStart(2, '0')}`; c.lastChild.style.strokeDashoffset = 100 - left / sec * 100; }; draw(); const stop = () => { clearInterval(id); id = 0; }; later(stop); return { box, get on() { return !!id; }, stop, start() { if (id) return; id = setInterval(() => { left--; draw(); if (left <= 0) { stop(); onend?.(); } }, 1000); } }; },
    poll, joinBox, get polls() { return !!room; }, overlay
  };
  let detour = null; const scene = () => detour || L.scenes[i], filled = [];

  /* ---------- polls ---------- */
  let room = null, view = null, onvote = null, linked = true;
  const here = () => (view?.people || []).filter(p => p.on).length;
  const link = () => new URL(`../../vote/#${room.code}`, location.href).href;
  async function open() {
    if (room || !available) return; let key = ''; try { key = sessionStorage.getItem('neurountangled-lecture') || newKey(); sessionStorage.setItem('neurountangled-lecture', key); } catch { key = newKey(); }
    const { code } = await create(key); room = { code, key, off: 0 };
    room.sock = connect(code, () => ({ t: 'host', key }), { state: v => { view = v; onvote?.(); dot(); }, ended: () => { room = null; dot(); }, error: e => { room.error = SAY[e] || SAY.bad; dot(); }, link: ok => { linked = ok; dot(); } }); tools();
  }
  const dot = () => { const b = $('people'); if (b) b.textContent = !room ? 'Start polls' : room.error || (linked ? `${room.code} · ${here()}` : `${room.code} · connecting`); document.querySelectorAll('.njoin').forEach(x => { x.textContent = `${here()} joined`; }); };
  function joinBox() { return el('div', { class: 'join' }, qr(link(), 'QR code to join the polls'), el('div', {}, el('span', { text: 'Scan, or open' }), el('span', { class: 'url', text: 'neurountangled.com/vote' }), el('b', { text: room.code }), el('span', { class: 'njoin', text: `${here()} joined` }))); }
  /* what the class got wrong so far. Of a question that was asked twice only the second vote counts, and one that is still open is left out, because the list says the right answers */
  const known = {}, wrong = () => { const Q = view?.qs || [], ids = new Set(Q.map(q => q.id)); return missed(Q.filter(q => q.id.startsWith(L.id + '/') && (q.answer || !q.open) && !ids.has(q.id + '-2')), id => known[id]); };
  /* { id, q, o, a, why, whyb, after } draws a question. With polls on, the phones get it. Without them the class raises hands.
     hold: the answer stays secret, because the same question comes back later. prior: the earlier question whose votes stand beside the new ones. a: null when no answer is right */
  function poll(P) {
    let round = 1, done = false, asked = false; const u = el('ul', { class: 'opts' }), before = []; const me = alive;
    const id = () => `${L.id}/${P.id}${round > 1 ? '-' + round : ''}`, mine = () => view?.qs?.find(q => q.id === id());
    const past = P.prior && view?.qs?.find(q => q.id === `${L.id}/${P.prior}`); if (past) before.push(...past.counts);
    const right = k => done && !P.hold && k === P.a, reveal = P.hold ? 'Move on. Answer comes later' : P.a == null ? 'Close the vote' : 'Show the answer';
    const draw = () => { const q = asked ? mine() : null, n = q ? q.counts.reduce((a, b) => a + b, 0) : 0;
      if (!u.children.length) P.o.forEach((o, k) => { const b = el('button', { type: 'button' }, el('b', { text: o }), el('span')); b.onclick = () => { if (done) return; u.querySelectorAll('.mine').forEach(x => x.classList.remove('mine')); b.parentNode.classList.add('mine'); }; u.append(el('li', {}, el('i'), b)); });
      [...u.children].forEach((li, k) => { li.className = [right(k) ? 'right' : done && !P.hold && P.a != null ? 'pale' : '', li.classList.contains('mine') ? 'mine' : ''].join(' ').trim(); const c = q?.counts[k]; li.querySelector('span').textContent = (right(k) ? '✓ ' : '') + (q && (n || before.length) ? (before.length ? `${before[k]} → ` : '') + c : ''); li.querySelector('i').style.setProperty('--w', n ? c / n * 100 + '%' : '0%'); });
      const t = u.nextSibling; if (t?.classList?.contains('tally')) t.textContent = q && !done ? `${n} of ${here()} answered` : ''; };
    onvote = () => me === alive && draw(); later(() => { onvote = null; if (asked && !done) room?.sock.send({ t: 'open', on: false }); });
    const ask = () => { asked = true; known[id()] = { e: [P.whyb, P.why].filter(Boolean).join(' '), ...P.know }; room.sock.send({ t: 'ask', id: id(), q: P.q, o: P.o, a: P.hold ? null : P.a }); room.sock.send({ t: 'open', on: true }); draw(); ctx.go(P.hold ? 'Close the vote. Answer comes later' : reveal, answer, round === 1 && !P.hold && !P.prior && ctx.alt('Talk, then vote again', () => { const q = mine(); if (!q) return; before.splice(0, 9, ...q.counts); room.sock.send({ t: 'open', on: false }); round = 2; ask(); })); };
    const answer = () => { done = true; if (P.hold) { if (asked) room?.sock.send({ t: 'open', on: false }); return P.after ? P.after() : go(i + 1); } panel.classList.add('voted'); if (asked) room?.sock.send(P.a == null ? { t: 'open', on: false } : { t: 'answer', on: true }); draw(); if (P.why) ctx.add(ctx.why(P.whyb, P.why)); P.after ? P.after() : ctx.next(); };
    draw(); ctx.add(u, el('p', { class: 'soft small tally' }));
    room && !room.error ? ctx.go('Open the vote', ask, ctx.alt('Hands instead', () => ctx.go(reveal, answer))) : ctx.go(reveal, answer);
  }

  /* ---------- moving through the lecture ---------- */
  function go(n) {
    if (!L.scenes[n]) return; detour = null; pen.wipe(); cleanup.splice(0).forEach(f => f()); alive++; ctx.room()?.hush?.(); primary = null; i = n; const s = scene(); if (n && !began) began = Date.now();
    [...$('sum').children].forEach((li, k) => { const f = filled[k]; if (f && f[0] >= n) { li.className = ''; li.lastChild.textContent = ''; filled[k] = null; } else if (f) li.className = 'full'; });
    $('app').dataset.q = s.q || 0; L.jump?.(ctx, s); s.run(ctx); tools(); try { history.replaceState(null, '', n ? '#' + (n + 1) : location.pathname + location.search); } catch { /* a preview */ } say(); L.scenes[n + 1]?.pre?.(ctx); L.scenes[n + 2]?.pre?.(ctx);
  }
  /* leaves the lecture for one question, and comes back to the same part */
  let asks = 0; const ask = () => overlay(...askNow(P => { $('dlg').close(); cleanup.splice(0).forEach(f => f()); alive++; ctx.room()?.hush?.(); detour = { t: 'Your question' }; ctx.page(P.q); ctx.poll({ id: `now-${Date.now().toString(36)}${asks++}`, a: null, ...P }); }));
  const mine = () => { if (L.edit) return location.assign(L.edit); const d = $('dlg'), at = scene().k; overlay(...editor(L.id, L.title, L.minutes, base, M, () => { })); d.classList.add('wide'); d.addEventListener('close', () => { d.classList.remove('wide'); L.scenes = arrange(base, M); const n = L.scenes.findIndex(s => s.k === at); go(n < 0 ? Math.min(i, L.scenes.length - 1) : n); }, { once: true }); };
  const next = () => primary?.(), back = () => go(detour ? i : i - 1);
  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => { });
  const openNotes = () => { open_ = window.open(L.notes || '?notes', 'neurountangled-notes', 'width=960,height=760'); setTimeout(say, 900); }; let open_ = null;
  function overlay(...k) { const d = $('dlg'); d.replaceChildren(...k, el('p', {}, el('button', { class: 'alt', type: 'button', text: 'Close', onclick: () => d.close() }))); d.open || d.showModal(); }
  function tools() {
    const t = $('tools'); t.replaceChildren(el('div', {}, L.questions.map((q, k) => { const n = L.scenes.findIndex(s => s.q === k + 1); if (n < 0) return null; const b = el('button', { type: 'button', class: `n${i >= n ? ' was' : ''}`, title: q, 'aria-label': `Go to: ${q}`, text: k + 1, onclick: () => go(n) }); if (scene()?.q === k + 1) b.setAttribute('aria-current', 'step'); return b; }).filter(Boolean)), el('div', {},
      el('button', { type: 'button', title: 'Draw on the screen (D)', text: 'Pen', onclick: () => pen.pen() }), el('button', { type: 'button', title: 'A clean board (B)', text: 'Board', onclick: () => pen.board() }), el('button', { type: 'button', title: 'Ask the class something now (V)', text: 'Ask', onclick: ask }),
      available && el('button', { type: 'button', id: 'people', title: 'Live polls', onclick: () => room ? overlay(el('h2', { text: 'Join on your phone' }), joinBox()) : open().catch(e => overlay(el('p', { text: SAY[e.message] || SAY.busy }))) }) || '', el('button', { type: 'button', text: 'Menu', onclick: menu }))); dot();
  }
  function menu() { const d = () => $('dlg').close(), B = (t, f) => el('button', { type: 'button', class: 'alt', text: t, onclick: () => { d(); f(); } });
    overlay(el('h2', { text: L.title }), el('div', { id: 'menu' }, L.edit !== '' && B(L.edit ? 'Change this lecture' : 'Make it yours: add slides, questions and points', mine), B('Notes and timer, in a second window (N)', openNotes), B('Full screen (F)', full), B(muted ? 'Turn sound on' : 'Turn sound off', () => { muted = !muted; hearing(); }), B('Sources and credits', () => overlay(...L.sources())), room && B('What the class got wrong', () => overlay(el('h2', { text: 'What the class got wrong' }), missedList(wrong())))), el('ol', { class: 'parts' }, L.scenes.map((s, k) => el('li', {}, el('button', { type: 'button', text: s.t, onclick: () => { d(); go(k); } }))))); }
  const hearing = () => { au.muted = muted; ctx.room()?.muted(muted); };
  function say() { const s = scene(); chan.postMessage({ t: 'at', i, began, title: s.t, at: s.at ?? L.scenes[i].at, notes: [M.notes[s.k], s.notes].filter(Boolean).join('\n\n'), all: L.scenes.map(s => s.t), now: Date.now(), next: panel.querySelector('.go')?.textContent || '' }); }
  chan.onmessage = e => { const m = e.data; if (m.t === 'next') next(); else if (m.t === 'back') back(); else if (m.t === 'go') go(m.i); else if (m.t === 'hello') say(); };
  ctx.openPolls = open; ctx.openNotes = openNotes; ctx.go_ = go; ctx.mine = mine;
  $('sum').hidden = !L.summary.length; $('sum').append(...L.summary.map(t => el('li', {}, el('b', { text: t }), el('span'))));
  if (L.room !== false) frame('room', '../room.html', { title: 'The patient', ready: w => w.Room.ready.then(hearing) }); L.setup?.(ctx);
  const at = +location.hash.slice(1) - 1; go(L.scenes[at] ? at : 0); window.lecture = { go, next, ctx, get i() { return i; } };
}

/* ---------- the presenter's window ---------- */
function notes(L, chan) {
  document.title = 'Notes: ' + L.title; document.body.className = 'notes'; let s = { i: 0, began: 0, next: '' };
  const at = el('b'), plan = el('span'), h = el('h1'), txt = el('p', { class: 'txt' }), nx = el('button', { type: 'button', onclick: () => chan.postMessage({ t: 'next' }) }), list = el('ol'); let names = '';
  document.body.replaceChildren(el('main', {}, el('div', { class: 'now' }, at, plan), el('nav', {}, nx, el('button', { type: 'button', text: 'Back', onclick: () => chan.postMessage({ t: 'back' }) })), h, txt, el('h2', { text: 'All parts' }), list, el('p', { text: 'Keep this window on your own screen. The other one goes on the projector.' })));
  const mm = n => `${n / 60 | 0}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  const draw = () => { const x = { t: s.title || '', at: s.at || 0, notes: s.notes || '' }, t = s.began ? (Date.now() - s.began) / 1000 : 0; at.textContent = mm(t); const late = Math.round(t / 60 - x.at); plan.textContent = `This part starts at ${x.at}:00. ${!s.began || Math.abs(late) < 2 ? 'On time' : late > 0 ? `${late} minutes behind` : `${-late} minutes ahead`}. Total ${L.minutes}:00`; if (h.textContent !== x.t) h.textContent = x.t; if (txt.textContent !== x.notes) txt.textContent = x.notes; if (names !== String(s.all)) { names = String(s.all); list.replaceChildren(...(s.all || []).map((t, i) => el('li', {}, el('button', { type: 'button', text: t, onclick: () => chan.postMessage({ t: 'go', i }) })))); } nx.textContent = s.next || 'Next'; [...list.children].forEach((li, i) => i === s.i ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current')); };
  chan.onmessage = e => { if (e.data.t === 'at') { s = e.data; draw(); } }; setInterval(draw, 1000); draw(); chan.postMessage({ t: 'hello' });
  addEventListener('keydown', e => { const t = { ArrowRight: 'next', PageDown: 'next', ArrowLeft: 'back', PageUp: 'back' }[e.key]; if (t) { e.preventDefault(); chan.postMessage({ t }); } });
}
