import { CASES, VERDICTS, QUESTIONS } from './cases.js?v=20261227src';
import { LESSONS } from './lessons.js?v=20261227src';
import { CREDITS, REFS, RHYTHM_CREDIT } from './sources.js?v=20261227src';
import { CLIPS, RHYTHM } from './media.js?v=20261227src';
import { DRAW, drawClip, drawHeart, beats } from './draw.js?v=20261227src';
import { MAX, FULL, gradeVerdict, inside, holds, total, clock } from './logic.js?v=20261227src';
const $ = i => document.getElementById(i), KEY = 'heart-brain-scores', SEEN = 'heart-brain-lessons', PER = 48;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null)); return e; };
const btn = (t, f, cls = '') => el('button', { type: 'button', textContent: t, onclick: f, className: cls });
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const press = (box, v) => { for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === v); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = () => innerWidth < 900;
/* The clip each published case came from. Two cases share one person. */
const FROM = { 9271426: ['la-thrombus', 'la-thrombus-2', 'mech-ok-mitral'], 8530822: ['lv-thrombus', 'lv-contrast'], 13712475: ['laa-clear', 'bubble-none', 'lambl', 'lambl-3d', 'arch', 'arch-3d'], 3053217: ['laa-thrombus', 'nbte-cancer'], 13007523: ['bubble-pfo'], 13389262: ['bubble-lung'], 12441429: ['transit'], 2850880: ['asa', 'asa-2'], 5423006: ['veg-bio'], 13007521: ['nbte', 'nbte-tte', 'mech-clot', 'mech-clot-3d'], 11733998: ['fibro', 'fibro-2'], 12441437: ['mech-stuck', 'mech-freed'], 12861624: ['mech-ok', 'mech-ok-tee'], 12441402: ['bio-clot'] };
const origin = clip => CREDITS[Object.keys(FROM).find(k => FROM[k].includes(clip))];
let done = get(KEY, {}), seen = get(SEEN, {});
const S = { mode: 'learn', lesson: 0, view: 0, c: null, r: {}, tapping: false, at: {}, art: true };

/* ---------- clips: sheets of 48 frames, six in a row ---------- */
const sheets = {};
const sheet = (n, i) => sheets[`${n}-${i}`] ||= fetch(`clips/${n}-${i}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(e => { delete sheets[`${n}-${i}`]; throw e; });
const credit = c => el('p', { className: 'credit' }, `Clip: ${c[0]}. ${c[2]}. `, el('a', { href: `https://doi.org/${c[3]}`, textContent: 'Article', target: '_blank', rel: 'noopener' }), ', ', el('a', { href: c[4][1], textContent: c[4][0], target: '_blank', rel: 'noopener' }), '. Cropped and resized.');
/* the drawing sits beside the real picture and can be hidden to make that picture larger */
const pair = (real, art) => el('div', { className: 'pair' + (art ? '' : ' one') }, el('div', {}, real), art ? el('div', {}, art) : null);
const artBox = (cv, ratio) => el('div', { className: 'screen', 'data-img': 'sim', 'data-img-text': 'Drawing', style: `max-width:min(100%,calc(66vh*${ratio.toFixed(3)}))` }, cv);
const artBtn = () => btn(S.art ? 'Hide drawing' : 'Show drawing', () => { S.art = !S.art; viewer(); });
/* first frames that are blank in the source */
const FIRST = { 'mech-ok': 1 };
function clip(name, { onTap, marks, art } = {}) {
  const [w, h, n, fps] = CLIPS[name], cv = el('canvas', { width: w, height: h, tabIndex: 0, role: 'img', 'aria-label': onTap ? 'Heart clip. Tap the finding, or move the marker with the arrow keys and press Enter.' : 'Heart clip' }), g = cv.getContext('2d');
  const wait = el('p', { className: 'wait', role: 'status', textContent: 'Loading the clip' }), box = el('div', { className: 'screen', 'data-img': 'real', 'data-img-text': 'Real clip', style: `max-width:min(100%,calc(66vh*${(w / h).toFixed(3)}))` }, cv, wait);
  const go = btn('Pause', () => { on = !on; name2(); if (on) run(); }), pos = el('input', { type: 'range', min: 0, max: n - 1, value: 0, 'aria-label': 'Frame of the clip' }), pace = btn('Slow', () => { half = !half; pace.setAttribute('aria-pressed', half); });
  const start = FIRST[name] || 0, pic = art && S.art ? el('canvas', { role: 'img', 'aria-label': `Drawing of the clip. ${DRAW[name][0]}`, style: `aspect-ratio:${w}/${h}` }) : null; pos.min = start;
  let on = !calm, half = false, at = start, last = 0, im = [], cur = null; pace.setAttribute('aria-pressed', false); const name2 = () => { go.textContent = on ? 'Pause' : 'Play'; };
  const show = () => {
    if (pic) drawClip(pic, name, at, w / h); const i = at | 0, s = im[i / PER | 0], k = i % PER; if (s) g.drawImage(s, k % 6 * w, (k / 6 | 0) * h, w, h, 0, 0, w, h); pos.value = i;
    if (marks?.length) { g.lineWidth = 2.5; for (const m of marks) { g.strokeStyle = m.c; g.setLineDash(m.dash || []); g.beginPath(); g.ellipse(m.p[0] * w, m.p[1] * h, m.p[2] * w, m.p[3] * h, 0, 0, 7); g.stroke(); } g.setLineDash([]); }
    if (cur) { g.strokeStyle = '#ffb36b'; g.lineWidth = 2; g.beginPath(); g.moveTo(cur[0] * w - 12, cur[1] * h); g.lineTo(cur[0] * w + 12, cur[1] * h); g.moveTo(cur[0] * w, cur[1] * h - 12); g.lineTo(cur[0] * w, cur[1] * h + 12); g.stroke(); }
  };
  const step = t => { if (!cv.isConnected || !on) return; at = (at + Math.min(t - last, 200) / 1000 * fps * (half ? .4 : 1)) % n; if (at < start) at = start; last = t; show(); requestAnimationFrame(step); }, run = () => { last = performance.now(); requestAnimationFrame(step); };
  pos.oninput = () => { on = false; name2(); at = +pos.value; show(); }; name2();
  if (onTap) {
    box.classList.add('aim'); cv.onclick = e => { const b = cv.getBoundingClientRect(); onTap((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height); };
    cv.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { e.preventDefault(); cur ||= [.5, .5]; cur = cur.map((v, i) => Math.max(0, Math.min(1, v + d[i] * .03))); show(); } else if (e.key === 'Enter' && cur) { e.preventDefault(); onTap(...cur); } };
  }
  Promise.all(Array.from({ length: Math.ceil(n / PER) }, (_, i) => sheet(name, i))).then(a => { im = a; wait.remove(); show(); if (on) run(); }).catch(() => { wait.textContent = 'The clip did not load. Check the connection and open this page again.'; });
  if (pic) { new ResizeObserver(() => pic.isConnected && show()).observe(pic); document.fonts?.ready.then(show); }
  return el('div', {}, pair(box, pic && artBox(pic, w / h)), el('div', { className: 'play' }, go, pos, pace, art ? artBtn() : null), pic ? el('p', { className: 'cap art' }, el('b', { textContent: 'Drawing: ' }), DRAW[name][0]) : null, credit(origin(name)));
}

/* ---------- 24-hour recordings ---------- */
const bins = {}, bin = r => bins[r] ||= fetch(`rhythm/${r}.bin`).then(x => { if (!x.ok) throw Error(x.status); return x.arrayBuffer(); }).then(b => new Int8Array(b)).catch(e => { delete bins[r]; throw e; });
const sharp = (cv, w, h) => { const d = Math.min(3, devicePixelRatio || 1); cv.width = w * d; cv.height = h * d; cv.style.height = h + 'px'; const g = cv.getContext('2d'); g.scale(d, d); g.font = '500 13px "Figtree",sans-serif'; return g; };
/* one 10-second strip on ECG paper: a big square is 0.2 s wide and 0.5 mV high. Narrow screens get two rows of 5 seconds. */
function strip(cv, data, i) {
  const w = Math.max(280, cv.parentElement?.clientWidth || 700), rows = w < 560 ? 2 : 1, sec = 10 / rows, px = w / sec, big = px * .2, mv = Math.max(big * 2, rows === 1 ? 62 : 46), rh = Math.round(mv * 2.6), H = rh * rows, g = sharp(cv, w, H);
  g.fillStyle = '#161617'; g.fillRect(0, 0, w, H); g.lineWidth = 1;
  const y = data.subarray(i * 1280, i * 1280 + 1280), top = [...y].map(Math.abs).sort((a, b) => a - b)[1270] * .02, gain = Math.min(2.4, Math.max(1, 1 / Math.max(.2, top)));
  for (let r = 0; r < rows; r++) {
    g.strokeStyle = '#3d2a30'; g.beginPath(); for (let x = 0; x <= w; x += big) { g.moveTo(x, r * rh); g.lineTo(x, r * rh + rh); } for (let v = 0; v <= rh; v += mv / 2) { g.moveTo(0, r * rh + v); g.lineTo(w, r * rh + v); } g.stroke();
    const n = 1280 / rows; g.strokeStyle = '#f0f0f1'; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < n; k++) { const Y = Math.max(r * rh + 2, Math.min(r * rh + rh - 2, r * rh + rh * .58 - y[r * n + k] * .02 * mv * gain)); k ? g.lineTo(k / 128 * px, Y) : g.moveTo(0, Y); } g.stroke(); g.lineWidth = 1;
  }
}
function trend(cv, R, i, truth) {
  const w = Math.max(280, cv.parentElement?.clientWidth || 700), H = 130, L = 34, g = sharp(cv, w, H), X = s => L + s / R.sec * (w - L - 4), Y = v => 108 - Math.min(180, v) / 180 * 100;
  g.fillStyle = '#161617'; g.fillRect(0, 0, w, H);
  if (truth) { g.fillStyle = '#b8652a66'; for (const [a, b] of R.af) g.fillRect(X(a), 6, Math.max(2, X(b) - X(a)), 102); }
  g.fillStyle = '#b9b9be'; g.strokeStyle = '#39393d'; g.beginPath(); for (const v of [50, 100, 150]) { g.fillText(v, 4, Y(v) + 4); g.moveTo(L, Y(v)); g.lineTo(w, Y(v)); } g.stroke();
  for (let q = 0; q <= 24; q += w < 500 ? 6 : 3) if (q * 3600 < R.sec + 900) { const t = `${q} h`; g.fillText(t, Math.min(w - g.measureText(t).width - 2, X(q * 3600) - 6), 125); }
  g.strokeStyle = '#5fd6a6'; g.beginPath(); R.trend.forEach(([a, , c], k) => { if (c) { g.moveTo(X(k * 60), Y(a)); g.lineTo(X(k * 60), Y(c) - .5); } }); g.globalAlpha = .65; g.stroke(); g.globalAlpha = 1;
  g.fillStyle = '#fff'; R.trend.forEach(([, b], k) => { if (b) g.fillRect(X(k * 60) - .5, Y(b) - .5, 1.2, 1.2); });
  g.fillStyle = '#ffb36b'; for (const k of R.flag) { const x = X(R.at[k]); g.beginPath(); g.moveTo(x - 5, 0); g.lineTo(x + 5, 0); g.lineTo(x, 8); g.fill(); }
  g.strokeStyle = '#ffb36b'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(R.at[i] + 5), 4); g.lineTo(X(R.at[i] + 5), 108); g.stroke(); g.lineWidth = 1;
}
const kinfo = () => el('p', { className: 'credit' }, `Recording: ${RHYTHM_CREDIT[0]}. ${RHYTHM_CREDIT[1]}, ${RHYTHM_CREDIT[2]}. `, el('a', { href: `https://doi.org/${RHYTHM_CREDIT[3]}`, textContent: 'Database', target: '_blank', rel: 'noopener' }), ', ', el('a', { href: RHYTHM_CREDIT[4][1], textContent: RHYTHM_CREDIT[4][0], target: '_blank', rel: 'noopener' }), '. Cut into strips and filtered.');
/* What the drawing shows outside AF, from the beat labels of the database. */
const rhythmText = (early, uneven) => { const n = k => early.filter(e => e[1] === k).length, a = n('A'), v = n('V'), many = (x, w) => x ? `${x} early beat${x > 1 ? 's' : ''} from the ${w}` : null; return a + v ? `No AF at this moment. Sinus rhythm with ${[many(a, 'atria'), many(v, 'ventricles')].filter(Boolean).join(' and ')} on this strip.` : uneven ? 'No AF at this moment. Sinus rhythm with uneven spacing.' : 'No AF at this moment. Sinus rhythm with fairly even spacing.'; };
/* A heart that beats with the strip on screen. The line on the strip shows the moment. */
function heart(id) {
  const cv = el('canvas', { role: 'img', 'aria-label': 'Drawing of a heart that beats with this ECG strip', style: 'aspect-ratio:4/3' }), line = el('i', { className: 'now' }), what = el('span', {}); let on = !calm, t = 0, last = 0, B = [], af = () => null, E = [], say0 = '', box = null;
  const go = btn('', () => { on = !on; go.textContent = on ? 'Pause' : 'Play'; if (on) run(); }), show = () => { if (!cv.isConnected) return; const k = af(t); drawHeart(cv, t, B, !!k, E); const say = !k ? say0 : k[1] - k[0] < 30 ? 'A run labeled as AF, shorter than 30 seconds. The atria quiver, and beats get through at random.' : 'AF. The atria quiver, and beats get through at random.'; if (what.textContent !== say) what.textContent = say; const rows = box && box.clientWidth < 560 ? 2 : 1, sec = 10 / rows; line.style.cssText = `left:${t % sec / sec * 100}%;top:${(t / sec | 0) * 100 / rows}%;height:${100 / rows}%`; };
  const step = n => { if (!cv.isConnected || !on) return; t = (t + Math.min(n - last, 200) / 1000) % 10; last = n; show(); requestAnimationFrame(step); }, run = () => { last = performance.now(); requestAnimationFrame(step); }; go.textContent = on ? 'Pause' : 'Play';
  new ResizeObserver(() => cv.isConnected && show()).observe(cv);
  return { line, set(b, data, i) { box = b.parentElement; if (!line.isConnected) box.append(line); const R = RHYTHM[id]; B = beats(data.subarray(i * 1280, i * 1280 + 1280)); af = s => R.af.find(([x, y]) => R.at[i] + s >= x && R.at[i] + s <= y); E = R.early[i] ?? []; say0 = rhythmText(E, R.uneven.includes(i)); t = 0; show(); if (on && !last) run(); }, el: el('div', { className: 'beat' }, el('div', {}, artBox(cv, 4 / 3)), el('div', { className: 'side' }, el('p', { className: 'cap art', role: 'status' }, el('b', { textContent: 'Drawing: ' }), what), el('p', { className: 'cap', textContent: 'The orange line shows the moment on the strip. The drawing is schematic: it follows the beats on the ECG, and an ECG does not show how the atria squeeze.' }), el('div', { className: 'play' }, go))) };
}
let redraw = null; addEventListener('resize', () => redraw?.());
function holter(id, { truth, onPick } = {}) {
  const R = RHYTHM[id], a = el('canvas', { role: 'img', 'aria-label': 'Heart rate over 24 hours' }), b = el('canvas', { role: 'img', 'aria-label': 'ECG strip of 10 seconds' }), out = el('b', { role: 'status' }), pos = el('input', { type: 'range', min: 0, max: R.at.length - 1, 'aria-label': 'Time in the recording' }), wait = el('p', { className: 'wait', role: 'status', textContent: 'Loading the recording' });
  const jump = i => { S.at[id] = Math.max(0, Math.min(R.at.length - 1, i)); pos.value = S.at[id]; out.textContent = clock(R.at[S.at[id]] + 5); draw(); }; let data;
  const H = truth ? heart(id) : null; let shown = -1;
  const draw = () => { if (!a.isConnected) return; trend(a, R, S.at[id], truth); if (data) { strip(b, data, S.at[id]); if (H && shown !== S.at[id]) { shown = S.at[id]; H.set(b, data, shown); } } };
  a.onclick = e => { const r = a.getBoundingClientRect(), s = Math.max(0, (e.clientX - r.left - 34) / (r.width - 38)) * R.sec; let k = 0; R.at.forEach((t, i) => { if (Math.abs(t - s) < Math.abs(R.at[k] - s)) k = i; }); jump(k); };
  pos.oninput = () => jump(+pos.value); const box = el('div', { className: 'holter' },
    el('p', { className: 'cap' }, 'Heart rate over 24 hours, beats per minute. The band shows how much the rate varies within each minute.'), el('div', { className: 'paper', 'data-img': 'real', 'data-img-text': 'Real recording' }, a),
    el('div', { className: 'row' }, btn('−', () => jump(S.at[id] - 1)), pos, btn('+', () => jump(S.at[id] + 1))), R.flag.length ? el('div', { className: 'opts' }, el('span', { textContent: 'Flagged by the recorder:' }), R.flag.map((k, i) => btn(`Moment ${i + 1}`, () => jump(k)))) : null,
    el('p', { className: 'cap' }, '10 seconds at ', out), el('div', { className: 'paper' }, b, wait), H?.el, onPick ? el('div', { className: 'opts' }, btn('Use this strip as proof', () => onPick(R.at[S.at[id]]), 'main')) : null, kinfo());
  box.querySelectorAll('.row button').forEach((x, i) => x.setAttribute('aria-label', i ? 'Five minutes later' : 'Five minutes earlier'));
  S.at[id] ??= Math.round(R.at.length / 2); redraw = draw; requestAnimationFrame(() => jump(S.at[id])); bin(id).then(d => { data = d; wait.remove(); draw(); }).catch(() => { wait.textContent = 'The recording did not load. Check the connection and open this page again.'; });
  document.fonts?.ready.then(draw); return box;
}
function still(id, i) {
  const H = heart(id);
  const b = el('canvas', { role: 'img', 'aria-label': 'ECG strip of 10 seconds' }), wait = el('p', { className: 'wait', role: 'status', textContent: 'Loading the strip' }), box = el('div', { className: 'holter' }, el('p', { className: 'cap', textContent: '10 seconds. One big square is 0.2 seconds wide.' }), el('div', { className: 'paper', 'data-img': 'real', 'data-img-text': 'Real recording' }, b, wait), H.el, kinfo());
  bin(id).then(d => { wait.remove(); redraw = () => b.isConnected && strip(b, d, i); redraw(); H.set(b, d, i); }).catch(() => { wait.textContent = 'The strip did not load. Check the connection and open this page again.'; }); return box;
}

/* ---------- viewer ---------- */
const tabs = (list, i, f) => list.length > 1 ? el('div', { className: 'seg', role: 'group', 'aria-label': 'Choose a view' }, list.map((t, k) => el('button', { type: 'button', textContent: t, 'aria-pressed': k === i, onclick: () => f(k) }))) : null;
function viewer() {
  redraw = null; let k;
  if (S.mode === 'learn') { const l = LESSONS[S.lesson], v = l.view[S.view]; k = [tabs(l.view.map(x => x[0]), S.view, i => { S.view = i; viewer(); }), v.length > 3 ? still(v[2], v[3]) : clip(v[2], { art: 1 }), el('p', { className: 'note', textContent: v[1] })]; }
  else {
    const c = S.c, T = S.r.tap;
    if (c.rhythm) k = [holter(c.rhythm, { truth: !!T, onPick: S.r.read && !T ? t => answer('tap', { pts: +holds(RHYTHM[c.rhythm].af, t) }) : null })];
    else { const first = !S.view, live = S.r.read && !T && first, marks = T && first ? [...c.tap.hit.map(p => ({ p, c: '#5fd6a6' })), ...(T.at ? [{ p: [...T.at, .018, .018 * CLIPS[c.views[0][0]][0] / CLIPS[c.views[0][0]][1]], c: '#ffb36b' }] : [])] : [];
      k = [tabs(c.views.map(x => x[1]), S.view, i => { S.view = i; viewer(); }), clip(c.views[S.view][0], { marks, art: !!T, onTap: live ? (x, y) => answer('tap', { pts: +inside(c.tap.hit, x, y), at: [x, y] }) : null }), el('p', { className: 'note', textContent: c.note })]; }
  }
  $('view').replaceChildren(...k.filter(Boolean));
}

/* ---------- lessons ---------- */
const refs = r => r?.length ? el('p', { className: 'small' }, 'Sources: ', r.flatMap((i, k) => [k ? '; ' : null, el('a', { href: `https://doi.org/${REFS[i][2]}`, textContent: REFS[i][0], target: '_blank', rel: 'noopener' })]), '.') : null;
const grid = t => el('table', {}, el('thead', {}, el('tr', {}, t[0].map(x => el('th', { scope: 'col', textContent: x })))), el('tbody', {}, t.slice(1).map(r => el('tr', {}, r.map(x => el('td', { textContent: x }))))));
function lesson(i) {
  const l = LESSONS[i], parts = [...new Set(LESSONS.map(x => x.part))]; Object.assign(S, { lesson: i, view: 0 }); seen[i] = 1; save(SEEN, seen);
  const mine = LESSONS.filter(x => x.part === l.part);
  $('panel').replaceChildren(el('div', { className: 'lesson' }, el('p', { className: 'small', style: 'margin:0', textContent: `${l.part}, lesson ${mine.indexOf(l) + 1} of ${mine.length}` }), el('h2', { textContent: l.t }), l.p.map(t => el('p', { textContent: t })), l.list ? el('ol', {}, l.list.map(t => el('li', { textContent: t }))) : null, l.table ? grid(l.table) : null, (l.end || []).map(t => el('p', { textContent: t })),
    [l.link, l.link2].filter(Boolean).map(([t, u]) => el('p', {}, el('a', { href: u, textContent: t }))), l.tip ? el('p', { className: 'tip' }, el('b', { textContent: 'What to do. ' }), l.tip) : null, refs(l.ref),
    el('div', { className: 'btns' }, i ? btn('Back', () => jump(i - 1)) : null, i + 1 < LESSONS.length ? btn(`Next: ${LESSONS[i + 1].t}`, () => jump(i + 1), 'go') : btn('Start the cases', () => mode('cases'), 'go'))),
    el('div', { className: 'toc' }, parts.map(p => { const L = LESSONS.map((x, k) => [x, k]).filter(([x]) => x.part === p); return el('details', { open: p === l.part }, el('summary', {}, p, el('small', { textContent: `${L.filter(([, k]) => seen[k]).length} of ${L.length}` })), el('div', { className: 'list' }, L.map(([x, k]) => el('button', { type: 'button', 'aria-pressed': k === i, onclick: () => jump(k) }, x.t, seen[k] ? el('small', { textContent: 'Seen' }) : null)))); })));
  viewer();
}
const jump = i => { lesson(i); scrollTo({ top: 0 }); };

/* ---------- cases ---------- */
const record = () => window.Neurountangled?.load(Object.entries(done).map(([k, v]) => [k, v / FULL])); record();
const picker = () => $('strip').replaceChildren(...(S.mode === 'cases' ? CASES.map((c, i) => el('button', { type: 'button', 'aria-pressed': c === S.c, 'aria-label': `Case ${i + 1}${done[c.id] != null ? `, ${done[c.id]} of ${FULL}` : ''}`, onclick: () => start(c) }, String(i + 1), done[c.id] != null ? el('small', { textContent: `${done[c.id]}/${FULL}` }) : null)) : []));
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function start(c) { Object.assign(S, { c, r: {}, view: 0, opts: mix(c.opts), who: c.flip ? [...c.people].reverse() : c.people }); if (c.rhythm) delete S.at[c.rhythm]; picker(); panel(); viewer(); }
function answer(k, v) {
  S.r[k] = v; if (k === 'read' || k === 'tap') S.view = 0; if (k === 'b') { window.Neurountangled?.tried?.(S.c.id, total(S.r) / FULL); done[S.c.id] = total(S.r); save(KEY, done); record(); picker(); }
  panel(); if (k === 'read' || k === 'tap') viewer();
  const s = document.querySelector('.step.on'); if (k === 'read' && phone()) $('view').scrollIntoView({ block: 'start' }); else if (s && phone()) s.scrollIntoView({ block: 'start' });
}
const say = (pts, max, t) => el('p', { role: 'status' }, el('b', { className: pts === max ? 'ok' : pts ? '' : 'bad', textContent: pts === max ? 'Correct. ' : pts ? 'Close. ' : 'Not this one. ' }), t);
const name = v => VERDICTS.find(x => x[0] === v)[1];
function person(p, r) {
  return [el('p', { className: 'who' }, el('b', { textContent: `${p.who}. ` }), p.t), r ? [say(r.pts, 2, `${name(p.v)}.${r.pts < 2 ? ` You said: ${name(r.v).toLowerCase()}.` : ''}`), el('dl', { className: 'why3' }, QUESTIONS.map((q, i) => el('div', {}, el('dt', { textContent: q }), el('dd', { textContent: p.q[i] })))), el('p', {}, el('b', { textContent: 'What to do. ' }), p.next)]
    : [el('p', { className: 'hint', textContent: 'Did this finding cause this person’s stroke?' })]].flat();
}
const verdicts = k => el('div', { className: 'btns three' }, VERDICTS.map(([v, t]) => btn(t, () => { const p = S.who[k === 'a' ? 0 : 1]; answer(k, { v, pts: gradeVerdict(p.v, v) }); })));
const STEPS = c => [['read', '1. Read the study'], ['tap', c.rhythm ? '2. Prove it' : '2. Find it'], ['a', '3. First person'], ['b', '4. Second person, same finding']];
function body(k, r) {
  const c = S.c;
  if (k === 'read') return r ? [say(r.pts, 2, r.pts ? '' : `The best answer is: ${c.opts.find(o => o[1])[0].toLowerCase()}.`), el('p', { textContent: c.read })] : [el('p', { className: 'hint', textContent: c.ask }), el('div', { className: 'btns col' }, S.opts.map(([t, ok]) => btn(t, () => answer('read', { pts: ok ? 2 : 0 }))))];
  if (k === 'tap') return r ? [say(r.pts, 1, c.rhythm ? (r.pts ? 'This strip shows it.' : `That strip does not show it. The ${RHYTHM[c.rhythm].af.length > 1 ? 'runs are' : 'run is'} now shaded on the 24-hour trend.`) : r.skip ? 'The green ring now marks the finding.' : r.pts ? 'The green ring marks the finding.' : 'The green ring marks the finding, and the small orange ring is your tap.')] : [el('p', { className: 'hint', textContent: c.rhythm ? c.show : c.tap.ask }), el('div', { className: 'btns' }, phone() ? btn(c.rhythm ? 'Go to the recording' : 'Go to the clip', () => $('view').scrollIntoView({ block: 'start' }), 'go') : null, btn('Show me', () => answer('tap', { pts: 0, skip: true })))];
  const p = S.who[k === 'a' ? 0 : 1]; return [...person(p, r), r ? null : verdicts(k)].filter(Boolean);
}
function panel() {
  const c = S.c, i = CASES.indexOf(c), L = STEPS(c), at = L.find(([k]) => !S.r[k])?.[0], all = CASES.every(x => done[x.id] != null), next = CASES.find(x => done[x.id] == null) || CASES[(i + 1) % CASES.length];
  $('panel').replaceChildren(...[el('h2', { textContent: S.r.read ? `Case ${i + 1}: ${c.finding}` : `Case ${i + 1}: ${c.topic}` }), S.r.read ? null : el('p', { className: 'story', textContent: c.rhythm ? 'This is a 24-hour ECG recording. Tap the trend or use the arrows to move through it. The strip below shows 10 seconds at that time.' : 'Watch the clip. You can pause it, slow it down or move through it frame by frame.' }),
    ...L.map(([k, t]) => { const r = S.r[k], open = at === k; return el('div', { className: 'step' + (r ? '' : open ? ' on' : ' shut') }, el('h3', {}, t, r ? el('span', { textContent: `${r.pts} of ${MAX[k]}` }) : null), r || open ? body(k, r) : null); }),
    at ? null : el('div', { className: 'total' }, el('div', { className: 'score' }, String(total(S.r)), el('small', { textContent: ` of ${FULL}` })), el('p', {}, el('b', { textContent: 'Remember. ' }), c.learn), c.real ? el('p', {}, el('b', { textContent: 'The real person. ' }), c.real) : null, el('p', { className: 'small', textContent: 'The two people in this case are made up.' }), refs(c.ref),
      el('div', { className: 'btns' }, btn('Next case', () => { start(next); scrollTo({ top: 0 }); }, 'go'), btn('Try again', () => { start(c); scrollTo({ top: 0 }); }))),
    !at && all ? el('div', { className: 'total' }, el('div', { className: 'score' }, String(CASES.reduce((a, x) => a + done[x.id], 0)), el('small', { textContent: ` of ${CASES.length * FULL} for all sixteen cases` })), el('div', { className: 'btns' }, btn('Clear my scores', () => { done = {}; save(KEY, done); start(CASES[0]); scrollTo({ top: 0 }); }))) : null].filter(Boolean));
}

/* ---------- start ---------- */
function mode(m) { S.mode = m; press($('mode'), m); try { history.replaceState(null, '', '#' + m); } catch { /* not allowed in some frames */ } if (m === 'learn') { picker(); lesson(S.lesson); } else start(CASES.find(c => done[c.id] == null) || CASES[0]); scrollTo({ top: 0 }); }
$('mode').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.v !== S.mode) mode(b.dataset.v); };
const link = (u, t) => el('a', { href: u, textContent: t });
$('clips').replaceChildren(...Object.values(CREDITS).map(c => el('li', {}, `${c[0]}. ${c[1]}${c[1].endsWith('?') ? '' : '.'} ${c[2]}. `, link(`https://doi.org/${c[3]}`, `doi:${c[3]}`), '. License: ', link(c[4][1], c[4][0]), '.')));
$('src').replaceChildren(...Object.values(REFS).map(r => el('li', {}, r[1].replace(/\.$/, '') + '. ', link(`https://doi.org/${r[2]}`, 'doi:' + r[2]))));
S.lesson = Math.max(0, LESSONS.findIndex((_, i) => !seen[i])); mode(location.hash === '#cases' ? 'cases' : 'learn');
