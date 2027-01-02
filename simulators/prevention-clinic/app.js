import { BP, DRUGS, EVER, KINDS, LDL, LIPIDS, PROCS, STATINS, TESTS, alerts, antiplatelet, blank, carotid, grade, pfo, timing } from './logic.js?v=20261231titles';
import { CASES, EV, GROUPS, SRC } from './cases.js?v=20261231titles';

const $ = s => document.querySelector(s);
const put = (n, ...k) => { n.replaceChildren(...k.flat(9).filter(x => x != null && x !== false)); return n; };
const el = (tag, at = {}, ...k) => { const n = document.createElement(tag); for (const [a, v] of Object.entries(at)) { if (v == null || v === false) continue; a.startsWith('on') ? n[a] = v : a === 'class' ? n.className = v : a === 'style' ? n.style.cssText = v : n.setAttribute(a, v === true ? '' : v); } n.append(...k.flat(9).filter(x => x != null && x !== false)); return n; };
const btn = (text, onclick, at = {}) => el('button', { type: 'button', onclick, ...at }, text);
const pick = (label, value, opts, set, at = {}) => { const s = el('select', { 'aria-label': label, onchange: e => set(e.target.value), ...at }, opts.map(([v, t]) => el('option', { value: v, selected: String(v) === String(value) }, t))); return s; };
/* A row of choices of which one is on. */
const seg = (label, value, opts, set) => el('div', { class: 'choice', role: 'group', 'aria-label': label }, el('h4', {}, label), el('div', { class: 'seg' }, opts.map(([v, t]) => btn(t, () => set(v), { 'aria-pressed': String(String(v) === String(value)), 'data-k': label + v }))));
const cite = keys => el('p', { class: 'cite' }, keys.map(k => { const s = SRC[k]; return el('a', { href: url(s[2]), target: '_blank', rel: 'noopener' }, s[0]); }));
const url = d => d.startsWith('http') ? d : 'https://doi.org/' + d;

/* ---------- state ---------- */
const KEY = 'secondary-prevention-clinic';
let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage is optional */ }
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, [ok, all, harm]]) => [k, harm ? 0 : ok / all])); record(); // an unsafe plan scores 0
const save = () => { record(); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* storage is optional */ } };
const S = { view: 'clinic', id: null, plan: null, step: 'plan', tool: 'ap', T: {
  ap: { cause: 'laa', sev: 'minor', hrs: 24, lysis: false }, ti: { size: 'small', bleed: 'none' },
  ca: { sten: 75, near: false, sym: 'same', sex: 'm', days: 5 }, pf: { age: 38, htn: false, dm: false, prior: false, smoke: false, cortex: true, shunt: true, asa: false, other: false } } };
const caseOf = id => CASES.find(c => c.id === id), when = c => c.id === 'lobar' ? 'bleed' : 'stroke';

/* ---------- scans ---------- */
const W = 208, H = 252, sheets = {};
const sheet = f => sheets[f] ??= fetch('scans/' + f).then(r => { if (!r.ok) throw Error(f); return r.blob(); }).then(b => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(b); }));
const tile = (cv, img, z) => cv.getContext('2d').drawImage(img, z % 6 * W, Math.floor(z / 6) * H, W, H, 0, 0, W, H);
const thumb = c => { const cv = el('canvas', { width: W, height: H, 'aria-hidden': 'true' }); sheet(c.fig ? 'lobar.jpg' : c.scan[0] + '.webp').then(i => c.fig ? cv.getContext('2d').drawImage(i, 0, 0, 257, 311, 0, 0, W, H) : tile(cv, i, c.scan[2])).catch(() => {}); return cv; };
function viewer(name, n, best, alt) {
  let z = best; const cv = el('canvas', { width: W, height: H, tabindex: '0', role: 'img', 'aria-label': alt + ' Arrow keys change the slice.' }), r = el('input', { type: 'range', min: 0, max: n - 1, value: z, 'aria-label': 'Slice', oninput: e => go(+e.target.value) }), lab = el('span', { class: 'lvl' }), msg = el('p', { class: 'msg', role: 'status' }, 'Loading the scan');
  const go = v => { z = Math.max(0, Math.min(n - 1, v)); r.value = z; lab.textContent = `Slice ${z + 1} of ${n}`; sheet(name + '.webp').then(i => { msg.hidden = true; tile(cv, i, z); }).catch(() => { msg.textContent = 'The scan did not load. The report is below.'; }); };
  cv.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go(z + d); } }; go(z);
  return el('div', { class: 'viewer' }, el('div', { class: 'screen', 'data-img': 'real' }, cv, el('b', { class: 'r' }, 'R'), el('b', { class: 'l' }, 'L'), lab, msg), el('div', { class: 'row' }, btn('−', () => go(z - 1), { 'aria-label': 'Lower slice' }), r, btn('+', () => go(z + 1), { 'aria-label': 'Higher slice' })));
}

/* ---------- prevention calendar ---------- */
const AX = [[0, 0], [7, .16], [14, .28], [21, .38], [90, .62], [180, .8], [365, 1]], X = d => { if (d >= 365) return 100; const i = AX.findIndex(a => d < a[0]), [a, b] = [AX[i - 1], AX[i]]; return 100 * (a[1] + (d - a[0]) / (b[0] - a[0]) * (b[1] - a[1])); };
const span = (m, i) => i === 'hep' && m[1] === 7 ? 'about a week' : m[1] >= EVER ? 'long term' : { 21: '21 days', 90: '90 days', 180: '6 months' }[m[1]] || m[1] + ' days';
const axis = () => el('div', { class: 'axis', 'aria-hidden': 'true' }, [[0, 'Today'], [7, '1 wk'], [21, '3 wk'], [90, '3 mo'], [180, '6 mo']].map(([d, t]) => el('span', { style: `left:${X(d)}%` }, t)));
const bar = (i, m) => el('div', { class: 'lane' }, el('i', { class: 'k-' + DRUGS[i].k + (m[1] >= EVER ? ' ever' : ''), style: `left:${X(m[0])}%;width:${Math.max(2, X(m[0] + m[1]) - X(m[0]))}%` }));
const order = p => Object.keys(DRUGS).filter(i => p.meds[i]);
const startText = (m, c) => m[0] === 0 ? 'from today' : c ? `from day ${c.day + m[0]} after the ${when(c)}` : `from day ${m[0]}`;
const calendar = (p, c) => { const ids = order(p); return ids.length ? el('div', { class: 'cal still' }, axis(), ids.map(i => el('div', { class: 'med' }, el('p', {}, el('b', {}, DRUGS[i].t), el('span', {}, `${startText(p.meds[i], c)}, ${span(p.meds[i], i)}`)), bar(i, p.meds[i])))) : el('p', { class: 'none' }, 'No antiplatelet and no anticoagulant.'); };

/* ---------- pages ---------- */
function draw(keep) {
  const y = scrollY, f = keep && document.activeElement?.dataset?.k;
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.v === S.view ? 'page' : 'false'));
  window.Neurountangled?.at?.(S.view === 'tools' ? null : S.id);
  put($('main'), S.view === 'tools' ? tools() : S.id ? visit() : lobby());
  if (keep) { scrollTo(0, y); if (f) [...document.querySelectorAll('[data-k]')].find(b => b.dataset.k === f)?.focus({ preventScroll: true }); }
  else { scrollTo(0, 0); const h = $('main h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
}
const go = o => { Object.assign(S, o); draw(); };
const see = id => go({ view: 'clinic', id, plan: blank(caseOf(id)), step: 'plan' });
const next = () => { const rest = CASES.filter(c => !done[c.id] && c.id !== S.id), pool = rest.length ? rest : CASES.filter(c => c.id !== S.id); see(pool[Math.floor(Math.random() * pool.length)].id); };

function lobby() {
  const n = Object.keys(done).filter(caseOf).length;
  return [el('div', { class: 'intro' }, el('div', {}, el('h2', {}, 'Plan the treatment that prevents the next stroke'), el('p', {}, 'The cause has been worked out, as far as it can be. Choose the drugs, when each one starts and stops, any procedure, and the goals. Then see how your plan compares with the evidence.'),
    el('div', { class: 'btns' }, btn('See the next patient', next, { class: 'go' }), n > 0 && btn('Clear my results', () => { done = {}; save(); draw(); }, { class: 'ghost' }))), n > 0 && el('p', { class: 'tally' }, el('b', {}, `${n} of ${CASES.length}`), ' patients seen')),
  GROUPS.map(([g, t]) => el('section', { class: 'group' }, el('h3', {}, t), el('div', { class: 'cards' }, CASES.filter(c => c.g === g).map(c => btn([thumb(c), el('span', {}, el('b', {}, c.topic), el('small', {}, c.who), done[c.id] && el('small', { class: 'seen' }, done[c.id][2] ? 'Last plan: not safe yet' : `Last plan: ${done[c.id][0]} of ${done[c.id][1]} fit`))], () => see(c.id))))))];
}

function visit() {
  const c = caseOf(S.id), look = c.fig ? el('div', { class: 'viewer' }, figure()) : viewer(...c.scan, 'Diffusion MRI. ' + c.look);
  return el('div', { class: 'work' + (S.step === 'review' ? ' after' : '') }, el('div', { class: 'left' }, look, el('p', { class: 'look' }, c.look)),
    el('div', { class: 'right' }, S.step === 'review' ? review(c) : S.step === 'scan' ? [chart(c), repeatScan(c)] : [chart(c), sheetOf(c)]));
}
const figure = () => { const i = el('img', { 'data-img': 'real', alt: 'Brain MRI in several slices: FLAIR on top and SWI below, with lobar hemorrhages and microbleeds', width: 793, height: 623 }); sheet('lobar.jpg').then(s => { i.src = s.src; }).catch(() => {}); return i; };
const chart = c => el('section', {}, el('h2', {}, c.who), el('p', { class: 'when' }, c.when), el('p', { class: 'story' }, c.story), el('dl', { class: 'facts' }, c.facts.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))));

function sheetOf(c) {
  const p = S.plan, set = f => { f(); S.ask = null; draw(true); }, needs = t => c.rules.some(r => r.t === t);
  const starts = i => { const s = p.meds[i][0], days = [...new Set([2, 4, 7, 14, 21, 30].map(d => d - c.day).filter(d => d > 0).concat(c.day > 14 ? [7, 14, 30] : [], s))].filter(Boolean).sort((a, b) => a - b); return [[0, 'Start today'], ...days.map(d => [d, `Start on day ${c.day + d}`])]; };
  const stops = i => [...(i === 'hep' ? [[7, c.aps ? 'Stop when INR is in range' : 'Stop after 7 days']] : []), [21, 'Stop after 21 days'], [30, 'Stop after 30 days'], [90, 'Stop after 90 days'], [180, 'Stop after 6 months'], [EVER, 'Long term']], ids = order(p);
  return el('section', { class: 'sheet' }, el('h3', { class: 'sub' }, 'Prevention calendar'),
    el('p', { class: 'hint' }, `Today is day ${c.day} after the ${when(c)}. ` + (c.now.length ? 'The current medicine is already on it. Change it, remove it or add to it.' : 'The patient takes no antiplatelet and no anticoagulant now.')),
    el('div', { class: 'cal' }, ids.length > 0 && axis(), ids.map(i => el('div', { class: 'med' }, el('p', {}, el('b', {}, DRUGS[i].t), el('span', {}, DRUGS[i].d, c.now.includes(i) && ' · taking now')), bar(i, p.meds[i]),
      el('div', { class: 'sel' }, pick(DRUGS[i].t + ' start', p.meds[i][0], starts(i), v => set(() => { p.meds[i][0] = +v; }), { 'data-k': i + 's' }), pick(DRUGS[i].t + ' stop', p.meds[i][1], stops(i), v => set(() => { p.meds[i][1] = +v; }), { 'data-k': i + 'e' }), btn('Remove', () => set(() => { delete p.meds[i]; }), { 'aria-label': 'Remove ' + DRUGS[i].t })))), !ids.length && el('p', { class: 'none' }, 'Nothing on the calendar.')),
    el('div', { class: 'add' }, Object.entries(KINDS).map(([k, t]) => { const l = Object.keys(DRUGS).filter(i => DRUGS[i].k === k && !p.meds[i]); return l.length > 0 && el('div', {}, el('h4', {}, 'Add: ' + t.toLowerCase().replace('xia', 'XIa')), el('div', { class: 'seg' }, l.map(i => btn([DRUGS[i].t.replace(', low dose', ''), el('small', {}, DRUGS[i].d)], () => set(() => { p.meds[i] = [0, i === 'hep' ? 7 : EVER]; }), { 'data-k': 'add' + i })))); })),
    seg('Procedure', p.proc, Object.entries(PROCS), v => set(() => { p.proc = v; })),
    p.proc === 'car' && seg('When', p.when, [['soon', 'This week'], ['late', 'In six weeks']], v => set(() => { p.when = v; })),
    el('div', { class: 'choice', role: 'group', 'aria-label': 'Tests' }, el('h4', {}, 'Tests, only if they would change the plan'), el('div', { class: 'seg' }, Object.entries(TESTS).map(([i, [t]]) => btn(t, () => set(() => { p.tests = p.tests.includes(i) ? p.tests.filter(x => x !== i) : [...p.tests, i]; }), { 'aria-pressed': String(p.tests.includes(i)), 'data-k': 't' + i })))),
    needs('Blood pressure goal') && seg('Blood pressure goal, mmHg', p.bp, Object.entries(BP).reverse(), v => set(() => { p.bp = v; })),
    needs('LDL goal') && seg('LDL goal, mg/dL', p.ldl, Object.entries(LDL).reverse(), v => set(() => { p.ldl = v; })),
    needs('Cholesterol drugs') && [seg('Statin', p.statin, Object.entries(STATINS).map(([k, [t, d]]) => [k, [t, el('small', {}, d)]]), v => set(() => { p.statin = v; })),
      el('div', { class: 'choice', role: 'group', 'aria-label': 'Other cholesterol drugs' }, el('h4', {}, 'Other cholesterol drugs, only if needed today'), el('div', { class: 'seg' }, Object.entries(LIPIDS).map(([i, [t, d]]) => btn([t, el('small', {}, d)], () => set(() => { p.lip = p.lip.includes(i) ? p.lip.filter(x => x !== i) : [...p.lip, i]; }), { 'aria-pressed': String(p.lip.includes(i)), 'data-k': 'l' + i }))))],
    S.ask ? el('div', { class: 'box stop', role: 'alert' }, el('h3', {}, 'Before you sign'), el('ul', {}, S.ask.map(a => el('li', {}, el('b', {}, a.who + ': '), a.text))), el('div', { class: 'btns' }, btn('Change the plan', () => { S.ask = null; draw(true); $('.sheet').scrollIntoView(); }, { class: 'go' }), btn('Sign anyway', () => sign(c))))
      : el('div', { class: 'btns' }, btn('Sign the plan', () => { const a = alerts(p, c); if (!a.length) return sign(c); S.ask = a; draw(true); $('.stop').scrollIntoView({ block: 'center' }); $('.stop .go').focus({ preventScroll: true }); }, { class: 'go', 'data-k': 'sign' }), btn('Leave this patient', () => go({ id: null, ask: null }), { class: 'ghost' })));
}
/* A result comes back while the plan runs (repeat CT, INR), and the learner has to act on it. */
function repeatScan(c) {
  const p = S.plan, ac = Object.keys(p.meds).filter(i => DRUGS[i].k === 'ac'), day = c.day + Math.min(...ac.map(i => p.meds[i][0])), act = go => () => { p.go = go; sign(c); };
  return el('section', { class: 'sheet' }, el('h3', { class: 'sub' }, c.chk.title || `Day ${day - 1}: the repeat CT is back`), el('p', {}, c.scans[p.scan].report), el('p', { class: 'hint' }, c.chk.ask || `You planned ${ac.map(i => DRUGS[i].t.toLowerCase()).join(' and ')} from day ${day}. What now?`),
    el('div', { class: 'btns' }, btn(c.chk.go[0], act('start'), { class: 'go' }), btn(c.chk.go[1], act('wait'), { class: 'go' })));
}
function sign(c) { const { R } = grade(S.plan, c);
  if (c.scans && !S.plan.go && (c.need || []).every(t => S.plan.tests.includes(t)) && Object.keys(S.plan.meds).some(i => DRUGS[i].k === 'ac') && !R.some(r => r.harm)) { S.plan.scan = Math.floor(Math.random() * c.scans.length); return go({ step: 'scan', ask: null }); }
  window.Neurountangled?.tried?.(c.id, R.some(r => r.harm) ? 0 : R.filter(r => r.ok === 2).length / R.length); done[c.id] = [R.filter(r => r.ok === 2).length, R.length, R.filter(r => r.harm).length]; save(); go({ step: 'review', ask: null }); }

const bars = e => el('figure', { class: 'ev' }, el('figcaption', {}, e.t), e.sets.map(([t, rows]) => { const top = Math.max(...e.sets.flatMap(s => s[1].map(r => r[1]))); return el('div', { class: 'set' }, el('h4', {}, t), rows.map(([a, v, note], i) => el('div', { class: 'b' + (i ? ' two2' : '') }, el('span', {}, a), el('div', {}, el('i', { style: `width:${v / top * 100}%` })), el('b', {}, v + (e.unit ?? '%'), note && el('small', {}, ' ' + note))))); }), e.note && el('p', {}, e.note), cite([e.ref]));
const WORD = [['bad', 'Change'], ['warn', 'Debatable'], ['ok', 'Fits']];
function review(c) {
  const { R, spare, option } = grade(S.plan, c), n = R.filter(r => r.ok === 2).length, bad = R.filter(r => r.ok === 0), harm = R.filter(r => r.harm).length, risks = [...new Set(bad.filter(r => !r.riskIf || r.riskIf(S.plan)).map(r => r.risk).filter(Boolean))], evs = [...new Set(R.map(r => r.ev).filter(Boolean))];
  return [el('section', {}, el('h2', {}, harm ? 'This plan is not safe yet' : bad.length ? `${n} of ${R.length} decisions fit the evidence` : n === R.length ? 'Your plan fits the evidence' : 'A reasonable plan, with a debatable choice'), el('p', { class: 'when' }, `${c.topic}. ${c.who}.` + (harm ? ` ${n} of ${R.length} decisions fit the evidence, but ${harm === 1 ? 'one choice' : harm + ' choices'} could harm the patient.` : ''))),
    risks.length > 0 && el('section', { class: 'harm' }, el('h3', {}, 'What this plan risks'), el('ul', {}, risks.map(r => el('li', {}, r)))),
    el('ul', { class: 'rev' }, [...R].sort((a, b) => a.ok - b.ok || !!b.harm - !!a.harm).map(r => el('li', {}, el('b', { class: WORD[r.ok][0] }, WORD[r.ok][1]), el('div', {}, el('h3', {}, r.t), (r.ok === 1 && r.mid || / goal$/.test(r.t) && !S.plan[r.t[0] === 'L' ? 'ldl' : 'bp'] && 'No goal was set.') && el('p', {}, r.mid && r.ok === 1 ? r.mid : 'No goal was set.'), el('p', {}, r.why), r.ref?.length > 0 && cite(r.ref)))),
      spare.map(s => el('li', {}, el('b', { class: 'warn' }, 'Not needed'), el('div', {}, el('h3', {}, s.t), el('p', {}, s.why))))),
    el('section', { class: 'pair' }, el('div', {}, el('h3', {}, 'Your plan'), planText(S.plan, c)), el('div', {}, el('h3', {}, 'One plan that fits'), planText(c.best, c))),
    evs.length > 0 && el('section', {}, el('h3', { class: 'sub' }, 'What the trials found'), el('div', { class: 'evs' }, evs.map(e => bars(EV[e])))),
    option && el('div', { class: 'box' }, el('h3', {}, 'Asundexian was also an option'), el('p', {}, 'This factor XIa inhibitor was approved in the United States in November 2026, to add to antiplatelets after a stroke that did not come from the heart. This patient fits. In the trial, 6.2% had another ischemic stroke against 8.4% on placebo, with similar major bleeding. The 2026 stroke guideline was written before this trial and makes no recommendation on it, so leaving it out does not lower your result. Follow your local policy.'), whoXi()),
    el('div', { class: 'box' }, el('h3', {}, 'Also today'), el('p', {}, c.also), c.alsoRef && cite(c.alsoRef)),
    el('div', { class: 'btns' }, btn('Next case', next, { class: 'go' }), btn('Try again', () => see(c.id), { class: 'ghost' }), c.tool && btn('Open in the decision tool', () => { S.T[c.tool[0]] = { ...c.tool[1] }; go({ view: 'tools', tool: c.tool[0] }); }, { class: 'ghost' }), btn('All patients', () => go({ id: null }), { class: 'ghost' }))];
}
const planText = (p, c) => [calendar(p, c), el('p', { class: 'rest' }, [PROCS[p.proc] + (p.proc === 'car' ? (p.when === 'soon' ? ', this week' : ', in six weeks') : ''), ...p.tests.map(t => TESTS[t][0]), p.bp && 'Blood pressure ' + BP[p.bp].toLowerCase(), p.ldl && 'LDL ' + LDL[p.ldl].toLowerCase(), p.statin && p.statin !== 'none' && STATINS[p.statin][0], ...(p.lip || []).map(i => LIPIDS[i][0])].filter(Boolean).join('. ') + '.')];

/* ---------- decision tools ---------- */
const TOOLS = { ap: ['Antiplatelets', 'One antiplatelet or two, and for how long?', toolAp], ti: ['Anticoagulant timing', 'When to start after a stroke with atrial fibrillation?', toolTi], ca: ['Carotid', 'Does this carotid need a procedure?', toolCa], pf: ['PFO', 'Did the PFO cause the stroke, and does closure help?', toolPf] };
function tools() {
  const [, q, f] = TOOLS[S.tool], [form, out] = f(S.T[S.tool]);
  return [el('div', { class: 'tabs', role: 'group', 'aria-label': 'Decision tool' }, Object.entries(TOOLS).map(([k, [t]]) => btn(t, () => { S.tool = k; draw(true); }, { 'aria-pressed': String(k === S.tool), 'data-k': 'tab' + k }))), el('h2', { class: 'q' }, q), el('div', { class: 'tool' }, el('div', { class: 'form' + (S.tool === 'pf' ? ' pairs' : '') }, form), el('div', { class: 'out', 'aria-live': 'polite' }, out))];
}
const set = (k, f = x => x) => v => { S.T[S.tool][k] = f(v); draw(true); };
const yes = [['true', 'Yes'], ['false', 'No']], bool = v => v === 'true';
const answer = (o, ...k) => [el('h3', { class: 'ans' }, o.head), el('p', {}, o.why), k, cite(o.ref)];
/* A slider that redraws only the answer while it moves. */
const slide = (label, k, min, max, unit) => { const T = S.T[S.tool], o = el('output', {}, T[k] + unit); return el('label', { class: 'slide' }, el('h4', {}, label, ' ', o), el('input', { type: 'range', min, max, value: T[k], 'data-k': k, oninput: e => { T[k] = +e.target.value; o.textContent = T[k] + unit; put($('.out'), TOOLS[S.tool][2](T)[1]); } })); };
/* Who the label and the trial covered, next to the places that offer asundexian. */
const whoXi = () => el('details', { class: 'who' }, el('summary', {}, 'Who can take asundexian?'), el('ul', {}, [
  ['US label', 'Adults with a recent stroke that did not come from the heart, NIHSS 15 or less, or a high-risk TIA. Always together with an antiplatelet. Approved in the United States in November 2026. Check the label where you work.'],
  ['The trial asked for more', 'A start within 72 hours, and an ABCD2 score of 6 or 7 for a TIA. Also one of these: an infarct on the scan that is not lacunar, plaque of any degree in the neck or brain arteries or the aortic arch, or known coronary disease, peripheral artery disease or carotid narrowing of 50% or more.'],
  ['Not studied', 'People with atrial fibrillation or another reason for an anticoagulant, and people with active bleeding, including a hematoma on the brain scan.'],
  ['Bleeding', 'Major bleeding was similar over the whole trial, 1.9% against 1.7%. In the first 90 days the rate was 4.5 against 3.1 per 100 patient-years, a difference that could be chance. Over age 75 it was 2.6 against 1.7, and after a high-risk TIA 2.9 against 1.0. Stomach and bowel bleeding was more common, 2.7 against 2.1, and most of it was not major.'],
  ['Hold or avoid', 'Wait at least 24 hours after a thrombolytic, and stop at least 24 hours before a planned procedure. Avoid it with drugs that strongly speed up its breakdown, such as carbamazepine. It is not advised in moderate or severe liver disease, or while breastfeeding and for 5 days after the last dose. If atrial fibrillation is found later, stop it for good.'],
].map(([t, d]) => el('li', {}, el('b', {}, t + '. '), d))), cite(['oceanic', 'label']));
function toolAp(T) {
  const o = antiplatelet(T);
  return [[seg('Likely cause', T.cause, [['laa', 'Artery plaque in the neck or aorta'], ['icas', 'Brain artery narrowed 70 to 99%'], ['lac', 'Small-vessel disease']], set('cause')), seg('How severe?', T.sev, [['low', 'TIA, ABCD2 0 to 3'], ['tia', 'TIA, ABCD2 4 or more'], ['minor', 'Stroke, NIHSS 0 to 3'], ['mild', 'NIHSS 4 or 5'], ['more', 'NIHSS 6 or more']], set('sev')), seg('Time since it began', T.hrs, [[24, 'Within 24 hours'], [72, '24 to 72 hours'], [99, 'Later']], set('hrs', Number)), seg('Thrombolytic given?', T.lysis, yes, set('lysis', bool)), el('p', { class: 'hint' }, 'For people without atrial fibrillation or another reason for an anticoagulant.')],
    answer(o, calendar({ meds: o.meds }), el('p', { class: 'aside' }, o.xi), whoXi())];
}
function toolTi(T) {
  const o = timing(T), sc = { small: ['afsmall', 20, 12, 'Small infarct in the left frontal lobe.'], mid: ['afmid', 24, 14, 'Moderate infarct.'], large: ['afbig', 21, 13, 'Large infarct in the right middle cerebral artery territory.'] }[T.size], x = d => d / 28 * 100;
  return [[seg('Size of the infarct', T.size, [['small', 'Small, 1.5 cm or less'], ['mid', 'Moderate, part of one territory'], ['large', 'Large, a whole territory']], set('size')), seg('Blood on the CT', T.bleed, [['none', 'None'], ['spots', 'Small spots'], ['clot', 'Hematoma in the infarct']], set('bleed')), viewer(...sc)],
    [answer(o, el('div', { class: 'days', role: 'img', 'aria-label': `Suggested start: day ${o.from} to ${o.to} after the stroke` }, el('div', { class: 'lane' }, el('i', { style: `left:${x(o.from)}%;width:${Math.max(4, x(o.to) - x(o.from))}%` }), o.late && el('i', { class: 'late', style: `left:${x(12)}%;width:${x(2)}%` })), el('div', { class: 'axis' }, [0, 4, 7, 14, 21, 28].map(d => el('span', { style: `left:${x(d)}%` }, d ? 'Day ' + d : 'Stroke')))), o.late && el('p', { class: 'aside' }, 'The lighter mark is day 12 to 14, the later group in ELAN.'), el('p', { class: 'aside' }, 'Use a direct oral anticoagulant at full dose, unless the label calls for less. For a mechanical valve or moderate to severe mitral stenosis, use warfarin.')), bars(EV.catalyst)]];
}
const artery = (s, near) => { const w = 34, g = Math.max(1.6, w * (1 - (near ? 97 : s) / 100)), far = near ? 9 : w * .82, y = 80, e = v => v.toFixed(1); return `<svg viewBox="0 0 420 160" role="img" aria-label="Carotid artery, ${near ? 'nearly closed and collapsed beyond the plaque' : s + '% narrowed'}"><path class="wall" d="M0 ${y - w - 7}H420V${y + w + 7}H0Z"/><path class="plaque" d="M90 ${y - w}C140 ${y - w} 150 ${e(y - g)} 200 ${e(y - g)}S270 ${e(y - far)} 320 ${e(y - far)}H420V${y - w}ZM90 ${y + w}C140 ${y + w} 150 ${e(y + g)} 200 ${e(y + g)}S270 ${e(y + far)} 320 ${e(y + far)}H420V${y + w}Z"/><path class="blood" d="M0 ${y - w}H90C140 ${y - w} 150 ${e(y - g)} 200 ${e(y - g)}S270 ${e(y - far)} 320 ${e(y - far)}H420V${e(y + far)}H320C270 ${e(y + far)} 250 ${e(y + g)} 200 ${e(y + g)}S140 ${y + w} 90 ${y + w}H0Z"/></svg>`; };
const dots = n => el('div', { class: 'dots', role: 'img', 'aria-label': `About ${n} of 100 people` }, Array.from({ length: 100 }, (_, i) => el('i', { class: i < n && 'on' })));
function toolCa(T) {
  const o = carotid(T), a = el('div', { class: 'artery' }); a.innerHTML = artery(T.sten, T.near); const n = Math.round(o.arr || 0);
  return [[slide('Narrowing', 'sten', 0, 99, '%'), seg('Nearly closed, with a collapsed artery beyond?', T.near, yes, set('near', bool)), seg('Did this artery cause the stroke or TIA?', T.sym, [['same', 'Yes'], ['none', 'No']], set('sym')), T.sym === 'same' && seg('Sex', T.sex, [['f', 'Female'], ['m', 'Male']], set('sex')), T.sym === 'same' && slide('Days since the last symptoms', 'days', 0, 180, '')],
    [a, answer(o, o.go > 0 && n > 0 && T.days <= 84 && [dots(n), el('p', { class: 'aside' }, `Of 100 people like this, revascularization prevented about ${n} strokes over 5 years in the pooled trials, after counting the strokes and deaths it caused. Those trials used surgery and predate modern medicines.`)])]];
}
function toolPf(T) {
  const o = pfo(T), q = (t, k) => seg(t, T[k], yes, set(k, bool));
  return [[slide('Age', 'age', 18, 80, ' years'), q('Hypertension', 'htn'), q('Diabetes', 'dm'), q('Earlier stroke or TIA', 'prior'), q('Smokes', 'smoke'), q('Infarct reaches the cortex', 'cortex'), q('Large shunt', 'shunt'), q('Atrial septal aneurysm', 'asa'), q('Another cause was found', 'other')],
    answer(o, el('div', { class: 'score' }, el('p', {}, el('b', {}, o.rope), ' of 10 RoPE score'), el('p', {}, el('b', {}, o.cls[0].toUpperCase() + o.cls.slice(1)), ' cause of the stroke, by PASCAL')), el('ul', { class: 'parts' }, o.parts.map(([t, v, m]) => el('li', {}, el('span', {}, t), el('b', {}, `${v} of ${m}`)))), !T.other && [el('h4', {}, 'In the pooled trials, for this group'), el('ul', { class: 'parts' }, el('li', {}, el('span', {}, 'Stroke rate with closure, against medicine alone'), el('b', {}, o.hr > 1 ? 'No lower' : `${Math.round((1 - o.hr) * 100)}% lower`)), el('li', {}, el('span', {}, 'Strokes prevented per 100 people in 2 years'), el('b', {}, o.arr > 0 ? o.arr : 'None')), el('li', {}, el('span', {}, 'Extra late atrial fibrillation per 100 people'), el('b', {}, o.af)))])];
}

/* ---------- start ---------- */
put($('#src'), Object.values(SRC).map(([, t, d]) => el('li', {}, t + '. ', el('a', { href: url(d), target: '_blank', rel: 'noopener' }, d.startsWith('http') ? new URL(d).hostname.replace('www.', '') : 'doi:' + d))));
document.querySelectorAll('nav button').forEach(b => { b.onclick = () => go(b.dataset.v === 'clinic' ? { view: 'clinic', id: S.view === 'clinic' ? null : S.id, ask: null } : { view: b.dataset.v }); });
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ view: S.view, id: S.id, plan: S.plan, step: S.step, tool: S.tool, T: S.T }));
const start = old => { if (old && (!old.id || caseOf(old.id))) Object.assign(S, old); if (S.plan && !PROCS[S.plan.proc]) S.plan.proc = 'car'; draw(); };
hot?.ready ? hot.ready(start) : start();
if (location.hostname === '127.0.0.1') window.sim = { S, CASES, draw, see, sign, caseOf };
