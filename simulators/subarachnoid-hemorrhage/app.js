import { CASES, REFS, GRADES } from './cases.js?v=20261231titles';
import { ORDERS, ACTIONS, harms, fits, create, act, order, advance, block, vitals, review, dayName, day, did, evm } from './engine.js?v=20261231titles';
import { QUIZ, CLOCK } from './quiz.js?v=20261231titles';
import * as view from './viewer.js?v=20261231titles';
const $ = i => document.getElementById(i), KEY = 'sah-course-1';
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(x => x != null)); return e; };
const put = (box, ...k) => box.replaceChildren(...k.filter(x => x != null));
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ }
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => { const m = v.match(/^(\d+) of (\d+)/); return [k, m ? m[1] / m[2] : 0]; })); record();
const save = () => { record(); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private mode */ } };
let s = null, c = null, live = false, tab = 'look', msg = '', miss = 0;
const NS = 'http://www.w3.org/2000/svg', sv = (t, p, txt) => { const e = document.createElementNS(NS, t); for (const k in p) e.setAttribute(k, p[k]); if (txt != null) e.textContent = txt; return e; };

/* ---------- the course chart: consciousness and treatments against the two danger windows ---------- */
function chart() {
  const g = $('course'), W = Math.max(280, g.clientWidth || 500), H = 226; g.setAttribute('viewBox', `0 0 ${W} ${H}`); g.replaceChildren(); const cc = c || CASES[0], d0 = cc.days[0], X0 = 92, X1 = W - 14, x = d => X0 + (Math.min(14, d) - d0) / (14 - d0) * (X1 - X0), A = (...a) => g.append(sv(...a));
  const none = s?.reads.site === 'none'; if (!none) { A('rect', { x: x(Math.max(4, d0)), y: 20, width: x(12) - x(Math.max(4, d0)), height: 178, fill: '#4a4030' }); A('rect', { x: x(d0), y: 20, width: x(d0 + 1) - x(d0), height: 178, fill: '#5a1f2a' }); A('text', { x: x(d0), y: 14, fill: '#ff949b' }, 'Rebleeding'); A('text', { x: x((Math.max(4, d0) + 12) / 2), y: 14, fill: '#ffd9a0', 'text-anchor': 'middle' }, 'Vasospasm'); }
  const y = v => 90 - (v - 3) / 12 * 62; for (const v of [15, 9, 3]) { A('line', { x1: X0, x2: X1, y1: y(v), y2: y(v), stroke: '#ffffff26' }); A('text', { x: X0 - 8, y: y(v) + 4, fill: '#b9b9be', 'text-anchor': 'end' }, v === 9 ? 'GCS   9' : v); }
  for (let d = d0; d <= 14; d += d0 || W < 420 ? 2 : 1) A('text', { x: x(d), y: 216, fill: '#b9b9be', 'text-anchor': 'middle' }, d);
  A('text', { x: X0 - 14, y: 216, fill: '#b9b9be', 'text-anchor': 'end' }, 'Day');
  const lanes = [['Unsecured', '#ff6673', h => !h.sec && !cc.none], ['Drain', '#63d3ff', h => h.evd], ['Nimodipine', '#6fe0a2', h => h.o.nim !== 'none'], ['Raised BP', '#ffc46b', h => h.o.bp === 'high']]; lanes.forEach(([t], i) => A('text', { x: X0 - 8, y: 117 + i * 23, fill: '#b9b9be', 'text-anchor': 'end' }, t));
  if (!live && !s?.over) return; const hist = s.over ? s.hist : [...s.hist, { d: day(s), o: s.ord, evd: !!s.evd, sec: !!s.sec, now: 1 }];
  hist.forEach((h, i) => { const a = x(h.d), b = h.now ? a + 5 : x(hist[i + 1]?.d ?? (s.dead ? h.d + 1 : cc.days.at(-1))); lanes.forEach(([, col, f], j) => { if (f(h)) A('rect', { x: a, y: 107 + j * 23, width: Math.max(3, b - a), height: 12, fill: col }); }); });
  const P = s.gcs.slice(0, cc.days.length).map((v, i) => [x(cc.days[i]), y(v)]); A('polyline', { points: P.join(' '), fill: 'none', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }); const e = P.at(-1); A('circle', { cx: e[0], cy: e[1], r: 5, fill: '#fff' });
  (s.bleedDays || []).forEach(d => A('text', { x: x(d), y: 103, fill: '#ff949b', 'text-anchor': 'middle', 'font-weight': 800 }, '✕'));
  g.setAttribute('aria-label', `Course so far. GCS ${s.gcs.join(', ')}.`);
}
const ro = new ResizeObserver(chart); ro.observe($('course'));
/* A left column taller than the window sticks by its lower edge, so the scan stays in sight. */
const left = document.querySelector('.left'), fit = () => left.style.setProperty('--top', Math.min(10, innerHeight - left.offsetHeight - 10) + 'px'), rl = new ResizeObserver(fit); rl.observe(left); addEventListener('resize', fit);
function monitor() {
  const v = live || s?.over ? vitals(s) : null; $('vit').hidden = !v; $('ck').textContent = v ? dayName(c, s.i) : 'Two weeks'; $('cs').textContent = v ? `${c.who}` : 'from the first headache';
  const set = (i, t) => $(i).textContent = t; set('gcs', v ? v.gcs : '–'); set('evm', v && !s.dead ? evm(v.gcs) : ''); set('bp', v && !s.dead ? `${v.sbp}/${v.dbp}` : '–'); set('hr', v && !s.dead ? v.hr : '–'); set('na', v?.na ?? '–'); set('tp', v && !s.dead ? v.temp.toFixed(1) : '–'); set('ox', v && !s.dead ? v.spo2 : '–'); chart();
}

/* ---------- choosing a patient ---------- */
function lobby() {
  live = false; s = null; c = null; document.body.className = ''; $('viewer').hidden = true; for (const i of ['today', 'ask', 'orders', 'acts', 'go', 'logbox', 'quit']) $(i).hidden = true; const n = CASES.filter(k => done[k.id]).length, next = CASES.find(k => !done[k.id]) || CASES[0]; $('panel').hidden = false;
  put($('panel'), el('h2', { textContent: 'Six patients, two weeks each' }), el('p', { className: 'big', textContent: 'Grade the hemorrhage, close the aneurysm, then get the patient through the days when vasospasm strikes.' }),
    el('p', { textContent: 'Your orders stay in place until you change them. When you are done for the day, move on and see what follows.' }),
    el('div', { className: 'pts' }, ...CASES.map(k => el('button', { type: 'button', id: k.id, className: k === next ? 'next' : '', onclick: () => start(k) }, k.name, el('small', { textContent: done[k.id] ? `${k.topic}. Done: ${done[k.id]}` : k.who })))),
    el('div', { className: 'btns' }, btn(`${QUIZ.length} quick decisions`, () => quiz(0, 0), 'ghost')), n ? el('p', { textContent: `You have finished ${n} of ${CASES.length}.` }) : el('p', { textContent: 'Start with any of them. Your results are kept in this browser.' }),
    el('details', {}, el('summary', { textContent: 'The two weeks on one page' }), el('ol', { className: 'plan' }, ...CLOCK.map(([t, a, b]) => el('li', {}, el('b', { textContent: t }), el('div', {}, el('p', { textContent: a }), el('p', { className: 'chk', textContent: b })))))));  monitor();
}
const cites = ref => (ref ? [].concat(ref) : []).flatMap((r, i) => [i ? '; ' : '', el('a', { href: 'https://doi.org/' + REFS[r][1], target: '_blank', rel: 'noopener', textContent: REFS[r][2] })]);
/* ---------- quick decisions ---------- */
function quiz(i, right) {
  const k = QUIZ[i], p = $('panel'), top = () => { p.querySelector('h2').focus({ preventScroll: true }); p.scrollIntoView({ block: 'nearest' }); };
  if (!k) { put(p, el('h2', { textContent: `${right} of ${QUIZ.length} right`, tabIndex: -1 }), el('p', { className: 'big', textContent: 'These are the turns the six patients do not take.' }), el('div', { className: 'btns' }, btn('All patients', lobby, 'go'), btn('Try again', () => quiz(0, 0), 'ghost'))); return top(); }
  const out = el('div', { role: 'status' }), opts = el('div', { className: 'opts' }, ...k.o.map(([t, ok, why], j) => { const b = btn('', () => {
    for (const x of opts.children) x.disabled = true; b.className = ok ? 'yes' : 'no'; opts.children[k.o.findIndex(o => o[1])].className = 'yes';
    put(out, el('div', { className: 'box' }, el('p', { className: ok ? 'ok' : 'bad', textContent: why }), ok ? null : el('p', { textContent: `Better: ${k.o.find(o => o[1])[0].toLowerCase()}.` }), el('p', {}, k.p + ' ', ...cites(k.ref)), el('div', { className: 'btns' }, btn(i + 1 < QUIZ.length ? 'Next' : 'Finish', () => quiz(i + 1, right + ok), 'go')))); out.scrollIntoView({ block: 'nearest' }); });
    b.append(el('b', { textContent: 'ABC'[j] }), el('span', { textContent: t })); return b; }));
  put(p, el('h2', { textContent: k.h, tabIndex: -1 }), el('p', { textContent: `Quick decision ${i + 1} of ${QUIZ.length}` }), el('p', { className: 'big', textContent: k.q }), opts, out, el('div', { className: 'btns' }, btn('All patients', lobby, 'ghost'))); top();
}
/* Orders and results of each stop, for the end. Only the last setting of an order at a stop counts. */
function chartNotes() {
  const on = {}, days = c.days.map(() => new Map());
  for (const [a, i] of s.all || []) { const [k, v] = a.split(':'); if (!v) { if (ACTIONS[k][0] === 'do') days[i].set(k, ACTIONS[k][1]); } else if (k === 'extra') { on[v] = !on[v]; days[i].set(a, `${ORDERS.extra[1][v]}: ${on[v] ? 'started' : 'stopped'}`); } else days[i].set(k, `${ORDERS[k][0]}: ${ORDERS[k][1][v]}`); }
  return el('details', {}, el('summary', { textContent: 'Your orders and results, day by day' }), el('ol', { className: 'plan' }, ...days.map((m, i) => { const R = s.res.filter(r => r.i === i); return m.size || R.length ? el('li', {}, el('b', { textContent: dayName(c, i) }), el('div', {}, m.size ? el('p', { textContent: [...m.values()].join('. ') + '.' }) : null, ...R.map(r => el('p', { className: 'chk' }, el('b', { textContent: r.h + ': ' }), r.p)))) : null; }).filter(Boolean)));
}
function start(k) {
  c = k; s = create(c); live = true; tab = 'look'; msg = ''; miss = 0; view.reset(c); view.setTap(null); document.body.className = 'playing'; $('panel').hidden = true; for (const i of ['today', 'orders', 'acts', 'go', 'logbox', 'quit']) $(i).hidden = false; refresh(); scrollTo({ top: 0 });
}

/* ---------- a day ---------- */
function refresh() { monitor(); today(); questions(); orders(); actions(); history(); if (s.over) end(); }
const line = l => el('li', { className: 'k-' + l.k }, el('b', { textContent: l.h }), l.p ? el('p', { textContent: l.p }) : null);
function today() {
  const L = s.log.filter(l => l.i === s.i), R = s.res.filter(r => r.i === s.i);
  put($('today'), el('h2', { textContent: s.i ? dayName(c, s.i) : c.name }), el('ul', { className: 'feed' }, ...L.map(line)), R.length ? el('ul', { className: 'feed res' }, ...R.map(r => el('li', {}, el('b', { textContent: r.h }), el('p', { textContent: r.p })))) : null);
}
function history() { const L = s.log.filter(l => l.i < s.i); $('logbox').hidden = !L.length; put($('log'), ...[...L].reverse().map(l => { const e = line(l); e.prepend(el('time', { textContent: dayName(c, l.i) })); return e; })); }
function questions() {
  const Q = [], r = s.reads, first = s.i === 0 || s.res.some(x => x.i === 0);
  const ask = k => { const [t, ...o] = GRADES[k], v = r[k]; if (v != null) { const good = fits(c, k, v); return el('p', { className: good ? 'ok' : 'bad', textContent: good ? `${t} ${v}. ${v === c.g[k] ? 'Right' : 'Accepted'}.` : `${t}: you chose ${v}. The answer is ${c.g[k]}.` }); }
    return el('div', {}, el('h3', { textContent: `${t} grade?` }), el('div', { className: 'opts' }, ...o.map(([n, d]) => el('button', { type: 'button', onclick: () => { r[k] = +n; refresh(); } }, el('b', { textContent: n }), el('span', { textContent: d }))))); };
  if (first && !s.gradeHide) {
    const ks = [...(did(s, 'exam') ? ['hh', 'wfns'] : []), ...(did(s, 'ct') ? ['mf'] : [])], open = ks.find(k => r[k] == null), all = ['hh', 'wfns', 'mf'].every(k => r[k] != null);
    if (ks.length) Q.push(el('div', { className: 'box' }, el('h2', { textContent: 'Grade the hemorrhage' }), ...ks.filter(k => r[k] != null).map(ask), open ? ask(open) : null, all ? el('p', { textContent: c.g.why }) : null, all ? el('p', { textContent: 'Raters differ, above all on Hunt-Hess. Grades describe the risk in groups of patients, not the future of one. Do not use a grade to decide whether to stop treatment.' }) : null, all ? el('p', {}, el('b', { textContent: 'What the CT shows. ' }), c.read) : null, all ? el('div', { className: 'btns' }, btn('Close', () => { s.gradeHide = true; refresh(); })) : null, !open && !all ? el('p', { textContent: did(s, 'exam') ? 'Order the head CT to finish grading.' : 'Examine the patient to finish grading.' }) : null));
  }
  if (did(s, 'cta') && !s.over && !(r.site && s.siteHide)) {
    const settle = (give) => { r.site = c.site; if (give) r.miss = true; view.setTap(null); view.reveal(); msg = c.site === 'none' ? (give ? 'There is no aneurysm to find. ' : 'Right. ') + 'No aneurysm on this CT angiogram. A small one can hide, above all at the back of the circulation.' : (give ? 'It is circled: ' : 'Yes. That is ') + c.an + '.'; refresh(); };
    if (!r.site) view.setTap(hit => { if (hit) return settle(false); miss++; msg = 'Not there. That is a normal artery, a vein or bone.'; questions(); });
    Q.push(el('div', { className: 'box' }, el('h2', { textContent: 'Where is the aneurysm?' }), r.site ? null : el('p', { textContent: 'Scroll through the CT angiogram and tap it.' }), msg ? el('p', { className: r.site ? r.miss ? '' : 'ok' : 'bad', role: 'status', textContent: msg }) : null,
      el('div', { className: 'btns' }, r.site ? btn('Close', () => { s.siteHide = true; refresh(); }) : btn('I see no aneurysm', () => { if (c.none) return settle(false); miss++; msg = 'There is one. Look again at the circle of Willis.'; questions(); }), !r.site && miss > 1 ? btn('Show me', () => settle(true)) : null)));
  }
  $('ask').hidden = !Q.length; put($('ask'), ...Q);
}
function orders() {
  put($('orders'), el('h2', { textContent: 'Standing orders' }), ...Object.entries(ORDERS).map(([k, [t, o]]) => el('div', { className: 'ord', role: 'group', 'aria-label': t }, el('span', { textContent: t }), el('div', { className: 'segs' }, ...Object.entries(o).map(([v, n]) => el('button', { type: 'button', textContent: n, id: `o-${k}-${v}`, 'aria-pressed': k === 'extra' ? s.ord[v] : s.ord[k] === v, onclick: e => { order(s, k, v); const id = e.currentTarget.id; refresh(); $(id)?.focus({ preventScroll: true }); } }))))));
  const n = c.days[s.i + 1]; $('next').textContent = n == null ? 'Finish the course' : n % 1 ? 'Go to that evening' : `Go to day ${n}`;
}
function actions() {
  put($('acts'), el('div', { className: 'tabs', role: 'group', 'aria-label': 'Kind of action' }, ...[['look', 'Examine and test'], ['do', 'Treat']].map(([k, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': k === tab, onclick: () => { tab = k; actions(); } }))),
    el('div', { className: 'acts' }, ...Object.entries(ACTIONS).filter(([, a]) => a[0] === tab).map(([id, a]) => { const why = block(s, id); return el('button', { type: 'button', id: 'a-' + id, disabled: !!why, onclick: () => go(id) }, a[1], el('small', { textContent: why || a[2] })); })));
}
function go(id) { act(s, id); const r = s.res.findLast(r => r.id === id && r.i === s.i); if (r?.img) view.show(r.img); refresh(); if (r) $('today').querySelector('.res li:last-child')?.scrollIntoView({ block: 'nearest' }); }

/* ---------- the end ---------- */
function end() {
  live = false; view.setTap(null); if (did(s, 'cta')) view.reveal(); document.body.className = 'after'; for (const i of ['today', 'ask', 'orders', 'acts', 'go']) $(i).hidden = true; const R = review(s), bad = harms(s), good = R.filter(r => r.ok).length, tot = R.filter(r => r.ok != null).length; done[c.id] = `${good} of ${tot} steps`; save();
  const p = $('panel'); p.hidden = false; const mark = { true: ['ok', 'Good'], false: ['bad', 'Missed'], null: ['', 'Note'] };
  put(p, el('h2', { textContent: `You got ${good} of ${tot} steps right`, tabIndex: -1 }), el('p', { className: 'big', textContent: s.dead ? `The patient died on day ${s.bleedDays.at(-1)}, after a second rebleed.` : bad.length ? 'The patient left intensive care, with harm along the way.' : 'The patient left intensive care with no added harm.' }), bad.length ? el('div', { className: 'box harm' }, el('h3', { textContent: 'What went wrong in this story' }), el('ul', {}, ...bad.map(t => el('li', { textContent: t })))) : null,
    el('p', { textContent: 'These events are written for teaching. They follow your choices by fixed rules and do not predict what would happen to a real patient, or how one would be doing months later.' }),
    el('div', { className: 'btns' }, btn('Next case', () => start(CASES.find(k => !done[k.id]) || CASES[(CASES.indexOf(c) + 1) % CASES.length]), 'go'), btn('Try again', () => start(c), 'ghost'), btn('All patients', lobby, 'ghost')),
    ...[['Time-critical steps', R.filter(r => r.now)], ['Everything else', R.filter(r => !r.now)]].map(([t, L]) => L.length ? [el('h3', { className: 'sub', textContent: `${t}: ${L.filter(r => r.ok).length} of ${L.filter(r => r.ok != null).length}` }), el('ol', { className: 'rev' }, ...L.map(r => { const [k, t] = mark[r.ok]; return el('li', {}, el('b', { className: k, textContent: t }), el('div', {}, el('h3', { textContent: r.h }), el('p', {}, r.p + ' ', ...cites(r.ref)))); }))] : []).flat(), chartNotes());
  $('logbox').hidden = false; put($('log'), ...s.log.map(l => { const e = line(l); e.prepend(el('time', { textContent: dayName(c, l.i) })); return e; })); monitor(); scrollTo({ top: 0 }); p.querySelector('h2').focus({ preventScroll: true });
}
$('next').onclick = () => { advance(s); msg = ''; s.siteHide = !!s.reads.site; s.gradeHide = true; refresh(); if (!s.over) (matchMedia('(max-width:899px)').matches ? $('today') : document.body).scrollIntoView({ block: 'start' }); };
$('quit').onclick = lobby;
put($('src'), ...Object.values(REFS).map(([t, d]) => el('li', {}, t + '. ', el('a', { href: 'https://doi.org/' + d, target: '_blank', rel: 'noopener', textContent: 'doi:' + d }))));
lobby();
