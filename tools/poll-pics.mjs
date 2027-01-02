/* Draws the pictures for poll questions whose scans only a viewer can show, from each simulator as a visitor sees it.
   Run after such a case changes, with the site served at BASE: node tools/poll-pics.mjs [slug ...], then node tools/questions.mjs */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright'), BASE = process.env.BASE || 'http://localhost:8000/';
const R = new URL('../', import.meta.url), S = new URL('simulators/', R), C = JSON.parse(readFileSync(new URL('teach/cases.json', R))), only = process.argv.slice(2);
const load = f => import(new URL(f, S)), slider = (id, v) => ({ id, v }), ids = s => C[s].cases.map(c => c[0]);
const mri = (await load('small-vessel/data.js')).CASES, runs = (await load('thrombectomy/cases.js')).CASES;
// [case id, the picture's name, slice or frame, the elements to draw side by side]
const JOBS = {
  genetics: ids('genetics').map(i => [i, i, null, '#cscan']),
  'small-vessel': mri.map(c => [c.id, c.id, { ...slider('input[aria-label^=Slice]', c.best), from: c.view.z }, 'canvas.pane,.pane canvas']),
  'malignant-edema': ids('malignant-edema').map(i => [i, i, null, '#pct']),
  thrombectomy: runs.filter(c => c.q && !/^\d/.test(c.before)) /* numbered runs may not be changed, so no stills of them */.map(c => ['find-' + c.id, c.id, slider('#fr', c.t), '#screens'])
};
mkdirSync(new URL('teach/pics/', R), { recursive: true });
const b = await chromium.launch(), todo = Object.entries(JOBS).filter(([s]) => !only.length || only.includes(s)).flatMap(([s, L]) => L.map(j => [s, ...j]));
await Promise.all([1, 2, 3, 4].map(async () => {
  const p = await b.newPage({ viewport: { width: 1300, height: 1000 }, reducedMotion: 'reduce', deviceScaleFactor: 1.5 });
  for (let j; (j = todo.shift());) {
    const [s, id, name, at, what] = j; await p.goto(`${BASE}simulators/${s}/?open=${id}`); await p.waitForFunction(() => document.documentElement.dataset.opened != null, null, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(1200);
    // some sliders do not start at the scan's first slice, so move from where the viewer opened
    if (at) await p.evaluate(({ id, v, from }) => { const r = [...document.querySelectorAll(id)].find(r => r.offsetParent); r.value = from != null ? v - from + +r.value : v < 1 ? Math.round(v * r.max) : v; r.dispatchEvent(new Event('input', { bubbles: true })); }, at), await p.waitForTimeout(700);
    let url = await p.evaluate(what => {
      if (what === '#screens') return ''; const L = [...document.querySelectorAll(what)].filter(e => e.offsetParent && e.getBoundingClientRect().width > 100), h = 620, W = L.map(e => { const r = e.getBoundingClientRect(); return Math.round(h * r.width / r.height); });
      if (!L.length) return null; const c = document.createElement('canvas'), g = c.getContext('2d'); c.height = h; c.width = W.reduce((a, b) => a + b, 0) + 8 * (L.length - 1); g.imageSmoothingQuality = 'high'; let x = 0; L.forEach((e, i) => { g.drawImage(e, x, 0, W[i], h); x += W[i] + 8; }); return c.toDataURL('image/webp', .82);
    }, what);
    if (url === '') { // these frames are placed by the page's own styles, so take them as they look
      const png = (await p.locator(what).screenshot()).toString('base64'); url = await p.evaluate(async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .82); }, png);
    }
    if (!url) { console.log(s, id, 'has no picture'); continue; } writeFileSync(new URL(`teach/pics/${s}-${name}.webp`, R), Buffer.from(url.split(',')[1], 'base64'));
  }
}));
await b.close();
