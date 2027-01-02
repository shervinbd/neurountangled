"""Bake AmTICIS runs into WebP sheets (up to 12 frames, 4 per row, native size, 800 px at most).
Only the format, size and number of frames change. No crop, contrast change or drawing.
python3 -I bake_runs.py <folder with 0353_T0_C-before.nii.gz ...> <output folder> 353,354,..."""
import sys, glob, json, os
import SimpleITK as sitk, numpy as np
from PIL import Image
COLS, N = 4, 12

def frames(path):
    a = sitk.GetArrayFromImage(sitk.ReadImage(path))
    if a.shape[2] < 100: a = a.transpose(2, 1, 0)
    n = len(a)
    if n > N:  # start one frame before contrast arrives, then space evenly to the end
        b = a[:, ::4, ::4].astype(np.float32); d = np.clip(np.median(b[:2], 0) - b, 0, None)
        m = np.percentile(d.reshape(n, -1), 99, axis=1)
        k = max(0, int(np.argmax(m > m.min() + .25 * (m.max() - m.min()))) - 1)
        a = a[np.unique(np.round(np.linspace(k, n - 1, N)).astype(int))]
    return a.astype(np.uint8), n

if __name__ == '__main__':
    src, out, meta = sys.argv[1], sys.argv[2], {}
    for i in map(int, sys.argv[3].split(',')):
        meta[i] = {}
        for v in 'CS':
            f = glob.glob(f'{src}/{i:04d}_*_{v}*.nii.gz')[0]; a, n = frames(f); S = min(800, a.shape[1]); rows = -(-len(a) // COLS)
            sheet = Image.new('L', (COLS * S, rows * S))
            for k, x in enumerate(a): sheet.paste(Image.fromarray(x).resize((S, S), Image.LANCZOS), (k % COLS * S, k // COLS * S))
            sheet.save(f'{out}/{i}{v}.webp', quality=60, method=4)
            meta[i][v] = [len(a), n, list(a.shape[1:]), os.path.basename(f)]
    print(json.dumps(meta))
