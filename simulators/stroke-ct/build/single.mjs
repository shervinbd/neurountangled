// Packs the whole reader into one HTML file that opens offline.
// Run from a folder with esbuild and @fontsource-variable/hanken-grotesk installed:
//   node path/to/build/single.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const need = createRequire(path.join(process.cwd(), 'x.js')), esbuild = need('esbuild');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8');
const font = path.join(process.cwd(), 'node_modules/@fontsource-variable/hanken-grotesk');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };

const js = (await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', minify: true, write: false, legalComments: 'inline', charset: 'utf8' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const data = fs.readdirSync(at('cases')).sort().map(f => {
  const text = f.endsWith('.txt'), b = fs.readFileSync(at('cases/' + f));
  return `<script type="text/plain" data-file="cases/${f}" data-kind="${text ? 'text' : 'image'}">${text ? b.toString().trim() : b.toString('base64')}</script>`;
}).join('\n');
// Files opened from disk cannot fetch their neighbours, so the page reads the packed copies instead.
const shim = `<script>{ const net = window.fetch; window.fetch = async (u, o) => { const e = typeof u === 'string' && document.querySelector('script[data-file="' + u + '"]'); if (!e) return net(u, o);
  return new Response(e.dataset.kind === 'text' ? e.textContent : new Blob([Uint8Array.from(atob(e.textContent), c => c.charCodeAt(0))], { type: 'image/webp' })); }; }</script>`;
const face = `@font-face{font-family:'Hanken Grotesk';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font, 'files/hanken-grotesk-latin-wght-normal.woff2')).toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('LICENSE.txt')], ['Text, cases and lessons', read('LICENSE-CONTENT.txt')], ['Scans and 3D models', read('LICENSE-SCANS.txt')], ['three.js', read('lib/three-LICENSE')], ['Hanken Grotesk', fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')]]
  .map(([t, s]) => `<details><summary>${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');

let h = read('index.html');
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '');
h = swap(h, '<link rel="stylesheet" href="style.css">', `<style>${face}\n${read('style.css')}</style>`);
h = h.replace(/href="LICENSE(-SCANS)?\.txt"/g, 'href="#licenses"');
h = swap(h, '<ul id="src"></ul>', `<ul id="src"></ul><h3 id="licenses">Full license texts</h3>${licenses}`);
h = swap(h, '<script type="module" src="app.js?v=9"></script>', `${data}\n${shim}\n<script type="module">${js}</script>`);
const out = at('Ischemic-stroke-CT-reader.html');
fs.writeFileSync(out, h); console.log(out, (h.length / 1e6).toFixed(1) + ' MB');
