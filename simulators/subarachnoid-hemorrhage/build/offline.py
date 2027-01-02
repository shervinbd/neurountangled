"""Makes the one-file offline copy. Usage: offline.py <app folder> <bundled app.js> <font.woff2> <output.html>
Bundle first with: esbuild app.js --bundle --format=iife --charset=utf8 --outfile=bundle.js"""
import base64, glob, html, json, os, sys
app, js, font, out = sys.argv[1:]
rd = lambda f: open(f, encoding='utf-8').read()
b64 = lambda f: base64.b64encode(open(f, 'rb').read()).decode()
def sub(t, a, b):
    assert t.count(a) == 1, (t.count(a), a); return t.replace(a, b)
t = rd(app + '/index.html')
t = sub(t, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;800&display=swap">\n', '')
face = '@font-face{font-family:"Hanken Grotesk";font-weight:400 800;src:url(data:font/woff2;base64,' + b64(font) + ') format("woff2")}\n'
t = sub(t, '<link rel="stylesheet" href="style.css">', '<style>' + face + rd(app + '/style.css') + '</style>')
t = sub(t, 'href="LICENSE.txt"', 'href="#licenses"'); t = sub(t, 'href="LICENSE-SCANS.txt"', 'href="#licenses"')
lic = ''.join(f'<h3>{h}</h3><pre style="white-space:pre-wrap;font:inherit;font-size:15px;overflow-wrap:anywhere;margin:0">{html.escape(rd(app + "/" + f))}</pre>' for h, f in (('Code license', 'LICENSE.txt'), ('Scan licenses', 'LICENSE-SCANS.txt')))
t = sub(t, '</ul></div></div></div></section>', '</ul></div></div><div id="licenses">' + lic + '</div></div></section>')
scans = {os.path.basename(f)[:-5]: b64(f) for f in sorted(glob.glob(app + '/scans/*.webp'))}
code = rd(js); assert '</script' not in code
t = sub(t, '<script type="module" src="app.js"></script>', '<script>window.SCAN_DATA=' + json.dumps(scans) + '</script>\n<script>\n' + code + '</script>')
open(out, 'w', encoding='utf-8').write(t); print(len(scans), 'scans', round(os.path.getsize(out) / 1e6, 1), 'MB')
