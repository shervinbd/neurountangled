/* Assignments and results travel inside the link itself, after the #, and browsers do not send that part to a server.
   An assignment: { title, due: 'YYYY-MM-DD', note, r: where its results go (assets/report.js), items: [{ sim, ids }, { sim, n }, { sim }] }  which means these cases, any n of them, or all of it */
export function encode(a) {
  const c = a.items.map(x => x.sim + (x.ids ? '*' + x.ids.join('.') : x.n ? '*~' + x.n : '')).join('_'), p = new URLSearchParams();
  if (a.title) p.set('t', a.title); if (a.due) p.set('d', a.due); if (a.note) p.set('m', a.note); p.set('c', c); if (a.r) p.set('r', a.r); return p.toString();
}
export function decode(hash, C) {
  const p = new URLSearchParams(hash.replace(/^#/, '')), items = []; let lost = 0;
  for (const part of (p.get('c') || '').split('_').filter(Boolean)) {
    const [sim, what] = part.split('*'), k = Object.hasOwn(C, sim) && C[sim]; if (!k) { lost++; continue; }
    if (what?.[0] === '~') { const n = Math.max(1, Math.min(99, parseInt(what.slice(1), 10) || 1)); items.push({ sim, n }); }
    else if (what && k.cases) { const ids = [...new Set(what.split('.'))], ok = ids.filter(i => k.cases.some(c => c[0] === i)); lost += ids.length - ok.length; if (ok.length) items.push({ sim, ids: ok }); }
    else items.push({ sim });
  }
  const due = p.get('d') || ''; return { title: (p.get('t') || '').slice(0, 120), due: /^\d{4}-\d\d-\d\d$/.test(due) ? due : '', note: (p.get('m') || '').slice(0, 600), items, lost, r: /^[0-9a-f]{20}$/.test(p.get('r') || '') ? p.get('r') : '' };
}
/* one row for each thing to do */
export function tasks(a, C, sims) {
  return a.items.flatMap(x => {
    const s = sims.find(s => s.slug === x.sim), k = C[x.sim]; if (!s) return [];
    if (k.cases) return (x.ids || k.cases.map(c => c[0])).map(id => ({ s, id, name: k.cases.find(c => c[0] === id)[1] }));
    const n = Math.min(x.n || s.total, s.total); return [{ s, n, name: n >= s.total ? (k.kind === 'whole' ? `The whole case, ${s.total} parts` : `All ${s.total} ${s.of}`) : `Any ${n} of ${s.total} ${s.of}` }];
  });
}
export const link = t => `simulators/${t.s.slug}/${t.id != null ? `?open=${encodeURIComponent(t.id)}` : ''}`;
export function progress() { try { return JSON.parse(localStorage.getItem('neurountangled-progress'))?.sims || {}; } catch { return {}; } }
export const did = (t, P) => { const it = P[t.s.slug]?.items || {}; return t.id != null ? Object.hasOwn(it, t.id) : Object.keys(it).length >= t.n; };
export const count = (t, P) => Math.min(t.n || 1, Object.keys(P[t.s.slug]?.items || {}).length);

/* what a learner's page reports for these tasks, and the same turned back into one yes or no for each task */
export const wanted = T => { const w = {}; for (const t of T) if (t.id != null) (w[t.s.slug] ||= []).push(t.id); else w[t.s.slug] = t.n; return w; };
export const doneOf = (T, d) => T.map(t => { const x = Object.hasOwn(d, t.s.slug) ? d[t.s.slug] : 0; return +(t.id != null ? Array.isArray(x) && x.includes(t.id) : x >= t.n); });

/* a short name for one assignment, so that results can be matched to it */
export const keyOf = a => { let h = 2166136261; for (const c of encode({ ...a, note: '', r: '' })) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0).toString(36); };
/* Results say what was finished, never a score */
export const encodeResult = r => new URLSearchParams({ who: r.who, t: r.title, k: r.key, on: r.on, x: r.done.map(d => d ? 1 : 0).join('') }).toString();
export function decodeResult(t) {
  const p = new URLSearchParams(t), x = p.get('x') || '', who = (p.get('who') || '').trim().slice(0, 60), on = p.get('on') || '';
  return /^[01]{1,600}$/.test(x) && who && /^[a-z0-9]{1,8}$/.test(p.get('k') || '') ? { who, title: (p.get('t') || '').slice(0, 120), key: p.get('k'), on: /^\d{4}-\d\d-\d\d$/.test(on) ? on : '', done: [...x].map(Number) } : null;
}
/* every result in a pasted message, or in a whole inbox of them */
export const findResults = text => [...text.matchAll(/#result=([^\s<>"]+)/g)].map(m => decodeResult(m[1].replace(/&amp;/g, '&').replace(/[^01]+$/, ''))).filter(Boolean);
export const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const day = d => d ? new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '';
