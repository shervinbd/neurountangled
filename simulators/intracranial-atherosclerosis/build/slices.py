"""Slices for the plaque lab, made to look like DWI from the open T1 scan in vascular-territories/mri (OpenNeuro ds000221, CC0). Run from the simulators folder.
Prints the box of each slice in mm: x of the left edge, top edge (y or z), and mm per pixel."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from volume import O, SP, mask, t1
top = lambda i: O[i] + SP * (t1.shape[i] - 1)
# DWI: no skull, black fluid, gray matter a little brighter than white matter, coarse voxels
D = np.interp(nd.gaussian_filter(t1, .5), [25, 60, 95, 130, 165, 200, 235], [5, 34, 92, 106, 88, 74, 68]) * nd.gaussian_filter(mask.astype('f4'), .5)
D = nd.gaussian_filter(D, .75); rng = np.random.default_rng(3)
D = D * (1 + .05 * nd.gaussian_filter(rng.normal(0, 1, D.shape), 9) * 40)
S = {}
for z in (-36, -32, -28, -24, -20): S[f'b{-z}'] = ('ax', z, (48, 28, -48, -78))
S['b0'] = ('ax', 2, None)
for z in (6, 16, 26, 36): S[f'm{z}'] = ('ax', z, None)
S['mc'] = ('co', -2, None); out = {}
for k, (p, c, box) in S.items():
    ax = 2 if p == 'ax' else 1; i = round((c - O[ax]) / SP); a = D.take(range(i - 1, i + 2), ax).mean(ax).T[::-1, ::-1]; t1x, t2 = top(0), top(1 if ax == 2 else 2)
    if box: x0, y0, x1, y1 = [round((t1x - box[0]) / SP), round((t2 - box[1]) / SP), round((t1x - box[2]) / SP), round((t2 - box[3]) / SP)]
    else: ys, xs = np.where(a > 20); x0, y0, x1, y1 = xs.min() - 9, ys.min() - 9, xs.max() + 10, ys.max() + 10
    a = np.pad(a, 20); a = a[y0 + 20:y1 + 20, x0 + 20:x1 + 20]; h, w = a.shape
    n = [nd.zoom(rng.normal(0, 5.2, (h // 2 + 2, w // 2 + 2)), 2, order=1)[:h, :w] for _ in 'ab']; a = np.hypot(a + n[0], n[1])  # the noise of a magnitude image
    s = 4 if box else 3; I = Image.fromarray((a * 1.3).clip(0, 255).astype('u1')).resize((w * s, h * s), Image.BICUBIC)
    I.save(f'intracranial-atherosclerosis/scans/{k}.webp', quality=82, method=6); out[k] = [round(float(t1x - x0 * SP + SP / 2), 2), round(float(t2 - y0 * SP + SP / 2), 2), round(SP / s, 4), *I.size]
print(json.dumps(out))
