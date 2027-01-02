// Packs the whole simulator into one HTML file that opens offline.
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

const js = (await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', minify: true, write: false, legalComments: 'inline', charset: 'utf8' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/\.\.\/(stroke-cause|prevention-clinic)\//g, 'https://neurountangled.com/simulators/$1/');
const data = ['clips', 'rhythm'].flatMap(d => fs.readdirSync(at(d)).filter(f => /\.(webp|bin)$/.test(f)).sort().map(f => `<script type="text/plain" data-file="${d}/${f}">${fs.readFileSync(at(`${d}/${f}`)).toString('base64')}</script>`)).join('\n');
// Files opened from disk cannot fetch their neighbours, so the page reads the packed copies instead.
const shim = `<script>{ const net = window.fetch; window.fetch = async (u, o) => { const e = typeof u === 'string' && document.querySelector('script[data-file="' + u + '"]'); if (!e) return net(u, o);
  return new Response(new Blob([Uint8Array.from(atob(e.textContent), c => c.charCodeAt(0))], { type: /webp$/.test(u) ? 'image/webp' : 'application/octet-stream' })); }; }</script>`;
const face = `@font-face{font-family:'Hanken Grotesk';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font, 'files/hanken-grotesk-latin-wght-normal.woff2')).toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('LICENSE.txt')], ['Text, cases and lessons', read('LICENSE-CONTENT.txt')], ['Clips and recordings', read('LICENSE-SCANS.txt')], ['Hanken Grotesk', fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')]]
  .map(([t, s]) => `<details><summary>License text: ${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');

let h = read('index.html');
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '').replace(/\?v=[^"]*"/g, '"').replace(/<script src="..\/..\/assets\/bar.js"[^>]*><\/script>/, '').replace(/<link rel="icon"[^>]*>/, '');
h = swap(h, '<script src="../../assets/label.js"></script>', `<script>${fs.readFileSync(at('../../assets/label.js'), 'utf8')}</script>`);
h = swap(h, '<link rel="stylesheet" href="style.css">', `<style>${face}\n${read('style.css')}</style>`);
h = h.replace(/href="LICENSE(-SCANS)?\.txt"/g, 'href="#licenses"');
h = swap(h, '<h3>References</h3>', `<div id="licenses">${licenses}</div><h3>References</h3>`);
h = swap(h, '<script type="module" src="app.js"></script>', `${data}\n${shim}\n<script type="module">${js}</script>`);
const out = path.join(process.cwd(), 'Heart-brain-laboratory.html');
fs.writeFileSync(out, h); console.log(out, (h.length / 1e6).toFixed(1) + ' MB');
