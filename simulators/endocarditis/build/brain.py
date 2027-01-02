"""Makes the three background slices of the model from the T1 volume of the stroke recovery simulator (OpenNeuro ds000221, CC0).
Usage: python3 brain.py ../../stroke-recovery/mri/t1.webp <output file>. Needs Pillow and numpy.
Each slice: scalp and skull removed, brightness changed to look like a diffusion scan (left column) and a blood-sensitive scan (right column)."""
import sys
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
A = Image.open(sys.argv[1]).convert('L'); W, H, C = 232, 274, 16
F = 300  # side of each square tile
def cut(i, poly=None, cap=None):
    im = A.crop((i % C * W, i // C * H, i % C * W + W, i // C * H + H)).transpose(Image.FLIP_TOP_BOTTOM)
    if poly:  # the back of the skull is outlined by hand
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(poly, fill=255); m = m.filter(ImageFilter.GaussianBlur(4)).point(lambda v: 255 if v > 127 else 0)
    else:  # from the middle outward to the first thick bright ring, the skull, at every angle
        a = np.asarray(im, float); cy, cx = 134, 117; R = []
        for t in np.linspace(0, 2 * np.pi, 180, endpoint=False):
            f = lambda r: a[min(H - 1, max(0, round(cy + r * np.sin(t)))), min(W - 1, max(0, round(cx + r * np.cos(t))))]
            R.append(next((r for r in range(58, 125) if min(f(r + k) for k in range(5)) > 212), 110) - 1)
        R = [min(r, 1 / np.hypot(np.cos(k * np.pi / 90) / cap[0], np.sin(k * np.pi / 90) / cap[1])) for k, r in enumerate(R)]
        R = [np.median([R[(k + d) % 180] for d in range(-6, 7)]) for k in range(180)]
        m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(cx + r * np.cos(k * np.pi / 90), cy + r * np.sin(k * np.pi / 90)) for k, r in enumerate(R)], fill=255)
    return np.asarray(im, float), np.asarray(m.filter(ImageFilter.GaussianBlur(1)), float) / 255
T = [cut(136, cap=(80, 101)), cut(107, cap=(87, 110)), cut(39, [(88, 124), (118, 112), (148, 124), (160, 143), (186, 154), (193, 175), (183, 203), (158, 220), (118, 226), (80, 220), (55, 203), (45, 178), (50, 156), (76, 143)])]
S = Image.new('L', (F * 3, F * 2))
for k, (t, m) in enumerate(T):
    ys, xs = np.where(m > .5); print(k, xs.min(), xs.max(), ys.min(), ys.max())
    dwi = np.interp(t, [0, 60, 105, 150, 190, 255], [8, 24, 96, 90, 70, 64]) * m; swi = np.interp(t, [0, 60, 105, 150, 190, 255], [30, 90, 128, 126, 110, 104]) * m
    for r, a in enumerate((dwi, swi)):
        x = Image.fromarray(a.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.3 if r == 0 else .5)); c = ((xs.min() + xs.max()) // 2, (ys.min() + ys.max()) // 2); s = 112 if k < 2 else 88
        S.paste(x.crop((c[0] - s, c[1] - s, c[0] + s, c[1] + s)).resize((F, F), Image.LANCZOS), (k * F, r * F))
S.save(sys.argv[2], quality=82, method=6)
