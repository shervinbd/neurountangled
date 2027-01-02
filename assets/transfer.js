/* Moves saved progress to another device, without a server. Everything travels inside a link, after the #, and browsers do not send that part to a website.
   The link is shown as one or more QR codes, or copied. The other device adds what it does not have yet and never loses anything of its own.
   A code is "length.data": data is compressed JSON in base64url, and the length shows when a part of it got lost on the way.
   { v: 1, n: [this code, how many], p: progress, k: skills, o: what single simulators saved, w: opened last, r: daily review, s: saved for later, b: { g: earned badges, l: the tries that count for the next ones } }. Times are minutes since 2026. */
const B = await import(new URL('badges.js' + new URL(import.meta.url).search, import.meta.url));
const START = Date.UTC(2026, 0, 1), min = t => Math.max(0, Math.floor((t - START) / 6e4)), ms = m => START + m * 6e4, PROGRESS = 'neurountangled-progress', VISITS = 'neurountangled-visits', REVIEW = 'neurountangled-review', SAVED = 'neurountangled-saved';
const isNum = v => typeof v === 'number' && Number.isFinite(v), isTime = v => Number.isInteger(v) && v >= 0 && v < 5e7, text = re => v => typeof v === 'string' && re.test(v), list = (f, n = 40) => v => Array.isArray(v) && v.length <= n && v.every(f);
const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), isId = k => /^[\w!][\w .:/+-]{0,79}$/.test(k) && !(k in {});
// what a link brings in is checked piece by piece, because anyone can write a link and some simulators put saved text on the page
const only = (o, f) => isObj(o) ? Object.fromEntries(Object.entries(o).filter(([k, v]) => isId(k) && f(v))) : {};

const isSaved = k => /^[a-z0-9-]{1,40}(\/(open|go)\/[\w .:+-]{1,120})?$/.test(k) && !(k in {}); // the keys of assets/saved.js

const isTry = k => typeof k === 'string' && k.length < 125 && !(k in {}) && B.BADGES.some(b => b.sims.some(x => k.startsWith(x + '/') && isId(k.slice(x.length + 1)))); // the keys of assets/badges.js

/* What a simulator keeps for itself, such as the marks on its own list of cases: storage key: [simulator, what a value may be].
   Left out on purpose: sound and display choices, the learner's name, joined assignments, and what an instructor made. */
const nums = isNum, seen = v => v === 1;
export const STORES = {
  'young-stroke': ['young-and-pregnancy', nums], 'doppler-1': ['doppler', nums], 'dual-energy-ct-done': ['dual-energy-ct', nums], 'aphasia-practice': ['aphasia', nums], 'beyond-stenosis-scores': ['beyond-stenosis', nums],
  'secondary-prevention-clinic': ['prevention-clinic', list(isNum, 3)], 'sah-course-1': ['subarachnoid-hemorrhage', text(/^\d+ of \d+ steps$/)], 'vision-loss': ['vision-loss', nums], 'stroke-ct-scores-4': ['stroke-ct', text(/^[\d.]+\/\d+$/)],
  'ich-first-day-done': ['ich-first-day', nums], 'code-stroke-1': ['code-stroke', text(/^(unsafe|\d+ of \d+)$/)], 'code-stroke-1-times': ['code-stroke', nums], 'ct-perfusion-scores-1': ['ct-perfusion', nums], 'hemorrhage-ct-done': ['hemorrhage-ct', text(/^[\d.]+\/\d+(, danger missed)?$/)],
  'mimic-done': ['stroke-or-mimic', nums], 'tia-done': ['tia', nums], 'trials-lab-answers': ['clinical-trials', nums], 'small-vessel-scores-2': ['small-vessel', nums], 'stroke-mri-scores-1': ['stroke-mri', nums], 'stroke-mri-lessons-3': ['stroke-mri', seen],
  'endocarditis-scores': ['endocarditis', nums], 'endocarditis-lessons': ['endocarditis', seen], 'heart-brain-scores': ['heart-brain', nums], 'heart-brain-lessons': ['heart-brain', seen], 'stroke-cause-scores-2': ['stroke-cause', nums], 'stroke-cause-lessons-3': ['stroke-cause', seen],
  'clot-chase-stars': ['clot-chase', nums], 'spot-the-error-scores': ['spot-the-error', nums],
  'cvgl-ans-2026-12e': ['genetics', list(list(Number.isInteger, 9))]
};
/* the ones with a shape of their own: [simulator, to { id: value }, back to what is saved] */
const flat = o => Object.fromEntries(['name', 'find', 'grade'].flatMap(g => Object.entries(isObj(o[g]) ? o[g] : {}).map(([k, v]) => [`${g}-${k}`, v])));
const ODD = {
  'thrombectomy-sim-1': ['thrombectomy', flat, (o, old) => { const S = { ...old }; for (const g of ['name', 'find', 'grade']) S[g] = {}; for (const [k, v] of Object.entries(o)) { const [, g, id] = k.match(/^(name|find|grade)-(.+)$/) || []; if (g) S[g][id] = v; } return S; }, v => isNum(v) || v === 'unsure'],
  // the notes of an examination are text with markup, so only finished patients travel, without their notes
  'coma-exam-v2': ['coma-exam', o => Object.fromEntries(Object.entries(o).filter(([, x]) => x?.answer).map(([k, x]) => [k, { answer: x.answer, ...(x.safe && { safe: x.safe }), ...(x.score && { score: x.score }) }])), (o, old) => ({ ...old, ...Object.fromEntries(Object.entries(o).map(([k, x]) => [k, x.notes ? x : { notes: {}, ...x }])) }),
    x => isObj(x) && text(/^[\w+-]{1,60}$/)(x.answer) && [x.safe, x.score].every(y => y === undefined || isNum(y) || list(isNum)(y) || isObj(y) && Object.entries(y).every(([k, v]) => isId(k) && isNum(v)))],
  'nihss-seen': ['nihss', o => Object.fromEntries((Array.isArray(o) ? o : []).map(i => [i, 1])), o => Object.keys(o), seen],
  // a case that is still open stays where it was started
  'one-patient-1': ['one-patient', o => isNum(o.best) ? { best: o.best } : {}, (o, old) => ({ ...old, ...o }), isNum]
};
const shape = k => Object.hasOwn(ODD, k) ? ODD[k] : Object.hasOwn(STORES, k) ? [STORES[k][0], o => o, o => o, STORES[k][1]] : null;
export const KEYS = [...Object.keys(STORES), ...Object.keys(ODD)], simOf = k => shape(k)[0];
const get = (s, k) => { try { return JSON.parse(s.getItem(k)) || {}; } catch { return {}; } };
const some = o => Object.keys(o).length > 0;

/* ---------- pack ---------- */
/* small pieces that each make sense alone, so that they can be spread over several QR codes */
export function collect(s) {
  const P = get(s, PROGRESS), out = [], own = {};
  for (const k of KEYS) { const [sim, to, , ok] = shape(k), o = only(to(get(s, k)), ok); if (some(o)) (own[sim] ||= {})[k] = o; }
  for (const sim of new Set([...Object.keys(isObj(P.sims) ? P.sims : {}), ...Object.keys(own)])) {
    const x = P.sims?.[sim], it = Object.entries(x?.items || {}).filter(([, v]) => Array.isArray(v)), u = {};
    if (it.length && isId(sim)) { const last = min(x.last || Math.max(...it.map(([, v]) => v[1] || 0))); u.p = { [sim]: [last, Object.fromEntries(it.map(([i, [v, t]]) => [i, [v == null ? null : Math.round(v * 100), last - min(t || 0)]]))] }; }
    if (own[sim]) u.o = own[sim]; if (some(u)) out.push(u);
  }
  for (const [k, L] of Object.entries(isObj(P.skills) ? P.skills : {})) { const o = Object.fromEntries(Object.entries(L).map(([i, [ok, t, to]]) => [i, ok ? [1, min(t)] : [0, min(t), to || []]])); if (some(o)) out.push({ k: { [k]: o } }); }
  const V = Object.entries(get(s, VISITS)).filter(([, t]) => isNum(t)).map(([k, t]) => [k, min(t)]); if (V.length) out.push({ w: Object.fromEntries(V) });
  const R = get(s, REVIEW), q = Object.entries(isObj(R.q) ? R.q : {}).map(([k, [a, due, t]]) => [k, [a, due, min(t)]]);
  for (let i = 0; i < q.length; i += 30) out.push({ r: { q: Object.fromEntries(q.slice(i, i + 30)) } });
  if (isObj(R.today)) out.push({ r: { today: { ...R.today, at: min(R.today.at || 0) } } });
  const K = Object.entries(get(s, SAVED)).filter(([k, t]) => isSaved(k) && isNum(t)).map(([k, t]) => [k, min(t)]); for (let i = 0; i < K.length; i += 20) out.push({ s: Object.fromEntries(K.slice(i, i + 20)) });
  const J = B.carry(s), g = Object.entries(J.got).filter(([, t]) => isNum(t)).map(([k, t]) => [k, min(t)]); if (g.length) out.push({ b: { g: Object.fromEntries(g) } });
  for (let i = 0; i < J.log.length; i += 20) out.push({ b: { l: J.log.slice(i, i + 20).map(([k, t, ok]) => [k, min(t), ok ? 1 : 0]) } });
  return out;
}
const join = L => { const o = { v: 1 }; for (const u of L) for (const [k, v] of Object.entries(u)) { o[k] ||= {}; if (k === 'r') { if (v.q) o.r.q = { ...o.r.q, ...v.q }; if (v.today) o.r.today = v.today; } else if (k === 'b') { if (v.g) o.b.g = v.g; if (v.l) o.b.l = [...o.b.l || [], ...v.l]; } else Object.assign(o[k], v); } return o; };
const through = async (b, T) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer());
export async function encode(o) {
  const a = await through(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')); let t = ''; for (const c of a) t += String.fromCharCode(c);
  t = btoa(t).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return `${t.length.toString(36)}.${t}`;
}
export const whole = s => encode({ ...join(collect(s)), n: [1, 1] });
/* the same, in as many codes as it takes to keep each one easy to scan */
export async function pieces(s, max) {
  const L = collect(s).map(u => [u, JSON.stringify(u).length]).sort((a, b) => b[1] - a[1]);
  for (let n = 1; ; n++) {
    const bins = Array.from({ length: n }, () => ({ u: [], size: 0 })); for (const [u, z] of L) { const b = bins.reduce((a, b) => b.size < a.size ? b : a); b.u.push(u); b.size += z; }
    const c = await Promise.all(bins.map((b, i) => encode({ ...join(b.u), n: [i + 1, n] }))); if (n >= L.length || c.every(x => x.length <= max)) return c;
  }
}

/* ---------- unpack ---------- */
/* takes a whole link, a bare code, or a message with the link in it */
export async function decode(t) {
  t = t.replace(/\s+/g, ''); const at = t.lastIndexOf('#add='), m = t.slice(at < 0 ? 0 : at + 5).match(/^([0-9a-z]{1,4})\.([\w-]+)/); if (!m) throw new Error('none');
  const n = parseInt(m[1], 36); if (m[2].length < n) throw new Error('short'); if (n > 2e5) throw new Error('none');
  let o; try { o = JSON.parse(new TextDecoder().decode(await through(Uint8Array.from(atob(m[2].slice(0, n).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')))); } catch { throw new Error('none'); }
  if (!isObj(o)) throw new Error('none'); if (o.v !== 1) throw new Error('newer'); return o;
}

/* ---------- add ---------- */
/* What the storage would hold with the code added: { save: { key: value }, cases, sims, fresh, better }. Nothing is written yet. */
export function merge(o, s) {
  const save = {}, P = get(s, PROGRESS), up = {}; let cases = 0, sims = 0, fresh = 0, better = 0, now = min(Date.now()) + 1440; P.sims = isObj(P.sims) ? P.sims : {};
  const good = t => isTime(t) && t <= now; // a time in the future would win over everything done later
  for (const [sim, x] of Object.entries(isObj(o.p) ? o.p : {})) {
    if (!isId(sim) || !Array.isArray(x) || !good(x[0])) continue; const it = Object.entries(only(x[1], v => Array.isArray(v) && (v[0] === null || isNum(v[0]) && v[0] >= 0 && v[0] <= 100) && isTime(v[1]))); if (!it.length) continue; sims++; cases += it.length;
    const me = P.sims[sim] ||= { items: {} }; me.items ||= {}; up[sim] = new Set();
    for (const [id, [v, ago]] of it) { const old = me.items[id], w = v === null ? null : v / 100; if (old && (w === null || old[0] != null && old[0] >= w)) continue; old ? better++ : fresh++; up[sim].add(id); me.items[id] = [w, ms(Math.max(0, x[0] - ago))]; }
    if (up[sim].size) me.last = Math.max(me.last || 0, ms(x[0]));
  }
  for (const [k, L] of Object.entries(isObj(o.k) ? o.k : {})) if (isId(k)) for (const [id, x] of Object.entries(only(L, v => Array.isArray(v) && (v[0] === 0 || v[0] === 1) && good(v[1]) && (v[0] || list(isId)(v[2] || []))))) {
    const old = P.skills?.[k]?.[id]; if (!old || min(old[1]) < x[1]) ((P.skills ||= {})[k] ||= {})[id] = x[0] ? [1, ms(x[1])] : [0, ms(x[1]), x[2] || []];
  }
  if (some(P.sims) || P.skills) save[PROGRESS] = P;
  // a simulator's own marks: what is missing here is added, and where both have one, the better score decides
  for (const [k, x] of Object.entries(isObj(o.o) ? o.o : {})) {
    const S = shape(k); if (!S) continue; const [sim, to, back, ok] = S, old = get(s, k), mine = to(old), add = Object.entries(only(x, ok)).filter(([id, v]) => !Object.hasOwn(mine, id) || (k === 'one-patient-1' ? v > mine[id] : up[sim]?.has(id) || /^[u!]/.test(id) && up[sim]?.has(id.slice(1))));
    if (add.length) save[k] = back({ ...(k === 'coma-exam-v2' ? old : mine), ...Object.fromEntries(add) }, old);
  }
  const V = get(s, VISITS), w = Object.entries(only(o.w, good)).filter(([k, t]) => !(min(V[k] || 0) >= t)); if (w.length) save[VISITS] = Object.fromEntries(Object.entries({ ...V, ...Object.fromEntries(w.map(([k, t]) => [k, ms(t)])) }).sort((a, b) => b[1] - a[1]).slice(0, 12));
  if (isObj(o.r)) {
    const R = get(s, REVIEW), isDay = text(/^(\d{4}-\d\d-\d\d)?$/), q = Object.entries(only(o.r.q, v => Array.isArray(v) && Number.isInteger(v[0]) && v[0] >= 0 && v[0] <= 9 && isDay(v[1]) && good(v[2]))).filter(([k, v]) => !(min(R.q?.[k]?.[2] || 0) >= v[2]));
    const d = o.r.today, day = isObj(d) && d.d && isDay(d.d) && good(d.at) && list(isId, 20)(d.ids) && list(v => v === null || Number.isInteger(v), 20)(d.a) && (!R.today || d.d > R.today.d || d.d === R.today.d && d.at > min(R.today.at || 0));
    if (q.length || day) save[REVIEW] = { v: 1, ...R, q: { ...R.q, ...Object.fromEntries(q.map(([k, v]) => [k, [v[0], v[1], ms(v[2])]])) }, ...(day && { today: { d: d.d, at: ms(d.at), ids: d.ids, a: d.a, ...(typeof d.t === 'string' && /^[a-z]{1,20}$/.test(d.t) && { t: d.t }) } }) };
  }
  // the saved list: what is missing here is added, up to the 300 that saved.js allows
  const K = get(s, SAVED), more = Object.entries(isObj(o.s) ? o.s : {}).filter(([k, t]) => isSaved(k) && good(t) && !Object.hasOwn(K, k)).slice(0, Math.max(0, 300 - Object.keys(K).length)); if (more.length) save[SAVED] = { ...K, ...Object.fromEntries(more.map(([k, t]) => [k, ms(t)])) };
  // badges: the tries of both devices in the order they happened, and every badge that either one earned
  if (isObj(o.b)) {
    const I = { got: Object.fromEntries(Object.entries(only(o.b.g, good)).map(([k, t]) => [k, ms(t)])), log: (Array.isArray(o.b.l) ? o.b.l : []).filter(x => Array.isArray(x) && x.length === 3 && isTry(x[0]) && good(x[1]) && (x[2] === 0 || x[2] === 1)).slice(0, 500).map(([k, t, ok]) => [k, ms(t), ok]) };
    if (I.log.length || some(I.got)) { const N = B.blend(B.read(s), I); if (N.log.length || some(N.got)) save[B.KEY] = N; }
  }
  for (const k of Object.keys(save)) if (JSON.stringify(save[k]) === JSON.stringify(get(s, k))) delete save[k];
  return { save, cases, sims, fresh, better };
}

/* ---------- the page My progress ---------- */
if (globalThis.document?.getElementById('move')) {
  const $ = i => document.getElementById(i), box = $('move'), top = $('arrive'), NOTE = 'neurountangled-added', LINK = location.href.replace(/[?#].*$/, '') + '#add=';
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? e.textContent = v : a.startsWith('on') ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; };
  const btn = (t, f, c = '') => el('button', { type: 'button', class: 'btn ' + c, text: t, onclick: f }), many = (n, a, b) => `${n.toLocaleString('en-US')} ${n === 1 ? a : b}`, row = (...k) => el('div', { class: 'row' }, ...k);
  const head = t => el('h3', { text: t, tabindex: '-1' }), put = (host, ...k) => { host.replaceChildren(...k.filter(Boolean)); host.hidden = false; host.querySelector('h3')?.focus({ preventScroll: true }); };
  let store; try { store = localStorage; store.getItem(PROGRESS); } catch { store = null; }
  const works = store && globalThis.CompressionStream && globalThis.DecompressionStream;
  const WHY = { none: 'This is not a progress link. Copy the whole link again.', short: 'A part of this link is missing. Copy the whole link again.', newer: 'This link comes from a newer version of the site. Reload this page, then try again.' };

  function menu() { put(box, row(collect(store).length ? btn('Send from this device', send, 'main') : null, btn('I have a link', paste)), collect(store).length ? null : el('p', { class: 'fine', text: 'There is nothing to send from this device yet.' })); }
  async function send() {
    const { default: qrcode } = await import('../lib/qrcode.mjs'), [all, codes] = await Promise.all([whole(store), pieces(store, 650)]), pic = el('div', { class: 'qr', role: 'img' }), nr = el('p', { class: 'nr', role: 'status' }), said = el('p', { role: 'status', class: 'fine' }); let i = 0;
    const back = btn('Previous code', () => show(i - 1)), next = btn('Next code', () => show(i + 1), 'main');
    const show = k => { i = k; const q = qrcode(0, 'L'); q.addData(LINK + codes[i]); q.make(); pic.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); pic.setAttribute('aria-label', `QR code ${i + 1} of ${codes.length} with your progress`); nr.textContent = codes.length > 1 ? `Code ${i + 1} of ${codes.length}` : ''; back.disabled = !i; next.disabled = i === codes.length - 1; };
    show(0);
    const copy = btn('Copy the link', async () => { try { await navigator.clipboard.writeText(LINK + all); said.textContent = 'Copied. Open it on the other device.'; } catch { const a = el('textarea', { rows: 4, readonly: '', 'aria-label': 'Your link' }); a.value = LINK + all; said.replaceChildren('Copy this link: ', a); a.select(); } }, 'main');
    const share = navigator.share && btn('Share the link', () => navigator.share({ title: 'My Neurountangled progress', url: LINK + all }).catch(() => { /* closed without sharing */ }));
    const long = codes.length > 3; // then the link is quicker, so it comes first
    const scan = el('div', {}, head(long ? 'Or scan it with the other device' : 'Scan it with the other device'), el('p', { text: codes.length > 1 ? `Your progress needs ${codes.length} codes. Scan one with the camera of your phone or tablet, open it and add it. Then come back here for the next one. The order does not matter.` : 'Point the camera of your phone or tablet at this code and open the link.' }), pic, codes.length > 1 ? nr : null, codes.length > 1 ? row(back, next) : null), mail = el('div', {}, el('h3', { text: long ? 'Send yourself a link' : 'Or send yourself a link', tabindex: '-1' }), el('p', { text: 'Use email, a message or a note. It holds everything in one piece, and works for a computer too.' }), row(copy, share || null), said,
        el('p', { class: 'fine', text: 'The link is a copy of your progress as it is now. Anyone who has it can see what you finished, how you scored, your badges and what you saved. When you have done more, make a new one.' }),
      el('p', { class: 'fine', text: 'If you put Neurountangled on the Home Screen of an iPhone or iPad, copy the link, open Neurountangled from there, and paste it under My progress, “I have a link”. Safari and the Home Screen keep separate progress.' }));
    put(box, el('div', { class: 'ways' }, ...(long ? [mail, scan] : [scan, mail])), row(btn('Close', menu)));
  }
  function paste() {
    const t = el('textarea', { id: 'code', rows: 4, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' }), err = el('p', { role: 'alert' });
    put(box, el('label', { for: 'code', text: 'Paste the link from your other device' }), t, err, row(btn('Continue', () => check(t.value, box, () => { menu(); box.querySelector('.btn').focus(); }, m => { err.textContent = m; t.focus(); }), 'main'), btn('Cancel', menu))); t.focus();
  }
  async function check(text, host, close, bad) {
    let o, m; try { o = await decode(text); m = merge(o, store); } catch (e) { return bad(WHY[e.message] || WHY.none); }
    const [i, n] = list(Number.isInteger, 2)(o.n) && o.n.length === 2 ? o.n : [1, 1], part = n > 1 ? ` This is code ${i} of ${n}.` : '', has = m.cases ? `${many(m.cases, 'finished case', 'finished cases')} in ${many(m.sims, 'simulator', 'simulators')}` : 'saved places, lessons, review questions or practice notes';
    if (!some(m.save)) return put(host, head('This device already has it all'), el('p', { text: `The link holds ${has}. Nothing in it is new here.${part}` }), row(btn('Close', close)));
    const news = [m.fresh && `${many(m.fresh, 'case is', 'cases are')} new here`, m.better && `${many(m.better, 'case has', 'cases have')} a better score`].filter(Boolean).join(', and ');
    put(host, head('Add this progress to this device?'), el('p', { text: `The link holds ${has}. ${news ? news + '. ' : m.cases ? 'The cases are already here, but some badges, saved places, lessons, review questions or practice notes are new. ' : ''}Nothing you did on this device is removed.${part}` }), row(btn('Add it', () => {
      const old = {}; try { m = merge(o, store); for (const [k, v] of Object.entries(m.save)) { old[k] = store.getItem(k); store.setItem(k, JSON.stringify(v)); } } catch { for (const [k, v] of Object.entries(old)) try { v === null ? store.removeItem(k) : store.setItem(k, v); } catch { /* nothing more to do */ } return put(host, head('It could not be saved'), el('p', { text: 'This browser has no space left for this site, or does not allow saving. Your progress here is unchanged.' }), row(btn('Close', close))); }
      try { sessionStorage.setItem(NOTE, JSON.stringify([m.fresh, m.better, i, n])); } catch { /* the page then shows it without a message */ } scrollTo(0, 0); location.reload();
    }, 'main'), btn('Do not add it', close)));
  }
  const hide = () => { top.hidden = true; top.replaceChildren(); };
  function arrive() {
    if (!location.hash.startsWith('#add=')) return; const t = location.hash; history.replaceState(null, '', location.pathname + location.search); // not left in the address bar
    const bad = m => { put(top, head('This link did not work'), el('p', { text: m }), row(btn('Close', hide))); }; scrollTo(0, 0);
    works ? check(t, top, hide, bad) : bad('This browser is too old for it, or does not allow saving. Try a newer browser, outside a private window.');
  }
  if (works) menu(); else put(box, el('p', { text: 'This browser is too old for this, or does not allow saving. Try a newer browser, outside a private window.' }));
  try { const [f, b, i, n] = JSON.parse(sessionStorage.getItem(NOTE)); sessionStorage.removeItem(NOTE); const what = [f && many(f, 'new case', 'new cases'), b && many(b, 'better score', 'better scores')].filter(Boolean).join(' and ');
    put(top, head('Added to this device'), el('p', { text: `${what ? what[0].toUpperCase() + what.slice(1) + '. ' : ''}${n > 1 ? `That was code ${i} of ${n}. Scan the others too, if you have not yet.` : 'You can continue here.'}` }), row(btn('Close', hide))); } catch { /* nothing was added just now */ }
  arrive(); addEventListener('hashchange', arrive);
}
