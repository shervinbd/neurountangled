"""Makes slice.js: one axial slice of a real brain, with a tissue class and an arterial
territory for every pixel.

    python3 build/make_slice.py <folder with t1.webp and tree.json> slice.js

The folder is mri/ of the Vascular territories in 3D simulator. It holds
  t1.webp    a T1 MRI of one healthy volunteer, OpenNeuro ds000221 (CC0), as a sheet of axial slices
  tree.json  an arterial tree, a brain mask, and for every voxel the artery that feeds it, adapted from
             the Digital 3D Brain MRI Arterial Territories Atlas (Liu et al., Sci Data 2023, CC BY-SA 4.0)
Needs numpy, scipy and Pillow.
"""
import sys, json, gzip, base64
import numpy as np
from scipy import ndimage as nd
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
ZMM = 8.0   # the level of the slice: lentiform nucleus, thalamus, internal capsule and insula together

# ---- read the two volumes -------------------------------------------------------------
R = {e['k']: e['d'] for e in json.load(open(src + '/tree.json'))}
vol, mri = R['vol'], R['vol']['mri']
gun = lambda s: gzip.decompress(base64.b64decode(s))
nx, ny, nz = vol['dim']; ox, oy, oz = vol['org']; sp = float(vol['sp'])
mx, my, mz = mri['dim']; px, py, pz = mri['org']; msp = float(mri['sp']); cols = mri['cols']
node = np.frombuffer(gun(vol['node']), np.uint16).reshape(nz, ny, nx)
bits = lambda s, n: np.unpackbits(np.frombuffer(gun(s), np.uint8), bitorder='little')[:n]
tis = bits(vol['tis'], nx * ny * nz).reshape(nz, ny, nx)
brain = bits(vol['mask'], mx * my * mz).reshape(mz, my, mx)
sheet = np.asarray(Image.open(src + '/t1.webp'))[:, :, 0]

# every node of the arterial tree belongs to one branch, and every branch to one territory here:
# 1 ACA (with Heubner), 2 MCA superior division, 3 MCA inferior division,
# 4 perforators (lenticulostriate and anterior choroidal), 5 PCA (with the thalamic branches)
GROUP = {1: 'a1 a2 per cma fpo aif sma pac pcu aco heu', 2: 'm1 ica sup orb pre prc cen apa',
         3: 'inf ate mte pte ppa ang toc', 4: 'lsa1 lsa2 lsa3 ach ach2 ach3',
         5: 'p1 p2 pco cal poc pit spl tub prf mid1 mid2 tge1 tge2 pch tec'}
KEY = {i: g for g, ids in GROUP.items() for i in ids.split()}
terr_of = [0]
for b in R['tree']: terr_of += [KEY.get(b['id'], 5)] * b['m']
terr_of = np.array(terr_of, np.uint8)

# ---- the slice ------------------------------------------------------------------------
k = int(round((ZMM - pz) / msp)); r, c = divmod(k, cols)
g = sheet[r * my:(r + 1) * my, c * mx:(c + 1) * mx].astype(np.float32)
ys, xs = np.mgrid[0:my, 0:mx]
iy = np.clip(((py + ys * msp - oy) / sp).round().astype(int), 0, ny - 1)
ix = np.clip(((px + xs * msp - ox) / sp).round().astype(int), 0, nx - 1)
kz = int(round((ZMM - oz) / sp))
lab = terr_of[node[kz]] * (tis[kz] > 0)
for dz in (-1, 1):                       # the map has gaps; the slices above and below fill most of them
    lab = np.where(lab == 0, terr_of[node[kz + dz]] * (tis[kz + dz] > 0), lab)
L = lab[iy, ix]

ball = lambda rad: np.hypot(*np.mgrid[-rad:rad + 1, -rad:rad + 1]) <= rad + .3
M = nd.median_filter(brain[k], size=7) > 0          # the brain mask, with its ragged edge smoothed
M = nd.binary_fill_holes(nd.binary_closing(M, ball(3)))
cc, _ = nd.label(M); M = cc == np.bincount(cc.ravel())[1:].argmax() + 1
near = nd.distance_transform_edt(L == 0, return_distances=False, return_indices=True)
terr = np.where(M, L[tuple(near)], 0).astype(np.uint8)   # pixels without a territory take the nearest one

# ---- tissue classes ---------------------------------------------------------------------
# Gray and white matter by brightness on T1; deep nuclei, capsule, thalamus and insula by position.
CSF, COR, WM, DGR, IC, THA, INS = 1, 2, 3, 4, 5, 6, 7
lo, hi = np.percentile(g[M], [5, 97]); n = np.clip((g - lo) / (hi - lo), 0, 1.3)
t = np.zeros(g.shape, np.uint8)
t[M & (n < .40)] = CSF; t[M & (n >= .40) & (n < .78)] = COR; t[M & (n >= .78)] = WM
midx = np.where(M)[1].mean()
dx = np.abs(xs - midx) * msp          # mm from the midline
yy = ys * msp                         # mm, increasing toward the front
deep = terr == 4
dlsa = nd.distance_transform_edt(~deep) * msp
t[deep & (t == COR)] = DGR; t[deep & (t == WM)] = IC
ylen = yy[deep].mean()
tha = ~deep & (dx < 24) & (dx > 2) & (yy < ylen - 4) & (yy > ylen - 38) & M   # gray beside the third ventricle, behind the lentiform
t[tha & (t == COR)] = THA
t[~deep & (dlsa < 5) & (t == WM) & (dx < 30)] = IC                             # the back limb of the capsule
t[((terr == 2) | (terr == 3)) & (dlsa < 13) & (dx > 20) & (t == COR)] = INS    # cortex just outside the lentiform

# ---- crop to the head; front at the top, the patient's left on the right ---------------------
head = nd.binary_fill_holes(nd.binary_closing(g > 28, np.ones((5, 5))))
hy, hx = np.where(head)
y0, y1, x0, x1 = max(0, hy.min() - 3), min(my, hy.max() + 4), max(0, hx.min() - 3), min(mx, hx.max() + 4)
cut = lambda a: np.ascontiguousarray(a[y0:y1, x0:x1][::-1, ::-1])
G, T, Z = cut(np.clip(g, 0, 255).astype(np.uint8)), cut(t), cut(terr)
Z = (Z * (T > 0)).astype(np.uint8)
H, W = G.shape
mid = float(x1 - 1 - midx)

def runs(a):
    a = a.ravel(); o = bytearray(); i = 0
    while i < len(a):
        j = i
        while j < len(a) and a[j] == a[i] and j - i < 255: j += 1
        o += bytes([int(a[i]), j - i]); i = j
    return base64.b64encode(bytes(o)).decode()

open(out, 'w').write('''/* One axial T1 slice of a healthy adult brain at the level of the basal ganglia, with a tissue
   class and an arterial territory for every pixel. Made by build/make_slice.py; sources and licenses
   are on the page and in LICENSE-SLICE.txt. The territory map (z) is under CC BY-SA 4.0.
   g: gray level per pixel, raw bytes. t, z: tissue class and territory, as (value, run length) pairs.
   The top is the front, and the patient's left is on the right. */
const SLICE = { w: %d, h: %d, px: %s, mid: %.1f, zmm: %g,
  g: '%s',
  t: '%s',
  z: '%s' };
if (typeof module !== 'undefined') module.exports = SLICE;
''' % (W, H, msp, mid, ZMM, base64.b64encode(G.tobytes()).decode(), runs(T), runs(Z)))
print(out, W, 'x', H, 'brain pixels', int(M.sum()))
