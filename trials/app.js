import * as S from './stats.js?v=20270101names2';
import { REFS, cite, RANKIN, CHARTS, POINT, NI, VERDICTS, STOPPED, everyday, plain, matcher, asked as wordsOf, named as isNamed, closest, isRate, unit } from './trials.js?v=20270101names2';
import { CASES } from './cases.js?v=20270101names2';
import { AREAS, LANDMARKS } from './landmarks.js?v=20270101names2';
import { GLANCE, TOPICS } from './glance.js?v=20270101names2';
import { TAKEAWAYS, ELAN, GUIDES, SETS, FIT, PRACTICE } from './takeaways.js?v=20270101names2';

const $ = id => document.getElementById(id), html = (id, s) => { $(id).innerHTML = s; };
const COLORS = ['#eef5ae', '#cfdf66', '#a3ba3a', '#d99a3c', '#b8622c', '#8c392f', '#4e2433'], TEXT = i => i < 4 ? '#1c1c1e' : '#fff';
const num = n => n.toLocaleString('en-US'), pc = (x, d = 0) => (100 * x).toFixed(d) + '%', MINUS = '−';
const pts = (d, k = 0) => { const v = (100 * d).toFixed(k); return (+v > 0 ? '+' : +v < 0 ? MINUS : '') + Math.abs(+v).toFixed(k); };
const pv = P => P < .001 ? 'P < 0.001' : 'P = ' + P.toFixed(P < .1 ? 3 : 2), range = (lo, hi, k = 0) => `${pts(lo, k)} to ${pts(hi, k)}`;
const still = matchMedia('(prefers-reduced-motion:reduce)');
let seed = window.roundsSeed ?? Date.now() % 2 ** 31; const R = S.rng(seed);

// A row of choices where one is pressed
function choose(id, list, now, on) {
  const paint = (v, other) => { list = other || list; html(id, list.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="${k === String(v)}">${t}</button>`).join('')); };
  $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; paint(b.dataset.k); $(id).querySelector(`[data-k="${b.dataset.k}"]`).focus(); on(b.dataset.k); });
  paint(now); return paint;
}
// Charts are drawn at the width they have, and again when that changes
const drawn = new Map(), ro = new ResizeObserver(es => es.forEach(e => { const f = drawn.get(e.target); if (f && e.contentRect.width && e.contentRect.width !== f.w) { f.w = e.contentRect.width; f.draw(f.w); } }));
function chart(id, draw) { const el = $(id), f = { w: el.clientWidth, draw: w => { el.innerHTML = draw(w); } }; drawn.set(el, f); if (f.w) f.draw(f.w); ro.observe(el); }
const line = (x1, y1, x2, y2, c, w = 1, more = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${more}/>`;
const text = (x, y, t, a = 'start', c = '') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${t}</text>`;

/* ---------- Run a trial ---------- */
const ENROLL = [100, 200, 400, 1000, 2000];
const st = { effect: 'medium', entry: 'severe', n: 200, runs: [], count: 0, hits: 0, many: null, t: 0 };
const setupNow = () => S.setup(st.effect, st.entry), nil = u => Math.abs(u) < .005, per = x => Math.round(100 * x);
const ENTRY_TEXT = { any: 'Anyone with stroke symptoms', severe: 'Severe symptoms', scan: 'Large-vessel occlusion on CT angiography' };
function dots(cv, counts, n, phase, fill) {
  // phase 0 to 1: people join in random order; 1 to 2: they sort by outcome
  const w = cv.clientWidth, h = cv.clientHeight, dpr = devicePixelRatio || 1; if (!w) return;
  if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
  const rows = Math.max(3, Math.round(h / Math.max(9, Math.sqrt(w * h / n)))), cols = Math.ceil(n / rows), dx = w / cols, dy = h / rows, r = Math.min(dx, dy, 24) * .42;
  const edge = getComputedStyle(cv).color, list = counts.flatMap((k, i) => Array(k).fill(i)), mixr = S.rng(n), order = list.map((_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(mixr() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const at = i => [(Math.floor(i / rows) + .5) * dx, (i % rows + .5) * dy], m = Math.max(0, phase - 1), e = m * m * (3 - 2 * m);
  for (let i = 0; i < n; i++) {
    const start = order[i]; if (start / n > phase) continue;
    const [a, b] = at(start), [x, y] = at(i); c.beginPath(); c.arc(a + (x - a) * e, b + (y - b) * e, r, 0, 7);
    if (phase < 1) { c.strokeStyle = edge; c.lineWidth = 1.5; c.globalAlpha = .5; c.stroke(); continue; } else { c.fillStyle = fill[list[i]]; c.globalAlpha = 1; }
    c.fill(); if (phase >= 1 && r > 2.5) { c.strokeStyle = '#0003'; c.lineWidth = 1; c.stroke(); }
  }
}
function paintRun(phase = 2) {
  const t = st.runs[0], n = st.n / 2, fill = ['kG', 'kB'].map(k => getComputedStyle($(k)).backgroundColor);
  for (const [id, X, name] of [['A', t?.A, 'New treatment'], ['B', t?.B, 'Usual care']]) {
    const g = X ? S.good(X) : 0; dots($('c' + id), [g, n - g], n, t ? phase : .9999, fill);
    $('g' + id).innerHTML = !t ? `${num(n)} patients` : phase < 2 ? 'Following up for 90 days' : `<b>${pc(g / n, n > 100 && g % (n / 100) ? 1 : 0)}</b> had a favorable outcome (${num(g)} of ${num(n)})`;
    $('c' + id).setAttribute('aria-label', `${name}, ${n} patients. ` + (t ? `${g} had a favorable outcome.` : 'The trial has not started.'));
  }
}
// What a P value says, as a count of trials
const byChance = P => P < .001 ? 'fewer than 1 in 1,000 trials' : `about ${num(P < .1 ? Math.round(1000 * P) : 10 * Math.round(100 * P))} in 1,000 trials`;
function report(t) {
  const more = per(Math.abs(t.d)), sig = t.P < .05, none = nil(t.truth), does = none ? 'does nothing' : t.truth > 0 ? 'works' : 'does harm';
  const right = sig ? !none && t.d * t.truth > 0 : none;
  const why = !sig ? none ? 'The treatment does nothing, and the trial did not claim that it does.' : `The treatment ${does}, but this trial missed it. This is a <b>false negative</b> (type II error).`
    : none ? 'The treatment does nothing. Chance alone made the groups look different. This is a <b>false positive</b> (type I error).' : right ? `The treatment ${does}, and this trial found it.` : `The treatment ${does}, but chance pointed this trial the wrong way.`;
  return `<dl class="found"><dt>What did it find?</dt><dd>${more ? `<b>${t.n > 200 ? 'About ' : ''}${more} ${t.d > 0 ? 'more' : 'fewer'}</b> favorable ${more === 1 ? 'outcome' : 'outcomes'} in every 100 patients with the new treatment.` : 'About the same number of favorable outcomes in both groups.'}<div id="one"></div><small>The bar is the 95% confidence interval: the range of true effects that fit this result.${!sig && t.lo < 0 && t.hi > 0 ? ' It crosses zero, so “no difference” still fits.' : ''}</small></dd>
<dt>Is it statistically significant?</dt><dd><b>${sig ? 'Yes' : 'No'}</b> (${pv(t.P)}). If the treatment did nothing, chance alone would give a difference at least this large in ${byChance(t.P)}. ${sig ? 'That is below' : 'That is not below'} the usual limit of 50 in 1,000 (P < 0.05).</dd>
<dt>Did it get the right answer?</dt><dd><b class="${right ? 'yes' : 'no'}">${right ? 'Yes.' : 'No.'}</b> ${why} Only you know that, because you chose how well it works.</dd></dl>`;
}
// The axis widens until every result fits on it
const reach = v => Math.min(1, Math.max(.4, Math.ceil(5 * Math.max(...v.map(Math.abs))) / 5)), ticks = l => [-l, -l / 2, 0, l / 2, l];
const signed = v => (v > 0 ? '+' : v < 0 ? MINUS : '') + Math.abs(per(v));
function forest(w, rows = st.runs, lone = false) {
  const L = 8, Rr = w - 8, lim = reach(rows.flatMap(t => [t.lo, t.hi])), x = v => L + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (Rr - L), top = 26, end = top + rows.length * 22 + 8, u = setupNow().truth;
  let o = line(x(0), top, x(0), end, 'var(--ink)', 1.5);
  if (!nil(u)) o += line(x(u), top, x(u), end, 'var(--bad)', 2, 'stroke-dasharray="5 4"') + text(x(0) + (u > 0 ? -6 : 6), 16, 'No difference', u > 0 ? 'end' : 'start', 'd') + text(x(u) + (u > 0 ? -2 : 2), 16, 'True effect ' + signed(u), u > 0 ? 'start' : 'end'); else o += text(x(0), 16, 'True effect: no difference', 'middle');
  rows.forEach((t, i) => { const y = top + 15 + i * 22, c = t.P < .05 ? 'var(--new)' : 'var(--old)'; o += line(x(t.lo), y, x(t.hi), y, c, i ? 3 : 6, 'stroke-linecap="round"') + `<circle cx="${x(t.d)}" cy="${y}" r="${i ? 5 : 8}" fill="${c}" stroke="var(--bg)" stroke-width="2"/>`; });
  o += ticks(lim).map(v => text(x(v), end + 18, signed(v), v === -lim ? 'start' : v === lim ? 'end' : 'middle', 'd')).join('') + text(L, end + 37, 'Usual care better', 'start') + text(Rr, end + 37, 'New treatment better', 'end');
  const lg = lone ? '' : '<div class="lg"><span><i style="background:var(--new)"></i>Significant</span><span><i style="background:var(--old)"></i>Not significant</span></div>';
  return `${lg}<svg viewBox="0 0 ${w} ${end + 44}" role="img" aria-label="${lone ? 'Result of this trial' : `Results of the last ${rows.length} trials`}, in favorable outcomes per 100 patients">${o}</svg>`;
}
function run() {
  const s = setupNow(), t = { n: st.n, truth: s.truth, ...S.runTrial(s, st.n, R) }; st.runs.unshift(t); st.runs.length = Math.min(12, st.runs.length);
  st.count++; if (t.P < .05 && (nil(t.truth) || t.d * t.truth > 0)) st.hits++;
}
function results() {
  const t = st.runs[0], what = nil(t.truth) ? 'a difference that is not real' : t.truth > 0 ? 'the benefit' : 'the harm'; paintRun(2); html('say', report(t)); chart('one', w => forest(w, [t], true));
  $('again').hidden = $('whatif').hidden = false; html('tally', `<b>${st.hits} of ${st.count}</b> ${st.count === 1 ? 'trial' : 'trials'} so far found ${what}.`); chart('forest', w => forest(w));
}
function go() {
  cancelAnimationFrame(st.t); run(); if (still.matches) return results();
  html('say', ''); const t0 = performance.now(), step = now => { const u = (now - t0) / 900; if (u >= 2) return results(); paintRun(Math.max(0, u)); st.t = requestAnimationFrame(step); }; st.t = requestAnimationFrame(step);
}
function hist(w) {
  // Each bar covers the same whole number of patients, or the bars would alternate between tall and short
  const all = st.many.all, lim = reach(all.map(t => Math.abs(t.d) + .02)), half = all[0].A.reduce((a, b) => a + b), k = Math.max(1, Math.round(.02 * half)), bins = new Map();
  all.forEach(t => { const i = Math.floor((Math.round(t.d * half) + Math.floor(k / 2)) / k), b = bins.get(i) || [0, 0]; b[t.P < .05 ? 1 : 0]++; bins.set(i, b); });
  const H = 210, top = Math.max(...[...bins.values()].map(b => b[0] + b[1])), L = 8, Rr = w - 8, y = v => v / top * (H - 26), x = v => L + (v + lim) / (2 * lim) * (Rr - L), bw = x(k / half) - x(0); let o = '';
  bins.forEach((b, i) => { const X = x((i * k - Math.floor(k / 2) - .5) / half) + 1, a = y(b[0]), s = y(b[1]); if (X < 0 || X + bw > w) return; if (b[1]) o += `<rect x="${X}" y="${H - s}" width="${Math.max(1, bw - 2)}" height="${s}" fill="var(--new)"/>`; if (b[0]) o += `<rect x="${X}" y="${H - s - a}" width="${Math.max(1, bw - 2)}" height="${a}" fill="var(--old)" opacity=".55"/>`; });
  const u = st.many.truth; o += line(L, H, Rr, H, 'var(--ink)') + line(x(u), 6, x(u), H, 'var(--bad)', 2, 'stroke-dasharray="5 4"') + text(x(u) + 6, 16, 'True effect ' + signed(u));
  o += ticks(lim).map(v => text(x(v), H + 18, signed(v), v === -lim ? 'start' : v === lim ? 'end' : 'middle', 'd')).join('');
  return `<div class="lg" style="margin-top:10px"><span><i style="background:var(--new)"></i>Significant</span><span><i style="background:var(--old)"></i>Not significant</span></div><svg viewBox="0 0 ${w} ${H + 26}" role="img" aria-label="Spread of 1,000 trial results in favorable outcomes per 100 patients">${o}</svg>`;
}
function many() {
  const s = setupNow(), m = S.runMany(s, st.n, R), none = nil(s.truth), up = s.truth > 0, k = x => Math.round(1000 * x), hit = k(none ? m.won + m.lost : up ? m.won : m.lost), wrong = none ? 0 : k(up ? m.lost : m.won), miss = 1000 - hit - wrong, what = up ? 'benefit' : 'harm', mean = up ? m.meanWon : m.meanLost;
  st.many = { ...m, truth: s.truth }; $('lots').hidden = false;
  html('manySay', none ? `<b>${num(hit)} of 1,000</b> trials found a difference that is not real.` : `<b>${num(hit)} of 1,000</b> trials found the ${what}.${miss ? ` ${num(miss)} missed it.` : ''}${wrong ? ` ${wrong} pointed the wrong way.` : ''}`);
  const parts = [[hit, none ? 'False positive' : `Found the ${what}`, none ? 'bad' : 'new'], [miss, none ? 'Correctly found no significant difference' : `Missed the ${what}`, 'old'], [wrong, 'Wrong way', 'bad']].filter(p => p[0]);
  html('share', `<div class="split" aria-hidden="true">${parts.map(([v, , c]) => `<i style="flex:${v} 0 0;background:var(--${c})"></i>`).join('')}</div><div class="lg">${parts.map(([v, t, c]) => `<span><i style="background:var(--${c})"></i>${t}: ${num(v)}</span>`).join('')}</div>`);
  html('power', none ? 'With the usual limit of P < 0.05, about 50 false positives in 1,000 are expected, however many patients enroll.' : `The chance that a trial finds a real effect is its <b>power</b>. Here it is about ${Math.round(hit / 10)}%. Real trials are usually planned for 80% or 90%.`);
  const up1 = ENROLL[ENROLL.indexOf(st.n) + 1]; html('next', !none && hit < 800 && up1 ? `<button type="button" data-n="${up1}">Try it with ${num(up1)} patients</button>` : '');
  html('manyNote', none ? 'The results spread around zero. The colored ones are the false positives.' : `The true effect is ${signed(s.truth)} per 100 patients. ${mean == null ? `No trial found the ${what}.` : `The trials that found the ${what} reported ${signed(mean)} on average. ${Math.abs(mean) > 1.25 * Math.abs(s.truth) ? 'A small trial only reaches significance when chance makes the effect look larger than it is.' : 'With this many patients, a trial that finds the effect also measures it well.'}`}`);
  chart('hist', hist);
}
function describe() {
  const s = setupNow(), a = per(S.good(s.usual)), b = per(S.good(s.treated)), e = S.ENTRY[st.entry], bar = (t, v, c) => `<span><em>${t}</em><span class="t"><span class="full"><i class="${c}" style="width:${v}%"></i></span>${v} in 100</span></span>`;
  html('truth', `<p class="small">Patients with a favorable outcome:</p><div class="two">${bar('Usual care', a, '')}${bar('New treatment', b, 'n')}</div><p class="small">Favorable means independent at 90 days, a modified Rankin Scale score of 0 to 2. The trial does not know these numbers. It has to find out.</p>`);
  $('sizeV').textContent = `${num(st.n / 2)} get the new treatment and ${num(st.n / 2)} get usual care. Chance decides who gets which (randomization).`;
  $('screen').textContent = `Stricter criteria make an effect easier to see, but fewer people qualify. To enroll ${num(st.n)} here, about ${num(Math.round(st.n / e.pass / 10) * 10)} must be screened.`;
}
// A new design starts with a clean slate
const change = () => { cancelAnimationFrame(st.t); st.runs = []; st.count = st.hits = 0; st.many = null; html('say', '<p>Press <b>Run the trial</b> to see what it finds.</p>'); $('again').hidden = $('lots').hidden = $('whatif').hidden = true; describe(); paintRun(); };
const pEffect = choose('effect', [['none', 'No effect'], ['small', 'Small benefit'], ['medium', 'Moderate benefit'], ['large', 'Large benefit'], ['harm', 'Harm']], st.effect, k => { st.effect = k; change(); });
const pSize = choose('size', ENROLL.map(n => [String(n), num(n)]), st.n, k => { st.n = +k; change(); });
const pEntry = choose('entry', Object.keys(ENTRY_TEXT).map(k => [k, `${ENTRY_TEXT[k]}<small>The treatment can act on the stroke in ${per(S.ENTRY[k].can)} of 100</small>`]), st.entry, k => { st.entry = k; change(); });
const goTo = (id, block = 'start') => $(id).scrollIntoView({ block, behavior: still.matches ? 'auto' : 'smooth' });
// On a phone the patients are below the button
$('go').addEventListener('click', () => { go(); if ($('seen').getBoundingClientRect().top > innerHeight / 2) goTo('seen'); });
$('more').addEventListener('click', () => { cancelAnimationFrame(st.t); run(); results(); }); $('many').addEventListener('click', () => { many(); goTo('manySay', 'nearest'); });
// Set a design, run it once and then 1,000 times
const design = (effect, entry, n) => { Object.assign(st, { effect, entry, n }); pEffect(effect); pEntry(entry); pSize(n); change(); run(); results(); many(); goTo('again'); };
$('next').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { design(st.effect, st.entry, +b.dataset.n); $('many').focus({ preventScroll: true }); } });
const TRIES = [
  ['The trial is too small?', 'A treatment with a moderate benefit, tested in only 100 patients.', 'medium', 'severe', 100],
  ['You enroll many more?', 'The same treatment, tested in 1,000 patients.', 'medium', 'severe', 1000],
  ['You choose patients better?', 'Only 400 patients, but all with large-vessel occlusion on CT angiography, so nearly all can respond.', 'medium', 'scan', 400],
  ['The treatment does nothing?', 'Some trials will still find a “significant” difference.', 'none', 'severe', 400],
];
html('tries', TRIES.map(([t, d], i) => `<button type="button" class="try" data-i="${i}"><b>${t}</b><span>${d}</span></button>`).join(''));
$('tries').addEventListener('click', e => { const b = e.target.closest('button'); if (b) design(...TRIES[b.dataset.i].slice(2)); });

/* ---------- Rankin charts ---------- */
function grotta(A, B, names, cut = null) {
  const row = (X, name) => { const n = S.sum(X); return `<div class="nm"><b>${name}</b><span>${n} people with a score${cut == null ? '' : `, <b>${pc(S.good(X, cut) / n)}</b> counted as favorable`}</span></div><div class="row" role="img" aria-label="${name}: ${X.map((k, i) => `score ${i}, ${pc(k / n)}`).join('; ')}">${X.map((k, i) => `<span class="${cut != null && i > cut ? 'off' : ''}" style="flex:${k} 0 0;--c:${COLORS[i]};background:${COLORS[i]};color:${TEXT(i)}" title="Score ${i}, ${RANKIN[i].toLowerCase()}: ${k} of ${n}">${k / n > .035 ? Math.round(100 * k / n) : ''}</span>`).join('')}</div>`; };
  let a = 0, b = 0; const n = S.sum(A), m = S.sum(B), links = A.slice(0, 6).map((k, i) => { a += k; b += B[i]; const on = i === cut; return line(100 * a / n, 0, 100 * b / m, 30, on ? 'var(--ink)' : 'var(--dim)', on ? 3 : 1, `vector-effect="non-scaling-stroke"${on ? '' : ' stroke-dasharray="3 3"'}`); }).join('');
  return `<div class="g">${row(A, names[0])}<div class="link"><svg viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">${links}</svg></div>${row(B, names[1])}</div>`;
}
const scale = `<div class="scale">${RANKIN.map((t, i) => `<span><i style="background:${COLORS[i]};color:${TEXT(i)}">${i}</i>${t}</span>`).join('')}</div>`;
const rd = { k: 'defuse', cut: 2 }, rdName = () => rd.cut ? `0 to ${rd.cut}` : '0';
// One odds ratio for each place the scale can be cut
const orList = c => [0, 1, 2, 3, 4, 5].map(i => [i, S.compare(S.good(c.A, i), S.sum(c.A), S.good(c.B, i), S.sum(c.B)).or]);
function orChart(c, gen, w) {
  const L = 84, Rr = w - 44, top = Math.log(8), low = Math.log(.5), x = v => L + (Math.max(low, Math.min(top, Math.log(v))) - low) / (top - low) * (Rr - L), h = 6 * 34;
  let o = line(x(1), 4, x(1), h, 'var(--ink)', 1.5) + line(x(gen), 4, x(gen), h, 'var(--bad)', 2, 'stroke-dasharray="5 4"');
  orList(c).forEach(([i, v]) => { const y = 20 + i * 34, on = i === rd.cut; o += text(0, y + 5, i === 5 ? 'Alive' : i ? `0 to ${i}` : 'Only 0', 'start', on ? 'b' : '') + (Number.isFinite(v) ? `<circle cx="${x(v)}" cy="${y}" r="${on ? 9 : 6}" fill="var(--new)" stroke="var(--bg)" stroke-width="2"/>` + text(x(v) + 14, y + 5, v.toFixed(2), 'start', on ? 'b' : '') : text(x(8), y + 5, 'No ratio: one group is zero', 'end', 'd')); });
  return `<svg viewBox="0 0 ${w} ${h + 46}" role="img" aria-label="Odds ratio at each cut-off: ${orList(c).map(([i, v]) => `0 to ${i}, ${Number.isFinite(v) ? v.toFixed(2) : 'none'}`).join('; ')}. Generalized odds ratio ${gen.toFixed(2)}">${o}${[.5, 1, 2, 4, 8].map(v => text(x(v), h + 18, v, 'middle', 'd')).join('')}${text(L - 10, h + 40, 'Dashed line: generalized odds ratio', 'start', 'd')}</svg>`;
}
const plainName = s => /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
function read() {
  const c = CHARTS[rd.k], n = S.sum(c.A), m = S.sum(c.B), r = S.judge(S.good(c.A, rd.cut), n, S.good(c.B, rd.cut), m), sh = S.shiftTest(c.A, c.B), g = S.genOR(c.A, c.B), sig = r.P < .05 && r.lo * r.hi > 0, name = rdName();
  html('asked', `<b>${c.name}, ${c.year}.</b> ${c.asked}.${cite(rd.k)}`); html('grotta', grotta(c.A, c.B, [c.a, c.b], rd.cut) + scale);
  const dn = r.d < 0, few = `number needed to ${dn ? 'harm' : 'treat'}`, near = d => (dn ? S.nnh : S.nnt)(d), hundred = (v, name, k) => { const x = Math.round(100 * v); return `<div><p><b>${x}</b> of 100, ${name.toLowerCase()}</p><div class="hundred" role="img" aria-label="${name}: ${x} of 100 scored ${rdName()}">${Array.from({ length: 100 }, (_, i) => `<i class="${i < x ? k : ''}"></i>`).join('')}</div></div>`; };
  html('people', `<div class="pair">${hundred(r.p, c.a, 'x')}${hundred(r.q, c.b, 'w')}</div>`);
  const gap = Math.abs(Math.round(100 * r.p) - Math.round(100 * r.q)), more = gap ? `${gap} ${dn ? 'fewer' : 'more'} in every 100 scored ${name} in the ${plainName(c.a)} group` : `The same number in every 100 scored ${name}`;
  html('nntS', sig ? `<b>${more}.</b> So for about every <b>${near(r.d)}</b> patients treated, one ${dn ? 'fewer' : 'more'} scored ${name}. This is the ${few}.` : `<b>${more}.</b> ${gap ? 'That difference could be chance, so' : 'So'} there is no reliable number needed to treat.`);
  html('nntT', `${pc(r.p, 1)} against ${pc(r.q, 1)} scored ${name}. The difference is ${pts(r.d, 1)} percentage points (95% CI ${range(r.lo, r.hi, 1)}). ` + (sig ? `One divided by ${Math.abs(r.d).toFixed(3)} is ${(1 / Math.abs(r.d)).toFixed(1)}, rounded ${dn ? 'down' : 'up'} to <b>${near(r.d)}</b>. The interval allows anything from ${near(dn ? r.lo : r.hi)} to ${near(dn ? r.hi : r.lo)}. The number belongs to this comparison, this cut-off and 90 days.` : `The interval includes zero. The number needed to treat would run from a benefit through infinity to a harm, so a single number would mislead.`) + ` The dots show two groups, not the same people twice. A trial cannot tell which person would have done well anyway.`);
  html('see', `<b>In this trial:</b> ${c.see}`);
  const says = P => `${P < .05 ? '<b>Probably not.</b>' : '<b>It could be.</b>'} ${pv(P)}. If the treatment made no difference, chance alone would give a gap at least this large in ${byChance(P)}.`;
  html('shiftT', `<dl class="found"><dt>At the cut-off you chose</dt><dd>${says(r.P)} The usual limit is 50 in 1,000 (P < 0.05).${r.exact ? ' <small>By an exact test, because the counts are small.</small>' : ''}</dd>
<dt>Across all seven scores</dt><dd>${says(sh.P)} This is a <b>rank-sum test</b>. It needs no cut-off. It asks whether the patients in one group tend to have better scores than those in the other.</dd>
<dt>What the paper reported</dt><dd>Its primary result is ${c.paper}. The numbers above are plain calculations from the chart, so they can differ a little.</dd></dl><p class="small">Trials name their cut-off before they start. Trying every cut-off and reporting the best one would find “significant” results by chance.</p>`);
  const ga = S.good(c.A, rd.cut), gb = S.good(c.B, rd.cut), odds = (g, all, t) => `<dt>${t}</dt><dd>${g} scored ${name} and ${all - g} did not. The odds are ${g} ÷ ${all - g} = <b>${(g / (all - g)).toFixed(2)}</b>.</dd>`, has = Number.isFinite(r.or) && r.or > 0;
  html('orS', `<dl class="kinds">${odds(ga, n, c.a)}${odds(gb, m, c.b)}<dt>Odds ratio</dt><dd>${has ? `<b>${r.or.toFixed(2)}</b> (95% CI ${S.orCI(ga, n, gb, m).map(v => v.toFixed(2)).join(' to ')}).` : 'None, because one group is zero.'}</dd><dt>Risk ratio</dt><dd>${Number.isFinite(r.rr) ? `${pc(r.p, 1)} ÷ ${pc(r.q, 1)} = <b>${r.rr.toFixed(2)}</b>. An odds ratio lies further from 1 than the risk ratio, so do not read it as “times as likely”.` : 'None, because one group is zero.'}</dd></dl>`);
  const ors = orList(c).map(o => o[1]).filter(Number.isFinite);
  html('orT', `In ${c.name}, the odds ratio runs from ${Math.min(...ors).toFixed(2)} to ${Math.max(...ors).toFixed(2)} across the cut-offs${ors.length < 6 ? ' that have one' : ''}. The generalized odds ratio is ${g.or.toFixed(2)}: the patient from the ${plainName(c.a)} group did better in ${num(g.win)} of the ${num(n * m)} possible pairs, worse in ${num(g.lose)}, and tied in ${num(g.tie)}. Ties are split evenly.`);
  chart('ors', w => orChart(c, g.or, w));
}
choose('pick', Object.entries(CHARTS).map(([k, c]) => [k, `${c.name}<small>${c.year}</small>`]), rd.k, k => { rd.k = k; read(); });
choose('cut', [0, 1, 2, 3, 4, 5].map(i => [String(i), i === 5 ? '0 to 5, alive' : i ? `0 to ${i}` : 'Only 0']), 2, k => { rd.cut = +k; read(); });
{
  const row = (name, a, n, top, c) => `<div class="r"><span>${name}</span><span class="t"><i class="${c}" style="width:${1000 * a / n / top * 82}%"></i>${Math.round(1000 * a / n)}</span></div>`, i = S.compare(POINT.ischemic[0], POINT.n, POINT.ischemic[1], POINT.m), b = S.compare(POINT.bleed[0], POINT.n, POINT.bleed[1], POINT.m), ci = S.newcombe(POINT.ischemic[0], POINT.n, POINT.ischemic[1], POINT.m), cb = S.newcombe(POINT.bleed[0], POINT.n, POINT.bleed[1], POINT.m);
  html('point', `<div class="bars"><h3>Ischemic stroke, myocardial infarction or ischemic vascular death</h3>${row('Dual therapy', POINT.ischemic[0], POINT.n, 70, 'n')}${row('Aspirin alone', POINT.ischemic[1], POINT.m, 70, '')}<h3>Major bleeding</h3>${row('Dual therapy', POINT.bleed[0], POINT.n, 70, 'n')}${row('Aspirin alone', POINT.bleed[1], POINT.m, 70, '')}</div><p style="margin-top:14px">In every 1,000 people, dual therapy went with about <b>15 fewer</b> ischemic events and <b>5 more</b> major bleeding events.</p><details class="how"><summary>As numbers needed to treat and to harm</summary><p>Treating <b>${S.nnt(i.d)}</b> people prevented one ischemic event (95% CI ${S.nnt(ci[0])} to ${S.nnt(ci[1])}). Treating <b>${S.nnh(b.d)}</b> caused one more major bleeding event (95% CI ${S.nnh(cb[1])} to ${S.nnh(cb[0]).toLocaleString('en-US')}). They come from the counts, so they do not allow for people who were followed for less than 90 days. The first is rounded up and the second down, so that neither flatters the treatment. They are averages for a group. They do not say how long treatment should last or how a stroke weighs against a bleeding event.</p></details>`);
  html('cPoint', cite('point')); html('cAngel', cite('angel'));
}
function rel() {
  const q = +$('base').value / 100, p = q * .75, d = q - p; $('baseV').textContent = pc(q);
  html('rel', `<div class="bars"><div class="r"><span>Without</span><span class="t"><i style="width:${q * 200}%"></i>${(1000 * q).toFixed(0)} per 1,000</span></div><div class="r"><span>With</span><span class="t"><i class="n" style="width:${p * 200}%"></i>${(1000 * p).toFixed(0)} per 1,000</span></div></div><p style="margin-top:12px">The risk is always 25% lower (a risk ratio of 0.75). But treating 1,000 people now prevents <b>${+(1000 * d).toFixed(1)}</b> strokes, so the number needed to treat is <b>${S.nnt(d)}</b>.</p>`);
}
$('base').addEventListener('input', rel);

/* ---------- Noninferiority ---------- */
const VERDICT = { superior: ['Noninferior, and better', 'ok'], ni: ['Noninferior', 'ok'], 'ni-worse': ['Noninferior, yet worse', 'ok'], open: ['Not shown', 'bad'], inferior: ['Worse by more than the margin', 'bad'] };
function niRows(rows, margin, w, H = 58) {
  const lim = .35, L = 8, Rr = w - 8, x = v => L + (Math.max(-lim, Math.min(lim, v)) + lim) / (2 * lim) * (Rr - L), h = rows.length * H + 26, mx = x(margin);
  let o = `<rect x="${L}" y="18" width="${mx - L}" height="${h - 18}" fill="var(--bad)" opacity=".13"/>` + line(x(0), 18, x(0), h, 'var(--ink)', 1.5) + line(mx, 18, mx, h, 'var(--bad)', 3) + text(mx, 12, 'Margin', 'middle', 'b') + (x(0) - mx > 70 ? text(x(0), 12, 'No difference', w < 420 ? 'start' : 'middle') : text(x(0) + 24, 12, 'No difference'));
  rows.forEach((r, i) => {
    const y = 26 + i * H + H * .66, v = VERDICT[S.verdict(r.lo, r.hi, margin)], c = v[1] === 'ok' ? 'var(--new)' : 'var(--old)';
    o += text(L + 4, y - 18, r.name, 'start', 'b') + (r.quiet ? '' : text(Rr, y - 18, r.real ? r.lo > margin ? 'Clear of this line' : 'Crosses this line' : v[0], 'end', 'b')) + line(x(r.lo), y, x(r.hi), y, r.quiet ? 'var(--new)' : c, 4, 'stroke-linecap="round"') + `<circle cx="${x(r.d)}" cy="${y}" r="7" fill="${r.quiet ? 'var(--new)' : c}" stroke="var(--soft)" stroke-width="2"/>`;
  });
  o += [-.3, -.2, -.1, 0, .1, .2, .3].filter((_, i) => w > 420 || i % 3 === 0).map(v => text(x(v), h + 18, pts(v), 'middle', 'd')).join('') + text(L, h + 38, 'New treatment worse') + text(Rr, h + 38, w < 420 ? 'Better' : 'New treatment better', 'end');
  return `<svg viewBox="0 0 ${w} ${h + 46}" role="img" aria-label="${rows.map(r => `${r.name}: ${range(r.lo, r.hi, 1)}${r.quiet ? '' : ', ' + (r.real ? r.lo > margin ? 'clear of this line' : 'crosses this line' : VERDICT[S.verdict(r.lo, r.hi, margin)][0].toLowerCase())}`).join('. ')}">${o}</svg>`;
}
const mine = { n: 400 };
function margin() {
  const M = +$('mg').value, h = mine.n / 2, a = Math.round($('oa').value / 100 * h), r = S.compare(a, h, h / 2, h), v = S.verdict(r.lo, r.hi, -M / 100), far = Math.abs(100 * r.lo).toFixed(1), one = (x, t) => `${x} ${t}${+x === 1 ? '' : 's'}`;
  html('mgV', `Up to <b>${M} fewer</b> favorable ${M === 1 ? 'outcome' : 'outcomes'} in every 100 patients. This limit is the <b>noninferiority margin</b>.`); $('oaV').textContent = `${$('oa').value} in 100`;
  chart('ni', w => niRows([{ name: 'Your trial', ...r }], -M / 100, w, 66));
  html('niSay', `<b>${{ superior: 'Yes, and it is better.', ni: 'Yes.', 'ni-worse': 'Yes, although it is worse.', open: 'Not shown.', inferior: 'No.' }[v]}</b> ` + { superior: 'Even the lowest value that fits the result is above no difference.', ni: `The largest loss that fits the result is ${far} in 100. You accept up to ${M}.`, 'ni-worse': `There is a real loss, but at most ${far} in 100. You accept up to ${M}.`, open: `A loss of ${far} in 100 still fits the result, and you accept only ${M}. This does not prove that the new treatment is worse.${mine.n < 2000 && r.d > -M / 100 ? ' With more patients the bar gets shorter.' : ''}`, inferior: `Even the smallest loss that fits the result is more than ${M} in 100.` }[v]);
}
choose('on', [200, 400, 1000, 2000].map(n => [String(n), num(n)]), mine.n, k => { mine.n = +k; margin(); });
// A small picture of one interval against its margin
const mini = (a, b, m, d = (a + b) / 2) => { const x = v => 100 + v * 370; return `<svg viewBox="0 0 200 44" aria-hidden="true"><rect x="0" y="0" width="${x(m)}" height="44" fill="var(--bad)" opacity=".13"/>${line(x(0), 0, x(0), 44, 'var(--ink)', 1.5)}${line(x(m), 0, x(m), 44, 'var(--bad)', 3)}${line(x(a), 22, x(b), 22, 'var(--new)', 4, 'stroke-linecap="round"')}<circle cx="${x(d)}" cy="22" r="6" fill="var(--new)"/></svg>`; };
const real = k => { const [x, xn] = NI[k].a, [y, yn] = NI[k].b, r = S.compare(x, xn, y, yn); return [r.lo, r.hi, k === 'skip' ? S.orMargin(NI.skip.or, y / yn) : NI[k].margin, r.d]; };
const DRAWN = { devt: () => mini(...real('devt')), skip: () => mini(...real('skip')), taste: () => `<p class="small">Intention to treat</p>${mini(-.033, .10, -.03, .03)}<p class="small">Per protocol</p>${mini(-.02, .12, -.03, .05)}` };
html('verdicts', VERDICTS.map(v => `<div><h3>${v.name}${cite(v.k)}</h3><div class="mini">${DRAWN[v.k]()}</div><p><b class="${v.ok ? 'yes' : ''}">${v.got}.</b> ${v.text}</p></div>`).join(''));
html('niOr', `SKIP set its margin as an odds ratio. At the 57% rate of its comparison group, 0.74 is about ${pts(S.orMargin(NI.skip.or, 59 / 103), 1)} points, which is where the line is drawn. At another rate it would be a different number.`);
for (const id of ['mg', 'oa']) $(id).addEventListener('input', margin);
{
  const F = [[.02, .16, 'Noninferior, and better', 'The whole interval is above zero. To claim superiority, the plan must also have said it would be tested.'], [-.06, .09, 'Noninferior', 'It includes zero but stays clear of the margin.'], [-.085, -.01, 'Noninferior, yet worse', 'Real loss, but smaller than the loss agreed in advance.'], [-.17, .07, 'Not shown', 'It crosses the margin. The trial leaves the question open. This is not proof of being worse.'], [-.24, -.12, 'Worse by more than the margin', 'The whole interval is beyond the margin.']];
  html('five', F.map(([a, b, t, d]) => `<div>${mini(a, b, -.1)}<p><b>${t}.</b> ${d}</p></div>`).join(''));
  html('cDevt', cite('devt')); html('cSkip', cite('skip')); html('cTaste', cite('taste'));
}

/* ---------- Stopping early ---------- */
const bd = {};
const why = { benefit: 'reached the green zone, so it stops for benefit', worse: 'reached the red zone, so it stops because the treatment does worse', futility: 'became unlikely to succeed, so it stops for futility' };
function board() {
  bd.effect = [-.05, 0, 0, .05, .10, .10][Math.floor(R() * 6)]; bd.looks = S.looks(bd.effect, R); bd.k = 1; bd.end = null; showBoard();
}
function boardChart(w) {
  const H = 330, L = 6, Rr = w - 10, y = z => 14 + (5 - Math.max(-5, Math.min(5, z))) / 10 * (H - 50), x = k => L + k / 5 * (Rr - L - 8), shown = bd.end ? bd.looks : bd.looks.slice(0, bd.k), P = S.OBF;
  const path = s => P.map((b, i) => `${i ? 'L' : 'M'}${x(i + 1)} ${y(s * b)}`).join('');
  let o = `<path d="${path(1)}L${x(5)} 14L${x(1)} 14Z" fill="var(--new)" opacity=".2"/><path d="${path(-1)}L${x(5)} ${y(-5)}L${x(1)} ${y(-5)}Z" fill="var(--bad)" opacity=".16"/><path d="${path(1)}" fill="none" stroke="var(--new)" stroke-width="2.5"/><path d="${path(-1)}" fill="none" stroke="var(--bad)" stroke-width="2.5"/>`;
  o += line(L, y(0), Rr, y(0), 'var(--ink)', 1.5) + text(x(5), y(0) - 8, 'No difference', 'end', 'd') + text(x(5) - 6, 32, 'Stop for benefit', 'end', 'b') + text(x(5) - 6, y(-5) - 10, 'Stop, doing worse', 'end', 'b');
  o += line(L, y(1.96), Rr, y(1.96), 'var(--dim)', 1, 'stroke-dasharray="4 4"') + text(L + 4, y(1.96) - 6, 'P = 0.05', 'start', 'd');
  for (let k = 1; k <= 5; k++) o += text(x(k), H - 14, num(k * 160), k === 5 ? 'end' : 'middle', 'd'); o += text(L, H + 4, 'Patients followed');
  let px = x(0), py = y(0); shown.forEach((l, i) => { const late = bd.end && i >= bd.k, X = x(i + 1), Y = y(l.z); o += line(px, py, X, Y, 'var(--ink)', 2.5, late ? 'stroke-dasharray="3 5" opacity=".5"' : '') + `<circle cx="${X}" cy="${Y}" r="7" fill="${late ? 'var(--soft)' : 'var(--ink)'}" stroke="${late ? 'var(--ink)' : 'var(--soft)'}" stroke-width="2"/>`; px = X; py = Y; });
  return `<svg viewBox="0 0 ${w} ${H + 10}" role="img" aria-label="Test statistic at each analysis: ${shown.map(l => `${l.n} patients, z ${l.z.toFixed(1)}`).join('; ')}">${o}</svg>`;
}
function showBoard() {
  const l = bd.looks[bd.k - 1], rate = v => Math.round(100 * v), bar = (t, v, c) => `<span><em>${t}</em><span class="t"><span class="full"><i class="${c}" style="width:${rate(v)}%"></i></span>${rate(v)}%</span></span>`;
  const bars = `<p class="small">Favorable outcomes so far, ${num(l.n / 2)} patients in each group:</p><div class="two">${bar('New treatment', l.p, 'n')}${bar('Usual care', l.q, '')}</div>`;
  if (!bd.end) {
    html('bT', `Check ${bd.k} of 5: ${num(l.n)} of 800 patients`); html('bSay', bars);
    html('bAct', [['go', 'Keep going', bd.k < 5 ? 'The answer is not clear yet' : 'Finish the trial as planned'], ['benefit', 'Stop for benefit', 'It clearly works'], ['futility', 'Stop for futility', 'It is unlikely to succeed'], ['worse', 'Stop, it does worse', 'Patients would be better off without it']].map(([k, t, d]) => `<button type="button" class="${k === 'go' ? 'go' : ''}" data-b="${k}">${t}<small>${d}</small></button>`).join(''));
    html('bNote', `<details class="how"><summary>Hint: what would the plan look at?</summary><p>First, is the dot in a colored zone? Second, can the trial still succeed? If the treatment really added the 10 favorable outcomes per 100 that were hoped for, the chance of a significant result at the end would now be <b>${pc(l.cp)}</b>. This is the conditional power. The plan calls the trial futile when it falls below 20%.</p></details>`);
  } else {
    const real = bd.effect ? `The treatment really ${bd.effect > 0 ? 'adds' : 'takes away'} ${Math.abs(100 * bd.effect)} favorable outcomes per 100 patients.` : 'The treatment does nothing.', first = bd.looks.find(q => S.advice(q, 'strict', true) !== 'go'), fa = S.advice(first, 'strict', true), z = bd.looks[4];
    const you = bd.end === 'end' ? S.advice(l, 'strict', true) === 'benefit' ? 'The trial ran to the end and showed a benefit.' : S.advice(l, 'strict', true) === 'worse' ? 'The trial ran to the end and showed fewer favorable outcomes.' : 'The trial ran to the end without showing a difference.' : `You stopped ${{ benefit: 'for benefit', futility: 'for futility', worse: 'because it did worse' }[bd.end]} after ${num(l.n)} patients.`;
    const call = bd.end === 'benefit' ? bd.effect > 0 ? l.d > 1.4 * bd.effect ? 'You were right that it works, but the trial would report too large an effect.' : 'You were right that it works.' : 'You would have announced a treatment that does not work.' : bd.end === 'futility' ? bd.effect > 0 ? 'You gave up on a treatment that works.' : 'You spared the remaining patients a trial with no answer to find.' : bd.end === 'worse' ? bd.effect < 0 ? 'You were right that it does worse.' : l.d < 0 ? 'It does not do worse. Chance made it look that way.' : 'It does not do worse, and the results did not say so either.' : '';
    const same = bd.k === first.k && (bd.k === 5 || bd.end === fa);
    const plan = S.advice(l, 'strict', true), then = bd.end === 'end' ? '' : plan === bd.end ? 'Stopping was reasonable: the plan would also have stopped here, for the same reason.' : plan === 'go' || plan === 'end' ? 'It was not enough to stop yet, whatever the truth turned out to be.' : `The plan would also have stopped here, but ${{ benefit: 'for benefit', futility: 'for futility', worse: 'because the treatment did worse' }[plan]}.`;
    html('bT', 'How it turned out');
    html('bSay', `<dl class="found"><dt>What you did</dt><dd>${you} At that point the difference was ${pts(l.d)} per 100 patients.${bd.k < 5 ? ` The dashed line shows what would have followed, ending at ${pts(z.d)}.` : ''}</dd>${then ? `<dt>The evidence at that point</dt><dd>${then}</dd>` : ''}<dt>The truth</dt><dd>${real} ${call}</dd><dt>What the plan said</dt><dd>${same ? 'The same as you.' : 'Something else.'} ${fa === 'end' ? 'It would never have stopped this trial early.' : first.k === 5 ? `At the final check the trial ${why[fa]}.` : `At check ${first.k} the trial ${why[fa]}.`}</dd></dl>`);
    html('bAct', '<button type="button" class="go" data-b="new">Watch another trial</button>'); html('bNote', '');
  }
  chart('bChart', boardChart);
}
$('bAct').addEventListener('click', e => { const b = e.target.closest('button')?.dataset.b; if (!b) return; if (b === 'new') board(); else { if (b !== 'go') bd.end = b; else if (bd.k < 5) bd.k++; if (bd.k === 5 && b === 'go') bd.end = 'end'; showBoard(); } $('bAct').querySelector('button').focus({ preventScroll: true }); });
const mm = { eff: '0', rule: 'easy' };
function boards() {
  const e = +mm.eff, r = S.boardMany(e, mm.rule, $('mFut').checked, R), claims = r.wins + r.worse, top = Math.max(r.wins, r.worse, r.futility, r.end, 1), early = r.wins - r.benefit[4], row = (t, v, c) => `<div class="r"><span>${t}</span><span class="t"><i class="${c}" style="width:${v / top * 80}%"></i>${num(v)}</span></div>`;
  $('mH').textContent = e < 0 ? `${num(r.worse)} of 1,000 found that it does worse` : e ? `${num(r.wins)} of 1,000 found the benefit` : `${num(claims)} of 1,000 found a difference that is not real`;
  html('mBars', `<div class="bars" style="margin:0">${row('Benefit, stopped early', early, 'n')}${row('Benefit, at the end', r.benefit[4], 'n')}${row('Found that it does worse', r.worse, 'h')}${row('Stopped for futility', r.futility, '')}${row('Ended with no difference', r.end, '')}</div>`);
  html('mSay', (e < 0 ? 'The treatment does worse overall. A safety outcome such as major bleeding is counted separately, with its own rule.' : e ? r.meanEarly ? `Those that stopped early for benefit reported ${pts(r.meanEarly)} per 100 on average. The truth is ${pts(e)}. A trial tends to stop early when chance is on its side, so the effect looks too large.` : '' : mm.rule === 'easy' ? 'Every extra check is another chance to be fooled. The usual limit allows about 50 false alarms in 1,000 for one test, not for five.' : 'This rule asks for overwhelming evidence at first and relaxes toward the end. That keeps false alarms to about 50 in 1,000.'));
  html('mAdj', `On average a trial needed ${num(Math.round(r.n / 10) * 10)} of its 800 patients. After an early stop, an ordinary P value or interval ignores the earlier checks. Real reports adjust for them.`);
}
choose('mEff', [['-0.05', '5 fewer do well'], ['0', 'Nothing'], ['0.05', '5 more do well'], ['0.1', '10 more do well, as hoped']], '0', k => { mm.eff = k; boards(); });
choose('mRule', [['easy', 'As soon as P is below 0.05<small>The same limit at each of the five checks</small>'], ['strict', 'Only for very strong evidence at first<small>Strict early, looser later</small>']], 'easy', k => { mm.rule = k; boards(); });
$('mFut').addEventListener('change', boards);
html('stopped', STOPPED.map(s => `<div class="st"><b>${s.name}${cite(s.k)}<small>${s.why}</small></b><div><div class="t"><i style="width:${100 * s.n / s.of}%"></i></div><span class="small">${num(s.n)} of ${num(s.of)} planned</span></div><p>${s.text}</p></div>`).join(''));

/* ---------- Landmark trials ---------- */
const RESULT = { B: ['Better', 'ok'], I: ['Noninferior', 'ok'], N: ['No clear difference', ''], X: ['Noninferiority not shown', ''], W: ['Worse', 'bad'], M: ['Mixed', ''], E: ['Estimate only', ''] };
const lm = { area: 'all', set: 'core' };
const INDEX = new Map(LANDMARKS.map(t => [t, plain([t.name, t.tested, t.outcome, t.prim, t.ref, t.year, everyday(t), AREAS[t.area], (t.bars || []).map(b => b[0]).join(' ')].join(' '))]));
const DETAIL = new Map(LANDMARKS.map(t => [t, INDEX.get(t) + ' ' + plain([t.pop, t.des, t.harm, t.found, t.method, t.since].join(' '))])), TEXTS = [...INDEX.values()];
function pair(t) {
  if (!t.bars) return `<span class="ef">${t.effect}</span>`;
  const yes = !isRate(t), last = t.bars.length - 1;
  return `<span class="two">${t.bars.map(([name, v], i) => `<span><em>${name}</em><span class="t">${yes ? `<b class="full"><i class="${i < last ? 'n' : ''}" style="width:${v}%"></i></b>` : ''}${v}${unit(t)}</span></span>`).join('')}</span>`;
}
// The primary result comes first. Where the bars show another outcome, both are named
const measured = t => t.prim ? `<small><b>Primary outcome:</b> ${t.prim}. ${t.effect}</small><small><b>Bars:</b> ${t.outcome}</small>` : t.outcome ? `<small>${t.outcome}</small>` : '';
function trial(t) {
  const [name, c] = RESULT[t.v], row = (h, x) => x ? `<dt>${h}</dt><dd>${x}</dd>` : '';
  return `<details class="lt"><summary><span class="who"><b>${t.name}</b><small>${t.year}, ${num(t.n)} people</small></span><span class="what">${t.tested}${measured(t)}</span>${pair(t)}<span class="vs"><span class="v ${c}">${name}${t.dose ? `, ${t.dose}` : ''}</span>${t.sur ? '<span class="v">Surrogate outcome</span>' : ''}${t.more ? '<span class="v harm">With more harm</span>' : ''}</span></summary><div class="more"><dl>${row('Who', t.pop)}${row('Design', t.des)}${row('Follow-up', t.fu)}${t.des ? row('Primary outcome', `${t.prim || t.outcome}. ${t.effect}`) : row('Effect', t.bars && !t.prim && t.effect)}${row('Safety', t.harm && t.harm + (t.hl ? ` <a href="${t.hl}">Source</a>` : ''))}${row('Also', t.found)}${row('Method', t.method)}${row('Since then', t.since && `${t.since} <a href="${t.link}">${t.link.includes('fda.gov') ? 'FDA notice' : 'Open that paper'}</a>`)}</dl><p class="small">${t.ref} <a href="${t.doi ? `https://doi.org/${t.doi}` : `https://pubmed.ncbi.nlm.nih.gov/${t.pmid}/`}">${t.doi ? `doi:${t.doi}` : `PubMed ${t.pmid}`}</a></p></div></details>`;
}
function landmarks() {
  const typed = $('lq').value, words = wordsOf(typed), v = $('lv').value, tests = words.map(w => matcher(w, TEXTS));
  const fits = t => (lm.area === 'all' || t.area === lm.area) && (!v || (v === 'more' ? t.more : v === 'sur' ? t.sur : t.v === v)) && tests.every(f => f(DETAIL.get(t)));
  // A search looks through every trial, so that a name is never hidden by the shorter list
  // A trial's own name finds it whatever the topic and result chosen above. If nothing has the word, the closest names are offered
  const all = LANDMARKS.filter(t => fits(t) || words.length && isNamed(typed, t.name)), core = all.filter(t => t.core), hits = lm.set === 'core' && !words.length && core.length ? core : all;
  const rest = all.length - hits.length, starts = words.map(w => new RegExp(`(?<![a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)), near = words.length && !LANDMARKS.some(t => isNamed(typed, t.name) || starts.every(r => r.test(DETAIL.get(t)))) ? closest(typed, LANDMARKS) : [];
  html('lcount', near.length ? `No trial has this exact name. ${near.length > 1 ? 'The closest names are' : 'The closest name is'} ${near.map(t => t.name).join(', ')}` : hits.length || rest ? `${hits.length} of ${LANDMARKS.length} trials${rest ? `. <button type="button" class="link" id="lrest">Show ${rest} more ${lm.area === 'all' ? 'trials' : 'on this topic'}</button>` : words.length && lm.set === 'core' ? '. A search looks through all of them' : ''}` : 'No trial fits. Try another word, or choose all topics and results.');
  // A trial with this name comes first, then trials of this treatment or topic, then those that only mention the word
  const first = t => isNamed(typed, t.name), named = words.length ? hits.filter(t => !near.includes(t) && (first(t) || tests.every(f => f(plain(t.name))))).sort((a, b) => first(b) - first(a)) : [], about = hits.filter(t => !near.includes(t) && !named.includes(t) && tests.every(f => f(INDEX.get(t)))), aside = hits.filter(t => !near.includes(t) && !named.includes(t) && !about.includes(t)), group = (title, g) => g.length ? `<section><h2>${title}</h2>${g.map(listedTrial).join('')}</section>` : '';
  html('llist', group(near.length > 1 ? 'Closest names' : 'Closest name', near) + group('Trials with this name', named) + Object.entries(AREAS).map(([k, title]) => group(title, about.filter(t => t.area === k))).join('') + group('Mentioned in the details', aside));
}
// Trials with a figure of their own. Takeaways shows the same figure under its row, so only this list adds it to the card
const FIGS = { ELAN }, listedTrial = t => FIGS[t.name] ? trial(t).replace(/<\/div><\/details>$/, () => `${sizes(FIGS[t.name])}</div></details>`) : trial(t);
html('lv', '<option value="">Any</option>' + Object.entries(RESULT).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('') + '<option value="more">With more harm</option><option value="sur">Surrogate outcome</option>');
choose('larea', [['all', 'All topics'], ...Object.entries(AREAS)], lm.area, k => { lm.area = k; landmarks(); });
choose('lset', [['core', `Start with ${LANDMARKS.filter(t => t.core).length}`], ['full', `All ${LANDMARKS.length} trials`]], lm.set, k => { lm.set = k; landmarks(); });
$('lcount').addEventListener('click', e => { if (e.target.id === 'lrest') { $('lset').querySelector('[data-k=full]').click(); $('lcount').tabIndex = -1; $('lcount').focus({ preventScroll: true }); } });
$('lq').addEventListener('input', landmarks); $('lv').addEventListener('change', landmarks);

/* ---------- Landmark trials at a glance ---------- */
const byName = new Map(LANDMARKS.map(t => [t.name, t])), places = r => r.some(v => v % 1) ? Math.max(1, ...r.map(v => (String(v).split('.')[1] || '').length)) : 0, fixed = (v, d) => v ? v.toFixed(d > 2 ? Math.max(2, places([v])) : d).replace('-', '−') : v.toFixed(d > 1 ? 0 : d);
const limits = r => { const d = places(r); return r[2] == null ? `${fixed(r[1], d)} or more` : `${fixed(r[1], d)} to ${fixed(r[2], d)}`; };
const paper = name => { const t = byName.get(name); return `<a href="https://doi.org/${t.doi}">${name}</a>`; }, cap = s => s[0].toUpperCase() + s.slice(1);
function ratios(g, group, i) {
  const lin = group.lin, none = lin ? 0 : 1, [min, max, ticks] = group.axis || g.axis, pos = v => lin ? (v - min) / (max - min) : Math.log(v / min) / Math.log(max / min), at = v => 100 * pos(Math.max(min, Math.min(max, v))), m = g.meta.group === i && g.meta;
  const track = ([e, lo, hi], pooled) => { const end = at(hi ?? max); return `<div class="tr" aria-hidden="true"><i class="one" style="left:${at(none)}%"></i><i class="ci${lo < min ? ' off' : ''}${hi == null ? ' on' : ''}" style="left:${at(lo)}%;width:${end - at(lo)}%"></i><i class="pt${pooled ? ' sq' : ''}" style="left:${at(e)}%"></i></div>`; };
  const row = (name, small, r, pooled) => `<tr role="row"${pooled ? ' class="pooled"' : ''}><th role="rowheader" scope="row">${name}<small>${small}</small></th><td role="cell" class="pl">${track(r, pooled)}</td><td role="cell" class="es"><b>${fixed(r[0], places(r))}</b> <span>${limits(r)}</span></td></tr>`;
  const [left, right, says] = g.words || [`Favors ${g.up ? g.b : g.a}`, `Favors ${g.up ? g.a : g.b}`, `${g.up ? 'Above' : 'Below'} ${none} favors ${g.a}.`];
  return `<section class="stage"><div><h3>${group.outcome}</h3><p class="small">${group.name}. ${says}</p></div>
    <table class="fp" role="table" aria-label="${group.name}, ${group.outcome}"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Trial</th><th role="columnheader" scope="col" class="dir"><div><span style="width:${at(none)}%">${left}</span><span>${right}</span></div></th><th role="columnheader" scope="col" class="es">${lin ? 'Difference' : group.name} <span>95% CI</span></th></tr></thead>
    <tbody role="rowgroup">${group.rows.map(r => { const t = byName.get(r.t); return row(paper(r.t), `${t.year}, ${num(t.n)} people. ${r.who}`, r.r); }).join('')}${m ? row(`<em>Formal meta-analysis</em><a href="https://doi.org/${m.doi}">${m.name}</a>`, `${m.year}, ${m.of}`, m.r, true) : ''}</tbody><tfoot aria-hidden="true"><tr><td></td><td><div class="ax">${ticks.map(v => `<span style="left:${at(v)}%">${String(v).replace('-', '−')}</span>`).join('')}</div></td><td></td></tr></tfoot></table></section>`;
}
const grid = ({ cols, rows }) => `<table class="ht" role="table"><thead role="rowgroup"><tr role="row"><th role="columnheader" scope="col">Trial</th>${cols.map(c => `<th role="columnheader" scope="col">${c}</th>`).join('')}</tr></thead><tbody role="rowgroup">${rows.map(([t, ...v]) => `<tr role="row"><th role="rowheader" scope="row">${t}</th>${v.map((x, i) => x ? `<td role="cell"><em>${cols[i]}</em>${said(x)}</td>` : '<td role="cell" class="no"></td>').join('')}</tr>`).join('')}</tbody></table>`;
const ratio = /\b(OR|RR|HR|[Rr]atio)\b/;
function glance(k) {
  const g = GLANCE.find(x => x.k === k), m = g.meta, h = g.harm, f = g.facts, lin = g.groups.map(x => !!x.lin), beyond = g.groups.some(x => x.rows.some(({ r }) => r[1] < (x.axis || g.axis)[0] || r[2] == null));
  const none = lin.every(Boolean) ? '0' : lin.some(Boolean) ? '1 for a ratio, or 0 for a difference,' : '1';
  html('gbody', `<h2>${g.q}</h2>${g.groups.map((x, i) => ratios(g, x, i)).join('')}<p class="small">No difference is ${none} on the scale. Every dot has the same size, whatever the size of the trial.${beyond ? ' An arrow means that the interval goes beyond the plot.' : ''}</p>
  <div class="${g.out.length ? 'cols' : 'one'}"><section><h2>What differs between these trials</h2><ul class="ds">${g.differ.map(x => `<li>${x}</li>`).join('')}</ul></section>
  ${g.out.length ? `<section><h2>Not in the plot, and why</h2>${g.out.some(o => ratio.test(o[1]) || /^Difference/.test(o[1])) ? `<p class="small">Ratios and differences compare ${g.a} with ${g.b}, unless the reason says otherwise.</p>` : ''}<dl class="kinds">${g.out.map(([t, r, why]) => `<dt>${paper(t)}</dt><dd>${r}. ${why}</dd>`).join('')}</dl></section>` : ''}</div>
  ${f ? `<details class="how"><summary>Who could enter each trial, and on which imaging</summary>${grid(f)}<p class="small">${f.note}</p></details>` : ''}
  <section><h2>Harm</h2><p class="small">Definitions and time points differ between trials.${ratio.test(JSON.stringify(h.rows)) ? ` A ratio compares ${g.a} with ${g.b}. Above 1 means more events with ${g.a}.` : ''}</p>${grid(h)}</section>
  <section class="paper"><h2>The formal meta-analysis: ${m.name}, ${m.year}</h2><p><b>${m.main || `${m.measure}: ${fixed(m.r[0], places(m.r))}, ${m.ci || '95% CI'} ${limits(m.r)}.`}</b> ${m.of}. ${m.more}${ratio.test(m.measure + m.more) ? ` Each ratio compares ${g.a} with ${g.b}.` : ''}</p><p class="small">${m.ref} <a href="https://doi.org/${m.doi}">doi:${m.doi}</a></p></section>`);
}
// A cell of the harm table. Each number has its own line and says which group it belongs to
const said = x => x.split('|').map(l => `<span${/:$/.test(l) ? ' class="of"' : ''}>${x.includes('|') ? l.replace(/^(None|(?:under )?[\d.]+%?)/, '<b>$1</b>') : l}</span>`).join('');
// Two short rows of buttons, a topic and then its questions, in place of one long list
const asked = {}, questions = k => GLANCE.filter(g => g.area === k).map(g => [g.k, g.title]);
const pQuestion = choose('gpick', questions(GLANCE[0].area), GLANCE[0].k, k => { asked[GLANCE.find(g => g.k === k).area] = k; glance(k); });
const pTopic = choose('garea', Object.entries(TOPICS), GLANCE[0].area, topic);
function topic(k) { const list = questions(k), q = asked[k] || list[0][0]; pTopic(k); pQuestion(q, list); glance(q); }
const pView = choose('lview', [['landmark', 'Trial by trial'], ['glance', 'At a glance'], ['takeaways', 'Takeaways']], 'landmark', k => { view(k); try { history.replaceState(null, '', '#' + k); } catch { /* inside a frame */ } });
const VIEWS = { landmark: 'lall', glance: 'glance', takeaways: 'take' };
function view(k) { const v = VIEWS[k] ? k : 'landmark'; pView(v); for (const [n, id] of Object.entries(VIEWS)) $(id).hidden = n !== v; }

/* ---------- Takeaways ---------- */
// Each trial name opens the card of that trial under the statement that rests on it
const names = x => x.replace(/\{([^}]+)\}/g, (_, n) => `<button type="button" class="link" data-t="${n}" aria-expanded="false">${n}</button>`);
// Stroke sizes with example images, from one sheet of 4 by 5 cells. at: the next cell
const sizes = f => { let at = 0; return `<figure class="sz"><figcaption>${f.title}</figcaption>${f.rows.map(r => `<section><div><h4>${r.size}</h4><p>${r.def}</p><table><thead><tr><td></td><th scope="col">Start</th><th scope="col">Events</th></tr></thead><tbody><tr><th scope="row">Early</th><td>${r.early}</td><td>${r.ev[0]}</td></tr><tr><th scope="row">Later</th><td>${r.late}</td><td>${r.ev[1]}</td></tr></tbody></table></div><ul>${r.pics.map(p => { const n = at++; return `<li><i style="background-position:${n % 4 * 100 / 3}% ${(n >> 2) * 25}%"></i>${p}</li>`; }).join('')}</ul></section>`).join('')}<p class="small">${f.note}</p><p class="small">${f.credit}</p></figure>`; };
// One row for each situation: the patient, what to do, and two tags. The trials, the guideline and all limits are inside. The first part of the situation is bold, and "NIHSS 3 or less, or TIA" stays together
const PIPS = { Strong: 3, Moderate: 2, Weak: 1 };
function situation(i) {
  const [, a, b] = i.who.match(/^(.*?(?:[,:](?! or )|$))(.*)$/), [word, on] = i.grade, p = PIPS[word];
  return `<details class="tk-row"><summary><span class="who"><b>${b ? `${a.slice(0, -1)}<span class="vh">${a.at(-1)}</span>` : a}</b>${b ? `<span>${b}</span>` : ''}</span> <span class="act">${i.act}${i.key ? ` <span class="lim"><b>${i.key.length > 1 ? 'Limits' : 'Limit'}:</b> ${i.key.join(' ')}</span>` : ''}</span> <span class="tags"><span class="str"><small>Guideline: </small><b>${p ? `<i aria-hidden="true" class="p${p}"></i>` : ''}${word}</b>${on ? ` <em>${on}</em>` : ''}</span> <span class="tag ${i.fit}">${FIT[i.fit]}</span></span></summary>
  <div class="in-row"><dl><dt>Trials</dt><dd>${names(i.ev)}</dd><dt>Guideline</dt><dd>${i.gl}</dd>${i.but ? `<dt>Limits</dt><dd><ul>${i.but.map(b => `<li>${b}</li>`).join('')}</ul></dd>` : ''}</dl><div class="cards"></div>${i.fig ? sizes(i.fig) : ''}</div></details>`;
}
const tk = { k: TAKEAWAYS[0].k }, tkRows = () => [...$('tbody').querySelectorAll('.tk-row')], listed = open => { $('tpick').classList.toggle('show', open); $('topen').setAttribute('aria-expanded', open); };
const allOpen = () => { const o = tkRows().every(r => r.open); $('tall').textContent = o ? 'Close all rows' : 'Open all rows'; };
function takeaways(k) {
  const n = TAKEAWAYS.findIndex(x => x.k === k), t = TAKEAWAYS[n], next = TAKEAWAYS[n + 1]; tk.k = k; for (const b of $('tlist').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === k);
  $('tnow').textContent = t.title; listed(false);
  html('tsrc', (t.g.length ? `${t.g.length > 1 ? 'Guidelines' : 'Guideline'}: ${t.g.map(g => { const x = GUIDES[g]; return `<a href="https://doi.org/${x.doi}">${x.name}</a>${x.fix ? ` (<a href="https://doi.org/${x.fix}">correction</a>)` : ''}`; }).join(', ')}. ` : '') + 'Checked on December 29, 2026.');
  html('tbody', `<div><h2 tabindex="-1">${t.q}</h2><p class="lead">${t.lead}</p>${t.note ? `<p class="small">${t.note}</p>` : ''}</div><div><div class="tk-head"><span>Your patient</span><span>What to do</span><span>Guideline, and how the trials fit</span><button type="button" class="link" id="tall">Open all rows</button></div><div class="tk">${t.items.map(situation).join('')}</div></div>`);
  html('tnext', `<p>Practice: ${Object.entries(PRACTICE[k]).map(([s, name]) => `<a href="../simulators/${s}/">${name}</a>`).join(', ')}</p>${next ? `<button type="button" class="link" data-k="${next.k}">Next topic: ${next.title}</button>` : ''}`);
}
// A topic has its own address, such as #takeaways/evt
const toTopic = k => { takeaways(k); try { history.replaceState(null, '', '#takeaways/' + k); } catch { /* inside a frame */ } };
$('tbody').addEventListener('click', e => {
  if (e.target.id === 'tall') { const o = !tkRows().every(r => r.open); for (const r of tkRows()) r.open = o; return; }
  const b = e.target.closest('[data-t]'); if (!b) return; const row = b.closest('.tk-row'), was = b.getAttribute('aria-expanded') === 'true';
  row.querySelectorAll('[data-t]').forEach(x => x.setAttribute('aria-expanded', 'false')); const at = row.querySelector('.cards'); at.innerHTML = was ? '' : trial(byName.get(b.dataset.t));
  if (!was) { b.setAttribute('aria-expanded', 'true'); at.firstElementChild.open = true; at.scrollIntoView({ block: 'nearest' }); }
});
$('tbody').addEventListener('toggle', e => { if (e.target.matches('.tk-row')) allOpen(); }, true);
addEventListener('beforeprint', () => { for (const r of tkRows()) r.open = true; });
html('tpick', `<button type="button" id="topen" aria-expanded="false" aria-controls="tlist"><span>Topic: <b id="tnow"></b></span><u>Change</u></button><div id="tlist">${SETS.map((name, n) => `<div role="group" aria-label="${name}"><h3>${name}</h3><div>${TAKEAWAYS.filter(t => t.set === n).map(t => `<button type="button" data-k="${t.k}">${t.title}</button>`).join('')}</div></div>`).join('')}</div>`);
$('topen').addEventListener('click', () => listed(!$('tpick').classList.contains('show')));
$('tpick').addEventListener('keydown', e => { if (e.key === 'Escape' && $('tpick').classList.contains('show')) { listed(false); $('topen').focus(); } });
$('tlist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const small = $('topen').offsetParent; toTopic(b.dataset.k); if (small) $('topen').focus({ preventScroll: true }); const at = $('tbody'); if (at.getBoundingClientRect().top > innerHeight * .6) at.scrollIntoView({ block: 'start' }); });
$('tnext').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; toTopic(b.dataset.k); $('take').scrollIntoView(); $('tbody').querySelector('h2').focus({ preventScroll: true }); });

/* ---------- Practice ---------- */
const KEY = 'trials-lab-answers'; let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private window */ }
const qz = { i: Math.max(0, CASES.findIndex(c => !(c.id in saved))), pick: null, typed: '' };
// Where each question is explained
const TIP = { nnt: 'read', cross: 'read', small: 'run', ni: 'margin', failed: 'margin', look: 'stop', early: 'stop', entry: 'run', balance: 'read' };
const isRight = c => c.num ? c.num.some(([a, b]) => +qz.typed >= a && +qz.typed <= b) : qz.pick === c.a;
function answer() { const c = CASES[qz.i], s = isRight(c) ? 1 : 0; if (!(c.id in saved)) { saved[c.id] = s; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private window */ } } window.Neurountangled?.done(c.id, s); quiz(); $('qWhy').focus(); }
function quiz() {
  const c = CASES[qz.i], did = qz.pick != null, ok = did && isRight(c); $('qN').textContent = `Question ${qz.i + 1} of ${CASES.length}. Read the short case, then answer. Every answer is explained.`; $('qT').textContent = c.t; $('qK').textContent = c.kind;
  const tip = did ? '' : TIP[c.id] ? `<p class="small" style="margin-top:14px">Not sure? See <a href="#${TIP[c.id]}">${{ run: 'Run a trial', read: 'Read the result', margin: 'Noninferiority', stop: 'Stopping early' }[TIP[c.id]]}</a> first.</p>` : '';
  html('qBody', `<p class="s">${c.s}</p>${c.A ? `<div class="fig">${grotta(c.A, c.B, c.names)}</div>` : ''}${c.ci ? '<div class="fig paper"><div id="qci"></div></div>' : ''}<p class="q">${c.q}</p>` +
    (c.num ? `<form class="num" id="qf"><input id="qn" inputmode="decimal" autocomplete="off" aria-label="Your answer" value="${did ? qz.typed : ''}" ${did ? 'disabled' : ''}>${did ? '' : '<button>Check</button>'}</form>` : `<div class="opts">${c.o.map(([t, w], i) => `<button type="button" data-o="${i}" ${did ? 'disabled' : ''} class="${did ? i === c.a ? 'r' : i === qz.pick ? 'w' : '' : ''}">${t}${did && (i === qz.pick || i === c.a) ? `<small>${w}</small>` : ''}</button>`).join('')}</div>`) +
    (did ? `<div class="why" id="qWhy" tabindex="-1"><p><b>${ok ? 'Correct.' : c.num ? `Not quite. The answer is ${c.show}.` : 'Not the best answer.'}</b> ${c.why}</p><div class="acts">${qz.i < CASES.length - 1 ? '<button type="button" class="go" data-n="next">Next case</button>' : ''}<button type="button" data-n="again">Try again</button></div></div>` : tip));
  if (c.ci) chart('qci', w => niRows(c.ci.map(([name, lo, hi]) => ({ name, lo, hi, d: (lo + hi) / 2, quiet: true })), c.margin, w, 48));
  const v = Object.values(saved); html('score', `<b>${v.length} of ${CASES.length}</b> answered, <b>${S.sum(v)}</b> right on the first try`);
  html('qList', CASES.map((x, i) => `<button type="button" data-i="${i}" aria-label="Question ${i + 1}: ${x.t}${x.id in saved ? saved[x.id] ? ', right' : ', missed' : ''}" ${i === qz.i ? 'aria-current="true"' : ''} class="${x.id in saved ? saved[x.id] ? 'r' : 'w' : ''}">${i + 1}</button>`).join(''));
}
const open = i => { qz.i = i; qz.pick = null; qz.typed = ''; quiz(); $('qT').tabIndex = -1; $('qT').focus({ preventScroll: true }); $('p-quiz').scrollIntoView(); };
$('qList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(+b.dataset.i); });
$('qBody').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) { qz.pick = +b.dataset.o; answer(); } else if (b.dataset.n) open(qz.i + (b.dataset.n === 'next')); });
$('qBody').addEventListener('submit', e => { e.preventDefault(); const v = $('qn').value.trim().replace(',', '.').replace(/[−–]/g, '-').replace(/[^0-9.-]/g, ''); if (!v || Number.isNaN(+v)) return $('qn').focus(); qz.typed = v; qz.pick = 0; answer(); });

/* ---------- Page ---------- */
html('refs', Object.entries(REFS).map(([k, [t, d]]) => `<li id="r-${k}">${t} <a href="https://doi.org/${d}">doi:${d}</a></li>`).join('')); html('cObf', cite('obf')); html('cIms', cite('ims')); html('cCon', cite('consort25'));
const TABS = ['landmark', 'run', 'read', 'margin', 'stop', 'quiz'];
function show() {
  const [h, sub] = location.hash.slice(1).split('/'); if (h.startsWith('r-')) return; if (h === 'takeaways' && sub !== tk.k && TAKEAWAYS.some(t => t.k === sub)) takeaways(sub); const t = VIEWS[h] ? 'landmark' : TABS.includes(h) ? h : 'landmark'; if (t === 'landmark') view(h);
  for (const k of TABS) { $('p-' + k).hidden = k !== t; const a = document.querySelector(`nav a[href="#${k}"]`); if (k === t) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  if (t === 'run') paintRun(2);
}
// while the page scrolls, the row of sections stays on top. Where the title is above that row, it scrolls away
const head = document.querySelector('header'), stay = () => { const top = e => head.querySelector(e).getBoundingClientRect(), up = head.getBoundingClientRect().top - top('nav').top; head.style.setProperty('--up', `${top('nav').top < top('h1').bottom - 4 ? 0 : Math.round(up)}px`); }; new ResizeObserver(stay).observe(head); document.fonts?.ready.then(stay);
addEventListener('hashchange', () => { show(); if ([...TABS, ...Object.keys(VIEWS)].includes(location.hash.slice(1).split('/')[0])) scrollTo(0, 0); });
new ResizeObserver(() => paintRun(2)).observe($('cA'));
takeaways(tk.k); change(); show(); read(); rel(); margin(); board(); boards(); landmarks(); topic(GLANCE[0].area); quiz();
