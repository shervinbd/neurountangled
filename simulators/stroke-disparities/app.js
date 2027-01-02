import { REFS, short } from './refs.js';
import { LEVERS, START, path, fewer, span, clock, DRUG_LIMIT } from './logic.js';
import { WAITS, BESIDE, ASKS, GAPS, VERDICTS, FIXES } from './content.js';

const $ = id => document.getElementById(id), main = document.querySelector('main');
const el = (tag, props = {}, ...kids) => { const n = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (v != null && v !== false) k in n && k !== 'style' && k !== 'role' ? n[k] = v : n.setAttribute(k, v === true ? '' : v); n.append(...kids.flat(9).filter(x => x != null && x !== false)); return n; };
const draw = (...kids) => main.replaceChildren(...kids.filter(Boolean));
const link = (href, text) => el('a', { href }, text);
const cite = keys => el('span', { className: 'cite' }, keys.map((k, i) => [i ? '; ' : '', link(`https://doi.org/${REFS[k][1]}`, short(k))]));
const done = (id, score = null) => window.Neurountangled?.done(id, score);
const seg = (label, options, value, pick, cls = '') => el('div', { className: `seg ${cls}`, role: 'group', 'aria-label': label }, options.map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(v === value), onclick: () => pick(v) }, t)));
const again = (sel, i) => document.querySelectorAll(sel)[i]?.focus({ preventScroll: true });

const BEST = path(START);
const S = { ...START }, asked = {}, guesses = {};
let ask = 0, fix = null;

/* One patient */
const BASIS = { published: 'Published data. ', estimate: 'Illustrative estimate based on published data. ', illustrative: 'Our assumption. ' };
const SCALE = 540;
const at = m => `${m / SCALE * 100}%`;
function bar(name, p, note) {
  const drug = p.drug === 'no' ? 'Drug, past 4.5 h' : 'Drug';
  return el('div', { className: 'track' }, el('h4', {}, name, el('b', {}, ` ${span(p.puncture)}`), note && el('span', {}, ` ${note}`)),
    el('div', { className: 'line', role: 'img', 'aria-label': `${name}: ${p.steps.map(x => `${x.label}, ${span(x.min)}`).join('. ')}. Clot-dissolving drug possible at ${span(p.needle)}. Thrombectomy starts at ${span(p.puncture)}.` },
      p.steps.map((x, i) => el('i', { className: x.kind, title: `${x.label}: ${span(x.min)}`, style: `left:${at(p.steps.slice(0, i).reduce((n, y) => n + y.min, 0))};width:${at(x.min)}` })),
      el('em', { className: `pin ${p.drug}`, style: `left:${at(p.needle)}` }, el('span', {}, drug)),
      el('em', { className: 'end', style: `left:${at(p.puncture)}` })));
}
function onePatient(focus) {
  const p = path(S), same = LEVERS.every(l => S[l.id] === START[l.id]), f = fewer(p.puncture, BEST.puncture), q = ASKS[ask], g = asked[q.id];
  const set = (id, v, i) => { S[id] = v; onePatient(['.levers button', i]); };
  let n = 0;
  const levers = el('div', { className: 'levers' }, LEVERS.map(l => { const from = n; n += l.options.length; return el('div', {}, el('h4', {}, l.name), seg(l.name, l.options, S[l.id], v => set(l.id, v, from + l.options.findIndex(o => o[0] === v)))); }));
  const beside = ['lang', 'cover'].map(k => BESIDE[k][S[k]]).filter(Boolean);
  const answer = i => { asked[q.id] = { i }; Object.assign(S, START, q.to); done(q.id, i === q.a ? 1 : 0); onePatient(['.asks .go', 0]); };
  draw(
    el('div', { className: 'intro' }, el('h2', {}, 'Same stroke, different path'), el('p', {}, 'At 9:00 AM, a 58-year-old loses speech and the right side goes weak. A large artery on the left is blocked. The stroke is disabling. A scan will confirm the blockage, in the first part of the middle cerebral artery, and nothing else rules out a clot-dissolving drug or thrombectomy. Only time can. Change one thing about this person’s life at a time and see what is still possible.')),
    el('div', { className: 'steps' }, ASKS.map((x, i) => el('button', { type: 'button', 'aria-current': i === ask ? 'step' : null, className: asked[x.id] ? 'seen' : '', onclick: () => { ask = i; Object.assign(S, START, asked[x.id] ? x.to : x.from); onePatient(['.steps button', i]); } }, el('small', {}, String(i + 1)), x.name))),
    el('div', { className: 'work lab' },
      el('section', { className: 'asks', 'aria-label': 'Predict, then look' }, el('h3', {}, q.q),
      el('div', { className: 'opts' }, q.o.map((t, i) => el('button', { type: 'button', disabled: !!g, className: g ? (i === q.a ? 'right' : i === g.i ? 'wrong' : '') : '', onclick: () => answer(i) }, t, g && i === q.a && el('b', {}, ' ✓ Right'), g && i === g.i && i !== q.a && el('b', {}, ' ✗ Your answer')))),
      g && el('div', { className: 'why', 'aria-live': 'polite' }, el('p', {}, q.e, q.refs && [' ', cite(q.refs)]), ask < ASKS.length - 1 ? el('button', { type: 'button', className: 'go', onclick: () => { ask++; Object.assign(S, START, asked[ASKS[ask].id] ? ASKS[ask].to : ASKS[ask].from); onePatient(['.opts button', 0]); } }, 'Next change') : el('button', { type: 'button', className: 'go', onclick: () => location.hash = 'gaps-before' }, 'See the gaps in real data'))),
      el('section', { className: 'free' }, el('h3', {}, 'Or change anything yourself'), levers, !same && el('button', { type: 'button', className: 'ghost', onclick: () => { Object.assign(S, START); onePatient(['.levers button', 0]); } }, 'Back to the shortest path')),
      el('section', { className: 'result', 'aria-live': 'polite' }, el('div', {},
        el('p', { className: 'tag' }, el('b', {}, 'Simulated patient.'), ' The minutes combine published data and our own assumptions. The table below labels each one.'),
        el('div', { className: 'plot' },
          bar('Shortest path', BEST), bar(same ? 'This patient, the same path' : 'This patient', p),
          el('div', { className: 'axis', 'aria-hidden': 'true' }, [0, 2, 4, 6, 8].map(h => el('span', { style: `left:${at(h * 60)}` }, h ? `${h} h` : 'Onset'))),
          el('div', { className: 'limit', 'aria-hidden': 'true', style: `left:${at(DRUG_LIMIT)}` }, el('span', {}, '4.5 h'))),
        el('p', { className: 'key' }, el('span', {}, el('i', { className: 'wait' }), 'Waiting for help'), el('span', {}, el('i', { className: 'road' }), 'On the road'), el('span', {}, el('i', { className: 'hospital' }), 'In a hospital'), el('span', {}, el('i', { className: 'pinkey' }), 'Clot-dissolving drug')),
        el('dl', { className: 'facts' },
          el('div', {}, el('dt', {}, 'Clot-dissolving drug'), el('dd', {}, p.drug === 'yes' ? `Possible at ${clock(p.needle)}` : 'Past the standard window'), el('small', {}, p.drug === 'yes' ? `${span(p.needle)} after onset. The standard window ends at 4.5 hours.` : `It would start ${span(p.needle)} after onset. The standard window ends at 4.5 hours. After that, imaging can still select some patients.`)),
          el('div', {}, el('dt', {}, 'Thrombectomy'), el('dd', {}, `Starts at ${clock(p.puncture)}`), el('small', {}, p.evt === 'early' ? `${span(p.puncture)} after onset, within the first 6 hours.` : `${span(p.puncture)} after onset. From 6 to 24 hours, the choice rests on the exam, health before the stroke and how much damage a CT shows. A perfusion scan is not always needed.`)),
          el('div', {}, el('dt', {}, 'Functional independence at discharge (mRS 0–2)'), el('dd', {}, f == null ? 'Not estimated' : f ? `About ${f} fewer in 100` : 'No clear change'), el('small', {}, f == null ? 'The published figure stops at 4.5 hours from onset to thrombectomy. Later starts do worse on average, but we have no number for it.' : f ? 'Compared with the shortest path. An illustrative use of an observational association, not a forecast for this person.' : same ? 'This is the shortest path.' : 'The minutes on the clock hardly differ from the shortest path.'))),
        beside.map(b => el('p', { className: 'beside' }, el('b', {}, 'What the clock does not show. '), b.text, ' ', cite(b.refs)))))),
    el('div', { className: 'work even' },
      el('section', {}, el('h3', {}, 'Where the minutes come from'), el('div', { className: 'wide' }, el('table', {}, el('thead', {}, el('tr', {}, ['Step', 'Minutes', 'Basis'].map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, p.steps.map(x => el('tr', {}, el('th', { scope: 'row' }, x.label), el('td', {}, String(x.min)), el('td', {}, el('b', { className: x.basis }, BASIS[x.basis]), x.why, ' ', x.refs.length ? cite(x.refs) : '')))))),
        el('p', { className: 'note' }, `The drug starts ${p.direct ? 37 : 55} minutes after the door${S.ride === 'ahead' ? '' : ', plus 5 without a call ahead, which is our assumption'}. The medians were 37 minutes at thrombectomy centers and 54.5 at other hospitals. `, cite(['froehler', 'lin']), ' The 4.5-hour, 6-hour and 24-hour windows follow the US guideline. ', cite(['guideline'])),
        el('p', { className: 'note' }, 'The change in independence uses a US registry of 6,756 patients who had thrombectomy. For every 15 minutes of delay, 0.91 fewer in 100 were independent at discharge (95% CI 0.45 to 1.36), for thrombectomy that started 30 to 270 minutes after onset. It describes treated patients only. Some people who arrive later are no longer treated at all, and this number leaves them out. ', cite(['jahan']), ' As a check: in another registry, 60% of patients who came directly and 52% of those transferred were independent after 90 days. ', cite(['froehler']))),
      el('section', {}, el('h3', {}, 'Who waits longer at these steps'), el('p', {}, 'We did not build race or sex into the path. A person’s race does not slow an ambulance. What people meet along the way does. These are the gaps that studies found:'), el('ul', { className: 'waits' }, WAITS.filter(w => w.step === 'any' || p.steps.some(x => x.id === w.step)).map(w => el('li', {}, w.text, ' ', cite(w.refs)))))));
  const now = document.querySelector('.steps [aria-current]'); now.parentElement.scrollLeft = now.offsetLeft - now.parentElement.offsetLeft - 16;
  if (focus) again(...focus);
}

/* The gaps */
const fmt = (v, u = '') => `${String(v).replace('-', '−')}${u}`;
const ends = (r, u = '') => r[2] == null ? '' : `95% CI ${fmt(r[2], u.trim() === '%' ? '%' : '')} to ${fmt(r[3], u.trim() === '%' ? '%' : '')}`;
function chart(c) {
  const shown = c.kind === 'facts' ? [] : c.rows.flatMap(r => c.kind === 'pairs' ? r.slice(1) : [r[1]]), places = Math.max(0, ...shown.map(v => (String(v).split('.')[1] || '').length)), num = v => fmt(v.toFixed(places), c.unit);
  if (c.kind === 'facts') return el('dl', { className: 'big' }, c.rows.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))));
  if (c.kind === 'bars') { const max = c.max || Math.max(...c.rows.map(r => r[1])) * 1.15; return el('div', { className: 'bars' }, c.rows.map(r => el('div', { title: ends(r, c.unit) || null }, el('span', {}, r[0]), el('div', {}, el('i', { style: `--w:${r[1] / max}` }), el('b', {}, num(r[1])))))); }
  if (c.kind === 'pairs') { const max = c.max || Math.max(...c.rows.flatMap(r => r.slice(1))) * 1.15; return el('div', { className: 'bars pairs' }, el('p', { className: 'key' }, c.names.map((t, i) => el('span', {}, el('i', { className: i ? '' : 'other' }), t))), c.rows.map(r => el('div', {}, el('span', {}, r[0]), el('div', {}, r.slice(1).map((v, i) => el('p', {}, el('i', { className: i ? '' : 'other', style: `--w:${v / max}` }), el('b', {}, num(v)))))))); }
  // a dot with its range: on a ratio scale around 1, or as a difference around 0
  const ratio = c.kind === 'ratio', f = ratio ? Math.log : x => x, all = c.rows.flatMap(r => [r[2], r[3], ratio ? 1 : 0]).map(f), lo = Math.min(...all), hi = Math.max(...all), pad = (hi - lo) * .06, X = v => (f(v) - lo + pad) / (hi - lo + 2 * pad) * 100;
  return el('div', { className: 'dots' }, el('div', { className: 'ends', 'aria-hidden': 'true' }, el('span'), el('div', {}, el('em', { className: X(ratio ? 1 : 0) > 65 ? 'left' : null, style: `left:${X(ratio ? 1 : 0)}%` }, 'No difference')), el('small', {}, '95% CI')),
    c.rows.map(r => el('div', { title: ends(r) }, el('span', {}, r[0]), el('div', {}, el('u', { style: `left:${X(ratio ? 1 : 0)}%` }), el('s', { style: `left:${X(r[2])}%;width:${X(r[3]) - X(r[2])}%` }), el('i', { style: `left:${X(r[1])}%` })), el('b', {}, (!ratio && r[1] > 0 ? '+' : '') + (ratio ? r[1].toFixed(2) : num(r[1])), el('small', {}, ratio ? `${r[2].toFixed(2)} to ${r[3].toFixed(2)}` : `${fmt(r[2])} to ${fmt(r[3])}`)))));
}
// how a study was done, in one short list
const study = (d, last) => d && el('dl', { className: 'study' }, ['Design', 'Where and when', 'Who', last].map((t, i) => el('div', {}, el('dt', {}, t), el('dd', {}, d[i]))));
function table(c) {
  const ci = c.rows.some(r => r[2] != null) && c.kind !== 'pairs' && c.kind !== 'facts';
  const head = c.kind === 'pairs' ? ['', ...c.names] : ['', c.name || { '%': 'Percent', ' min': 'Minutes', ' mm Hg': 'mm Hg' }[c.unit] || 'Score', ...(ci ? ['95% confidence interval'] : [])];
  return el('details', {}, el('summary', {}, 'Show as a table'), el('div', { className: 'wide' }, el('table', {}, el('thead', {}, el('tr', {}, head.map(t => el('th', { scope: 'col' }, t)))), el('tbody', {}, c.rows.map(r => el('tr', {}, el('th', { scope: 'row' }, r[0]), el('td', {}, fmt(r[1])), c.kind === 'pairs' ? el('td', {}, fmt(r[2])) : ci && el('td', {}, `${fmt(r[2])} to ${fmt(r[3])}`)))))));
}
function gaps(id, focus) {
  const g = GAPS.find(x => x.id === id) || GAPS[0]; done(g.id);
  const next = GAPS[GAPS.indexOf(g) + 1];
  draw(
    el('div', { className: 'intro' }, el('h2', {}, 'Where the gaps are'), el('p', {}, el('b', {}, 'Race is not biology. '), 'In these charts it marks unequal exposure: to poverty, to segregation, to care that is far away or does not listen. A gap between groups says where to look for a cause. It does not say that the cause is in the people.')),
    seg('Part of the path', GAPS.map(x => [x.id, x.name]), g.id, v => { location.hash = v; }, 'tabs'),
    el('p', { className: 'lead' }, g.lead, g.refs && [' ', cite(g.refs)]),
    el('p', { className: 'tag' }, el('b', {}, 'Published data.'), g.id === 'gaps-world' ? ' Real results that compare countries.' : ' Real results, all from the United States.'),
    el('div', { className: 'charts' }, g.charts.map(c => el('figure', {}, el('figcaption', {}, el('h3', {}, c.t), el('p', {}, c.s, c.kind === 'ratio' && `. ${c.name}: below 1 means less likely, above 1 more likely`)), chart(c), el('p', { className: 'read' }, el('b', {}, 'Read it with care. '), c.read), study(c.d, 'Analysis'), el('p', { className: 'src' }, cite(c.refs)), c.kind !== 'facts' && table(c)))),
    el('button', { type: 'button', className: 'go', onclick: () => { location.hash = next ? next.id : 'fixes'; } }, next ? `Next: ${next.name.replace(/^./, c => c.toLowerCase())}` : 'Practice: the fixes'));
  const tab = document.querySelector('.tabs [aria-pressed=true]'), row = tab.parentElement; row.scrollLeft = tab.offsetLeft - row.offsetLeft - 16;
  if (focus) again('.tabs button', GAPS.indexOf(g));
}

/* The fixes */
function fixes(id) {
  fix = FIXES.find(x => x.id === id) || null;
  const n = Object.keys(guesses).length, right = FIXES.filter(x => guesses[x.id] === x.v).length;
  if (!fix) {
    draw(
      el('div', { className: 'intro' }, el('h2', {}, 'What would you change?'), el('p', {}, 'Twelve ways to close a gap. Pick one, guess what kind of evidence there is, then look. Good intentions and good results are not the same thing, and a better number on the way is not yet a better life.')),
      n > 0 && el('p', { className: 'lead', 'aria-live': 'polite' }, `${right} of ${n} guessed right${n < FIXES.length ? `, ${FIXES.length - n} to go` : ''}.`),
      el('ul', { className: 'cards' }, FIXES.map(x => el('li', {}, el('button', { type: 'button', onclick: () => { location.hash = x.id; } }, el('b', {}, x.name), el('span', {}, x.gap), guesses[x.id] && el('small', { className: x.v }, VERDICTS[x.v]))))),
      n === FIXES.length && el('section', { className: 'sum' }, el('h3', {}, 'One way to read these twelve'),
        el('p', {}, 'Three made patients do better in randomized trials: stroke units, the care bundle for brain hemorrhage, and village workers who treat blood pressure. All three organize ordinary care well, and none needs a new drug or machine.'),
        el('p', {}, 'The two that controlled blood pressure best brought the prescription to a place where people already were, and let someone other than a doctor give it. The trials of extra visits and education alone found less. That is our reading of twelve studies, not a proven rule. They differ in patients, outcomes and design, so their numbers cannot be ranked against each other.'),
        el('p', {}, 'Few of these studies asked whether a gap got smaller. Most asked whether people got better. A fix can help everyone and leave the gap as wide as before. A 2023 review by the American Heart Association found that most trials worked on what individual people know and do. None took on causes such as housing, income or structural racism, and few looked at rehabilitation and the return to daily life. ', cite(['aha']))));
    return;
  }
  const i = FIXES.indexOf(fix), g = guesses[fix.id], next = FIXES[(i + 1) % FIXES.length];
  draw(el('div', { className: 'one' },
    el('p', { className: 'where' }, `Fix ${i + 1} of ${FIXES.length}`),
    el('h2', { tabIndex: -1 }, fix.name), el('p', { className: 'for' }, `For: ${fix.gap.replace(/^./, c => c.toLowerCase())}`), el('p', { className: 'lead' }, fix.what),
    el('h3', {}, 'What kind of evidence is there?'),
    el('div', { className: 'opts' }, Object.entries(VERDICTS).map(([k, t]) => el('button', { type: 'button', disabled: !!g, className: g ? (k === fix.v ? 'right' : k === g ? 'wrong' : '') : '', onclick: () => { guesses[fix.id] = k; done(fix.id, k === fix.v ? 1 : 0); fixes(fix.id); again('.one .go', 0); } }, t, g && k === fix.v && el('b', {}, ' ✓ Right'), g && k === g && k !== fix.v && el('b', {}, ' ✗ Your answer')))),
    g && el('section', { className: 'found', 'aria-live': 'polite' }, el('p', { className: 'tag' }, el('b', {}, 'Published data.')), fix.charts.map(c => el('div', { className: 'result2' }, el('h4', {}, c.cap), chart(c), table(c))),
      el('p', {}, fix.more), study(fix.d, 'Primary outcome'), el('p', { className: 'src' }, cite(fix.refs))),
    el('div', { className: 'btns' }, g && el('button', { type: 'button', className: 'go', onclick: () => { location.hash = n === FIXES.length ? 'fixes' : next.id; } }, n === FIXES.length ? 'See all twelve' : 'Next fix'), el('button', { type: 'button', className: 'ghost', onclick: () => { location.hash = 'fixes'; } }, 'All fixes'))));
}

function show(first) {
  const h = location.hash.slice(1), v = h.startsWith('gaps') ? 'gaps' : h.startsWith('fix') ? 'fixes' : 'path';
  if (h && !/^(path|gaps|fix)/.test(h)) return; // a link inside the page
  document.querySelectorAll('nav button').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (v === 'gaps') gaps(h, !first && document.activeElement?.closest('.tabs')); else if (v === 'fixes') fixes(h);
  else { const i = ASKS.findIndex(a => a.id === h); if (i >= 0) { ask = i; Object.assign(S, START, asked[h] ? ASKS[i].to : ASKS[i].from); } onePatient(); }
  if (!first && !document.activeElement?.closest('.tabs')) { scrollTo(0, 0); }
}
document.querySelectorAll('nav button').forEach(b => b.onclick = () => { location.hash = { path: 'path', gaps: 'gaps-before', fixes: 'fixes' }[b.dataset.v]; });
addEventListener('hashchange', () => show());
$('src').replaceChildren(...Object.values(REFS).sort((a, b) => a[0].localeCompare(b[0])).map(([t, d]) => el('li', {}, t.replace(/\.$/, '') + '. ', link(`https://doi.org/${d}`, 'doi:' + d))));
show(true);
