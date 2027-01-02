"""Pack the simulator into one HTML file that opens offline. Run: python3 build/single.py output.html"""
import base64, os, re, sys
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), ''); S = H + '../'; A = S + '../../assets/'
read = lambda f: open(f, encoding='utf-8').read()
esc = lambda t: t.replace('&', '&amp;').replace('<', '&lt;')
# the modules share no names, so without import and export they can follow each other in one script
js = '\n'.join(re.sub(r'^export ', '', re.sub(r'^import .*\n', '', read(S + f), flags=re.M), flags=re.M) for f in ('refs.js', 'logic.js', 'content.js', 'app.js'))
fonts = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(open(A + m[1], 'rb').read()).decode() + ')', read(A + 'fonts.css'))
h = read(S + 'index.html')
def swap(pattern, text):
    global h
    h, n = re.subn(pattern, lambda m: text, h, flags=re.S); assert n == 1, pattern
swap(r'<!-- search -->.*?<!-- /search -->', '')
swap(r'<link rel="icon"[^>]*>', '')
swap(r'<link rel="stylesheet" href="style\.css[^>]*>', '<style>' + read(S + 'style.css') + '</style>')
swap(r'<link rel="stylesheet" href="[^"]*fonts\.css[^>]*>', '<style>' + fonts + '</style>')
swap(r'<script src="[^"]*bar\.js[^>]*></script>', '')
swap(r'<script type="module" src="app\.js[^>]*></script>', '<script type="module">' + js.replace('</script', '<\\/script') + '</script>')
h = re.sub(r'href="(LICENSE\.txt|[^"]*-LICENSE\.txt)"', 'href="#licenses"', h)
texts = [('Code', S + 'LICENSE.txt'), ('Text and cases', S + 'LICENSE-CONTENT.txt'), ('Figtree', A + 'fonts/figtree-LICENSE.txt'), ('Rounded M+ 1c', A + 'fonts/rounded-LICENSE.txt')]
swap(r'<ul id="src"></ul>', '<ul id="src"></ul><h3 id="licenses">Full license texts</h3>' + ''.join(f'<details><summary>{t}</summary><pre style="white-space:pre-wrap;font:inherit;font-size:14px">{esc(read(f))}</pre></details>' for t, f in texts))
open(sys.argv[1], 'w', encoding='utf-8').write(h); print(sys.argv[1], round(len(h) / 1e6, 2), 'MB')
