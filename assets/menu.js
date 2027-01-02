/* The box behind "Search" and "Simulators" in the bar: every simulator by category, how far this browser has come, and the search. bar.js loads it the first time it is opened. */
import { load, loadMore, search, row, simUrl, progress, count } from './find.js';
const CSS = `
  dialog{position:fixed;inset:0;margin:0 auto;width:100%;max-width:1280px;height:auto;max-height:100dvh;padding:0;border:0;background:#1f0922;color:#fff1dc;font:400 16px/1.4 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;overflow:hidden;color-scheme:dark}
  dialog[open]{display:flex;flex-direction:column}@media(min-width:800px){dialog{inset:10px 0 auto;width:calc(100% - 20px);max-height:calc(100dvh - 20px);border-radius:20px}}dialog::backdrop{background:#0f0411b3}
  .head{display:flex;gap:10px;align-items:end;padding:14px max(16px,env(safe-area-inset-right,0px)) 12px max(16px,env(safe-area-inset-left,0px));flex:none}.head div{flex:1;min-width:0}label{display:block;font-weight:600;margin:0 0 6px}
  input{width:100%;min-height:48px;font:inherit;color:inherit;background:#2b0f2e;border:2px solid #7a5580;border-radius:24px;padding:8px 18px}input::placeholder{color:#b79bb5}
  button{font:600 16px/1 Figtree,system-ui,sans-serif;min-height:48px;padding:0 18px;border:2px solid #7a5580;border-radius:24px;background:none;color:inherit;cursor:pointer;touch-action:manipulation}button:hover{border-color:#fff1dc}
  :focus-visible{outline:3px solid #ffb81f!important;outline-offset:2px}
  .body{overflow-y:auto;overscroll-behavior:contain;padding:4px max(16px,env(safe-area-inset-right,0px)) 22px max(16px,env(safe-area-inset-left,0px));flex:1;min-height:0}
  .cols{columns:3 300px;column-gap:36px}section{break-inside:avoid;margin:0 0 20px}h2{font:800 18px/1.2 Rounded,Figtree,sans-serif;color:var(--c,#fff1dc);margin:6px 0 2px}ul{list-style:none;margin:0;padding:0}
  li a{display:flex;justify-content:space-between;gap:4px 14px;min-height:44px;padding:8px 0;align-items:center;border-top:1px solid #ffffff1f}li a small{flex:none;font-size:14px;color:#dcc6d8;font-variant-numeric:tabular-nums}li a[aria-current]{color:#ffb81f;font-weight:700}
  .hits{columns:2 380px;column-gap:36px}.hits li{break-inside:avoid}.hits a{flex-direction:column;align-items:flex-start;justify-content:center;gap:0}.hits b{display:block;font-weight:700}.hits span{font-size:15px;color:#dcc6d8}.whole span{font-size:16px;font-weight:700;color:inherit}
  p{margin:4px 0 12px;color:#dcc6d8}.foot{display:flex;flex-wrap:wrap;gap:0 26px;border-top:1px solid #ffffff1f}.foot a{min-height:48px;font-weight:600}
  @media print{dialog{display:none}}`;
const COLOR = { exam: '#ff6b4a', vessels: '#ffb81f', scans: '#ff8fb8', emergency: '#fff1dc', bleeding: '#5fd6a6', cause: '#6cc5ff', trials: '#dfe67a' };
const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) if (v != null) a === 'text' ? e.textContent = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; };
let box, by;
export function open(root, home, sim, find, from) {
  by = from;
  if (!box) { build(root, home, sim); }
  if (!box.open) { box.showModal(); box.fill(find); }
}
function build(root, home, sim) {
  const q = el('input', { type: 'search', id: 'q', autocomplete: 'off', placeholder: 'Try Wallenberg or DAWN' }), shut = el('button', { type: 'button', text: 'Close' }), body = el('div', { class: 'body', tabindex: '-1' }), said = el('p', { role: 'status' });
  box = el('dialog', { 'aria-label': 'All simulators' }, el('style', { text: CSS }), el('div', { class: 'head' }, el('div', {}, el('label', { for: 'q', text: 'Search simulators, lessons and trials' }), q), shut), body);
  let D = null, all = false;
  const simRow = (s, P) => { const n = count(s, P); return el('li', {}, el('a', { href: home + simUrl(s), 'aria-current': s.slug === sim ? 'page' : null }, el('span', { text: s.title }), n > 0 && el('small', { text: n >= s.total ? 'Finished' : `${n} of ${s.total} done` }))); };
  const draw = () => {
    if (!D) return; const P = progress(), w = q.value.trim();
    const R = w && search(D, w); if (!w || R.idle) {
      const here = D.sims.find(s => s.slug === sim)?.group, G = [...D.groups].sort((a, b) => (b[0] === here) - (a[0] === here)); // the category that the visitor is in comes first
      body.replaceChildren(el('div', { class: 'cols' }, ...G.map(([id, title]) => el('section', { style: `--c:${COLOR[id] || '#fff1dc'}` }, el('h2', { text: title }), el('ul', {}, ...D.sims.filter(s => s.group === id).map(s => simRow(s, P)))))),
        el('div', { class: 'foot' }, el('a', { href: home, text: 'Home page' }), el('a', { href: `${home}progress/`, text: 'My progress' }), el('a', { href: `${home}#pathways`, text: 'Pathways' }), el('a', { href: `${home}install/`, text: 'Use offline' })));
      return;
    }
    const L = R.places, S = R.sims, first = R.top.length > 0, show = all ? L : L.slice(0, 10);
    const num = [L.length && `${L.length} ${L.length === 1 ? 'result' : 'results'} inside the simulators`, S.length && `${S.length} ${S.length === 1 ? 'simulator' : 'simulators'}`].filter(Boolean).join(', ');
    said.textContent = R.note ? R.note + (R.lost ? '' : ` ${num}.`) : num;
    const more = L.length > show.length && el('button', { type: 'button', text: `Show all ${L.length}` }); if (more) more.addEventListener('click', () => { all = true; draw(); body.querySelectorAll('.in a')[10]?.focus(); });
    const inside = L.length && el('section', {}, el('h2', { text: 'Inside the simulators' }), el('ul', { class: 'hits in' }, ...show.map(p => el('li', {}, row(p, home)))), more);
    const whole = (T, title) => T.length && el('section', {}, el('h2', { text: title }), el('ul', { class: 'hits whole' }, ...T.map(s => simRow(s, P)))), rest = S.filter(s => !R.top.includes(s));
    body.replaceChildren(...[said, first && whole(L.length ? R.top : S, 'Simulators'), inside, (!first || L.length) && whole(rest, first ? 'More simulators' : 'Simulators')].filter(Boolean)); // a simulator that is about this comes before the pages inside
    if (R.need) loadMore(D).then(draw);
  };
  box.fill = async find => {
    all = false; if (find || matchMedia('(hover:hover) and (pointer:fine)').matches) { q.focus(); q.select(); } else body.focus(); // on a phone the keyboard would cover the list
    if (D) return draw(); body.replaceChildren(el('p', { role: 'status', text: 'Loading…' }));
    try { D = await load(); draw(); } catch { body.replaceChildren(el('p', { role: 'status', text: 'The list didn’t load. Check your connection and try again.' }), el('div', { class: 'foot' }, el('a', { href: `${home}#simulators`, text: 'All simulators on the home page' }))); }
  };
  body.addEventListener('touchmove', () => q.blur(), { passive: true }); // scrolling the results puts the keyboard away
  q.addEventListener('input', () => { all = false; draw(); }); shut.addEventListener('click', () => box.close()); box.addEventListener('close', () => by?.focus());
  box.addEventListener('click', e => { if (e.target === box) box.close(); }); // outside the box
  // The simulator behind it has its own keys, which must not hear what is typed here
  for (const t of ['keydown', 'keyup', 'keypress']) box.addEventListener(t, e => e.stopPropagation());
  box.addEventListener('keydown', e => {
    const links = [...body.querySelectorAll('a')], i = links.indexOf(root.activeElement);
    if (e.key === 'Enter' && e.target === q && q.value.trim()) { e.preventDefault(); links[0]?.click(); }
    if (e.key === 'ArrowDown' && (e.target === q || i >= 0)) { e.preventDefault(); links[i + 1]?.focus(); }
    if (e.key === 'ArrowUp' && i >= 0) { e.preventDefault(); (links[i - 1] || q).focus(); }
  });
  root.append(box);
}
