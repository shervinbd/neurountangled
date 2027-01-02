/* Packs the simulator into one HTML file that opens offline.
   npm i @fontsource/barlow   then   node build/pack.mjs <folder with node_modules> <output.html> */
import { readFileSync as rd, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const src = join(dirname(fileURLToPath(import.meta.url)), '..'), mods = join(process.argv[2], 'node_modules');
const read = f => rd(join(src, f), 'utf8'), esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const font = [400, 500, 600, 700].map(w => `@font-face{font-family:Barlow;font-weight:${w};src:url(data:font/woff2;base64,${rd(join(mods, `@fontsource/barlow/files/barlow-latin-${w}-normal.woff2`)).toString('base64')}) format("woff2")}`).join('\n');
let h = read('index.html');
const swap = (a, b) => { if (h.split(a).length !== 2) throw Error('not found once: ' + a); h = h.replace(a, () => b); };
swap('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700&display=swap">\n<link rel="stylesheet" href="style.css">',
  `<style>\n${font}\n${read('style.css')}\n.lic pre{white-space:pre-wrap;font:14px/1.45 Barlow,sans-serif}.lic summary{color:#fff;cursor:pointer;min-height:44px;display:flex;align-items:center;font-weight:600}</style>`);
swap('<a href="LICENSE.txt">MIT license</a>', 'MIT license');
swap('<p class="small" id="lictext">The full text of each license is in the files beside this page.</p>', `<details class="lic"><summary>License texts</summary><pre>${esc(read('LICENSE.txt'))}</pre><pre>${esc(read('LICENSE-CONTENT.txt'))}</pre><pre>${esc(read('LICENSE-SLICE.txt'))}</pre><pre>${esc(rd(join(mods, '@fontsource/barlow/LICENSE'), 'utf8'))}</pre></details>`);
swap('<script src="slice.js"></script>\n<script src="model.js"></script>\n<script src="app.js"></script>',
  `<script>\n${read('slice.js')}\n</script>\n<script>\n${read('model.js').replace(/<\/script/gi, '<\\/script')}\n</script>\n<script>\n${read('app.js').replace(/<\/script/gi, '<\\/script')}\n</script>`);
writeFileSync(process.argv[3], h); console.log(process.argv[3], (h.length / 1e6).toFixed(2) + ' MB');
