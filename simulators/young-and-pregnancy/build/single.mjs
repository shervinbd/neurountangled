// Packs the whole simulator into one HTML file that opens offline.
// Run from a folder with esbuild and @fontsource-variable/hanken-grotesk installed: node path/to/build/single.mjs
import{createRequire}from'module';import fs from'fs';import path from'path';import{fileURLToPath}from'url';
const need=createRequire(path.join(process.cwd(),'x.js')),esbuild=need('esbuild');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=f=>path.join(root,f),read=f=>fs.readFileSync(at(f),'utf8'),font=path.join(process.cwd(),'node_modules/@fontsource-variable/hanken-grotesk');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;'),swap=(s,a,b)=>{if(s.split(a).length!==2)throw Error('expected once: '+a);return s.replace(a,()=>b)};
const packed={name:'packed',setup(b){b.onLoad({filter:/[\\/]app\.js$/},()=>{const pics=Object.fromEntries(fs.readdirSync(at('figs')).filter(f=>f.endsWith('.webp')).map(f=>[f.slice(0,-5),'data:image/webp;base64,'+fs.readFileSync(at('figs/'+f)).toString('base64')]));
  return{contents:`const PICTURES=${JSON.stringify(pics)};\n${swap(read('app.js'),'src="figs/${n}.webp"','src="${PICTURES[n]}"')}`,loader:'js',resolveDir:root}});
 b.onLoad({filter:/[\\/]heart3d\.js$/},()=>{const F=Object.fromEntries(fs.readdirSync(at('heart')).filter(f=>f.endsWith('.webp')).map(f=>[f,'data:image/webp;base64,'+fs.readFileSync(at('heart/'+f)).toString('base64')]));
  const src=swap(swap(read('heart3d.js'),"await(await fetch(HERE('heart.json'))).json()","JSON.parse(MODEL)"),"const HERE=f=>'heart/'+f;","const HERE=f=>FILES[f];");
  return{contents:`const FILES=${JSON.stringify(F)},MODEL=${JSON.stringify(read('heart/heart.json'))};\n${src}`,loader:'js',resolveDir:root}})}};
const js=(await esbuild.build({entryPoints:[at('app.js')],plugins:[packed],bundle:true,format:'esm',minify:true,write:false,charset:'utf8'})).outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const face=`@font-face{font-family:"Hanken Grotesk";font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(font,'files/hanken-grotesk-latin-wght-normal.woff2')).toString('base64')}) format("woff2")}`;
const licenses=[['Code (MIT)',read('LICENSE.txt')],['Text, drawings and patient images (CC BY 4.0)',read('LICENSE-CONTENT.txt')],['Hanken Grotesk',fs.readFileSync(path.join(font,'LICENSE'),'utf8')]].map(([t,s])=>`<details><summary style="color:#fff">${t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:14px">${esc(s)}</pre></details>`).join('');
let h=read('index.html').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>\n?/,'');
h=swap(h,'<link rel="stylesheet" href="style.css">',`<style>${face}\n${read('style.css')}</style>`);h=swap(h,'href="LICENSE.txt"','href="#licenses"');
h=swap(h,'<ol id="refs"></ol>',`<ol id="refs"></ol><h3 id="licenses">Full license texts</h3>${licenses}`);h=swap(h,'<script type="module" src="app.js"></script>',`<script type="module">${js}</script>`);
const out=at('Stroke-in-the-young-pregnancy-children.html');fs.writeFileSync(out,h);console.log(out,(h.length/1e6).toFixed(1)+' MB');
