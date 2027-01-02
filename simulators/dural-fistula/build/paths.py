"""Makes data/paths.json and data/veins.json from the traced veins of the venous thrombosis simulator.
The middle line of each traced sinus is measured from its surface. Veins that the scan does not show well are drawn by hand.
Run: python3 build/paths.py path/to/venous-thrombosis/mesh/veins.json   (needs numpy and scipy)"""
import json, gzip, base64, os, sys
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
MESH = {m['k']: m for m in json.load(open(sys.argv[1]))}

def middle(k, step=6):
    m = MESH[k]; p = np.frombuffer(gzip.decompress(base64.b64decode(m['p'])), '<i2').reshape(-1, 3) / 50
    i = np.frombuffer(gzip.decompress(base64.b64decode(m['i'])), '<u2').reshape(-1, 3)
    e = np.vstack([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]]); w = np.linalg.norm(p[e[:, 0]] - p[e[:, 1]], axis=1) + 1e-6
    g = coo_matrix((w, (e[:, 0], e[:, 1])), shape=(len(p),) * 2).tocsr(); far = lambda d: int(np.where(np.isfinite(d), d, -1).argmax())
    a = far(dijkstra(g, False, 0)); d = dijkstra(g, False, a); L = d[far(d)]
    q = np.array([p[(d >= t - step * .7) & (d < t + step * .7)].mean(0) for t in np.arange(step / 2, L, step)])
    return np.vstack([q[:1], (q[:-2] + q[1:-1] * 2 + q[2:]) / 4, q[-1:]])
def way(k, first): # start at the end that is nearest to "first"
    q = middle(k); return q if np.linalg.norm(q[0] - first) < np.linalg.norm(q[-1] - first) else q[::-1]
def join(*a): return np.vstack([np.atleast_2d(np.array(x, float)) for x in a])

TOP, BACK, CONF, JL, JR = [89, 140, 196], [83, 215, 125], [83, 217, 47], [160, 177, 57], [14, 168, 55]
GAL, CAV, PK, SYL, LAB, PET, FRO, VER, BAS, FRONT = [87, 160, 94], [104, 92, 62], [131, 122, 62], [152, 100, 92], [166, 146, 104], [109, 127, 48], [92, 32, 77], [90, 187, 62], [118, 124, 82], [91, 16, 146]
sss = way('sss', [92, 15, 89]); cut = lambda q, a, b: q[int(np.linalg.norm(q - a, axis=1).argmin()):int(np.linalg.norm(q - b, axis=1).argmin()) + 1]
P = {
  'sssA': cut(sss, FRONT, TOP), 'sssM': cut(sss, TOP, BACK), 'sssP': join(cut(sss, BACK, sss[-1]), CONF),
  'tsL': join(CONF, way('ts-l', CONF)), 'tsR': join(CONF, way('ts-r', CONF)),
  'sigL': join(way('sig-l', JL), [128, 141, 12], [126, 139, -14]), 'sigR': join(way('sig-r', JR), [56, 137, 10], [57, 136, -14]),
  'sts': join(GAL, [88, 170, 96], way('sts', GAL)[2:], CONF), 'icv': join([87, 100, 104], [88, 118, 108], [88, 138, 101], GAL),
  'bvr': join(BAS, [106, 139, 91], [95, 154, 94], GAL), 'unc': join(BAS, [124, 108, 74], [134, 96, 74], [146, 96, 84], SYL),
  'ver': join(VER, [87, 189, 74], [92, 183, 83], [85, 176, 89], [88, 167, 90], GAL),
  'lab': join(LAB, [168, 162, 90], [165, 173, 72], JL), 'ana': join(SYL, [161, 114, 100], [165, 130, 107], LAB),
  'smc': join(SYL, [147, 82, 84], [136, 70, 73], [120, 68, 64], [109, 80, 62], CAV),
  'tro': join(SYL, [161, 110, 112], [159, 116, 136], [147, 121, 160], [126, 126, 181], [103, 134, 193], TOP),
  'fro': join(FRO, [97, 20, 88], [103, 12, 106], [102, 9, 124], [96, 11, 138], FRONT), 'orb': join(FRO, [100, 46, 72], [106, 66, 66], CAV),
  'sov': join([122, 5, 74], [121, 18, 74], [118, 34, 69], [109, 60, 64], CAV), 'ips': join(CAV, [106, 110, 52], [116, 128, 34], [129, 144, 22], [127, 140, 6]),
  'sps1': join(CAV, [115, 106, 63], PK), 'sps2': join(PK, [144, 142, 60], [155, 163, 58], JL), 'brg': join(PET, [118, 125, 55], PK),
  'lmv': join(PET, [103, 130, 58], [104, 131, 70], [111, 128, 78], BAS),
  'pmv': join(PET, [101, 131, 40], [94, 134, 26], [90, 137, 10], [92, 141, -6], [86, 142, -20]), 'epi': join([86, 142, -20], [91, 142, -34], [87, 142, -48], [90, 142, -64]),
}
R = {'sssA': 3.2, 'sssM': 4, 'sssP': 4.6, 'tsL': 4.4, 'tsR': 4.4, 'sigL': 4, 'sigR': 4, 'sts': 3.2, 'icv': 1.7, 'bvr': 1.6, 'unc': 1.2, 'ver': 1.7, 'lab': 2, 'ana': 1.8, 'smc': 1.8, 'tro': 1.9, 'fro': 1.7, 'orb': 1.1, 'sov': 1.8, 'ips': 2, 'sps1': 1.7, 'sps2': 1.7, 'brg': 1.5, 'lmv': 1.3, 'pmv': 1.5, 'epi': 1.4}
FEED = {
  'ts': [[[171, 224, 14], [172, 212, 34], [167, 194, 50], JL], [[126, 108, 48], [146, 118, 44], [161, 140, 44], [165, 162, 49], JL]],
  'sss': [[[168, 104, 92], [167, 112, 126], [150, 120, 164], [116, 132, 192], TOP], [[8, 104, 92], [10, 112, 126], [28, 120, 164], [62, 132, 192], TOP]],
  'cav': [[[113, 128, 16], [112, 118, 40], [110, 104, 54], CAV], [[126, 104, 40], [122, 98, 54], [112, 95, 60], CAV]],
  'fro': [[[108, 76, 60], [112, 56, 61], [108, 40, 66], [99, 33, 72], FRO], [[70, 76, 60], [66, 56, 61], [72, 40, 66], [83, 33, 72], FRO]],
  'ver': [[[105, 98, 58], [122, 122, 66], [122, 152, 68], [106, 176, 66], VER], [[126, 224, 22], [118, 214, 44], [104, 200, 58], VER]],
  'pet': [[[126, 104, 40], [136, 112, 56], [126, 122, 58], PET], [[113, 134, 12], [118, 136, 30], [116, 130, 42], PET]],
}
r1 = lambda a: np.round(np.array(a, float), 1).tolist()
json.dump({'pipes': {k: {'r': R[k], 'p': r1(v)} for k, v in P.items()}, 'feed': {k: [r1(x) for x in v] for k, v in FEED.items()}}, open(os.path.join(HERE, 'paths.json'), 'w'), separators=(',', ':'))
json.dump([MESH[k] for k in ['sss', 'conf', 'ts-r', 'sig-r', 'ts-l', 'sig-l', 'sts', 'vog', 'cr', 'cl', 'tro', 'shell', 'e:ts-l', 'e:sss', 'e:deep']], open(os.path.join(HERE, 'veins.json'), 'w'), separators=(',', ':'))
print({k: len(v) for k, v in P.items()})
