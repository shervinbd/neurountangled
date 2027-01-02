import { DX, PAIRS } from './studies.js?v=20261230b';
import { CASES, REFS } from './cases.js?v=20261230b';
import { Machine, NAMES, nameOf, isNeck } from './machine.js?v=20261230b';
import { Trace, Sound, NICE } from './trace.js?v=20261230b';
import { measure } from './wave.js?v=20261230b';
import { iac, scd, ready } from './flow.js?v=20261230b';
import { Emboli } from './emboli.js?v=20261230b';
import { real, live } from './real.js?v=20261230b';
import { Basics } from './basics.js?v=20261230b';
import { Labs } from './labs.js?v=20261230b';
import { $, el, put, btn, press, num } from './dom.js?v=20261230b';
const KEY = 'doppler-1'; let done = {}; try { done = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode */ } const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => [k, v / 2])); record(); const keep = () => { record(); try { localStorage.setItem(KEY, JSON.stringify(done)); } catch { /* private mode */ } };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now() / 1000 - 40, clock = () => performance.now() / 1000 - t0, sound = new Sound();
const get = (s, k) => k === 'ba' ? s.ba : s[k[0]][k.slice(2)], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const M = new Machine($('machine'), sound, { save: (k, m, mc) => saveReading(k, m, mc) });

/* ---------- by diagnosis ---------- */
let dx = DX.find(d => d.id === 'sev');
function browse(d = dx, load = true) {
  dx = d; if (load) M.load(d.s(), d.v);
  put($('dlist'), [...new Set(DX.map(x => x.g))].map(g => el('div', {}, el('h3', { textContent: g }), el('div', { className: 'chips' }, DX.filter(x => x.g === g).map(x => { const b = btn(x.n, () => { browse(x); $('dlist').querySelector('[aria-pressed=true]').focus({ preventScroll: true }); if (innerWidth < 900) $('machine').scrollIntoView({ block: 'start', behavior: 'smooth' }); }); press(b, x === dx); return b; })))));
  put($('dtext'), el('h2', { textContent: d.n }), el('dl', { className: 'facts' }, [['What you see', d.see], ['Why it happens', d.why], ['Do not mistake it for', d.not]].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))), el('div', { className: 'btns' }, d.show.map(k => btn(`Go to ${nameOf(k).toLowerCase().replace('mca', 'MCA').replace('aca', 'ACA')}`, () => { M.go(k); $('machine').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }))));
}

/* ---------- compare ---------- */
let pair = ['spasm', 'hyper'], cmp = [];
function compare() {
  const D = pair.map(i => DX.find(d => d.id === i)), S = D.map(d => d.s()), rows = [...new Set([...D[0].show, ...D[1].show])].slice(0, 4), tip = PAIRS.find(p => pair.includes(p[0]) && pair.includes(p[1])); if (pair.includes('occ') && pair.includes('near') && !rows.includes('R.icad')) rows[3] = 'R.icad';
  put($('cpairs'), PAIRS.map(p => { const b = btn(`${DX.find(d => d.id === p[0]).n} or ${DX.find(d => d.id === p[1]).n.replace(/^([A-Z])(?=[a-z])/, m => m.toLowerCase())}`, () => { pair = [p[0], p[1]]; compare(); }); press(b, p === tip); return b; }));
  for (const i of [0, 1]) { const s = $('cmp' + i); if (!s.options.length) { s.append(...DX.map(d => el('option', { value: d.id, textContent: d.n }))); s.onchange = () => { pair[i] = s.value; compare(); }; } s.value = pair[i]; }
  $('ctip').textContent = tip ? tip[2] : ''; cmp = [];
  put($('cgrid'), rows.map(k => {
    const F = S.map((s, i) => { const lost = !isNeck(k.slice(2)) && k !== 'ba' && ['mca', 'aca', 'pca'].includes(k.slice(2)) && !s.window[k[0]]; return lost ? { psv: 0, edv: 0 } : k.slice(2) === 'mca' && get(s, k).jet ? { ...get(s, k).jet, dir: 1 } : get(s, k); }), ms = F.map((f, i) => measure(f, S[i].hr)), hi = NICE.concat(640, 800).find(n => n >= 1.12 * Math.max(40, ...ms.map(m => m.max || 0))), lo = -(NICE.concat(640, 800, 10, 15).sort((a, b) => a - b).find(n => n >= 1.12 * Math.max(12, ...ms.map(m => -(m.min || 0))))), neck = isNeck(k.slice(2)), up = Math.max(...ms.map(m => m.max || 0)) < 6;
    return el('section', { className: 'crow' }, el('h3', { textContent: nameOf(k) }), S.map((s, i) => { const c = el('canvas', { className: 'mini' }), p = D[i].id === 'normal' ? null : s.plaque.R, turb = k === 'R.ica' && p && p.sten < .85 ? Math.max(.05, (p.sten - .4) * .7) : .05, smp = { hr: s.hr, flows: [{ f: F[i], w: 1, turb, fill: neck ? .06 + turb * .5 : .62 }] }, T = new Trace(c, () => smp, { hot: !neck, secs: 3, h: 150, hi: up ? 20 : hi, lo }); T.t = clock(); T.smp = smp; const m = ms[i], none = m.none; cmp.push(T);
      return el('div', { className: 'strip' }, el('p', {}, el('b', { textContent: D[i].n }), el('span', { textContent: none ? 'No signal' : neck ? `peak ${num(Math.abs(m.psv))}, end diastolic ${num(m.edv)}` : `mean ${num(Math.abs(m.mean))}${m.pi && m.pi < 6 ? `, pulsatility ${m.pi.toFixed(1)}` : ''}` }), btn('Listen', () => { cmp.ear = cmp.ear === T ? null : T; cmp.ear ? sound.start() : sound.stop(); for (const b of $('cgrid').querySelectorAll('.ear')) press(b, false); press(c.previousSibling.lastChild, !!cmp.ear); }, 'ear')), c); })); }), el('section', { className: 'crow words' }, D.map(d => el('div', {}, el('h3', { textContent: d.n }), el('p', { textContent: d.see }), el('p', { textContent: d.why })))));
  requestAnimationFrame(() => cmp.forEach(T => T.fill()));
}

/* ---------- patients ---------- */
let cs = null, sheet = {}, step = 0, right = [], order = [];
function nextCase(id) { const left = CASES.filter(c => !(c.id in done) && c !== cs), pool = left.length ? left : CASES.filter(c => c !== cs); openCase(id ? CASES.find(c => c.id === id) : Object.keys(done).length || cs ? pool[Math.random() * pool.length | 0] : CASES[0]); }
function openCase(c) { window.Neurountangled?.start?.(c.id); cs = c; sheet = {}; step = 0; right = []; order = c.q.map(q => shuffle(q[1].map((_, i) => i))); M.load(c.s(), c.v, { exam: true, blind: ['c4', 'c18'].includes(c.id), angle: c.angle }); panel(); }
function saveReading(k, m) { const o = sheet[k]; if (!o || (m.none ? 0 : Math.abs(m.psv)) > (o.none ? 0 : Math.abs(o.psv))) sheet[k] = { ...m }; else M.note.textContent = 'You already saved a faster reading here, so that one stays.'; table(); }
function table() {
  const ks = Object.keys(sheet), sites = Object.keys(NAMES).filter(s => ks.some(k => k === s || k.slice(2) === s)), v = o => !o ? '' : o.none ? 'No flow' : null, bl = ['c4', 'c18'].includes(cs.id), short = s => bl && { ica: 'Lower branch', icad: 'Lower branch, high', eca: 'Upper branch' }[s] || NAMES[s], cell = (s, k) => { const o = sheet[k]; return v(o) ?? (isNeck(s) ? `${num(o.psv)} / ${num(o.edv)}` : `${num(o.mean)}${o.pi && o.pi < 6 ? ` (${o.pi.toFixed(1)})` : ''}`); };
  const ratio = [], one = (n, a, b, key) => { if (a && b && !a.none && !b.none && Math.abs(b[key]) > 1) ratio.push([n, Math.abs(a[key] / b[key]).toFixed(1)]); };
  for (const s of ['R', 'L']) { const w = s === 'R' ? 'Right' : 'Left'; if (!bl || step > 1) one(`${w} internal to common carotid`, sheet[s + '.ica'], sheet[s + '.cca'], 'psv'); one(`${w} Lindegaard ratio`, sheet[s + '.mca'], sheet[s + '.eica'], 'mean'); }
  const er = sheet['R.eva'], el2 = sheet['L.eva']; if (er && el2) one('Basilar to vertebral average', sheet.ba, { mean: (Math.abs(er.mean) + Math.abs(el2.mean)) / 2 }, 'mean');
  put($('sheet'), el('h3', { textContent: 'Your readings' }), sites.length ? el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: 'Artery' }), el('th', { textContent: 'Right' }), el('th', { textContent: 'Left' }))), el('tbody', {}, sites.map(s => el('tr', {}, el('th', { scope: 'row', textContent: short(s) }), s === 'ba' ? el('td', { colSpan: 2, textContent: cell(s, 'ba') }) : [el('td', { textContent: cell(s, 'R.' + s) }), el('td', { textContent: cell(s, 'L.' + s) })])))) : el('p', { textContent: 'None yet. Move to an artery and press “Save reading”.' }), sites.length ? el('p', { className: 'small', textContent: 'Neck: peak / end diastolic. Head: mean (pulsatility). Ratios appear when every part is saved. The basilar ratio needs both vertebrals below the mastoid.' }) : null, ratio.length ? el('dl', { className: 'ratio' }, ratio.map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b })))) : null);
}
/* After the answers: the values set for the patient, the learner's own readings and the sums written out. */
function numbers(c) {
  const s = c.s(), ks = [...new Set([...c.key, ...c.look.map(l => l[0])])], m = k => { const f = get(s, k), away = ['mca', 'aca', 'pca'].includes(k.slice(2)) && !s.window[k[0]]; return away ? { none: true } : measure(f.jet ? { ...f.jet, dir: f.dir } : f, s.hr); }, a = v => Math.abs(Math.round(v)), show = (k, o) => !o ? '' : k.endsWith('.ica') && s.plaque[k[0]]?.sten >= 1 ? 'No flow, only a thump' : o.none || Math.max(Math.abs(o.max), Math.abs(o.min)) < 6 ? 'No flow' : isNeck(k.slice(2)) ? get(s, k)?.k === 'osc' ? `${a(o.psv)} (no net flow)` : `${a(o.psv)} / ${a(o.edv)}` : `${a(o.mean)}${o.pi == null ? ' (no net flow)' : ` (${o.pi.toFixed(1)})`}`, sums = [], bands = [], B = ['below the 50% line', '50 to 69%', '70% or more'];
  for (const [d, w] of [['R', 'Right'], ['L', 'Left']]) {
    const i = m(d + '.ica'), q = m(d + '.cca'), p = s.plaque[d] || {}, mc = m(d + '.mca'), e = m(d + '.eica');
    if (ks.includes(d + '.ica') && ks.includes(d + '.cca') && !(p.sten >= 1)) { const r = i.psv / q.psv, g = iac({ psv: i.psv, ratio: r, edv: i.edv, plaque: p.sten || 0 }); sums.push(`${w} internal to common carotid: ${a(i.psv)} ÷ ${a(q.psv)} = ${r.toFixed(1)}`); bands.push(p.slim ? `${w} side against the table: every number falls below the 50% line. The table does not work for near-occlusion. The picture decides.` : `${w} side against the table: peak ${B[g.psv]}, ratio ${B[g.ratio]}, end diastolic ${B[g.edv]}, plaque ${!p.sten ? 'none seen' : p.sten >= .5 ? 'over half of the width' : 'under half of the width'}.${g.grade === 1 && !g.psv ? ' A peak of 125 to 180 with a ratio of 2 or more and this much plaque fits 50 to 69%.' : g.grade === 'mixed' ? ' These do not agree, so say so in the report.' : ''}`); }
    if (ks.includes(d + '.mca') && ks.includes(d + '.eica')) sums.push(`${w} Lindegaard ratio: ${a(mc.mean)} ÷ ${a(e.mean)} = ${Math.abs(mc.mean / e.mean).toFixed(1)}`);
  }
  if (ks.includes('R.eva')) { const x = a(m('R.eva').mean), y = a(m('L.eva').mean), b = a(m('ba').mean); sums.push(`Basilar to vertebral: ${b} ÷ ((${x} + ${y}) ÷ 2) = ${(b / ((x + y) / 2)).toFixed(1)}`); }
  if (c.id === 'c17') { const T = { normal: 'normal', conditional: 'conditional', twice: 'abnormal, and a second study must confirm it', once: 'abnormal on one study' }; for (const [d, w] of [['R', 'Right'], ['L', 'Left']]) { const v = a(m(d + '.mca').mean); bands.push(`${w} MCA mean ${v} on a machine without an image: ${T[scd(v, false)]}.`); } }
  if (c.pre) { const p = c.pre, r = ready(p), k = v => v ? 'met' : 'not met'; bands.push(`Before the examination counts: temperature ${p.temp} °C (36 or more, ${k(r.temp)}), systolic pressure ${p.sys} (100 or more, ${k(r.sys)}), mean pressure ${p.map} (75 or more, ${k(r.map)}).`); }
  if (c.id === 'c15') { const o = m('R.mca'); sums.push(`Right MCA pulsatility index: (${a(o.psv)} − ${a(o.edv)}) ÷ ${a(o.mean)} = ${o.pi.toFixed(1)}`); }
  if (c.id === 'c21') bands.push(`Rise in the right MCA since yesterday: ${a(m('R.mca').mean)} − 104 = ${a(m('R.mca').mean) - 104} cm/s.`);
  return el('div', { className: 'q' }, el('h3', { textContent: 'Check your numbers' }), el('table', {}, el('thead', {}, el('tr', {}, ['Artery', 'Set for this patient', 'Your reading'].map(t => el('th', { textContent: t })))), el('tbody', {}, ks.map(k => el('tr', {}, el('th', { scope: 'row', textContent: nameOf(k) }), el('td', { textContent: show(k, m(k)) }), el('td', { textContent: show(k, sheet[k]) || 'Not saved' }))))), el('p', { className: 'small', textContent: 'cm/s. Neck: peak / end diastolic. Head: mean (pulsatility).' }), [...sums, ...bands].map(t => el('p', { textContent: t })));
}
function panel() {
  const c = cs, n = Object.keys(done).length; $('story').textContent = c.story; put($('case'));
  c.q.forEach(([t, o, why], i) => { if (i > step) return; const ans = right[i], box = el('div', { className: 'q' }, el('h3', { textContent: t }), ans == null ? el('div', { className: 'opts' }, order[i].map(k => btn(o[k], () => { right[i] = k; step++; if (step > 1) { const s = right.filter(x => x === 0).length; done[c.id] = Math.max(done[c.id] || 0, s); keep(); } panel(); $('case').querySelectorAll('.q')[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }))) : el('div', { className: 'fb ' + (ans === 0 ? 'ok' : 'no') }, el('b', { textContent: ans === 0 ? `Right. ${o[0]}` : `You chose: ${o[ans]}` }), ans === 0 ? null : el('p', { className: 'key', textContent: `Best answer: ${o[0]}` }), el('p', { textContent: why }))); $('case').append(box); });
  if (step > 1) { const miss = c.key.filter(k => !M.seen.has(k)), seen = c.look; $('case').append(el('div', { className: 'q' }, el('h3', { textContent: 'What else could it be, and what settles it?' }), el('p', { textContent: c.alt })), numbers(c), el('div', { className: 'q' }, el('h3', { textContent: 'See it again' }), el('div', { className: 'btns' }, seen.map(([k, t]) => btn(`${nameOf(k)}: ${t.replace(/^([A-Z])(?=[a-z])/, m => m.toLowerCase())}`, () => { M.exam = false; M.go(k); M.exam = true; $('machine').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }))), miss.length ? el('p', { textContent: `You answered without looking at: ${miss.map(k => nameOf(k)).join(', ')}.` }) : null, el('ul', { className: 'refs' }, c.refs.map(ref))), el('div', { className: 'btns' }, btn('Next case', () => { nextCase(); $('p-patients').scrollIntoView({ block: 'start' }); }, 'go'))); }
  else if (step === 0) $('case').append(el('div', { className: 'btns' }, btn('Another patient', () => nextCase())));
  const some = f => { const p = CASES.filter(x => f(x) && x !== cs), q = p.filter(x => !(x.id in done)); openCase((q.length ? q : p.length ? p : [cs])[0]); };
  $('case').append(el('details', {}, el('summary', { textContent: 'Practice one level or topic' }), el('div', { className: 'chips' }, ['Student', 'Resident', 'Fellow'].map(l => btn(l, () => some(x => x.level === l)))), el('p', { textContent: 'The topic gives part of the answer away.' }), el('div', { className: 'chips' }, [...new Set(CASES.map(x => x.topic))].map(t => btn(t, () => some(x => x.topic === t))))), el('p', { className: 'small', textContent: n ? `Finished ${n} of ${CASES.length} patients.` : `${CASES.length} patients in all.` })); table();
}
function ref(k) { const [t, d, pm] = REFS[k]; return el('li', {}, t.replace(/\.$/, '') + '. ', el('a', { href: d?.startsWith('http') ? d : d ? `https://doi.org/${d}` : `https://pubmed.ncbi.nlm.nih.gov/${pm}/`, textContent: d?.startsWith('http') ? new URL(d).hostname.replace('www.', '') : d ? 'doi:' + d : 'PubMed ' + pm })); }

/* ---------- pages ---------- */
let page = '', lab, emb, basics; const PAGES = ['basics', 'diagnosis', 'compare', 'flow', 'emboli', 'patients'];
function go() {
  const p = PAGES.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'diagnosis'; if (p === page) return; page = p; sound.stop(); press(M.sn, false); cmp.ear = null;
  for (const x of PAGES) $('p-' + x).hidden = x !== p; for (const a of document.querySelectorAll('nav a')) a.hash === '#' + p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (p === 'basics') { basics ||= new Basics(sound, id => { dx = DX.find(d => d.id === id); location.hash = '#diagnosis'; scrollTo(0, 0); }); basics.show(basics.i); } if (p === 'diagnosis') { $('m-dx').append($('machine')); browse(); } if (p === 'patients') { $('m-pt').append($('machine')); cs ? openCase(cs) : nextCase(); } if (p === 'compare') { compare(); real(clock()); } if (p === 'flow') { lab ||= new Labs(sound); lab.t = clock(); lab.build(); } if (p === 'emboli') { emb ||= new Emboli(sound, clock); emb.stop(); emb.show(); emb.tr.t = clock(); requestAnimationFrame(() => emb.tr.fill()); }
}
addEventListener('hashchange', go); addEventListener('resize', () => { if (page === 'basics') basics.resize(); }); put($('refs'), Object.keys(REFS).sort((a, b) => REFS[a][0].localeCompare(REFS[b][0])).map(ref)); go(); M.tr.t = clock();
document.fonts?.ready.then(() => { M.tr.draw(); }); let hid = false;
function loop() {
  requestAnimationFrame(loop); if (document.hidden) { hid = true; return; } const t = clock(); if (hid) { hid = false; }
  if (page === 'diagnosis' || page === 'patients') M.tick(t, still); else if (page === 'compare') { if (!still) { cmp.forEach(T => T.run(t)); live().forEach(T => T.run(t)); } if (cmp.ear) sound.feed(t, () => cmp.ear.smp, cmp.ear.lo, cmp.ear.hi); } else if (page === 'flow') lab.tick(t, still); else if (page === 'basics') basics.tick(t, still); else emb.tick(t, still);
}
requestAnimationFrame(loop);
