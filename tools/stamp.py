"""Give every script and style sheet of a simulator a fresh ?v= so browsers never mix old and new files.
Usage: python3 tools/stamp.py VERSION [simulator ...]   (no names: all simulators; trials: the trials lab)"""
import pathlib, re, sys
import offline
root = pathlib.Path(__file__).resolve().parent.parent / 'simulators'
v, names = sys.argv[1], sys.argv[2:] or [d.name for d in root.iterdir() if d.is_dir()]
page = re.compile(r'((?:src|href)=")((?!https?:|//|\.\./\.\./)[^"?]+\.(?:js|css))(?:\?v=[^"]*)?(")')
code = re.compile(r"((?:from|import)\s*\(?\s*['\"])(\.{1,2}/[^'\"?]+\.js)(?:\?v=[^'\"]*)?(['\"])")
mark = lambda m: m[0] if '/lib/' in '/' + m[2] or '.min.' in m[2] else f'{m[1]}{m[2]}?v={v}{m[3]}'
for name in names:
    d = root.parent / name if name == 'trials' else root / name
    files = [(d / 'index.html', page)] + [(f, code) for f in d.rglob('*.js') if not {'lib', 'tests', 'build', 'node_modules'} & set(f.relative_to(d).parts) and '.min.' not in f.name]
    for f, rx in files:
        s = f.read_text(); t = rx.sub(mark, s)
        if t != s: f.write_text(t)
offline.run()  # saved copies for offline use compare these lists
