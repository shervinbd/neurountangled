"""Turn the downloaded NIfTI scans into one grid per person: 384 x 456 at 0.5 mm, axial, the patient's right on the left.
Usage: python3 bake.py NAME ...   (names are in PEOPLE below; scans in $SRC, results in $OUT as .npz)"""
import SimpleITK as I, numpy as np, sys, os
from multiprocessing import Pool
from scipy import ndimage as N, optimize
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1)
W, H, MM = 384, 456, .5
SRC, OUT = os.environ.get('SRC', '/tmp'), os.environ.get('OUT', '/tmp/b')
pan = lambda n: dict(ref='flair', step=3.6, n=36, files=dict(flair=f'pan/sub-HML{n}_fl.nii.gz', t1=f'pan/sub-HML{n}_t1.nii.gz', t2s=f'pan/sub-HML{n}_t2s.nii.gz'))
soop = lambda n: dict(ref='dwi', native=1, files=dict(dwi=f'soop/{n}_tr.nii.gz', adc=f'soop/{n}_adc.nii.gz', flair=f'soop/{n}_fl.nii.gz', t1=f'soop/{n}_t1.nii.gz'))
thin = lambda n: dict(ref='flair', step=3.2, n=40, files=dict(flair=f'soop/{n}_fl.nii.gz', t1=f'soop/{n}_t1.nii.gz'))
dl = lambda n: dict(ref='w1', native=1, files={f'w{k}': f'dl/sub-{n}_w{k}.nii.gz' for k in (1, 2, 3)})
pvs = lambda n: dict(ref='t2', step=3.2, n=38, files=dict(t2=f'pvs/{n}_t2.nii.gz'))
def who(k): return dict(p=pan, s=soop, t=thin, d=dl, v=pvs)[k[0]](k[1:])
def rd(f):
    x = I.ReadImage(os.path.join(SRC, f), I.sitkFloat32)
    if x.GetDimension() == 4: x = x[:, :, :, 0]
    if np.prod(x.GetSize()) > 6e7: x = I.BinShrink(x, [1 + (q < .55 and i == int(np.argmin(np.array(x.GetSpacing())))) for i, q in enumerate(x.GetSpacing())])
    return I.DICOMOrient(x, 'LPS')  # x to the patient's left, y to the back, z up
thick = lambda x: x.GetSpacing()[2]
def small(x): f = [max(1, round(2 / q)) for q in x.GetSpacing()]; return I.BinShrink(x, f)
def rigid(fix, mov):
    """Same visit or later visit of one person: mutual information, six degrees of freedom."""
    fix, mov = small(fix), small(mov); r = I.ImageRegistrationMethod(); r.SetMetricAsMattesMutualInformation(40); r.SetMetricSamplingStrategy(r.REGULAR); r.SetMetricSamplingPercentage(.2)
    r.SetInterpolator(I.sitkLinear); r.SetOptimizerAsRegularStepGradientDescent(1., 1e-3, 120); r.SetOptimizerScalesFromPhysicalShift()
    r.SetShrinkFactorsPerLevel([2, 1]); r.SetSmoothingSigmasPerLevel([2, 1])
    t = I.Euler3DTransform(); s = fix.GetSize(); t.SetCenter(fix.TransformContinuousIndexToPhysicalPoint([q / 2 for q in s])); r.SetInitialTransform(t, inPlace=False)
    q = r.Execute(fix, mov); return q
def upright(x, native):
    """Head straight: turn (and tilt, when slices are thin) until left and right match best."""
    s = x.GetSize(); sp = x.GetSpacing(); g = I.Resample(x, [48, 56, 40], I.Transform(), I.sitkLinear, [x.GetOrigin()[0], x.GetOrigin()[1], x.GetOrigin()[2]], [s[i] * sp[i] / [48, 56, 40][i] for i in range(3)], x.GetDirection(), 0.)
    c0 = np.array(x.TransformContinuousIndexToPhysicalPoint([q / 2 for q in s])); D = np.array(x.GetDirection()).reshape(3, 3)
    a = I.GetArrayFromImage(g); m = a > np.percentile(a, 97) * .2; k = np.argwhere(m[8:]); zz, yy, xx = [(np.percentile(k[:, i], 1) + np.percentile(k[:, i], 99)) / 2 for i in range(3)]
    c = np.array(g.TransformContinuousIndexToPhysicalPoint((float(xx), float(yy), 20.))); 
    ax = np.stack(np.meshgrid(np.arange(-24, 9) * 3.5, np.arange(-22, 23) * 3.8, np.arange(-20, 0) * 3.6, indexing='ij'), -1)
    pts = ax.reshape(-1, 3); inv = np.linalg.inv(D * g.GetSpacing()); o = np.array(g.GetOrigin())
    pts = np.stack(np.meshgrid(np.arange(1, 22) * 3.6, np.arange(-22, 23) * 3.8, np.arange(-8, 14) * 4., indexing='ij'), -1).reshape(-1, 3)
    def val(p, th, ro, dx):
        R = rot(th, ro); q = (p * [1, 1, 1]) @ (D @ R).T + c + D[:, 0] * dx; return N.map_coordinates(a, ((q - o) @ inv.T).T[::-1], order=1)
    def cost(v): th, ro, dx = v[0], 0 if native else v[1], v[2]; l, r = val(pts, th, ro, dx), val(pts * [-1, 1, 1], th, ro, dx); return -np.corrcoef(l, r)[0, 1]
    best = min((optimize.minimize(cost, [t, 0, 0], method='Nelder-Mead', options=dict(initial_simplex=[[t, 0, 0], [t + .08, 0, 0], [t, .08, 0], [t, 0, 5]], maxiter=160)) for t in (-.15, 0, .15)), key=lambda r: r.fun)
    th, ro, dx = best.x; return c + D[:, 0] * dx, D @ rot(th, 0 if native else ro), round(-best.fun, 3)
def rot(th, ro): c, s, C, S = np.cos(th), np.sin(th), np.cos(ro), np.sin(ro); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]) @ np.array([[C, 0, S], [0, 1, 0], [-S, 0, C]])
def bake(name):
    P = who(name); X = {k: rd(f) for k, f in P['files'].items() if os.path.exists(os.path.join(SRC, f))}; ref = X[P['ref']]
    c, R, sym = upright(ref, P.get('native')); nz = ref.GetSize()[2]; sz = ref.GetSpacing()[2]
    if P.get('native'): step, n = sz, nz; D = np.array(ref.GetDirection()).reshape(3, 3); z0 = np.array(ref.GetOrigin()); base = lambda k: c + D[:, 2] * ((z0 - c) @ D[:, 2] + k * sz)
    else:
        step, n = P['step'], P['n']; a = I.GetArrayFromImage(ref); cut = np.percentile(a, 97) * .25; row = np.array([(s > cut).mean() for s in a]); top = np.where(row > .02)[0].max()
        topmm = np.array(ref.TransformContinuousIndexToPhysicalPoint((ref.GetSize()[0] / 2, ref.GetSize()[1] / 2, float(top)))); u = (topmm - c) @ R[:, 2]; base = lambda k: c + R[:, 2] * (u - (n - 1 - k) * step - 6)
    out = {}
    for k, x in X.items():
        T = I.Transform() if k == P['ref'] or k == 'adc' else rigid(ref, x)
        # samples inside each slice: darkest of 2 for T2*, so no small bleed is lost; mean of 3 for the thin-slice scans, for less noise
        m, keep = (2, (0, 1)) if k == 't2s' else (1, (0,)) if k == 't2' or P.get('native') and P['ref'] in ('w1', k) or k == 'adc' else (5, (1, 2, 3)) if P.get('native') else (3, (0, 1, 2))
        d = step / m; g = I.Image(W, H, n * m, I.sitkFloat32); g.SetSpacing((MM, MM, d)); g.SetDirection(R.ravel().tolist())
        g.SetOrigin((base(0) - R[:, 2] * d * (m - 1) / 2 - R[:, 0] * MM * (W - 1) / 2 - R[:, 1] * MM * (H - 1) / 2).tolist())
        q = I.GetArrayFromImage(I.Resample(x, g, T, I.sitkBSpline if k in ('t2s', 't2', 'flair') and thick(x) < 4 and np.prod(x.GetSize()) < 3e7 else I.sitkLinear, 0.)).reshape(n, m, H, W)[:, list(keep)]
        V = q.min(1) if k == 't2s' else q.mean(1)
        out[k] = np.maximum(V, 0).astype('float32')
    np.savez(f'{OUT}/{name}.npz', step=step, **out); return name, sym, round(step, 2), n, list(out)
if __name__ == '__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(bake, sys.argv[1:]): print(r, flush=True)
