/* Opens one assigned case. bar.js loads this only when the address has ?open=<case id>, which comes from an assignment.
   assets/case-list.js says how a visitor would get to each case. */
(() => {
  const s = document.currentScript, sim = s.dataset.sim, id = s.dataset.open;
  const wait = async (f, ms = 25000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise(r => setTimeout(r, 120))) { const e = f(); if (e) return e; } };
  const val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
  (async () => {
    const { HOW, tab } = await import(new URL('case-list.js' + new URL(s.src).search, s.src)), how = HOW[sim]; if (!how) return;
    const L = (await (await fetch(new URL('../teach/cases.json' + new URL(s.src).search, s.src))).json())[sim]?.cases || [], i = L.findIndex(c => c[0] === id), c = L[i];
    if (!c) return;
    if (document.readyState !== 'complete') await new Promise(r => addEventListener('load', r, { once: true }));
    if (how.ready) await wait(how.ready); // it goes back to its first page once the scan has loaded
    if (how.tab) (await wait(() => tab(val(how.tab, c))))?.click();
    if (how.hash) { const h = '#' + val(how.hash, c, i); if (location.hash !== h) { location.hash = h; await new Promise(r => setTimeout(r, 80)); } } // the page answers a moment later
    for (let k = how.times ? how.times(i) : 1; how.pick && k > 0; k--) (await wait(() => how.pick(i, c, L)))?.click();
    document.documentElement.dataset.opened = id; // for the check in tools/
  })().catch(() => { /* the simulator still opens, on its first page */ });
})();
