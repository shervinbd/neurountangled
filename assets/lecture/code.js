/* A code stroke that a class runs together. The patient, the staff and the clock come from the "Code stroke" simulator (engine.js and cases.js).
   This file draws them for a big screen: what every pair of hands does at each minute, so that waiting becomes visible. */
import { CASES, OCC } from 'code-cases';
import { ACTIONS, TEAM, create, act, cancel, block, tick, read, has, door, onset, span, bp, rightDose, band } from 'code-engine';
import { el } from 'lecture';
import { Scan } from 'scan';
const low = t => /^(CT|INR|ECG|NIH|IV|PCC)/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
export const caseOf = id => CASES.find(x => x.id === id);
const NAMES = { lkw: 'Last well', meds: 'Blood thinners', risk: 'Bleeding risks', base: 'Function before', glu: 'Glucose', iv: 'IV line', nihss: 'NIH Stroke Scale', wt: 'Weight', inr: 'Bedside INR', labs: 'Blood to the lab', ecg: 'ECG', swal: 'Swallow screen', ct: 'Head CT', cta: 'CT angiogram', ctp: 'CT perfusion', rad: 'Radiology report', ct2: 'Repeat CT', prep: 'Ready the drug', lytic: 'Thrombolytic', lab: 'Labetalol', nic: 'Pressure infusion', angio: 'Thrombectomy team', d50: 'Dextrose', stop: 'Stop alteplase', fib: 'Clotting tests', cryo: 'Cryoprecipitate', txa: 'Tranexamic acid', pcc: 'Four-factor PCC', vitk: 'Vitamin K', nsgy: 'Call neurosurgery', air: 'Call for the airway', allergy: 'Drugs for swelling', epi: 'Epinephrine IM', go: 'To angiography', icu: 'Monitored bed', unit: 'Stroke unit bed', obs: 'Observation bed', asa: 'Aspirin', dapt: 'Aspirin and clopidogrel' };
const LANES = [['you', 'You'], ['nurse', 'Nurse'], ['scan', 'Scanner'], ['call', 'Phone']];
export const CODE = [['Ask', ['lkw', 'meds', 'risk', 'base']], ['Check', ['nihss', 'wt', 'labs', 'inr']], ['Scan', ['ct', 'cta', 'ctp', 'rad']], ['Treat', ['nic', 'prep', 'lytic', 'asa']], ['Send', ['angio', 'go', 'icu']]];
export const TROUBLE = [['Now', ['stop', 'ct2', 'fib', 'nsgy']], ['Treat', ['nic', 'cryo', 'txa', 'pcc', 'asa', 'air']]];
const short = id => NAMES[id] || ACTIONS[id].t;

/* The chart of a run: four lanes, one for each pair of hands. t is minutes from arrival, max the end of the axis. */
export function chart(run, max = 90, k = 1) {
  const box = el('div', { class: 'lanes' }), pc = v => Math.min(100, v / max * 100), now = run.now;
  const grid = el('div', { class: 'grid' }); for (let m = 0; m <= max; m += max > 150 ? 30 : 15) grid.append(el('i', { style: `left:${pc(m)}%` }, el('span', { text: m }))); box.append(el('div', { class: 'lane axis' }, el('b', { text: 'Minutes' }), grid));
  for (const [lane, name] of run.lanes || LANES) {
    const rows = [], tr = el('div', { class: 'track' }); if (lane === 'you' && run.since) tr.append(el('u', { style: `width:${pc(run.since)}%`, title: 'Before you came' }));
    for (const x of run.items.filter(x => x.lane === lane)) {
      const a = pc(x.from), w = Math.max(.7, pc(x.to) - a), lab = x.t.length * .92 * k + 1.4, inside = w > lab, end = inside ? a + w : a + w + lab, left = end > 100 && !inside; const s = left ? a - lab : a, e = left ? a + w : end;
      let r = rows.findIndex(v => v <= s); if (r < 0) r = rows.push(0) - 1; rows[r] = e;
      tr.append(el('em', { class: `${x.live ? 'live' : ''} ${x.soft ? 'soft' : ''} ${inside ? 'in' : left ? 'left' : ''}`, style: `left:${a}%;width:${w}%;--r:${r}` }, el('span', { text: x.t })));
    }
    tr.style.setProperty('--n', Math.max(1, rows.length)); box.append(el('div', { class: `lane l-${lane}` }, el('b', { text: name }), tr));
  }
  if (now != null) box.append(el('div', { class: 'nowline' }, el('i', { style: `left:${pc(now)}%` }))); return box;
}
/* rows become thinner when many tasks have to fit into the height h */
export const fit = (box, h) => { const n = [...box.querySelectorAll('.track')].reduce((a, x) => a + +x.style.getPropertyValue('--n'), 0), em = parseFloat(getComputedStyle(document.documentElement).fontSize); if (h) box.style.setProperty('--row', Math.max(.7, Math.min(1.62, (h / em - 5) / n)) + 'rem'); return h / em > 5 + n * 1.35; };
export const GOALS = [['ct', 'CT started', 25], ['lytic', 'Thrombolytic', 30], ['punct', 'Groin puncture', 90]];
export const tiles = (run, only) => el('div', { class: 'goals' }, (run.goals || GOALS).filter(g => !only || only.includes(g[0])).map(([k, t, g]) => { const v = run.marks[k]; return el('div', { class: v == null ? '' : v <= g ? 'ok' : 'late' }, el('span', { text: t }), el('b', { text: v == null ? '–' : `${Math.round(v)} min` }), el('small', { text: `goal ${g}` })); }));
/* what a run left behind, in a form that later parts can draw */
function record(s, starts) {
  const S = s.c.since, items = s.orders.filter(o => starts.has(o)).map(o => { const r = s.run.find(r => r.rec === o); return { id: o.id, lane: ACTIONS[o.id].who, t: short(o.id), from: starts.get(o) + S, to: (o.done ?? o.stopped ?? s.t) + S, live: !!r }; });
  if (s.at.angio != null) items.push({ lane: 'call', t: 'Team on the way', from: s.at.angio + S, to: Math.min(s.t, s.at.angio + 25) + S, soft: 1 });
  return { since: S, now: door(s), items: items.sort((a, b) => a.from - b.from), marks: { ct: s.st.ct == null ? null : s.st.ct + S, lytic: s.lytic ? s.lytic.t + S : null, punct: s.at.punct == null ? null : s.at.punct + S }, s };
}
const sync = (s, starts) => { for (const r of s.run) if (r.rec && !starts.has(r.rec)) starts.set(r.rec, r.from); };
/* what the board needs to know about a simulation. "bleed.js" has another one, for the first hours of a hemorrhage */
const READ = { blood: ['Is there blood on this CT?', ['No hemorrhage', 'Hemorrhage']], asp: ['ASPECTS on this CT?', ['6 to 10', '3 to 5', '0 to 2']], occ: ['Which artery is blocked?', OCC] };
export const STROKE = {
  caseOf, create, act, cancel, block, tick, sync, record, short, team: TEAM, goals: GOALS, now: door, redo: 'nihss',
  mon: ['Since arrival', 'Pressure', 'Heart, oxygen', 'Since last well'], vitals: s => [`${Math.floor(door(s) + 1e-6)} min`, bp(s), `${Math.round(s.v.hr)}, ${Math.round(s.v.spo2)}%`, has(s, 'lkw') ? span(onset(s)) : 'Ask'], hot: s => s.bp[0] >= (s.lytic ? 180 : 185) || s.bp[1] >= (s.lytic ? 105 : 110),
  // orders that need a number: the question, what is known, the choices, and what the large button does
  ask: {
    lytic: (s, k) => { const t = band(k.kg), a = Math.round(rightDose('alt', k.kg)), own = !!s.reads.blood; return ['Which drug, and how much?', has(s, 'wt') ? `Measured weight: ${k.kg} kg` : 'Nobody has weighed the patient yet.', [[`Tenecteplase ${t} mg`, { drug: 'tnk', mg: t, own }], [`Tenecteplase ${a} mg`, { drug: 'tnk', mg: a, own }], [`Alteplase ${a} mg in all`, { drug: 'alt', mg: a, own }]], 'Hold the drug']; },
    nic: () => ['Which systolic goal?', '', [['Just under 180', { goal: '175' }], ['130 to 140', { goal: '135' }]], 'Leave the pressure for now']
  },
  /* the next scan to read together: { q, title, h, opts, a, kind, z, mark, deep, answer }. The clock waits */
  read(s, o) {
    const k = s.c, q = (o.reads || ['blood', 'occ']).find(q => k.read[q] && !s.reads[q] && (q === 'occ' ? has(s, 'cta') && !has(s, 'ctarep') : has(s, 'ct') && !has(s, 'ctrep'))); if (!q) return null; const cta = q === 'occ';
    return { h: READ[q][0], opts: READ[q][1], a: k.read[q], kind: `code-${k.scan}${cta ? 'Cta' : 'Ct'}`, z: cta ? (o.z?.[1] ?? 18) : (o.z?.[0] ?? 12), title: cta ? 'CT angiogram' : 'Head CT', mark: cta, answer: v => read(s, q, v) };
  },
  known(s) { for (const k of ['blood', 'asp', 'occ']) if (has(s, k === 'occ' ? 'cta' : 'ct') && !s.reads[k] && s.c.read[k]) read(s, k, s.c.read[k]); }
};
/* one step of the clock, small enough that no task starts and ends unseen */
const step = (K, s, starts, dt) => { K.sync(s, starts); for (let d = dt; d > 1e-6 && !s.over; d -= .25) { K.tick(s, Math.min(.25, d)); K.sync(s, starts); } };

/* script: [id, option, test], the orders that the large button suggests. slow: one at a time, each after the last has ended */
function suggest(K, s, P) {
  const out = []; for (const q of P.script) { if (q.done) continue; const [id, , ok] = q, why = K.block(s, id); if (!(ok && why !== 'Done' && !ok(s)) && (why === 'Done' || why === 'In progress' || why === 'Already sent')) { q.done = 1; continue; } if (P.slow && (s.run.length || s.queue.length)) break; if (why || ok && !ok(s)) { if (P.slow) break; continue; } out.push(q); if (P.slow) break; } return out;
}
const scripts = q => q.map(x => [...x]);
/* the same code without a screen: an example run, or the way to the moment when something goes wrong */
export function auto(id, script, { slow = false, until = s => s.over, max = 120, kit: K = STROKE } = {}) {
  const s = K.create(K.caseOf(id)), starts = new Map(), P = { script: scripts(script), slow }; let stop = false;
  while (!s.over && !stop && s.t < max) { K.known?.(s); s.recheck = null; for (const q of suggest(K, s, P)) if (K.act(s, q[0], q[1]) === true) q.done = 1; step(K, s, starts, .5); stop = until(s); }
  return { s, starts, run: K.record(s, starts) };
}

/* The live code. o: { id, from (a run to continue), orders, script, slow, title, lead, reads, end(run) } */
export function code(c, o) {
  const K = o.kit || STROKE, k = K.caseOf(o.id), s = o.from?.s || K.create(k), starts = o.from?.starts || new Map(), P = { script: scripts(o.script), slow: o.slow }, alive = c.live, ID = 'code';
  let on = false, ask = null, over = false, last = 0, said = -1, sig = ''; const put = (id, t) => el('b', { id: 'c-' + id, text: t });
  const mon = el('div', { class: 'mon' }, K.mon.map((t, i) => el('div', {}, el('span', { text: t }), put('m' + i, '')))), more = el('div', { class: 'extra' }), team = el('div', { class: 'team', 'aria-live': 'polite' }), ch = el('div', { class: 'charts' }), foot = el('div');
  const node = el('div', { class: 'code' }, mon, team, ch, K.extra ? el('div', {}, more, foot) : foot), many = o.orders.flatMap(g => g[1]).length > 22, ctl = el('div', { class: many ? 'orders many' : 'orders' }), Q = q => node.querySelector('#c-' + q);
  const talk = l => el('p', { class: 'k-' + l.k }, el('b', { text: l.who ? K.team[l.who] : l.title }), ' ', l.who ? (l.k === 'bad' || !l.text ? l.title + '. ' : '') + l.text : l.text);
  function draw() {
    K.vitals(s).forEach((v, i) => { Q('m' + i).textContent = v; }); mon.children[1].classList.toggle('hot', K.hot(s));
    if (said !== s.log.length) { said = s.log.length; const L = s.log.filter(l => l.t > (o.from ? o.from.t0 - .01 : -1)), z = L.at(-1), who = L.slice(0, -1).filter(l => (l.who || l.k === 'bad') && s.t - l.t < 2.5).at(-1); team.replaceChildren(...[who, z].filter(Boolean).map(talk)); }
    const R = K.record(s, starts); foot.replaceChildren(tiles(R, o.goals)); const max = Math.max(K.span || 90, Math.ceil(K.now(s) / 15) * 15); if (K.extra) more.replaceChildren(K.extra(R, max)); for (const k of [1, .85]) { ch.replaceChildren(chart(R, max, k)); if (fit(ch.firstChild, ch.clientHeight)) break; } orders();
  }
  /* ---------- the orders ---------- */
  function orders() {
    if (ask) return; const n = o.orders.flatMap(g => g[1]).map(i => K.block(s, i)).join('|') + on + (K.rest ? K.rest(s) + '' + s.run.length : ''); if (n === sig) return; sig = n;
    ctl.replaceChildren(...(many ? [['', o.orders.flatMap(g => g[1])]] : o.orders).flatMap(([g, ids]) => [el('h3', { text: g }), el('div', {}, ids.map(id => { const w = K.block(s, id), b = el('button', { type: 'button', class: w === 'Done' || w === 'Already sent' || !w && id === K.redo && has(s, id) ? 'did' : w === 'In progress' ? 'run' : '', onclick: () => choose(id) }, K.short(id)); b.disabled = !!w; if (w) b.title = w; return b; }))])); buttons();
  }
  const box = (...x) => { ctl.replaceChildren(el('div', { class: 'askbox' }, ...x.filter(Boolean))); sig = ''; }, B = (t, f, cls = '') => el('button', { type: 'button', class: cls, text: t, onclick: f });
  const close = () => { ask = null; sig = ''; last = performance.now(); if (!over) { c.show(ID); draw(); } };
  function choose(id) {
    if (over || ask) return;
    const A = K.ask[id]?.(s, k); if (A) { ask = 'pick'; box(el('h3', { text: A[0] }), A[1] && el('p', { text: A[1] }), ...A[2].map(([t, opt]) => B(t, () => order(id, opt))), B('Not yet', close, 'alt')); c.go(A[3], close); return; }
    order(id);
  }
  function order(id, opt) { const no = K.act(s, id, opt); ask = null; if (Array.isArray(no)) return object(id, opt, no); K.sync(s, starts); if (!on && !over) play(true); close(); }
  function object(id, opt, no) {
    ask = 'no'; c.show(ID); const hold = () => { K.cancel(s, id, no); close(); }; box(el('h3', { text: `Wait: ${low(K.short(id))}?` }), ...no.map(x => el('p', {}, el('b', { text: K.team[x.who] + ': ' }), x.text)), B('Go ahead anyway', () => { K.act(s, id, opt, true); K.sync(s, starts); close(); }, 'alt')); c.go('Hold the order', hold);
  }
  /* ---------- reading the scans together. The clock waits. ---------- */
  function reading() {
    const q = K.read(s, o); if (!q) return false; ask = 'read';
    const A = Scan(q.kind, q.z, q.title); c.show('scan', el('div', { class: 'scans' }, A.box)); let set = false; const mark = q.mark && o.mark !== false;
    const say = v => { if (set) return; set = true; q.answer(v); const right = v === q.a; if (mark && right) { A.mark(); box(el('h3', { text: v + '.' }), el('p', { text: 'The clock runs on.' })); c.go('Back to the code', close); } else if (o.deep && (!right || q.note)) { box(el('h3', { text: right ? v + '.' : 'Look again.' }), !right && el('p', { text: `The answer is: ${low(q.a)}.` }), q.note && el('p', { text: q.note })); if (q.mark) A.mark(); c.go('Back to the code', close); } else close(); };
    box(el('h3', { text: q.h }), ...q.opts.map(v => B(v, () => say(v)))); c.go('Show the answer', () => say(q.a)); return true;
  }
  /* ---------- the clock ---------- */
  function play(v) { on = v; last = performance.now(); sig = ''; orders(); }
  const after = () => { if (s.recheck) { const { id, opt, P: no } = s.recheck; s.recheck = null; object(id, opt, no); return; } if (s.over) return finish(); if (!ask) reading(); };
  const id = setInterval(() => { if (!alive()) return clearInterval(id); const t = performance.now(), dt = Math.min(1, (t - last) / 1000); last = t; if (!on || ask || over || document.hidden) return; step(K, s, starts, dt / (o.pace || 3)); draw(); after(); }, 250); c.later(() => clearInterval(id));
  /* to the next result, or five minutes when nothing is running */
  const news = () => s.log.filter(l => l.title !== 'Waiting for orders').length;
  function ahead() { const n = news(), from = s.t; while (!s.over && news() === n && s.t < from + (s.run.length || s.later.length ? 30 : 5) && !s.recheck) step(K, s, starts, .5); draw(); after(); }
  function hint() { const L = suggest(K, s, P); if (!L.length) return ahead(); if (!on) { on = true; last = performance.now(); } for (const q of L) { const r = K.act(s, q[0], q[1]); q.done = 1; if (Array.isArray(r)) { object(q[0], q[1], r); return; } } K.sync(s, starts); draw(); }
  function buttons() { if (ask || over) return; const L = suggest(K, s, P), idle = !s.run.length && !s.queue.length; c.go(L.length ? P.slow ? 'Suggest an order' : 'Suggest orders' : idle && P.script.every(q => q.done) && (K.rest ? K.rest(s) : !s.sent && !s.later.length) ? 'Stop the clock' : 'Skip ahead', () => { const l = panelLabel(); l === 'Stop the clock' ? finish() : hint(); }, B(on ? 'Pause' : 'Run', () => play(!on), 'alt'), B('End', finish, 'alt')); }
  const panelLabel = () => document.querySelector('#panel .go').textContent;
  function finish() { if (over) return; over = true; on = false; ask = 'over'; c.show(ID); draw(); clearInterval(id); ctl.replaceChildren(); o.end(K.record(s, starts)); }
  c.show(ID, node); c.add(ctl); draw(); K.sync(s, starts); return { s, play };
}
