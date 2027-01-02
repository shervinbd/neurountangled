"""Paints the cut-open left heart that draw.js bends with each beat: img/heart.webp, 1260 x 1320 (3 pixels per drawing unit).
Everything is computed here: outlines, a height map for muscle, trabeculae and vessel walls, and one light. No photograph is used.
Usage: python3 build/heart.py img/heart.webp [pixels per unit, 3 if left out]"""
import sys
import numpy as np
from PIL import Image
W, H, S = 420, 440, int(sys.argv[2]) if len(sys.argv) > 2 else 3
rs = np.random.RandomState(4)
yy, xx = np.mgrid[0:H * S, 0:W * S].astype(np.float32); X, Y = (xx + .5) / S, (yy + .5) / S
sm = lambda a, b, v: (lambda k: k * k * (3 - 2 * k))(np.clip((v - a) / (b - a), 0, 1))
mix = lambda a, b, k: a + (b - a) * k
col = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def blur(a, r):
    r = r * S
    for ax in (0, 1, 0, 1):
        pad = [(0, 0), (0, 0)]; pad[ax] = (r + 1, r); c = np.cumsum(np.pad(a.astype(np.float64), pad, 'edge'), ax); n = a.shape[ax]
        a = (np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), ax) - np.take(c, np.arange(n), ax)) / (2 * r + 1)
    return a.astype(np.float32)
def noise(u, v, seed):
    g = np.random.RandomState(seed).rand(256, 256).astype(np.float32); i, j = np.floor(u).astype(int), np.floor(v).astype(int); f, k = u - i, v - j; f, k = f * f * (3 - 2 * f), k * k * (3 - 2 * k)
    q = lambda a, b: g[b & 255, a & 255]
    return mix(mix(q(i, j), q(i + 1, j), f), mix(q(i, j + 1), q(i + 1, j + 1), f), k)
def fbm(u, v, seed, n=4):
    a, s = 0, 0
    for o in range(n): a = a + noise(u * 2 ** o, v * 2 ** o, seed + o) / 2 ** o; s += 1 / 2 ** o
    return a / s
def spline(P, n=14):
    P = np.array(P, float); m = len(P); out = []
    for i in range(m):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % m], P[(i + 2) % m]
        for t in np.arange(n) / n: out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out)
def sdf(P, closed=True):
    """signed distance (inside is negative) and length along the outline, worked out at a third of the size"""
    x, y = X[S // 2::S, S // 2::S], Y[S // 2::S, S // 2::S]; A, B = P, np.roll(P, -1, 0)
    if not closed: A, B = A[:-1], B[:-1]
    best, where, inside, run = np.full(x.shape, 1e9, np.float32), np.zeros(x.shape, np.float32), np.zeros(x.shape, bool), 0
    for (ax, ay), (bx, by) in zip(A, B):
        ex, ey = bx - ax, by - ay; L = ex * ex + ey * ey + 1e-9; k = np.clip(((x - ax) * ex + (y - ay) * ey) / L, 0, 1); d = np.hypot(x - ax - k * ex, y - ay - k * ey); m = d < best; best = np.where(m, d, best); where = np.where(m, run + k * L ** .5, where); run += L ** .5
        c = (ay > y) != (by > y); inside ^= c & (x < (bx - ax) * (y - ay) / (by - ay + 1e-12) + ax)
    up = lambda a, how: np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize((W * S, H * S), how))
    return up(np.where(inside & closed, -best, best), Image.BICUBIC), up(where, Image.BILINEAR)
# ---- outlines, in the units of draw.js, at the end of filling
LV = [(128, 190), (112, 232), (107, 280), (122, 334), (158, 380), (202, 402), (246, 384), (284, 338), (304, 284), (308, 232), (300, 190), (250, 184), (196, 186)]
EPI = [(126, 178), (97, 222), (84, 284), (99, 346), (150, 403), (202, 420), (252, 406), (304, 350), (328, 288), (333, 226), (322, 180), (250, 176), (180, 176)]
LA = [(206, 186), (197, 150), (201, 104), (228, 66), (278, 48), (334, 58), (369, 96), (372, 140), (350, 170), (303, 187), (254, 192)]
d_lv, _ = sdf(spline(LV)); d_epi, s_epi = sdf(spline(EPI)); d_la, _ = sdf(spline(LA))
# the aorta as a tube around a curve, wider at the sinuses
AX = np.array([(158, 206), (157, 186), (155, 160), (151, 128), (146, 92), (143, 50), (146, 10), (154, -40)], float)
ts = np.linspace(0, len(AX) - 1.001, 90); P = np.array([(lambda i, t, q: .5 * (2 * q(i) + (q(i + 1) - q(i - 1)) * t + (2 * q(i - 1) - 5 * q(i) + 4 * q(i + 1) - q(i + 2)) * t ** 2 + (3 * q(i) - q(i - 1) - 3 * q(i + 1) + q(i + 2)) * t ** 3))(int(v), v % 1, lambda j: AX[min(max(j, 0), len(AX) - 1)]) for v in ts])
d_ao, s_ao = sdf(P, False); side = np.sign((X - np.interp(Y, P[::-1, 1], P[::-1, 0])) + 1e-6)
r_ao = 29 + 8 * np.exp(-((Y - 160) / 17) ** 2) + 1.5 * sm(100, 30, Y)
# pulmonary veins, two tubes at the back wall on the right
def tube(a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float); e = b - a; k = np.clip(((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / (e @ e), -.2, 1.3); return np.hypot(X - a[0] - k * e[0], Y - a[1] - k * e[1]) - mix(r0, r1, k), k
v1, k1 = tube((352, 88), (430, 66), 14, 12); v2, k2 = tube((356, 134), (430, 140), 13, 11); veins = np.minimum(v1, v2)
rgb = np.zeros((H * S, W * S, 3), np.float32); h = np.full(X.shape, -60, np.float32); gloss = np.zeros(X.shape, np.float32); alpha = np.zeros(X.shape, np.float32)
def lay(mask, c, height, g):
    global rgb, h, gloss, alpha
    m = np.clip(mask, 0, 1); rgb = mix(rgb, c, m[..., None]); h = mix(h, height, m); gloss = mix(gloss, g, m); alpha = np.maximum(alpha, m)
edge = lambda d, w=.45: sm(w, -w, d)
tint = lambda a, b, k: mix(col(a), col(b), np.clip(k, 0, 1)[..., None])
# ---- veins and atrium: thin wall, smooth lining with faint muscle bands
n1 = fbm(X / 22, Y / 22, 11); wv = 4.5
lay(edge(veins - wv), tint('#b98178', '#d8a999', n1), 2 + 0 * X, .3)
lay(edge(veins), tint('#7e3a3c', '#a5605b', fbm(X / 14, Y / 5, 13)), -20 * np.sqrt(np.clip(1 - ((veins + 13) / 13) ** 2, 0, 1)) - 3, .5)
lay(edge(d_la - 7), tint('#a4584f', '#c98a78', fbm(X / 9, Y / 9, 17)), 3 + 1.2 * fbm(X / 4, Y / 4, 19), .35)
bowl = blur(np.clip(-d_la / 62, 0, 1), 9) * sm(0, 9, -d_la); bands = fbm((X + Y * .35) / 26 + 2.4 * n1, (Y - X * .3) / 6.5, 23, 3)
la_h = -46 * np.sqrt(np.clip(bowl * (2 - bowl), 0, 1)) + 3.4 * (bands - .5) * sm(0, .4, bowl)
hole = np.minimum(np.hypot((X - 349) / 11, (Y - 91) / 15), np.hypot((X - 351) / 9, (Y - 133) / 13))
la_h -= 16 * sm(1.15, .55, hole)
c = tint('#a5575a', '#cf9088', .25 + .7 * (bands - .3) + .5 * (n1 - .5)); c = mix(c, col('#4a1319'), (.85 * sm(1.1, .5, hole))[..., None])
lay(edge(d_la), c, la_h, .55)
# ---- aorta: elastic wall, cylinder inside with fine ridges along it
wall = 6.2; q = d_ao / r_ao
lay(edge(d_ao - r_ao - wall) * (Y < 197), tint('#c99383', '#e6c3ac', fbm(d_ao / 1.6, s_ao / 26, 29)), 5 - .06 * (d_ao - r_ao - 3) ** 2, .3)
cyl = -36 * np.sqrt(np.clip(1 - q ** 2, 0, 1)); lines = fbm(side * d_ao / 2.6, s_ao / 40, 31, 3)
c = tint('#b9705f', '#e2ab8f', .15 + .8 * lines); c = mix(c, col('#6a2425'), (.8 * sm(165, 205, Y))[..., None])
ost = np.hypot((X - 138) / 3.6, (Y - 146) / 4.2); c = mix(c, col('#3a0d12'), sm(1.2, .6, ost)[..., None])
lay(edge(d_ao - r_ao) * sm(212, 192, Y), c, cyl + 1.1 * (lines - .5) - 7 * sm(1.3, .5, ost), .6)
# ---- ventricular muscle, cut: fibres run along the wall, fat outside
cut = np.maximum(d_epi, -d_lv); keep = sm(180, 187, Y + 4 * (fbm(X / 12, Y / 12, 37) - .5) + 7 * sm(110, 90, X) ) * np.where((d_ao < r_ao) & (Y < 206), 0, 1)
dep = np.clip(-d_epi / np.maximum(-d_epi + d_lv, 1), 0, 1); wob = 5 * (fbm(X / 30, Y / 30, 41) - .5)
fib = fbm(s_epi / 17 + 6 * dep, (d_epi + wob) / 1.25, 43, 3); fine = fbm(s_epi / 6, (d_epi + wob) / .55, 47, 2); marb = fbm(X / 26, Y / 26, 53)
c = tint('#6e221f', '#b4584a', .08 + 1.15 * (.65 * fib + .35 * fine - .22) + .3 * (marb - .5)); c = mix(c, col('#dd9f8b'), (.75 * sm(.66, .8, fine) * sm(.45, .7, fib))[..., None] * .55)
c = mix(c, col('#e2b3a2'), (sm(2.2, .3, d_lv) * sm(196, 212, Y))[..., None] * .8)
fat_w = 3.2 + 7.5 * sm(250, 196, Y) + 3 * (fbm(s_epi / 13, d_epi / 40, 59) - .4); globs = fbm(X / 3.2, Y / 3.2, 61, 3); fat = sm(-fat_w - 1, -fat_w + 1, d_epi)
c = mix(c, tint('#c98f45', '#f3d694', globs * 1.25 - .1), (fat * .95)[..., None])
mh = 3 + 1.5 * (fib - .5) + .8 * (fine - .5) + fat * (1.4 + 3.2 * (globs - .5)); mh -= .25 * np.clip(3.5 + d_epi, 0, 9) ** 2 + .22 * np.clip(3 - d_lv, 0, 9) ** 2
lay(edge(cut) * keep, c, mh, .38 + .15 * fat)
# a coronary artery and vein, cut across in the fat of the groove
for x, y, r, a, b in [(322, 203, 4.6, '#e8c6b4', '#6d1017'), (313, 193, 3.4, '#b98a92', '#3b1530')]:
    d = np.hypot(X - x, (Y - y) * .9) - r; lay(edge(d), np.broadcast_to(col(a), rgb.shape), 5 - .5 * d ** 2, .4); lay(edge(d + 1.5), np.broadcast_to(col(b), rgb.shape), -8 + 0 * X, .5)
# ---- inside the ventricle: a bowl lined with ridges that run to the apex, and two papillary muscles
cx = np.interp(Y, [184, 280, 402], [210, 206, 202]); hw = np.interp(Y, [184, 232, 284, 338, 384, 402], [92, 99, 99, 80, 42, 6]); u = np.clip((X - cx) / hw, -1, 1); ang = np.arcsin(u * .985); v = (Y - 184) / 218
gate = sm(180, 200, Y + 5 * (fbm(X / 14, Y / 14, 63) - .5)); lay(edge(d_lv) * gate, np.broadcast_to(col('#5d1a1c'), rgb.shape), 0 * X, .5)
bowl = blur(np.clip(-d_lv / 82, 0, 1), 11) * sm(0, 8, -d_lv); depth = -58 * np.sqrt(np.clip(bowl * (2 - bowl), 0, 1))
w1, w2 = fbm(X / 34, Y / 34, 67) - .5, fbm(X / 15, Y / 15, 71) - .5
ridge = lambda a: 1 - np.abs(2 * a - 1)
r1 = ridge(noise(ang * 4.6 + 1.9 * w1 + 9, v * 3.4 + 1.2 * w2 + 3, 73)); r2 = ridge(noise(ang * 8.5 + 2.8 * w2 + 1.5 * w1 + 5, v * 5.2 - 2 * w1, 79)); r3 = ridge(noise(ang * 15 - 3 * w2, v * 9 + 3 * w1, 83))
amount = sm(.12, .5, v) * (.55 + .45 * sm(-.2, .5, np.abs(u) + v - .4)); rough = amount * (10 * r1 ** 1.6 + 6.5 * r2 ** 1.8 + 2.4 * r3)
silk = fbm(ang * 9 + 3 * w1, v * 26, 89, 3)
lh = depth + rough + .9 * (silk - .5)
c = tint('#551517', '#a94d45', .12 + .55 * amount * (r1 ** 1.4) + .35 * amount * r2 + .35 * (silk - .3) + .35 * (1 - amount)); c = mix(c, col('#d79a8b'), (.3 * sm(.4, .05, v) * sm(.75, .3, np.abs(u)))[..., None])
def finger(a, b, r0, r1):
    a, b = np.array(a, float), np.array(b, float); e = b - a; k = ((X - a[0]) * e[0] + (Y - a[1]) * e[1]) / (e @ e); kk = np.clip(k, 0, 1); d = np.hypot(X - a[0] - kk * e[0], Y - a[1] - kk * e[1]); across = ((X - a[0]) * e[1] - (Y - a[1]) * e[0]) / np.hypot(*e); return d, mix(r0, r1, kk ** 1.3), k, across
for a, b, r0, r1_, seed in [((146, 366), (167, 312), 19, 8.5, 97), ((160, 380), (177, 326), 14, 6, 98), ((272, 362), (254, 314), 18, 8.5, 101), ((252, 380), (244, 330), 13, 6, 102)]:
    d, r, k, ac = finger(a, b, r0, r1_); r = r * (1 + .22 * (fbm(k * 4 + 3, ac / 12 + 5, seed) - .5)); t = np.clip(1 - (d / r) ** 2, 0, 1); f = fbm(ac / 2.4 + 2 * w2, k * 3.2, seed + 9, 3); top = -30 + 24 * np.sqrt(t) + 2.6 * (f - .5); m = sm(0, .16, t) * sm(-.25, .42, k + .3 * (f - .5))
    cc = mix(tint('#7a2a27', '#bd675a', .1 + 1.1 * (f - .15)), col('#edcfbd'), (.6 * sm(.84, 1.12, k + .3 * (f - .5)))[..., None]); up = np.maximum(lh, top); c = mix(c, cc, (m * sm(-3, 3, top - lh))[..., None]); lh = mix(lh, up, m)
lay(edge(d_lv) * gate, c, lh, .62)
# the pale fibrous corner between the aorta and the mitral valve
knot = np.hypot((X - 197) / 10, (Y - 187) / 8) + .25 * (fbm(X / 5, Y / 5, 113) - .5); lay(sm(1, .75, knot), tint('#a5675a', '#cf9f8b', fbm(X / 3, Y / 9, 109)), 2 - 3 * knot ** 2, .3)
# ---- light: from the upper left, wet surface, shade in the hollows
hs = h * 1.0; gy, gx = np.gradient(hs * S); gx, gy = np.clip(gx, -4, 4), np.clip(gy, -4, 4); n = np.stack([-gx * .75, -gy * .75, np.ones_like(gx)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
L = np.array([-.46, -.62, .64]); L /= np.linalg.norm(L); dif = np.clip(n @ L, 0, 1); hv = L + [0, 0, 1]; hv /= np.linalg.norm(hv); wet = .55 + .9 * fbm(X / 7, Y / 7, 107, 3)
sp = np.clip(n @ hv, 0, 1); sheen = gloss * wet * (.34 * sp ** 38 + .11 * sp ** 9)
occ = np.clip((blur(h, 5) - h) / 11, 0, 1) * .5 + np.clip((blur(h, 14) - h) / 26, 0, 1) * .5
fill = np.clip(n @ np.array([.6, .3, .74]), 0, 1); deep = mix(1, .52, np.clip(-h / 62, 0, 1))
out = rgb * ((.24 + .95 * dif + .16 * fill) * (1 - .72 * occ) * deep)[..., None] + (sheen * (1 - .7 * occ))[..., None] * np.array([1, .93, .88])
out = np.clip(out, 0, 1) ** .92; lum = out.mean(-1, keepdims=True); out = np.clip(lum + (out - lum) * 1.12, 0, 1) * alpha[..., None]
Image.fromarray((out * 255 + .5).astype(np.uint8)).save(sys.argv[1], quality=84, method=6); print(sys.argv[1])
