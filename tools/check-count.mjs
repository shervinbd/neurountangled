/* Opens every simulator in a real browser and checks what it would send to the counter: opened once, and one case started after a case is opened.
   Start a local server first (python3 -m http.server 8000), then: node tools/check-count.mjs [simulator ...]. Needs Playwright. Nothing reaches the real counter. */
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url))), D = read('simulators.json'), C = read('teach/cases.json'), only = process.argv.slice(2);
// How to begin a case where assets/case-list.js does not know the simulator: a place on the page and the buttons to press
const GO = { nihss: ['', /^(Start the test|Any )/i], 'eye-movements': ['', /^(Practice|Mystery|Quiz)/i], 'spinal-cord': ['', /^(Practice|Cases)/i], 'vascular-territories': ['', /^(Practice|Quiz)/i], doppler: ['', /^(Practice|Patients)/i], vasculopathies: ['', /^Practice/i], 'lesion-first': ['', /^Practice/i], 'one-patient': ['', /^(Start|Begin)/i], 'dural-fistula': ['#practice', /^Model 1/] };
const jobs = [...D.simulators, ...D.labs].filter(s => !only.length || only.includes(s.slug)), b = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }); let bad = 0, n = 0;
await Promise.all(Array.from({ length: +process.env.JOBS || 4 }, async () => { for (let s; (s = jobs.shift());) {
  const x = await b.newContext({ viewport: { width: 1280, height: 850 } }), p = await x.newPage(), sent = [], cases = C[s.slug]?.cases, id = cases?.[1]?.[0] ?? cases?.[0]?.[0], go = GO[s.slug]; let say = '';
  await p.addInitScript(() => { for (const C of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) if (C) for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) if (C.prototype[f]) C.prototype[f] = () => {}; }); // the 3D views are slow without a graphics card
  await p.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false })); await p.route('http://localhost:8787/**', r => { sent.push(r.request().postData()); return r.fulfill({ status: 204 }); }); p.on('pageerror', e => { if (/count|case-list|bar\.js/.test(e.stack)) say ||= e.message; });
  const until = async (f, ms) => { for (const end = Date.now() + ms; Date.now() < end && !f();) await p.waitForTimeout(100); };
  try {
    await p.goto('http://localhost:8000/' + (s.url || `simulators/${s.slug}/`) + (id !== undefined ? '?open=' + encodeURIComponent(id) : go?.[0] || ''), { waitUntil: 'load' }); await until(() => sent.length, 45000);
    if (!new RegExp(`^${s.slug} 1 [01] [01]$`).test(sent[0])) say ||= `opened: ${sent[0]}`;
    if (id !== undefined) await p.waitForFunction(() => document.documentElement.dataset.opened, null, { timeout: 30000 });
    if (go) await p.locator('button,a').filter({ hasText: go[1], visible: true }).first().click({ timeout: 20000 });
    await p.waitForTimeout(2600); await p.evaluate(() => dispatchEvent(new Event('pagehide'))); await p.waitForTimeout(150);
    const [o, st, f] = sent.map(t => t.split(' ').slice(1).map(Number)).reduce((a, r) => a.map((v, i) => v + r[i]), [0, 0, 0]); if (id !== undefined || go) if (o !== 1 || !(st >= 1 && st <= 2) || f > st) say ||= `started: ${sent}`; if (sent.length > 2) say ||= 'sent too often: ' + sent;
  } catch (e) { say ||= e.message.split('\n')[0]; }
  n++; if (say) { bad++; console.log('WRONG', s.slug, '|', say); } else console.log('ok', s.slug, '|', sent.join(' | ')); await x.close();
} }));
console.log(`${n - bad} of ${n} are counted correctly`); await b.close(); process.exit(bad ? 1 : 0);
