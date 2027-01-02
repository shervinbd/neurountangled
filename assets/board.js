/* What the instructor's page and a PowerPoint slide share: the poll's questions, the link that carries a prepared poll, and the picture of a question with its votes */
import qrcode from 'qr';
export const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) if (v == null || v === false) continue; else if (a === 'text') e.textContent = v; else if (a.startsWith('on')) e[a] = v; else if (a === 'value' || a === 'checked') e[a] = v; else e.setAttribute(a, v === true ? '' : v); e.append(...k.flat().filter(x => x != null && x !== false)); return e; };
export const btn = (text, onclick, cls = 'btn', more = {}) => el('button', { type: 'button', class: cls, text, onclick, ...more });
export const qr = (text, label) => { const q = qrcode(0, 'L'); q.addData(text); q.make(); const b = el('div', { class: 'qr', role: 'img', 'aria-label': label }); b.innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); return b; };
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const copy = async (text, b, done = 'Copied') => { const was = b.textContent; try { await navigator.clipboard.writeText(text); b.textContent = done; } catch { b.textContent = 'Select the text and copy it'; } setTimeout(() => { b.textContent = was; }, 2200); };
const HOME = new URL('../', location.href);
/* A simulator shows a question in the middle of its case. In class it stands alone, so it is asked in the words that also carry the case (d in teach/questions.json) */
const alone = b => b.d ? { ...b, ...b.d } : b;
let bank; export const loadBank = () => bank ||= fetch(new URL('teach/questions.json' + new URL(import.meta.url).search, HOME)).then(r => r.json()).then(B => Object.fromEntries(Object.entries(B).map(([s, L]) => [s, L.map(alone)])));

/* A poll is { k: its secret key, t: a title, L: its questions }. A question is { r: 'simulator/id' } or the instructor's own { q, o, a }. */
export const newKey = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => b.toString(16).padStart(2, '0')).join('');
export const good = x => x.r || x.q.trim() && x.o.filter(o => o.trim()).length > 1;
const tidy = x => { const o = [], at = {}; x.o.forEach((t, i) => { if (t.trim()) { at[i] = o.length; o.push(t.trim()); } }); return { q: x.q.trim(), o, a: at[x.a] ?? null }; };
const mark = t => { let h = 5381; for (const c of t) h = Math.imul(h, 33) ^ c.charCodeAt(0); return (h >>> 0).toString(36); };
/* everything about one question; null when a simulator no longer has it */
export function question(x, n, B) {
  if (!x.r) { const t = tidy(x); return { id: `own/${n}-${mark(t.q + t.o)}`, ...t }; }
  const [slug, i] = x.r.split('/'), b = B[slug]?.find(b => b.i === i); return b ? { ...alone(b), id: x.r, slug } : null;
}
export function encodePoll({ k, t, L }) {
  const own = L.filter(x => !x.r).map(tidy); let n = 0;
  const p = new URLSearchParams({ k }); if (t) p.set('t', t); p.set('q', L.map(x => x.r ? x.r.replace('/', '*') : '!' + n++).join('_')); if (own.length) p.set('w', JSON.stringify(own.map(x => [x.q, x.o, x.a]))); return p.toString();
}
export function decodePoll(text) {
  try {
    const p = new URLSearchParams(text.replace(/^.*#/, '').replace(/^run=/, '')), k = p.get('k'), own = JSON.parse(p.get('w') || '[]');
    if (!/^[\w-]{32,64}$/.test(k)) return null;
    const L = p.get('q').split('_').slice(0, 40).map(x => { if (x[0] !== '!') return /^[\w-]+\*[\w-]+$/.test(x) ? { r: x.replace('*', '/') } : null; const [q, o, a] = own[x.slice(1)]; return { q: String(q).slice(0, 300), o: o.slice(0, 7).map(t => String(t).slice(0, 180)), a: Number.isInteger(a) ? a : null }; }).filter(Boolean);
    return L.length ? { k, t: (p.get('t') || '').slice(0, 120), L } : null;
  } catch { return null; }
}
const LICENSE = { CC0: 'publicdomain/zero/1.0/', 'CC BY 3.0': 'licenses/by/3.0/', 'CC BY 4.0': 'licenses/by/4.0/', 'CC BY-NC 3.0': 'licenses/by-nc/3.0/', 'CC BY-NC-SA 4.0': 'licenses/by-nc-sa/4.0/' };
export const sources = L => el('p', { class: 'credit' }, 'Sources: ', L.flatMap(([t, u], i) => [i ? ', ' : '', el('a', { href: u, target: '_blank', rel: 'noopener', text: t })]));
export const credit = ([who, url, license, changed]) => el('p', { class: 'credit' }, 'Pictures: ', el('a', { href: url, target: '_blank', rel: 'noopener', text: who }), ', ', el('a', { href: 'https://creativecommons.org/' + LICENSE[license], target: '_blank', rel: 'noopener', text: license }), changed ? `. ${changed}.` : '.');
/* The question with its votes. live: the server's record of it, or null before it is asked. note: what to say while the votes are hidden.
   was: the record of an earlier round. Both then stand under each answer, in percent, because not everyone may have voted twice */
export function board(q, live, { hide = false, note = 'The votes are hidden until you show them.', was = null } = {}) {
  const total = live?.counts.reduce((a, b) => a + b, 0) || 0, shown = live?.answer, part = (L, i) => { const n = L.counts.reduce((a, b) => a + b, 0); return n ? L.counts[i] / n * 100 : 0; };
  return el('div', { class: `mid${q.p ? ' pics' : ''}${q.s ? ' told' : ''}` },
    q.p && el('div', { class: `pictures n${q.p.length}` }, q.p.map(([f, t]) => el('figure', {}, el('img', { src: new URL(f, HOME).pathname, alt: t }), el('figcaption', { text: t }))), q.k && credit(q.k)),
    el('div', { class: 'ask' }, q.s && el('p', { class: 'story', text: q.s }), el('h2', { text: q.q }), !live && q.x && el('p', { class: 'needs', text: q.c || !q.slug ? 'Open the case first. The question needs its scan or exam.' : 'Open the simulator first. The question needs its exam.' }),
      el('ul', { class: 'bars' }, q.o.map((o, i) => { const n = live?.counts[i], r = shown && q.a === i; return el('li', { class: shown ? r ? 'right' : 'pale' : '' }, el('b', { text: r ? `${o} ✓` : o }), el('span', { text: !live || hide ? '' : was ? `${Math.round(part(was, i))}% → ${Math.round(part(live, i))}%` : n }), was && el('i', { class: 'was', style: `--w:${part(was, i)}%` }), el('i', { style: `--w:${hide || !total ? 0 : n / total * 100}%` })); })),
      live && hide && el('p', { class: 'soft small', text: note }), was && el('p', { class: 'soft small', text: `Before, ${plural(was.counts.reduce((a, b) => a + b, 0), 'vote')}. After, ${plural(total, 'vote')}.` }), shown && q.e && el('p', { class: 'why', text: q.e })));
}
/* Redraws without a jump: the bars grow from where they were */
export function grow(old, box) { box.querySelectorAll('.bars i').forEach((i, k) => { const to = i.style.getPropertyValue('--w'); if (old[k] != null && old[k] !== to) { i.style.setProperty('--w', old[k]); i.offsetWidth; i.style.setProperty('--w', to); } }); }
export const widths = box => [...box.querySelectorAll('.bars i')].map(i => i.style.getPropertyValue('--w'));
export const caseLink = q => q.slug && new URL(`simulators/${q.slug}/`, HOME).pathname + (q.c != null ? `?open=${encodeURIComponent(q.c)}` : '');
