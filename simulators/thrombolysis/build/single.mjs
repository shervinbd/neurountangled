// Packs the page into one HTML file that opens offline.
// Run from a folder with esbuild and @fontsource-variable/atkinson-hyperlegible-next installed:
//   node path/to/build/single.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const need = createRequire(path.join(process.cwd(), 'x.js')), esbuild = need('esbuild');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8');
const font = path.join(process.cwd(), 'node_modules/@fontsource-variable/atkinson-hyperlegible-next');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };

const js = (await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8', plugins: [{ name: 'versions', setup: b => b.onResolve({ filter: /\?v=/ }, a => ({ path: path.join(a.resolveDir, a.path.split('?')[0]) })) }] })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const face = `@font-face{font-family:'Atkinson Hyperlegible Next';font-weight:200 800;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font, 'files/atkinson-hyperlegible-next-latin-wght-normal.woff2')).toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('LICENSE.txt')], ['Text and drawings', read('LICENSE-CONTENT.txt')], ['Atkinson Hyperlegible Next', fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')]]
  .map(([t, s]) => `<details><summary>${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');

let h = read('index.html').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '').replace(/<link rel="icon"[^>]*>/, '<link rel="icon" href="data:,">')
  .replace(/<script src="\.\.\/\.\.\/assets\/bar\.js[^>]*><\/script>/, '').replace(/<!-- search -->.*?<!-- \/search -->/s, '').replace(/href="LICENSE\.txt"/g, 'href="#licenses"');
h = h.replace(/<link rel="stylesheet" href="style\.css[^>]*>/, () => `<style>${face}\n${read('style.css')}</style>`);
h = swap(h, '<ul id="src"></ul>', `<ul id="src"></ul><h3 id="licenses">Full license texts</h3>${licenses}`);
h = h.replace(/<script type="module" src="app\.js[^>]*><\/script>/, () => `<script type="module">${js}</script>`);
if (/src="|href="style/.test(h)) throw Error('something is not packed');
const out = path.resolve(process.argv[2] || at('Explaining-thrombolysis.html'));
fs.writeFileSync(out, h); console.log(out, (h.length / 1e3).toFixed(0) + ' kB');
