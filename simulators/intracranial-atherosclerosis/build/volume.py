"""The healthy brain that both build scripts use, from vascular-territories/mri: T1 and FLAIR volumes (x to the right, y forward, z up) and a mask without the skull."""
import base64, gzip, json
import numpy as np
from PIL import Image
from scipy import ndimage as nd
G = lambda s, t: np.frombuffer(gzip.decompress(base64.b64decode(s)), t)
D = {x['k']: x['d'] for x in json.load(open('vascular-territories/mri/tree.json'))}; T = D['tree']; v = D['vol']; m = v['mri']
nx, ny, nz = m['dim']; C = m['cols']; O = np.array(m['org']); SP = m['sp']
def volume(name):
    a = np.array(Image.open(f'vascular-territories/mri/{name}.webp').convert('L'))
    return np.stack([a[(k // C) * ny:(k // C) * ny + ny, (k % C) * nx:(k % C) * nx + nx] for k in range(nz)]).astype('f4').transpose(2, 1, 0)
t1, flair = volume('t1'), volume('flair')
# the brain without skull: fill the surface that vascular-territories already uses
S = json.load(open('vascular-territories/mri/brain.json'))[0]; sp_, si = G(S['p'], '<i2').reshape(-1, 3) / 100, G(S['i'], '<u4').reshape(-1, 3); q = (sp_ - O) / SP + 1e-4; hits = np.zeros((nx, ny, nz + 1), 'i1')
for t in q[si]:
    (x0, y0), (x1, y1) = np.ceil(t[:, :2].min(0)).astype(int), np.floor(t[:, :2].max(0)).astype(int)
    if x1 < x0 or y1 < y0: continue
    (ax, ay, az), (bx, by, bz), (cx, cy, cz) = t; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(d) < 1e-9: continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1), indexing='ij'); u = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / d; w = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / d; ok = (u >= 0) & (w >= 0) & (u + w <= 1)
    z_ = np.clip(np.ceil(u * az + w * bz + (1 - u - w) * cz), 0, nz).astype(int); np.add.at(hits, (gx[ok], gy[ok], z_[ok]), 1)
mask = np.cumsum(hits, 2)[:, :, :nz] % 2 == 1; mask = nd.binary_closing(nd.median_filter(mask, 3), iterations=4)
