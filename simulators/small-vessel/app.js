import { SEQ, LEARN, MAP, PAIRS, YEARS, RISK, OUT, MEAN, WORDS, NAMES, CASES, SRC } from './data.js?v=20261231side';
import { SCANS } from './scans.js?v=20261231side';
import { hitAt, decoyAt, doubtAt, gradeFind, gradeName, gradeFaz, maxOf, total, raise, svd } from './logic.js?v=20261231side';
import { DEBRIEFS } from './debriefs.js?v=20261231side';
const $ = i => document.getElementById(i), W = 384, H = 456, COL = 6;
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
const btn = (t, f, cls = '', dis = false) => el('button', { type: 'button', textContent: t, onclick: f, className: cls, disabled: dis });
const seg = (name, opts, on, f) => el('div', { className: 'seg', role: 'group', 'aria-label': name }, opts.map(([v, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': v === on, onclick: () => f(v) })));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const KEY = 'small-vessel-scores-2', phone = () => innerWidth < 700;
let done = load(KEY, {});
const TABS = { learn: LEARN, look: PAIRS, years: YEARS, mean: MEAN, cases: CASES };
const S = { mode: 'learn', i: { learn: 0, look: 0, years: 0, mean: 0, cases: 0 }, V: null, mark: false, zoom: false, out: false, pin: 2, grade: 0, pick: null, tick: {}, risk: { m: 'wmh', o: 'stroke', r: 10 }, word: null, fate: 0, res: {}, step: 0, tap: null };
const item = () => TABS[S.mode][S.i[S.mode]];

/* ---------- scans ---------- */
const files = {};
const get = n => files[n] ||= fetch(`scans/${n}.webp`).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(e => { delete files[n]; throw e; });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
/* one picture: a slice, or a close-up of the marked place, with its arrow */
async function paint(cv, g, seq, job) {
  const s = SCANS[g.scan], k = g.z - s.z0, near = nearest(g), crop = S.zoom && g.zoom && near ? 62 : 0;
  const im = await get(`${g.scan}-${seq}`), rim = S.out && g.out ? await get(`${g.scan}-${seq}m`) : null; if (job !== g.job) return;
  const [x0, y0, w, h] = crop ? [clamp(near[1] - crop, W - crop * 2), clamp(near[2] - crop, H - crop * 2), crop * 2, crop * 2] : [0, 0, W, H], q = crop ? 6 : 2;
  if (cv.width !== w * q || cv.height !== h * q) { cv.width = w * q; cv.height = h * q; }
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.setTransform(1, 0, 0, 1, 0, 0);
  const sx = k % COL * W, sy = (k / COL | 0) * H; c.drawImage(im, sx + x0, sy + y0, w, h, 0, 0, w * q, h * q); cv._at = [x0, y0, w, h];
  if (rim) c.drawImage(edge(rim, sx, sy), x0, y0, w, h, 0, 0, w * q, h * q);
  /* text and lines keep their size on the page, however small the picture is */
  const u = cv.width / Math.max(120, cv.clientWidth || 400);
  c.fillStyle = '#fff'; c.font = `600 ${15 * u}px "Figtree",sans-serif`; c.shadowColor = '#000'; c.shadowBlur = 4 * u;
  if (!crop) { c.fillText('R', 4 * u, cv.height / 2); c.fillText('L', cv.width - 14 * u, cv.height / 2); } c.shadowBlur = 0;
  const P = (x, y) => [(x - x0) * q, (y - y0) * q];
  for (const [z, x, y, r] of S.mark || g.show ? g.marks || [] : []) if (z === g.z) arrow(c, ...P(x, y), (r || 0) * q, u);
  if (g.tap && g.tap[2] === g.z) { const [x, y] = P(g.tap[0], g.tap[1]); c.strokeStyle = '#6fd3ff'; c.lineWidth = 2.5 * u; c.beginPath(); c.arc(x, y, 11 * u, 0, 7); c.stroke(); }
  if (g.cur && g.ask) { const [x, y] = P(...g.cur); c.strokeStyle = '#ffd23f'; c.lineWidth = 2 * u; c.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { c.moveTo(x + a * 5 * u, y + b * 5 * u); c.lineTo(x + a * 18 * u, y + b * 18 * u); } c.stroke(); }
}
const clamp = (v, m) => Math.max(0, Math.min(m, v));
const nearest = g => g.marks?.length ? g.marks.reduce((a, m) => Math.abs(m[0] - g.z) < Math.abs(a[0] - g.z) ? m : a) : null;
function arrow(c, x, y, r, u) {
  c.strokeStyle = c.fillStyle = '#ffd23f'; c.lineWidth = 3 * u;
  if (r) { c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); return; }
  const s = x < c.canvas.width * .5 ? -1 : 1, a = 13 * u, b = 40 * u, k = .7071, tx = x + s * a * k, ty = y + a * k; c.beginPath(); c.moveTo(tx + s * 6 * u, ty + 6 * u); c.lineTo(x + s * b * k, y + b * k); c.stroke();
  c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + s * 12 * u, ty + 2 * u); c.lineTo(tx + s * 2 * u, ty + 12 * u); c.fill();
}
const edges = new Map();
function edge(im, sx, sy) {
  const key = im; if (!edges.has(key)) edges.set(key, new Map()); const m = edges.get(key), k = sx + ',' + sy; if (m.has(k)) return m.get(k);
  const t = canvas(W, H), c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(im, sx, sy, W, H, 0, 0, W, H); const d = c.getImageData(0, 0, W, H), a = d.data, on = i => a[i] > 100 && a[i + 3], o = new ImageData(W, H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = (y * W + x) * 4; if (on(i) && !(on(i - 4) && on(i + 4) && on(i - W * 4) && on(i + W * 4))) { o.data[i] = 255; o.data[i + 1] = 150; o.data[i + 2] = 40; o.data[i + 3] = 255; } }
  c.putImageData(o, 0, 0); m.set(k, t); return t;
}
/* the viewer holds one or more scans, each with its own slice */
function setView(list, o = {}) {
  S.V = [].concat(list).map(v => ({ ...v, sel: v.start || (phone() && v.seq.length > 1 ? v.seq[0] : v.seq.length > 1 && !(list.length > 1) ? 'all' : v.seq[0]) })); Object.assign(S, { mark: false, zoom: false, out: false }, o); view();
}
function view() {
  const V = S.V, box = $('stage'), draws = []; $('viewer').hidden = !V; if (!V) return;
  $('viewer').classList.toggle('solo', V.length === 1); box.className = 'groups'; box.style.setProperty('--g', V.length); box.dataset.img = 'real'; delete box.dataset.imgText;
  box.replaceChildren(...V.map((g, gi) => {
    const s = SCANS[g.scan], years = !!g.ages, all = g.sel === 'all', shown = all ? g.seq : [g.sel], name = q => years ? g.ages[g.seq.indexOf(q)] : SEQ[q], at = el('output', { textContent: '' });
    const cvs = shown.map(q => { const c = el('canvas', { tabIndex: 0, role: 'img', width: W * 2, height: H * 2 }); c._q = q; return c; }), n = shown.length, slider = el('input', { type: 'range', min: 0, max: s.n - 1, value: g.z - s.z0, 'aria-label': `Slice${g.title ? ', ' + g.title : ''}` });
    const labels = cvs.map(() => el('span', { className: 'at' }));
    const draw = () => { g.job = (g.job || 0) + 1; slider.value = g.z - s.z0; cvs.forEach((c, i) => { labels[i].textContent = `${g.z - s.z0 + 1} of ${s.n}`; c.setAttribute('aria-label', `${name(shown[i])}${g.title ? ', ' + g.title : ''}, slice ${g.z - s.z0 + 1} of ${s.n}. Arrow keys change the slice.${g.ask ? ' Shift with an arrow key moves the cross. Enter marks the place.' : ''}`); paint(c, g, shown[i], g.job).then(() => { $('wait').hidden = true; }).catch(e => { console.error(e); $('wait').hidden = false; $('wait').textContent = 'The scan could not be loaded. Check the connection and try again.'; }); }); };
    const move = z => { z = Math.max(s.z0, Math.min(s.z0 + s.n - 1, z)); if (z !== g.z) { g.z = z; draw(); } }; g.move = move; draws.push(draw); slider.oninput = () => move(+slider.value + s.z0);
    let roll = 0; for (const c of cvs) {
      c.onkeydown = e => {
        const go = g.ask && e.shiftKey && { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
        if (go) { e.preventDefault(); const [x, y] = g.cur || [W / 2, H / 2]; g.cur = g.cur ? [clamp(x + go[0] * 5, W), clamp(y + go[1] * 5, H)] : [x, y]; return draw(); }
        if (g.ask && e.key === 'Enter') { e.preventDefault(); if (g.cur) { g.tap = S.tap = [...g.cur, g.z]; draw(); panel(); } else { g.cur = [W / 2, H / 2]; draw(); } return; }
        const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); move(g.z + d); }
      };
      c.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); roll += e.deltaY; if (Math.abs(roll) > 30) { move(g.z + (roll < 0 ? 1 : -1)); roll = 0; } }, { passive: false });
      if (g.ask) c.onclick = e => { const b = c.getBoundingClientRect(), [x0, y0, w, h] = c._at || [0, 0, W, H]; g.tap = S.tap = [Math.round(x0 + (e.clientX - b.left) / b.width * w), Math.round(y0 + (e.clientY - b.top) / b.height * h), g.z]; draw(); panel(); };
    }
    const cols = n > 1 ? n : 1; box.style.setProperty('--w', (cols * .84).toFixed(2));
    return el('div', { className: 'group' }, g.title ? el('h4', { textContent: g.title }) : null,
      g.seq.length > 1 ? el('div', { className: 'tabs' }, seg('Scan', [...(V.length === 1 ? [['all', phone() ? 'All' : 'Side by side']] : []), ...g.seq.map(q => [q, name(q)])], g.sel, v => { g.sel = v; view(); })) : null,
      el('div', { className: 'panes', style: `--n:${cols}` }, cvs.map((c, i) => el('div', { className: 'pane' }, el('b', { textContent: name(shown[i]) }), c, labels[i]))),
      el('div', { className: 'row' }, el('button', { type: 'button', textContent: '−', 'aria-label': 'Lower slice', onclick: () => move(g.z - 1) }), slider, el('button', { type: 'button', textContent: '+', 'aria-label': 'Higher slice', onclick: () => move(g.z + 1) })));
  }));
  redraw = () => draws.forEach(d => d()); $('note').hidden = !V.some(g => g.seq.includes('t2s'));
  const has = V.some(g => g.marks?.length) && !V.some(g => g.ask), tog = (k, t) => el('button', { type: 'button', textContent: t, 'aria-pressed': S[k], onclick: e => { S[k] = !S[k]; if (S[k] && k !== 'out') for (const g of V) { const m = nearest(g); if (m && !g.marks.some(q => q[0] === g.z)) g.z = m[0]; if (m && g.only != null && k === 'mark') g.sel = g.seq[g.only]; } view(); } });
  $('tools').replaceChildren(...[has && tog('mark', V.some(g => g.neutral) ? 'Point to the place' : 'Show the finding'), V.some(g => g.zoom && g.marks) && !V.some(g => g.ask) && tog('zoom', 'Zoom in'), V.some(g => g.out) && tog('out', 'Outline the bright areas')].filter(Boolean));
  redraw();
}
let redraw = () => {};
const fig = f => { S.V = null; $('viewer').hidden = false; $('viewer').classList.add('solo'); $('note').hidden = true; $('tools').replaceChildren(); $('stage').className = 'draw'; return $('stage'); };

/* ---------- drawings ---------- */
const NS = 'http://www.w3.org/2000/svg', svg = s => { const d = new DOMParser().parseFromString(`<svg xmlns="${NS}" ${s}</svg>`, 'image/svg+xml').documentElement; return document.importNode(d, true); };
function drawMap() {
  const box = fig(); box.dataset.img = 'sim'; delete box.dataset.imgText;
  const spot = [[395, 205], [335, 330], [262, 372], [455, 175], [520, 268], [560, 170]], half = m => `<g transform="${m}"><path d="M320 60C400 40 500 60 560 120C610 172 622 250 600 310C585 352 560 372 520 384C500 430 440 450 400 430C380 418 374 400 372 384L320 384Z" fill="#8a8a90"/><path d="M320 92C335 84 340 110 352 96C366 80 382 84 384 108C388 122 402 84 424 88C444 92 432 118 446 122C462 124 474 100 494 116C510 130 492 146 504 158C520 164 540 156 552 178C562 198 536 202 540 220C546 236 576 232 576 256C574 278 548 270 544 288C544 304 562 308 552 326C542 342 520 334 508 346C500 362 500 384 478 396C452 408 420 404 404 388L392 352L320 352Z" fill="#e8e8ea"/><path d="M320 236C332 214 372 190 396 208C384 226 352 232 336 262Z" fill="#2c2c2f"/><path d="M400 232C424 238 428 288 404 312C386 306 380 254 400 232Z" fill="#8a8a90"/><path d="M322 280C346 262 372 276 372 304C366 330 338 336 322 326Z" fill="#8a8a90"/></g>`;
  const art = 'fill="none" stroke="#ff7b6b" stroke-width="3.4" stroke-linecap="round"';
  const g = svg(`viewBox="0 20 640 500" role="group" aria-label="Drawing of a brain cut from ear to ear, seen from the front, with the small vessels in red"><rect y="20" width="640" height="500" fill="#161617"/>${half('')}${half('translate(640 0) scale(-1 1)')}<path d="M282 372h76l-10 76c-4 24-52 24-56 0Z" fill="#d0d0d4"/><g ${art}><path d="M320 500V452" stroke-width="7"/><path d="M320 396C360 402 420 416 470 404C520 392 586 380 612 330" stroke-width="6"/><path d="M320 396C280 402 220 416 170 404C120 392 54 380 28 330" stroke-width="6"/><path d="M384 404C392 350 398 300 408 250"/><path d="M404 406C418 350 420 290 420 226"/><path d="M362 400C356 360 350 330 346 292"/><path d="M256 404C248 350 242 300 232 250"/><path d="M236 406C222 350 220 290 220 226"/><path d="M278 400C284 360 290 330 294 292"/><path d="M320 470C340 466 344 440 344 420"/><path d="M588 150C552 160 500 176 446 200"/><path d="M548 104C520 124 474 148 420 172"/><path d="M470 66C462 104 440 140 408 180"/><path d="M52 150C88 160 140 176 194 200"/><path d="M92 104C120 124 166 148 220 172"/><path d="M170 66C178 104 200 140 232 180"/></g>
  <g><path d="M352 208C380 186 420 190 436 214C420 226 402 222 396 212C380 206 366 214 352 208Z" fill="#fff" stroke="#8fd0ff" stroke-width="3"/><circle cx="346" cy="306" r="11" fill="#161617" stroke="#8fd0ff" stroke-width="3"/><circle cx="232" cy="262" r="12" fill="#ffe08a"/><path d="M474 168L430 188M482 178L440 200M468 156L428 172" stroke="#1b4fd8" stroke-width="5" stroke-linecap="round"/><circle cx="516" cy="300" r="8" fill="#000" stroke="#fff" stroke-width="1.5"/><circle cx="576" cy="226" r="6" fill="#ffe08a" stroke="#161617" stroke-width="1.5"/></g></`.replace(/<\/$/, ''));
  const pos = [[392, 246], [312, 330], [196, 286], [496, 142], [486, 322], [604, 200]], to = [[400, 222], [337, 312], [222, 268], [474, 164], [509, 304], [581, 222]];
  pos.forEach(([x, y], i) => { const on = S.pin === i, q = svg(`viewBox="0 0 1 1"><g role="button" tabindex="0" aria-pressed="${on}" aria-label="${i + 1}, ${MAP[i][0]}"><line x1="${x}" y1="${y}" x2="${to[i][0]}" y2="${to[i][1]}" stroke="#ffd23f" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="${phone() ? 44 : 24}" fill="transparent"/><circle cx="${x}" cy="${y}" r="${phone() ? 24 : 16}" fill="${on ? '#ffd23f' : '#161617'}" stroke="#ffd23f" stroke-width="2.5"/><text x="${x}" y="${y + (phone() ? 11 : 6)}" font-size="${phone() ? 30 : 18}" text-anchor="middle" fill="${on ? '#1c1600' : '#ffd23f'}">${i + 1}</text></g>`).firstElementChild; const go = () => { S.pin = i; drawMap(); panel(); }; q.addEventListener('click', go); q.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); g.append(q); });
  box.replaceChildren(g);
}
const FATE = [['Day 1', 'Fresh infarct'], ['Week 3', 'Shrinking'], ['Month 3', 'Three paths'], ['Year 1 and later', 'Hole, white spot, or gone']];
function drawFate() {
  const box = fig(), t = S.fate; box.dataset.img = 'sim'; const x = [120, 320, 520], n = ['Becomes a hole', 'Stays a white spot', 'Fades away'], end = t / 3;
  const one = (cx, k) => { const r = [40, 32, 27, 24][t], op = k === 2 ? 1 - end : 1; return `<g><circle cx="${cx}" cy="170" r="84" fill="#6a6a70"/><circle cx="${cx}" cy="170" r="${r}" fill="#f7f7f8" opacity="${op.toFixed(2)}"/>${k === 0 && t ? `<circle cx="${cx}" cy="170" r="${[0, 5, 11, 15][t]}" fill="#1c1c1e"/>` : ''}<text x="${cx}" y="290" font-size="19" text-anchor="middle" fill="#f0f0f1">${t > 1 ? n[k] : ''}</text></g>`; };
  box.replaceChildren(svg(`viewBox="0 0 640 330" role="img" aria-label="${FATE[t].join(': ')}. Drawing of three small infarcts on FLAIR."><rect width="640" height="330" fill="#161617"/><text x="320" y="42" font-size="21" text-anchor="middle" fill="#fff">On FLAIR, ${FATE[t][0].toLowerCase()}</text>${x.map(one).join('')}`));
}
function drawWall() {
  const box = fig(); box.dataset.img = 'sim';
  const v = (cx, w, r, leak, a, b) => `<g><circle cx="${cx}" cy="150" r="${74}" fill="#3a3a3e"/><circle cx="${cx}" cy="150" r="60" fill="#d99a8b"/><circle cx="${cx}" cy="150" r="${60 - w}" fill="#b5505a"/>${leak ? [[52, -46], [66, 8], [-60, 34], [-34, -62], [18, 68]].map(([x, y]) => `<circle cx="${cx + x}" cy="${150 + y}" r="5" fill="#ffd23f"/>`).join('') : ''}<text x="${cx}" y="262" font-size="20" text-anchor="middle" fill="#fff">${a}</text><text x="${cx}" y="288" font-size="16" text-anchor="middle" fill="#d9d9dc">${b}</text></g>`;
  box.replaceChildren(svg(`viewBox="0 0 640 320" role="img" aria-label="Drawing of a small artery cut across. Left, healthy: thin wall and wide channel. Right, diseased: thick wall, narrow channel, and leaking fluid."><rect width="640" height="320" fill="#161617"/>${v(170, 10, 0, false, 'Healthy small artery', 'Thin wall, wide channel')}${v(470, 38, 0, true, 'Diseased small artery', 'Thick, stiff wall that leaks')}`));
}

/* ---------- parts of the text ---------- */
const table = (rows, cls = 'look') => el('table', { className: cls }, el('tbody', {}, rows.map(r => el('tr', {}, el('th', { scope: 'row', textContent: r[0] }), r.slice(1).map(x => el('td', {}, x))))));
const refs = r => r?.length ? el('p', { className: 'small' }, 'Source: ', r.flatMap((k, i) => [i ? '; ' : null, el('a', { href: 'https://doi.org/' + SRC[k][1], target: '_blank', rel: 'noopener', textContent: SRC[k][2] })])) : null;
const mores = m => m ? el('div', { className: 'mores' }, m.map(([t, p, a]) => el('details', {}, el('summary', { textContent: t }), el('p', {}, p, a ? [' ', el('a', { href: a[0], textContent: a[1] })] : null)))) : null;
const paras = p => (p || []).map(t => el('p', { textContent: t }));
const ORDER = ['learn', 'look', 'years', 'mean', 'cases'], NAME = { learn: 'Learn', look: 'Look-alikes', years: 'Over the years', mean: 'What it means', cases: 'Practice' };
function nav() { const m = S.mode, L = TABS[m], i = S.i[m], nx = ORDER[ORDER.indexOf(m) + 1]; return el('div', { className: 'btns' }, i ? btn('Back', () => open(i - 1)) : null, i + 1 < L.length ? btn(`Next: ${L[i + 1].short}`, () => open(i + 1), 'go') : btn(`Next: ${NAME[nx]}`, () => mode(nx), 'go')); }
const bodies = {
  learn() {
    const l = item(), out = [el('h2', { textContent: l.t })];
    if (l.draw) { const [t, p, id] = MAP[S.pin]; out.push(...paras(l.p.slice(0, 2)), el('div', { className: 'why', role: 'status' }, el('p', { className: 'big', textContent: `${S.pin + 1}. ${t}` }), el('p', { textContent: p }), el('button', { type: 'button', className: 'lnk', textContent: 'Open this lesson', onclick: () => open(LEARN.findIndex(x => x.id === id)) })), ...paras(l.p.slice(2))); }
    else {
      if (l.who) out.push(el('p', { className: 'who', textContent: l.who })); out.push(...paras(l.p));
      if (l.grade) out.push(el('div', { className: 'btns' }, l.grade.map((g, i) => el('button', { type: 'button', textContent: `PV ${rng(g[2])}, deep ${rng(g[3])}`, 'aria-pressed': S.grade === i, onclick: () => { S.grade = i; const z = S.V[0].z; setView({ scan: g[0], seq: ['flair'], z }); panel(); } }))), el('div', { className: 'why', role: 'status' }, el('p', {}, el('b', { textContent: `Beside the ventricles ${rng(l.grade[S.grade][2], ' to ')}, deep ${rng(l.grade[S.grade][3], ' to ')}. ` }), l.grade[S.grade][4]), el('p', { className: 'small', textContent: l.grade[S.grade][1] + ', volunteer in a study of aging.' })), fazTable(l.grade[S.grade][2], l.grade[S.grade][3]));
      if (l.list) out.push(el('ol', {}, l.list.map(t => el('li', { textContent: t })))); if (l.look) out.push(table(l.look)); if (l.tool === 'score') out.push(scoreTool());
    }
    return [...out, mores(l.more), refs(l.ref), nav()];
  },
  look() {
    const p = item(), a = S.pick, ok = a === p.ok;
    return [el('h2', { textContent: p.t }), ...paras([p.p]), el('div', { className: 'btns' }, p.opts.map((t, i) => { const b = btn(t, () => { S.pick = i; for (const g of S.V) g.neutral = false; S.mark = true; if (p.id === 'new') S.V[0].sel = phone() ? 'dwi' : 'all'; view(); panel(); }, a != null && i === p.ok ? 'go' : '', a != null); if (a === i && !ok) b.setAttribute('aria-pressed', true); return b; })),
      a == null ? null : el('div', { className: 'why', role: 'status' }, el('p', {}, el('b', { className: ok ? 'ok' : 'bad', textContent: ok ? 'Correct. ' : 'Not quite. ' }), p.why), el('p', {}, el('b', { textContent: 'Remember: ' }), p.rule)), a == null ? null : refs(p.ref), nav()];
  },
  years() {
    const y = item(), out = [el('h2', { textContent: y.t }), y.who ? el('p', { className: 'who', textContent: y.who }) : null, ...paras(y.p)].filter(Boolean);
    if (y.draw === 'fate') { const o = el('output', { textContent: FATE[S.fate][0] }); out.splice(2, 0, el('div', { className: 'time' }, el('label', { for: 'fate' }, 'Time since the infarct: ', o), el('input', { type: 'range', id: 'fate', min: 0, max: 3, value: S.fate, oninput: e => { S.fate = +e.target.value; o.textContent = FATE[S.fate][0]; drawFate(); } })));
      out.push(table([['Potter et al., 2010', '20% clearly a hole'], ['Du et al., 2020', '27% a full or partial hole, 61% a white spot, 13% gone. About 13 months'], ['Koch et al., 2011', '61% on MRI'], ['Loos et al., 2018', '92% a full or partial hole. About 13 months'], ['Loos et al., 2012', '94% a full or partial hole, 6% gone. Deep infarcts, 2 years']])); }
    if (y.table) out.push(table(y.table));
    if (y.out) out.push(el('p', { className: 'small', textContent: 'The outline is an illustration. A computer drew it around points on FLAIR that are more than about one and a half times as bright as typical brain. It can miss faint areas, and it is not a measurement.' }));
    return [...out, mores(y.more), refs(y.ref || (y.id === 'd604' ? ['leijsen'] : null)), nav()];
  },
  mean() { const m = item(); return [el('h2', { textContent: m.t }), ...paras(m.p), m.list ? el('ul', { className: 'cant' }, m.list.map(t => el('li', { textContent: t }))) : null, m.table ? table(m.table) : null, m.tool === 'risk' ? riskTool() : m.tool === 'dots' ? dotsTool() : m.tool === 'words' ? wordsTool() : null, mores(m.more), refs(m.ref), nav()]; },
  cases: casePanel,
};
function panel() {
  const was = document.activeElement, inside = $('panel').contains(was), keep = was?.id, text = was?.textContent, group = was?.parentElement?.getAttribute('aria-label'); $('panel').replaceChildren(el('div', { className: S.mode === 'cases' ? '' : 'lesson' }, bodies[S.mode]())); if (!inside) return;
  /* keyboard users stay where they were, or go on to the next question */
  const all = [...$('panel').querySelectorAll('button:not(:disabled),input,summary')], to = (keep && $(keep)) || all.find(b => b.textContent === text && b.parentElement.getAttribute('aria-label') === group) || $('panel').querySelector('.step:not(.shut):last-of-type button:not(:disabled)') || [...$('panel').querySelectorAll('.step:not(.shut)')].pop()?.querySelector('button:not(:disabled)') || $('panel').querySelector('.total button') || all[0];
  to?.focus({ preventScroll: true });
}

/* ---------- tools ---------- */
const SIGNS = [['lac', 'One or more lacunes'], ['wmh', 'White matter: Fazekas 3 beside the ventricles, or 2 to 3 in the deep white matter'], ['cmb', 'One or more microbleeds'], ['pvs', 'More than 10 perivascular spaces in the basal ganglia, on the fuller side']];
const STATES = [['yes', 'Present'], ['no', 'Absent'], ['na', 'Can’t assess']];
function scoreTool() {
  const r = svd(S.tick), blind = S.tick.cmb === 'na' ? 'Without GRE or SWI, microbleeds cannot be counted. ' : '';
  return el('div', { className: 'why signs' }, SIGNS.map(([k, t]) => el('div', {}, el('b', { textContent: t }), seg(t, STATES, S.tick[k], v => { S.tick[k] = S.tick[k] === v ? null : v; panel(); }))),
    el('div', { className: 'sc', role: 'status' }, r.full ? el('div', { className: 'score' }, String(r.yes), el('small', {}, ' of 4')) : el('p', {}, el('b', { textContent: r.na ? 'No full score. ' : `${r.left} still to answer. ` }), r.na ? `${blind}${r.yes} present, ${r.na} not assessed${r.left ? `, ${r.left} still to answer` : `. The true score is between ${r.yes} and ${r.yes + r.na}`}.` : `${r.yes} present so far.`)));
}
const FAZ = { pv: ['Beside the ventricles (PV)', ['No caps or line', 'Caps or a thin line', 'Smooth band', 'Uneven, spreads into the deep white matter']], deep: ['Deep white matter', ['None', 'Separate spots', 'Starting to join', 'Large joined areas']] };
const rng = (a, s = '–') => a.join(s);
const fazTable = (a, b) => el('table', { className: 'look faz' }, el('thead', {}, el('tr', {}, ['Grade', 'Beside the ventricles', 'Deep'].map(t => el('th', { scope: 'col', textContent: t })))), el('tbody', {}, [0, 1, 2, 3].map(g => el('tr', {}, el('th', { scope: 'row', textContent: g }), el('td', { className: a.includes(g) ? 'on' : '', textContent: FAZ.pv[1][g] }), el('td', { className: b.includes(g) ? 'on' : '', textContent: FAZ.deep[1][g] })))));
const pct = v => v < .01 ? '<1' : String(Math.round(v * 100));
const hundred = (n, cls) => el('div', { className: 'dots100', role: 'img', 'aria-label': `${n} of 100` }, Array.from({ length: 100 }, (_, i) => el('i', { className: i < n ? cls : '' })));
function riskTool() {
  const R = S.risk, m = RISK[R.m], lo = Math.log(.7), hi = Math.log(9), X = v => (Math.log(v) - lo) / (hi - lo) * 100, out = el('div'), v = el('output', {});
  const fill = () => { const [h, a, b, flag] = m[R.o], r = R.r / 100, w = raise(r, h); v.textContent = R.r + '%'; out.replaceChildren(el('div', { className: 'dotsets' }, el('div', {}, el('p', {}, el('b', { textContent: 'Without the marker: ' }), `${R.r} of 100`), hundred(R.r, 'a')), el('div', {}, el('p', {}, el('b', { textContent: 'With the marker: ' }), flag ? 'no clear difference' : `about ${pct(w)} of 100`), flag ? el('p', { className: 'small', textContent: flag === 1 ? 'The estimate was 1.29, but it did not hold up after correction for the number of tests. No picture is drawn from it.' : 'The interval includes 1, so the data also fit no difference. No picture is drawn from it.' }) : hundred(Math.round(w * 100), 'b'))), flag ? '' : el('p', { className: 'small', textContent: `Hazard ratio ${h.toFixed(2)}, 95% CI ${a.toFixed(2)} to ${b.toFixed(2)}. With that range, the second number could be ${pct(raise(r, a))} to ${pct(raise(r, b))} of 100.` })); };
  fill();
  return el('div', {}, el('p', { textContent: 'A review of 94 studies compared people with and without each marker. The hazard ratio says how many times faster events happen in the first group. It says nothing about how common they are. Choose a marker.' }),
    el('div', { className: 'btns' }, Object.entries(RISK).map(([k, q]) => el('button', { type: 'button', textContent: q.t, 'aria-pressed': R.m === k, onclick: () => { R.m = k; panel(); } }))),
    el('table', { className: 'look forest' }, el('tbody', {}, Object.entries(OUT).map(([k, t]) => { const [h, a, b, flag] = m[k]; return el('tr', {}, el('th', { scope: 'row', textContent: t }), el('td', { textContent: `${h.toFixed(2)} (${a.toFixed(2)} to ${b.toFixed(2)})${flag ? ', not clear' : ''}` }), el('td', {}, el('div', { className: 'fr', 'aria-hidden': 'true' }, el('s', { style: `left:${X(1)}%` }), el('i', { style: `left:${X(a)}%;width:${X(b) - X(a)}%` }), el('u', { style: `left:${X(h)}%` })))); }))),
    el('p', { className: 'small', textContent: `Hazard ratio and 95% confidence interval, ${m.of}. The thin line marks 1, no difference.` }),
    el('h3', { style: 'margin-top:26px', textContent: 'Turn it into people' }), el('p', { textContent: 'The same ratio means a lot or a little, depending on where you start. Set the risk that a similar person without the marker would have. It is your number, not one from the studies.' }),
    el('div', { className: 'btns' }, Object.entries(OUT).map(([k, t]) => el('button', { type: 'button', textContent: t, 'aria-pressed': R.o === k, onclick: () => { R.o = k; panel(); } }))),
    el('div', { className: 'time' }, el('label', { for: 'base' }, 'Starting risk over the same period: ', v), el('input', { type: 'range', id: 'base', min: 1, max: 30, value: R.r, oninput: e => { R.r = +e.target.value; fill(); } })), out, el('p', { className: 'small', textContent: 'This assumes the same follow-up time for both groups, a ratio that never changes, and no deaths from other causes. The ratio is a link between groups. It does not prove that the marker causes the event.' }),
    mores([['How solid is this?', 'The studies differed in who was scanned, how long they were followed and what they adjusted for. “Extensive” meant different things: the top half, third, quarter or fifth, or a moderate to severe grade. The picture above is for teaching, not for telling one person their risk.'], ['Why bleeding is included', 'All three markers went with more brain hemorrhage and more ischemic stroke. The interval for hemorrhage is wide, because there were few of them.'], ['Perivascular spaces', 'There were too few studies to give a number.'], ['What counts as an infarct here', 'Any brain infarct seen on MRI in people without a known stroke. That is wider than lacunes: it includes infarcts of other sizes and places.']]));
}
const dotsTool = () => el('div', { className: 'dotsets' }, el('div', {}, el('p', {}, el('b', { textContent: 'No silent infarct: ' }), '16 of 798 developed dementia, 2 of 100'), hundred(2, 'a')), el('div', {}, el('p', {}, el('b', { textContent: 'Silent infarct: ' }), '14 of 217 developed dementia, 6 of 100'), hundred(6, 'b')), el('p', { className: 'small', style: 'grid-column:1/-1', textContent: 'These are plain counts, rounded to whole people. The two groups also differed in age and other things. Seen the other way, 94 of 100 people with a silent infarct did not develop dementia in those years.' }));
const wordsTool = () => el('div', { className: 'list', style: 'margin-top:14px' }, WORDS.flatMap(([t, a, b], i) => [el('button', { type: 'button', textContent: t, 'aria-expanded': S.word === i, 'aria-pressed': S.word === i, onclick: () => { S.word = S.word === i ? null : i; panel(); } }), S.word === i ? el('div', {}, el('p', {}, el('b', { textContent: 'It means: ' }), a), el('p', {}, el('b', { textContent: 'Keep in mind: ' }), b)) : null]));

/* ---------- practice ---------- */
const TITLES = { find: 'Find it', name: 'Name it', faz: 'Grade the white matter', q: 'What does it mean?' };
const steps = c => ['find', 'name', ...(c.faz ? ['faz'] : []), 'q'], record = () => window.Neurountangled?.load?.(CASES.filter(c => done[c.id] != null).map(c => [c.id, done[c.id] / maxOf(c)]));
const say = (pts, max, t) => el('p', {}, el('b', { className: pts === max ? 'ok' : pts ? '' : 'bad', textContent: pts === max ? 'Correct. ' : pts ? 'Partly. ' : 'Not quite. ' }), t);
function startCase() { const c = item(); Object.assign(S, { res: {}, step: 0, tap: null, faz: {} }); setView({ ...c.view, ask: true, marks: [] }); }
/* the slices on which a target is marked: the middle ones, where it is clear */
const span = ([a, b]) => { const l = Array.from({ length: b - a + 1 }, (_, i) => a + i); return l.length > 2 ? l.slice(1, -1) : l; };
function answer(k, r) {
  const c = item(), st = steps(c); S.res[k] = r; S.step++; const g = S.V[0];
  if (k === 'find') { g.ask = false; g.tap = null; g.marks = [...c.hit.slice(0, c.ring), ...(c.doubt || [])].flatMap(h => span(h).map(z => [z, h[2], h[3], c.ring ? h[4] : 0])); g.zoom = !c.ring; g.z = c.best; S.mark = true; view(); }
  if (k === 'name' && !c.hit.length) { g.marks = c.decoy.map(h => [(h[0] + h[1]) >> 1, h[2], h[3], 0]); g.neutral = true; g.z = c.best; S.mark = true; g.zoom = 1; view(); }
  if (S.step === st.length) { done[c.id] = Math.max(done[c.id] ?? 0, total(c, S.res)); save(KEY, done); window.Neurountangled?.done?.(c.id, total(c, S.res) / maxOf(c)); strip(); }
  panel();
}
/* The first step that went wrong. */
function debrief(c, R) {
  const d = DEBRIEFS[c.id], low = i => { const t = NAMES.find(n => n[0] === i)[1]; return t[0].toLowerCase() + t.slice(1); }; if (!d) return null;
  const missed = !R.find.pts ? c.hit.length ? `The finding itself. ${R.find.tap ? 'You marked another place.' : 'You saw none.'} It is in the ${c.at}, easiest to see on slice ${slice(c.best)}.` : 'You marked a place on a scan without a definite focal marker. Follow a spot one slice up and down before you name it.'
    : R.find.pts < 2 ? 'The clearer spot. You marked one that stays uncertain.'
    : R.name.pts < 2 ? `The name. You chose “${low(R.name.id)}”, and “${low(c.name)}” fits better.`
    : !R.q.pts ? `What it means. You chose “${c.q[1][R.q.i]}”, and the better answer is “${c.q[1][c.q[2]]}”.`
    : R.faz && R.faz.pts < 2 ? 'The grade of the white matter change. Look at the two regions one at a time.' : 'Nothing. You found it, named it and knew what it means.';
  return window.Neurountangled?.debrief?.({ id: c.id, most: d.most, missed, other: d.other, skills: { find: R.find.pts > 0, marker: R.name.pts > 0 }, to: d.to });
}
const slice = z => z - SCANS[item().view.scan].z0 + 1;
function casePanel() {
  const c = item(), st = steps(c), R = S.res, end = S.step >= st.length, name = NAMES.find(n => n[0] === c.name)[1].toLowerCase();
  const DO = {
    find: () => [el('p', { className: 'hint', textContent: 'Scroll through every slice and every scan. Tap the most important small finding. If there is no definite focal marker, say so.' }), el('p', { className: 'small keys', textContent: 'Keyboard: move to the scan with Tab. Arrow keys change the slice, Shift with an arrow key moves the cross, and Enter marks the place.' }), el('div', { className: 'btns' }, btn(S.tap ? `Check my mark on slice ${slice(S.tap[2])}` : 'Tap the scan to mark it', () => answer('find', { pts: gradeFind(c, S.tap), tap: S.tap }), 'go', !S.tap), btn('No definite focal marker', () => answer('find', { pts: gradeFind(c, null), tap: null })))],
    name: () => [el('p', { className: 'hint', textContent: c.hit.length ? 'Look at the marked place on each scan. What is it?' : 'Taking the whole scan together, what would you call it?' }), el('div', { className: 'reads' }, NAMES.map(([id, t]) => btn(t, () => answer('name', { pts: gradeName(c, id), id }))))],
    faz: () => [el('p', { className: 'hint', textContent: 'Go back to FLAIR and scroll. Give one Fazekas grade for each region.' }), ...['pv', 'deep'].map(k => el('div', { role: 'group', 'aria-label': FAZ[k][0] }, el('p', {}, el('b', { textContent: FAZ[k][0] })), el('div', { className: 'reads' }, FAZ[k][1].map((t, g) => el('button', { type: 'button', textContent: `${g}: ${t}`, 'aria-pressed': S.faz[k] === g, onclick: () => { S.faz[k] = g; panel(); } }))))), el('div', { className: 'btns' }, btn('Check my grades', () => answer('faz', { pts: gradeFaz(c, S.faz), g: { ...S.faz } }), 'go', S.faz.pv == null || S.faz.deep == null))],
    q: () => [el('p', { textContent: c.q[0] }), el('div', { className: 'btns', style: 'display:grid' }, order(c).map(i => btn(c.q[1][i], () => answer('q', { pts: i === c.q[2] ? 1 : 0, i }))))],
  }, DONE = {
    find: r => [say(r.pts, 2, c.hit.length ? r.tap && r.pts === 1 ? c.doubtText : r.pts ? `It is in the ${c.at}.` : `It is easiest to see on slice ${slice(c.best)}, which is now marked: ${c.at}.` : r.pts ? 'There is no lesion here that needs a name of its own.' : r.tap && decoyAt(c, ...r.tap) ? 'You marked the tip of the frontal horn. Go one slice down and it joins the ventricle.' : 'What you marked is normal for this age.')],
    name: r => [say(r.pts, 2, c.fair || c.name === 'cmb' ? c.why : `This is ${c.name === 'none' ? 'a scan with no definite focal marker and minimal white matter change' : c.name === 'pvs' ? 'a high number of perivascular spaces' : `a ${name}`}. ${c.why}`), r.pts < 2 && c.trap[r.id] ? el('p', { textContent: c.trap[r.id] }) : null],
    faz: r => [say(r.pts, 2, `Beside the ventricles: ${c.faz.pv.join(' or ')}. You said ${r.g.pv}. Deep: ${c.faz.deep.join(' or ')}. You said ${r.g.deep}.${c.faz.pv.length + c.faz.deep.length > 2 ? ' Where two grades are given, it lies between them and either counts.' : ''}`)],
    q: r => [say(r.pts, 1, `${c.q[1][c.q[2]]}. ${c.q[3]}`), refs(c.ref)],
  };
  const next = CASES.findIndex((x, i) => done[x.id] == null && i !== S.i.cases), all = CASES.every(x => done[x.id] != null);
  return [el('h2', { textContent: `Case ${S.i.cases + 1}: ${c.who}` }), el('p', { className: 'hint', textContent: c.ctx }), ...st.map((k, i) => { const r = R[k], on = S.step === i; return el('div', { className: 'step' + (r || on ? '' : ' shut') }, el('h3', {}, TITLES[k], r ? el('span', { textContent: `${r.pts} of ${k === 'q' ? 1 : 2}` }) : null), r ? DONE[k](r) : on ? DO[k]() : null); }),
    end ? el('div', { className: 'total', role: 'status' }, el('div', { className: 'score' }, String(total(c, R)), el('small', {}, ` of ${maxOf(c)}`)), all ? el('p', { textContent: `All eight cases: ${CASES.reduce((a, x) => a + done[x.id], 0)} of ${CASES.reduce((a, x) => a + maxOf(x), 0)}, counting your best try in each.` }) : null, debrief(c, R), el('div', { className: 'btns' }, btn('Next case', () => open(next >= 0 ? next : (S.i.cases + 1) % CASES.length), 'go'), btn('Try again', () => open(S.i.cases)), all ? btn('Clear my scores', () => { done = {}; save(KEY, done); open(0); }) : null)) : null];
}
/* the right answer is not always first, and the order stays the same for each case */
const order = c => { const k = CASES.indexOf(c) % 3, a = [1, 2]; a.splice(k, 0, 0); return a; };

/* ---------- moving around ---------- */
const strip = () => { const L = TABS[S.mode]; $('strip').style.setProperty('--s', L.length); $('strip').classList.toggle('few', S.mode === 'cases'); $('strip').replaceChildren(...L.map((x, i) => el('button', { type: 'button', 'aria-pressed': i === S.i[S.mode], onclick: () => open(i) }, S.mode === 'cases' ? `Case ${i + 1}` : x.short, S.mode === 'cases' && done[x.id] != null ? el('small', {}, `${done[x.id]}/${maxOf(x)}`) : null))); };
function open(i) {
  S.i[S.mode] = i; const x = item(); S.pick = null; strip(); if (phone()) { const b = $('strip').children[i], q = $('strip'); q.scrollLeft = b.offsetLeft - (q.clientWidth - b.offsetWidth) / 2; } $('work').classList.toggle('alone', S.mode === 'mean' || x.tool === 'score'); $('credit').hidden = x.fig == null;
  if (S.mode === 'cases') startCase();
  else if (x.draw) ({ map: drawMap, fate: drawFate, wall: drawWall })[x.draw]();
  else if (x.fig) { const b = fig(); b.dataset.img = 'real'; b.replaceChildren(el('img', { src: self.FIGS?.[x.fig] || `real/${x.fig}.webp`, alt: 'Three views of one brain at 7 tesla: T1 from above, T1 from the side, and FLAIR from above. Arrows and enlarged corners show a tiny spot in the cortex at the back of the right side, dark on T1 and bright on FLAIR.', style: 'width:100%;display:block' })); }
  else if (x.grade) { setView({ scan: x.grade[S.grade][0], seq: ['flair'], z: x.z }); }
  else if (x.view) { const v = [].concat(x.view).map(g => ({ ...g, neutral: S.mode === 'look', ...(x.ages ? { ages: x.ages, out: x.out, only: x.only ?? g.only } : {}) })); setView(v, S.mode === 'look' ? { mark: v.some(g => g.marks) } : {}); if (S.mode === 'learn' && x.view.some(g => g.marks?.[0]?.[3])) S.mark = false; }
  else setView([]), S.V = null, $('viewer').hidden = true;
  panel(); if (scrollY > 260) scrollTo({ top: 0 });
}
const mode = m => { S.mode = m; for (const b of $('mode').children) b.setAttribute('aria-pressed', b.dataset.v === m); open(S.i[m]); };
$('mode').onclick = e => { const b = e.target.closest('button'); if (b) mode(b.dataset.v); };
let was = phone(), late; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => { if (!S.V) return; if (phone() !== was) { was = phone(); for (const g of S.V) if (g.sel === 'all' && was) g.sel = g.seq[0]; view(); } else redraw(); }, 120); });
$('src').replaceChildren(...Object.values(SRC).map(([t, d]) => el('li', {}, t + '. ', el('a', { href: 'https://doi.org/' + d, target: '_blank', rel: 'noopener', textContent: 'doi:' + d }))));
record(); mode('learn'); document.fonts?.ready.then(() => redraw());
