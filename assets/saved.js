/* What a visitor saved for later: cases, lessons, trials and whole simulators. It stays in this browser as neurountangled-saved, { key: time }.
   A key is a simulator ("nihss"), one of its cases ("tia/open/words") or a place from the search ("nihss/go/nihss-item-gaze"), so a saved link opens with ?open= or ?go=.
   Only the key is kept. The name comes from the site's own lists, and a case always has the neutral title that a learner sees, never its diagnosis or topic.
   save.js, behind the button in the bar, and the page My progress both use this file. */
const V = new URL(import.meta.url).search, F = await import(new URL('find.js' + V, import.meta.url));
export const { own, slug, places } = F, KEY = 'neurountangled-saved', MOST = 300;
export const read = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } };
/* Saves or removes one. False when the browser keeps nothing or the list is full */
export function put(key, on) {
  const S = read(); if (on && !Object.hasOwn(S, key) && Object.keys(S).length >= MOST) return false;
  if (on) S[key] = Date.now(); else delete S[key];
  try { if (Object.keys(S).length) localStorage.setItem(KEY, JSON.stringify(S)); else localStorage.removeItem(KEY); return true; } catch { return false; }
}
let lists; export const load = () => lists ||= Promise.all([F.load(), fetch(new URL('../teach/cases.json' + V, import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })]).catch(e => { lists = null; throw e; });
/* { title, kind, sim, url, id } of a key, or null when the site no longer has it */
export function about([D, C], key) {
  const [, sim, how, id] = key.match(/^([^/]+)(?:\/(open|go)\/(.+))?$/) || [], s = D.sims.find(s => s.slug === sim); if (!s) return null;
  if (!how) return { title: s.title, kind: 'Whole simulator', sim: s, url: F.simUrl(s) };
  if (how === 'go') { const p = F.places(D).find(p => p.sim === s && p.id === id && p.how !== 'open'); return p ? { title: p.title, kind: p.kind, sim: s, url: F.placeUrl(p) } : null; }
  const c = C[sim]?.cases?.find(c => c[0] === id); return c ? { title: c[1], kind: D.places.find(r => r.sim === sim && r.how === 'open')?.kind || 'Practice case', sim: s, url: `${F.simUrl(s)}?open=${encodeURIComponent(id)}`, id } : null;
}

/* ---------- the list on the page My progress ---------- */
const box = /\/progress\//.test(globalThis.location?.pathname) && document.getElementById('saved'); // a simulator can have a "saved" of its own
if (box) {
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? e.textContent = v : a.startsWith('on') ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; };
  const SHOW = 12, day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), said = el('p', { role: 'status', class: 'said' }), body = el('div'), P = F.progress(); let all = false, gone = null;
  const done = x => { const it = x.id != null && P[x.sim.slug]?.items?.[x.id]; return it ? it[0] == null ? 'Finished' : `Finished, ${Math.round(it[0] * 100)}%` : ''; };
  const draw = L => {
    const S = read(), rows = Object.entries(S).sort((a, b) => b[1] - a[1]).map(([k, t]) => [k, t, about(L, k)]).filter(r => r[2]), show = all ? rows : rows.slice(0, SHOW);
    const take = (k, t, x, i) => { put(k, false); gone = [k, t]; draw(L); said.replaceChildren(`Removed: ${x.title}. `, el('button', { type: 'button', class: 'link', text: 'Undo', onclick: () => { const S = read(); S[gone[0]] = gone[1]; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private window */ } said.textContent = ''; draw(L); box.querySelectorAll('li a')[i]?.focus(); } })); said.querySelector('button').focus(); };
    body.replaceChildren(rows.length ? el('ul', {}, ...show.map(([k, t, x], i) => el('li', { style: `--c:var(--${x.sim.group})` }, el('a', { href: '../' + x.url }, el('b', { text: x.title }), el('span', { text: x.kind === 'Whole simulator' ? x.kind : `${x.kind} in ${x.sim.title}` }), el('small', { text: [done(x), `Saved ${day(t)}`].filter(Boolean).join(' · ') })), el('button', { type: 'button', 'aria-label': `Remove ${x.title}, ${x.sim.title}`, text: 'Remove', onclick: () => take(k, t, x, i) })))) : el('p', { text: 'Nothing saved yet. Press “Save” in the bar on top of any simulator, and the case, lesson or trial you have open appears here.' }));
    if (rows.length > show.length) body.append(el('button', { type: 'button', class: 'btn', text: `Show all ${rows.length}`, onclick: () => { all = true; draw(L); box.querySelectorAll('li a')[SHOW]?.focus(); } }));
  };
  box.append(said, body);
  const go = () => load().then(L => { draw(L); if (location.hash === '#sv') document.getElementById('sv').scrollIntoView(); }).catch(() => body.replaceChildren(el('p', { text: 'The list did not load. Check your connection and reload this page.' })));
  go(); addEventListener('pageshow', e => { if (e.persisted) go(); }); // back from a simulator where something was saved
}
