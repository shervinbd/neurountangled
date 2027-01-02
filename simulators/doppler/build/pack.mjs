/* Packs the simulator into one HTML file that opens offline.
   npm i esbuild @fontsource/barlow   then   node build/pack.mjs <folder with node_modules> <output.html> */
import { readFileSync as rd, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const src = join(dirname(fileURLToPath(import.meta.url)), '..'), mods = join(process.argv[2], 'node_modules'), read = f => rd(join(src, f), 'utf8'), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const { build } = createRequire(join(process.argv[2], 'x.js'))('esbuild');
const js = (await build({ entryPoints: [join(src, 'app.js')], bundle: true, format: 'iife', write: false, charset: 'utf8', legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/img\/[\w-]+\.jpg/g, f => `data:image/jpeg;base64,${rd(join(src, f)).toString('base64')}`);
const font = [400, 500, 600, 700].map(w => `@font-face{font-family:Barlow;font-weight:${w};src:url(data:font/woff2;base64,${rd(join(mods, `@fontsource/barlow/files/barlow-latin-${w}-normal.woff2`)).toString('base64')}) format("woff2")}`).join('\n');
let h = read('index.html'); const swap = (a, b) => { if (h.split(a).length !== 2) throw Error('not found once: ' + a); h = h.replace(a, () => b); };
swap('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&display=swap"><link rel="stylesheet" href="style.css">', `<style>\n${font}\n${read('style.css')}\n.lic pre{white-space:pre-wrap;font:14px/1.45 Barlow,sans-serif}.lic summary{color:#fff}</style>`);
swap('<a href="LICENSE.txt">MIT license</a>', 'MIT license'); swap('SIL Open Font License 1.1</a>. Unchanged.</li></ul>', `SIL Open Font License 1.1</a>. Latin letters only.</li></ul><details class="lic"><summary>License texts</summary><pre>${esc(read('LICENSE.txt'))}</pre><pre>${esc(rd(join(mods, '@fontsource/barlow/LICENSE'), 'utf8'))}</pre></details>`);
swap('<script type="module" src="app.js"></script>', `<script>\n${js}</script>`); writeFileSync(process.argv[3], h);
