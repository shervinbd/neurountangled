/* A lecture that a teacher built: what it is made of, where it is kept, how it travels in a link, and how it becomes scenes for the live lecture.
   { v: 1, id, title, by, who, goal: minutes, parts: [{ id, step: 0 to 4, kind, min, points, notes, ... }] }
   kind part: r, a ready-made part. site: url and t, any place in a simulator. bank: r, a question of the site. slide: t, lines, img. poll: t, o, a, why, img */
import { el, credit, question } from 'board';
import { LECTURES } from 'lecture';
import { STEPS, PIECES, REASON } from 'pieces';

export const WHO = ['Medical students', 'Residents', 'Fellows and practicing physicians', 'Nurses and stroke teams', 'Other learners'], GOALS = [15, 30, 45, 60, 90];
export const newId = () => Math.random().toString(36).slice(2, 10).padEnd(8, '0'), ROOT = new URL('../../', location.href);
export const blank = () => ({ v: 1, id: newId(), title: '', by: '', who: WHO[0], goal: 45, parts: [] });

/* ---------- kept in this browser ---------- */
const db = () => new Promise((ok, no) => { const r = indexedDB.open('neurountangled-built', 1); r.onupgradeneeded = () => r.result.createObjectStore('lectures'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('lectures', mode), r = f(t.objectStore('lectures')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
export const get = id => tx('readonly', s => s.get(id)).then(x => x ? clean(x) : null), put = (x, id = x.id) => tx('readwrite', s => s.put({ ...x, at: Date.now() }, id)), drop = id => tx('readwrite', s => s.delete(id));
export const all = () => tx('readonly', s => s.getAll()).then(L => L.filter(x => x?.id !== 'look').sort((a, b) => b.at - a.at));

/* ---------- a lecture from a file or a link can come from anyone, so only the known fields are kept ---------- */
const str = (x, n) => typeof x === 'string' ? x.slice(0, n) : '', int = (x, a, z, or) => Number.isInteger(x) ? Math.min(z, Math.max(a, x)) : or;
const PLACE = /^(?:simulators\/[\w-]+\/|trials\/)(?:\?(?:open|go)=[\w%.~!*'()-]*)?$/;
export function clean(x) {
  if (!x || x.v !== 1 || !Array.isArray(x.parts)) throw Error('file'); const seen = new Set();
  const parts = x.parts.slice(0, 80).map(p => {
    if (!p) return null; let id = /^\w{1,12}$/.test(p.id) ? p.id : newId(); if (seen.has(id)) id = newId(); seen.add(id);
    const base = { id, step: int(p.step, 0, 4, 1), kind: p.kind, min: int(p.min, 0, 60, 2), points: str(p.points, 2000), notes: str(p.notes, 5000) }, img = /^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(p.img) ? p.img : '';
    if (p.kind === 'part') return Object.hasOwn(PIECES, p.r) ? { ...base, r: p.r } : null;
    if (p.kind === 'site') return PLACE.test(p.url) ? { ...base, url: p.url, t: str(p.t, 160), sub: str(p.sub, 160) } : null;
    if (p.kind === 'bank') return /^[\w-]+\/[\w-]+$/.test(p.r) ? { ...base, r: p.r, t: str(p.t, 300) } : null;
    if (p.kind === 'slide') return { ...base, t: str(p.t, 200), lines: str(p.lines, 2000), img };
    if (p.kind !== 'poll') return null; const o = (Array.isArray(p.o) ? p.o : []).slice(0, 6).map(t => str(t, 120)); return { ...base, t: str(p.t, 300), o, a: int(p.a, 0, o.length - 1, null), why: str(p.why, 600), img };
  }).filter(Boolean).sort((a, b) => a.step - b.step);
  return { v: 1, id: /^\w{1,12}$/.test(x.id) ? x.id : newId(), title: str(x.title, 120), by: str(x.by, 120), who: WHO.includes(x.who) ? x.who : WHO[0], goal: GOALS.includes(x.goal) ? x.goal : 45, parts, at: +x.at || 0 };
}

/* ---------- in a link. Own pictures do not fit into one ---------- */
const pipe = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
export const pictures = C => C.parts.filter(p => p.img).length;
const small = C => ({ v: 1, id: C.id, title: C.title, by: C.by, who: C.who, goal: C.goal, parts: C.parts.map(p => Object.fromEntries(Object.entries(p).filter(([k, v]) => k !== 'img' && v !== '' && v != null))) });
export async function encode(C) { const b = await pipe(new TextEncoder().encode(JSON.stringify(small(C))), new CompressionStream('deflate-raw')); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export async function decode(t) { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const b = await pipe(Uint8Array.from(s, c => c.charCodeAt(0)), new DecompressionStream('deflate-raw')); if (b.length > 1e6) throw Error('file'); return clean(JSON.parse(new TextDecoder().decode(b))); }

/* ---------- names, and what is ready to be shown ---------- */
export const nameOf = p => p.kind === 'part' ? PIECES[p.r][0] : p.t.trim() || (p.kind === 'slide' ? 'Your slide' : 'Your question');
export const ready = p => p.kind === 'slide' ? !!(p.t.trim() || p.lines.trim() || p.img) : p.kind === 'poll' ? !!p.t.trim() && p.o.filter(t => t.trim()).length > 1 : true;
export const votes = p => p.kind === 'bank' || p.kind === 'poll' || p.kind === 'part' && !!PIECES[p.r][4]?.vote;
let bank; export const loadBank = () => bank ||= fetch(new URL('teach/questions.json' + new URL(import.meta.url).search, ROOT)).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { bank = null; throw e; });

/* ---------- the scenes ---------- */
const rows = t => t.split('\n').map(x => x.trim()).filter(Boolean), list = t => rows(t).length ? el('ul', { class: 'mine' }, rows(t).map(x => el('li', { text: x }))) : null;
const words = (small, big, L) => el('div', { class: `card talk${big.length + (L?.length || 0) * 30 > 230 ? ' long' : ''}` }, small && el('p', { class: 'soft', text: small }), el('blockquote', { text: big }), L?.length ? el('ul', {}, L.map(x => el('li', { text: x }))) : null);
const picture = src => el('div', { class: 'pic' }, el('img', { src, alt: '' }));
const BARS = '#neurountangled-bar,#neurountangled-strip{display:none!important}';
function sceneOf(C, p, n, B) {
  const id = 'own-' + p.id, base = { k: id, t: nameOf(p), min: p.min, q: 0, notes: '' }, step = STEPS[p.step].name;
  if (p.kind === 'part') {
    const [src, k] = p.r.split('/'), S = LECTURES[src].scenes.find(s => s.k === k), at = r => C.parts.findIndex(x => x.r === r), more = PIECES[p.r][4] || {}, back = more.back && at(more.back) > n, before = more.needs && at(more.needs) >= 0 && at(more.needs) < n;
    // the boxes at the bottom belong to the lecture that this part comes from. Its questions get names of their own, because several parts call theirs "final"
    const mine = c => Object.create(c, { fill: { value() { } }, clear: { value() { } }, poll: { value(P) {
      const Q = { ...P, id: `${src}-${P.id}` }; if (P.prior) Q.prior = before ? `${src}-${P.prior}` : undefined;
      if (P.hold && !back) { delete Q.hold; [Q.whyb, Q.why] = REASON[p.r] || []; } return c.poll(Q);
    } } });
    return { ...base, notes: S.notes, pre: S.pre && (c => S.pre(mine(c))), run(c) { S.run(mine(c)); } };
  }
  if (p.kind === 'site') return { ...base, notes: 'This part is live. Everything in it works as on the site.\n\nThe large button goes on to the next part.', run(c) {
    c.frame(id, new URL(p.url, ROOT).href, { title: p.t, base: 1180, css: BARS }); c.show(id); c.later(() => c.drop(id)); c.page(p.t, p.sub && c.p(p.sub, 'soft'));
    const app = document.getElementById('app'), small = el('button', { type: 'button', class: 'alt back', text: 'Make it smaller', onclick: () => { app.classList.remove('large'); small.remove(); } }); c.later(() => small.onclick());
    c.next(c.alt('Make it larger', () => { app.classList.add('large'); app.append(small); }));
  } };
  if (p.kind === 'bank') { const q = question({ r: p.r }, 0, B); if (!q) return null; return { ...base, notes: q.e || '', run(c) {
    c.show(id, q.p ? el('div', { class: 'figs' }, el('div', {}, q.p.map(([f, t]) => el('figure', {}, el('img', { src: new URL(f, ROOT).href, alt: t }), el('figcaption', { text: t })))), q.k && credit(q.k)) : words(q.s ? 'The case' : step, q.s || q.q)); c.page(q.q, q.p && q.s && c.p(q.s)); c.poll({ id, q: q.q, o: q.o, a: q.a, why: q.e, know: q });
  } }; }
  if (p.kind === 'slide') return { ...base, run(c) { const L = rows(p.lines); const w = p.img ? picture(p.img) : words('', p.t || ' ', L); if (!p.img) w.classList.add('slide'); c.show(id, w); c.page(p.img ? p.t || ' ' : ' ', p.img && list(p.lines)); c.next(); } };
  return { ...base, run(c) { const map = p.o.map((t, i) => [t.trim(), i]).filter(x => x[0]), a = map.findIndex(x => x[1] === p.a); c.show(id, p.img ? picture(p.img) : words(step, p.t)); c.page(p.img ? p.t : 'What do you think?'); c.poll({ id, q: p.t, o: map.map(x => x[0]), a: a < 0 ? null : a, why: p.why }); } };
}
/* C as the live lecture needs it. look: one part alone, for a preview. edit: the address of the builder, or '' when this copy cannot be changed */
export async function lecture(C, { look, edit = '', notes } = {}) {
  const parts = C.parts.filter(ready), src = [...new Set(parts.filter(p => p.kind === 'part').map(p => p.r.split('/')[0]))], [B] = await Promise.all([parts.some(p => p.kind === 'bank') ? loadBank() : {}, ...src.map(s => import('from-' + s))]);
  const used = STEPS.map((s, i) => i).filter(i => parts.some(p => p.step === i)), CC = { ...C, parts }, made = parts.map((p, n) => { const s = sceneOf(CC, p, n, B); if (s) s.q = used.indexOf(p.step) + 1; return s; }).filter(Boolean);
  const first = { k: 'start', t: 'Before the class', min: 0, notes: 'Put this window on the projector and keep these notes on your own screen.\n\nStart polls once. One code works for the whole lecture. Without polls, every vote works with raised hands.\n\nKeys: arrows or a clicker, D pen, B board, V ask, N these notes, F full screen.', run(c) {
    const front = words(C.by ? `With ${C.by}` : '', C.title || 'Your lecture', []); front.classList.add('front'); c.show('cover', front); c.page(used.length > 1 ? 'Today' : 'Welcome', used.length > 1 && el('ol', { class: 'today' }, used.map(i => el('li', { text: STEPS[i].name })))); const box = el('div'); c.add(box); const draw = () => box.replaceChildren(c.polls ? c.joinBox() : ''); draw();
    const foot = () => c.go('Begin', () => c.go_(1), !c.polls && c.alt('Start polls', async () => { try { await c.openPolls(); draw(); foot(); } catch { box.replaceChildren(c.p('The polls are not answering. Raised hands work too.', 'why')); } })); foot();
  } };
  if (look) document.documentElement.classList.add('look'); const scenes = look ? made : [first, ...made]; let at = 0; for (const s of scenes) { s.at = at; at += s.min; } const of = k => Object.fromEntries(parts.map(p => ['own-' + p.id, p[k]]));
  return { id: 'built-' + C.id, title: C.title || 'Your lecture', minutes: at, questions: used.map(i => STEPS[i].name), summary: [], scenes, own: { points: Object.fromEntries(parts.filter(p => p.kind !== 'slide').map(p => ['own-' + p.id, p.points])), notes: of('notes') }, edit, notes,
    sources: () => [el('h2', { text: 'Sources and credits' }), el('p', { text: `${C.by ? `Put together by ${C.by}. ` : ''}The ready-made parts, simulators and questions come from Neurountangled. Slides and questions of the teacher’s own are the teacher’s. For education only.` }), ...src.map(s => el('details', {}, el('summary', { text: `Parts from “${LECTURES[s].title}”` }), LECTURES[s].sources().slice(1))), parts.some(p => p.kind === 'site' || p.kind === 'bank') && el('p', { text: 'Each simulator lists its own sources at the bottom of its page.' })].filter(Boolean) };
}
