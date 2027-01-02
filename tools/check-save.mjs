/* Opens cases, lessons and trials from their links in a real browser, presses "Save" in the bar and checks that exactly that place was saved.
   Start a local server first (python3 -m http.server 8000), then: node tools/check-save.mjs [simulator ...] [--all]
   The link itself is hidden from the page first, so this tests what the button finds out by itself. A section of a long page only has to be in the list to choose from.
   Without --all it takes the first, second and last of each list. Run it after a simulator's case list, lessons or tabs change. Needs Playwright. */
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { places, placeUrl } from '../assets/find.js';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), R = new URL('../', import.meta.url), read = f => JSON.parse(readFileSync(new URL(f, R)));
const D = read('assets/find.json'), C = read('teach/cases.json'), args = process.argv.slice(2), every = args.includes('--all'), only = args.filter(a => a[0] !== '-'), jobs = [], want = s => !only.length || only.includes(s);
const some = L => every ? L : L.filter((x, i) => i < 2 || i === L.length - 1);
for (const [sim, k] of Object.entries(C)) if (k.cases && want(sim)) for (const c of some(k.cases)) jobs.push([`simulators/${sim}/?open=${encodeURIComponent(c[0])}`, `${sim}/open/${c[0]}`]);
const rows = new Map(); for (const p of places(D)) if (p.how !== 'open' && want(p.sim.slug)) { const k = `${p.sim.slug} ${p.kind} ${p.steps}`; rows.set(k, [...rows.get(k) || [], p]); }
for (const L of rows.values()) for (const p of L[0].kind === 'Landmark trial' ? L.filter((x, i) => i % 97 === 0) : some(L)) jobs.push([placeUrl(p), `${p.sim.slug}/go/${p.id}`, p]);
// one page with two names: a practice item that is also in the list of lessons
const SAME = { 'stroke-disparities/go/data-before-the-stroke': 'stroke-disparities/open/gaps-before', 'stroke-disparities/go/data-getting-to-the-hospital': 'stroke-disparities/open/gaps-door', 'stroke-disparities/go/data-treatment': 'stroke-disparities/open/gaps-care', 'stroke-disparities/go/data-after-the-stroke': 'stroke-disparities/open/gaps-after', 'stroke-disparities/go/data-around-the-world': 'stroke-disparities/open/gaps-world' };
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); let bad = 0, n = 0;
await Promise.all(Array.from({ length: +process.env.JOBS || 4 }, async () => { for (let j; (j = jobs.shift());) {
  const [url, key, place] = j, x = await b.newContext({ viewport: { width: 1280, height: 850 } }), p = await x.newPage(); let got = '';
  try {
    await p.goto('http://localhost:8000/' + url, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => document.documentElement.dataset.opened, null, { timeout: 60000 }); if (await p.evaluate(() => document.documentElement.dataset.opened) === 'failed') throw new Error('the link did not open it in time. Try again with JOBS=1'); await p.waitForTimeout(900);
    await p.evaluate(() => history.replaceState(null, '', location.pathname + location.hash));
    if (place?.kind === 'Landmark trial') await p.locator('#llist summary').first().click();
    await p.locator('#neurountangled-bar .save').click(); await p.locator('#neurountangled-bar .kept').waitFor({ timeout: 15000 });
    if (place?.how === 'see') { await p.evaluate(t => [...document.getElementById('neurountangled-bar').shadowRoot.querySelectorAll('.kept li button')].find(b => b.textContent === t)?.click(), place.title); await p.evaluate(k => { const S = JSON.parse(localStorage.getItem('neurountangled-saved')); if (k in S) localStorage.setItem('neurountangled-saved', JSON.stringify({ [k]: 1 })); }, key); }
    got = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('neurountangled-saved')) || {}).join(', '));
  } catch (e) { got = e.message.split('\n')[0]; }
  n++; if (got !== key && !(place && SAME[key] === got)) { bad++; console.log('WRONG', key, '| saved:', got || 'nothing'); } await x.close();
} }));
console.log(`${n - bad} of ${n} saved the right place`); await b.close(); process.exit(bad ? 1 : 0);
