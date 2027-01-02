/* The "Save" button in the bar of every simulator. One press saves what is open: a case, a lesson, a tool or a trial, or else the whole simulator, and says which.
   It finds that out from the page, with the same lists that open a case or a lesson from a link: case-list.js and find.json.
   bar.js loads it when the button is about to be used, or when something of this simulator is saved. tools/check-save.mjs tests it. */
const V = new URL(import.meta.url).search, at = f => new URL(f + V, import.meta.url), { openCase, seen, on, off, tabs, PRESSED } = await import(at('case-list.js')), { load, about, read, put, own, slug, places } = await import(at('saved.js'));
const all = q => [...document.querySelectorAll(q)], text = e => e.textContent.replace(/\s+/g, ' ').trim(), val = (v, ...a) => typeof v === 'function' ? v(...a) : v;

/* { open: the lesson, tool or trial that is open, or null; parts: the sections of this page that can be saved, the one read last first } */
function openPlace(sim, D, now, last) {
  const L = places(D).filter(p => p.sim.slug === sim && p.how !== 'open'), T = tabs(), find = (p, f = () => true) => all(p.where).find(e => own(e) === p.match && seen(e) && f(e));
  const tab = p => p.steps.every(x => x[0] === '#' ? !/^#[\w-]+$/.test(location.hash) || location.hash === x || location.hash.startsWith(x + '-') || !T.some(t => t.getAttribute('href') === location.hash) : !T.length || T.some(t => own(t) === x)), here = L.filter(tab);
  const parts = here.filter(p => p.how === 'see' && find(p)); parts.sort((a, b) => (b.id === last) - (a.id === last));
  const go = !now.used && new URLSearchParams(location.search).get('go'), linked = go && L.find(p => p.id === go); if (linked && linked.kind !== 'Landmark trial') return { open: linked, parts }; // opened from a link, and nothing else was pressed since
  const trial = all('#llist details[open]').filter(seen).at(-1); if (trial) return { open: L.find(p => p.id === slug(`Landmark trial ${own(trial.querySelector('b'))}`)) || null, parts };
  const hash = here.find(p => p.how === 'hash' && location.hash === '#' + p.match); if (hash) return { open: hash, parts };
  const c = now.click, clicks = here.filter(p => p.how === 'click'), named = p => all('h1,h2,h3').some(x => seen(x) && text(x).includes(p.match));
  const pressed = c && clicks.find(p => { if (own(c.b) !== p.match) return false; const e = find(p); return e ? !off(e) && (on(e) || named(p) || e === c.b) : location.hash === c.hash && named(p); });
  return { open: pressed || clicks.find(p => find(p, on)) || here.find(p => { const e = p.how === 'pick' && all(p.where).find(seen); return e && e.selectedIndex > 0 && own(e.selectedOptions[0]) === p.match; }) || null, parts };
}

export async function start(root, home, sim, now) {
  const lists = await load(), [D, C] = lists, L = C[sim]?.cases || [], button = root.querySelector('.save');
  let last = null; // the section that was read last. The bar is at the top of the page, so people scroll away from it before they press Save
  const id = p => `${sim}/go/${p.id}`;
  /* { key: what one press saves, or null when there is a choice to make; parts: other keys on this page } */
  const what = () => { const i = openCase(sim, L, now), { open, parts } = openPlace(sim, D, now, last), key = i >= 0 && !(open?.how === 'see') ? `${sim}/open/${L[i][0]}` : open ? id(open) : null, more = parts.map(id).filter(k => k !== key); return { key: key || (more.length ? null : sim), parts: more }; };
  const isKept = () => { const S = read(), w = what(); return w.key ? Object.hasOwn(S, w.key) : [sim, ...w.parts].some(k => Object.hasOwn(S, k)); };
  const el = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a === 'text' ? e.textContent = v : a.startsWith('on') ? e[a] = v : e.setAttribute(a, v); e.append(...k.filter(Boolean)); return e; };
  root.append(el('style', { text: `.kept{position:absolute;z-index:6;top:calc(100% + 8px);right:max(14px,env(safe-area-inset-right,0px));width:min(360px,calc(100vw - 28px));background:#fff1dc;color:#1f0922;border-radius:16px;padding:16px 18px 14px;font:400 16px/1.35 Figtree,system-ui,-apple-system,"Segoe UI",sans-serif;box-shadow:0 10px 34px #0f041199}.kept[hidden]{display:none}
    .kept p{margin:0}.kept .t{font-weight:700;font-size:18px;margin:2px 0;overflow-wrap:anywhere}.kept .row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;margin-top:12px}.kept button{border-color:#2b0f2e;min-height:44px;border-radius:22px;margin:0;white-space:normal}.kept button:hover{background:#2b0f2e;color:#fff1dc}.kept a{font-weight:600;text-decoration:underline;text-underline-offset:4px}.kept ul{list-style:none;margin:4px 0 0;padding:0;max-height:min(300px,38vh);overflow-y:auto;overscroll-behavior:contain}.kept li button{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border:0;border-top:1px solid #1f092226;border-radius:0;padding:8px 6px;font-weight:500}.kept li svg{flex:none}.kept li [aria-pressed=true]{font-weight:700}.kept li [aria-pressed=true] path{fill:currentColor}.kept h2{font:700 16px/1.3 Figtree,system-ui,sans-serif;margin:14px 0 0}.kept :focus-visible{outline:3px solid #b3261e;outline-offset:2px}@media print{.kept{display:none}}` }));
  const box = el('div', { class: 'kept', role: 'group', 'aria-label': 'Saved for later', hidden: '' }), status = root.querySelector('[role=status]'); root.append(box);
  const paint = () => { const yes = isKept(); button.classList.toggle('on', yes); button.setAttribute('aria-label', yes ? 'Saved for later' : 'Save for later'); button.title = yes ? 'Saved for later' : 'Save for later'; button.querySelector('span').textContent = yes ? 'Saved' : 'Save'; trials(); };
  const close = back => { if (box.hidden) return; box.hidden = true; button.setAttribute('aria-expanded', 'false'); if (back) button.focus(); };
  const icon = () => { const w = document.createElement('span'); w.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-6-4.6-6 4.6z"/></svg>'; return w.firstChild; };
  /* one line that can be saved or removed on its own */
  const line = k => { const b = el('button', { type: 'button', 'aria-pressed': Object.hasOwn(read(), k) }, icon(), el('span', { text: k === sim ? 'The whole simulator' : about(lists, k).title })); b.onclick = () => { const yes = b.getAttribute('aria-pressed') !== 'true'; if (put(k, yes)) b.setAttribute('aria-pressed', yes); else tell('This could not be saved'); paint(); }; return el('li', {}, b); };
  const tell = t => { status.textContent = ''; setTimeout(() => { status.textContent = t; }, 50); };
  function show({ key, parts }, says) {
    const x = key && about(lists, key), has = x && Object.hasOwn(read(), key), rest = [...(key === sim ? [] : [sim]), ...parts];
    box.replaceChildren(...(x ? [el('p', { text: says }), el('p', { class: 't', text: x.title }), el('p', { text: x.kind === 'Whole simulator' ? x.kind : `${x.kind} in ${x.sim.title}` }),
      el('div', { class: 'row' }, el('button', { type: 'button', text: has ? 'Remove' : 'Save it', onclick: () => { const ok = put(key, !has); show({ key, parts }, !ok ? 'This could not be saved' : has ? 'Removed from your saved list' : 'Saved for later'); } }))] : []),
    ...(rest.length ? [el('h2', { text: x ? 'You can also save' : 'What do you want to save?' }), el('ul', {}, ...rest.map(line))] : []), el('div', { class: 'row' }, el('a', { href: `${home}progress/#sv`, text: 'See everything you saved' })));
    box.hidden = false; button.setAttribute('aria-expanded', 'true'); tell(x ? `${says}: ${x.title}` : 'What do you want to save?'); box.querySelector('button').focus({ preventScroll: true }); paint();
  }
  const press = () => { if (!box.hidden) return close(true); const w = what(), old = w.key && Object.hasOwn(read(), w.key), ok = !w.key || old || put(w.key, true); show(w, !ok ? 'This browser does not allow saving, or your list is full' : old ? 'Already in your saved list' : 'Saved for later'); };
  let wait; addEventListener('scroll', () => { clearTimeout(wait); wait = setTimeout(() => { if (scrollY < 120) return; const h = openPlace(sim, D, now).parts.map(p => [p.id, all(p.where).find(e => own(e) === p.match && seen(e)).getBoundingClientRect().top]).filter(x => x[1] < innerHeight * .6).sort((a, b) => b[1] - a[1])[0]; if (h) last = h[0]; }, 200); }, { passive: true });
  box.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') close(true); }); // the simulator behind it has its own keys
  addEventListener('pointerdown', e => { const P = e.composedPath(); if (!P.includes(box) && !P.includes(button)) close(); }, true);
  let soon; const later = () => { clearTimeout(soon); soon = setTimeout(paint, 300); }; for (const e of ['click', 'change', 'hashchange', 'scroll', 'storage']) addEventListener(e, later, { passive: true, capture: true });

  // The landmark trials are a long list, so each one that is opened gets a button of its own
  function trials() {
    if (sim !== 'clinical-trials') return;
    for (const d of all('#llist details[open]')) {
      const id = slug(`Landmark trial ${own(d.querySelector('b'))}`), key = `${sim}/go/${id}`; if (!about(lists, key)) continue;
      let b = d.querySelector('.keep-trial'); if (!b) { b = el('button', { type: 'button', class: 'keep-trial' }); b.onclick = () => { const yes = !Object.hasOwn(read(), key); if (put(key, yes)) status.textContent = `${yes ? 'Saved for later' : 'Removed from your saved list'}: ${own(d.querySelector('b'))}`; paint(); }; d.querySelector('.more').append(b); }
      b.textContent = Object.hasOwn(read(), key) ? 'Saved. Press to remove' : 'Save this trial';
    }
  }
  addEventListener('toggle', later, true); paint();
  return { press, where: () => { const k = what().key; return k && about(lists, k)?.url; } };
}
