// Packs the simulator into one HTML file that opens offline.
// Run from a folder with esbuild and @fontsource-variable/hanken-grotesk installed:
//   node path/to/build/single.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const need = createRequire(path.join(process.cwd(), 'x.js')), esbuild = need('esbuild');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8');
const font = path.join(process.cwd(), 'node_modules/@fontsource-variable/hanken-grotesk');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), safe = s => s.replace(/<\/script/gi, '<\\/script');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };
const TYPE = { webp: 'image/webp', jpg: 'image/jpeg', mp3: 'audio/mpeg', json: 'application/json' }, kind = f => TYPE[f.split('.').pop()];

const js = safe((await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', minify: true, write: false, charset: 'utf8' })).outputFiles[0].text);
const data = ['scans', 'runs', 'audio', 'patient'].flatMap(d => fs.readdirSync(at(d)).sort().filter(kind).map(f => `${d}/${f}`)).map(f => `<script type="text/plain" data-file="${f}" data-type="${kind(f)}">${fs.readFileSync(at(f)).toString('base64')}</script>`).join('\n');
// Files opened from disk cannot fetch their neighbours, so the page reads the packed copies instead.
const shim = `<script>{ const net = window.fetch, urls = {}, find = u => typeof u === 'string' && document.querySelector('script[data-file="' + u + '"]'), blob = e => new Blob([Uint8Array.from(atob(e.textContent), c => c.charCodeAt(0))], { type: e.dataset.type });
window.fetch = async (u, o) => { const e = find(u); return e ? new Response(blob(e)) : net(u, o); };
window.fileURL = u => { const e = find(u); return e ? urls[u] ||= u.startsWith('patient/') && u.endsWith('.jpg') ? 'data:' + e.dataset.type + ';base64,' + e.textContent : URL.createObjectURL(blob(e)) : u; }; }</script>`;
const face = `@font-face{font-family:'Hanken Grotesk';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font, 'files/hanken-grotesk-latin-wght-normal.woff2')).toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('LICENSE.txt')], ['Text, case, drawings and voices', read('LICENSE-CONTENT.txt')], ['Scans and angiograms', read('LICENSE-SCANS.txt')], ['ICT FaceKit', read('patient/ict-facekit-license.txt')], ['three.js', read('patient/three-license.txt')], ['Hanken Grotesk', fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')]]
  .map(([t, s]) => `<details><summary style="color:inherit">${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');

let h = read('index.html');
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '');
h = swap(h, '<link rel="stylesheet" href="style.css">', `<style>${face}\n${read('style.css')}</style>`);
h = h.replace(/href="(LICENSE|patient\/[a-z-]+license)\.txt"/g, 'href="#licenses"');
h = swap(h, '<ol id="src"></ol>', `<ol id="src"></ol><h3 id="licenses">Full license texts</h3>${licenses}`);
for (const f of ['three.min', 'face3d', 'body3d', 'stage']) h = swap(h, `<script src="patient/${f}.js"></script>`, `${f === 'three.min' ? data + '\n' + shim + '\n' : ''}<script>${safe(read(`patient/${f}.js`))}</script>`);
h = swap(h, '<script type="module" src="app.js"></script>', `<script type="module">${js}</script>`);
const out = at('One-patient-simulator.html');
fs.writeFileSync(out, h); console.log(out, (h.length / 1e6).toFixed(1) + ' MB');
