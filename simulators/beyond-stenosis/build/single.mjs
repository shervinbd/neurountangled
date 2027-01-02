// Packs the whole simulator into one HTML file that opens offline.
// Run from a folder with esbuild and @fontsource-variable/hanken-grotesk installed:
//   node path/to/build/single.mjs out.html
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const need = createRequire(path.join(process.cwd(), 'x.js')), esbuild = need('esbuild');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8');
const font = path.join(process.cwd(), 'node_modules/@fontsource-variable/hanken-grotesk');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), safe = s => s.replace(/<\/script/gi, '<\\/script');
const swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };

// Files opened from disk cannot fetch their neighbours, so every picture and model is packed as a data address.
const pack = {}; for (const [d, type] of [['real', 'image/webp'], ['scans', 'image/webp'], ['plaques', 'application/octet-stream']]) for (const f of fs.readdirSync(at(d)).sort()) pack[`${d}/${f}`] = `data:${type};base64,${fs.readFileSync(at(`${d}/${f}`)).toString('base64')}`;
const inPack = { name: 'pack', setup(b) { b.onLoad({ filter: /(app|real3d)\.js$/ }, a => {
  let s = fs.readFileSync(a.path, 'utf8');
  if (a.path.endsWith('app.js')) { s = swap(s, '`real/${f}.webp`', 'PACK[`real/${f}.webp`]'); s = swap(s, '`scans/${k}.webp`', 'PACK[`scans/${k}.webp`]'); } else s = swap(s, 'fetch(`plaques/${id}.bin`)', 'Promise.resolve(new Response(Uint8Array.from(atob(PACK[`plaques/${id}.bin`].split(",")[1]), c => c.charCodeAt(0))))');
  return { contents: s, loader: 'js' }; }); } };
const js = safe((await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', minify: true, write: false, legalComments: 'inline', charset: 'utf8', plugins: [inPack] })).outputFiles[0].text);
const face = `@font-face{font-family:'Hanken Grotesk';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font, 'files/hanken-grotesk-latin-wght-normal.woff2')).toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('LICENSE.txt')], ['Text, cases and lessons', read('LICENSE-CONTENT.txt')], ['Scans and pictures', read('LICENSE-SCANS.txt')], ['three.js', read('../../lib/three-LICENSE.txt')], ['Hanken Grotesk', fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')]]
  .map(([t, s]) => `<details><summary>License text: ${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');

let h = read('index.html').replace(/((?:style\.css|app\.js))\?v=\w+/g, '$1');
h = h.replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '').replace(/<!-- search -->.*?<!-- \/search -->/s, '').replace(/<link rel="icon"[^>]*>/, '').replace(/<script src="[^"]*(?:bar|debrief)\.js[^>]*><\/script>/g, '');
h = h.replace(/<script src="(\.\.\/\.\.\/[^"?]+)[^"]*"><\/script>/g, (m, f) => `<script>${safe(read(f))}</script>`);
h = swap(h, '<link rel="stylesheet" href="style.css">', `<style>${face}\n${read('style.css')}</style>`);
h = h.replace(/href="[^"]*LICENSE[^"]*\.txt"/g, 'href="#licenses"');
h = swap(h, '<h3>References</h3>', `<div id="licenses">${licenses}</div><h3>References</h3>`);
h = swap(h, '<script type="module" src="app.js"></script>', `<script>const PACK=${JSON.stringify(pack)}</script>\n<script type="module">${js}</script>`);
const out = path.resolve(process.argv[2] || 'Carotid-plaque-beyond-stenosis.html');
fs.writeFileSync(out, h); console.log(out, (h.length / 1e6).toFixed(1) + ' MB');
