import { encode, decode, tasks, link, keyOf, findResults, today, day, doneOf } from 'assign';
import * as report from 'report';
import { available, create, connect, SAY } from 'live';
import { deck } from 'deck';
import { rounds } from 'teach-rounds';
import { morning } from 'teach-morning';
import { quiz, result, wrongAfter, MOST } from 'quiz';
import { missed, missedList } from 'missed';
import { el, btn, qr, plural, copy, loadBank, newKey, good, question, encodePoll, decodePoll, board, credit, sources, widths, grow, caseLink } from 'board';

const D = JSON.parse(document.getElementById('data').textContent), $ = i => document.getElementById(i), HOME = new URL('../', location.href);
const C = await (await fetch(new URL('teach/cases.json' + new URL(import.meta.url).search, HOME))).json();
const keep = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('neurountangled-' + k)); v === null ? localStorage.removeItem('neurountangled-' + k) : localStorage.setItem('neurountangled-' + k, JSON.stringify(v)); } catch { /* private window: it works until the page closes */ } return null; };
const save = (name, text, type = 'text/csv') => { const a = el('a', { href: URL.createObjectURL(new Blob(['\ufeff' + text], { type })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
// a cell that starts with = + - or @ would run as a formula in a spreadsheet
const csv = rows => rows.map(r => r.map(c => { c = String(c); if (/^[=+\-@\t]/.test(c)) c = "'" + c; return /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c; }).join(',')).join('\r\n');

/* ---------- tabs ---------- */
const TABS = ['lectures', 'morning', ...(available ? ['group', 'mock', 'poll', 'rounds'] : []), 'assign', 'results']; $('t-poll').hidden = $('t-rounds').hidden = $('t-mock').hidden = $('t-group').hidden = !available; rounds($('p-rounds'), D, HOME); morning($('p-morning'), HOME);
const show = t => { $('p-run').hidden = t !== 'run'; for (const k of ['lectures', 'morning', 'group', 'mock', 'poll', 'rounds', 'assign', 'results']) { $('p-' + k).hidden = k !== t; $('t-' + k).setAttribute('aria-selected', k === t); $('t-' + k).tabIndex = k === t ? 0 : -1; }
  // the tabs stay on top while the page scrolls: a new tab starts at its beginning, and on a phone the selected one moves into view
  const bar = document.querySelector('.tabs'), b = $('t-' + t), h = document.querySelector('h1'), y = h.offsetTop + h.offsetHeight + parseFloat(getComputedStyle(h).marginBottom); if (scrollY > y) scrollTo({ top: y, behavior: 'instant' });
  if (b) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'instant' }); };
// lectures from other instructors, once one has been reviewed
fetch(new URL('lecture/shared/index.json', HOME)).then(r => r.json()).then(L => { if (!L.length) return; $('shared').hidden = false; $('shared').querySelector('ul').replaceChildren(...L.map(x => el('li', {}, el('a', { href: `../lecture/build/?shared=${x.slug}`, text: x.title }), el('small', { text: `${x.by}. For ${x.who.toLowerCase()}, ${x.min} minutes` })))); }).catch(() => { /* the rest of the page works without it */ });
for (const t of TABS) { $('t-' + t).onclick = () => { history.replaceState(null, '', '#' + t); show(t); if (t === 'results') refresh(); }; $('t-' + t).onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = TABS[(TABS.indexOf(t) + d + TABS.length) % TABS.length]; $('t-' + n).click(); $('t-' + n).focus(); } }; }

/* ---------- assign cases ---------- */
const A = { title: '', due: '', note: '', picked: {}, auto: true, ...keep('teach-draft') }; // picked: { simulator: { ids } or { n } or { all } }
for (const k of Object.keys(A.picked)) if (!C[k]) delete A.picked[k]; else if (A.picked[k].ids) { A.picked[k].ids = A.picked[k].ids.filter(i => C[k].cases?.some(c => c[0] === i)); if (!A.picked[k].ids.length) delete A.picked[k]; }
const ordered = () => D.sims.filter(s => A.picked[s.slug]).sort((a, b) => { const at = s => { const i = (A.order || []).indexOf(s.slug); return i < 0 ? 99 : i; }; return at(a) - at(b); }); // the order of the site, or of the pathway it began with
const items = () => ordered().map(s => { const p = A.picked[s.slug], all = C[s.slug].cases; return { sim: s.slug, ...(p.ids && p.ids.length < all.length ? { ids: all.map(c => c[0]).filter(i => p.ids.includes(i)) } : p.n && p.n < s.total ? { n: p.n } : {}) }; });
const made = () => ({ title: A.title.trim(), due: A.due, note: A.note.trim(), items: items() });
const badge = {}, redraw = {};
function changed(slug) { keep('teach-draft', A); if (slug) redraw[slug](); chosen(); }
function choose(s, on, id) {
  if (!id) on ? A.picked[s.slug] = C[s.slug].cases ? { ids: C[s.slug].cases.map(c => c[0]) } : C[s.slug].kind === 'whole' ? { all: 1 } : { n: Math.min(5, s.total) } : delete A.picked[s.slug];
  else { const ids = new Set(A.picked[s.slug]?.ids); on ? ids.add(id) : ids.delete(id); ids.size ? A.picked[s.slug] = { ids: [...ids] } : delete A.picked[s.slug]; }
  changed(s.slug);
}
for (const g of D.groups) {
  const box = el('div', { style: `--c:var(--${g.id})`, 'data-g': g.id }, el('h3', { text: g.title }));
  for (const s of D.sims.filter(s => s.group === g.id)) {
    const k = C[s.slug], mark = el('span'), body = el('div', { class: 'cs' }), boxes = {};
    if (k.cases) {
      const all = btn('Pick all', () => choose(s, (A.picked[s.slug]?.ids.length || 0) < k.cases.length), 'link');
      body.append(el('div', { class: 'row' }, all), el('ul', {}, k.cases.map(c => { const i = boxes[c[0]] = el('input', { type: 'checkbox', onchange: e => choose(s, e.target.checked, c[0]) }); return el('li', { 'data-find': `${s.title} ${c[1]} ${c[2]}`.toLowerCase() }, el('label', { class: 'pickrow' }, i, el('b', { text: c[1] }), c[2] && el('small', { text: c[2] }))); })));
      redraw[s.slug] = () => { const ids = A.picked[s.slug]?.ids || []; for (const [i, b] of Object.entries(boxes)) b.checked = ids.includes(i); all.textContent = ids.length < k.cases.length ? `Pick all ${k.cases.length}` : 'Clear all'; mark.className = ids.length ? 'on' : ''; mark.textContent = ids.length ? `${ids.length} picked` : `${s.total} ${s.of}`; };
    } else if (k.kind === 'whole') {
      const b = el('input', { type: 'checkbox', onchange: e => choose(s, e.target.checked) }); body.append(el('label', { class: 'pickrow' }, b, el('b', { text: 'The whole case' }), el('small', { text: `Its ${s.total} parts follow one another, so it can only be assigned as a whole.` })));
      redraw[s.slug] = () => { const on = !!A.picked[s.slug]; b.checked = on; mark.className = on ? 'on' : ''; mark.textContent = on ? 'Picked' : `${s.total} ${s.of}`; };
    } else {
      const n = el('input', { type: 'number', min: 0, max: s.total, id: 'n-' + s.slug, onchange: e => { const v = Math.max(0, Math.min(s.total, Math.round(+e.target.value) || 0)); v ? A.picked[s.slug] = { n: v } : delete A.picked[s.slug]; changed(s.slug); } });
      body.append(el('div', { class: 'num' }, el('label', { for: 'n-' + s.slug, text: 'Finish any' }), n, el('span', { text: `of ${s.total} ${s.of}` })), el('p', { class: 'soft', text: 'This simulator chooses the order itself, so you can set how many but not which ones.' }));
      redraw[s.slug] = () => { const p = A.picked[s.slug]; n.value = p?.n || 0; mark.className = p ? 'on' : ''; mark.textContent = p ? `Any ${p.n}` : `${s.total} ${s.of}`; };
    }
    if (s.goals.length) body.prepend(el('div', { class: 'goals' }, el('b', { text: 'What learners practice' }), el('ul', {}, s.goals.map(t => el('li', { text: t }))), el('p', { class: 'soft', text: s.time[0].toUpperCase() + s.time.slice(1) })));
    const d = el('details', { 'data-find': s.title.toLowerCase() }, el('summary', {}, s.title + ' ', mark), body); box.append(d); redraw[s.slug]();
  }
  $('sims').append(box);
}
$('find').oninput = e => {
  const w = e.target.value.trim().toLowerCase().split(/\s+/).filter(Boolean), hit = t => w.every(x => t.includes(x)); let n = 0;
  for (const d of document.querySelectorAll('#sims details')) {
    const own = hit(d.dataset.find); let k = 0; for (const li of d.querySelectorAll('li[data-find]')) { const y = !w.length || own || hit(li.dataset.find); li.hidden = !y; k += y; }
    d.hidden = w.length > 0 && !own && !k; d.open = w.length > 0 && !own && k > 0; n += own || !d.querySelector('li[data-find]') ? +own : k;
  }
  for (const g of document.querySelectorAll('#sims>div')) g.hidden = ![...g.querySelectorAll('details')].some(d => !d.hidden);
  $('found').textContent = !w.length ? '' : n ? plural(n, 'match', 'matches') : 'Nothing matches that. Try a shorter word.';
};
for (const [i, k] of [['a-title', 'title'], ['a-due', 'due'], ['a-note', 'note']]) { $(i).value = A[k]; $(i).oninput = e => { A[k] = e.target.value; keep('teach-draft', A); shareBox(); }; }

/* start from one of the site's pathways. What was picked before can be brought back */
function fill(x) {
  const was = Object.keys(A.picked); delete A.order; Object.assign(A, x);
  for (const [i, k] of [['a-title', 'title'], ['a-due', 'due'], ['a-note', 'note']]) $(i).value = A[k];
  for (const s of new Set([...was, ...Object.keys(A.picked)])) redraw[s](); changed();
}
function usePath(p) {
  const old = structuredClone(A), had = Object.keys(old.picked).length > 0, said = $('paths').querySelector('[role=status]');
  fill({ title: p.title, due: '', note: '', order: p.steps.map(x => x.sim), picked: Object.fromEntries(p.steps.map(x => [x.sim, x.ids ? { ids: [...x.ids] } : x.n ? { n: x.n } : { all: 1 }])) });
  said.replaceChildren(`${p.title} is filled in. Change anything you like. `, had && btn('Bring back what I had', () => { fill(old); said.replaceChildren('Your earlier picks are back.'); }, 'link') || '');
}
$('paths').append(el('p', { class: 'field', text: 'Start from a pathway' }), el('div', { class: 'row' }, D.paths.map(p => btn(p.title, () => usePath(p), 'btn line'))), el('p', { role: 'status', class: 'soft' }));

function chosen() {
  const T = tasks(made(), C, D.sims), by = ordered();
  $('chosen').replaceChildren(by.length ? el('ul', {}, by.map(s => { const t = T.filter(t => t.s === s); return el('li', {}, el('b', { text: s.title }), el('span', { text: C[s.slug].cases ? t.length === s.total ? `All ${s.total} ${s.of}` : t.length > 6 ? plural(t.length, 'case') : t.map(t => t.name).join(', ') : t[0].name }), btn('Remove', () => { delete A.picked[s.slug]; changed(s.slug); }, 'link', { 'aria-label': `Remove ${s.title}` })); })) : el('p', { class: 'soft', text: 'Nothing picked yet.' }));
  shareBox();
}
/* Lists that fill in by themselves, newest first: [{ s: the secret, id, hash: the assignment, ends, on }] */
const LISTS = keep('teach-lists') || []; const lists = () => keep('teach-lists', LISTS);
const seeLink = x => new URL(`teach/#see=${x.s}&${x.hash}`, HOME).href;
// kept while results may still be wanted: 30 days after the due date, or 90 days from now without one
const until = due => Math.max(Date.now() + 30 * 864e5, due ? new Date(due + 'T23:59').getTime() + 30 * 864e5 : Date.now() + 90 * 864e5);
const dayOf = t => day(new Date(t).toISOString().slice(0, 10));
function shareBox() {
  if (!items().length) return $('share').replaceChildren();
  const a = made(), code = encode(a), auto = report.available && A.auto, L = auto && LISTS.find(x => x.hash === code), url = new URL('assignment/#' + encode({ ...a, r: L?.id }), HOME).href, field = el('input', { class: 'url', id: 'a-url', readonly: true, value: url, onfocus: e => e.target.select() });
  const mine = () => { if (L) return; const M = keep('teach-made') || {}; M[keyOf(a)] = { hash: code, on: today() }; keep('teach-made', M); }; // so that results can name the cases later
  const clear = btn('Start over', () => { A.title = A.due = A.note = ''; delete A.order; const was = Object.keys(A.picked); A.picked = {}; for (const i of ['a-title', 'a-due', 'a-note']) $(i).value = ''; was.forEach(s => redraw[s]()); $('paths').querySelector('[role=status]').replaceChildren(); changed(); }, 'link');
  const past = a.due && a.due < today() && el('p', { class: 'warn', role: 'status', text: `The due date, ${day(a.due)}, has already passed.` });
  const tick = report.available && el('label', { class: 'pickrow auto' }, el('input', { type: 'checkbox', checked: A.auto, onchange: e => { A.auto = e.target.checked; keep('teach-draft', A); shareBox(); $('share').querySelector('.auto input').focus(); } }), el('b', { text: 'Show me who has finished' }), el('small', { text: A.auto ? 'Learners type their name once. What they finish then arrives in your results by itself.' : 'Off: learners see the cases, and can send you a message themselves.' }));
  if (auto && !L) {
    const out = el('p', { role: 'status' }), old = a.title && LISTS.some(x => decode(x.hash, C).title === a.title);
    return $('share').replaceChildren(...[past, tick, btn('Make the link', async e => { e.target.disabled = true; out.textContent = 'Making the link…'; try { const x = await report.make(until(a.due)); LISTS.unshift({ ...x, hash: code, on: today() }); lists(); shareBox(); fillLists(); $('a-url')?.focus(); } catch (x) { out.textContent = `${report.WHY[x.message] || report.WHY.busy} You can also untick the box above and share the link without results.`; e.target.disabled = false; } }), out, old && el('p', { class: 'soft', text: 'A new link starts a new list. Links you shared before keep working with their own.' }), el('div', { class: 'row' }, clear)].filter(Boolean));
  }
  let pic; try { pic = qr(url, 'QR code that opens the assignment'); } catch { pic = el('p', { class: 'soft', text: 'This assignment is too long for a QR code. Share the link instead.' }); }
  $('share').replaceChildren(...[past, tick, el('label', { class: 'field', for: 'a-url', text: 'Link for learners' }), field, el('div', { class: 'row', style: 'margin-top:12px' }, btn('Copy link', e => { mine(); copy(url, e.target); }), el('a', { class: 'btn line', href: url, target: '_blank', onclick: mine, text: 'See it as a learner' })), pic, el('div', { class: 'row' }, btn('Show the QR code large', () => { mine(); big(a, url); }, 'link'), clear),
    L && el('div', { class: 'private' }, el('label', { class: 'field', for: 's-url', text: 'Your private results link' }), el('p', { class: 'soft', text: 'Results also show in the Results tab of this browser. Save this link to open them on another computer. Anyone who has it can see the names, so do not share it with learners.' }), el('input', { class: 'url', id: 's-url', readonly: true, value: seeLink(L), onfocus: e => e.target.select() }), el('div', { class: 'row', style: 'margin-top:12px' }, btn('Copy results link', e => copy(seeLink(L), e.target), 'btn line'), btn('Open the results', () => { $('t-results').click(); scrollTo(0, 0); }, 'link'))),
    el('p', { class: 'soft', text: L ? `The results are deleted by ${dayOf(L.ends)}. If you change the assignment, make a new link.` : 'The link holds the whole assignment. If you change the cases, share the new link.' })].filter(Boolean));
}
function big(a, url) {
  const key = e => { if (e.key === 'Escape') out(); }, out = () => { removeEventListener('keydown', key); stage(null); }; addEventListener('keydown', key);
  stage(el('div', { class: 'join' }, el('p', { text: a.title || 'Your assignment' }), a.due && el('p', { class: 'soft', text: `Due ${day(a.due)}` })), el('div', { class: 'mid wait' }, qr(url, 'QR code that opens the assignment'), el('div', {}, el('h2', { text: 'Scan to open the assignment' }), el('p', { text: plural(tasks(a, C, D.sims).length, 'task') + '. No account needed.' }))), el('div', { class: 'ctl' }, btn('Close', out)));
}
function stage(...k) { const on = k[0] != null; $('stage').hidden = !on; $('page').inert = on; document.body.style.overflow = on ? 'hidden' : ''; $('stage').className = 'stage'; $('stage').replaceChildren(...(on ? k.filter(Boolean) : [])); if (on) ($('stage').querySelector('.ctl button') || $('stage').querySelector('button'))?.focus({ preventScroll: true }); }

/* ---------- results that arrive by themselves ---------- */
const GOT = {}; let see = null; // GOT: what the server sent, by list. see: a results link that was opened here, not kept unless asked
const shown = () => see ? [see] : LISTS;
async function fetchList(x) {
  const g = GOT[x.id] ||= {}; if (g.busy) return; g.busy = true;
  try { const r = await report.read(x.s); g.rows = merge(r.rows, x); g.totals = r.totals; g.at = Date.now(); g.why = ''; if (r.ends !== x.ends) { x.ends = r.ends; if (!see) lists(); } } catch (e) { g.why = e.message; } g.busy = false; paint(x);
}
/* one row for each name: a learner may use a phone and a laptop */
function merge(rows, x) {
  const T = tasks(decode(x.hash, C), C, D.sims), by = new Map(); for (const r of rows) { const k = r.who.toLowerCase().replace(/\s+/g, ' ').trim(), done = doneOf(T, r.did), o = by.get(k); if (!o) by.set(k, { who: r.who, on: r.on, done, i: [r.i] }); else { o.done = o.done.map((d, n) => d | done[n]); o.i.push(r.i); if (r.on > o.on) o.on = r.on; } }
  return [...by.values()].sort((a, b) => a.who.localeCompare(b.who));
}
function paint(x) {
  const box = document.getElementById('list-' + x.id); if (!box) return; const g = GOT[x.id] || {}, a = decode(x.hash, C), T = tasks(a, C, D.sims), rows = g.rows || [], held = box.contains(document.activeElement) && document.activeElement.textContent;
  const time = g.at && new Date(g.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), out = el('p', { role: 'status' }), gone = g.why === 'gone';
  const act = f => async e => { e.target.disabled = true; try { await f(); } catch (y) { if (y.message !== 'gone') { out.textContent = report.WHY[y.message] || report.WHY.busy; e.target.disabled = false; return; } } fetchList(x); };
  const forget = () => { LISTS.splice(LISTS.indexOf(x), 1); lists(); fillLists(); shareBox(); };
  box.querySelector('summary span').textContent = g.rows ? plural(rows.length, 'learner') : '';
  box.querySelector('.cs').replaceChildren(...(gone ? [el('p', { text: 'These results were deleted.' }), !see && btn('Take it off this page', forget, 'link')] : [
    !g.rows && el('p', { role: 'status', text: g.why ? report.WHY[g.why] || report.WHY.busy : 'Loading…' }),
    g.rows && !rows.length && el('p', { text: 'Nobody has joined yet. Learners appear here once they type their name on the assignment page.' }),
    rows.length > 0 && table(a.title, T, rows, r => act(async () => { for (const i of r.i) await report.remove(x.s, i); }), true),
    rows.length > 0 && g.totals && classTotals(g.totals, T),
    el('div', { class: 'row' }, btn('Check now', () => fetchList(x), 'btn line'), el('p', { class: 'soft', role: 'status', text: g.why && g.rows ? `${report.WHY[g.why] || report.WHY.busy} This is from ${time}.` : time ? `Up to date at ${time}. This page checks again every minute.` : '' })),
    el('div', { class: 'row' }, btn('Copy learner link', e => copy(new URL('assignment/#' + encode({ ...a, r: x.id }), HOME).href, e.target), 'link'), btn('Copy results link', e => copy(seeLink(x), e.target), 'link'), btn('Delete all results', e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Yes, delete them for good'; return; } act(async () => { await report.end(x.s); })(e); }, 'link')), out,
    x.ends && el('p', { class: 'soft', text: `Deleted by itself on ${dayOf(x.ends)}. Download the table if you need it longer.` })]).filter(Boolean));
  if (held) [...box.querySelectorAll('button')].find(b => b.textContent === held)?.focus();
}
/* how many missed each case, from the learners who agreed. The server gives only sums, and only from a few people on */
function classTotals({ n, least, shown }, T) {
  const L = shown ? T.filter(t => t.id != null && shown.c[`${t.s.slug}/${t.id}`]).map(t => [t, ...shown.c[`${t.s.slug}/${t.id}`]]).filter(x => x[2]).sort((a, b) => b[2] / b[1] - a[2] / a[1] || b[2] - a[2]) : [], seen = shown && Object.keys(shown.c).length;
  return el('section', { class: 'totals' }, el('h3', { text: 'What the class got wrong' }),
    !shown ? el('p', { class: 'soft', text: `Learners choose whether to be counted here, without a name. ${n ? `${n} of at least ${least} have agreed so far.` : `It fills in once ${least} have agreed.`}` })
      : [!seen ? el('p', { class: 'soft', text: `No graded case has been finished by ${least} of them yet.` }) : L.length ? el('ol', {}, L.map(([t, d, m]) => el('li', {}, el('a', { href: new URL(link(t), HOME).href, target: '_blank', rel: 'noopener', text: nameOf(t) }), el('span', { text: ` ${m} of ${d} missed it` })))) : el('p', { text: 'No case was missed.' }),
        el('p', { class: 'soft', text: `From ${shown.n} learners who agreed to be counted without a name. Missed means a score below 70%, also when a later try went better. A case shows once ${least} of them have finished it, and the numbers change after ${least} of them have added something.` })]);
}
function fillLists() {
  const L = shown(), open = new Set([...$('lists').querySelectorAll('details[open]')].map(d => d.id));
  $('lists').replaceChildren(...(L.length ? [el('h2', { text: see ? 'Results' : 'Your assignments' }), ...L.map((x, n) => { const a = decode(x.hash, C), d = el('details', { id: 'list-' + x.id, class: 'list', open: open.size ? open.has('list-' + x.id) : n === 0, ontoggle: () => { if (d.open && !GOT[x.id]?.at) fetchList(x); } }, el('summary', {}, a.title || 'Assignment without a title', el('small', { text: [x.on && `made ${day(x.on)}`, a.due && `due ${day(a.due)}`].filter(Boolean).join(', ') }), el('span')), el('div', { class: 'cs' })); return d; })]
    : [el('h2', { text: 'No assignments yet' }), el('p', { text: 'Pick cases under “Assign cases” and make a link. What your learners finish then shows here by itself.' })])); L.forEach(paint);
}
const visible = () => !$('p-results').hidden && document.visibilityState === 'visible';
const refresh = () => { if (visible()) for (const x of shown()) if (document.getElementById('list-' + x.id)?.open && GOT[x.id]?.why !== 'gone' && Date.now() - (GOT[x.id]?.at || 0) > 5000) fetchList(x); };
setInterval(refresh, 60000); document.addEventListener('visibilitychange', refresh);

/* ---------- results in messages ---------- */
const R = keep('teach-results') || []; // [{ who, title, key, on, done }]
function addResults(text) {
  const L = findResults(text); let fresh = 0;
  for (const r of L) { const i = R.findIndex(x => x.key === r.key && x.who.toLowerCase() === r.who.toLowerCase()); if (i < 0) { R.push(r); fresh++; } else if (r.on >= R[i].on) R[i] = r; }
  keep('teach-results', R); tables(); return [L.length, fresh];
}
$('add').onclick = () => { const [n, f] = addResults($('paste').value); $('added').textContent = !n ? 'No result links found. Paste the whole message, with its link.' : `${plural(n, 'result')} read, ${f} new.`; if (n) $('paste').value = ''; };
const nameOf = t => `${t.s.title}: ${t.name}`, sum = r => r.done.reduce((a, b) => a + b, 0);
function table(title, T, rows, remove, live) {
  const half = T && T.map((t, i) => [t, rows.filter(r => r.done[i]).length]).sort((a, b) => a[1] - b[1])[0], when = live ? 'Last finished' : 'Sent';
  return el('div', {}, el('p', { class: 'soft', text: `${plural(rows.length, 'learner')}, ${rows.filter(r => sum(r) === r.done.length).length} finished everything.${half && half[1] < rows.length ? ` Finished by the fewest: ${nameOf(half[0])} (${half[1]} of ${rows.length}).` : ''}` }),
    el('div', { class: 'scroll', tabindex: 0, role: 'group', 'aria-label': 'Table of learners' }, el('table', {}, el('thead', {}, el('tr', {}, ['Learner', 'Finished', when, 'Still open', ''].map(h => el('th', { scope: 'col', text: h })))), el('tbody', {}, rows.map(r => { const open = T ? T.filter((_, i) => !r.done[i]).map(nameOf) : [], all = sum(r) === r.done.length; return el('tr', {}, el('th', { scope: 'row' }, r.who, r.i?.length > 1 && el('small', { text: r.i.length === 2 ? 'joined twice' : `joined ${r.i.length} times` })), el('td', { text: `${sum(r)} of ${r.done.length}` }), el('td', { text: r.on && sum(r) ? day(r.on) : '' }), el('td', { text: all ? 'Nothing' : T ? open.slice(0, 4).join('; ') + (open.length > 4 ? `; and ${open.length - 4} more` : '') : 'Made in another browser, so the cases are not listed' }), el('td', {}, btn('Remove', remove(r), 'link', { 'aria-label': `Remove ${r.who}` }))); })))),
    el('div', { class: 'row' }, btn('Download as a spreadsheet', () => save(`${(title || 'assignment').replace(/[^\w]+/g, '-').slice(0, 50)}.csv`, csv([['Learner', 'Finished', 'Of', when, ...(T ? T.map(nameOf) : [])], ...rows.map(r => [r.who, sum(r), r.done.length, sum(r) ? r.on : '', ...(T ? r.done.map(d => d ? 'yes' : 'no') : [])])])), 'btn line')));
}
function tables() {
  const L = keep('teach-made') || {}, by = Map.groupBy ? Map.groupBy(R, r => r.key) : R.reduce((m, r) => m.set(r.key, [...(m.get(r.key) || []), r]), new Map());
  $('tables').replaceChildren(...[...by].map(([key, rows]) => {
    const T = L[key] ? tasks(decode(L[key].hash, C), C, D.sims) : null, full = T && rows.every(r => r.done.length === T.length);
    rows.sort((a, b) => a.who.localeCompare(b.who)); const title = rows[0].title || 'Assignment without a title';
    return el('section', {}, el('h2', { text: title }),
      table(title, full ? T : null, rows, r => () => { R.splice(R.indexOf(r), 1); keep('teach-results', R); tables(); }),
      el('div', { class: 'row' }, btn('Delete this table', e => { if (e.target.dataset.sure) { for (const r of rows) R.splice(R.indexOf(r), 1); keep('teach-results', R); tables(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Yes, delete it'; } }, 'link')));
  }));
}

/* ---------- live poll ---------- */
// guest: a prepared poll was opened from its link, perhaps on a public computer, so nothing about it is kept in this browser
let guest = false, B = {}, SETS = []; const store = (k, v) => guest ? null : keep(k, v);
const OLD = keep('teach-questions'), P = keep('teach-poll') || { k: newKey(), t: '', L: Array.isArray(OLD) ? OLD.filter(q => q.q) : [] };
const KINDS = [['Write your own', () => ({ q: '', o: ['', ''], a: null })], ['Yes or no', () => ({ q: '', o: ['Yes', 'No'], a: null })], ['How sure are you?', () => ({ q: 'How sure are you of your last answer?', o: ['Certain', 'Fairly sure', 'Not sure', 'Guessing'], a: null })]];
const asked = () => P.L.map((x, n) => good(x) && question(x, n, B)).filter(Boolean);
const changedPoll = () => { store('teach-poll', P); mine(); };

function bankList() {
  const by = Object.fromEntries(D.sims.map(s => [s.slug, s]));
  $('bank').replaceChildren(...D.groups.map(g => { const S = D.sims.filter(s => s.group === g.id && B[s.slug]); return S.length ? el('div', {}, el('h3', { style: `--c:var(--${g.id})`, text: g.title }), S.map(s => { const d = el('details', { style: `--c:var(--${g.id})`, 'data-s': s.slug }, el('summary', {}, by[s.slug].title + ' ', el('span', { text: plural(B[s.slug].length, 'question') }))); d.ontoggle = () => { if (d.open && !d.dataset.full) { d.dataset.full = 1; d.append(el('ul', { class: 'qpick' }, B[s.slug].map(q => pick(s.slug, q)))); hunt(); } }; return d; })) : ''; }));
  if (!P.L.length && !$('q-find').value) ($('bank').querySelector('[data-s=venous-thrombosis]') || $('bank').querySelector('details')).open = true;
}
function pick(slug, q) {
  const r = `${slug}/${q.i}`, c = el('input', { type: 'checkbox', checked: P.L.some(x => x.r === r), 'data-r': r, onchange: e => { if (e.target.checked) P.L.push({ r }); else P.L.splice(P.L.findIndex(x => x.r === r), 1); changedPoll(); } });
  const right = q.o[q.a];
  return el('li', { 'data-t': [q.t, q.s, q.q, ...q.o].join(' ').toLowerCase() }, el('label', { class: 'pickrow' }, c, el('b', { text: q.q }), el('small', { text: `${q.s ? `${q.s.length > 130 ? q.s.slice(0, q.s.lastIndexOf(' ', 130)) + '…' : q.s} ` : q.t ? `${q.t}. ` : ''}${q.p ? 'With pictures.' : q.x ? 'Open the case on the screen first.' : 'Text only.'}` })),
    el('details', { class: 'peek' }, el('summary', { text: 'See the question' }), q.s && el('p', { text: q.s }), q.p && el('div', { class: 'thumbs' }, q.p.map(([f, t]) => el('img', { src: new URL(f, HOME).pathname, alt: t, loading: 'lazy' }))), q.k && credit(q.k), el('ul', {}, q.o.map(o => el('li', { class: o === right ? 'ok' : '', text: o === right ? `${o} ✓` : o }))), q.e && el('p', { class: 'soft', text: q.e }), q.src && sources(q.src)));
}
function hunt() {
  const w = $('q-find').value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
  for (const d of $('bank').querySelectorAll('details[data-s]')) { const s = d.dataset.s, name = D.sims.find(x => x.slug === s).title.toLowerCase(), hits = B[s].filter(q => { const t = [name, q.t, q.s, q.q, ...q.o].join(' ').toLowerCase(); return w.every(x => t.includes(x)); }); n += hits.length; d.hidden = !hits.length; if (w.length) { if (hits.length && !d.open) { d.open = true; d.dataset.found = 1; } } else if (d.dataset.found) { d.open = false; delete d.dataset.found; } d.querySelectorAll('.qpick>li').forEach((li, k) => { li.hidden = !hits.includes(B[s][k]); }); }
  for (const g of $('bank').children) g.hidden = ![...g.querySelectorAll('details[data-s]')].some(d => !d.hidden);
  $('q-found').textContent = !w.length ? '' : n ? plural(n, 'question') : 'Nothing matches that. Try a shorter word.';
}
/* the instructor's own questions, and the list of the whole poll */
function own(focus) {
  $('qs').replaceChildren(...P.L.map((q, n) => q.r ? '' : el('div', { class: 'q', 'data-n': n }, el('div', { class: 'top' }, el('h3', { text: 'Your own question' }), btn('Remove', () => { P.L.splice(n, 1); changedPoll(); own(); }, 'link')),
    el('label', { class: 'field', for: `q${n}`, text: 'Question' }), el('textarea', { id: `q${n}`, rows: 2, maxlength: 300, value: q.q, oninput: e => { q.q = e.target.value; changedPoll(); } }),
    el('ul', {}, q.o.map((o, i) => el('li', {}, el('label', { class: 'tick' }, el('input', { type: 'checkbox', checked: q.a === i, 'aria-label': `Answer ${i + 1} is right`, onchange: e => { q.a = e.target.checked ? i : null; changedPoll(); own(); } })), el('input', { value: o, maxlength: 120, 'aria-label': `Answer ${i + 1}`, placeholder: `Answer ${i + 1}`, oninput: e => { q.o[i] = e.target.value; changedPoll(); } }), q.o.length > 2 ? btn('×', () => { q.o.splice(i, 1); q.a = q.a === i ? null : q.a > i ? q.a - 1 : q.a; changedPoll(); own(); }, 'x', { 'aria-label': `Remove answer ${i + 1}` }) : el('span')))),
    q.o.length < 6 && btn('Add an answer', () => { q.o.push(''); own([n, q.o.length - 1]); }, 'link'), el('p', { class: 'hint', text: 'Tick the right answer if there is one. Learners see it only when you choose to show it.' }))));
  if (focus) $('qs').querySelector(`[data-n="${focus[0]}"]`).querySelectorAll('li input:not([type=checkbox])')[focus[1]].focus();
}
function mine() {
  const L = P.L.map((x, n) => [x, n, question(x, n, B)]).filter(([x, , q]) => q && (x.r || q.q)), title = s => D.sims.find(x => x.slug === s)?.title || 'From a ready-made set', left = P.L.filter(x => !good(x)).length;
  $('mine').replaceChildren(L.length ? el('ol', {}, L.map(([x, n, q], k) => el('li', {}, el('b', { text: q.q }), el('span', { text: x.r ? title(q.slug) + (L.some(y => y[2] !== q && y[2].q === q.q) && q.s ? `. ${q.s.slice(0, 60)}…` : '') : good(x) ? 'Your own question' : 'Your own question, not finished: it needs two answers' }), el('div', {}, k > 0 && btn('↑', () => { P.L.splice(L[k - 1][1], 0, P.L.splice(n, 1)[0]); changedPoll(); own(); }, 'x', { 'aria-label': `Move up: ${q.q}` }), btn('×', () => { P.L.splice(n, 1); changedPoll(); own(); }, 'x', { 'aria-label': `Remove: ${q.q}` }))))) : el('p', { class: 'soft', text: 'Tick questions on this page. They are asked in this order.' }), left ? el('p', { class: 'warn', role: 'status', text: `${left === 1 ? 'One question of your own is' : `${left} questions of your own are`} not finished and will be left out of the poll and its links. A question needs its text and at least two answers.` }) : '');
  document.querySelectorAll('#bank [data-r]').forEach(c => { c.checked = P.L.some(x => x.r === c.dataset.r); });
  const ok = asked().length; $('start').disabled = !ok; $('q-start').disabled = !ok || ok > MOST; $('q-many').hidden = ok <= MOST; $('later').hidden = !ok; if (ok) later();
}
const linkTo = (page, L) => new URL(page + encodePoll({ k: P.k, t: P.t, L }), HOME).href;
$('p-deck').onclick = () => { const L = P.L.filter(good).map((x, n) => ({ q: question(x, n, B), link: linkTo('slide/#', [x]) })).filter(x => x.q); if (!L.length) return; const u = URL.createObjectURL(deck(L)); el('a', { href: u, download: 'neurountangled-poll.pptx' }).click(); setTimeout(() => URL.revokeObjectURL(u), 60000); };
function later() {
  const L = P.L.filter(good); $('run-url').value = linkTo('teach/#run=&', L);
  if ($('ppt').open) $('slides').replaceChildren(...L.map((x, n) => { const q = question(x, n, B); return q ? el('li', {}, el('span', { text: q.q }), btn('Copy slide link', e => copy(linkTo('slide/#', [x]), e.target), 'btn line')) : ''; }));
}
$('ppt').ontoggle = () => { if (asked().length) later(); };
$('run-copy').onclick = e => copy($('run-url').value, e.target); $('run-url').onfocus = e => e.target.select();
$('p-clear').onclick = e => { if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Yes, clear it'; return; } delete e.target.dataset.sure; e.target.textContent = 'Clear this poll'; Object.assign(P, { k: newKey(), t: '', L: [] }); changedPoll(); own(); };
$('q-find').oninput = hunt;
$('kinds').append(...KINDS.map(([t, f]) => btn(t, () => { P.L.push(f()); changedPoll(); own(); const all = $('qs').querySelectorAll('textarea'); all[all.length - 1].focus(); }, 'btn line')));

let live = null; // { code, sock, view, panel, hide }
function enter(code) {
  store('teach-live', { code, at: Date.now() }); live = { code, view: null, up: true, panel: '', hide: false };
  live.sock = connect(code, () => ({ t: 'host', key: P.k }), { state: v => { live.view = v; live.up = true; screen(); }, link: up => { if (live && live.up !== up) { live.up = up; screen(); } }, error: e => leave(SAY[e] || SAY.bad, e === 'gone' || e === 'key'), ended: () => leave('The poll has ended. Its questions, nicknames and answers are deleted from the server.', true) });
}
function leave(why, over) {
  const v = live?.view; live?.sock?.close(); live = null; if (over) store('teach-live', null); stage(null); for (const i of ['start-out', 'run-out']) $(i).textContent = why || ''; resume(); if (over && v?.qs.length) summary(v);
}
function summary(v) {
  $(guest ? 'run-last' : 'last').replaceChildren(el('h3', { text: 'Your last poll' }), el('p', { class: 'soft', text: `${plural(v.qs.length, 'question')}, ${plural(v.people.length, 'learner')}. This copy is only on this page and goes away when you leave it.` }), el('h4', { text: 'What the class got wrong' }), missedList(got1(v)), btn('Download as a spreadsheet', () => save(`poll-${today()}.csv`, csv([['Question', 'Answer', 'Right answer', 'Votes'], ...v.qs.flatMap(q => q.o.map((o, i) => [q.q, o, q.a === i ? 'yes' : '', q.counts[i]])), [], ['Nickname', 'Questions answered', 'Of'], ...v.people.map(p => [p.name, p.did, v.qs.length])])), 'btn line'));
}
function resume() { const l = store('teach-live'), ok = l && Date.now() - l.at < 864e5; $('start').textContent = ok ? `Go back to poll ${l.code}` : 'Start the poll'; const z = store('teach-quiz'); $('q-start').textContent = z && Date.now() - z.at < 864e5 ? `Go back to quiz ${z.code}` : 'Ask it before and after'; }
// the key finds the same poll again while it is open, here or on another computer
const begin = async (b, out) => { b.disabled = true; out.textContent = 'Starting…'; try { const r = await create(P.k); out.textContent = ''; enter(r.code); } catch (x) { out.textContent = SAY[x.message] || SAY.busy; } b.disabled = false; };
$('start').onclick = e => begin(e.target, $('start-out')); $('run-start').onclick = e => begin(e.target, $('run-out'));
/* the same questions, asked before the teaching and again after it (assets/quiz.js). It has a key of its own, so a poll and a quiz of one list do not mix */
const Q = quiz({ stage, people: (v, send) => who(v, send), keep: store, left: t => { for (const i of ['start-out', 'run-out']) $(i).textContent = t; resume(); }, done(R, v) {
  if (!R.some(r => r.before || r.after)) return; const n = k => r => r[k]?.counts;
  $(guest ? 'run-last' : 'last').replaceChildren(el('div', { class: 'lastquiz' }, el('h3', { text: 'Your last quiz' }), el('p', { class: 'soft', text: `${plural(R.length, 'question')}, ${plural(v.people.length, 'learner')}. This copy is only on this page and goes away when you leave it.` }), result(R), el('h4', { text: 'What the class still got wrong' }), missedList(wrongAfter(R)),
    btn('Download as a spreadsheet', () => save(`before-and-after-${today()}.csv`, csv([['Question', 'Answer', 'Right answer', 'Votes before', 'Votes after'], ...R.flatMap(r => r.q.o.map((o, i) => [r.q.q, o, r.q.a === i ? 'yes' : '', n('before')(r)?.[i] ?? '', n('after')(r)?.[i] ?? '']))])), 'btn line')));
} });
const beginQuiz = async (b, out) => { b.disabled = true; out.textContent = 'Starting…'; try { const L = asked(), of = SETS.find(s => s.of && s.q.every(r => L.some(q => q.id === r)))?.of; await Q.start(P.k.slice(0, 58) + '-quiz', L, of); out.textContent = ''; } catch (x) { out.textContent = SAY[x.message] || SAY.busy; } b.disabled = false; };
$('q-start').onclick = e => beginQuiz(e.target, $('start-out')); $('run-quiz').onclick = e => beginQuiz(e.target, $('run-out'));
/* ready-made sets. What was picked before can be brought back */
function useSet(s) {
  const old = P.L, said = $('sets').querySelector('[role=status]'), fill = L => { P.L = L; changedPoll(); own(); };
  fill(s.q.map(r => ({ r }))); said.replaceChildren(`${s.t} is filled in under “Your poll”. Change anything you like. `, old.length ? btn('Bring back what I had', () => { fill(old); said.replaceChildren('Your earlier questions are back.'); }, 'link') : '');
}

const who = (v, send) => el('div', { class: 'mid' }, el('h2', { text: 'Who is here' }), el('p', { class: 'soft', style: 'margin-bottom:14px', text: 'Everyone in the room can see this list while it is open.' }), v.people.length ? el('ul', { class: 'people' }, v.people.map(p => el('li', {}, el('span', { text: `${p.name}: ${p.did} of ${v.qs.length}${p.on ? '' : ', away'}` }), btn('Remove', () => send({ t: 'remove', i: p.i }), 'link', { 'aria-label': `Remove ${p.name}` })))) : el('p', { text: 'Nobody has joined yet.' }));
// what the class got wrong so far, without the question that is still open, because the list says the right answers
const got1 = (v, open) => { const L = asked(); return missed(v.qs.filter(q => q.id !== open), id => L.find(q => q.id === id)); };
function screen() {
  const v = live.view; if (!v) return; const L = asked(), cur = v.qs[v.n], at = L.findIndex(q => q.id === cur?.id), q = cur && (L[at] || cur), next = L[at + 1], prev = L[at - 1], url = new URL('vote/#' + v.code, HOME), short = url.host.replace(/^www\./, '') + url.pathname.replace(/\/$/, ''), here = v.people.filter(p => p.on).length, now = v.people.filter(p => p.now).length, send = m => { if (!live.sock.send(m)) { live.up = false; screen(); } };
  const ask = q => send({ t: 'ask', id: q.id, q: q.q, s: q.s, o: q.o, a: q.a, e: q.e }), held = document.activeElement?.closest?.('#stage') ? document.activeElement.textContent : null;
  const join = el('div', { class: 'join' }, q && qr(url.href, 'QR code that opens the poll'), el('p', {}, 'Go to ', el('strong', { text: short })), el('b', { text: v.code, 'aria-label': `Code ${v.code.split('').join(' ')}` }), el('p', { class: 'n', text: q ? `${now} of ${Math.max(here, now)} answered` : `${here} here` }));
  const mid = q ? board(q, cur, { hide: live.hide && !cur.show })
    : el('div', { class: 'mid wait' }, qr(url.href, 'QR code that opens the poll'), el('div', {}, el('h2', { text: 'Join on your phone' }), el('p', { text: `Scan the code, or go to ${short} and type ${v.code}.` }), el('p', { class: 'soft', text: 'Choose a nickname. It does not have to be your name.' })));
  const see = q?.slug && q.slug !== 'class' ? q : !q && next?.x ? next : null, got = got1(v, q && (cur.answer || !cur.open) ? null : cur?.id);
  const ctl = el('div', { class: 'ctl' }, prev && btn('Back', () => ask(prev), 'btn line'), next ? btn(q ? 'Next question' : 'Ask the first question', () => ask(next)) : q && el('p', { class: 'soft', text: 'That was the last question.' }),
    q && btn(cur.open ? 'Stop voting' : 'Open voting again', () => send({ t: 'open', on: !cur.open }), 'btn line'), q && !cur.answer && btn(cur.show ? 'Hide results on phones' : live.hide ? 'Show results to all' : 'Show results on phones', () => send({ t: 'show', on: !cur.show }), 'btn line'), cur?.a != null && !cur.answer && btn('Show the right answer', () => send({ t: 'answer', on: true }), 'btn line'), q && btn(live.hide ? 'Show votes as they come' : 'Hide votes while they vote', () => { live.hide = !live.hide; screen(); }, 'btn line'),
    see && el('a', { class: 'btn line', href: caseLink(see), target: '_blank', text: see.c != null ? 'Open the case' : 'Open the simulator' }),
    (got.asked > 0 || live.panel === 'missed') && btn(live.panel === 'missed' ? 'Back to the question' : 'What the class got wrong', () => { live.panel = live.panel === 'missed' ? '' : 'missed'; screen(); }, 'btn line'),
    btn(live.panel === 'people' ? 'Close the list' : 'Who is here', () => { live.panel = live.panel === 'people' ? '' : 'people'; screen(); }, 'btn line gap'), btn('Leave the screen', () => leave(''), 'btn line'), live.panel === 'end' ? btn('Yes, end it and delete the answers', () => send({ t: 'end' })) : btn('End the poll', () => { live.panel = 'end'; screen(); }, 'btn line'));
  const people = live.panel === 'people' ? who(v, send) : live.panel === 'missed' && el('div', { class: 'mid' }, el('h2', { text: 'What the class got wrong' }), missedList(got, { back: id => { const x = L.find(q => q.id === id); if (x) { live.panel = ''; ask(x); } } }));
  const old = widths($('stage')), same = $('stage').dataset.n === String(v.n);
  stage(el('div', {}, !live.up && el('p', { class: 'off', role: 'status', text: 'The connection was lost. Trying again…' }), join), people || mid, ctl); $('stage').dataset.n = v.n;
  if (same) grow(old, mid);
  if (held) [...document.querySelectorAll('#stage button')].find(b => b.textContent === held)?.focus();
}
async function openPolls(run) {
  try { [B, SETS] = await Promise.all([loadBank(), fetch(new URL('teach/sets.json' + new URL(import.meta.url).search, HOME)).then(r => r.json())]); } catch { $('q-found').textContent = 'The questions did not load. Reload the page.'; }
  if (run) { // a prepared poll: only its start page, in this tab only
    guest = true; P.k = run.k; P.t = run.t; P.L = run.L; document.querySelector('.tabs').hidden = true; show('run'); const L = asked();
    $('run-list').replaceChildren(...L.map(q => el('li', {}, el('b', { text: q.q }), el('span', { text: D.sims.find(s => s.slug === q.slug)?.title || (q.slug ? 'From a ready-made set' : 'Your own question') })))); $('run-start').disabled = !L.length; $('run-quiz').disabled = !L.length || L.length > MOST;
    if (L.length < run.L.length) $('run-out').textContent = `${plural(run.L.length - L.length, 'question')} no longer exists on the site and is left out.`; return;
  }
  $('sets').append(el('div', { class: 'row' }, SETS.map(s => btn(s.t, () => useSet(s), 'btn line'))), el('p', { role: 'status', class: 'soft' }));
  bankList(); own(); mine(); resume();
}

/* ---------- start ---------- */
chosen(); tables();
const h = location.hash.slice(1), here = k => { try { return sessionStorage.getItem(k); } catch { return null; } };
/* a private results link: it opens on any computer, and is kept there only if the instructor says so */
if (h.startsWith('see=')) { try { sessionStorage.setItem('neurountangled-see', h); history.replaceState(null, '', '#list'); } catch { /* private window: the link stays in the address */ } }
if (/^(see=|list$)/.test(h)) {
  const t = h === 'list' ? here('neurountangled-see') || '' : h, s = new URLSearchParams(t).get('see') || '', hash = t.replace(/^see=[^&]*&/, ''), over = f => { try { sessionStorage.removeItem('neurountangled-see'); } catch { /* private window */ } f?.(); history.replaceState(null, '', '#results'); location.reload(); };
  if (/^[\w-]{43}$/.test(s) && decode(hash, C).items.length) { see = { s, hash, id: await report.idOf(s) }; const own = LISTS.find(x => x.id === see.id); if (own) { see = null; LISTS.splice(LISTS.indexOf(own), 1); LISTS.unshift(own); } else { document.querySelector('.tabs').hidden = true; $('byhand').hidden = $('tables').hidden = true; const x = see;
    $('guest').append(el('div', { class: 'note' }, el('p', { text: 'You opened a private results link. Nothing from it is kept on this computer after you close the tab. On a shared computer, clear the browser history too.' }), el('div', { class: 'row' }, btn('Keep it in this browser', () => over(() => { LISTS.unshift({ ...x, on: '' }); lists(); }), 'btn line'), btn('Close the results', () => over(), 'link')))); } }
  else $('guest').append(el('p', { role: 'alert', text: 'This results link is damaged. Copy it again.' }));
}
fillLists();
let run = available && (h.startsWith('run=') ? h : h === 'run' ? here('neurountangled-run') : null);
if (h.startsWith('run=')) { try { sessionStorage.setItem('neurountangled-run', h); history.replaceState(null, '', '#run'); } catch { /* private window: the link stays in the address */ } } // the key is not left in the address bar for the room to read
run = run && decodePoll(run);
if (h.startsWith('result=')) { $('byhand').open = true; const [n] = addResults(location.hash); history.replaceState(null, '', '#results'); show('results'); $('added').textContent = n ? 'Added to the table below.' : 'This link is damaged. Ask for the message again.'; }
else if (h.startsWith('run') && !run) { show(available ? 'poll' : 'assign'); $('start-out').textContent = 'That presenter link is damaged. Copy it again from the page where you made the poll.'; }
else if (!run) show(/^(see=|list$)/.test(h) ? 'results' : TABS.includes(h) ? h : 'lectures');
if (R.length) $('byhand').open = true;
if (h.startsWith('path=')) { const p = D.paths.find(p => p.id === h.slice(5)); history.replaceState(null, '', '#assign'); if (p) usePath(p); }
if (available) openPolls(run);
// a link to another part of this page, opened while the page is already open
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (TABS.includes(t) && !see && !guest) { show(t); if (t === 'results') refresh(); } else if (/^(run|see|result|path)=/.test(t)) location.reload(); });
