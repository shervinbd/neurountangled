/* Opens one lesson, syndrome, tool or trial. bar.js loads this only when the address has ?go=<place>, which comes from the search.
   assets/find.json says how to get to each place, in the same steps that a visitor would take. tools/places.mjs writes that list and checks it. */
(() => {
  const s = document.currentScript, sim = s.dataset.sim, go = s.dataset.go, all = q => [...document.querySelectorAll(q)];
  const wait = async (f, ms = 25000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 100))) { const e = f(); if (e) return e; } throw new Error('not found'); };
  const hidden = e => e.closest('[hidden]');
  (async () => {
    const F = await import(new URL('find.js' + new URL(s.src).search, s.src)), D = await F.load(), { own } = F, p = F.places(D).find(p => p.sim.slug === sim && p.id === go);
    if (!p || p.how === 'open') return;
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
    const load = document.getElementById('load'); if (load) await wait(() => load.matches('[hidden],.flat') || !load.offsetParent); // some pages go back to their first tab once the scan has loaded
    if (sim === 'vascular-territories') await wait(() => window.sim, 90000); // it draws its first example when the brain has loaded, over any artery chosen before
    if (sim === 'stroke-recovery' && p.how === 'click') await wait(() => window.sim?.brain?.L?.A, 90000); // its buttons do nothing until the brain is there
    const hash = async h => { if (location.hash !== h) { location.hash = h; await new Promise(r => setTimeout(r, 80)); } };
    for (const x of p.steps) x[0] === '#' ? await hash(x) : (await wait(() => all('nav button,nav a,[role=tab],#modes button,#mode button,header button').find(b => own(b) === x && !hidden(b)))).click();
    const find = () => all(p.where).find(e => own(e) === p.match && !hidden(e));
    if (p.how === 'hash') await hash('#' + p.match);
    if (p.how === 'click') (await wait(find)).click();
    if (p.how === 'pick') { const b = await wait(() => all(p.where).find(e => !hidden(e))), o = [...b.options].find(o => own(o) === p.match); b.value = o.value; for (const t of ['input', 'change']) b.dispatchEvent(new Event(t, { bubbles: true })); }
    if (p.how === 'fill') { const b = await wait(() => document.querySelector(p.where)); b.value = p.match; b.dispatchEvent(new Event('input', { bubbles: true })); b.scrollIntoView({ block: 'start' }); }
    if (p.how === 'see') {
      const h = await wait(find); for (let d = h.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
      await new Promise(r => setTimeout(r, 150)); h.style.scrollMarginTop = '16px'; h.scrollIntoView({ block: 'start', behavior: 'instant' }); if (h.tabIndex < 0) h.tabIndex = -1; h.focus({ preventScroll: true });
    }
    window.Neurountangled?.say?.(`Opened: ${p.title}`);
    document.documentElement.dataset.opened = go; // for the check in tools/
  })().catch(() => { document.documentElement.dataset.opened = 'failed'; /* the simulator still opens, on its first page */ });
})();
