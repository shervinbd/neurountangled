/* The group activities of a class on one page: the big screen that the instructor leads, and the phones.
   Localize it: each team puts one mark on a brain. Read the scan together: everyone taps the same picture.
   Spot the error: everyone marks three lines of a document. Its screens are in text.js, and its documents in simulators/spot-the-error/cases.js.
   The server keeps the marks and which step it is. The patients, the scans and the answers are in group/place.json and group/scans.json. */
import { connect, create } from 'live';
import { el as el1, btn, qr, newKey, plural } from 'board';
import { unpack, grade, right, count, empty, near, WORDS } from 'score';
import { textViews } from 'group-text';
const el = (t, p, ...k) => el1(t, p, ...k.flat(Infinity));
const app = document.getElementById('app'), low = document.getElementById('link'), HOME = new URL('../', location.href).href, V = new URL(import.meta.url).search, CODE = /^[BCDFGHJKLMNPQRSTVWXZ]{5}$/;
const box = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window: it lasts as long as this page */ } return null; };
const MINE = 'neurountangled-group', ME = 'neurountangled-group-me', COLORS = ['#ffb81f', '#6cc5ff', '#ff8fb8', '#5fd6a6', '#ff8a5c', '#dfe67a', '#c9a6ff', '#fff1dc'], pic = f => `${HOME}group/pics/${f}.webp${V}`, low1 = t => t[0].toLowerCase() + t.slice(1);
const KIND = {
  place: { name: 'Localize it', wait: 'Your team examines a patient and marks the stroke on the brain.', one: 'patient', file: 'place.json' },
  scan: { name: 'Read the scan together', wait: 'You will see a scan. Tap what is wrong with it.', one: 'scan', file: 'scans.json' },
  text: { name: 'Spot the error', wait: 'You will see a note, an order set or a scan report. Three lines are wrong. Find them.', one: 'document' }
};
/* the sets to choose from. The order is the order in class */
const SETS = {
  place: [['Students', ['mcsL', 'pcaL', 'picaR', 'acaR']], ['Residents', ['handL', 'medlatL', 'thlatR', 'aicaL', 'midL']]],
  scan: [['Students', ['ct-k', 'cta-m', 'ct-p', 'blood-c1', 'mra-336']], ['Residents', ['ct-l', 'dsa-w', 'mra-151', 'ivh-c13', 'cta-o', 'mra-408']]],
  text: [['Students', ['woke-up', 'bleed', 'normal']], ['Residents', ['lysis', 'warfarin', 'dark', 'going-home']]]
};
const ISLES = ['ISLES’24', 'https://doi.org/10.5281/zenodo.17652035', 'CC BY-NC-SA 4.0', 'by-nc-sa/4.0'];
const ASK = {
  ct: { type: 'Head CT', q: 'Tap the early stroke, if there is one', none: 'I see no early stroke', by: ISLES },
  cta: { type: 'CT angiogram', q: 'Tap where the artery is blocked', none: 'I see no blockage', by: ISLES },
  dsa: { type: 'Angiogram', q: 'Tap where the contrast stops', none: 'I see no blockage', by: ['AmTICIS', 'https://doi.org/10.5281/zenodo.17790966', 'CC BY-NC-ND 4.0', 'by-nc-nd/4.0'] },
  blood: { type: 'Head CT', q: 'Tap the blood, if there is any', none: 'I see no blood', by: ['PHE-SICH-CT-IDS', 'https://doi.org/10.6084/m9.figshare.23957937.v4', 'CC BY 4.0', 'by/4.0'] },
  ivh: { type: 'Head CT', q: 'This patient has a bleed in the pons. Tap blood in a ventricle, if there is any', none: 'I see none in a ventricle', by: ISLES },
  mra: { type: 'MR angiogram', q: 'Tap the aneurysm, if there is one', none: 'I see no aneurysm', by: ['Lausanne TOF-MRA', 'https://doi.org/10.18112/openneuro.ds003949.v1.0.0', 'CC0', ''] }
};
let S = null, D = null, sig = '', clockAt = 0;
/* S: this screen's connection. role: 'host' or 'person'. st: the last word of the server. D: the patients or scans of this activity */
const files = {}, load = kind => files[kind] ||= kind === 'text' ? import('error-cases').then(m => ({ kind, L: m.CASES, all: Object.fromEntries(m.CASES.map(c => [c.id, c])) })).catch(e => { delete files[kind]; throw e; }) : fetch(`${HOME}group/${KIND[kind].file}${V}`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(async d => kind === 'scan' ? { kind, all: Object.fromEntries(d.map(s => [s.id, s])), L: d } : { kind, ...d, L: d.cases, all: Object.fromEntries(await Promise.all(d.cases.map(async c => [c.id, { ...c, cells: await unpack(c.grid) }]))) }).catch(e => { delete files[kind]; throw e; });
const logo = () => el('a', { class: 'logo', href: HOME }, el('img', { src: `${HOME}assets/logo-light.svg`, width: 250, height: 57, alt: 'Neurountangled, home' }));
const plain = (...k) => { document.body.className = ''; sig = ''; app.replaceChildren(el('div', { class: 'in bar' }, logo()), el('main', { class: 'in vote' }, k)); };
const send = m => { if (!S.sock.send(m)) { low.hidden = false; low.textContent = 'No signal. Try again in a moment.'; } };

/* ---------- the connection ---------- */
function join(code, role, extra) {
  S?.sock?.close(); sig = ''; const me = S = { code, role, st: null };
  me.sock = connect(code, () => role === 'host' ? { t: 'host', key: extra.key } : { t: 'join', token: extra.token }, {
    link: up => { if (S !== me) return; low.hidden = up; if (!up) low.textContent = 'No signal. Trying again…'; },
    state: async m => {
      if (S !== me) return; if (role === 'host' && !me.st && m.step === 'wait' && m.kind !== extra.kind) { // ask once, then every 10 seconds: a server that does not know the activity yet answers with the old one
        if (me.wait) return; if (me.asked) plain(el('h1', { text: 'Almost ready' }), el('p', { text: 'The server is being updated. This page keeps trying by itself.' }));
        const ask = () => me.sock.send({ t: 'set', kind: extra.kind }); if (!me.asked) { me.asked = true; ask(); } else me.wait = setTimeout(() => { me.wait = 0; if (S === me && !me.st) ask(); }, 10000); return; }
      const was = me.st; me.st = m; clockAt = performance.now() - (m.gone || 0); if (was?.n !== m.n) me.z = null;
      if (D?.kind !== m.kind) { try { const d = await load(m.kind); if (S !== me) return; D = d; } catch { if (S === me) plain(el('h1', { text: 'The pictures did not load' }), el('p', { text: 'Check the connection and reload the page.' })); return; } }
      draw();
    },
    ended: () => { if (S !== me) return; S = null; low.hidden = true; if (role === 'host') { box(MINE, null); return begin(extra.kind, true); } plain(el('h1', { text: 'That was it' }), el('p', { text: 'Your instructor closed the activity, and everything about it was deleted from the server.' }), el('p', {}, el('a', { class: 'btn', href: HOME, text: 'Practice on your own' }))); },
    error: e => { if (S !== me) return; S = null; low.hidden = true; if (role === 'host' && ['gone', 'key'].includes(e)) { box(MINE, null); return begin(extra.kind); }
      const X = { gone: ['No class with these letters', 'Check them, or ask your instructor.'], full: ['This class is full', ''], moved: ['You opened this in another window', 'Go on there, or use this window instead.'] }[e] || ['Something went wrong', 'Reload the page to try again.'];
      plain(el('h1', { text: X[0] }), X[1] && el('p', { text: X[1] }), e === 'gone' ? btn('Try again', () => enter()) : btn('Use this window', () => location.reload())); }
  }, 'groups'); awake();
}
async function awake() { try { if (S && document.visibilityState === 'visible') await navigator.wakeLock?.request('screen'); } catch { /* the phone saves its battery */ } }
document.addEventListener('visibilitychange', awake);

/* ---------- drawing: a screen is made again only when something on it changed ---------- */
function draw() {
  const { st, role } = S, T = st.kind === 'text' && textViews({ S, D, el, btn, send, draw, foot, top, phone, kick, step2, end: hostEnd, more, HOME, V, plural }), view = T ? { wait: role === 'host' ? hostWait : mineWait, ...T[role] } : role === 'host' ? { wait: hostWait, ask: hostAsk, marks: hostShow, answer: hostShow, over: hostOver } : { wait: mineWait, ask: mineAsk, marks: mineShow, answer: mineShow, over: mineOver }, [k, make, after] = view[st.step]();
  const next = JSON.stringify([role, st.kind, st.step, st.n, k]), same = sig && JSON.stringify(JSON.parse(sig).slice(0, 4)) === JSON.stringify(JSON.parse(next).slice(0, 4)); if (next !== sig) { const y = scrollY, f = document.activeElement?.dataset?.k, open = [...app.querySelectorAll('details[open]')].length; sig = next; document.body.className = `is-${role} is-${st.step} k-${st.kind}`; app.replaceChildren(...[make()].flat().filter(Boolean)); if (same) { if (open) app.querySelector('details')?.setAttribute('open', ''); scrollTo(0, y); if (f) app.querySelector(`[data-k="${CSS.escape(f)}"]`)?.focus({ preventScroll: true }); } else scrollTo(0, 0); }
  after?.();
}
const redraw = () => { sig = sig && JSON.stringify([...JSON.parse(sig).slice(0, 4), 'again']); draw(); }; // the same screen, so an open list stays open
const now = () => D.all[S.st.q], round = () => S.st.rounds?.at(-1);
const teamName = t => `Team ${t + 1}`, dot = t => { const e = el('i', { class: 'dot', text: String(t + 1), 'aria-hidden': 'true' }); e.style.setProperty('--t', COLORS[t]); return e; }, tint = (e, t) => { e.style.setProperty('--t', COLORS[t]); return e; };
const signs = c => el('ul', { class: 'signs' }, c.signs.map(t => el('li', { text: t })));
const credit = a => el('p', { class: 'credit' }, 'Scan: ', el('a', { href: a[1], target: '_blank', rel: 'noopener', text: a[0] }), ', ', a[3] ? el('a', { href: `https://creativecommons.org/licenses/${a[3]}/`, target: '_blank', rel: 'noopener', text: a[2] }) : a[2]);

/* ---------- the brain in slices. k: slice. Left and right are as on a real scan ---------- */
const NS = 'http://www.w3.org/2000/svg', shape = (t, p) => { const e = document.createElementNS(NS, t); for (const k in p) e.setAttribute(k, p[k]); return e; }, poly = P => shape('polygon', { points: P.map(q => q.join(',')).join(' ') });
const toMm = (x, y, k) => [D.x[1] - x * (D.x[1] - D.x[0]), D.y[1] - y * (D.y[1] - D.y[0]), D.z[k]], toPic = at => [(D.x[1] - at[0]) / (D.x[1] - D.x[0]) * 100, (D.y[1] - at[1]) / (D.y[1] - D.y[0]) * 100], level = z => D.z.reduce((b, v, i) => Math.abs(v - z) < Math.abs(D.z[b] - z) ? i : b, 0);
function slice(k, { area, pins = [], tap } = {}) {
  const rows = Math.ceil(D.z.length / D.cols), im = el('div', { class: 'im' }), s = el(tap ? 'button' : 'div', { class: 'slice', ...(tap ? { type: 'button', 'data-k': 'slice', 'aria-label': 'Slice of the brain. Tap where the stroke is.' } : { role: 'img', 'aria-label': 'Slice of the brain with the infarct' }) }, im, el('b', { class: 'r', text: 'R' }), el('b', { class: 'l', text: 'L' })); s.style.aspectRatio = `${D.w}/${D.h}`;
  im.style.cssText = `background:url("${pic('brain')}") ${k % D.cols / (D.cols - 1) * 100}% ${(k / D.cols | 0) / (rows - 1) * 100}%/${D.cols * 100}% ${rows * 100}%`;
  if (area) { const g = shape('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none' }); area.forEach(P => g.append(poly(P))); s.append(g); }
  for (const p of pins) { const [x, y] = toPic(p.at), e = p.team == null ? el('i', { class: 'pin' }) : dot(p.team); e.style.left = x + '%'; e.style.top = y + '%'; s.append(e); }
  if (tap) s.onclick = e => { if (!e.detail) return; const b = s.getBoundingClientRect(); tap(toMm((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height, k)); }; return s;
}
/* the head from the side, with a line at the slice. A tap on it goes to that height */
function height(k, go) {
  const f = z => (D.side[1] - z) / (D.side[1] - D.side[0]), s = el('button', { type: 'button', class: 'side', tabindex: -1, 'aria-hidden': 'true' }, el('img', { src: pic('side'), alt: '' }), el('i')); s.lastChild.style.top = f(D.z[k]) * 100 + '%';
  s.onclick = e => { const b = s.getBoundingClientRect(); go(level(D.side[1] - (e.clientY - b.top) / b.height * (D.side[1] - D.side[0]))); }; return s;
}

/* ---------- a scan that everyone taps ---------- */
function scan(s, { tap, at, answer, heat } = {}) {
  const im = el('img', { src: pic(s.pic), width: s.w, height: s.h, alt: `${ASK[s.kind].type}. ${s.who}`, draggable: 'false' }), e = el(tap ? 'button' : 'div', { class: 'shot', ...(tap ? { type: 'button', 'data-k': 'shot' } : {}) }, im); e.style.aspectRatio = `${s.w}/${s.h}`; e.style.setProperty('--ar', s.w / s.h);
  if (heat) e.append(warm(s, heat)); if (answer) { const g = shape('svg', { viewBox: `0 0 100 ${100 * s.h / s.w}` }), f = s.h / s.w; for (const P of s.area || []) g.append(poly(P.map(([x, y]) => [x, y * f]))); if (s.spot) g.append(shape('circle', { cx: s.spot.x, cy: s.spot.y * f, r: s.spot.r })); e.append(g); }
  e.append(el('b', { class: 'r', text: 'R' }), el('b', { class: 'l', text: 'L' })); if (Array.isArray(at)) { const p = el('i', { class: 'pin' }); p.style.left = at[0] + '%'; p.style.top = at[1] + '%'; e.append(p); }
  if (tap) e.onclick = v => { if (!v.detail) return; const b = e.getBoundingClientRect(); tap([(v.clientX - b.left) / b.width * 100, (v.clientY - b.top) / b.height * 100].map(q => Math.min(100, Math.max(0, q)))); }; return e;
}
/* All the taps as one heat map: soft spots that add up, then turned into color. It is drawn over the picture and does not change it */
function warm(s, L) {
  const c = el('canvas', { class: 'heat', 'aria-hidden': 'true' }), W = c.width = 500, H = c.height = Math.round(500 * s.h / s.w), x = c.getContext('2d', { willReadFrequently: true }), n = L.length; if (!n) return c; const R = 34, a = Math.max(.16, Math.min(.75, 4 / n));
  for (const [u, v] of L) { const X = u / 100 * W, Y = v / 100 * H, g = x.createRadialGradient(X, Y, 0, X, Y, R); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(.5, `rgba(0,0,0,${a * .45})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - R, Y - R, R * 2, R * 2); }
  const d = x.getImageData(0, 0, W, H), o = d.data, ramp = [[95, 214, 166], [255, 184, 31], [255, 107, 74], [255, 60, 60]]; for (let i = 0; i < o.length; i += 4) { const v = o[i + 3] / 255; if (!v) continue; const t = Math.min(2.999, v * 3), k = t | 0, f = t - k; for (let j = 0; j < 3; j++) o[i + j] = ramp[k][j] + (ramp[k + 1][j] - ramp[k][j]) * f; o[i + 3] = Math.min(225, v * 520); }
  x.putImageData(d, 0, 0); for (const [u, v] of L) { x.beginPath(); x.arc(u / 100 * W, v / 100 * H, 3.2, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#1f0922'; x.stroke(); } return c;
}

/* ---------- a phone ---------- */
const top = (h, t) => { const { st } = S, e = el('header', {}, el('h1', { text: h }), t && el('p', { text: t })); return st.kind === 'place' ? tint(e, st.team) : e; };
const mine = () => S.st.mine.at(-1), phone = (...k) => el('main', { class: 'phone' }, k);
function mineWait() {
  const { st } = S, K = KIND[st.kind]; if (st.kind !== 'place') return ['', () => phone(top('You are in'), el('p', { class: 'big', text: K.wait }), el('p', { class: 'soft', text: 'Nobody sees who marked what. Wait for your instructor to start.' }))];
  return [[st.team, st.teams, st.sizes], () => phone(top(teamName(st.team), st.sizes[st.team] > 1 ? `${st.sizes[st.team]} phones` : 'Only your phone so far'), el('p', { class: 'big', text: K.wait }), el('p', { class: 'soft', text: 'Sit with your team. You share one mark, and anyone in the team can move it.' }),
    el('section', {}, el('h2', { text: 'Sitting with another team?' }), el('div', { class: 'teams' }, st.sizes.map((n, t) => { const e = tint(btn('', () => send({ t: 'team', team: t }), 'pick', { 'aria-pressed': String(t === st.team), 'data-k': 't' + t }), t); e.append(el('b', { text: teamName(t) }), el('span', { text: plural(n, 'phone') })); return e; }))))];
}
function mineAsk() {
  const { st } = S, m = mine(), q = now(), n = st.n;
  if (st.kind === 'scan') { const at = S.sent?.n === n && !m ? S.sent.at : m?.at, put = at => { S.sent = { n, at }; send({ t: 'mark', n, at }); draw(); };
    return [at, () => phone(el('h1', { class: 'ask', text: ASK[q.kind].q }), el('p', { class: 'soft', text: `${q.who}${q.who ? '. ' : ''}${ASK[q.kind].type}.` }), scan(q, { tap: put, at }), btn(ASK[q.kind].none, () => put('none'), 'btn' + (at === 'none' ? '' : ' line'), { 'aria-pressed': String(at === 'none'), 'data-k': 'none' }), el('p', { class: 'said', role: 'status', text: at ? 'Sent. You can still change it.' : '' }), credit(ASK[q.kind].by))]; }
  const lock = m?.lock != null, k = S.z ??= m ? level(m.at[2]) : 15, go = v => { S.z = Math.max(0, Math.min(D.z.length - 1, v)); draw(); }, put = at => { if (!near(D.grid, q.cells, at)) { S.miss = n; sig = ''; draw(); return; } S.miss = 0; send({ t: 'mark', n, at }); }, here = m && level(m.at[2]) === k;
  return [[m, k, S.miss === n], () => phone(top(teamName(st.team), lock ? 'Locked in' : 'Where is the stroke?'), el('section', {}, el('h2', { text: 'Your patient has' }), signs(q)),
    el('div', { class: 'view' }, slice(k, { tap: lock ? null : put, pins: here ? [{ at: m.at }] : [] }), height(k, go)),
    el('div', { class: 'levels' }, btn('−', () => go(k - 1), 'step', { 'aria-label': 'One slice down', 'data-k': 'dn' }), el('input', { type: 'range', min: 0, max: D.z.length - 1, value: k, 'aria-label': 'Slice, from the neck to the top of the head', 'data-k': 'z', oninput: e => { S.z = +e.target.value; quick(); }, onchange: () => draw() }), btn('+', () => go(k + 1), 'step', { 'aria-label': 'One slice up', 'data-k': 'up' })),
    el('p', { class: 'said', role: 'status', text: S.miss === n ? 'That is not brain. Tap the brain itself.' : lock ? 'Your answer is in. Wait for the other teams.' : m ? here ? 'This is your team’s mark. Tap again to move it.' : 'Your team’s mark is on another slice.' : 'Find the slice, then tap the place.' }),
    m && !here && btn('Go to our mark', () => go(level(m.at[2])), 'btn line', { 'data-k': 'go' }), m && btn(lock ? 'Unlock and change it' : 'Lock it in', () => send({ t: 'lock', n, on: !lock }), lock ? 'btn line' : 'btn', { 'data-k': 'lock' }))];
}
/* while a finger moves the slider, only the picture changes, so that the slider is not lost */
function quick() { const v = app.querySelector('.view'), q = now(), m = mine(), k = S.z; if (!v) return; const lock = m?.lock != null, here = m && level(m.at[2]) === k; const put = at => { if (near(D.grid, q.cells, at)) send({ t: 'mark', n: S.st.n, at }); }; v.replaceChildren(slice(k, { tap: lock ? null : put, pins: here ? [{ at: m.at }] : [] }), height(k, v2 => { S.z = v2; draw(); })); }
const RESULT = m => m ? right(now(), m.at) ? 'You found it' : empty(now()) ? 'There was nothing to find' : m.at === 'none' ? 'There was something here' : 'Not there' : 'You did not tap';
function mineShow() {
  const { st } = S, m = mine(), q = now(); if (st.step === 'marks') return ['', () => phone(st.kind === 'place' ? top(teamName(st.team), 'Look at the big screen') : top('Look at the big screen'), el('p', { class: 'big', text: st.kind === 'place' ? 'Why did you choose this place? Be ready to say it.' : 'These are the taps of the whole class. Do you still agree with yours?' }))];
  if (st.kind === 'scan') return ['', () => phone(top(RESULT(m)), scan(q, { at: m?.at, answer: true }), el('p', { text: q.say }), credit(ASK[q.kind].by))];
  const G = grade(D.grid, q.cells, round().marks).find(g => g.team === st.team);
  return ['', () => phone(top(G ? WORDS[G.how] : 'No mark this time', G && `${plural(G.points, 'point')}${G.first ? ', one of them for being first' : ''}`), slice(q.k, { area: q.area[q.k], pins: m && level(m.at[2]) === q.k ? [{ at: m.at }] : [] }), el('h2', { text: `${q.name}, ${q.side === 'L' ? 'left' : 'right'}` }), el('p', {}, el('b', { text: q.artery }), `. ${q.what}`))];
}
const totals = () => { const n = Array(S.st.teams).fill(0); for (const r of S.st.rounds) for (const g of grade(D.grid, D.all[r.q].cells, r.marks)) if (g.team < n.length) n[g.team] += g.points; return n; };
function mineOver() {
  const { st } = S; if (st.kind === 'scan') { const n = st.qs.filter((q, i) => st.mine[i] && right(D.all[q], st.mine[i].at)).length; return ['', () => phone(top(`You got ${n} of ${st.n}`), el('p', { text: 'Only you see this number.' }), more(st.qs))]; }
  const T = totals(), best = Math.max(...T), I = T[st.team]; return ['', () => phone(top(I === best && best ? T.filter(v => v === best).length > 1 ? 'Your team shares first place' : 'Your team won' : `${teamName(st.team)} has ${plural(I, 'point')}`, I === best && best ? plural(I, 'point') : `The best team has ${best}`), more(st.rounds.map(r => r.q)))];
}
const SIM = { 'stroke-ct': ['Ischemic stroke CT reader', s => s.case], thrombectomy: ['Thrombectomy angiogram', s => 'find-' + s.case], 'hemorrhage-ct': ['Hemorrhage CT reader', s => s.case], 'aneurysm-avm': ['Unruptured aneurysms and AVMs', s => 'find-' + s.case] };
const more = qs => el('section', {}, el('h2', { text: 'Practice more' }), el('ul', { class: 'more' }, S.st.kind === 'text' ? el('li', {}, el('a', { href: `${HOME}simulators/spot-the-error/`, text: 'Spot the error: all 12 documents' })) : S.st.kind === 'place' ? [['lesion-first', 'Start from the lesion'], ['stroke-syndromes', 'Stroke syndromes']].map(([s, t]) => el('li', {}, el('a', { href: `${HOME}simulators/${s}/`, text: t }))) : [...new Set(qs.map(q => D.all[q].sim))].map(s => el('li', {}, el('a', { href: `${HOME}simulators/${s}/`, text: SIM[s][0] })))));

/* ---------- the big screen ---------- */
const joinUrl = () => new URL(`#${S.code}`, location.href).href, short = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const plan = () => { const m = box(MINE); return m?.plan?.length ? m.plan : SETS[S.st.kind][0][1]; }, setPlan = p => { const m = box(MINE) || {}; box(MINE, { ...m, plan: p }); S.plan = p; redraw(); }, list = () => S.plan || plan();
const foot = (...k) => el('footer', {}, el('p', { class: 'code' }, short(new URL('.', location.href).href), ' ', el('b', { text: S.code })), el('div', { class: 'go' }, k.flat()));
const next = () => { const q = list()[S.st.n]; return q && D.all[q] ? btn(S.st.n ? `Next ${KIND[S.st.kind].one}` : 'Start', () => send({ t: 'ask', q, n: S.st.n }), 'btn go', { 'data-k': 'next' }) : null; };
const label = (x, i) => S.st.kind === 'text' ? `${x.title}: ${low1(x.topic)}` : S.st.kind === 'place' ? `${x.name}, ${x.side === 'L' ? 'left' : 'right'}` : `${ASK[x.kind].type}: ${x.kind === 'mra' ? empty(x) ? 'no aneurysm' : low1(x.site) : x.kind === 'ct' ? empty(x) ? 'no early stroke' : `early stroke, ${low1(x.on[0])}${x.on.length > 1 ? ' and more' : ''}` : x.kind === 'ivh' ? 'blood in the fourth ventricle' : x.say.split('. ')[0].replace(/^The bleed is/, 'blood')}`;
function hostWait() {
  const { st } = S, K = KIND[st.kind], P = list(), set = SETS[st.kind].findIndex(([, L]) => L.join() === P.join());
  return [[st.people, st.sizes, st.teams, P], () => [el('main', { class: 'lobby' }, el('div', {}, qr(joinUrl(), 'QR code to join')), el('div', {}, el('h1', { text: K.name }), el('p', { class: 'where' }, 'Scan this with your phone, or go to ', el('b', { text: short(new URL('.', location.href).href) }), ' and type'), el('p', { class: 'letters', text: S.code }),
    st.kind === 'place' ? el('ul', { class: 'team' }, st.sizes.map((n, t) => tint(el('li', { class: n ? '' : 'free' }, el('b', { text: teamName(t) }), el('span', { text: plural(n, 'phone') })), t))) : el('p', { class: 'big', text: st.people ? `${plural(st.people, 'phone')} joined` : 'Nobody has joined yet' }),
    el('div', { class: 'setup' }, st.kind === 'place' && el('div', { class: 'num' }, el('span', { text: 'Teams' }), btn('−', () => send({ t: 'set', teams: st.teams - 1 }), 'step', { disabled: st.teams < 3, 'aria-label': 'Fewer teams', 'data-k': 'less' }), el('b', { text: st.teams }), btn('+', () => send({ t: 'set', teams: st.teams + 1 }), 'step', { disabled: st.teams > 7, 'aria-label': 'More teams', 'data-k': 'more' })),
      el('div', { class: 'seg', role: 'group', 'aria-label': 'Level' }, SETS[st.kind].map(([t, L], i) => btn(t, () => setPlan(L), '', { 'aria-pressed': String(i === set), 'data-k': 's' + i })))),
    el('details', {}, el('summary', { text: `Choose the ${K.one}s yourself${st.kind === 'text' ? '' : '. This shows the answers'}` }), el('div', { class: 'choose' }, D.L.map((x, i) => { const on = P.includes(x.id); return el('label', {}, el('input', { type: 'checkbox', checked: on, 'data-k': 'c' + x.id, onchange: () => { const L = on ? P.filter(q => q !== x.id) : [...P, x.id]; if (L.length) setPlan(L); else redraw(); } }), el('span', { text: label(x, i) })); }))))),
    foot(el('span', { class: 'soft', text: `${plural(P.length, K.one)}, about ${P.length * (st.kind === 'text' ? 4 : 2)} minutes` }), (b => { if (b) b.disabled = !st.people; return b; })(next()))]];
}
const time = () => { const s = Math.max(0, Math.floor((performance.now() - clockAt) / 1000)); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
setInterval(() => { const c = app.querySelector('.clock'); if (c && S?.st?.step === 'ask') c.textContent = time(); }, 500);
const kick = () => el('p', { class: 'kick', text: `${KIND[S.st.kind].one[0].toUpperCase() + KIND[S.st.kind].one.slice(1)} ${S.st.n} of ${Math.max(S.st.n, list().length)}` });
function hostAsk() {
  const { st } = S, q = now(); if (st.kind === 'scan') return [st.ready + '/' + st.people, () => [el('main', { class: 'two' }, scan(q), el('div', {}, kick(), el('h1', { text: ASK[q.kind].q }), el('p', { class: 'soft', text: `${q.who}${q.who ? '. ' : ''}${ASK[q.kind].type}.` }), el('p', { class: 'count' }, el('b', { text: st.ready }), ` of ${st.people} answered`), credit(ASK[q.kind].by))), foot(btn('Show the taps', () => send({ t: 'marks' }), 'btn go', { 'data-k': 'next', disabled: !st.ready }))]];
  if (S.role === 'host') import('group-brain').then(m => m.brain()).catch(() => { }); // it loads while the teams think
  return [[st.ready, st.sizes], () => [el('main', { class: 'two wide' }, el('div', {}, kick(), el('h1', { text: 'Where is the stroke?' }), signs(q)), el('div', {}, el('p', { class: 'clock', text: time() }), el('ul', { class: 'team col' }, st.sizes.map((n, t) => { const r = st.ready[t]; return (n || r != null) && tint(el('li', { class: r >= 0 ? '' : 'free' }, el('b', { text: teamName(t) }), el('span', { text: r == null ? 'Examining' : r < 0 ? 'Has a mark' : 'Locked in' })), t); })))), foot(btn('Show the marks', () => send({ t: 'marks' }), 'btn go', { 'data-k': 'next', disabled: !Object.keys(st.ready).length }))]];
}
const step2 = () => S.st.step === 'marks' ? btn('Show the answer', () => send({ t: 'answer' }), 'btn go', { 'data-k': 'next' }) : [next() || btn('Finish', () => send({ t: 'over' }), 'btn go', { 'data-k': 'next' })];
function hostShow() {
  const { st } = S, q = now(), R = round(), done = st.step === 'answer';
  if (st.kind === 'scan') { const L = Object.values(R.marks).map(m => m.at), c = count(q, R.marks), pct = c.all ? Math.round(c.right / c.all * 100) : 0;
    return ['', () => [el('main', { class: 'two' }, scan(q, { heat: L.filter(Array.isArray), answer: done }), el('div', {}, kick(), el('h1', { text: done ? empty(q) ? 'There is nothing to find here' : `${c.right} of ${c.all} found it` : 'Where the class tapped' }), done && empty(q) && el('p', { class: 'big', text: `${c.right} of ${c.all} said so` }), !done && el('p', { class: 'big', text: 'Who wants to defend their tap?' }), (c.none > 0 && !(done && empty(q))) && el('p', { class: 'big', text: `${c.none} said: “${ASK[q.kind].none}”` }), done && el('p', { class: 'say', text: q.say }), done && el('p', {}, el('a', { href: `${HOME}simulators/${q.sim}/?open=${encodeURIComponent(SIM[q.sim][1](q))}`, target: '_blank', rel: 'noopener', text: 'Open the whole scan' })), credit(ASK[q.kind].by))), foot(step2())]]; }
  const G = grade(D.grid, q.cells, R.marks), pins = G.map(g => ({ at: g.at, team: g.team, n: g.team + 1, color: COLORS[g.team] })), T = totals();
  return ['', () => {
    const holder = el('div', { class: 'three' }, el('p', { class: 'soft', role: 'status', text: 'Loading the brain' })), dwi = el('canvas', { role: 'img', 'aria-label': 'The infarct on a diffusion MRI, simulated' }), me = sig;
    import('group-brain').then(m => m.brain()).then(async b => { if (sig !== me) return; holder.replaceChildren(b.el); if (done) { b.answer(q, pins); await b.scan(dwi); } else b.marks(pins); }).catch(() => { if (sig === me) { holder.replaceChildren(slice(done ? q.k : level(G[0]?.at[2] ?? 10), { area: done ? q.area[q.k] : null, pins: pins })); dwi.closest('figure')?.remove(); } });
    return [el('main', { class: 'two brainy' }, holder, el('div', {}, kick(), el('h1', { text: done ? `${q.name}, ${q.side === 'L' ? 'left' : 'right'}` : 'Your marks' }), done ? el('p', { class: 'say' }, el('b', { text: q.artery }), `. ${q.what}`) : signs(q), done && el('div', { class: 'films' }, el('figure', {}, dwi, el('figcaption', { text: 'Simulated MRI' })), q.real && el('figure', { class: 'wide' }, el('img', { src: `${HOME}simulators/vascular-territories/real/${q.real.id}.webp`, alt: `Three slices of a real MRI. ${q.real.o}` }), el('figcaption', {}, `A real patient with a similar stroke (${q.real.who}). `, el('a', { href: 'https://doi.org/10.18112/openneuro.ds004889.v1.1.2', target: '_blank', rel: 'noopener', text: 'OpenNeuro ds004889' }), ', CC0'))),
      el('ol', { class: 'score' + (G.length > 4 ? ' many' : '') }, G.map(g => el('li', {}, dot(g.team), el('b', { text: teamName(g.team) }), done ? [el('span', { text: WORDS[g.how] + (g.first ? ', and first' : '') }), el('strong', { text: `+${g.points}` }), el('em', { text: T[g.team] })] : ''))), done && el('p', { class: 'soft small', text: 'In the infarct 3 points, correct artery 2, correct side 1. The first team in the infarct gets 1 more. The last number is the total.' }))), foot(step2())];
  }];
}
const hostEnd = () => foot(btn('Play again', () => send({ t: 'again' }), 'btn line'), btn('Close it for everyone', () => send({ t: 'end' }), 'btn go'));
function hostOver() {
  const { st } = S, end = hostEnd();
  if (st.kind === 'place') { const T = totals(), used = T.map((n, t) => ({ n, t })).filter(x => st.sizes[x.t] || x.n).sort((a, b) => b.n - a.n), best = used[0]?.n, W = used.filter(x => x.n === best); return ['', () => [el('main', { class: 'end' }, el('h1', { text: !best ? 'No points this time' : W.length > 1 ? `Teams ${W.map(x => x.t + 1).join(', ').replace(/, (\d+)$/, ' and $1')} share first place` : `${teamName(W[0].t)} won` }), el('ol', { class: 'final' }, used.map(x => { const e = tint(el('li', {}, el('b', { text: teamName(x.t) }), el('i'), el('strong', { text: x.n })), x.t); e.style.setProperty('--w', `${best ? x.n / best * 100 : 0}%`); return e; }))), end]]; }
  const L = st.rounds.map((r, i) => ({ s: D.all[r.q], i, ...count(D.all[r.q], r.marks) })), hard = L.filter(x => x.all).sort((a, b) => a.right / a.all - b.right / b.all);
  return ['', () => [el('main', { class: 'end' }, el('h1', { text: 'What the class found' }), el('ol', { class: 'final scans' }, hard.map(x => { const e = el('li', {}, el('img', { src: pic(x.s.pic), alt: '' }), el('b', { text: label(x.s) }), el('i'), el('strong', { text: `${x.right} of ${x.all}` })); e.style.setProperty('--w', `${x.right / x.all * 100}%`); return e; })), el('p', { class: 'soft', text: 'The hardest scan is on top.' })), end]];
}

/* ---------- the way in ---------- */
async function begin(kind, closed) {
  history.replaceState(null, '', `#new-${kind}`); const old = box(MINE); if (old?.code && old.kind === kind) return join(old.code, 'host', old);
  if (closed) return plain(el('h1', { text: 'Closed' }), el('p', { text: 'Everything about it was deleted from the server.' }), el('p', {}, btn('Start a new one', () => begin(kind)), ' ', el('a', { class: 'btn line', href: `${HOME}teach/`, text: 'For instructors' })));
  plain(el('h1', { text: KIND[kind].name }), el('p', { role: 'status', text: 'Opening…' })); const key = newKey();
  try { const { code } = await create(key, 'groups'), m = { key, code, kind }; box(MINE, m); join(code, 'host', m); } catch (e) { plain(el('h1', { text: 'The server is not answering' }), el('p', { text: e.message === 'slow' ? 'Too many were started from your network. Wait a minute.' : 'Try again in a minute.' }), btn('Try again', () => begin(kind))); }
}
function enter(bad) {
  const i = el('input', { id: 'code', maxlength: 5, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', class: 'letters' }), out = el('p', { role: 'status', text: bad || '' });
  plain(el('h1', { text: 'Join your class' }), el('form', { onsubmit: e => { e.preventDefault(); const c = i.value.trim().toUpperCase(); if (CODE.test(c)) { location.hash = c; } else out.textContent = 'The code has five letters.'; } }, el('label', { class: 'field', for: 'code', text: 'The five letters on the big screen' }), i, el('button', { class: 'btn' }, 'Join'), out)); i.focus();
}
function route() {
  const h = decodeURIComponent(location.hash.slice(1)), c = h.toUpperCase(), m = h.match(/^new-(place|scan|text)$/); if (m) return begin(m[1]);
  if (CODE.test(c)) { let t = box(ME)?.token; if (!t) { t = newKey(); box(ME, { token: t }); } return join(c, 'person', { token: t }); } enter(h && 'That link is not complete.');
}
addEventListener('hashchange', route); route();
