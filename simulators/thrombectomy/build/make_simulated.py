"""Simulated occlusions. Real DIAS runs (CC BY 4.0) with the vessels past a chosen point erased by computer.
python3 make_simulated.py <DIAS folder> <output folder>
Each job: frames of one DIAS sequence, areas to erase, and lines to keep inside them. Points are percent of the image."""
import sys, glob, re, json
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
S, COLS = 800, 4
ALL = [(0, 0), (100, 0), (100, 100), (0, 100)]
JOBS = {
    # basilar trunk
    'b1C': (93, [[(0, 0), (100, 0), (100, 49), (58, 49), (56, 41.2), (0, 41.2)], [(0, 41), (43, 41), (43, 60), (0, 60)]], [[(48, 46), (51, 46.8), (54, 46.5), (57.5, 45)]]),
    'b1S': (94, [[(0, 0), (100, 0), (100, 63), (72, 63), (49, 56), (47.4, 53.4), (43, 53.4), (43, 66), (0, 66)]], [[(46.5, 55.5), (50, 57.5), (55, 58.8), (60, 60), (66, 61.5), (74, 65)]]),
    'b1aC': (93, [], []), 'b1aS': (94, [], []),
    # basilar tip, then one occipital branch still missing
    'b2S': (24, [[(0, 0), (100, 0), (100, 60.5), (62, 59.5), (53, 58.5), (50, 55.8), (46, 59), (0, 59)]], []),
    'b2aS': (24, [[(62, 0), (100, 0), (100, 44), (72, 44.5), (66, 43), (62.5, 44)]], []),
    # anterior cerebral
    'a1S': (101, [[(0, 0), (100, 0), (100, 27), (84, 24), (70, 28.3), (58, 34.5), (50, 40), (44, 46.5), (36.4, 46.2), (30, 52), (0, 60)]], []),
    'a1aS': (101, [], []),
    # parietal branch of the middle cerebral
    'm1S': (105, [[(47, 0), (100, 0), (100, 33), (84, 34.5), (72, 39.5), (62, 41.8), (55.5, 45), (51.5, 43.2), (50, 36), (47, 30)]], []),
    'm1aS': (105, [[(47, 0), (72, 0), (66, 24), (61.5, 29.5), (52, 29.5), (47, 30)]], []),
    # posterior cerebral
    'p1S': (53, [[(52.6, 0), (100, 0), (100, 52), (70, 48), (58, 41.5), (52.6, 37.2)]], []),
    'p1aS': (53, [], []),
}

def fill(im, areas, keep, rng, top=None):
    """top: pixels that darken during the run. If given, only they count as vessel, so bone stays."""
    if not areas: return im
    m = Image.new('L', (S, S)); d = ImageDraw.Draw(m)
    for a in areas: d.polygon([(x * S / 100, y * S / 100) for x, y in a], fill=255)
    for l in keep: d.line([(x * S / 100, y * S / 100) for x, y in l], fill=0, width=20, joint='curve')
    area = np.asarray(m) > 0; f = im.astype(np.float32)
    edge = np.ones_like(area); edge[8:-8, 8:-8] = False; frame = edge & (f < 60)                # black border of the picture
    base = nd.gaussian_filter(nd.grey_closing(nd.gaussian_filter(f, .8), size=(33, 33)), 6)
    dark = base - nd.gaussian_filter(f, .9)
    noise = np.std((f - nd.gaussian_filter(f, 2))[area & (dark < np.percentile(dark[area], 40))])
    v = nd.binary_dilation(dark > max(9, 3.2 * noise), iterations=3) & ~frame
    if top is not None: v = nd.binary_dilation(top, iterations=3) & ~frame
    good = ~v & ~frame; w = good.astype(np.float32); sm = np.zeros_like(f); left = np.ones_like(v)
    for s in (5, 12, 30, 80):                                                      # nearest clean background first
        n = nd.gaussian_filter(w, s); x = nd.gaussian_filter(f * w, s) / np.maximum(n, 1e-6); u = left & (n > .12); sm[u] = x[u]; left &= ~u
    grain = f - nd.gaussian_filter(f, 1.6); grain[~good] = 0
    pool = np.where(good & area); tex = nd.gaussian_filter(rng.normal(0, 1, f.shape), .7); tex *= noise / tex.std()
    a = nd.gaussian_filter((v & area).astype(np.float32), 1.2) * nd.gaussian_filter(area.astype(np.float32), 1)
    a = np.where(v & area, np.maximum(a, .0), a); a = np.clip(a * 1.6, 0, 1)
    out = f * (1 - a) + (sm + tex) * a
    return np.clip(out, 0, 255).astype(np.uint8)

def darkens(fr):
    d = nd.gaussian_filter(fr[0].astype(np.float32), 1.3) - nd.gaussian_filter(fr[3].astype(np.float32), 1.3); lab, n = nd.label(d > 20, np.ones((3, 3)))
    size = np.bincount(lab.ravel()); size[0] = 0
    return (size > 140)[lab]

if __name__ == '__main__':
    src, out = sys.argv[1:3]; seq = {}
    for f in glob.glob(f'{src}/**/image_s*_i*.png', recursive=True):
        if '/labels/' in f or 'scribble' in f: continue
        s, i = map(int, re.search(r'_s(\d+)_i(\d+)', f).groups()); seq.setdefault(s, {})[i] = f
    meta = {}
    for name, (s, areas, keep) in JOBS.items():
        fr = [np.asarray(Image.open(seq[s][i]).convert('L')) for i in sorted(seq[s])]; rng = np.random.default_rng(s)
        dark = darkens(fr)
        sheet = Image.new('L', (COLS * S, -(-len(fr) // COLS) * S))
        for k, x in enumerate(fr): sheet.paste(Image.fromarray(fill(x, areas, keep, rng, dark if name == 'b1C' and k < 3 else None)), (k % COLS * S, k // COLS * S))
        sheet.save(f'{out}/{name}.webp', quality=72, method=4); meta[name] = [len(fr), s]
    for name, s in (('r1S', 33),):                                                  # real basilar occlusion, unchanged
        fr = [Image.open(seq[s][i]).convert('L') for i in sorted(seq[s])]; sheet = Image.new('L', (COLS * S, -(-len(fr) // COLS) * S))
        for k, x in enumerate(fr): sheet.paste(x, (k % COLS * S, k // COLS * S))
        sheet.save(f'{out}/{name}.webp', quality=72, method=4); meta[name] = [len(fr), s]
    print(json.dumps(meta))
