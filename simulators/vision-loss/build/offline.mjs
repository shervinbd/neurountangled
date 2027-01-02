// Packs the simulator into one HTML file that opens without a network.
// Run from the project folder: npm i esbuild (anywhere on NODE_PATH), then
//   node build/offline.mjs <path to esbuild binary> Vision-loss-simulator.html
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const [esbuild, out] = process.argv.slice(2);
const text = f => readFileSync(f, 'utf8');
const b64 = f => readFileSync(f).toString('base64');
const TYPE = { webp: 'image/webp', jpg: 'image/jpeg', json: 'application/json' };
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw new Error(`Expected once: ${a}`); return s.replace(a, () => b); };

const names = ['room.webp', 'skin.jpg', 'relief.jpg', 'face.json', ...['fundus', 'mri'].flatMap(d => readdirSync(d).filter(f => f.endsWith('.webp')).map(f => `${d}/${f}`))];
const files = Object.fromEntries(names.map(n => [n, `data:${TYPE[n.split('.').pop()]};base64,${b64(n)}`]));

// Every relative address in the page's code goes through FILES; scripts come from tags in the page.
const shim = `
const FILES = JSON.parse(document.getElementById("pack-files").textContent);
const fileUrl = n => { if (!FILES[n]) throw new Error('Missing file: ' + n); return FILES[n]; };
const fetch = async n => { const [head, body] = fileUrl(n).split(','), s = atob(body), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Response(a, { headers: { 'Content-Type': head.slice(5, -7) } }); };
const runScript = id => { const s = document.createElement('script'); s.textContent = document.getElementById(id).textContent; document.head.append(s); };
`;
let js = execFileSync(esbuild, ['app.js', '--bundle', '--format=esm', '--charset=utf8', '--target=es2021'], { encoding: 'utf8', maxBuffer: 1e8 });
js = js.replace(/src: (`(?:fundus|mri)\/[^`]*`)/g, 'src: fileUrl($1)');
js = js.replace(/await script\("https:[^"]*three\.min\.js"\)/, 'runScript("pack-three")').replace('await script("face.js")', 'runScript("pack-face")');
const left = js.match(/(?<!fileUrl\()`(fundus|mri)\/|await script\(/g);
if (left) throw new Error('Not packed: ' + left);
const inline = s => s.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');

let page = text('index.html');
page = page.replace(/<meta name="claude:search"[^>]*>\n/, '').replace(/<link rel="preconnect".*\n<link rel="stylesheet" href="https:.*\n/, '');
page = swap(page, '<link rel="stylesheet" href="style.css">', `<style>
@font-face { font-family: 'Atkinson Hyperlegible Next'; font-weight: 400 700; src: url(data:font/woff2;base64,${b64('build/vendor/atkinson.woff2')}) format('woff2'); }
${text('style.css')}</style>`);
page = swap(page, '<a href="license.txt">MIT license</a>', '<a href="https://opensource.org/license/mit">MIT license</a>');
page = swap(page, '<a href="ict-facekit-license.txt">MIT license</a>', '<a href="https://opensource.org/license/mit">MIT license</a>');
const three = text('build/vendor/three.min.js');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const mit = text('license.txt').replace(/^[\s\S]*?(?=Permission is hereby)/, 'MIT License\n\nCopyright © 2010-2021 three.js authors\n\n');
page = swap(page, '  </details>\n  <details id="refs">', `    <details><summary>Full license texts</summary>${[text('license.txt'), text('ict-facekit-license.txt'), mit, text('build/vendor/OFL.txt')].map(t => `<pre style="white-space: pre-wrap; font: inherit">${esc(t)}</pre>`).join('\n')}</details>
  </details>
  <details id="refs">`);
page = swap(page, '<script type="module" src="app.js"></script>', `<script type="application/json" id="pack-files">${JSON.stringify(files)}</script>
<script type="text/plain" id="pack-three">${inline(three)}</script>
<script type="text/plain" id="pack-face">${inline(text('face.js'))}</script>
<script type="module">${shim}${inline(js)}</script>`);
writeFileSync(out, page);
console.log(out, (page.length / 1e6).toFixed(1) + ' MB');
