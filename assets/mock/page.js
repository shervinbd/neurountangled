/* The mock code for a team. One page for all: the instructor's controls, the big screen and the phones.
   The server keeps the list of what was pressed and the clock. Each screen works out the patient from that list (team.js), so it can be closed, reloaded or joined late. */
import { available, connect, create, SAY } from 'live';
import { el as el1, btn, qr, newKey, plural } from 'board';
import * as M from 'team';
import { Scan } from 'scan';
import * as Y from 'yours';
import { editor } from 'edit';
const el = (t, p, ...k) => el1(t, p, ...k.flat(Infinity)); // lists inside lists
const app = document.getElementById('app'), low = document.getElementById('link'), HOME = new URL('../', location.href).pathname, CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/, { ROLES } = M;
const box = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: it lasts as long as this page */ } return null; };
const MINE = 'neurountangled-mock', ME = 'neurountangled-mock-me', min = v => `${Math.floor(v + 1e-6)} min`, low1 = t => t[0].toLowerCase() + t.slice(1);
let S = null, T = null, sig = '', view = null, tab = 0;
/* S: this screen's connection. kind: 'host', 'screen' or 'person'. st: the last word of the server. at: when it came, for the clock */
const logo = () => el('a', { class: 'logo', href: HOME }, el('img', { src: `${HOME}assets/logo-light.svg`, width: 250, height: 57, alt: 'Neurountangled, home' }));
const plain = (...k) => { document.body.className = ''; sig = ''; app.replaceChildren(el('div', { class: 'in bar' }, logo()), el('main', { class: 'in vote' }, k)); };

/* ---------- the clock and the patient ---------- */
const clock = () => { const { st } = S; return st.on ? st.clock + (performance.now() - S.at) / (st.pace * 100) : st.clock; };
function patient() {
  const { st } = S; if (st.phase === 'wait') { T = null; return null; } const k = Math.floor(clock() + 1e-6), last = st.log.at(-1)?.[0] ?? 0;
  if (!T || T.run !== st.run || T.used > st.log.length || T.k > k + 3) { T = null; }
  // an entry with an earlier time than this screen has already reached: work it out again from the start
  if (T && T.used < st.log.length && st.log[T.used][0] < T.k) T = null;
  if (!T) { T = M.create(st.case, Y.clean(st.mine)); T.run = st.run; T.used = 0; }
  while (T.used < st.log.length) M.apply(T, st.log[T.used++]); M.advance(T, Math.max(k, last)); return T;
}
const here = () => { const now = performance.now(); return new Set(S.st.people.filter(p => p.here || now - (S.gone[p.i] ?? 0) < 45000).map(p => p.role)); }; // a phone that locks its screen for a moment keeps its work
const over = () => S.st.phase === 'over' || !!T?.s.over;
const send = m => { if (!S.sock.send(m)) { low.hidden = false; low.textContent = 'No signal. Try again in a moment.'; } };
const press = (id, o) => send({ t: 'do', run: S.st.run, id, ...(o ? { o } : {}) });

/* ---------- the connection ---------- */
function join(code, kind, extra) {
  S?.sock?.close(); T = null; view = null; const me = S = { code, kind, st: null, at: 0, gone: {}, up: false, name: extra?.name };
  const hello = () => kind === 'host' ? { t: 'host', key: extra.key } : kind === 'screen' ? { t: 'screen' } : { t: 'join', name: extra.name, token: extra.token };
  me.sock = connect(code, hello, {
    link: up => { if (S !== me) return; me.up = up; low.hidden = up; if (!up) low.textContent = 'No signal. Trying again…'; },
    state: m => { if (S !== me) return; hear(m); },
    ended: () => { if (S !== me) return; const D = me.kind !== 'host' && T; S = null; if (me.kind === 'host') box(MINE, null); low.hidden = true; if (D) { return; } plain(el('h1', { text: 'The mock code has ended' }), el('p', { text: 'Everything about it was deleted from the server.' }), home()); },
    error: e => { if (S !== me) return; S = null; low.hidden = true; if (kind === 'host' && ['gone', 'key'].includes(e)) box(MINE, null); if (e === 'gone' && kind === 'host') return setup();
      const X = { gone: ['There is no mock code with these letters', 'Check them, or ask your instructor.'], full: ['This mock code is full', ''], out: ['The instructor took you out of the team', 'You can join again if that was a mistake.'], moved: ['You opened this in another window', 'Go on there, or reload this page to take over.'], name: ['Choose a name first', ''] }[e] || ['Something went wrong', 'Reload the page to try again.'];
      plain(el('h1', { text: X[0] }), X[1] && el('p', { text: X[1] }), ['gone', 'out', 'name'].includes(e) && btn('Join again', () => enter(e === 'gone' ? '' : code)), e === 'moved' && btn('Use this window', () => location.reload())); }
  }, 'mocks');
  awake();
}
function hear(m) {
  const first = !S.st, old = S.st?.people;
  if (m.t === 'state') S.st = { ...m }; else if (m.t === 'head') { if (!S.st) return; S.st = { ...S.st, ...m, t: 'state' }; }
  else if (m.t === 'add') { if (!S.st) return; if (m.run !== S.st.run || m.n > S.st.log.length + 1) return S.sock.send({ t: 'again' }); if (m.n === S.st.log.length + 1) S.st.log.push(m.e); S.st.clock = m.clock; }
  S.at = performance.now(); for (const p of S.st.people) if (!p.here && old?.find(o => o.i === p.i)?.here) S.gone[p.i] = S.at;
  if (first && S.kind === 'host' && S.st.phase === 'wait') { const m = box(MINE), x = m?.yours && Y.saved().find(x => x.id === m.yours); if (x) { if (!S.st.mine) choose(x); } else if (m?.case && m.case !== S.st.case) send({ t: 'case', id: m.case }); }
  draw(true);
}
let lock; async function awake() { try { if (S && document.visibilityState === 'visible') lock = await navigator.wakeLock?.request('screen'); } catch { /* the phone saves its battery */ } }
document.addEventListener('visibilitychange', awake);

/* ---------- drawing: a new screen only when something changed, so that a finger never misses a button. The numbers run by themselves ---------- */
const ticks = []; // [element, function that gives its text]
const live = (f, p = {}, tag = 'span') => { const e = el(tag, p); ticks.push([e, f]); e.textContent = f(); return e; };
let editing = false;
function draw(now) {
  if (!S?.st || editing) return; const P = patient(), name = S.st.phase === 'wait' ? 'wait' : over() ? 'over' : 'run';
  if (S.kind === 'host' && name === 'over' && S.st.phase === 'run' && !S.stopping) { S.stopping = true; send({ t: 'stop' }); } if (S.st.phase !== 'run') S.stopping = false;
  const V = { host: { wait: hostWait, run: hostRun, over: review }, screen: { wait: screenWait, run: screenRun, over: review }, person: { wait: mineWait, run: mineRun, over: review } }[S.kind][name], [k, make] = V(P);
  const next = `${S.kind}/${name}/${S.st.run}/${k}`; if (next !== sig) {
    const focus = document.activeElement?.dataset?.k, y = scrollY, same = sig.split('/', 3).join() === next.split('/', 3).join(); sig = next; ticks.length = 0; document.body.className = `is-${S.kind} is-${name}`;
    const typed = [...app.querySelectorAll('[data-keep]')].map(e => [e.id, e.value]).filter(x => x[1]), opened = [...app.querySelectorAll('details[open]')].map(d => d.dataset.k); app.replaceChildren(...[make()].flat().filter(Boolean));
    if (same) for (const [id, v] of typed) { const e = document.getElementById(id); if (e) e.value = v; } if (same) { for (const d of app.querySelectorAll('details')) if (opened.includes(d.dataset.k)) d.open = true; scrollTo(0, y); if (focus) app.querySelector(`[data-k="${CSS.escape(focus)}"]`)?.focus({ preventScroll: true }); } else scrollTo(0, 0);
  }
  for (const [e, f] of ticks) { const t = f(); if (typeof t === 'string') { if (e.textContent !== t) e.textContent = t; } }
}
setInterval(() => { if (S?.st) draw(); }, 250);
const key = (...k) => JSON.stringify(k);
const inPlay = () => { const r = S.st.mine?.roles; return Object.entries(ROLES).filter(([k]) => k === 'lead' || !Array.isArray(r) || r.includes(k)); };
const asked = r => { const t = S.st.mine?.ask?.[r]; return typeof t === 'string' && t && el('p', { class: 'asked' }, el('b', { text: 'From your instructor: ' }), t); };
const b = (text, id, o, cls = 'btn') => btn(text, () => press(id, o), cls, { 'data-k': id + JSON.stringify(o || '') });
const names = r => S.st.people.filter(p => p.role === r && p.here).map(p => p.name);
const tiles = () => el('ul', { class: 'team' }, Object.entries(ROLES).filter(([r]) => !['family', 'watch'].includes(r) || names(r).length).map(([r, x]) => { const n = names(r), by = !n.length && Object.keys(ROLES).find(q => M.covers(q, here()).includes(r) && here().has(q)); return el('li', { class: `r-${r}${n.length ? '' : ' free'}` }, el('b', { text: x.name }), el('span', { text: n.length ? n.join(', ') : by ? `Done by ${by === 'scan' ? '' : 'the '}${low1(ROLES[by].name)}` : 'Free' })); }));
const joinUrl = () => new URL(`#${S.code}`, location.href).href, short = u => u.replace(/^https?:\/\//, '');

/* ---------- the numbers of the monitor ---------- */
const monitor = big => el('dl', { class: 'mon' + (big ? ' big' : '') }, [['bp', 'Blood pressure', () => M.bp(T.s)], ['hr', 'Pulse', () => String(Math.round(T.s.v.hr))], ['ox', big ? 'Oxygen saturation' : 'SpO₂', () => `${Math.round(T.s.v.spo2)}%`], ['rr', 'Breaths', () => String(Math.round(T.s.v.rr))]].map(([c, t, f]) => el('div', { class: c }, el('dt', { text: t }), live(f, {}, 'dd'))));
const work = (L, most = 9) => L.length > 0 && el('ul', { class: 'jobs', 'aria-label': 'In progress' }, L.slice(0, most).map(j => { const i = el('i'), at = () => M.jobs(T).find(x => x.id === j.id); ticks.push([i, () => { i.style.setProperty('--w', `${Math.min(100, (at()?.part ?? 1) * 100)}%`); return null; }]); return el('li', {}, el('b', { text: j.t }), live(() => { const x = at(); return !x ? '' : x.left == null ? 'waiting' : `${Math.max(1, Math.ceil(x.left))} min`; }), i); }), L.length > most && el('li', {}, el('span', { text: `and ${L.length - most} more` })));

/* ---------- a phone ---------- */
const me = () => S.st.people.find(p => p.i === S.st.me);
function mineWait() {
  const p = me(); if (!p) return ['', () => el('main', { class: 'in vote' })]; const H = here();
  return [key(p.role, S.st.people, view), () => el('main', { class: 'phone' }, el('header', { class: 'r-' + p.role }, el('p', { text: `${p.name}, you are` }), el('h1', { text: ROLES[p.role].name })), el('p', { class: 'lead', text: `${ROLES[p.role].does}.` }), asked(p.role), M.covers(p.role, H).length > 0 && el('p', { class: 'soft', text: `Nobody has ${both(M.covers(p.role, H).map(r => low1(ROLES[r].name)))} yet, so your phone shows that work too.` }),
    others(p), el('p', { class: 'big', text: 'Wait here. The patient arrives when your instructor starts.' }), el('p', { class: 'soft', text: 'Talk to each other as in a real code. Your phone shows only your part, and the others cannot see it.' }),
    view === 'roles' ? el('div', { class: 'choose' }, el('h2', { text: 'Which role do you want?' }), inPlay().map(([r, x]) => btn('', () => { view = null; send({ t: 'role', role: r }); draw(); }, `role r-${r}`, { 'aria-pressed': String(r === p.role) })).map((e, i) => { const [r, x] = inPlay()[i], n = S.st.people.filter(q => q.role === r && q.i !== p.i).length; e.append(el('b', { text: x.name }), el('span', { text: n ? `${plural(n, 'other person has', 'other people have')} it` : x.does })); return e; })) : btn('Change my role', () => { view = 'roles'; draw(); }, 'btn line'))];
}
const both = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`;
const others = p => { const n = S.st.people.filter(q => q.role === p.role && q.i !== p.i && q.here).map(q => q.name); return n.length > 0 && p.role !== 'watch' && el('p', { class: 'soft', text: `You share this role with ${both(n)}. Either of you can press.` }); };
let scan = null;
const pictures = cta => cta ? `code-${T.c.scan}Cta` : T.c.film || `code-${T.c.scan}Ct`; // a surprise can change the CT
function theScan() {
  const cta = T.s.at.cta != null && !T.c.noocc, kind = pictures(tab === 1 && cta); if (scan?.kind !== kind || scan.run !== T.run) { scan = { kind, run: T.run, A: Scan(kind, tab === 1 && cta ? 18 : 12, '') }; }
  return el('section', { class: 'xray' }, cta && el('div', { class: 'seg', role: 'group', 'aria-label': 'Scan' }, ['CT', 'CT angiogram'].map((t, i) => btn(t, () => { tab = i; sig = ''; draw(); }, '', { 'aria-pressed': String(tab === i) }))), scan.A.box, el('p', { class: 'credit', text: T.c.film || T.c.other ? 'Real scan of another patient.' : 'Real scan. It comes from another patient of the same age and sex.' }));
}
function mineRun() {
  const p = me(); if (!p) return ['', () => el('main')]; const H = here(); H.add(p.role); const V = M.phone(T, p.role, H), paused = !S.st.on, many = V.also.length > 0;
  if (V.scan && T.s.at.cta != null && !S.sawCta) { S.sawCta = T.run; tab = 1; } if (S.sawCta && S.sawCta !== T.run) { S.sawCta = 0; tab = 0; } if (V.scan && T.s.at.cta == null) tab = 0;
  const change = view === 'change' && !T.s.lytic, live1 = T.s.lytic || T.order == null; if (live1 && view === 'change') view = null;
  const k = key(p.role, paused, V.alert?.t, V.say.map(f => f.n), V.family, V.cards.map(c => [c.id, c.text, c.list?.filter(x => !/now|well/.test(x[0]))]), V.now, V.more, V.jobs.map(j => j.id), change, view, tab, V.scan && T.s.at.cta != null, T.seen.length, T.facts.some(f => f.id === 'lkw'), S.st.people);
  return [k, () => {
    const idle = !V.say.length && !V.cards.length && !V.now.length && !V.family.length;
    const task = x => { const e = btn('', () => press(x.id), 'task', { disabled: !!x.why, 'data-k': x.id }); e.append(el('b', { text: x.t }), x.why ? el('span', { text: x.why }) : ''); return e; };
    const card = c => c.id === 'dose' ? dose(c) : c.id === 'order2' && change ? card({ id: 'order', title: 'Decide: a thrombolytic?', text: '', b: M.choices(T) })
      : el('section', { class: `todo${c.stop ? ' stop' : ''}${c.small ? ' small' : ''}` }, el('h2', { text: c.title }), c.list && el('dl', {}, c.list.map(([a]) => [el('dt', { text: a }), live(() => M.readback(T).find(x => x[0] === a)?.[1] || '', {}, 'dd')])), c.text && (c.id === 'nic' ? live(() => `The pressure is ${M.bp(T.s)}. Which systolic goal?`, {}, 'p') : el('p', { text: c.text })), el('div', { class: 'btns' }, c.b.map(([t, id, o, cls]) => btn(t, () => { if (id === 'change') { view = 'change'; return draw(); } if (id === 'order') view = null; press(id, c.z && scan ? { ...o, z: scan.A.z } : o); }, cls === 'quiet' ? 'btn line' : 'btn', { 'data-k': id + JSON.stringify(o || '') }))));
    return el('main', { class: 'phone' }, el('header', { class: 'r-' + p.role }, el('div', {}, el('h1', { text: ROLES[p.role].name }), many && el('p', { text: `Also ${both(V.also.map(r => low1(ROLES[r].name)))}` })), live(() => min(M.door(T.s)), { class: 'clock' })),
      paused && el('p', { class: 'hold', text: 'The code is paused. Listen to your instructor.' }), V.alert && el('p', { class: 'alert', role: 'alert' }, el('b', { text: V.alert.title + '. ' }), V.alert.text),
      V.say.map(f => el('section', { class: 'todo say' }, el('p', { class: 'kick', text: 'Say this to the team' }), el('h2', { text: f.id === 'hand' ? T.c.hand : f.title }), f.id !== 'hand' && f.text && el('p', { text: f.text }), el('div', { class: 'btns' }, b('I said it', 'tell', { n: f.n })))),
      V.family.length > 0 && el('section', { class: 'asks' }, el('h2', { text: 'Wait until someone asks you' }), el('p', { class: 'soft', text: 'Press the question they asked. Your answer appears.' }), V.family.map(id => task({ id, t: M.QUESTIONS[id] }))),
      asked(p.role), p.role === 'lead' && !T.facts.some(f => f.id === 'lkw') && H.has('family') && el('p', { class: 'big', text: 'Ask the family member what happened. Their phone has the answers.' }),
      V.scan && theScan(), V.cards.map(card), V.now.length > 0 && el('section', { class: 'tasks' }, el('h2', { text: V.now.every(x => x.why) ? 'Next' : 'You can do now' }), V.now.map(task)),
      p.role === 'watch' && el('section', { class: 'tasks' }, el('h2', { text: 'Press each time you see it' }), M.SEE.map((t, n) => { const c = T.seen.filter(x => x.n === n).length, e = b('', 'see', { n }, 'task'); e.append(el('b', { text: t }), el('span', { text: c ? plural(c, 'time') : 'Not yet' })); return e; })),
      work(V.jobs), idle && p.role !== 'watch' && el('p', { class: 'big', text: V.jobs.length ? 'You are busy with this. Listen to the team.' : p.role === 'family' ? 'You have told them everything. Stay close.' : 'Nothing for you right now. Listen, and speak up if you notice something.' }),
      V.more.length > 0 && el('details', { 'data-k': 'more' }, el('summary', { text: 'Something else' }), V.more.map(task)), others(p));
  }];
}
function dose(c) {
  const i = el('input', { id: 'mg', 'data-keep': '', type: 'number', inputmode: 'decimal', min: 1, max: 200, step: .5, 'data-k': 'mg', 'aria-describedby': 'rule' }), out = el('p', { class: 'soft', role: 'status' });
  return el('form', { class: 'todo', novalidate: true, onsubmit: e => { e.preventDefault(); const v = Math.round(parseFloat(i.value.replace(',', '.')) * 10) / 10; if (v > 0 && v <= 200) press('dose', { mg: v }); else { out.textContent = 'Write the dose in mg.'; i.focus(); } } }, el('h2', { text: c.title }), el('p', { text: c.text }), el('label', { class: 'field', for: 'mg', text: 'Dose in mg' }), i, el('p', { class: 'soft', id: 'rule', text: 'The computer does not check it. Ask someone to check it with you.' }), out, el('div', { class: 'btns' }, el('button', { class: 'btn', 'data-k': 'dose' }, 'It is ready')));
}

/* ---------- the big screen ---------- */
function screenWait() {
  return [key(S.st.people), () => el('div', { class: 'stage2' }, el('main', { class: 'lobby' }, el('div', {}, qr(joinUrl(), 'QR code to join the team')), el('div', {}, el('h1', { text: 'Join the code team' }), el('p', { class: 'where' }, 'Scan this with your phone, or go to ', el('b', { text: short(new URL('.', location.href).href).replace(/\/$/, '') }), ' and type'), el('p', { class: 'letters', text: S.code }), S.st.people.length > 0 && tiles())))];
}
let film = null;
function screenRun() {
  const plan = M.plan(T), K = M.known(T), J = M.jobs(T), bad = T.feed.findLast(f => f.k === 'bad'), alert = bad && T.s.t - bad.t < 5 ? bad : null, good = T.feed.filter(f => f.k !== 'bad').slice(J.length > 2 ? -2 : -3).reverse(), hand = T.facts[0].told != null;
  return [key(plan, K.map(f => f.n), J.map(j => j.id), alert?.t, alert?.title, good.map(f => f.t + f.title), S.st.on, T.show, S.st.people, hand), () => {
    let pic = null; if (T.show) { const kind = pictures(T.show.cta && !T.c.noocc), z = kind === T.c.film ? T.c.at : T.show.z; if (film?.kind !== kind || film.z !== z || film.run !== T.run) film = { kind, z, run: T.run, A: Scan(kind, z, T.show.cta ? 'CT angiogram' : 'Head CT') }; pic = el('div', { class: 'xray' }, film.A.box); }
    return el('div', { class: 'stage2' }, el('header', {}, el('p', { class: 'who', text: T.c.alert }), plan && el('p', { class: 'plan' }, el('span', { text: 'The plan' }), el('b', { text: plan })), el('div', { class: 'time' }, live(() => min(M.door(T.s)), { class: 'clock' }), el('span', { text: 'since arrival' })), S.st.on ? null : el('p', { class: 'hold', text: 'Paused' })), alert ? el('p', { class: 'alert', role: 'alert' }, el('b', { text: alert.title + '. ' }), alert.text) : null, monitor(true),
      el('main', { class: pic ? 'three' : '' }, pic, el('section', {}, el('h2', { text: 'What the team knows' }), K.length ? el('ul', { class: 'known' }, [...K.filter(f => f.id === 'lkw'), ...K.filter(f => f.id !== 'lkw')].slice(0, pic ? alert ? 3 : 4 : alert ? 6 : 8).map((f, i) => el('li', {}, f.id === 'lkw' ? [el('b', { text: f.title }), live(() => `${M.span(M.onset(T.s))} ago`)] : [el('b', { text: f.title }), i < (pic ? 3 : 4) && f.text && el('span', { text: f.text })]))) : el('p', { class: 'soft', text: hand ? 'Nothing has been said yet.' : T.c.door })),
        el('section', {}, J.length > 0 && el('h2', { text: 'In progress' }), work(J, alert ? 3 : 4), good.length > 0 && [el('h2', { text: 'Done' }), el('ul', { class: 'done' }, good.map(f => el('li', {}, el('time', { text: min(M.door(T.s, f.t)) }), el('b', { text: f.title }))))])), tiles());
  }];
}

/* ---------- the instructor ---------- */
const PACE = [[20, 'Slow'], [12, 'Normal'], [6, 'Fast']];
const pace = () => el('div', { class: 'seg', role: 'group', 'aria-label': 'Speed of the clock' }, PACE.map(([v, t]) => btn(t, () => send({ t: 'pace', pace: v }), '', { 'aria-pressed': String(S.st.pace === v), 'data-k': 'p' + v })));
const crew = () => el('ul', { class: 'crew' }, S.st.people.map(p => el('li', { class: p.here ? '' : 'away' }, el('b', { text: p.name }), el('select', { 'aria-label': `Role of ${p.name}`, 'data-k': 'r' + p.i, onchange: e => send({ t: 'role', i: p.i, role: e.target.value }) }, Object.entries(ROLES).map(([r, x]) => el('option', { value: r, text: x.name, selected: r === p.role }))), btn('×', () => send({ t: 'out', i: p.i }), 'x', { 'aria-label': `Take ${p.name} out` }), !p.here && el('small', { text: 'No signal' }))));
const screenUrl = () => new URL(`#${S.code}-screen`, location.href).href;
/* Use a patient: one of the originals, or { id, m } from "Make it yours" */
function choose(x) { const m = box(MINE), base = x.m?.base || x.base; if (m) box(MINE, { ...m, case: base, yours: x.id }); send({ t: 'case', id: base, ...(x.m ? { mine: x.m } : {}) }); }
/* The editor takes the place of the page until it is saved or left */
function edit(x, done) {
  editing = true; const id = x.id || Y.newId(), end = () => { editing = false; sig = ''; scrollTo(0, 0); S?.st ? draw() : yoursPage(); }; document.body.className = 'is-host is-wait'; scrollTo(0, 0);
  app.replaceChildren(editor(x.m, { back: end, save: m => { if (!Y.save(id, m)) return false; end(); done?.({ id, m }); } }));
}
function hostWait() {
  const { st } = S, c = M.CASES.find(c => c.id === st.case) || M.CASES[0], n = st.people.filter(p => p.here).length, yours = Y.saved(), mine = Y.clean(st.mine), own = mine && yours.find(x => x.id === box(MINE)?.yours && JSON.stringify(x.m) === JSON.stringify(mine));
  return [key(st.case, mine, yours.length, st.pace, st.people, view), () => el('main', { class: 'phone host' }, el('h1', { text: 'Mock code stroke' }),
    el('section', {}, el('h2', { text: '1. Show the patient screen' }), el('p', { text: 'Open it on the computer that everyone can see. Your controls stay here.' }), el('div', { class: 'btns' }, el('a', { class: 'btn', href: screenUrl(), target: '_blank', rel: 'opener', text: 'Open the patient screen here' })), el('p', { class: 'soft' }, 'On another computer, go to ', el('b', { text: short(new URL('.', location.href).href).replace(/\/$/, '') }), ', type ', el('b', { class: 'letters', text: S.code }), ' and choose Patient screen.')),
    el('section', {}, el('h2', { text: '2. Let your team join' }), el('p', { text: 'They scan the code on that screen. Any number works, from one person up. A small team gets several roles each, and a large team shares them.' }), view === 'qr' ? [qr(joinUrl(), 'QR code to join the team'), el('p', { class: 'letters', text: S.code })] : el('div', { class: 'btns' }, btn('Show the QR code here', () => { view = 'qr'; draw(); }, 'btn line')), n ? crew() : el('p', { class: 'soft', text: 'Nobody has joined yet.' })),
    el('section', {}, el('h2', { text: '3. Choose the patient' }), el('label', { class: 'field', for: 'case', text: 'Only you see this name' }), el('select', { id: 'case', 'data-k': 'case', onchange: e => { const x = yours.find(x => x.id === e.target.value); choose(x || { m: null, base: e.target.value }); } }, yours.length > 0 && el('optgroup', { label: 'Yours' }, yours.map(x => el('option', { value: x.id, text: x.m.name, selected: x === own }))), el('optgroup', { label: 'The originals' }, M.CASES.map(k => el('option', { value: k.id, text: k.topic, selected: !own && k.id === c.id })))), el('p', { class: 'soft', text: mine ? Y.words(mine).alert : c.alert }), mine && !own && el('p', { class: 'soft', text: `In use: ${mine.name}` }), el('div', { class: 'btns' }, btn(own ? 'Change your version' : 'Make it yours', () => edit(own || { m: { base: c.id, name: '' } }, choose), 'btn line', { 'data-k': 'yours' })), el('p', { class: 'soft', text: 'You can change the patient, the surprises, the roles, the review and your local rules.' }), el('p', { class: 'field', text: 'Speed' }), pace(), el('p', { class: 'soft', text: `One minute of the code takes ${st.pace} seconds. You can change it later.` })),
    el('div', { class: 'btns' }, btn('Start the code', () => send({ t: 'start' }), 'btn go', { disabled: !n })), ending())];
}
const ending = () => el('div', { class: 'btns' }, view === 'end' ? [btn('End it and delete everything', () => send({ t: 'end' }), 'btn'), btn('Keep it', () => { view = null; draw(); }, 'btn line')] : btn('Finish and close for everyone', () => { view = 'end'; draw(); }, 'link'));
const GROUPS = [['before', 'Now, before the treatment'], ['any', 'At any time'], ['after', 'After the thrombolytic']];
/* A surprise in the instructor's own words */
const ownForm = () => el('form', { class: 'own', novalidate: true, onsubmit: e => { e.preventDefault(); const s = document.getElementById('own'), to = document.getElementById('own-to'), v = s.value.trim(); if (!v) return s.focus(); press('x-own', { s: v, ...(to.value ? { to: to.value } : {}) }); s.value = ''; } },
  el('label', { class: 'field', for: 'own', text: 'Or write your own' }), el('input', { id: 'own', 'data-keep': '', 'data-k': 'own', maxlength: 120, autocomplete: 'off', placeholder: 'The daughter arrives from work.' }), el('label', { class: 'field', for: 'own-to', text: 'Who learns it?' }), el('select', { id: 'own-to', 'data-keep': '', 'data-k': 'own-to' }, el('option', { value: '', text: 'Everyone, on the big screen' }), M.LINES.map(r => el('option', { value: r, text: `Only on this phone: ${low1(ROLES[r].name)}` }))), el('p', { class: 'soft', text: 'The computer cannot judge your own words, so the review leaves them to you.' }), el('div', { class: 'btns' }, el('button', { class: 'btn line', 'data-k': 'own-go' }, 'Send it')));
/* The numbers of the monitor, set by hand. An empty field stays as it is */
const VITALS = [['a', 'Systolic', () => T.s.bp[0]], ['b', 'Diastolic', () => T.s.bp[1]], ['h', 'Pulse', () => T.s.v.hr], ['x', 'SpO₂', () => T.s.v.spo2], ['r', 'Breaths', () => T.s.v.rr]];
const vitals = () => el('details', { 'data-k': 'vitals' }, el('summary', { text: 'Change the vital signs' }), el('form', { novalidate: true, onsubmit: e => { e.preventDefault(); const o = {}; for (const [k] of VITALS) { const i = document.getElementById('v-' + k), v = parseInt(i.value, 10); if (v >= 0 && v <= 300) o[k] = v; i.value = ''; } if (Object.keys(o).length) press('x-set', o); } },
  el('div', { class: 'vit' }, VITALS.map(([k, t, f]) => el('label', {}, el('span', { text: t }), el('input', { id: 'v-' + k, 'data-keep': '', 'data-k': 'v-' + k, type: 'number', inputmode: 'numeric', min: M.RANGE[k][0], max: M.RANGE[k][1], placeholder: String(Math.round(f())) })))), el('p', { class: 'soft', text: 'Fill in only what should change. If a pressure drug is running, it goes on working.' }), el('div', { class: 'btns' }, el('button', { class: 'btn line', 'data-k': 'v-go' }, 'Change it'))));
function hostRun() {
  const L = M.surprises(T), hints = T.hints.slice(-3).reverse(), D = T.surprises, w = M.wait(T), J = M.jobs(T), quietly = T.facts.filter(f => f.told == null && T.s.t - f.t > 1.5), ready = (T.c.yours?.plan || []).filter(p => p.s && p.at == null && !D.some(d => d.title === p.s));
  return [key(T.plan.length, ready.length, L, hints.map(h => h.t + h.text), D.map(d => [d.id, d.done != null]), S.st.on, S.st.pace, S.st.people, J.map(j => j.id), view, quietly.map(f => f.n), w > 9), () => el('main', { class: 'phone host' }, el('header', { class: 'r-host' }, el('h1', { text: 'Instructor' }), live(() => min(M.door(T.s)), { class: 'clock' })), monitor(false),
    el('div', { class: 'btns' }, btn(S.st.on ? 'Pause' : 'Go on', () => send({ t: 'on', on: !S.st.on }), S.st.on ? 'btn line' : 'btn', { 'data-k': 'on' }), w > 9 && S.st.on && btn('Skip the wait', () => { const by = Math.min(300, M.wait(T)); if (by) send({ t: 'skip', by }); }, 'btn line', { 'data-k': 'skip' }), btn('5 minutes ahead', () => send({ t: 'skip', by: 50 }), 'btn line', { 'data-k': 'ahead' })), pace(),
    el('section', {}, el('h2', { text: 'Add a surprise' }), GROUPS.map(([g, t]) => { const G = L.filter(x => x.when === g); return G.length > 0 && [el('h3', { text: t }), el('div', { class: 'btns pair' }, G.map(x => { const e = b('', x.id, undefined, 'task'); e.setAttribute('aria-pressed', String(x.armed)); e.append(el('b', { text: x.t }), x.armed ? el('span', { text: `Set. It ${x.wait}. Press again to cancel.` }) : ''); return e; }))]; }), T.plan.length > 0 && el('p', { class: 'soft', text: `Comes by itself: ${T.plan.map(p => `${low1((p.s || M.X[p.id].t).replace(/[.]$/, ''))} at ${p.at} min`).join(', ')}.` }), ready.length > 0 && [el('h3', { text: 'Your own' }), el('div', { class: 'btns' }, ready.map(p => b(p.s, 'x-own', { s: p.s, ...(p.to ? { to: p.to } : {}) }, 'task')))], ownForm(), D.length > 0 && el('ul', { class: 'done' }, D.map(d => el('li', {}, el('time', { text: min(M.door(T.s, d.t)) }), el('b', { text: d.title }), M.X[d.id] && el('span', { text: d.done != null ? 'handled' : 'not handled yet' }))))),
    (hints.length > 0 || quietly.length > 0) && el('section', {}, el('h2', { text: 'Only you see this' }), el('ul', { class: 'hints' }, quietly.slice(0, 2).map(f => el('li', {}, `Not said to the team yet: ${low1(f.title)}.`)), hints.map(h => el('li', { class: h.bad ? 'bad' : '' }, el('time', { text: min(M.door(T.s, h.t)) }), ' ', h.text)))),
    vitals(), work(J), el('details', { 'data-k': 'crew' }, el('summary', { text: 'Team and roles' }), crew(), el('p', { class: 'soft' }, 'Someone who comes late can still join with ', el('b', { text: S.code }), '.')),
    el('div', { class: 'btns' }, view === 'stop' ? [btn('Stop and review it', () => { view = null; send({ t: 'stop' }); }, 'btn'), btn('Keep going', () => { view = null; draw(); }, 'btn line')] : btn('Stop the code now', () => { view = 'stop'; draw(); }, 'link')))];
}

/* ---------- the review, the same on every screen ---------- */
const src = i => { const u = M.SOURCES[i][1]; return u.startsWith('http') ? u : 'https://doi.org/' + u; }, who = i => { const [a, y] = [M.SOURCES[i][0].split(/ [A-Z]{1,3},|\. /)[0], M.SOURCES[i][0].match(/\b20\d\d\b/)?.[0]]; return /guideline/i.test(M.SOURCES[i][0]) ? `Guideline, ${y}` : `${a}, ${y || ''}`; };
function review() {
  const D = M.debrief(T), host = S.kind === 'host';
  return [key(view, S.kind, T.k), () => {
    const step = r => el('li', {}, el('details', {}, el('summary', {}, el('b', { text: r.t })), el('p', {}, r.why, r.cor && ` Class ${r.cor}.`, r.src.map(i => [' ', el('a', { href: src(i), target: '_blank', rel: 'noopener', text: who(i) })])))), max = Math.max(...D.times.map(x => Math.max(x.v ?? 0, x.goal))) * 1.08;
    return el('main', { class: 'debrief' }, el('p', { class: 'kick', text: D.topic }), el('h1', { text: D.unsafe.length ? 'Something unsafe happened' : D.missed.some(r => r.key) ? 'A key step was missed' : 'The key steps were done' }), D.unsafe.length > 0 && el('ul', { class: 'unsafe' }, D.unsafe.map(t => el('li', { text: t }))),
      el('section', {}, el('h2', { text: 'Talk first' }), el('ul', { class: 'talk' }, ['How did that feel?', ...D.questions, 'What went well between you?', D.surprises.some(x => !/^New on the monitor/.test(x.title)) ? `“${D.surprises.find(x => !/^New on the monitor/.test(x.title)).title.replace(/[.]$/, '')}.” Who noticed first, and what did you do?` : 'When was it unclear who does what?', D.talk && D.talk[0]].filter(Boolean).map(t => el('li', { text: t }))), D.talk && el('details', {}, el('summary', { text: 'An answer to the last question' }), el('p', { text: D.talk[1] }))),
      el('section', {}, el('h2', { text: 'Minutes from arrival' }), el('ul', { class: 'times' }, D.times.map(x => { const e = el('li', { class: x.v == null || x.v > x.goal ? 'late' : '' }, el('b', { text: x.t }), el('span', { text: x.v == null ? `Not done. Goal ${x.goal}` : `${x.v}. Goal ${x.goal}` }), el('i')); e.style.setProperty('--w', `${(x.v ?? 0) / max * 100}%`); e.style.setProperty('--g', `${x.goal / max * 100}%`); return e; }))),
      el('section', {}, el('h2', { text: 'Said out loud?' }), D.slow.length ? [el('p', { text: 'One person knew this, and the others had to wait for it.' }), el('ul', { class: 'slow' }, D.slow.slice(0, 6).map(f => el('li', {}, el('b', { text: f.title }), el('span', { text: f.to == null ? `Known at ${f.from} min and never said` : `Known at ${f.from} min, said at ${f.to} min` }))))] : el('p', { text: 'Everything that somebody found out reached the team within 2 minutes.' })),
      D.surprises.length > 0 && el('section', {}, el('h2', { text: 'Surprises' }), D.surprises.some(x => x.own) && el('p', { text: 'The computer cannot judge what the instructor wrote or set by hand. Talk about what it should change.' }), el('ul', { class: 'slow' }, D.surprises.map(x => el('li', {}, el('b', { text: x.title }), el('span', { text: `At ${x.t} min. ${x.own ? 'Added by the instructor.' : x.took == null ? 'It was not fully handled.' : x.took ? `Handled in ${x.took} min.` : 'Handled at once.'}` }), x.tip && el('p', {}, x.tip, x.src.map(i => [' ', el('a', { href: src(i), target: '_blank', rel: 'noopener', text: who(i) })])))))),
      D.watched && el('section', {}, el('h2', { text: 'What the observers saw' }), el('ul', { class: 'slow' }, D.seen.map(x => el('li', {}, el('b', { text: x.t }), el('span', { text: x.n ? plural(x.n, 'time') : 'Not seen' }))))),
      D.harm.length > 0 && el('section', {}, el('h2', { text: 'What harmed the patient' }), el('p', { class: 'soft', text: 'In real life these mistakes raise the risk. Here they always cause harm, so that you can see it.' }), el('ul', { class: 'slow' }, D.harm.map(h => el('li', {}, el('b', { text: h.title }), el('span', { text: `At ${h.t} min` }), el('p', { text: h.why }))))),
      el('section', {}, el('h2', { text: 'The point of this patient' }), el('p', { text: D.sum }), D.points.length > 0 && el('ul', { class: 'talk' }, D.points.map(t => el('li', { text: t }))), D.unjudged.length > 0 && el('p', { class: 'soft', text: `Your instructor changed this patient. The computer cannot judge ${both(D.unjudged)}, so discuss what that should change.` })),
      D.missed.length > 0 && el('section', {}, el('h2', { text: 'Missed steps' }), el('ul', { class: 'steps' }, D.missed.map(step))), el('section', {}, el('details', {}, el('summary', { text: `${plural(D.good.length, 'step')} done` }), el('ul', { class: 'steps' }, D.good.map(step)))),
      el('p', { class: 'soft', text: 'For education only. Times are typical values set for teaching. Your local protocol comes first.' }), host ? [el('div', { class: 'btns' }, btn('Next patient, same team', () => { view = null; send({ t: 'new' }); }, 'btn')), ending()] : S.kind === 'person' && el('p', { class: 'soft', text: 'Keep this page open. The next patient appears here.' }));
  }];
}

/* ---------- coming in ---------- */
const home = () => el('p', {}, el('a', { href: `${HOME}teach/#mock`, text: 'For instructors' }));
function setup() {
  const old = box(MINE); if (old && CODE.test(old.code)) { location.hash = old.code; return; }
  plain(el('h1', { text: 'Mock code stroke' }), el('p', { text: 'Your team treats one patient together. A big screen shows the patient, and each phone gets a role. You add surprises and lead the talk afterward.' }), el('p', { text: 'You need a computer or TV that everyone can see, and a phone for each person. Any number of people works. It takes about 10 minutes, and then as long as you want to talk.' }),
    el('p', {}, el('a', { href: '#yours', text: 'Make a patient your own first' }), ' (optional)'), btn('Set it up', async e => { const b = e.target, k = newKey(); b.disabled = true; try { const { code } = await create(k, 'mocks'); box(MINE, { code, key: k, case: 'pressure' }); if (!box(MINE)) S = null, keep = { code, key: k }; location.hash = code; } catch (x) { b.disabled = false; out.textContent = x.message === 'slow' ? 'Too many were started from your network. Wait a minute and try again.' : navigator.onLine === false ? 'There is no connection.' : SAY.busy.replace('poll server', 'server'); } }), out, el('p', { class: 'soft', text: 'No accounts. First names or nicknames are enough. Do not use real patient details.' }), el('p', {}, el('a', { href: `${HOME}privacy/#mock`, text: 'Privacy' })));
}
let keep = null; const out = el('p', { class: 'say', role: 'alert' });
function enter(code = '') {
  const old = box(ME) || {}, c = el('input', { class: 'code', id: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', value: code, oninput: e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); } }), n = el('input', { id: 'name', maxlength: 20, autocomplete: 'off', value: old.name || '' }), say = el('p', { class: 'say', role: 'alert' });
  const good = () => { if (CODE.test(c.value)) return true; say.textContent = 'The code has five letters. It is on the big screen.'; c.focus(); return false; };
  plain(el('h1', { text: 'Join the code team' }), el('form', { novalidate: true, onsubmit: e => { e.preventDefault(); if (!good()) return; if (!n.value.trim()) { say.textContent = 'Write your first name or a nickname.'; n.focus(); return; } const same = old.code === c.value && old.token, me = { code: c.value, name: n.value.trim(), token: same || newKey() }; box(ME, me); keep = me; if (location.hash.slice(1) !== me.code) history.replaceState(null, '', '#' + me.code); plain(el('p', { text: 'Connecting…' })); join(me.code, 'person', me); } },
    el('p', { hidden: CODE.test(code) }, el('label', { class: 'field', for: 'code', text: 'Code on the big screen' }), c), el('p', {}, el('label', { class: 'field', for: 'name', text: 'First name or nickname' }), n), el('button', { class: 'btn', text: 'Join' })), say,
    !CODE.test(code) && el('p', {}, btn('Patient screen', () => { if (good()) location.hash = c.value + '-screen'; }, 'btn line')), el('p', { class: 'soft' }, 'The others see this name. It is deleted when the mock code ends. ', el('a', { href: `${HOME}privacy/#mock`, text: 'Privacy' })), !CODE.test(code) && el('p', {}, 'To lead one, ', el('a', { href: '#new', text: 'set it up here' }), '.'));
}
/* ---------- "Make it yours": the list, and a patient that came in a link ---------- */
const about = m => el('p', { class: 'soft', text: `${M.CASES.find(c => c.id === m.base).topic}. ${Y.words(m).alert}` });
function yoursPage(open) {
  const L = Y.saved(), say = el('p', { class: 'say', role: 'status' });
  plain(el('h1', { text: 'Make it yours' }), el('p', { text: 'Change a patient before the session: the details, the surprises, the roles, the review and your local rules. It is saved in this browser. Send a colleague the link to share it.' }), el('div', { class: 'btns' }, btn('Make a new one', () => edit({ m: { base: 'pressure', name: '' } }), 'btn')), say,
    L.length > 0 && el('ul', { class: 'yours' }, L.map(x => el('li', {}, el('h2', { text: x.m.name }), about(x.m), open === x.id ? el('div', { class: 'row' }, btn('Delete it', () => { Y.drop(x.id); yoursPage(); }, 'btn'), btn('Keep it', () => yoursPage(), 'btn line')) : el('div', { class: 'row' }, btn('Change', () => edit(x), 'btn line'), btn('Copy', () => { Y.save(Y.newId(), { ...x.m, name: `${x.m.name.slice(0, 35)} copy` }); yoursPage(); }, 'btn line'), btn('Copy the link', async () => { const u = new URL('#m=' + await Y.encode(x.m), location.href).href; try { await navigator.clipboard.writeText(u); say.textContent = `The link to ${x.m.name} is copied.`; } catch { say.replaceChildren('Copy this link: ', el('input', { readonly: true, value: u, 'aria-label': 'Link' })); } }, 'btn line'), btn('Delete', () => yoursPage(x.id), 'link'))))),
    el('p', {}, el('a', { href: '#new', text: 'Set up a mock code' })), home());
}
async function received(t) {
  let m = null; try { m = await Y.decode(t); } catch { /* a broken link */ } if (!m) return plain(el('h1', { text: 'This link is not complete' }), el('p', { text: 'Ask for it again, and copy all of it.' }), home()); const say = el('p', { class: 'say', role: 'alert' });
  plain(el('h1', { text: 'A patient from a colleague' }), el('h2', { text: m.name }), about(m), el('div', { class: 'btns' }, btn('Save it', () => { if (Y.save(Y.newId(), m)) location.hash = 'yours'; else say.textContent = 'This browser does not keep it. Leave the private window and try again.'; }, 'btn')), say, el('p', { class: 'soft', text: 'It is saved in this browser. Then you can use it or change it.' }));
}
function boot() {
  editing = false; const link = location.hash.match(/^#m=([\w-]+)$/); if (link) { S?.sock?.close(); S = null; return received(link[1]); }
  S?.sock?.close(); S = null; T = null; view = null; low.hidden = true; if (!available) return plain(el('h1', { text: 'The mock code is not open yet' }));
  const [h, more] = location.hash.slice(1).split('-'), code = h.toUpperCase(), old = box(MINE) || keep, me = box(ME) || keep;
  if (h === 'new') return setup(); if (h === 'yours') return yoursPage(); if (!CODE.test(code)) return enter();
  plain(el('p', { text: 'Connecting…' })); if (more === 'screen') join(code, 'screen'); else if (old?.code === code && old.key) join(code, 'host', old); else if (me?.code === code && me.token) join(code, 'person', me); else enter(code);
}
addEventListener('hashchange', boot); boot();
