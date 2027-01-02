"""Packs the straightened scans (see README) into gray WebP tile sheets, six slices to a row.
python3 sheets.py FOLDER_WITH_NPZ  ->  ../scans/ID-SEQ.webp and ../scans.js"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); W, H, COL = 384, 456, 6
D, A, F = 'dwi', 'adc', 'flair'
# id: series, first slice, last slice
PICK = {'1337': ([D, A], 4, 22), '693': ([D, A, F], 8, 22), '1060': ([D, A], 4, 22), '550': ([D, A], 3, 21), '1286': ([D, A], 6, 20), '695': ([D, A, F], 9, 23), '1123': ([D, A], 4, 22), '265': ([D, A], 10, 22),
        '1043': ([D, A], 0, 0), '1487': ([D, A], 0, 0), '549': ([D, A], 0, 0), '292': ([D, A], 0, 0), '1530': ([D, A], 0, 0)}
MID = {'1043': 18, '1487': 12, '549': 13, '292': 18, '1530': 7}  # for the exercises: seven slices around the spot
def span(n, a, b, m): return (a, b) if b else (max(0, m - 3), m + 3)
def pack(job):
    n, k, a, b = job; v = np.load(f'{sys.argv[1]}/s{n}.npz')[k]; b = min(b, len(v) - 1)
    # the ADC maps come in different units, so each is scaled to its own fluid
    top = np.percentile(v[v > 0], 98.5) if k == 'adc' else np.percentile(v[v > np.percentile(v, 50)], 99.8) * 1.04
    u = np.clip(v[a:b + 1] / top * 255, 0, 255).astype('uint8'); m = len(u); s = np.zeros((-(-m // COL) * H, COL * W), 'uint8')
    for i, t in enumerate(u): s[i // COL * H:i // COL * H + H, i % COL * W:i % COL * W + W] = t
    f = f'{HERE}/../scans/{n}-{k}.webp'; Image.fromarray(s).convert('RGB').save(f, quality=78, method=4); return n, m, os.path.getsize(f)
if __name__ == '__main__':
    J = {n: (q, *span(n, a, b, MID.get(n))) for n, (q, a, b) in PICK.items()}
    with Pool(4) as p: r = p.map(pack, [(n, k, a, b) for n, (q, a, b) in J.items() for k in q])
    c = {n: m for n, m, _ in r}
    open(f'{HERE}/../scans.js', 'w').write('// Made by build/sheets.py: series, first slice and number of slices of each scan.\nconst SCANS = ' + json.dumps({n: {'seq': q, 'z0': a, 'n': c[n]} for n, (q, a, b) in J.items()}) + ";\nif (typeof module !== 'undefined') module.exports = { SCANS };\n")
    print(len(r), 'sheets', round(sum(x[2] for x in r) / 1e6, 2), 'MB')
