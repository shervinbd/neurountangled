"""Makes the pictures and answers of the two group activities (group/). Run it after a scan or an answer changes in the simulators it reads:
   python3 tools/group-bake.py     (needs numpy, pillow and scikit-image)
Nothing is judged here. Each answer is taken from the simulator that is named beside it, and only turned into a place on the picture.
Writes group/pics/*.webp, group/place.json and group/scans.json."""
import base64, gzip, json, os, re, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from skimage import filters, measure, morphology
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; SIM = R + 'simulators/'; OUT = R + 'group/pics/'; os.makedirs(OUT, exist_ok=True)
def js(path, what):  # the lists of a simulator, read by node
    return json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import * as m from '{SIM}{path}'; console.log(JSON.stringify({what}))"], check=True, capture_output=True, text=True).stdout)
def save(a, name, q=80): Image.fromarray(a).save(OUT + name + '.webp', quality=q, method=6)
def outline(mask, w, h, tol=.6, least=12):
    """The edges of a mask as polygons, in percent of the width and height. Holes are dropped."""
    m = np.pad(mask.astype(float), 1); o = []
    for c in measure.find_contours(m, .5):
        c = measure.approximate_polygon(c, tol); y, x = c[:, 0] - .5, c[:, 1] - .5
        if len(c) > 3 and np.sum(x[:-1] * y[1:] - x[1:] * y[:-1]) > least * 2 or len(c) > 3 and np.sum(x[:-1] * y[1:] - x[1:] * y[:-1]) < -least * 2: o.append([[round(float(a) / w * 100, 1), round(float(b) / h * 100, 1)] for a, b in zip(x[:-1], y[:-1])])
    return o

# ---------- Localize it ----------
tmp = tempfile.mktemp(suffix='.json'); subprocess.run(['node', R + 'tools/group-place.mjs', tmp], check=True); D = json.load(open(tmp)); os.remove(tmp)
M, V = D['mri'], D['vol']; nx, ny, nz = M['dim']; C = M['cols']; im = np.asarray(Image.open(SIM + 'vascular-territories/mri/t1.webp').convert('L'))
t1 = np.stack([im[(k // C) * ny:(k // C + 1) * ny, (k % C) * nx:(k % C + 1) * nx] for k in range(nz)])  # z, y, x
ks = list(range(6, nz - 8, 6)); any_ = (t1 > 25).any(0); ys, xs = np.where(any_); y0, y1, x0, x1 = max(0, ys.min() - 3), min(ny, ys.max() + 4), max(0, xs.min() - 3), min(nx, xs.max() + 4)
# as radiologists look at it: the patient's left on the right of the picture, the front on top
flip = lambda a: a[..., ::-1, ::-1]; w, h, col = x1 - x0, y1 - y0, 6; rows = -(-len(ks) // col); sheet = np.zeros((rows * h, col * w), np.uint8)
for n, k in enumerate(ks): sheet[n // col * h:(n // col + 1) * h, n % col * w:(n % col + 1) * w] = flip(t1[k, y0:y1, x0:x1])
save(sheet, 'brain', 82)
side = t1[:, y0:y1, nx // 2 + 1][::-1, ::-1]; save(side, 'side', 80)  # the middle of the head from the side, with the face on the left
mm = lambda i, d: M['org'][d] + i * M['sp']; P = []
for p in D['out']:
    L = np.array(p.pop('L')); X, Y, Z = L % V['dim'][0], L // V['dim'][0] % V['dim'][1], L // V['dim'][0] // V['dim'][1]; vm = np.zeros(V['dim'][::-1], bool); vm[Z, Y, X] = True; area = {}
    for n, k in enumerate(ks):  # the infarct on each slice of the phone
        z = round((mm(k, 2) - V['org'][2]) / V['sp']); gy = np.round((mm(np.arange(y0, y1), 1) - V['org'][1]) / V['sp']).astype(int); gx = np.round((mm(np.arange(x0, x1), 0) - V['org'][0]) / V['sp']).astype(int)
        if not 0 <= z < V['dim'][2]: continue
        ok = np.outer((gy >= 0) & (gy < V['dim'][1]), (gx >= 0) & (gx < V['dim'][0])); m = flip(vm[z][np.clip(gy, 0, V['dim'][1] - 1)][:, np.clip(gx, 0, V['dim'][0] - 1)] & ok)
        if m.sum() > 20: area[n] = [int(m.sum()), outline(filters.gaussian(morphology.closing(np.pad(m, 12), morphology.disk(6)).astype(float), 2)[12:-12, 12:-12] > .5, w, h)]  # one smooth outline over the folds, only for the eye. The points come from the grid
    p['k'] = max(area, key=lambda n: area[n][0]); p['area'] = {n: a[1] for n, a in area.items()}
    p['grid'] = base64.b64encode(gzip.compress(bytes(map(int, p['grid'])), 9, mtime=0)).decode(); P.append(p)
json.dump({'w': int(w), 'h': int(h), 'cols': col, 'z': [round(mm(k, 2), 2) for k in ks], 'x': [round(mm(x0, 0) - M['sp'] / 2, 2), round(mm(x1 - 1, 0) + M['sp'] / 2, 2)], 'y': [round(mm(y0, 1) - M['sp'] / 2, 2), round(mm(y1 - 1, 1) + M['sp'] / 2, 2)], 'side': [round(mm(0, 2) - M['sp'] / 2, 2), round(mm(nz - 1, 2) + M['sp'] / 2, 2)], 'grid': D['grid'], 'cases': P}, open(R + 'group/place.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print('patients', len(P), 'slices', len(ks), w, h)

# ---------- Read the scan together ----------
S = []; W, H = 416, 516
def tile(path, z, w, h, col): return np.asarray(Image.open(SIM + path).convert('RGB').crop((z % col * w, z // col * h, (z % col + 1) * w, (z // col + 1) * h))).astype(int)
def grey(hu, ww, wl): return np.clip((hu - (wl - ww / 2)) / ww * 255, 0, 255).astype(np.uint8)
def up(a, k=2): return np.asarray(Image.fromarray(a).resize((a.shape[1] * k, a.shape[0] * k), Image.BICUBIC))
def crop(hu, pad=8):  # the head without the empty border
    m = hu > -300; ys, xs = np.where(m); return max(0, ys.min() - pad), min(hu.shape[0], ys.max() + pad), max(0, xs.min() - pad), min(hu.shape[1], xs.max() + pad)
def ring(x, y, r, w, h): return {'x': round(x / w * 100, 1), 'y': round(y / h * 100, 1), 'r': round(r / w * 100, 1)}
def put(id, pic, a, sim, case, **k): save(a, pic); S.append({'id': id, 'pic': pic, 'w': a.shape[1], 'h': a.shape[0], 'sim': sim, 'case': case, **k})
REG = ['', 'C', 'L', 'IC', 'I', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6']
ct = {c['id']: c for c in js('stroke-ct/cases.js', 'm.CASES')}; NAME = js('stroke-ct/cases.js', 'm.NAME')
def early(c, z):
    q = ct[c]; t = tile(f'stroke-ct/cases/{c}-ct.webp', z, W, H, 7); hu = t[..., 0] + t[..., 1] * 256 - 100; a, b, l, r = crop(hu); g = tile(f'stroke-ct/cases/{c}-reg.webp', z, 208, 258, 7); reg = np.round(g[..., 0] / 20).astype(int); left = g[..., 1] > 127
    m = np.zeros((258, 208), bool); on = []
    for n in q['core']:
        k = (reg == REG.index(n)) & (left == (q['side'] == 'L'))
        if k.sum() > 14: m |= k; on.append(n)
    m = m.repeat(2, 0).repeat(2, 1)[a:b, l:r]; pic = up(grey(hu, 40, 36)[a:b, l:r])
    put(f'ct-{c}', f'ct-{c}', pic, 'stroke-ct', c, kind='ct', who=q['who'], say=q['ct'], on=[NAME[n] for n in on], area=outline(m, r - l, b - a) if on else [])
def blocked(c, z=None):
    q = ct[c]; o = q['occ'][0]; k = z if z is not None else int(np.clip(round((o[2] + 50.75) / 2.5), 0, 55)); t = tile(f'stroke-ct/cases/{c}-cta{int(k > 27)}.webp', k % 28, W, H, 7); hu = t[..., 0] + t[..., 1] * 256 - 100; a, b, l, r = crop(hu)
    x, y = 416 - (o[0] + 93.6) / .45, 516 - (o[1] + 136.1) / .45
    put(f'cta-{c}', f'cta-{c}', up(grey(hu, 600, 200)[a:b, l:r]), 'stroke-ct', c, kind='cta', who=q['who'], say=q['artery'] + ' ' + q['cta'], spot=ring(x - l, y - a, 12 / .45, r - l, b - a))
hem = {c['id']: c for c in js('hemorrhage-ct/cases.js', 'm.CASES')}
def bleed(c, z, kind='blood', mark=None, say='where'):
    q = hem[c]; s = q['S']; hu = tile(f'hemorrhage-ct/scans/{c}.webp', z, s, s, 6)[..., 0] * q.get('st', 1) + q.get('lo', -40); m = tile(f'hemorrhage-ct/scans/{c}-m.webp', z, s, s, 6)[..., 0] > 127; a, b, l, r = crop(np.where(hu > -30, hu, -999)); more = {}
    if mark: more['spot'] = ring(mark[1] - l, mark[2] - a, 9 / q['mm'], r - l, b - a)
    else: more['area'] = outline(m[a:b, l:r], r - l, b - a)
    put(f'{kind}-{c}', f'{kind}-{c}', up(grey(hu, 80, 40)[a:b, l:r]), 'hemorrhage-ct', c, kind=kind, who=q['who'], say=q[say], **more)
dsa = {c['id']: c for c in js('thrombectomy/cases.js', 'm.CASES')}; RUNS = js('thrombectomy/cases.js', 'm.RUNS')
def angio(c):
    q = dsa[c]; assert not q.get('sim'); n = RUNS[str(q['before'])][0]; k = min(n - 1, max(0, int(q['t'] * (n - 1) + .5))); im = Image.open(SIM + f"thrombectomy/runs/{q['before']}C.webp").convert('L'); w, h = im.width // 4, im.height // -(-n // 4)
    # the license allows no changed version, so this is one whole frame, with nothing cropped, drawn or brightened
    a = np.asarray(im.crop((k % 4 * w, k // 4 * h, (k % 4 + 1) * w, (k // 4 + 1) * h))); Image.fromarray(a).save(OUT + f'dsa-{c}.webp', quality=92, method=6); x, y = q['spot'][0]
    S.append({'id': f'dsa-{c}', 'pic': f'dsa-{c}', 'w': w, 'h': h, 'sim': 'thrombectomy', 'case': c, 'kind': 'dsa', 'who': f"Injection into the {q['side']} side, seen from the front", 'say': q['name'] + '. ' + q['segWhy'], 'spot': {'x': x, 'y': y, 'r': 7}})
mra = {c['id']: c for c in js('aneurysm-avm/cases.js', 'm.FIND')}; GEO = js('aneurysm-avm/geometry.js', 'm.MRA'); SITE = js('aneurysm-avm/cases.js', 'm.SITES')
def sac(c):
    q, g = mra[c], GEO[c]; h, s = g['h'], 640 / 150; im = Image.open(SIM + f'aneurysm-avm/img/{c}.webp').convert('L').crop((0, 0, 640, h)); a = np.asarray(im)[:, ::-1]  # the front view, stored as its mirror image
    more = {}
    if g['les']: p = g['les'][0]; more = {'spot': ring(320 - p['x'] * s, h - p['z'] * s, max(7, q['mm'] * .9) * s, 640, h), 'site': SITE[q['site']][0]}
    put(f'mra-{c}', f'mra-{c}', np.ascontiguousarray(a), 'aneurysm-avm', c, kind='mra', who=f"{q['age']} years old" if q.get('age') else '', say=q.get('where') or q['look'], **more)
first = lambda c, n, k: c[k].update({n: re.match(r'(?:[^.]+\.\s*){3}', c[k][n])[0].strip()})  # only what one still picture can show
first(mra, 'look', '151'); dsa['w']['segWhy'] = dsa['w']['segWhy'].split(' You see its full size')[0]
# from easy to hard within each kind
for c, z in [('k', 11), ('n', 12), ('m', 11), ('l', 11), ('p', 12)]: early(c, z)
for c in 'mok': blocked(c)
for c in 'agw': angio(c)
bleed('c1', 10); bleed('c13', 4, 'ivh', hem['c13']['dmarks'][0], 'dsay')
for c in ['336', '471', '104', '408', '473', '151']: sac(c)
json.dump(S, open(R + 'group/scans.json', 'w'), ensure_ascii=False, indent=0)
print('scans', len(S))
