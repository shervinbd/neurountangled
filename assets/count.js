/* Counts how often a simulator is used. bar.js loads this after the page itself, and nothing on the page waits for it or notices when it fails.
   It sends the name of the simulator and three numbers: opened, cases started, cases finished. There is no name, number or cookie for the visitor, so two visits of one person count as two.
   The page privacy/ describes it, and has to change when this does. The server's part is polls/src/usage.js, the results are on the page usage/. */
const V = new URL(import.meta.url).search, at = f => new URL(f + V, import.meta.url);
/* now: what was pressed last, from bar.js. queue: what the simulator reported so far, as [what, id or list, true when the visitor did it]. linked: the case that a link opens */
export async function start(sim, now, queue, linked) {
  if (navigator.webdriver || /bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent)) return; // search engines and this site's own checks
  try { if (localStorage.getItem('neurountangled-uncounted')) return; } catch { /* private window */ } // set on the page usage/
  const { SERVER } = await import(at('live.js')); if (!SERVER) return;
  let opened = 1, started = 0, finished = 0, before = null, last; const begun = new Set, ended = new Set; // a case counts once for each visit
  const begin = id => { last = id = String(id); if (!begun.has(id)) { begun.add(id); started++; } };
  const end = id => { id = String(id); if (ended.has(id)) return; ended.add(id); finished++; if (ended.size > begun.size) begin(id); };
  // Some simulators hand over their whole list after each case. What is new in it was just finished, and the same list again means the same result again
  const list = (L, did) => { const now = new Map(L.map(([k, v]) => [String(k), v])), news = before ? [...now].filter(([k, v]) => !before.has(k) || before.get(k) !== v).map(([k]) => k) : [], same = before && now.size && now.size === before.size && !news.length; before = now; if (did) { news.forEach(end); if (same && last !== undefined && now.has(last) && !['genetics', 'thrombectomy'].includes(sim)) end(last); } };
  const take = () => { for (let m; (m = queue.shift());) { const [what, x, did] = m; if (what === 'load') list(x, did); else if (did) (what === 'start' ? begin : end)(x); } };
  queue.go = take; take();
  // In the other simulators the page shows which case is open, the same way the "Save" button finds it
  // It loads the list of cases when the browser has nothing else to do, or after 1.5 seconds where a 3D view never rests
  let timer, how, cases = []; const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(f), safe = f => { try { f(); } catch { /* the page changed. Counted when the case is finished */ } };
  const look = () => { if (!how) return; const i = how.openCase(sim, cases, now, begun.size > 0); if (i >= 0) begin(cases[i][0]); }, later = () => { clearTimeout(timer); timer = setTimeout(() => idle(() => safe(look)), 600); };
  addEventListener('click', e => { if (how) safe(() => { const i = how.pressedCase(sim, cases, e.target); if (i >= 0) begin(cases[i][0]); }); later(); }, { capture: true, passive: true });
  idle(async () => { try { const m = await import(at('case-list.js')); if (!m.HOW[sim]) return; cases = (await (await fetch(at('../teach/cases.json'), { priority: 'low' })).json())[sim]?.cases || []; how = m; if (cases.some(c => c[0] === linked)) begin(linked); if (now.used) later(); } catch { /* cases are then counted when they are finished */ } });
  const send = () => {
    if (!opened && !started && !finished || navigator.onLine === false) return; const body = `${sim} ${opened} ${Math.min(started, 60)} ${Math.min(finished, 60)}`; opened = started = finished = 0;
    fetch(`${SERVER}/count`, { method: 'POST', body, keepalive: true, credentials: 'omit' }).catch(() => { /* not counted */ });
  };
  send(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); }); addEventListener('pagehide', send); // cases go out together when the visitor leaves the page, so a visit takes about two requests
}
