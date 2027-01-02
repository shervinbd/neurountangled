/* What the teacher adds to a lecture: a pen and a board over the simulations, a question asked on the spot, and their own version of the lecture
   (parts shown or hidden, own points, notes, slides and questions). The version stays in this browser and travels as one file. */
import { el } from 'board';

/* ---------- where the version is kept ---------- */
const db = () => new Promise((ok, no) => { const r = indexedDB.open('neurountangled-lecture', 1); r.onupgradeneeded = () => r.result.createObjectStore('mine'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('mine', mode), r = f(t.objectStore('mine')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
const empty = () => ({ v: 1, on: {}, points: {}, notes: {}, add: [] });
const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', map = (o, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [k, f(v)]));
/* A file can come from anyone, so only the known fields are kept, and a picture has to be a picture */
export function clean(x) {
  if (!x || x.v !== 1 || !Array.isArray(x.add)) throw Error('file');
  return { v: 1, on: map(x.on, Boolean), points: map(x.points, v => str(v, 2000)), notes: map(x.notes, v => str(v, 5000)), add: x.add.slice(0, 60).map(a => { const o = (Array.isArray(a.o) ? a.o : []).slice(0, 6).map(t => str(t, 120)); return { id: str(a.id, 40), after: str(a.after, 40), kind: a.kind === 'poll' ? 'poll' : 'slide', t: str(a.t, 200), lines: str(a.lines, 2000), notes: str(a.notes, 5000), min: Math.min(30, Math.max(0, +a.min || 0)), img: /^data:image\/(jpeg|png|webp);base64,/.test(a.img) ? a.img : '', o, a: Number.isInteger(a.a) && a.a >= 0 && a.a < o.length ? a.a : null, why: str(a.why, 600) }; }) };
}
export const load = async id => { try { const m = await tx('readonly', s => s.get(id)); return m ? clean(m) : empty(); } catch { return empty(); } };
const save = (id, m) => tx('readwrite', s => s.put(m, id));

const rows = t => t.split('\n').map(x => x.trim()).filter(Boolean);
export const points = t => rows(t || '').length ? el('ul', { class: 'mine' }, rows(t).map(x => el('li', { text: x }))) : null;
const ready = a => a.kind === 'slide' ? a.t || a.lines || a.img : a.t && a.o.filter(Boolean).length > 1;
/* the lecture as this teacher gives it: each part with the minute it is planned for */
export function arrange(base, M) {
  const out = []; for (const s of base) { if (M.on[s.k] ?? !s.off) out.push(s); for (const a of M.add) if (a.after === s.k && ready(a)) out.push(own(a, s.q)); }
  let at = 0; for (const s of out) { s.at = at; at += s.min; } return out;
}
const own = (a, q) => ({ k: 'own-' + a.id, own: 1, q, t: a.t || 'Your part', min: a.min, notes: a.notes, run(c) {
  c.show('own', a.img ? el('div', { class: 'pic' }, el('img', { src: a.img, alt: '' })) : el('div', { class: 'blank' })); c.page(a.t || ' ', points(a.lines));
  if (a.kind === 'slide') return c.next(); const map = a.o.map((t, i) => [t, i]).filter(x => x[0]); c.poll({ id: 'own-' + a.id, q: a.t, o: map.map(x => x[0]), a: a.a == null ? null : Math.max(-1, map.findIndex(x => x[1] === a.a)), why: a.why });
} });

/* ---------- a pen for the stage, and a clean board ---------- */
const INK = [['Yellow', '#ffcf3f'], ['Red', '#ff5a5f'], ['Blue', '#3aa8ff'], ['Dark', '#1f0922']];
export function Pen(app) {
  const cv = el('canvas', { id: 'ink' }), bar = el('div', { id: 'pens', hidden: true, role: 'toolbar', 'aria-label': 'Pen' }), x = cv.getContext('2d'); app.append(cv, bar); let on = false, board = false, color = INK[0][1], cur = null; const ink = { stage: [], board: [] };
  const list = () => ink[board ? 'board' : 'stage'], line = s => { const w = cv.width, h = cv.height; x.strokeStyle = x.fillStyle = s.c; x.lineWidth = Math.max(3, w * .0042); x.lineCap = x.lineJoin = 'round'; x.beginPath(); s.p.forEach(([a, b], i) => i ? x.lineTo(a * w, b * h) : x.moveTo(a * w, b * h)); if (s.p.length < 2) { x.arc(s.p[0][0] * w, s.p[0][1] * h, x.lineWidth * .7, 0, 7); x.fill(); } else x.stroke(); };
  const draw = () => { x.clearRect(0, 0, cv.width, cv.height); list().forEach(line); };
  new ResizeObserver(() => { const k = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; draw(); }).observe(cv);
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.onpointerdown = e => { if (!on || e.button) return; cv.setPointerCapture(e.pointerId); cur = { c: color, p: [at(e)] }; list().push(cur); draw(); }; cv.onpointermove = e => { if (!cur) return; for (const q of e.getCoalescedEvents?.() || [e]) cur.p.push(at(q)); draw(); }; cv.onpointerup = cv.onpointercancel = () => { cur = null; };
  const B = (t, f, p) => el('button', { type: 'button', text: t, 'aria-pressed': p == null ? null : String(p), onclick: f });
  const paint = () => { cv.className = `${on ? 'on' : ''}${board ? ' board' : ''}`; bar.hidden = !on; bar.replaceChildren(...INK.filter((c, i) => board ? i : i < 3).map(([n, c]) => el('button', { type: 'button', class: 'dot', style: `--d:${c}`, title: n, 'aria-label': n, 'aria-pressed': String(c === color), onclick: () => { color = c; paint(); } })), B('Undo', () => { list().pop(); draw(); }), B('Erase all', () => { list().length = 0; draw(); }), B(board ? 'Back to the simulation' : 'Clean board', () => P.board()), B('Done', () => P.off())); draw(); };
  const P = { get on() { return on; }, pen() { if (on) return P.off(); on = true; board = false; if (color === INK[3][1]) color = INK[0][1]; paint(); }, board() { board = !board; on = true; color = board ? INK[3][1] : INK[0][1]; paint(); }, off() { on = board = false; paint(); }, wipe() { ink.stage.length = 0; on = board = false; paint(); } }; return P;
}

/* ---------- a question that nobody planned ---------- */
export function askNow(done) {
  const q = el('input', { type: 'text', maxlength: 200, placeholder: 'You can leave this empty and say it aloud' }), o = ['A', 'B', 'C', 'D'].map((t, i) => el('input', { type: 'text', maxlength: 120, value: i < 4 ? t : '', 'aria-label': `Answer ${i + 1}` }));
  return [el('h2', { text: 'Ask the class now' }), el('label', { class: 'field' }, 'Your question', q), el('p', { class: 'soft', text: 'The answers. Clear the ones that you do not need.' }), el('div', { class: 'four' }, o), el('p', {}, el('button', { type: 'button', class: 'go', text: 'Show it', onclick: () => { const a = o.map(x => x.value.trim()).filter(Boolean); if (a.length > 1) done({ q: q.value.trim() || 'What do you think?', o: a }); } }))];
}

/* ---------- the teacher's version of the lecture ---------- */
async function shrink(f) { const im = await createImageBitmap(f), k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = el('canvas'); c.width = im.width * k; c.height = im.height * k; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .88); }
export function editor(id, title, minutes, base, M, changed) {
  let pick = base[0].k, late = 0; const left = el('div', { class: 'plist' }), right = el('div', { class: 'edit' }), msg = el('span', { class: 'soft', role: 'status' }), sum = el('b');
  const store = () => { clearTimeout(late); msg.textContent = ''; late = setTimeout(() => save(id, M).then(() => { msg.textContent = 'Saved in this browser'; }, () => { msg.textContent = 'This browser cannot save it. Download the file to keep your version.'; }), 400); changed(); total(); }, total = () => { const n = arrange(base, M).reduce((a, s) => a + s.min, 0); sum.textContent = `${n} of ${minutes} minutes planned`; sum.className = n > minutes ? 'warn' : ''; };
  const field = (label, value, set, big, more = {}) => el('label', { class: 'field' }, label, el(big ? 'textarea' : 'input', { type: big ? null : 'text', rows: big || null, value, oninput: e => { set(e.target.value); store(); }, ...more })), bt = (t, f, c = 'alt') => el('button', { type: 'button', class: c, text: t, onclick: f });
  const add = kind => { const at = M.add.find(a => 'own-' + a.id === pick), a = { id: Math.random().toString(36).slice(2, 10), after: at ? at.after : pick, kind, t: '', lines: '', notes: '', min: 2, img: '', o: kind === 'poll' ? ['', '', '', ''] : [], a: null, why: '' }; M.add.splice(at ? M.add.indexOf(at) + 1 : M.add.length, 0, a); pick = 'own-' + a.id; store(); draw(); right.querySelector('input')?.focus(); };
  function draw() {
    const row = (k, t, min, on, mine) => el('li', { class: `${k === pick ? 'here' : ''}${mine ? ' own' : ''}` }, mine ? el('i', { text: '+' }) : el('input', { type: 'checkbox', checked: on, 'aria-label': `Show: ${t}`, onchange: e => { M.on[k] = e.target.checked; store(); } }), el('button', { type: 'button', onclick: () => { pick = k; draw(); } }, t, el('small', { text: `${min} min` })));
    const top = left.scrollTop; left.replaceChildren(el('ul', {}, base.flatMap(s => [row(s.k, s.t, s.min, M.on[s.k] ?? !s.off), ...M.add.filter(a => a.after === s.k).map(a => row('own-' + a.id, a.t || (a.kind === 'poll' ? 'Your question' : 'Your slide'), a.min, 1, 1))]))); left.scrollTop = top;
    const s = base.find(s => s.k === pick), a = M.add.find(a => 'own-' + a.id === pick), plus = el('div', { class: 'plus' }, bt('Add a slide after this', () => add('slide')), bt('Add a question after this', () => add('poll')));
    if (s) return right.replaceChildren(el('h3', { text: s.t }), s.off ? el('p', { class: 'soft', text: 'An extra part. Tick it to use it.' }) : '', field('Your points, one on each line. The class sees them on this part.', M.points[s.k] || '', v => { M.points[s.k] = v; }, 4), field('Your notes. Only you see them, above the ones that are there.', M.notes[s.k] || '', v => { M.notes[s.k] = v; }, 4), plus);
    const pic = el('div', { class: 'thumb' }), shown = () => pic.replaceChildren(a.img ? el('img', { src: a.img, alt: 'Your picture' }) : '', el('label', { class: 'alt file' }, a.img ? 'Change the picture' : 'Add a picture', el('input', { type: 'file', accept: 'image/*', onchange: async e => { try { a.img = await shrink(e.target.files[0]); store(); shown(); } catch { msg.textContent = 'That picture could not be read.'; } } })), a.img && bt('Remove it', () => { a.img = ''; store(); shown(); })); shown();
    right.replaceChildren(field(a.kind === 'poll' ? 'Your question' : 'Title', a.t, v => { a.t = v; const b = left.querySelector('.here button'); b.firstChild.textContent = v || 'Your part'; }, 0, { maxlength: 200 }),
      a.kind === 'poll' ? el('div', { class: 'answers' }, el('p', { class: 'soft', text: 'Answers. Mark the right one, or none.' }), a.o.map((t, i) => el('div', {}, el('input', { type: 'radio', name: 'right', checked: a.a === i, 'aria-label': `Answer ${i + 1} is right`, onclick: e => { if (a.a === i) { a.a = null; e.target.checked = false; } else a.a = i; store(); } }), el('input', { type: 'text', maxlength: 120, value: t, 'aria-label': `Answer ${i + 1}`, oninput: e => { a.o[i] = e.target.value; store(); } }))), field('Why, shown with the answer', a.why, v => { a.why = v; }, 2)) : field('Points, one on each line', a.lines, v => { a.lines = v; }, 4),
      pic, field('Your notes', a.notes, v => { a.notes = v; }, 3), field('Minutes', a.min, v => { a.min = Math.min(30, Math.max(0, +v || 0)); }, 0, { type: 'number', min: 0, max: 30 }), el('div', { class: 'plus' }, bt('Add a slide after this', () => add('slide')), bt('Add a question after this', () => add('poll')), bt('Delete this part', () => { M.add.splice(M.add.indexOf(a), 1); pick = a.after; store(); draw(); })));
  }
  const down = () => { const u = URL.createObjectURL(new Blob([JSON.stringify(M)], { type: 'application/json' })), l = el('a', { href: u, download: `${id}-my-version.json` }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); };
  const up = el('label', { class: 'alt file' }, 'Open a version', el('input', { type: 'file', accept: '.json,application/json', onchange: async e => { try { const n = clean(JSON.parse(await e.target.files[0].text())); for (const k in n) M[k] = n[k]; pick = base[0].k; store(); draw(); } catch { msg.textContent = 'That file is not a version of a lecture.'; } } }));
  draw(); total(); return [el('div', { class: 'mhead' }, el('h2', { text: 'Make it yours' }), sum, msg), el('div', { class: 'mbody' }, left, right), el('div', { class: 'mfoot' }, bt('Download my version', down), up, el('span', { class: 'soft', text: 'Download it here and open it on the lecture room computer. Your slides and pictures are not sent anywhere. A question goes to the phones when you open its vote.' }))];
}
