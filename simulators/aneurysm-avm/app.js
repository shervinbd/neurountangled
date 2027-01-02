import { FIND, READ, SITES, SOURCES, LAB, AVM_SITES, MRA, DSA } from './cases.js?v=20261230rev14';
import { project, sizeBand, BANDS, phases, elapss, span, crossed, sacParts, isuia, isuiaBand, ISUIA_BANDS, ucas, gradeRange, over, avmFactors, marsFactors, RATES } from './logic.js?v=20261230rev14';
import { Mip } from './mip.js?v=20261230rev14';
const $ = q => document.querySelector(q), panel = $('#panel'), stage = $('#stage'), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const el = (t, h, c) => { const e = document.createElement(t); if (h != null) e.innerHTML = h; if (c) e.className = c; return e; };
let mode = 'risk'; const at = { find: 0, read: 0 }, LISTS = { find: FIND, read: READ };
// On the website, finished cases are kept in this browser by the shared bar. In the single file they last until the page closes.
const done = Object.fromEntries(Object.entries(LISTS).map(([m, l]) => [m, new Set(l.flatMap((c, i) => window.Neurountangled?.has(`${m}-${c.id}`) ? [i] : []))]));
const finish = (m, marks) => { const i = at[m]; done[m].add(i); window.Neurountangled?.done(`${m}-${LISTS[m][i].id}`, marks.reduce((s, x) => s + x, 0) / marks.length); };
const say = t => { $('#live').textContent = ''; setTimeout(() => { $('#live').textContent = t; }, 60); };
const mipBox = el('div'); let mip;

/* ---------- shared pieces ---------- */
const pick = (list, m) => { const d = el('div', '', 'pick'); d.setAttribute('role', 'group'); d.setAttribute('aria-label', 'Cases'); list.forEach((c, i) => { const b = el('button', i + 1); b.type = 'button'; b.setAttribute('aria-label', `Case ${i + 1}${done[m].has(i) ? ', done' : ''}`); b.setAttribute('aria-pressed', i === at[m]); if (done[m].has(i)) b.className = 'done'; b.onclick = () => { at[m] = i; start(true); }; d.append(b); }); return d; };
// ok: true, false, or a share between 0 and 1 for a close answer
const verdict = (ok, right, text, name) => `<li><h3>${name}</h3><p class="v ${ok === true || ok === 1 ? 'ok' : ok ? 'near' : 'bad'}">${right}</p><p>${text}</p></li>`;
function options(box, list, f) { const d = el('div', '', 'opts'); for (const [k, n, s] of list) { const b = el('button', esc(n) + (s ? `<small>${esc(s)}</small>` : '')); b.type = 'button'; b.onclick = () => f(k, n); d.append(b); } box.append(d); }
const go = (t, f, c = 'go') => { const b = el('button', t, c); b.type = 'button'; b.onclick = f; return b; };
const focusAsk = tap => { if (tap && innerWidth < 1000) return $('.viewer').scrollIntoView({ block: 'start' }); const h = panel.querySelector('.ask h3, .end'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); const r = h.getBoundingClientRect(); if (r.top > innerHeight - 90 || r.top < 0) h.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } };

/* ---------- 1. find the aneurysm ---------- */
let F;
const wide = c => mip.show(`img/${c.id}.webp`, { cols: 4, w: 640, h: MRA[c.id].h, s: 640 / 150, label: 'Turning MR angiogram of the brain arteries. The slider below turns it. To mark a spot, move the cross with the arrow keys and press Enter.' });
const close = (c, n = 1) => mip.show(`img/${c.id}z${n}.webp`, { cols: 6, w: 320, h: 320, s: 320 / 40.2, base: -20.1, mm: 30, label: 'Close view of the aneurysm, 30 mm wide. Mark one end of its longest width, then the other. Arrow keys move the cross and Enter marks.' });
function findStart() {
  const c = FIND[at.find]; F = { c, step: 'find', miss: 0, got: [], log: [], marks: [] }; mip.a = 0; wide(c); mip.live = true; mip.onTap = findTap; mip.onTurn = null; $('#note').textContent = 'Drag to turn the head. A short tap marks a spot.'; findPanel();
}
const les = c => MRA[c.id].les;
function findTap(p, a) {
  const c = F.c;
  if (F.step === 'find') {
    const hit = les(c).findIndex((l, i) => { const q = project(l, a); return !F.got.includes(i) && Math.hypot(q.x - p.x, q.y - p.y) < 6.5; });
    if (hit >= 0) { F.got.push(hit); mip.marks = F.got.map(i => ({ ...les(c)[i], r: 6 })); mip.draw(); if (c.many && F.got.length < c.many.length) { F.tip = `Found ${F.got.length}. ${c.many[hit]}. Keep looking.`; return findPanel(true); } return found(true); }
    F.miss++; mip.marks = [...F.got.map(i => ({ ...les(c)[i], r: 6 })), { x: p.x, z: p.y, flat: 1, a, r: 4, no: 1 }]; mip.draw();
    F.tip = F.miss > 1 ? 'Not there either. Follow each artery from its trunk outward, and check every place where it divides.' : 'Not there. Turn the picture: a crossing or a loop usually opens up.'; findPanel(true);
  } else if (F.step === 'size' && !F.sizeDone) {
    if (!F.p1 || F.p1.a !== a) F.p1 = { ...p, a }; else { F.cal = [F.p1, p, a]; F.mm = Math.hypot(p.x - F.p1.x, p.y - F.p1.y); F.p1 = null; }
    const f = q => ({ x: q.x, z: q.y, flat: 1 }); mip.marks = F.p1 ? [{ ...f(F.p1), a, r: .5 }] : [{ line: [f(F.cal[0]), f(F.cal[1])], a }]; mip.draw(); findPanel(true);
  }
}
function found(self) {
  const c = F.c; F.tip = ''; mip.live = false;
  const name = c.many ? 'Three aneurysms' : c.fusi ? 'Basilar artery' : `${SITES[c.site][0]}${c.side ? ', ' + c.side : ''}`;
  if (!self) { mip.marks = les(c).map(l => ({ ...l, r: 6 })); }
  F.name = name; F.self = self;
  if (c.many) { F.marks.push(self ? 1 : F.got.length / 3); F.log.push(verdict(self ? true : F.got.length / 3, self ? 'You found all three' : `You found ${F.got.length} of 3`, c.many.join('. ') + '. ' + c.where, 'How many')); F.step = 'end'; } else { F.marks.push(self ? 1 : 0); F.step = 'site'; }
  mip.draw(); findPanel();
}
const calLine = ([a, x1, y1, x2, y2]) => { return { line: [{ x: -x1, z: -y1, flat: 1 }, { x: -x2, z: -y2, flat: 1 }], a }; };
function sized() {
  const c = F.c, m = F.mm, off = m ? Math.min(...[c.mm, c.pub || c.mm].map(v => Math.abs(m - v))) : 99, ok = off <= Math.max(1, .15 * c.mm) ? 1 : off <= Math.max(1.5, .25 * c.mm) ? .5 : 0, b = c.fusi ? null : BANDS[sizeBand(c.mm)], other = m && b && BANDS[sizeBand(m)] !== b; F.marks.push(ok); mip.live = false; mip.a = c.cal[0]; mip.marks = [calLine(c.cal)]; mip.turn(c.cal[0]);
  F.log.push(verdict(ok, m ? `You measured ${m.toFixed(1)} mm. Our line gives about ${c.mm}.` : `About ${c.mm} mm`, c.fusi ? `Measure the largest width at a right angle to the artery’s course. Report the length of the widened part separately, here about ${c.len} mm. ${c.more}` : `That is ${b}. Take the longest line across the whole sac, on the view that shows it best. The neck is measured separately.${other ? ` Your line falls in another PHASES size group, ${BANDS[sizeBand(m)]}. Near a cut-off, a small error of measurement changes the score.` : ''}${c.pub ? ` The table published with the dataset lists ${c.pub} mm.${BANDS[sizeBand(c.pub)] !== b ? ` That is ${BANDS[sizeBand(c.pub)]}, another PHASES size group, so the two readings give different scores.` : ''}` : ''}${c.more ? ' ' + c.more : ''}`, 'Size'));
  F.step = c.shape || c.fusi ? 'shape' : 'end'; findPanel();
}
// Several aneurysms: one button each for its close view and measurement line
function sizes(ask, c) {
  const p = el('p', 'A turning picture stacks the sac, its artery and the branches on top of each other. Choose one to see what a line across it picks up.'), b = el('div', '', 'btns'); p.setAttribute('role', 'status');
  c.many.forEach((t, i) => b.append(go(t.split(',')[0], e => { close(c, i + 1); mip.live = false; mip.marks = [calLine(c.cals[i])]; mip.turn(c.cals[i][0]); $('#note').textContent = 'Close view, 30 mm wide.'; p.textContent = c.notes[i]; [...b.children].forEach((x, j) => x.setAttribute('aria-pressed', j === i)); }, 'ghost')));
  ask.prepend(el('h3', 'Why a turning picture cannot size these'), b, p);
}
function findPanel(keep) {
  const c = F.c, i = at.find; panel.replaceChildren(pick(FIND, 'find'), el('h2', `Case ${i + 1}`), el('p', `MR angiogram of a real person${c.age ? `, aged ${c.age}` : ''}. ${c.age ? 'Symptoms and history are' : 'Age, symptoms and history are'} not known.`)); const log = el('ul', F.log.join(''), 'ans'); if (F.log.length) panel.append(log);
  const ask = el('div', '', 'ask'); panel.append(ask);
  if (F.step === 'find') {
    ask.innerHTML = `<h3>Is there an aneurysm?</h3><p>${F.tip || 'There may be one, several or none. Tap it on the angiogram.'}</p>`; const b = el('div', '', 'btns');
    b.append(go(F.got.length ? 'There are no more' : 'I see none', () => { if (c.none) { F.marks.push(F.miss ? .5 : 1); F.log.push(verdict(true, 'Right, none shows on these views', c.look, 'Is there an aneurysm?')); F.step = 'end'; mip.live = false; mip.marks = []; mip.draw(); findPanel(); } else { found(false); } }));
    if (F.miss > 1) b.append(go(c.none ? 'Tell me' : 'Show me', () => { if (c.none) { F.marks.push(0); F.log.push(verdict(false, 'None shows on these views', c.look, 'Is there an aneurysm?')); F.step = 'end'; mip.live = false; mip.marks = []; mip.draw(); findPanel(); } else found(false); }, 'ghost')); ask.append(b);
  } else if (F.step === 'site') {
    ask.innerHTML = `<h3>${F.self ? 'You found it.' : 'It is in the yellow ring.'} Which artery is it on?</h3>`;
    options(ask, Object.entries(SITES).map(([k, v]) => [k, ...v]), k => { F.marks.push(k === c.site ? 1 : 0); F.log.push(verdict(k === c.site, F.name, c.where, 'Site')); F.step = 'size'; F.mm = 0; close(c); mip.a = 0; mip.live = true; $('#note').textContent = 'Close view, 30 mm wide.'; findPanel(); });
  } else if (F.step === 'size') {
    ask.innerHTML = `<h3>How wide is it?</h3><p>${F.mm ? `Your line: <b>${F.mm.toFixed(1)} mm</b>. Tap twice more to change it.` : F.p1 ? 'Now tap the other end.' : `Turn it to the best view, then tap both ends of the ${c.fusi ? 'widest line straight across the artery, at a right angle to its course' : 'longest line across the sac'}.`}</p>`; const b = el('div', '', 'btns'); if (F.mm) b.append(go('Use this line', sized)); b.append(go('Show the measurement', () => { F.mm = 0; sized(); }, 'ghost')); ask.append(b);
  } else if (F.step === 'shape') {
    if (c.fusi) { ask.innerHTML = '<h3>Can PHASES be used here?</h3>'; options(ask, [['yes', 'Yes, with 4 points for the posterior circulation'], ['no', 'No, this is a different kind of aneurysm']], k => { F.marks.push(k === 'no' ? 1 : 0); F.log.push(verdict(k === 'no', 'No, it is fusiform', c.mean, 'Type')); F.step = 'end'; findPanel(); }); }
    else { ask.innerHTML = '<h3>What is its outline?</h3>'; options(ask, [['smooth', 'Smooth'], ['irregular', 'Irregular', 'Lobes, or a smaller sac on the sac']], k => { F.marks.push(k === c.shape ? 1 : 0); F.log.push(verdict(k === c.shape, c.shape === 'smooth' ? 'Smooth' : 'Irregular', c.shape === 'smooth' ? 'No lobes and no second sac.' : 'Any uneven outline gets 4 points for growth in ELAPSS. The sac narrows to a point at the top. That is not clearly a separate daughter sac, so call it irregular and no more.', 'Outline')); F.step = 'end'; findPanel(); }); }
  } else {
    finish('find', F.marks); panel.replaceChild(pick(FIND, 'find'), panel.firstChild); ask.innerHTML = c.none ? '<h3>No aneurysm shown is not the same as none</h3><p>In pooled studies, MR angiography found about 95 in 100 aneurysms that a catheter angiogram showed. That was with readers who had the full scan, not turning pictures like these. Most of those missed were at the skull base or on the middle cerebral artery. About 3 in 100 adults have an aneurysm, so most scans look like this one.</p>' : `<h3>What it means</h3><p>${c.fusi ? 'Fusiform aneurysms have a course of their own, and published rates come from small groups.' : c.mean}</p>`; if (c.many) sizes(ask, c); const b = el('div', '', 'btns');
    b.append(go(i < FIND.length - 1 ? 'Next case' : 'To the AVM cases', () => { if (i < FIND.length - 1) { at.find++; start(true); } else set('read'); }));
    if (c.lab) b.append(go('Try it in the aneurysm lab', () => { Object.assign(L, { site: c.lab === 'ica' ? 'top' : c.lab, mm: c.pub, alt: c.mm, shape: c.shape ?? null, age: c.age ?? null, htn: null, sah: null, pop: null, from: i + 1 }); set('risk'); }, 'ghost')); b.append(go('Try again', () => start(true), 'ghost')); ask.append(b);
  }
  if (!keep && (F.step !== 'find' || F.log.length)) focusAsk(F.step === 'size'); if (F.tip && keep) say(F.tip); else if (keep) say(ask.querySelector('p')?.innerText || '');
}

/* ---------- 2. aneurysm risk lab ---------- */
// null means not known. from: the practice case whose size and site were carried over.
const PERSON = { age: 55, htn: false, sah: false, pop: 'na' }, L = { site: 'mca', mm: 5, shape: 'smooth', ...PERSON, near: true, from: null, alt: null };
const POPS = { na: 'North America or Europe, not Finland', fi: 'Finland', jp: 'Japan', cn: 'China', else: 'None of these' }, SHAPES = [['smooth', 'Smooth'], ['irregular', 'Irregular'], ['daughter', 'Daughter sac'], [null, 'Not known']], YN = [[false, 'No'], [true, 'Yes'], [null, 'Not known']];
function labView(re) {
  const s = LAB[L.site], n = Math.hypot(...s.d), d = s.d.map(x => x / n), at3 = (k, o = [0, 0, 0]) => ({ x: s.p[0] + d[0] * k + o[0], y: s.p[1] + d[1] * k + o[1], z: s.p[2] + d[2] * k + o[2] });
  const put = () => { const parts = sacParts(L.mm, L.shape), r = parts[0].r, k = .8 + r * .9, up = Math.abs(d[2]) > .75 ? [1, 0, 0] : [0, 0, 1], t = up.reduce((m, v, x) => m + v * d[x], 0), e = up.map((v, x) => v - t * d[x]), w = Math.hypot(...e); mip.sacs = parts.map(p => ({ ...at3(k + p.along, e.map(v => v / w * p.side)), r: p.r })); for (let q = 0; q < k; q += .4) mip.sacs.push({ ...at3(q), r: Math.min(2.2, r * .6) }); mip.draw(); };
  if (re) { const near = L.near; mip.show('img/151.webp', { cols: 4, w: 640, h: 406, s: 640 / 150, mm: near ? 104 : 150, ar: near ? 1.3 : 640 / 406, mid: near ? [0, 55.5 - 47.6] : [0, 0], label: 'Turning MR angiogram with an aneurysm drawn into it' }); } put();
}
const bar = (lo, hi, max) => { const x = v => Math.min(100, v / max * 100); return `<span class="mt"><i style="margin-left:${lo === hi ? 0 : x(lo)}%;width:${Math.max(.8, lo === hi ? x(hi) : x(hi) - x(lo))}%"></i></span>`; };
const points = s => s.known ? `<details><summary>${s.lo.score} points</summary><ul class="pts">${s.lo.parts.map(([n, k]) => `<li class="${k ? 'on' : ''}"><span>${n}</span><b>${k}</b></li>`).join('')}</ul></details>` : `<p>${s.lo.score === s.hi.score ? s.lo.score : `${s.lo.score} to ${s.hi.score}`} points, depending on what is not known. This range covers the possible answers. It is not a confidence interval.</p>`;
const range = (a, b) => a === b ? `${a}%` : `${a} to ${b}%`, tenth = x => Math.round(x * 10) / 10;
// A practice case has two sizes: the published one, used here, and the line on the turning picture. Both results, side by side.
function twoSizes() {
  const at = mm => { const a = { ...L, mm, site: LAB[L.site].g }, p = span('phases', a), e = span('elapss', a), k = { mca: 'mca', acom: 'acom', top: 'ica' }[L.site], u = ucas(mm, k || 'all'); return [p.fits ? range(p.lo.risk, p.hi.risk) : 'No figure', e.fits ? range(e.lo.y5, e.hi.y5) : 'No figure', !u ? 'No figure' : u[0] === '0' ? 'None ruptured' : `${u[0]}%`]; };
  const a = at(L.mm), b = at(L.alt), n = ['PHASES, rupture in 5 years', 'ELAPSS, growth in 5 years', `UCAS, rupture a year${{ mca: ' at this site', acom: ' at this site', top: ' at this site' }[L.site] || ', all sites'}`];
  return `<div class="tw"><table class="two2"><caption>${a.join() === b.join() ? 'Both sizes give the same figures' : 'The two sizes give different figures'}</caption><thead><tr><td></td><th scope="col">Published, ${L.mm}\u00a0mm</th><th scope="col">Our line, ${L.alt}\u00a0mm</th></tr></thead><tbody>${n.map((t, i) => `<tr><th scope="row">${t}</th><td>${a[i]}</td><td>${a[i] === b[i] ? b[i] : `<b>${b[i]}</b>`}</td></tr>`).join('')}</tbody></table></div>`;
}
function labOut() {
  const g = LAB[L.site].g, a = { ...L, site: g }, p = span('phases', a), e = span('elapss', a), cuts = crossed(L.mm), anyPop = L.pop === null ? ' It assumes one of the populations in the original score. For anyone else the score may not apply.' : '', off = (n, s) => `<p class="big">No figure</p><p>${n} has no points for this population. It may not apply to people it was not built on, so any percentage here would be a guess. The other items give ${s.lo.score === s.hi.score ? s.lo.score : `${s.lo.score} to ${s.hi.score}`} points.</p>`, u = ucas(L.mm), us = { mca: ['mca', 'on the middle cerebral artery'], acom: ['acom', 'on the anterior communicating artery'], top: ['ica', 'on the internal carotid artery'], oph: ['ica', 'on the internal carotid artery'], pcom: ['pcom', 'where the posterior communicating artery leaves the carotid'], bas: ['bas', 'at the basilar tip'] }[L.site], s = us && ucas(L.mm, us[0]), yr = r => r[0] === '0' ? '<b>none ruptured</b>' : `<b>${r[0]}% a year</b> (${r[1] ? `95% CI ${r[1]}` : 'its interval is misprinted in the paper, so it is not shown'})`;
  $('#mmo').textContent = L.mm + ' mm'; $('#ageo').textContent = L.age ?? 'not known'; $('#age').style.opacity = L.age === null ? .45 : 1;
  $('#cut').innerHTML = cuts.length ? `<b>Near a cut-off.</b> A reading is often off by 1 mm or more. Between ${tenth(Math.max(2, L.mm - 1))} and ${tenth(Math.min(28, L.mm + 1))} mm it would cross ${cuts.map(([c, w]) => `${c} mm (${w})`).join(' and ')}. Try both sides: <span class="sides">${[Math.max(2, L.mm - 1), Math.min(28, L.mm + 1)].map(tenth).map(v => `<button type="button" data-mm="${v}">${v} mm</button>`).join('')}</span>` : ''; $('#who').innerHTML = L.from ? `<b>Size, site and age come from practice case ${L.from}.</b> Nothing else is known about that person, so the scores give a range, not a risk for them. Fill in the rest to see how a made-up person would change it.${twoSizes()}` : 'A made-up aneurysm in a made-up person.';
  $('#res').innerHTML = `<div class="r"><h3>Rupture within 5 years (PHASES)</h3>${!p.fits ? off('PHASES', p) : `<p class="big">${range(p.lo.risk, p.hi.risk)}</p>${bar(+p.lo.risk, +p.hi.risk, 20)}<p>${p.known ? `95% confidence interval ${p.lo.ci}%. ` : ''}The average among people with this score in six cohorts, 8,382 in all. It holds for a saccular aneurysm that has not bled and is not treated. One person’s risk may differ, and a score alone does not decide on treatment.</p>${points(p)}${anyPop && `<p>${anyPop}</p>`}`}</div>
<div class="r"><h3>Growth, not rupture (ELAPSS)</h3>${!e.fits ? off('ELAPSS', e) : `<p class="big">${range(e.lo.y3, e.hi.y3)} <small>within 3 years</small><br>${range(e.lo.y5, e.hi.y5)} <small>within 5 years</small></p>${bar(+e.lo.y5, +e.hi.y5, 70)}<p>Growth means at least 1 mm in one direction, or a clear change of shape.</p>${points(e)}${anyPop && `<p>${anyPop}</p>`}`}</div>
<div class="r"><h3>Two large cohorts for this size</h3><p>${L.sah ? '<b>ISUIA</b> reported people with an earlier hemorrhage separately. The figure here is for those without one, so it is left out.' : `<b>ISUIA</b>, ${ISUIA_BANDS[isuiaBand(L.mm)]} ${g === 'pcom' || g === 'post' ? 'at the back or on the posterior communicating artery' : 'in the front circulation, which includes the anterior communicating artery'}: <b>${isuia({ site: g, mm: L.mm })}%</b> ruptured within 5 years.${isuia({ site: g, mm: L.mm }) === '0' ? ' None did in this selected group. That is not the same as no risk.' : ''}${L.sah === null ? ' This is for people without an earlier hemorrhage.' : ''}`}</p><p>${u ? `<b>UCAS Japan</b>, all sites at this size: ${yr(u)}.${s ? ` Only those ${us[1]}: ${yr(s)}.` : ''} This is a yearly rate, so it cannot be set beside the 5-year figures as it is. Both studies grouped sizes by whole millimeters, such as 7 to 12. Here a half millimeter counts with the lower group.${L.shape === 'daughter' ? ' Aneurysms with a daughter sac ruptured 1.6 times as often.' : ''}` : 'UCAS Japan did not include aneurysms under 3 mm.'}</p></div>`;
  $('#why').textContent = why();
}
function why() {
  if (L.from && [L.age, L.htn, L.sah, L.pop].includes(null)) return 'The range is wide because history counts, not only the picture.';
  if (L.pop === 'else') return 'Both scores were built on groups from a few parts of the world. Someone outside them is not an average of those groups.';
  if (L.pop === 'cn') return 'The ELAPSS table lists China, with no added points. PHASES had no cohort from there.';
  if (L.shape === 'daughter' && L.mm < 7) return 'A daughter sac changes ELAPSS but not PHASES. PHASES has no item for shape.';
  if (L.shape === 'irregular' && L.mm < 7) return 'ELAPSS counts any irregular outline. UCAS looked only at the daughter sac, a small bulge of the wall. PHASES has no item for shape.';
  if (L.sah) return 'An earlier hemorrhage from another aneurysm adds a point in PHASES. In ELAPSS it takes one away: such aneurysms grew less often in those cohorts.';
  if (L.mm >= 10) return 'Size now outweighs almost everything else.';
  if (L.pop === 'fi') return 'Finland adds 5 points in PHASES, more than any site. The reason is still debated.';
  if (L.mm >= 7) return 'At 7 mm PHASES adds its first points for size. The step is in the score, not in the artery. 6.9 and 7.1 mm differ by less than anyone can measure.';
  if (['aca', 'pcom', 'post'].includes(LAB[L.site].g)) return 'Under 7 mm, the site carries most of the score.';
  return 'Move the size past 7 and 10 mm, then change the site. Watch which one moves the result more.';
}
function labStart() {
  mip.live = false; mip.onTurn = null; mip.a = mip.a || 3; labView(true); $('#note').innerHTML = '<span class="simtag">Simulated aneurysm</span> drawn on a real, normal MR angiogram.';
  const tog = (k, name, list) => `<fieldset><legend>${name}</legend><div class="tog">${list.map(([v, n], i) => `<button type="button" data-k="${k}" data-i="${i}">${n}</button>`).join('')}</div></fieldset>`;
  panel.replaceChildren(el('h2', 'What changes the risk?'), el('div', '', 'who'));
  const f = el('form', `<div class="fld"><label for="mm">Largest diameter <output id="mmo"></output></label><input type="range" id="mm" min="2" max="28" step=".5"><p class="fine">The whole aneurysm, with any lobe or daughter sac.</p><p class="fine" id="cut"></p></div>
<div class="fld"><label for="site">Site</label><select id="site">${Object.entries(LAB).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select></div>
${tog('shape', 'Outline', SHAPES)}
<div class="fld"><label for="age">Age <output id="ageo"></output></label><input type="range" id="age" min="20" max="100" step="1"><div class="chk"><label><input type="checkbox" id="noage"> Age not known</label></div></div>
<div class="fld"><label for="pop">Population category in the original score</label><select id="pop">${Object.entries(POPS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}<option value="">Not known</option></select></div>
${tog('htn', 'Hypertension', YN)}${tog('sah', 'Earlier hemorrhage from another aneurysm', YN)}`, 'lab');
  f.addEventListener('submit', e => e.preventDefault()); const b = el('div', '', 'btns'); panel.append(f, el('p', '', 'why'), el('div', '', 'res')); panel.querySelector('.who').id = 'who'; panel.querySelector('.why').id = 'why'; panel.querySelector('.res').id = 'res'; $('#why').setAttribute('role', 'status');
  const show = () => { $('#mm').step = L.from ? .1 : .5; $('#mm').value = L.mm; $('#site').value = L.site; $('#age').value = L.age ?? PERSON.age; $('#noage').checked = L.age === null; $('#pop').value = L.pop ?? ''; f.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', OPTS[b.dataset.k][b.dataset.i][0] === L[b.dataset.k])); labOut(); };
  const OPTS = { shape: SHAPES, htn: YN, sah: YN };
  f.addEventListener('input', e => { const t = e.target; if (t.id === 'mm') { L.mm = +t.value; L.from = null; labView(); } else if (t.id === 'site') { L.site = t.value; L.from = null; aimAt(); labView(); } else if (t.id === 'age') L.age = +t.value; else if (t.id === 'noage') L.age = t.checked ? null : +$('#age').value; else if (t.id === 'pop') L.pop = t.value || null; show(); });
  f.addEventListener('click', e => { const v = e.target.closest('[data-mm]'); if (v) { L.mm = +v.dataset.mm; L.from = null; labView(); show(); $('#mm').focus(); return; } const b = e.target.closest('[data-k]'); if (b) { L[b.dataset.k] = OPTS[b.dataset.k][b.dataset.i][0]; if (b.dataset.k === 'shape') labView(); show(); } });
  b.append(go('Start over', () => { Object.assign(L, PERSON, { site: 'mca', mm: 5, shape: 'smooth', from: null }); aimAt(); labView(); show(); }, 'ghost'));
  panel.append(b, el('p', 'PHASES and ELAPSS were built from saccular aneurysms. PHASES has categories for North America, Europe and Japan. ELAPSS has the same ones and China. None of the figures can be carried to other populations as they are. They do not fit an aneurysm that is fusiform, infected, due to a dissection, already ruptured or inside the cavernous sinus.', 'fine'), el('p', 'Smoking is in neither score, but it goes with a higher risk of forming, growing and rupturing. A family history is not in them either, and neither is growth since an earlier scan. In a single person the scores separate high from low risk only modestly.', 'fine')); aimAt(); labView(); show();
}
const aimAt = () => { const a = { mca: 3, acom: 6, peri: 12, top: 45, oph: 36, pcom: 38, bas: 8 }[L.site]; mip.stop(); mip.turn(a); };

/* ---------- 3. read the AVM ---------- */
let R; const dsa = el('div'); 
function readStart() {
  const c = READ[at.read]; R = { c, i: 0, miss: 0, got: new Set(), log: [], marks: [], pts: [] }; dsa.innerHTML = `<div class="screens${c.pics.length > 1 ? ' two' : ''}">${c.pics.map(([p, n]) => `<figure><div class="shot dsa" data-p="${p}" tabindex="0" role="application" aria-label="${n}. Move the cross with the arrow keys and press Enter to mark." style="aspect-ratio:${DSA[p].w}/${DSA[p].h}"><img src="${window.packed?.(`img/${p}.webp`) || `img/${p}.webp`}" alt="" draggable="false"><svg viewBox="0 0 100 ${100 * DSA[p].h / DSA[p].w}" aria-hidden="true"></svg></div><figcaption>${n}</figcaption></figure>`).join('')}</div>`;
  const s = SOURCES[c.src]; $('#note').innerHTML = `Catheter angiogram: <a href="https://doi.org/${s[1]}">${s[0]}</a>, CC BY ${s[2] || '4.0'}. Cropped.`;
  dsa.querySelectorAll('.shot').forEach(b => { const p = b.dataset.p; let A = null;
    b.addEventListener('click', e => { if (!e.detail) return; const r = b.getBoundingClientRect(); readTap(p, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
    b.addEventListener('keydown', e => { const k = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (k) { e.preventDefault(); A ??= [50, 50]; A = [Math.min(99, Math.max(1, A[0] + k[0])), Math.min(99, Math.max(1, A[1] + k[1]))]; R.aim = [p, ...A]; readMarks(); } if (e.key === 'Enter' && A) { e.preventDefault(); readTap(p, ...A); } }); });
  readPanel();
}
const inside = (p, k, x, y) => { const d = DSA[p], m = d.m[k]; return m && Math.hypot(x - m[0], (y - m[1]) * d.h / d.w) < m[2] * 1.05; };
function readMarks() {
  dsa.querySelectorAll('.shot').forEach(b => { const p = b.dataset.p, d = DSA[p], q = d.h / d.w; let h = ''; for (const k of R.marks) { const m = d.m[k]; if (m) h += `<circle class="ring back" cx="${m[0]}" cy="${m[1] * q}" r="${m[2]}"/><circle class="ring" cx="${m[0]}" cy="${m[1] * q}" r="${m[2]}"/>`; }
    if (R.bad?.[0] === p) h += `<circle class="ring back" cx="${R.bad[1]}" cy="${R.bad[2] * q}" r="4"/><circle class="ring no" cx="${R.bad[1]}" cy="${R.bad[2] * q}" r="4"/>`;
    if (R.aim?.[0] === p && R.c.steps[R.i]?.tap) { const [, x, y] = R.aim; h += `<path class="cross" d="M${x - 5} ${y * q}h10M${x} ${y * q - 5}v10"/>`; } b.querySelector('svg').innerHTML = h; b.classList.toggle('aim', !!R.c.steps[R.i]?.tap); });
}
function readTap(p, x, y) {
  const s = R.c.steps[R.i]; if (!s?.tap) return;
  if (s.many) { const k = ['a1', 'a2'].find(k => !R.got.has(k) && inside(p, k, x, y)); if (k) { R.got.add(k); R.bad = null; R.marks = [...new Set([...R.marks.filter(m => m !== 'n'), k])]; if (R.got.size === s.many) return tapped(true); R.tip = 'That is one. Find the other.'; readMarks(); return readPanel(true); } }
  else if (inside(p, s.tap, x, y)) return tapped(true);
  R.miss++; R.bad = [p, x, y]; R.tip = s.many ? 'Not there. Follow the wide feeding artery and look for a round bulge on it.' : 'Not there. Look for a dense tangle at the end of the widest arteries.'; readMarks(); readPanel(true);
}
function tapped(ok) { const s = R.c.steps[R.i]; R.pts.push(ok ? 1 : 0); R.bad = R.aim = null; R.tip = ''; R.miss = 0; R.marks = s.many ? ['a1', 'a2'] : [s.tap]; R.log.push(verdict(ok, ok ? 'Found' : 'In the yellow ring', s.say, s.many ? 'Aneurysms' : 'Nidus')); R.i++; readMarks(); readPanel(); }
function readPanel(keep) {
  const c = R.c, s = c.steps[R.i], n = at.read; panel.replaceChildren(pick(READ, 'read'), el('h2', c.name), el('p', c.about)); if (R.log.length) panel.append(el('ul', R.log.join(''), 'ans')); const ask = el('div', '', 'ask'); panel.append(ask);
  if (!s) { finish('read', R.pts); panel.replaceChild(pick(READ, 'read'), panel.firstChild); ask.innerHTML = '<h3>Case done</h3>'; const b = el('div', '', 'btns'); b.append(go(n < READ.length - 1 ? 'Next case' : 'To the AVM lab', () => { if (n < READ.length - 1) { at.read++; start(true); } else set('avm'); }), go('Try again', () => start(true), 'ghost')); ask.append(b); }
  else if (s.tap) { ask.innerHTML = `<h3>${s.q}</h3>${R.tip ? `<p>${R.tip}</p>` : ''}`; if (R.miss) { const b = el('div', '', 'btns'); b.append(go('Show me', () => tapped(false), 'ghost')); ask.append(b); } }
  else { ask.innerHTML = `<h3>${s.q}</h3>`; options(ask, s.o, (k, t) => { const right = s.o.find(o => o[0] === s.a)[1]; R.pts.push(k === s.a ? 1 : 0); R.log.push(verdict(k === s.a, k === s.a ? right : `Not this one. Answer: ${right}`, s.say, s.q.length > 60 ? s.q.split(/(?<=[.?])\s/).at(-1) : s.q)); if (s.mark) { R.marks = [s.mark]; } R.i++; readMarks(); readPanel(); }); }
  if (!keep) { readMarks(); if (R.i) focusAsk(!!s?.tap); } else say(R.tip);
}

/* ---------- 4. AVM lab ---------- */
const A = { site: 'motor', cm: 3, drain: 'surface', mri: true, bled: false, aneurysm: false, yrs: 5 }; let three, run = 0; const box3 = el('div', '<div class="glass"><p class="load" role="status">Loading the brain</p></div><div class="play"><button type="button" class="inj">Inject</button><input type="range" min="0" max="6" step=".05" value="6" aria-label="Phase of the injection"><output></output></div><div class="bar"><div class="seg" role="group" aria-label="View"><button type="button" data-v="front">Front</button><button type="button" data-v="left">Left</button><button type="button" data-v="right">Right</button><button type="button" data-v="top">Top</button></div></div>');
const phase = t => t < .55 ? 'Arteries' : t < .8 ? 'Nidus' : t < 1.6 ? 'Early vein' : t < 3.6 ? 'Brain tissue' : 'Normal veins';
const tick = t => { box3.querySelector('input').value = t; box3.querySelector('output').textContent = phase(t); box3.querySelector('input').setAttribute('aria-valuetext', phase(t)); three?.tick?.(t); };
box3.querySelector('input').oninput = e => { cancelAnimationFrame(run); run = 0; inj.textContent = 'Inject'; tick(+e.target.value); };
const inj = box3.querySelector('.inj'); inj.onclick = () => { if (run) { cancelAnimationFrame(run); run = 0; inj.textContent = 'Inject'; return; } inj.textContent = 'Stop'; let t = 0, p = performance.now(); const f = q => { const dt = (q - p) / 1000; p = q; t += dt * (t < 1.7 ? .38 : 1); if (t >= 6 || mode !== 'avm') { tick(6); run = 0; inj.textContent = 'Inject'; return; } tick(t); run = requestAnimationFrame(f); }; run = requestAnimationFrame(f); };
box3.querySelector('.seg').onclick = e => { const v = e.target.dataset.v; if (v) { three?.look(v); box3.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b === e.target)); } };
async function avmStart() {
  $('#note').innerHTML = '<span class="simtag">Simulated AVM</span> in a real brain surface with drawn vessels. Orange is the nidus, blue is veins. The order of filling is real, the speed is not.'; tick(6);
  panel.replaceChildren(el('h2', 'What makes the grade, and what bleeds?'), el('p', 'Build a made-up AVM. The grade and the bleeding risk answer different questions.'));
  const f = el('form', `<div class="fld"><label for="as">Site</label><select id="as">${Object.entries(AVM_SITES).map(([k, v]) => `<option value="${k}">${v.n}</option>`).join('')}</select></div><div class="fld"><label for="cm">Size of the nidus <output id="cmo"></output></label><input type="range" id="cm" min="1" max="8" step=".5"><p class="fine">Without the feeding arteries and the veins.</p></div>
<fieldset><legend>Drainage</legend><div class="tog"><button type="button" data-d="surface">Surface only</button><button type="button" data-d="both">Surface and deep</button><button type="button" data-d="deep">Deep only</button><button type="button" data-d="">Not known</button></div></fieldset><div class="chk"><label><input type="checkbox" id="nomri"> No MRI yet, so eloquence is not known</label><label><input type="checkbox" id="bled"> The AVM itself has bled before</label><label><input type="checkbox" id="aneurysm"> An arterial aneurysm with it</label></div>`, 'lab');
  f.addEventListener('submit', e => e.preventDefault()); const res = el('div', '', 'res'); res.id = 'res'; panel.append(f, res);
  const upd = geo => { if (geo) three?.set?.({ ...A }); f.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === (A.drain ?? ''))); avmOut(); };
  $('#as').value = A.site; $('#cm').value = A.cm; $('#nomri').checked = !A.mri; $('#nomri').onchange = e => { A.mri = !e.target.checked; upd(); }; $('#bled').checked = A.bled; $('#aneurysm').checked = A.aneurysm;
  $('#as').onchange = e => { A.site = e.target.value; const c = { motor: [-.95, 1.2], language: [-1.4, 1.35], deep: [-.8, 1.3], frontal: [2.5, 1.2], temporal: [2, 1.4], visual: [.8, 1.3], cerebellum: [.75, 1.45] }[A.site]; if (three?.ok) [three.th, three.ph] = c; box3.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); upd(true); };
  $('#cm').oninput = e => { A.cm = +e.target.value; upd(true); }; $('#bled').onchange = e => { A.bled = e.target.checked; upd(); }; $('#aneurysm').onchange = e => { A.aneurysm = e.target.checked; upd(true); };
  f.onclick = e => { const d = e.target.dataset.d; if (d != null) { A.drain = d || null; upd(true); } }; upd(true);
  if (!three) { try { const { Avm3d } = await import('./avm3d.js?v=20261230rev14'); three = new Avm3d(box3.querySelector('.glass')); three.onturn = () => box3.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', false)); three.set({ ...A }); await three.ready; } catch (e) { console.error(e); const l = box3.querySelector('.load'); if (l) l.textContent = 'The 3D brain could not start in this browser. The grade and the rates still work.'; three = {}; } }
}
function avmOut() {
  const s = AVM_SITES[A.site], g = gradeRange({ cm: A.cm, eloquent: A.mri ? s.e : null, deep: A.drain ? A.drain !== 'surface' : null }), [main, ...rest] = RATES[A.bled ? 'again' : 'first'], ci = x => `${x.lo.toFixed(1)} to ${x.hi.toFixed(1)}`;
  $('#cmo').textContent = A.cm + ' cm'; const old = avmFactors({ bled: A.bled, deepSite: !!s.deep, drain: A.drain, aneurysm: A.aneurysm }).map(x => ({ ...x, hr: x.hr + ' times' })), list = l => `<ul class="hr">${l.map(x => `<li class="${x.on ? 'on' : ''}"><span>${x.n}</span><b>${x.hr}</b></li>`).join('')}</ul>`, open = $('#old')?.open, ext = $('#ext')?.open;
  $('#res').innerHTML = `<div class="r"><h3>Grade: the risk of surgery</h3><p class="big">Spetzler-Martin ${g.roman}</p><ul class="pts">${g.parts.map(([n, k, m]) => `<li class="${m ? 'on' : ''}"><span>${n}</span><b>${k === m ? k : `${k} or ${m}`}</b></li>`).join('')}</ul>${g.known ? '' : `<p><b>The grade stays open</b> until ${[!A.mri && 'an MRI shows the brain around the nidus', !A.drain && 'the full venous phase shows every draining vein'].filter(Boolean).join(' and ')}.${A.drain ? '' : ' The 3D picture leaves its veins out.'}</p>`}${A.mri ? `<p>${s.why}</p>` : ''}<p>In the three-tier version this is class ${g.cls}.${A.cm === 3 || A.cm === 6 ? ` At ${A.cm} cm, a millimeter either way can change the grade.` : ''}</p></div>
<div class="r"><h3>${A.bled ? 'Another bleed' : 'A first bleed'}, without treatment</h3><p class="big">${main.v}${main.person ? ' <small>per 100 person-years</small>' : '% <small>a year on average</small>'}</p><p>${main.n}: ${main.t}. 95% confidence interval ${ci(main)}${main.person ? '. That is close to 1.4% a year, but it is a rate over everyone’s follow-up, not the exact risk in one year' : '%'}.</p><p>${A.bled ? 'Older' : 'Older studies'}: ${rest.map(x => `${x.v}% (${ci(x)}) in ${x.n}, ${x.t}`).join('. ')}.</p><p>This is the average for all AVMs that ${A.bled ? 'have bled' : 'had not bled'}. The switches above do not recalculate it.${A.bled ? ' It does not describe the first weeks after a bleed.' : ''}</p>
<h4>What went with more bleeding</h4>${A.bled ? `<p>Older pooled data, ruptured and unruptured AVMs together:</p>${list(old)}` : `<p>MARS, AVMs that had not bled:</p>${list(marsFactors({ deepSite: s.deep, cerebellum: s.cb, aneurysm: A.aneurysm }))}<p>${A.drain === 'deep' ? '<b>Drainage only through deep veins</b> had no clear link with a first bleed in MARS. It did in older data.' : 'Drainage only through deep veins had no clear link with a first bleed in MARS.'}</p><details id="old"${open ? ' open' : ''}><summary>Older pooled data, ruptured and unruptured together</summary>${list(old)}</details>`}<p>MARS counted associated arterial aneurysms in general. The 3D picture draws one on a feeding artery. These factors overlap, so do not multiply them with each other or with the yearly rate.</p>
<details id="ext"${ext ? ' open' : ''}><summary>Why estimates differ</summary><p>Studies differ in who was referred, how long they were followed, how many were treated early, and whether AVMs that had bled were mixed with those that had not. Small subgroups swing the most. In one hospital’s series of 622 people from 2006, estimates ran from 0.9% a year with no risk factor to 34.4% with three. Only 39 people bled in that whole series, and half were followed for about 100 days or less. Do not use those two figures for a person.</p></details><p>The size slider changes the grade but not the bleeding rate. None of these studies found a clear link with size.</p></div>
<div class="r"><h3>Hypothetical cumulative risk</h3><p>The chance of at least one bleed at a constant rate: 1 − e<sup>−rate × years</sup>. It assumes no treatment, no death from another cause and a rate that never changes. It is an illustration, not a lifetime forecast for one person. The range in brackets only carries over the interval of the rate. The real risk changes with time and age${A.bled ? '' : ', and half of the people in MARS were followed for under five months'}.</p><div class="yr"><input type="range" id="yrs" min="1" max="20" value="${A.yrs}" aria-label="Years"><output id="yo"></output></div></div>`;
  const r = x => Math.round(over(x, A.yrs)), y = () => { $('#yo').textContent = `${A.yrs} ${A.yrs === 1 ? 'year' : 'years'}: about ${r(main.v)}% bleed at least once (${r(main.lo)} to ${r(main.hi)})`; }; $('#yrs').oninput = e => { A.yrs = +e.target.value; y(); }; y();
}

/* ---------- frame ---------- */
function start(user) { panel.className = mode; ({ find: findStart, risk: labStart, read: readStart, avm: avmStart })[mode](); if (user && innerWidth < 1000) $('.viewer').scrollIntoView({ block: 'start' }); }
function set(m, user = true) { mode = m; mip?.stop(); document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m)); stage.replaceChildren(m === 'read' ? dsa : m === 'avm' ? box3 : mipBox); if (!mip) mip = new Mip(mipBox); $('#nearbar').hidden = m !== 'risk'; stage.dataset.img = m === 'avm' ? 'sim' : 'real'; stage.dataset.imgText = m === 'risk' ? 'Real scan, aneurysm added' : ''; if (user) history.replaceState(null, '', '#' + m); start(); if (user) scrollTo({ top: 0 }); }
$('#modes').onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.m); };
$('#nearbar').onclick = e => { const b = e.target.closest('button'); if (!b) return; L.near = b.dataset.n === '1'; $('#nearbar').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); labView(true); };
const h = location.hash.slice(1); set(['find', 'risk', 'read', 'avm'].includes(h) ? h : 'risk', false);
