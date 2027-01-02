/* Taps around in a teacher's copy of a simulator and checks that a learner's copy, on a smaller screen, shows the same words. Then someone joins late.
   Start the site (python3 -m http.server 8000) and the poll server (cd polls && npm install && npm run dev) first, then: node tools/check-rounds.mjs [simulator ...]
   All simulators take about half an hour. Needs Playwright. */
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), D = JSON.parse(readFileSync(new URL('../simulators.json', import.meta.url))), only = process.argv.slice(2), B = 'http://localhost:8000/';
const pages = [...D.simulators.filter(s => s.rounds !== false).map(s => [s.slug, `simulators/${s.slug}/`]), ...D.labs.map(s => [s.slug, s.url])].filter(s => !only.length || only.includes(s[0])), wait = ms => new Promise(r => setTimeout(r, ms));
const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), errors = []; let bad = 0;
const still = () => { for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (C.prototype[f]) C.prototype[f] = () => {}; }; // only the words are compared
const open = async (url, width, height) => { const x = await b.newContext({ viewport: { width, height } }), p = await x.newPage(); await x.addInitScript(still); p.on('pageerror', e => errors.push(e.message.slice(0, 100))); await p.goto(url); return p; };
const frame = async p => (await p.waitForSelector('#view iframe')).contentFrame(), words = async p => (await frame(p)).evaluate(() => (document.querySelector('main') || document.body).innerText.replace(/\s+/g, ' ').trim().split(' '));
const alike = (A, Z) => { const n = new Map(); let k = 0; for (const w of Z) n.set(w, (n.get(w) || 0) + 1); for (const w of A) if (n.get(w)) { k++; n.set(w, n.get(w) - 1); } return 2 * k / (A.length + Z.length); };
const compare = async (p, q, ms) => { let s = 0; for (const end = Date.now() + ms; Date.now() < end && s < 1; await wait(300)) try { s = alike(await words(p), await words(q)); } catch { /* it is loading */ } return s; };
const T = await open(`${B}rounds/#teach=${encodeURIComponent(pages[0][1])}`, 800, 800); await T.waitForSelector('.link-text'); await T.waitForFunction(() => /^#[A-Z]{5}$/.test(location.hash)); await T.getByRole('button', { name: 'Start teaching' }).click();
const link = T.url(), L = await open(link, 390, 720);
for (const [slug, url] of pages) {
  const old = errors.length; if (url !== pages[0][1]) await (await frame(T)).evaluate(u => { location.href = u; }, `/${url}`);
  await T.waitForFunction(u => { const w = document.querySelector('#view iframe').contentWindow; return w.location.pathname === u && w.document.readyState === 'complete'; }, `/${url}`); await wait(1500); await compare(T, L, 25000);
  let r = 12345; const box = await (await T.$('#view iframe')).boundingBox();
  for (let i = 0; i < 12; i++) {
    r = r * 1103515245 + 12345 & 0x7fffffff;
    const at = await (await frame(T)).evaluate(r => { const L = [...document.querySelectorAll('button:not([disabled]),summary,[role=tab],nav a[href^="#"],input[type=radio],input[type=checkbox]')].filter(e => e.getClientRects().length && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden'); for (let k = 0; k < 8 && L.length; k++) { const e = L[(r + k * 7) % L.length]; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, h = document.elementFromPoint(x, y); if (h && (e.contains(h) || h.contains(e))) return { x, y }; } return null; }, r);
    if (at) { await T.mouse.click(box.x + at.x, box.y + at.y); await wait(600); }
  }
  await wait(1500); const live = await compare(T, L, 7000), late = await open(link, 390, 720); await (await frame(late)).waitForFunction(() => document.documentElement.dataset.rounds, null, { timeout: 60000 }).catch(() => { /* the comparison says so */ });
  const s = await compare(T, late, 8000), [seen, lost] = (await (await frame(late)).evaluate(() => document.documentElement.dataset.rounds || '0/0')).split('/'); await late.context().close(); const ok = live >= .97 && s >= .97; if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', slug.padEnd(28), `same words: ${(live * 100).toFixed(1)}%, joined late ${(s * 100).toFixed(1)}%, ${seen} steps, ${lost} not found`, [...new Set(errors.slice(old))].join(' | '));
}
await b.close(); console.log(bad ? `${bad} of ${pages.length} differ` : `all ${pages.length} show the same`); process.exitCode = bad ? 1 : 0;
