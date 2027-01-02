// Packs the lab into one HTML file that opens offline. Run from a folder with esbuild installed:
//   node path/to/build/single.mjs out.html
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const esbuild = createRequire(path.join(process.cwd(), 'x.js'))('esbuild');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), at = f => path.join(root, f), read = f => fs.readFileSync(at(f), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'), swap = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };
const js = (await esbuild.build({ entryPoints: [at('app.js')], bundle: true, format: 'esm', write: false, charset: 'utf8' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const fonts = at('../assets/fonts/'), face = `@font-face{font-family:Figtree;font-weight:300 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(fonts + 'figtree.woff2').toString('base64')}) format('woff2')}`;
const licenses = [['Code (MIT)', read('LICENSE.txt')], ['Text and cases (CC BY 4.0)', read('LICENSE-CONTENT.txt')], ['Figtree', fs.readFileSync(fonts + 'figtree-LICENSE.txt', 'utf8')], ['Rounded M+ 1c', fs.readFileSync(fonts + 'rounded-LICENSE.txt', 'utf8')]].map(([t, s]) => `<details><summary>${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:.85em">${esc(s)}</pre></details>`).join('');
let h = read('index.html').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n?/, '').replace(/<link rel="icon"[^>]*>/, '').replace(/<script src="\.\.\/assets\/bar\.js[^>]*><\/script>\n?/, '');
h = h.replace(/<link rel="stylesheet" href="style\.css[^>]*>/, () => `<style>${face}\n${read('style.css').replace('url(elan.webp)', `url(data:image/webp;base64,${fs.readFileSync(at('elan.webp')).toString('base64')})`)}</style>`).replace(/<link rel="stylesheet" href="\.\.\/assets\/fonts\.css[^>]*>/, () => `<style>${fs.readFileSync(at('../assets/fonts.css'), 'utf8').replace(/url\((['"]?)([^)'"]+\.woff2)[^)]*\)/g, (_, q, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(at('../assets'), f.replace(/^\/assets\//, ''))).toString('base64')})`)}</style>`).replace(/href="(LICENSE\.txt|\.\.\/assets\/fonts\/[\w-]+LICENSE\.txt)"/g, 'href="#licenses"');
h = swap(h, '<ol id="refs"></ol>', `<ol id="refs"></ol><h3 id="licenses">Full license texts</h3>${licenses}`);
h = h.replace(/<script type="module" src="app\.js[^>]*><\/script>/, () => `<script type="module">${js}</script>`);
if (/(src|href)="(?!https:|#|data:)/.test(h.replace(/<script[\s\S]*?<\/script>/g, ''))) throw Error('a local file is still linked');
fs.writeFileSync(process.argv[2], h); console.log(process.argv[2], (h.length / 1e3).toFixed(0) + ' KB');
