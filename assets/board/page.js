/* Brain Board, the quiz game for teams: the big screen, the instructor's controls and the phones, on one page.
   The server keeps the squares, the buzzers and the scores (polls/src/board.js). The questions are in board/questions.json, made by tools/board-sets.mjs.
   The instructor's page is the one that says whether an answer is right. It is also the big screen, unless the instructor puts that on another device. */
import { connect, create } from 'live';
import { draw as deal } from 'deal';
import { el as el1, btn, qr, newKey, plural, credit, copy } from 'board';
const el = (t, p, ...k) => el1(t, p, ...k.flat(Infinity));
const app = document.getElementById('app'), low = document.getElementById('link'), HOME = new URL('../', location.href).href, V = new URL(import.meta.url).search, CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/, ROWS = 5;
const box = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: it lasts as long as this page */ } return null; };
const MINE = 'neurountangled-board', ME = 'neurountangled-board-me', SEEN = 'neurountangled-board-seen', TEAMS = [['Insula', '#ffb81f'], ['Pons', '#6cc5ff'], ['Cuneus', '#ff8fb8'], ['Vermis', '#5fd6a6'], ['Fornix', '#ff8a5c'], ['Thalamus', '#dfe67a'], ['Medulla', '#c9a6ff'], ['Amygdala', '#fff1dc']];
const TIME = { pick: 20, all: 45, final: 60 }, ABC = i => 'ABCDEFGHIJ'[i], num = v => String(v).replace('-', '−'), sign = v => (v > 0 ? '+' : '') + num(v), short = u => u.replace(/^https?:\/\//, '').replace(/\/$/, ''), HERE = () => short(new URL('.', location.href).href);
let S = null, D = null, sig = '', clockAt = 0;
/* S: this screen's connection. role: 'host', 'screen' or 'person'. st: the last word of the server. D: the questions */
let file; const load = () => file ||= fetch(`${HOME}board/questions.json${V}`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => { d.by = Object.fromEntries(d.cats.map(c => [c.id, c])); return d; }).catch(e => { file = null; throw e; });
const logo = () => el('a', { class: 'logo', href: HOME }, el('img', { src: `${HOME}assets/logo-light.svg`, width: 250, height: 57, alt: 'Neurountangled, home' }));
const plain = (...k) => { document.body.className = ''; sig = ''; app.replaceChildren(el('div', { class: 'in bar' }, logo()), el('main', { class: 'in vote' }, k)); };
const send = m => { if (!S.sock.send(m)) { low.hidden = false; low.textContent = 'No signal. Try again in a moment.'; } };

/* ---------- the buzzer ----------
   It sounds on the big screen and on the phone that was first. Each team has a tone of its own. A browser stays silent until someone has pressed something on the page */
const TONE = [196, 262, 220, 330, 247, 294, 175, 349], QUIET = 'neurountangled-board-quiet'; let air = null, quiet = !!box(QUIET);
const wakeAir = () => { try { const C = window.AudioContext || window.webkitAudioContext; if (C) air ||= new C(); if (air && air.state !== 'running') air.resume().then(() => { if (S?.st && D) draw(); }, () => { }); } catch { /* no sound here */ } };
const loud = () => S.role === 'screen' || S.role === 'host' && !S.apart;
function buzzer(t) {
  if (!air || air.state !== 'running') return; const at = air.currentTime, out = air.createGain(), low = air.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 2400; low.connect(out); out.connect(air.destination);
  out.gain.setValueAtTime(0, at); out.gain.linearRampToValueAtTime(.3, at + .01); out.gain.setValueAtTime(.3, at + .42); out.gain.linearRampToValueAtTime(0, at + .55);
  for (const [k, type] of [[1, 'square'], [1.01, 'sawtooth'], [2, 'square']]) { const o = air.createOscillator(); o.type = type; o.frequency.value = TONE[t] * k; const g = air.createGain(); g.gain.value = k === 2 ? .15 : .4; o.connect(g); g.connect(low); o.start(at); o.stop(at + .56); }
}
/* a team has just got the turn to answer. After an undo it has it again, without a sound */
const heard = (was, m) => { if (m.step === 'pick' && ['read', 'buzz'].includes(was?.step) && was.n === m.n && was.out.length === m.out.length && (loud() ? !quiet : S.role === 'person' && m.by === m.team && S.buzzed === `${m.n}/${m.out.length}`)) buzzer(m.by); };
for (const e of ['click', 'keydown']) addEventListener(e, wakeAir, true); // not pointerup: a screen that is drawn again before the click would lose it
const sound = () => { const off = quiet || air?.state !== 'running'; return btn(off ? 'Turn the buzzer sound on' : 'Turn the buzzer sound off', () => { quiet = !off; box(QUIET, quiet || null); wakeAir(); draw(); if (off && air) air.resume().then(() => buzzer(0), () => { }); }, 'link', { 'data-k': 'sound' }); };

/* ---------- the connection ---------- */
function join(code, role, extra = {}) {
  S?.sock?.close(); sig = ''; const me = S = { code, role, st: null, apart: !!extra.apart, peek: !!extra.peek };
  me.sock = connect(code, () => role === 'host' ? { t: 'host', key: extra.key } : role === 'screen' ? { t: 'screen' } : { t: 'join', token: extra.token }, {
    link: up => { if (S !== me) return; low.hidden = up; if (!up) low.textContent = 'No signal. Trying again…'; },
    state: async m => {
      if (S !== me) return; const was = me.st; me.st = m; heard(was, m); clockAt = performance.now() - (m.gone || 0); if (was?.step !== m.step || was?.n !== m.n) { me.menu = me.edit = null; if (role === 'host' && D && was && m.n > was.n && m.step !== 'bet' || role === 'host' && D && was?.step === 'bet' && m.step === 'final') saw(); if (role === 'person' && m.step === 'buzz' && !m.out.includes(m.team) && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(80); }
      if (!D) { try { const d = await load(); if (S !== me) return; D = d; } catch { if (S === me) plain(el('h1', { text: 'The questions did not load' }), el('p', { text: 'Check the connection and reload the page.' })); return; } }
      draw(); if (role === 'host') rule();
    },
    ended: () => { if (S !== me) return; S = null; low.hidden = true; if (role === 'host') { box(MINE, null); return begin(true); } plain(el('h1', { text: 'That was it' }), el('p', { text: 'Your instructor closed the game, and everything about it was deleted from the server.' }), el('p', {}, el('a', { class: 'btn', href: HOME, text: 'Practice on your own' }))); },
    error: e => { if (S !== me) return; S = null; low.hidden = true; if (role === 'host' && ['gone', 'key'].includes(e)) { box(MINE, null); return begin(); }
      const X = { gone: ['No game with these letters', 'Check them, or ask your instructor.'], full: ['This game is full', ''], moved: ['You opened this in another window', 'Go on there, or use this window instead.'] }[e] || ['Something went wrong', 'Reload the page to try again.'];
      plain(el('h1', { text: X[0] }), X[1] && el('p', { text: X[1] }), e === 'gone' ? btn('Try again', () => { history.replaceState(null, '', location.pathname); enter(); }) : btn('Use this window', () => location.reload())); }
  }, 'boards'); awake();
}
async function awake() { try { if (S && document.visibilityState === 'visible') await navigator.wakeLock?.request('screen'); } catch { /* the phone saves its battery */ } }
document.addEventListener('visibilitychange', awake);
/* A team has answered on a phone: everyone sees what it chose, and a moment later whether it is right */
function rule() {
  const { st } = S, k = st.step === 'pick' && st.pick != null ? `${st.n}/${st.by}/${st.pick}` : ''; if (S.due === k) return; clearTimeout(S.timer); S.due = k; const me = S;
  if (k) S.timer = setTimeout(() => { if (S === me && me.due === k) { me.due = ''; judge(st.pick); } }, 1400);
}
const judge = o => send({ t: 'judge', n: S.st.n, o, ok: o != null && o === now().a });

/* ---------- drawing: a screen is made again only when something on it changed ---------- */
function draw() {
  const { st, role } = S, mine = role === 'person', apart = role === 'host' && S.apart, view = mine ? { wait: mineWait, board: mineBoard, read: mineAsk, buzz: mineAsk, pick: mineAsk, all: mineAsk, final: mineAsk, bet: mineBet, answer: mineAnswer, over: mineOver } : { wait: lobby, board: st.sum ? sum : squares, read: ask, buzz: ask, pick: ask, all: ask, final: ask, answer: ask, bet: bets, over };
  if (S.at === `${st.step}/${st.n}/${st.sum}` && document.activeElement?.matches?.('.name input')) return void (S.late = true); S.late = false; // a phone would close its keyboard
  const { gone, people, ...rest } = st, next = JSON.stringify([rest, people, S.menu, S.edit, S.plan, S.bet, apart, S.peek, quiet, air?.state]); if (next === sig) return; const at = `${st.step}/${st.n}/${st.sum}`, same = S.at === at, y = scrollY, f = document.activeElement?.dataset?.k, open = same && !!app.querySelector('details[open]'); sig = next; S.at = at;
  document.body.className = `${mine ? '' : 'is-host '}${apart ? 'is-apart ' : ''}is-${st.step} is-${role}`; app.replaceChildren(...[view[st.step]()].flat(Infinity).filter(Boolean)); tick(); fit();
  if (!same) return scrollTo(0, 0); if (open) app.querySelector('details')?.setAttribute('open', ''); scrollTo(0, y); if (f) app.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}
/* a long question gets smaller type, and after the answer its story goes, so that the explanation fits. Pictures come later, so it looks again */
function fit() { const m = app.querySelector('.ask1'); if (!m) return; m.classList.remove('tight', 'brief'); if (innerWidth < 901) return; for (const c of ['tight', ...(S.st.step === 'answer' ? ['brief'] : [])]) if (m.scrollHeight > m.clientHeight + 1) m.classList.add(c); }
addEventListener('resize', () => fit()); app.addEventListener('load', () => fit(), true);
const level = (B = S.st.board) => { const n = l => B.filter(b => D.by[b]?.level === l).length; return n('residents') > n('students') ? 'residents' : 'students'; };
const at = tile => D.by[S.st.board[Math.floor(tile / ROWS)]].q[tile % ROWS][S.st.draw?.[tile] || 0], final = () => D.last[level()][S.st.final || 0], now = () => S.st.tile == null ? final() : at(S.st.tile), cat = () => S.st.tile == null ? final().name : D.by[S.st.board[Math.floor(S.st.tile / ROWS)]].name;
const team = t => S.st.names?.[t] || TEAMS[t][0], Team = t => /^teams?\b/i.test(team(t)) ? team(t) : `Team ${team(t)}`, tint = (e, t) => { e.style.setProperty('--t', TEAMS[t][1]); return e; }, dot = t => tint(el('i', { class: 'dot', text: [...team(t)][0].toUpperCase(), 'aria-hidden': 'true' }), t);
const list = L => L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L.at(-1)}`, got = t => S.st.got.filter(g => g[0] === t).reduce((a, g) => a + g[1], 0);
const tick = () => { const c = app.querySelector('.left'); if (!c || !S?.st) return; const all = TIME[S.st.step]; if (!all) return; const s = Math.max(0, Math.ceil(all - (performance.now() - clockAt) / 1000)); c.textContent = s || 'Time is up'; c.classList.toggle('up', !s); };
setInterval(tick, 250);

/* a team's own name. The names of the page are parts of the brain */
function naming(t, done) {
  const { st } = S, i = el('input', { type: 'text', maxlength: 16, autocomplete: 'off', value: st.names?.[t] || '', placeholder: TEAMS[t][0], 'aria-label': `A name for ${Team(t)}`, enterkeyhint: 'done' }), out = el('p', { role: 'status', class: 'soft' });
  const save = v => { const n = v.trim().toLowerCase(); if (n && st.scores.some((_, x) => x !== t && team(x).toLowerCase() === n)) { out.textContent = 'Another team has this name.'; return; } i.blur(); send({ t: 'name', team: t, name: v }); done?.(); };
  i.onblur = () => setTimeout(() => { if (S?.late) draw(); }, 300); // after the click on the button
  return el('form', { class: 'name', onsubmit: e => { e.preventDefault(); save(i.value); } }, i, el('button', { class: 'btn', text: 'Save' }), st.names?.[t] && btn(`Use ${TEAMS[t][0]}`, () => save(''), 'link'), out);
}

/* ---------- a phone ---------- */
const phone = (...k) => el('main', { class: 'phone' }, k), top = (h, t) => tint(el('header', {}, el('h1', { text: h }), t && el('p', { text: t })), S.st.team), points = () => `${num(S.st.scores[S.st.team])} points`;
function mineWait() {
  const { st } = S; return phone(top(`${Team(st.team)}`, st.sizes[st.team] > 1 ? `${st.sizes[st.team]} phones` : 'Only your phone so far'), el('p', { class: 'big', text: st.mode === 'buzz' ? 'Be the first to buzz, then answer for your team.' : 'Every team answers every question. Agree on one answer.' }), el('p', { class: 'soft', text: 'Questions are worth 100 to 500 points. Harder ones are worth more.' }),
    el('section', {}, el('h2', { text: 'Name your team' }), naming(st.team), st.sizes[st.team] > 1 && el('p', { class: 'soft', text: 'Everyone in your team shares this name.' })),
    el('section', {}, el('h2', { text: 'Sitting with another team?' }), el('div', { class: 'teams' }, st.sizes.map((n, t) => { const e = tint(btn('', () => send({ t: 'team', team: t }), 'pick', { 'aria-pressed': String(t === st.team), 'data-k': 't' + t }), t); e.append(el('b', { text: team(t) }), el('span', { text: plural(n, 'phone') })); return e; }))));
}
const mineBoard = () => { const { st } = S, me = st.turn === st.team; return phone(top(`${Team(st.team)}`, points()), el('p', { class: 'big', text: me ? 'Your team picks the next square. Say the category and the points out loud.' : `${Team(st.turn)} picks the next square.` })); };
const choices = (q, o) => el('div', { class: 'choices' }, q.o.map((t, i) => { const no = S.st.no.includes(i), b = btn('', () => o.tap(i), 'choice', { 'aria-pressed': String(o.on === i), disabled: no || o.off, 'data-k': 'o' + i }); if (no) b.classList.add('no'); b.append(el('b', { text: ABC(i) }), el('span', { text: t })); return b; }));
const tale = q => q.s && el('p', { class: 'soft', text: q.s });
function mineAsk() {
  const { st } = S, q = now(), n = st.n, me = `${Team(st.team)}`, said = t => el('p', { class: 'said', role: 'status', text: t });
  if (st.step === 'pick') { if (st.by !== st.team) return phone(top(me, points()), el('p', { class: 'big', text: `${Team(st.by)} was first.` }), el('p', { class: 'soft', text: st.out.includes(st.team) ? 'Your team has had its try.' : 'Stay ready. If they are wrong, the buzzers open again.' }));
    return phone(top('You were first', `For ${st.worth} points`), tale(q), el('p', { class: 'q', text: q.q }), choices(q, { on: st.pick, off: st.pick != null, tap: o => send({ t: 'pick', n, o }) }), said(st.pick == null ? 'Agree with your team. The first tap counts.' : 'Look at the big screen.'), st.pick == null && el('p', { class: 'left', role: 'timer' })); }
  if (st.step === 'all' || st.step === 'final') { if (st.step === 'final' && st.bet == null) return phone(top(me, points()), el('p', { class: 'big', text: 'Your team did not bet, so it sits this one out.' }));
    return phone(top(me, st.step === 'final' ? `Your bet: ${st.bet}` : `For ${st.worth} points`), tale(q), el('p', { class: 'q', text: q.q }), choices(q, { on: st.mine, tap: o => send({ t: 'pick', n, o }) }), said(st.mine == null ? 'One answer for the whole team.' : 'Your team’s answer is in. You can still change it.'), el('p', { class: 'left', role: 'timer' })); }
  const out = st.out.includes(st.team), open = st.step === 'buzz' && !out, press = () => { if (S.buzzed === st.n + '/' + st.out.length) return; S.buzzed = st.n + '/' + st.out.length; send({ t: 'buzz', n }); }, b = btn(out ? 'You had your try' : open ? 'Buzz' : 'Wait', press, 'buzz', { disabled: !open, 'data-k': 'buzz' }); b.onpointerdown = open ? press : null;
  return phone(top(me, points()), tint(b, st.team), said(out ? 'The other teams can still answer.' : open ? 'First team to press answers.' : 'Read the question on the big screen. The buzzers are still closed.'));
}
function mineBet() {
  const { st } = S, most = st.most, v = Math.min(most, S.bet ?? st.bet ?? Math.round(most / 200) * 100), set = x => { S.bet = Math.max(0, Math.min(most, x)); draw(); }, sent = st.bet != null && st.bet === v;
  return phone(top(`${Team(st.team)}`, points()), el('h2', { text: `Last question: ${cat()}` }), el('p', { class: 'soft', text: `If you are right you win your bet. If you are wrong you lose it. You can bet up to ${most}.` }),
    el('div', { class: 'bet' }, btn('−', () => set(Math.ceil(v / 100) * 100 - 100), 'step', { 'aria-label': '100 less', disabled: v <= 0, 'data-k': 'less' }), el('output', { text: v }), btn('+', () => set(Math.floor(v / 100) * 100 + 100), 'step', { 'aria-label': '100 more', disabled: v >= most, 'data-k': 'more' })),
    el('div', { class: 'half' }, btn('Nothing', () => set(0), 'btn line', { 'data-k': 'b0' }), btn('Half', () => set(Math.round(most / 200) * 100), 'btn line', { 'data-k': 'b1' }), btn('Everything', () => set(most), 'btn line', { 'data-k': 'b2' })), btn(sent ? 'Your bet is in' : `Bet ${v}`, () => { send({ t: 'bet', n: st.n, v }); }, 'btn', { disabled: sent, 'data-k': 'bet' }), el('p', { class: 'said', role: 'status', text: st.bet == null ? 'One bet for the whole team.' : `Your team bets ${st.bet}. You can change it until the question comes.` }));
}
function mineAnswer() {
  const { st } = S, q = now(), g = got(st.team), tried = st.out.includes(st.team) || st.mine != null || g > 0;
  return phone(top(g ? sign(g) : tried ? 'Not this time' : `${Team(st.team)}`, points()), el('p', { class: 'soft', text: q.q }), el('p', { class: 'big', text: `${q.o[q.a]} ✓` }), el('p', { text: q.e }), more([q]));
}
const more = L => { const s = [...new Set(L.map(q => q.sim || q.id.split('/')[0]).filter(s => s !== 'class'))]; return s.length > 0 && el('section', {}, el('h2', { text: 'Practice more' }), el('ul', { class: 'more' }, s.slice(0, 4).map(s => el('li', {}, el('a', { href: `${HOME}simulators/${s}/`, target: '_blank', rel: 'noopener', text: D.sims[s] }))))); };
const missed = () => Object.entries(S.st.done).filter(([, v]) => v === -1).map(([t]) => at(+t));
function mineOver() { const { st } = S, me = st.scores[st.team], best = Math.max(...st.scores), n = st.scores.filter(v => v === best).length; return phone(top(me === best ? n > 1 ? 'Your team shares first place' : 'Your team won' : `Place ${st.scores.filter(v => v > me).length + 1} of ${st.teams}`, points()), more([...missed(), ...S.st.board.map((_, c) => at(c * ROWS + 4))])); }

/* ---------- the big screen, and the instructor's controls ---------- */
const lead = () => S.role === 'host', joinUrl = c => new URL(`#${c}`, location.href).href, act = (t, m, cls, k, more) => btn(t, () => send(m), cls, { 'data-k': k, ...more }), LINE = 'btn line', GO = 'btn go';
const foot = (...k) => el('footer', {}, el('p', { class: 'code' }, HERE(), ' ', el('b', { text: S.code })), loud() && ['wait', 'board'].includes(S.st.step) && !(lead() && S.st.step === 'wait') && sound(), lead() && el('div', { class: 'go' }, S.st.back && act('Undo', { t: 'undo' }, LINE, 'undo'), k.flat()));
const count = () => S.st.ready.filter(t => t < S.st.teams).length;
/* the teams with their points. The instructor can press one, to change its points or to let it answer */
function strip() {
  const { st } = S, ask = ['read', 'buzz', 'pick'].includes(st.step), show = t => st.step === 'answer' && got(t) ? sign(got(t)) : st.step === 'pick' && st.by === t ? 'Answers' : ask && st.out.includes(t) ? 'Had a try' : ['all', 'final'].includes(st.step) ? st.ready.includes(t) ? 'Ready' : 'Thinking' : st.step === 'bet' ? st.ready.includes(t) ? 'Has bet' : 'Thinking' : st.step === 'board' && st.turn === t ? 'Picks' : '';
  const row = el('ul', { class: 'strip' }, st.scores.map((v, t) => { const on = st.step === 'pick' ? st.by === t : st.step === 'board' ? st.turn === t : ['all', 'final', 'bet'].includes(st.step) ? st.ready.includes(t) : got(t) > 0, k = [el('b', { text: team(t) }), el('strong', { text: num(v) }), el('span', { text: show(t) })]; let e; if (lead()) { e = btn('', () => { S.menu = S.menu === t ? null : t; S.edit = null; draw(); }, '', { 'aria-expanded': String(S.menu === t), 'data-k': 'm' + t }); e.append(...k); } else e = el('div', {}, k); return tint(el('li', { class: `${on ? 'on' : ''}${ask && st.out.includes(t) ? ' out' : ''}` }, e), t); }));
  if (!lead() || S.menu == null || S.menu >= st.teams) return row; const t = S.menu, fix = by => act(sign(by), { t: 'fix', team: t, by }, LINE, 'f' + by);
  return [tint(el('div', { class: 'menu', role: 'group', 'aria-label': `${Team(t)}` }, el('b', { text: `${Team(t)}` }), fix(-100), fix(100), ask && !st.out.includes(t) && st.by !== t && act('Let them answer', { t: 'give', team: t }, LINE, 'give'), st.step === 'board' && st.turn !== t && act('It is their turn', { t: 'turn', team: t }, LINE, 'turn'), S.edit === t ? naming(t, () => { S.edit = null; draw(); }) : btn('Change the name', () => { S.edit = t; draw(); app.querySelector('.name input')?.focus(); }, LINE, { 'data-k': 'rename' }), btn('Close', () => { S.menu = null; draw(); }, 'link', { 'data-k': 'shut' })), t), row];
}
const SETS = l => D.cats.filter(c => c.level === l).map(c => c.id), plan = () => S.plan ||= (box(MINE)?.plan || []).filter(b => D.by[b]).length > 1 ? box(MINE).plan.filter(b => D.by[b]) : SETS('students');
const setPlan = p => { S.plan = p; const m = box(MINE); if (m) box(MINE, { ...m, plan: p }); draw(); }, setApart = on => { S.apart = on; const m = box(MINE); if (m) box(MINE, { ...m, apart: on }); draw(); }, setPeek = on => { S.peek = on; const m = box(MINE); if (m) box(MINE, { ...m, peek: on }); draw(); };
const seg = (label, L) => el('div', { class: 'opt' }, el('span', { text: label }), el('div', { class: 'seg', role: 'group', 'aria-label': label }, L.map(([t, on, go], i) => btn(t, go, '', { 'aria-pressed': String(!!on), 'data-k': label + i })))), tickbox = (t, on, go, off) => el('label', { class: off ? 'off' : '' }, el('input', { type: 'checkbox', checked: on, disabled: off, 'data-k': t, onchange: go }), el('span', { text: t }));
function setup() {
  const { st } = S, P = plan(), is = l => SETS(l).join() === P.join();
  return el('div', { class: 'setup' }, el('div', { class: 'opt num' }, el('span', { text: 'Teams' }), act('−', { t: 'set', teams: st.teams - 1 }, 'step', 'less', { disabled: st.teams < 3, 'aria-label': 'Fewer teams' }), el('b', { text: st.teams }), act('+', { t: 'set', teams: st.teams + 1 }, 'step', 'more', { disabled: st.teams > 7, 'aria-label': 'More teams' })),
    seg('Questions', [['Students', is('students'), () => setPlan(SETS('students'))], ['Residents', is('residents'), () => setPlan(SETS('residents'))]]),
    seg('Answering', [['First to buzz', st.mode === 'buzz', () => send({ t: 'set', mode: 'buzz' })], ['Every team', st.mode === 'all', () => send({ t: 'set', mode: 'all' })]]),
    el('details', {}, el('summary', { text: 'More settings' }), el('div', { class: 'choose' }, tickbox('A wrong answer loses points', st.cost && st.mode === 'buzz', () => send({ t: 'set', cost: !st.cost }), st.mode === 'all'), tickbox('One hidden square counts double', st.double, () => send({ t: 'set', double: !st.double })), !S.apart && tickbox('The buzzers make a sound', !quiet, () => { quiet = !quiet; box(QUIET, quiet || null); draw(); if (!quiet) buzzer(0); }), tickbox('Show the big screen on another device', S.apart, () => setApart(!S.apart))),
      el('h3', { text: `Categories, ${P.length} of 6 at most` }), el('div', { class: 'choose' }, D.cats.map(c => { const on = P.includes(c.id); return tickbox(c.name, on, () => { const L = on ? P.filter(b => b !== c.id) : [...P, c.id]; if (L.length > 1 && L.length < 7) setPlan(L); else { sig = ''; draw(); } }, !on && P.length > 5); }))));
}
/* one question for each square. Those that this device has shown least come first, so the next game has other questions */
const starts = P => { const r = deal(P.map(b => D.by[b]), D.last[level(P)], box(SEEN) || {}); send({ t: 'start', board: P, draw: r.draw, final: r.last }); };
const saw = () => { const s = box(SEEN) || {}, { id } = now(); s[id] = (s[id] || 0) + 1; box(SEEN, s); };
/* where the big screen is, when it is not this device */
const other = () => { const u = joinUrl('screen-' + S.code); return el('div', { class: 'other' }, el('p', {}, 'Big screen: open ', el('b', { text: HERE() }), ' on it, enter ', el('b', { text: S.code }), ' and choose “Use this as the big screen”.'), el('div', { class: 'row' }, el('a', { class: 'btn line', href: u, target: '_blank', rel: 'noopener', text: 'Open it in a new window' }), btn('Copy the link', e => copy(u, e.currentTarget), LINE)), el('p', { class: 'soft', text: 'This page can show you the answers before the teams have them, so keep it off the big screen.' })); };
function lobby() {
  const { st } = S, P = lead() && plan(), apart = lead() && S.apart;
  return [el('main', { class: 'lobby' }, !apart && el('div', {}, qr(joinUrl(S.code), 'QR code to join')), el('div', {}, el('h1', { text: 'Brain Board' }), apart ? other() : [el('p', { class: 'where' }, 'Scan this with your phone, or go to ', el('b', { text: HERE() }), ' and type'), el('p', { class: 'letters', text: S.code })],
    el('ul', { class: 'team' }, st.sizes.map((n, t) => { const k = [el('b', { text: team(t) }), el('span', { text: plural(n, 'phone') })]; let e = k; if (lead()) { e = btn('', () => { S.edit = S.edit === t ? null : t; draw(); if (S.edit === t) app.querySelector('.name input')?.focus(); }, '', { 'aria-expanded': String(S.edit === t), 'aria-label': `${Team(t)}, ${plural(n, 'phone')}. Change the name`, 'data-k': 'e' + t }); e.append(...k); } return tint(el('li', { class: n ? '' : 'free' }, e), t); })), lead() && S.edit != null && S.edit < st.teams && naming(S.edit, () => { S.edit = null; draw(); }), lead() && setup())),
    foot(lead() && [el('span', { class: 'soft', text: `${P.length * ROWS} questions. You can stop at any time` }), btn('Start', () => starts(P), GO, { 'data-k': 'next' })])];
}
function squares() {
  const { st } = S, left = st.board.length * ROWS - Object.keys(st.done).length;
  return [el('main', { class: 'boards' }, el('div', { class: 'grid', style: `--n:${st.board.length}` }, st.board.map((b, c) => el('section', { 'aria-label': D.by[b].name }, el('h2', { text: D.by[b].name }), Array.from({ length: ROWS }, (_, r) => { const i = c * ROWS + r, v = (r + 1) * 100, d = st.done[i]; if (d != null) return el('div', { class: 'sq gone' }, d >= 0 && dot(d), el('span', { class: 'hid', text: d >= 0 ? `Won by team ${team(d)}` : 'Played' })); return lead() ? act(v, { t: 'open', tile: i }, 'sq', 'q' + i, { 'aria-label': `${D.by[b].name}, ${v}` }) : el('div', { class: 'sq', text: v }); }))))),
    strip(), foot(act('Finish', { t: 'over' }, LINE, 'over'), act('Show the scores', { t: 'sum', on: true }, LINE, 'sum'), act('Last question', { t: 'bet' }, left ? LINE : GO, left ? 'last' : 'next'))];
}
/* the question with its answers. In the instructor's own view the right one can be marked from the start, once the instructor asks for it */
function ask() {
  const { st } = S, q = now(), done = st.step === 'answer', apart = lead() && S.apart && S.peek, tap = lead() && st.step === 'pick' && st.pick == null, win = st.scores.map((_, t) => t).filter(t => got(t) > 0);
  const say = done ? win.length ? `${win.length > 1 ? 'Teams' : 'Team'} ${list(win.map(team))} ${win.length > 1 ? 'have' : 'has'} it` : st.last ? 'No team had it' : 'Nobody had it' : st.step === 'read' ? 'The buzzers are closed' : st.step === 'buzz' ? st.out.length >= st.teams ? 'Every team has had its try' : st.out.length ? `Not right. ${st.teams - st.out.length > 1 ? 'The other teams can buzz' : `${Team(st.scores.findIndex((_, t) => !st.out.includes(t)))} can buzz`}` : 'Buzz now' : st.step === 'pick' ? st.pick != null ? `${Team(st.by)} says ${ABC(st.pick)}` : `${Team(st.by)} answers` : `${count()} of ${st.teams} teams ready`;
  const opts = el('ol', { class: 'answers' + (q.o.every(o => o.length < 4) ? ' tiny' : '') }, q.o.map((o, i) => { const by = done && Object.entries(st.picks || {}).filter(([, v]) => v === i).map(([t]) => dot(+t)), cls = `${(done || apart) && i === q.a ? 'right' : done ? 'pale' : ''}${st.no.includes(i) && !(done && i === q.a) ? ' no' : ''}${!done && st.pick === i ? ' said' : ''}`, k = [el('b', { text: ABC(i) }), el('span', { text: o + ((done || apart) && i === q.a ? ' ✓' : '') }), by?.length > 0 && el('em', {}, by)]; if (tap && !st.no.includes(i)) { const b = btn('', () => judge(i), '', { 'data-k': 'o' + i }); b.append(...k.filter(Boolean)); return el('li', { class: cls }, b); } return el('li', { class: cls }, el('div', {}, k)); }));
  const pics = q.p && el('div', { class: `pictures n${q.p.length}` }, q.p.map(([f, t]) => el('figure', {}, el('img', { src: HOME + f, alt: t }), el('figcaption', { text: t }))), credit(q.k));
  const bys = done && st.last && st.scores.some((_, t) => st.bets[t] != null) && el('p', { class: 'soft bids', text: 'Bets: ' + st.scores.map((_, t) => st.bets[t] != null && `${team(t)} ${st.bets[t]}`).filter(Boolean).join(', ') });
  const who = st.step === 'pick' ? st.by : win.length === 1 && done ? win[0] : null, call = el('p', { class: 'call' + (st.step === 'buzz' && st.out.length < st.teams ? ' hot' : ''), role: 'status', text: say }); if (who != null) { call.classList.add('team1'); tint(call, who); }
  const right = { t: 'answer', right: q.a }, skip = act('Skip it', { t: 'skip' }, LINE, 'skip'), go = { read: () => [skip, act('Open the buzzers', { t: 'buzzers' }, GO, 'next')], buzz: () => [skip, act(st.out.length < st.teams ? 'Nobody knows, show the answer' : 'Show the answer', right, GO, 'next')], pick: () => [el('span', { class: 'soft', text: 'Or press the answer they say' }), btn('Wrong or no answer', () => judge(null), LINE, { 'data-k': 'no', disabled: st.pick != null })], all: () => [skip, act('Show the answer', right, GO, 'next')], final: () => act('Show the answer', right, GO, 'next'), answer: () => st.last ? act('Show the final scores', { t: 'over' }, GO, 'next') : [q.c != null && el('a', { class: 'btn line', href: `${HOME}simulators/${q.id.split('/')[0]}/?open=${encodeURIComponent(q.c)}`, target: '_blank', rel: 'noopener', text: 'Open the case' }), act('Back to the board', { t: 'back' }, GO, 'next')] }[st.step];
  return [el('main', { class: `ask1${pics ? ' pics1' : ''}` }, el('div', { class: 'head' }, el('p', { class: 'kick' }, cat(), !st.last && el('b', { text: st.worth }), st.twice && el('i', { text: 'Double points' })), call, TIME[st.step] && el('p', { class: 'left', role: 'timer' })), pics, el('div', { class: 'body' }, q.s && el('p', { class: 'story', text: q.s }), el('h1', { text: q.q }), opts, (done || apart) && el('p', { class: 'why', text: q.e }), bys)), strip(), foot(lead() && S.apart && !done && btn(S.peek ? 'Hide the answers from me' : 'Show me the answers', () => setPeek(!S.peek), LINE, { 'data-k': 'peek' }), go())];
}
const bets = () => [el('main', { class: 'end' }, el('p', { class: 'kick', text: 'Last question' }), el('h1', { text: cat() }), el('p', { class: 'big', text: 'Each team bets some of its points on this category. Then you see the question.' }), el('p', { class: 'soft', text: 'A team with fewer than 500 points can still bet up to 500.' })), strip(), foot(act('Show the question', { t: 'final' }, GO, 'next', { disabled: !count() }))];
const ranks = () => { const { st } = S, L = st.scores.map((n, t) => ({ n, t })).sort((a, b) => b.n - a.n || a.t - b.t), best = Math.max(1, L[0].n); return el('ol', { class: 'final big', style: `--nw:${Math.max(6, Math.min(10.5, .68 * Math.max(...L.map(x => team(x.t).length))))}em` }, L.map(x => { const e = tint(el('li', {}, el('b', { text: team(x.t) }), el('i'), el('strong', { text: num(x.n) })), x.t); e.style.setProperty('--w', `${Math.max(0, x.n / best * 100)}%`); return e; })); };
const sum = () => [el('main', { class: 'end' }, el('h1', { text: 'Scores so far' }), ranks()), foot(act('Back to the board', { t: 'sum', on: false }, GO, 'next'))];
function over() {
  const { st } = S, best = Math.max(...st.scores), W = st.scores.map((v, t) => v === best ? t : -1).filter(t => t >= 0), M = missed();
  return [el('main', { class: 'end' }, el('h1', { text: !st.log && st.scores.every(v => !v) ? 'No points this time' : W.length > 1 ? `Teams ${list(W.map(team))} share first place` : `${Team(W[0])} won` }), ranks(), M.length > 0 && el('details', { class: 'again' }, el('summary', { text: `${plural(M.length, 'question')} that nobody knew` }), el('ul', {}, M.map(q => el('li', {}, q.q, ' ', el('b', { text: q.o[q.a] })))))), foot(act('Play again', { t: 'again' }, LINE, 'again'), act('Close it for everyone', { t: 'end' }, GO, 'end'))];
}
/* the space bar, or the button of a presenter, does what the bright button does */
addEventListener('keydown', e => { if (!S?.st || !lead() || e.repeat || ![' ', 'PageDown'].includes(e.key) || e.target.closest?.('button,input,summary,a')) return; const b = app.querySelector('[data-k=next]'); if (b && S.st.step !== 'wait' && !b.disabled) { e.preventDefault(); b.click(); } });

/* ---------- the way in ---------- */
async function begin(closed) {
  history.replaceState(null, '', '#new'); const old = box(MINE); if (old?.code) return join(old.code, 'host', old);
  if (closed) return plain(el('h1', { text: 'Closed' }), el('p', { text: 'Everything about it was deleted from the server.' }), el('p', {}, btn('Start a new one', () => begin()), ' ', el('a', { class: 'btn line', href: `${HOME}teach/`, text: 'For instructors' })));
  plain(el('h1', { text: 'Brain Board' }), el('p', { role: 'status', text: 'Opening…' })); const key = newKey();
  try { const { code } = await create(key, 'boards'), m = { key, code, apart: innerWidth < 700 }; box(MINE, m); join(code, 'host', m); } catch (e) { plain(el('h1', { text: 'The server is not answering' }), el('p', { text: e.message === 'slow' ? 'Too many were started from your network. Wait a minute.' : 'Try again in a minute.' }), btn('Try again', () => begin())); }
}
function enter(bad) {
  const i = el('input', { id: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', class: 'letters' }), out = el('p', { role: 'status', text: bad || '' }), go = pre => { const c = i.value.trim().toUpperCase(); if (CODE.test(c)) location.hash = pre + c; else out.textContent = 'The code has five letters.'; };
  plain(el('h1', { text: 'Join the game' }), el('form', { onsubmit: e => { e.preventDefault(); go(''); } }, el('label', { class: 'field', for: 'code', text: 'The five letters from your instructor' }), i, el('button', { class: 'btn' }, 'Join'), out, btn('Use this as the big screen', () => go('screen-'), 'link'))); i.focus();
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1)), c = h.replace(/^screen-/i, '').toUpperCase(); if (h === 'new') return begin();
  if (CODE.test(c)) { if (/^screen-/i.test(h)) return join(c, 'screen'); let t = box(ME)?.token; if (!t) { t = newKey(); box(ME, { token: t }); } return join(c, 'person', { token: t }); } enter(h && 'That link is not complete.');
}
addEventListener('hashchange', route); route();
