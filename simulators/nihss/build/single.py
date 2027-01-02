"""Pack the whole simulator into one HTML file that opens offline: ../NIHSS-simulator.html"""
import base64, html, os, re
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/..')
text = lambda p: open(p, encoding='utf-8').read()
b64 = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
def once(s, a, b):
    assert s.count(a) >= 1, a
    return s.replace(a, b)
uri = lambda p: f"data:image/{'webp' if p.endswith('webp') else 'jpeg'};base64,{b64(p)}"
page, app, stage = text('index.html'), text('app.js'), text('stage.js')

# The page cannot fetch files next to it, so data comes from <script type="text/plain"> blocks and pictures from data URIs.
data = ''.join(f'<script type="text/plain" id="file-{p}">{b64(p)}</script>\n' for p in ['face.json', 'body.json', 'voice.mp3'])
helper = "const packed = async name => { const s = atob(document.getElementById('file-' + name).textContent), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return new Response(b); };\nconst PICTURES = {" + ','.join(f'"{p}":"{uri(p)}"' for p in ['skin.jpg', 'skinbump.jpg', 'examiner.webp'] + sorted('cards/' + f for f in os.listdir('cards'))) + '};'
stage = once(once(stage, 'await fetch(u)', 'await packed(u)'), "load(u, r, undefined, j)", "load(PICTURES[u], r, undefined, j)")
stage = once(stage, "load('examiner.webp',", "load(PICTURES['examiner.webp'],")
app = once(app, "fetch('voice.mp3')", "packed('voice.mp3')")
app = once(app, 'src="cards/picture.webp"', 'src="${PICTURES[\'cards/picture.webp\']}"').replace("'<img src=\"${PICTURES", "`<img src=\"${PICTURES")
app = once(app, 'behind them on the right">\'', 'behind them on the right">`')
app = once(app, 'src="cards/${n}.webp"', 'src="${PICTURES[`cards/${n}.webp`]}"')
app = once(app, 'href="ict-facekit-license.txt"', 'href="#about"')

# Style and font inside the page
page = re.sub(r'<link href="https://fonts[^>]*>', '', page)
font = f"@font-face{{font-family:'Instrument Sans';font-weight:400 700;src:url(data:font/woff2;base64,{b64('build/instrument-sans.woff2')}) format('woff2')}}\n"
page = once(page, '<link rel="stylesheet" href="style.css">', '<style>' + font + text('style.css') + '</style>')

# Full licence texts at the end of the credits, in place of links to files
lic = [('Code: MIT license', 'license.txt'), ('Teaching content: CC BY 4.0', 'license-content.txt'), ('Face model: ICT FaceKit, MIT license', 'ict-facekit-license.txt'), ('three.js: MIT license', 'build/three-license.txt'), ('Instrument Sans: SIL Open Font License', 'build/instrument-sans-license.txt')]
page = once(page, '<a href="license.txt">MIT license</a>', 'MIT license')
app = app.replace('<a href="#about">MIT license</a>', 'MIT license')
page = once(page, '<ul id="cred"></ul>', '<ul id="cred"></ul><h3>License texts</h3>' + ''.join(f'<details><summary>{t}</summary><pre style="white-space:pre-wrap;font:14px/1.5 inherit;font-family:inherit">{html.escape(text(p))}</pre></details>' for t, p in lic))

def script(m):
    p = m[1]; s = {'app.js': app, 'stage.js': stage}.get(p) or text(p)
    return '<script>' + s.replace('</script', '<\\/script') + '\n</script>\n'
page = re.sub(r'<script src="([^"]+)"></script>', script, page)
page = page.replace('<script>', data + '<script>\n' + helper + '\n</script>\n<script>', 1)
open('NIHSS-simulator.html', 'w', encoding='utf-8').write(page)
print(round(os.path.getsize('NIHSS-simulator.html') / 1e6, 1), 'MB')
