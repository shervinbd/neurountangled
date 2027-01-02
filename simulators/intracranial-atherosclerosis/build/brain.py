"""Real brain shapes and cut faces for the 3D view of the plaque lab. Run from the simulators folder. Needs numpy, scipy, scikit-image, fast-simplification and Pillow.
Source: the T1 scan and the artery courses in vascular-territories/mri (scan: OpenNeuro ds000221, CC0; arteries: drawn for this site).
Writes brain/anatomy.json (meshes with the depth of each point in its groove), brain/arteries.json (courses in tenths of a mm) and brain/front.webp and brain/top.webp (the two cut faces)."""
import base64, gzip, json, os, sys
import fast_simplification as fs
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage import measure
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = 'intracranial-atherosclerosis/brain/'; os.makedirs(OUT, exist_ok=True)
CUT_Y, CUT_Z = -2.0, 36.0  # the left hemisphere is opened in front of the first and above the second
from volume import D, G, O, SP, T, mask, nx, ny, nz, t1, v
# the coarser map: which artery feeds each voxel
Nx, Ny, Nz = v['dim']; node = G(v['node'], '<u2'); 
own = np.concatenate([[-1], np.repeat(np.arange(len(T)), [b['m'] for b in T])]); br = own[node.astype(int)].reshape(Nz, Ny, Nx).transpose(2, 1, 0)
idx = [np.clip((np.arange(n) * SP + O[i] - v['org'][i]) / v['sp'], 0, d - 1) for i, (n, d) in enumerate(zip((nx, ny, nz), (Nx, Ny, Nz)))]
_, near = nd.distance_transform_edt(br < 0, return_indices=True); br = br[tuple(near)]
up = lambda b: nd.gaussian_filter(nd.map_coordinates(b.astype('f4'), np.meshgrid(*idx, indexing='ij'), order=1), 1.2)
ids = [b['id'].rstrip('0123456789') for b in T]; low = {'va', 'ba', 'sca', 'aic', 'lab', 'pp', 'sc', 'pic', 'lme', 'asa', 'mme'}
isin = lambda S: up(np.isin(br, [i for i, k in enumerate(ids) if k in S]))
X, Y, Z = np.meshgrid(*[np.arange(n) * SP + O[i] for i, n in enumerate((nx, ny, nz))], indexing='ij')
brain = nd.gaussian_filter(mask.astype('f4'), .7); V = nd.gaussian_filter(t1, .6); lev = 78.
stem = isin(low); V = np.where(brain > .3, V, 0)
def mesh(keep, target, shut=0):
    W = np.minimum(V, np.clip(keep, 0, 1) * 2 * lev)
    lb, _ = nd.label(W > lev); c = np.bincount(lb.ravel()); c[0] = 0; W = np.where((lb == c.argmax()) | (lb == 0), W, 0); full = nd.binary_fill_holes(nd.binary_closing(lb == c.argmax(), iterations=shut) if shut else lb == c.argmax()); hull = nd.binary_closing(np.pad(lb == c.argmax(), 12), iterations=10)[12:-12, 12:-12, 12:-12]; deep = nd.distance_transform_edt(hull) * SP; W = np.where(full & (W < lev), lev + 12, W)
    p, f, _, _ = measure.marching_cubes(np.pad(W, 1), lev); p -= 1
    for _ in range(9):  # Taubin smoothing: rounder, not smaller
        for lam in (.5, -.53):
            s = np.zeros_like(p); k = np.zeros(len(p))
            for i, j in ((0, 1), (1, 2), (2, 0)):
                for d in range(3): s[:, d] += np.bincount(f[:, i], p[f[:, j], d], len(p)) + np.bincount(f[:, j], p[f[:, i], d], len(p))
                k += np.bincount(f[:, i], minlength=len(p)) + np.bincount(f[:, j], minlength=len(p))
            p = p + lam * (s / k[:, None] - p)
    p, f = fs.simplify(p.astype('f4'), f.astype('i4'), target_count=target); dep = nd.map_coordinates(deep, p.T, order=1); p = p * SP + O; q = p[f]
    if np.einsum('ij,ij->i', q[:, 0], np.cross(q[:, 1], q[:, 2])).sum() < 0: f = f[:, ::-1]
    print(len(p), len(f), p.min(0).round(1), p.max(0).round(1)); assert len(p) < 65536
    z = lambda x: base64.b64encode(gzip.compress(x.tobytes(), 9)).decode(); return {'p': z((p * 100).round().astype('<i2')), 'i': z(f.astype('<u2')), 'd': z((dep * 20).clip(0, 255).astype('u1'))}
side = lambda s: nd.gaussian_filter((s > 0).astype('f4'), .5)
out = {'stem': mesh(stem * side(6 - Z), 34000, 3)}
left = (1 - stem) * side(-X - .4)
out['hemi'] = mesh(left * side(CUT_Y - Y) * side(CUT_Z - Z), 40000)
# arteries: id, side, radii, course in tenths of a mm
want = {'va', 'ba', 'p', 'cal', 'pit', 'sca', 'aic', 'pic', 'ica', 'a', 'sup', 'inf', 'orb', 'pre', 'prc', 'cen', 'apa', 'ate', 'mte', 'pte', 'ppa', 'ang', 'toc'}
art = [{'id': b['id'], 's': b['s'], 'a': b['a'], 'r': b['r'], 'p': np.array(b['p']).reshape(-1, 3)[np.unique(np.r_[0:len(b['p']) // 3:3, len(b['p']) // 3 - 1])].ravel().tolist(), 'n': i} for i, b in enumerate(T) if ids[i] in want]
json.dump(art, open(OUT + 'arteries.json', 'w'), separators=(',', ':'))
json.dump(out, open(OUT + 'anatomy.json', 'w'), separators=(',', ':')); print(os.path.getsize(OUT + 'anatomy.json'))
# cut faces, in the colors of a fixed brain: gray matter tan, white matter cream, fluid dark
def face(im, keep, name):
    k = 3; big = lambda q: np.clip(nd.zoom(q, k, order=3), 0, None); im, keep = big(im), big(keep); g = np.interp(im, [30, 70, 105, 140, 165, 190, 215], [0, .08, .48, .6, .76, .93, 1])
    stops = [0, .3, .5, .72, .9, 1]; rgb = np.stack([np.interp(g, stops, s) for s in ([44, 120, 186, 214, 238, 246], [22, 72, 140, 178, 216, 228], [24, 66, 122, 154, 190, 206])], -1)
    rng = np.random.default_rng(5); n = nd.gaussian_filter(rng.normal(0, 1, g.shape), 1.1) * 7 + nd.gaussian_filter(rng.normal(0, 1, g.shape), 5) * 26; al = np.clip((keep - .5) * 5 + .5, 0, 1)
    Image.fromarray(np.dstack([np.clip(rgb + n[..., None], 0, 255), al * 255]).astype('u1')[::-1, ::-1], 'RGBA').save(OUT + name, quality=84, method=6); print(name, g.shape[::-1], im.shape)
at = lambda i, mm: round((mm - O[i]) / SP); xs = slice(at(0, -74), at(0, 0) + 1);
zs = slice(at(2, -52), at(2, CUT_Z) + 1); y = at(1, CUT_Y); ys = slice(at(1, -112), y + 1); z = at(2, CUT_Z)
print('front x', O[0] + SP * xs.start, O[0] + SP * (xs.stop - 1), 'z', O[2] + SP * zs.start, O[2] + SP * (zs.stop - 1)); print('top y', O[1] + SP * ys.start, O[1] + SP * (ys.stop - 1))
solid = np.where(V > 30, 1., 0) * left; big_, _ = nd.label(solid > .5); solid = solid * (big_ == np.bincount(big_[big_ > 0]).argmax())
face(t1[xs, y, zs].T, nd.gaussian_filter(solid[xs, y, zs], .7).T, 'front.webp')
face(t1[xs, ys, z].T, nd.gaussian_filter(solid[xs, ys, z], .7).T, 'top.webp')
