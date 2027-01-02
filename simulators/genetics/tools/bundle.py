"""Pack the multi-file page into one HTML file that opens offline."""
import os,re,base64,urllib.request as u
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','');rd=lambda f:open(R+f,encoding='utf-8').read()
get=lambda x:u.urlopen(u.Request(x,headers={'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36'})).read()
h=rd('index.html');link=re.search(r'<link rel="stylesheet" href="(https://fonts[^"]+)">',h)
css=get(link[1].replace('400;500;600;700;800','400..800')).decode();lat=css[css.rindex('/* latin */'):]
src=re.search(r'url\((https[^)]+)\)',lat)[1];lat=lat.replace(src,'data:font/woff2;base64,'+base64.b64encode(get(src)).decode())
h=h.replace(link[0],'').replace('<link rel="stylesheet" href="style.css">','<style>'+lat+rd('style.css')+'</style>')
for f in('scan','data','lesions','wall','app'):
    s=rd(f+'.js')
    if f=='scan':
        a="const t = document.createElement('script'); t.src";assert a in s
        s=s.replace(a,"const d = document.getElementById('mri-' + key); if (d) { waiting[key] = w; MRI_DATA(key, d.textContent); return w; } "+a)
    assert '</script' not in s;tag=f'<script src="{f}.js"></script>';assert tag in h
    pre=''.join(f'<script type="text/plain" id="mri-{k}">{re.search(chr(39)+"(data:[^"+chr(39)+"]+)",rd("mri/"+k.lower()+".js"))[1]}</script>\n' for k in('FLAIR','T2','T1','T1C','SWI','DWI','ADC','TIS','DIST')) if f=='scan' else ''
    h=h.replace(tag,pre+'<script>'+s+'</script>')
o=R+'dist/';os.makedirs(o,exist_ok=True);open(o+'cerebrovascular-genetics-lab.html','w',encoding='utf-8').write(h);print(len(h)/1e6,'MB',re.findall(r'(?:src|href)="(?!https|#|data)[^"$]+"',h)[:5])
