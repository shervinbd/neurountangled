// Builds Hemorrhage-CT-reader.html, one file that works offline: node build/single.mjs
import fs from 'node:fs';
const at = f => new URL('../' + f, import.meta.url), text = f => fs.readFileSync(at(f), 'utf8');
const css = await (await fetch('https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;800&display=swap', { headers: { 'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' } })).text();
const latin = css.slice(css.lastIndexOf('/* latin */')).match(/url\((https:[^)]+)\)/)[1]; // one variable font file covers every weight
const font = Buffer.from(await (await fetch(latin)).arrayBuffer()).toString('base64');
const files = {}; for (const d of ['scans', 'figs']) for (const f of fs.readdirSync(at(d))) files[`${d}/${f}`] = 'data:image/webp;base64,' + fs.readFileSync(at(`${d}/${f}`)).toString('base64');
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('expected once: ' + a); return s.replace(a, () => b); };
let js = [text('logic.js'), text('cases.js')].map(s => s.replace(/^export /gm, '')).join('\n') + '\n' + text('app.js').replace(/^import .*\n/gm, '');
js = once(once(js, 'fetch(`scans/${n}.webp`)', 'fetch(FILES[`scans/${n}.webp`])'), '`figs/${f.img}.webp`', 'FILES[`figs/${f.img}.webp`]');
if (/<\/script/i.test(js)) throw Error('script end tag in the code');
let h = text('index.html');
h = once(h, '<link rel="stylesheet" href="style.css">', `<style>/* Hanken Grotesk, © The Hanken Grotesk Project Authors, SIL Open Font License 1.1, https://openfontlicense.org */\n@font-face{font-family:"Hanken Grotesk";font-weight:100 900;src:url(data:font/woff2;base64,${font}) format("woff2")}\n${text('style.css')}</style>`);
h = h.replace(/<link rel="stylesheet" href="https:[^>]+>\n?/, '').replace(/<meta name="claude:search"[^>]+>\n?/, '');
h = once(h, '<script type="module" src="app.js"></script>', `<script type="module">\nconst FILES = ${JSON.stringify(files)};\n${js}\n</script>`);
fs.writeFileSync(at('Hemorrhage-CT-reader.html'), h); console.log((h.length / 1e6).toFixed(1), 'MB');
