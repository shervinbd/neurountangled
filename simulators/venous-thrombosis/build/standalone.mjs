// Packs the page into one HTML file that opens from disk without internet.
// Needs: npm i esbuild @fontsource-variable/schibsted-grotesk
// Run: node build/standalone.mjs <folder with node_modules> <output.html>
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const [mods, out] = process.argv.slice(2), root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), nm = path.resolve(mods, 'node_modules'), read = f => fs.readFileSync(path.join(root, f), 'utf8'), b64 = f => fs.readFileSync(f).toString('base64');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected exactly one: ' + a); return s.replace(a, () => b); };
const { build } = createRequire(path.join(nm, 'x.js'))('esbuild');
const swap = { name: 'embedded', setup(b) { b.onLoad({ filter: /js[\\/]app\.js$/ }, a => { let s = fs.readFileSync(a.path, 'utf8'); if (s.split('`img/${f}.webp`').length !== 3) throw Error('image paths changed'); return { contents: s.replaceAll('`img/${f}.webp`', '__url(`img/${f}.webp`)'), loader: 'js' }; }); } };
const js = (await build({ entryPoints: [path.join(root, 'js/app.js')], bundle: true, format: 'esm', write: false, legalComments: 'inline', charset: 'utf8', plugins: [swap] })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const code = ['cases', 'sites', 'app'].map(f => read(`js/${f}.js`)).join('\n'), files = ['mesh/veins.json', ...fs.readdirSync(path.join(root, 'scans')).filter(f => /\.(jpg|webp|json)$/.test(f)).map(f => 'scans/' + f), ...fs.readdirSync(path.join(root, 'img')).filter(f => code.includes(`'${f.slice(0, -5)}'`)).map(f => 'img/' + f)];
const mime = f => ({ jpg: 'image/jpeg', webp: 'image/webp', json: 'application/json' })[f.split('.').pop()];
const data = files.map(f => `<script type="text/plain" data-file="${f}" data-mime="${mime(f)}">${b64(path.join(root, f))}</script>`).join('\n');
// Files are read out of the page itself. Nothing is requested from the network.
const shim = `{const at=n=>document.querySelector('script[data-file="'+n+'"]'),blob=n=>{const e=at(n);if(!e)throw Error('not in this file: '+n);const s=atob(e.textContent),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return new Blob([a],{type:e.dataset.mime})},urls={};window.__url=n=>urls[n]||=URL.createObjectURL(blob(n));window.fetch=async n=>new Response(blob(n))}`;
const face = `@font-face{font-family:"Schibsted Grotesk";font-weight:400 900;src:url(data:font/woff2;base64,${b64(path.join(nm, '@fontsource-variable/schibsted-grotesk/files/schibsted-grotesk-latin-wght-normal.woff2'))}) format("woff2")}`;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), terms = [['Code (MIT)', read('LICENSE.txt')], ['CT data (TopBrain)', read('scans/LICENSE-TOPBRAIN.txt')], ['Typeface, Schibsted Grotesk (OFL)', fs.readFileSync(path.join(nm, '@fontsource-variable/schibsted-grotesk/LICENSE'), 'utf8')]];
let h = read('index.html').replace(/<link rel="preconnect"[^>]*>/g, '').replace(/<link rel="stylesheet" href="https:[^>]*>/, '').replace(/<meta name="claude:search"[^>]*>\n?/, '');
h = once(h, '<link rel="stylesheet" href="style.css">', `<style>${face}\n${read('style.css')}\n.terms pre{white-space:pre-wrap;font-size:13px;max-width:95ch}.terms summary{min-height:44px;display:flex;align-items:center;cursor:pointer}</style>`);
h = once(h, '<script type="module" src="js/app.js"></script>', ''); h = once(h, '<a href="LICENSE.txt">MIT license</a>', 'MIT license');
h = once(h, '<ol class="refs" id="refs"></ol>', `<ol class="refs" id="refs"></ol><div class="terms">${terms.map(([t, x]) => `<details><summary>${t}</summary><pre>${esc(x)}</pre></details>`).join('')}</div>`);
h = once(h, '</body>', `${data}\n<script>${shim}</script>\n<script type="module">${js}</script>\n</body>`);
fs.writeFileSync(out, h); console.log(files.length, 'files,', (h.length / 1e6).toFixed(1), 'MB');
