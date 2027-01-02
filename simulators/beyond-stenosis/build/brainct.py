"""Makes the brain CT in the two animations of the lesson "Two routes to a stroke".

    python3 build/brainct.py            (from the simulator's folder)

It takes one slice of the younger head CT in the Malignant edema simulator (Teruelo Diaz R, et al., CC BY 4.0),
turns it upright and saves two pictures:
  scans/brain-ct.webp       the slice, unchanged apart from size, tilt and brightness
  scans/brain-added.webp    where the page adds infarcts, two tiles side by side:
                            left tile   red, green, blue = the first, second and third shower of clots
                            right tile  red = border zones, green = the infarcts in them
The infarcts are drawn by hand from the usual patterns. They come from no patient. Needs numpy, scipy and Pillow.
"""
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from PIL import Image

here = Path(__file__).resolve().parent.parent
W, H, COLS, SLICE, TILT = 253, 324, 8, 39, 3.2
LO, HI = 26, 147                     # the brightness window: fluid near black, bone white
BOX = (8, 18, 242, 318)

sheet = Image.open(here / '../malignant-edema/brain/young-ct.webp').convert('L')
x, y = SLICE % COLS * W, SLICE // COLS * H
im = sheet.crop((x, y, x + W, y + H)).rotate(TILT, Image.BICUBIC).crop(BOX)
big = np.asarray(im.resize((im.width * 2, im.height * 2), Image.LANCZOS), np.float32)
Image.fromarray(np.clip((big - LO) * 255 / (HI - LO), 0, 255).astype(np.uint8)).save(here / 'scans/brain-ct.webp', quality=90, method=6)

a = np.asarray(im, np.float32); h, w = a.shape; Y, X = np.mgrid[0:h, 0:w].astype(np.float32); X += BOX[0]; Y += BOX[1]
skull = nd.binary_closing(a > 165, iterations=3)
inside = nd.binary_erosion(nd.binary_fill_holes(skull) & ~skull, iterations=1)
lab, _ = nd.label(inside); inside = lab == np.bincount(lab.ravel())[1:].argmax() + 1
soft = nd.gaussian_filter(a, .9)
tissue = np.clip((soft - 62) / 18, 0, 1) * nd.gaussian_filter(inside.astype(np.float32), .7)      # sulci and ventricles stay as they are

rng = np.random.default_rng(4)
rough = sum(k * nd.gaussian_filter(rng.standard_normal((h, w)), s) * s for s, k in ((7, 1.), (3, .6), (1.5, .35))) * 3.5
edge = lambda d, s: 1 / (1 + np.exp(np.clip(d / s, -30, 30)))                                     # d < 0 is inside
def blob(cx, cy, r, ry=None, turn=0, s=1.1):
    c, n = np.cos(np.radians(turn)), np.sin(np.radians(turn)); u, v = (X - cx) * c + (Y - cy) * n, -(X - cx) * n + (Y - cy) * c
    return edge((np.hypot(u / r, v / (ry or r)) - 1) * min(r, ry or r) + rough * .55, s)
def wedge(ax, ay, bx, by, half, s=1.3):
    """from the tip a, in the white matter, out to the cortex at b"""
    L = np.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / L, (by - ay) / L; f = (X - ax) * ux + (Y - ay) * uy; g = np.abs(-(X - ax) * uy + (Y - ay) * ux)
    return edge(np.maximum(g - half * np.clip(f / L, 0, 1.3) ** .75, np.maximum(-f, f - L - 14)) + rough, s)
top = lambda *m: np.maximum.reduce(m)

showers = [top(wedge(68, 140, 33, 128, 14), blob(66, 178, 6.4, 5, 30)),
           top(wedge(64, 206, 31, 215, 15), blob(74, 110, 5.4, 6.6, 20)),
           top(wedge(74, 100, 49, 82, 12), blob(52, 188, 4.8), blob(84, 160, 4.4, 6))]
front, back = wedge(107, 120, 80, 50, 18, 3), wedge(92, 212, 54, 268, 20, 3)
beads = [(93, 122, 5.4, 6.4), (87, 141, 5, 5.6), (82, 159, 6.2, 7.2), (77, 178, 4.8, 5.4), (76, 196, 5.8, 6.6)]
strip = top(*(blob(bx, by, 11, 13, 12, 3) for bx, by, _, _ in beads))
low = top(wedge(95, 90, 82, 52, 12), wedge(76, 236, 56, 266, 14), *(blob(bx, by, r, q, 12) for bx, by, r, q in beads))
tile = lambda *c: np.stack([np.clip(m * tissue * 255, 0, 255) if m is not None else np.zeros((h, w)) for m in c], -1).astype(np.uint8)
Image.fromarray(np.concatenate([tile(*showers), tile(top(front, back, strip), low, None)], 1)).save(here / 'scans/brain-added.webp', lossless=True, method=6)
