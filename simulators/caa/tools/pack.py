# Packs the page into one offline HTML file. Usage, from the repository root: python3 tools/pack.py . CAA-brain-explorer.html
import re,base64,subprocess,urllib.request,sys,json
S,OUT=sys.argv[1],sys.argv[2];rd=lambda f:open(f'{S}/{f}',encoding='utf8').read();b=lambda d:base64.b64encode(d).decode();rb=lambda f:open(f'{S}/{f}','rb').read()
js=subprocess.run(['npx','esbuild',f'{S}/app.js','--bundle','--minify','--format=iife','--charset=utf8','--log-level=warning'],capture_output=True,text=True,check=True).stdout
html,css=rd('index.html'),rd('style.css')
url=re.search(r'href="(https://fonts\.googleapis[^"]+)"',html)[1].replace('&amp;','&')
f=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130.0 Safari/537.36'})).read().decode()
bl=re.findall(r'/\* ([\w-]+) \*/\s*(@font-face \{.*?\})',f,re.S);cache={};fc=''
for n,x in bl:
    if n!='latin':continue
    u=re.search(r'url\((\S+?)\)',x)[1];cache.setdefault(u,b(urllib.request.urlopen(u).read()));fc+=x.replace(u,'data:font/woff2;base64,'+cache[u])+'\n'
assert fc
scans={i:'data:image/jpeg;base64,'+b(rb('scans/'+i)) for i in sorted(set(re.findall(r"'([\w-]+\.jpg)'",rd('app.js'))))}
files={f'mri/{k}.webp':b(rb(f'mri/{k}.webp')) for k in('swi','t2star','t2','flair','t1')};files['brain-data.json']=b(rb('brain-data.json'));files['stages.json']=b(rb('stages.json'))
shim="""const F={};for(const e of document.querySelectorAll('script[data-file]'))F[e.dataset.file]=e;const nf=window.fetch;window.fetch=(u,o)=>{const e=F[u];if(!e)return nf(u,o);const s=atob(e.textContent.trim()),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return Promise.resolve(new Response(new Blob([a],{type:e.dataset.type})))};"""
n=js.count('scans/');js=re.sub(r'src="scans/\$\{(\w+)\}"',r'src="${window.SCANS[\1]}"',js);js=re.sub(r'"scans/"\+(\w+\[0\])',r'window.SCANS[\1]',js);js=re.sub(r'`scans/\$\{(\w+\[0\])\}`',r'window.SCANS[\1]',js);assert n==2 and 'scans/' not in js,(n,js.count('scans/'))
js=js.replace('</script','<\\/script')
html=re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n?','',html);html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+fc+css+'</style>');html=re.sub(r'<meta name="claude:search".*?>\n','',html)
tags=''.join(f'<script type="text/plain" data-file="{k}" data-type="{"image/webp" if k.endswith("webp") else "application/json"}">{v}</script>\n' for k,v in files.items())
lic='<!-- three.js r170, MIT License, Copyright (c) 2010-2024 three.js authors. Red Hat fonts, SIL Open Font License 1.1. Volunteer MRI: OpenNeuro ds000221, CC0. Patient images: CC BY 4.0, credited on the page. -->\n'
new=tags+'<script>window.SCANS='+json.dumps(scans)+';'+shim+'</script>\n<script>'+js+'</script>'
old='<script type="module" src="app.js"></script>';assert old in html;html=html.replace(old,new).replace('<!DOCTYPE html>\n','<!DOCTYPE html>\n'+lic)
open(OUT,'w',encoding='utf8').write(html);print(len(html)/1e6,'MB; links out:',sorted(set(re.findall(r'(?:src|href)="(?!data:|https://doi|https://creative|#)([^"$]{1,60})',html.split('<script type="text/plain"')[0]))))
