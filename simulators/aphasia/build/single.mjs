// Packs the whole simulator into one HTML file that opens offline.
// Run from a folder with esbuild, three and @fontsource-variable/figtree installed:
//   node path/to/build/single.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const need = createRequire(path.join(process.cwd(), 'x.js')), esbuild = need('esbuild');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8');
const mod = path.join(process.cwd(), 'node_modules'), font = path.join(mod, '@fontsource-variable/figtree');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };

const js = (await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', minify: true, write: false, legalComments: 'inline', charset: 'utf8' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const TYPE = { json: 'application/json', webp: 'image/webp', mp3: 'audio/mpeg' };
const data = ['mri', 'audio'].flatMap(d => fs.readdirSync(at(d)).sort().map(f => d + '/' + f)).filter(f => TYPE[f.split('.').pop()])
  .map(f => `<script type="text/plain" data-file="${f}" data-type="${TYPE[f.split('.').pop()]}">${fs.readFileSync(at(f)).toString('base64')}</script>`).join('\n');
// Files opened from disk cannot fetch their neighbours, so the page reads the packed copies instead.
const shim = `<script>{ const find = u => typeof u === 'string' && document.querySelector('script[data-file="' + u + '"]'), net = window.fetch;
  window.fetch = async (u, o) => { const e = find(u); return e ? new Response(new Blob([Uint8Array.from(atob(e.textContent), c => c.charCodeAt(0))], { type: e.dataset.type })) : net(u, o); };
  const src = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src');
  Object.defineProperty(HTMLMediaElement.prototype, 'src', { ...src, set(u) { const e = find(u); src.set.call(this, e ? 'data:' + e.dataset.type + ';base64,' + e.textContent : u); } }); }</script>`;
const face = `@font-face{font-family:'Figtree';font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font, 'files/figtree-latin-wght-normal.woff2')).toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('license.txt')], ['Text, cases and drawings (CC BY 4.0)', read('LICENSE-CONTENT')], ['three.js (MIT)', fs.readFileSync(path.join(mod, 'three/LICENSE'), 'utf8')], ['Figtree (SIL Open Font License)', fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')]]
  .map(([t, s]) => `<details><summary>${t}</summary><pre style="white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');

let h = read('index.html');
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '');
h = swap(h, '<link rel="stylesheet" href="style.css">', `<style>${face}\n${read('style.css')}</style>`);
h = swap(h, '<a href="license.txt">MIT license</a>', '<a href="https://opensource.org/license/mit">MIT license</a>');
h = swap(h, '</ul></div>\n<div><h2>References</h2>', `</ul><h3>Full license texts</h3>${licenses}</div>\n<div><h2>References</h2>`);
h = swap(h, '<script type="module" src="app.js"></script>', `${data}\n${shim}\n<script type="module">${js}</script>`);
const out = at('Aphasia-simulator.html');
fs.writeFileSync(out, h); console.log(out, (h.length / 1e6).toFixed(1) + ' MB');
