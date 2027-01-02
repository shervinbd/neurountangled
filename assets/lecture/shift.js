/* A shift on the ward, played by a whole class. Something changes in the patient at a time that nobody is told. The board shows only what somebody has checked, and how old it is.
   Every action takes minutes. At the end the hidden line appears: when it began, when it was seen, and when the call went out. */
import { el } from 'lecture';
export const clock = t => { t = Math.round(t); return `${(t / 60 | 0) % 24}:${String(t % 60).padStart(2, '0')}`; };
const line = (P, t) => { if (t <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i]; return p + (q - p) * (t - a) / (b - a); } return P.at(-1)[1]; }, H = (h, m = 0) => h * 60 + m;
const steps = (a, b, n) => { const o = []; for (let t = a; t <= b; t += n) o.push(t); return o; };
/* phase: what is true from a time on. Each phase holds the answers to the checks */
export const SHIFTS = {
  // tenecteplase at 14:00: every 30 minutes until 22:00
  evening: { name: 'Marcus', from: H(19), to: H(22), due: steps(H(19), H(22), 30), limit: [180, 105], began: H(20, 40), checks: ['bp', 'neuro', 'wake', 'pupils', 'glu', 'temp'], order: 'Labetalol 10 mg IV, if above 180/105',
    sys: [[H(19), 166], [H(19, 25), 174], [H(19, 50), 186], [H(20, 15), 196], [H(22), 200]], dia: [[H(19), 90], [H(19, 25), 95], [H(19, 50), 106], [H(20, 15), 110], [H(22), 112]], hr: [[H(19), 82], [H(20, 35), 84], [H(21, 10), 66], [H(22), 58]], glu: 138, temp: '37.2 °C',
    phase: [[0, { neuro: 'NIHSS 14. As in the handoff', wake: 'Awake. Follows you with his eyes', pupils: 'Equal, both react' }], [H(20, 40), { neuro: 'NIHSS 16. The right leg no longer moves', wake: 'Restless. He holds his head', pupils: 'Equal, both react', bad: 1 }], [H(21), { neuro: 'NIHSS 18. Sleepy. The right leg no longer moves', wake: 'Sleepy, wakes to voice. He has vomited', pupils: 'Equal, both react', bad: 1 }]],
    alarm: [H(21, 20), 'The man in the next bed rings: “He is vomiting, and he does not answer me.”'], call: ['Stroke team', '“CT now. I am coming down.”'] },
  // the second night: a large infarct, no longer in the hours after a thrombolytic. The orders say every hour
  night: { name: 'Marcus', from: H(19), to: H(24), due: steps(H(19), H(24), 60), limit: [220, 120], began: H(20, 40), checks: ['bp', 'neuro', 'wake', 'pupils', 'glu', 'temp'], order: null,
    sys: [[H(19), 152], [H(21), 156], [H(23), 174], [H(24), 182]], dia: [[H(19), 84], [H(24), 88]], hr: [[H(19), 80], [H(21), 78], [H(23), 60], [H(24), 54]], glu: 142, temp: '37.3 °C',
    phase: [[0, { neuro: 'NIHSS 17. As this morning', wake: 'Awake. He looks up when you come in', pupils: 'Equal, both react' }], [H(20, 40), { neuro: 'NIHSS 18. One point more: he is sleepy', wake: 'Asleep. Wakes to voice, then drifts off', pupils: 'Equal, both react', bad: 1 }], [H(22, 10), { neuro: 'NIHSS 20. Only strong touch wakes him', wake: 'Hard to wake, even with strong touch', pupils: 'Equal, both react', bad: 1 }], [H(23, 10), { neuro: 'NIHSS 21. Only strong touch wakes him', wake: 'Hard to wake. He breathes in waves', pupils: 'The left one is larger', bad: 1 }]],
    alarm: [H(23, 20), 'The night doctor looks in: “I cannot wake him.”'], call: ['Stroke team', '“CT now. I am calling neurosurgery.”'] },
  // two hours after a thrombectomy through the right groin
  groin: { name: 'Nora', from: H(17), to: H(18, 45), due: steps(H(17), H(18, 45), 15), limit: [180, 105], began: H(17, 35), checks: ['bp', 'neuro', 'wake', 'site', 'glu', 'temp'], order: null,
    sys: [[H(17), 142], [H(17, 35), 138], [H(18), 118], [H(18, 30), 92], [H(18, 45), 84]], dia: [[H(17), 78], [H(17, 35), 76], [H(18, 30), 54]], hr: [[H(17), 76], [H(17, 35), 80], [H(18), 104], [H(18, 30), 126]], glu: 121, temp: '36.7 °C',
    phase: [[0, { neuro: 'NIHSS 5. As after the procedure', wake: 'Awake. She asks for water', site: 'Dressing dry, groin soft, foot warm' }], [H(17, 35), { neuro: 'NIHSS 5. The same', wake: 'Awake. “My back hurts.”', site: 'A firm swelling under the dressing', bad: 1 }], [H(18, 10), { neuro: 'NIHSS 7. Both sides are weaker', wake: 'Pale, sweating, restless', site: 'The swelling has reached the thigh', bad: 1 }]],
    alarm: [H(18, 25), 'A colleague passes the door: “She looks gray.”'], call: ['Stroke team', '“Press on it. I am coming now, and I am calling the vascular surgeon.”'] }
};
export const CHECK = { bp: ['Pressure and pulse', 1], neuro: ['Neuro check', 4], wake: ['Wake and look', 1], pupils: ['Pupils', 1], site: ['Puncture site and foot', 1], glu: ['Glucose', 2], temp: ['Temperature', 1] };
const AWAY = [['Room 12, 15 min', 15, 'Room 12'], ['Break, 30 min', 30, 'Break']];
export const create = id => ({ id, S: SHIFTS[id], t: SHIFTS[id].from, items: [], know: {}, log: [], drug: [], seen: null, bpSeen: null, called: null, over: false, rang: false });
const phase = s => s.S.phase.filter(p => p[0] <= s.t).at(-1)[1];
export function pressure(s, t = s.t) { let a = line(s.S.sys, t), b = line(s.S.dia, t); for (const d of s.drug) { const k = Math.max(0, Math.min(1, (t - d - 4) / 12)); a -= 22 * k; b -= 10 * k; } return [Math.round(a / 2) * 2, Math.round(b / 2) * 2]; }
const say = (s, who, text, k = '') => { s.log.push({ t: s.t, who, text, k }); };
function pass(s, n) { const to = s.t + n, [at, words] = s.S.alarm; if (!s.rang && s.called == null && s.t < at && to >= at) { s.t = Math.max(s.t, at); s.rang = true; s.seen ??= at; say(s, clock(at), words, 'bad'); return; } s.t = Math.min(to, s.S.to); if (s.t >= s.S.to) s.over = true; }
/* one order. Returns nothing: what happened is in the log */
export function act(s, a) {
  if (s.over) return; const S = s.S, t0 = s.t;
  if (CHECK[a]) {
    const [name, n] = CHECK[a]; pass(s, n); const p = phase(s); let v, bad = false;
    if (a === 'bp') { const [x, y] = pressure(s); v = `${x}/${y}, pulse ${Math.round(line(S.hr, s.t))}`; bad = x > S.limit[0] || y > S.limit[1] || x < 110; if (bad) s.bpSeen ??= s.t; if (bad && s.id === 'groin') s.seen ??= s.t; }
    else if (a === 'glu') v = `${S.glu} mg/dL`; else if (a === 'temp') v = S.temp; else { v = p[a]; bad = !!p.bad && v !== S.phase[0][1][a] && !(a === 'neuro' && /same/.test(v)); if (bad) s.seen ??= s.t; }
    s.know[a] = { v, t: s.t, bad }; s.items.push({ k: a, from: t0, to: s.t, v, bad }); say(s, name, v, bad ? 'warn' : '');
  } else if (a === 'lab') {
    const b = s.know.bp; if (!b || s.t - b.t > 10) { say(s, 'Colleague', 'Take the pressure first. The last one is too old.', 'bad'); return; } if (!b.bad) { say(s, 'Colleague', 'The order is for a pressure above 180/105.', 'bad'); return; } if (s.drug.some(d => s.t - d < 10)) { say(s, 'Colleague', 'Give the first dose ten minutes. Then measure again.', 'bad'); return; }
    pass(s, 3); s.drug.push(s.t); s.items.push({ k: 'lab', from: t0, to: s.t, v: 'Labetalol' }); say(s, 'Labetalol 10 mg', 'given. Measure again in 10 minutes.');
  } else if (a === 'call') {
    if (s.seen == null) { pass(s, 2); s.items.push({ k: 'call', from: t0, to: s.t, v: 'Call' }); say(s, S.call[0], s.know.bp?.bad ? '“Use the labetalol order, and measure again. Call me if it stays up or if he changes.”' : '“What has changed?”', ''); return; }
    s.called = s.t; s.items.push({ k: 'call', from: s.t, to: s.t + 2, v: 'Call' }); say(s, S.call[0], S.call[1]); s.over = true;
  } else { const w = AWAY[+a]; pass(s, w[1]); s.items.push({ k: 'away', from: t0, to: s.t, v: w[2] }); if (s.log.at(-1)?.k !== 'bad' || s.log.at(-1).t !== s.t) say(s, clock(s.t), `You are back at ${s.S.name}’s door.`); }
}
const did = (s, d, ks, w) => ks.every(k => s.items.some(x => x.k === k && x.from >= d - w && x.from <= d + w));
export const need = s => s.id === 'groin' ? ['bp', 'site'] : ['neuro', 'bp'];
export function record(s) { const w = s.id === 'groin' ? 5 : 10, end = s.called ?? s.t, due = s.S.due.filter(d => d + w <= end || d <= end && did(s, d, need(s), w)), ok = due.filter(d => did(s, d, need(s), w)); return { s, id: s.id, due, ok, began: s.S.began, seen: s.seen, called: s.called, end, rang: s.rang }; }
/* what the large button does. slow: the pressure on time, the neuro check when there is a moment. Otherwise: everything that is due, and a call at the first change */
export function suggest(s, slow) {
  const S = s.S, w = s.id === 'groin' ? 5 : 10, last = k => s.know[k]?.t ?? -999;
  if (s.seen != null) return 'call'; if (S.order && s.know.bp?.bad && s.t - s.know.bp.t <= 10 && !s.drug.some(d => s.t - d < 25)) return 'lab';
  if (slow) { if (last('neuro') < S.from) return 'neuro'; if (s.t - last('bp') >= 40) return 'bp'; return s.items.at(-1)?.k === 'away' && s.t - last('bp') < 30 ? '0' : '1'; }
  if (s.drug.length && s.t - s.drug.at(-1) >= 9 && last('bp') < s.drug.at(-1) + 9) return 'bp';
  const d = S.due.find(d => d >= s.t - w && d <= s.t + w && !did(s, d, need(s), w)); if (d != null) return need(s).find(k => !did(s, d, [k], w)); return '0';
}
export function auto(id, slow) { const s = create(id); for (let n = 0; !s.over && n < 60; n++) act(s, suggest(s, slow)); return record(s); }

/* ---------- drawing ---------- */
const ago = m => m < 60 ? `${m} min ago` : `${m / 60 | 0} h ${m % 60} ago`;
const HUE = { bp: 'bp', neuro: 'neuro', wake: 'neuro', pupils: 'neuro', site: 'neuro', glu: 'other', temp: 'other', lab: 'other', call: 'call', away: 'away' };
/* the shift as lanes. open: also draw what was hidden */
export function lanes(R, open) {
  const S = R.s.S, a = S.from, b = S.to, pc = t => (t - a) / (b - a) * 100, L = [['due', 'Due'], ['bp', 'Pressure'], ['neuro', 'Exam'], ['other', 'Other'], ['away', 'Elsewhere']], box = el('div', { class: 'watch' }), axis = el('div', { class: 'grid' });
  for (let t = a; t <= b; t += b - a > 200 ? 60 : 30) axis.append(el('i', { style: `left:${pc(t)}%` }, el('span', { text: clock(t) }))); box.append(el('div', { class: 'lane axis' }, el('b', { text: 'Time' }), axis));
  if (open) { const e = R.called ?? R.end, x = el('div', { class: 'track truth' }, el('em', { style: `left:${pc(S.began)}%;width:${Math.max(1, pc(e) - pc(S.began))}%` })); x.append(el('span', { style: pc(S.began) < 45 ? `left:calc(${pc(e)}% + .8rem)` : `right:${100 - pc(S.began)}%`, text: `${S.name} changes at ${clock(S.began)}` })); box.append(el('div', { class: 'lane' }, el('b', { text: 'Hidden' }), x)); }
  for (const [k, name] of L) {
    const tr = el('div', { class: 'track' });
    if (k === 'due') for (const d of S.due) { const past = d <= (R.called ?? R.end); tr.append(el('i', { class: !past ? '' : R.ok.includes(d) ? 'ok' : 'late', style: `left:${pc(d)}%` })); }
    else for (const x of R.s.items.filter(x => HUE[x.k] === k)) tr.append(el('em', { class: `${HUE[x.k]} ${x.bad ? 'bad' : ''}`, style: `left:${pc(x.from)}%;width:${Math.max(.9, pc(x.to) - pc(x.from))}%`, title: x.v }));
    box.append(el('div', { class: 'lane' }, el('b', { text: name }), tr));
  }
  const marks = el('div', { class: 'marks' }); if (R.called != null) marks.append(el('i', { style: `left:${pc(R.called)}%` }, el('span', { text: `Call ${clock(R.called)}` }))); else if (!open) marks.append(el('i', { class: 'now', style: `left:${pc(R.s.t)}%` })); box.append(marks); return box;
}
const gap = (a, b) => a == null || b == null ? null : Math.max(0, Math.round(b - a));
export const scores = R => [['Checks on time', `${R.ok.length} of ${R.due.length}`, R.ok.length === R.due.length], ['Nobody knew for', gap(R.began, R.seen) == null ? '–' : `${gap(R.began, R.seen)} min`, gap(R.began, R.seen) != null && gap(R.began, R.seen) <= 30 && !R.rang], ['Seen to call', gap(R.seen, R.called) == null ? 'No call' : `${gap(R.seen, R.called)} min`, gap(R.seen, R.called) != null && gap(R.seen, R.called) <= 10]];
export const tiles = R => el('div', { class: 'goals' }, scores(R).map(([t, v, ok]) => el('div', { class: ok ? 'ok' : 'late' }, el('span', { text: t }), el('b', { text: v }))));

/* the live shift. o: { id, slow, end(record) } */
export function shift(c, o) {
  const s = create(o.id), S = s.S, box = el('div', { class: 'shift' }), ctl = el('div', { class: 'orders' }); let done = false;
  const B = (t, a, cls = '') => el('button', { type: 'button', class: cls, text: t, onclick: () => go(a) });
  function draw() {
    const past = (k, t = s.know[k]?.t) => t == null ? '' : s.t - t < 1 ? 'now' : ago(Math.round(s.t - t)), next = S.due.find(d => d >= s.t - 5 && !did(s, d, need(s), 10)), every = S.due[1] - S.due[0];
    box.replaceChildren(el('div', { class: 'mon' }, el('div', {}, el('span', { text: 'Now' }), el('b', { text: clock(s.t) })), el('div', { class: next != null && next <= s.t + 5 ? 'hot' : '' }, el('span', { text: 'Next checks due' }), el('b', { text: next == null ? '–' : clock(next) })), el('div', {}, el('span', { text: 'Last neuro check' }), el('b', { text: past('neuro') || 'Not yet' })), el('div', {}, el('span', { text: 'Last pressure' }), el('b', { text: past('bp') || 'Not yet' }))),
      el('div', { class: 'know' }, S.checks.map(k => { const v = s.know[k]; return el('div', { class: !v ? 'none' : v.bad ? 'bad' : s.t - v.t > every ? 'old' : '' }, el('span', { text: CHECK[k][0] }), el('b', { text: v ? v.v : 'Nobody has looked' }), el('small', { text: v ? past(k) : '' })); })),
      el('div', { class: 'team', 'aria-live': 'polite' }, s.log.slice(-2).map(l => el('p', { class: 'k-' + (l.k || 'ok') }, el('b', { text: l.who + ':' }), ' ', l.text))), lanes(record(s)));
    if (done) return; ctl.replaceChildren(...[['Check', S.checks.map(k => B(`${CHECK[k][0]}, ${CHECK[k][1]} min`, k))], ['Act', [S.order && B(S.order, 'lab', 'wide'), B('Call the stroke team', 'call', S.order ? '' : 'wide')]], ['Leave', AWAY.map((w, i) => B(w[0], String(i)))]].flatMap(([h, b]) => [el('h3', { text: h }), el('div', {}, b.filter(Boolean))]));
    const n = suggest(s, o.slow); c.go(CHECK[n] ? CHECK[n][0] : n === 'lab' ? 'Give the labetalol' : n === 'call' ? 'Call the stroke team' : AWAY[+n][0], () => go(n), el('button', { type: 'button', class: 'alt', text: 'End', onclick: finish }));
  }
  function go(a) { act(s, a); s.over ? finish() : draw(); }
  function finish() { if (done) return; done = true; const R = record(s); draw(); ctl.replaceChildren(); o.end(R, () => { box.lastChild.replaceWith(lanes(R, true)); box.querySelector('.know').replaceWith(tiles(R)); }); }
  c.show('shift', box); c.add(ctl); draw(); return s;
}
