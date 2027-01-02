"""Builds examiner.webp, the still part of the patient's view in item 3: the examiner in front of the ward wall.
Run: python3 examiner.py <room 1600x750> <face on black 1000x1000> <face on white> <output webp>
All three pictures are drawn by stage.js: the room without the bed, and the face model straight on, 85 units away with a 22 degree lens.
The picture is flat and 2.86 wide by 1.34 high at a distance of 1. The moving hands are drawn live on top of it."""
import sys, numpy as np, cv2
rm, k, w, out = sys.argv[1:5]
bg, K, Wh = (cv2.imread(p).astype('float32') for p in (rm, k, w))
H, W = bg.shape[:2]; cx, cy, s = 800, 372, .285
# a clock on the wall, so that the upper right of the view has something to lose
c = (1085, 150); cv2.circle(bg, (c[0] + 4, c[1] + 6), 44, (150, 155, 152), -1, cv2.LINE_AA); cv2.circle(bg, c, 43, (70, 66, 62), -1, cv2.LINE_AA); cv2.circle(bg, c, 38, (244, 246, 246), -1, cv2.LINE_AA)
for i in range(12):
    a = i * np.pi / 6; cv2.line(bg, tuple(int(q) for q in (c[0] + 30 * np.sin(a), c[1] - 30 * np.cos(a))), tuple(int(q) for q in (c[0] + 34 * np.sin(a), c[1] - 34 * np.cos(a))), (50, 46, 44), 2, cv2.LINE_AA)
for a, l, t in ((5.05, 18, 4), (1.05, 27, 3)): cv2.line(bg, c, (int(c[0] + l * np.sin(a)), int(c[1] - l * np.cos(a))), (40, 36, 34), t, cv2.LINE_AA)
a = 1 - np.clip((Wh - K).mean(2) / 255, 0, 1); a[a < .03] = 0
M = np.float32([[s, 0, cx - 500 * s], [0, s, cy - 480 * s]])
F, A = (cv2.warpAffine(q, M, (W, H), flags=cv2.INTER_AREA) for q in (K, a))
yy, xx = np.mgrid[:H, :W].astype('float32'); u = (xx - cx) / s; v = (yy - cy) / s + 480; au = np.abs(u)
# navy scrubs with a V neck
top = np.interp(au, [0, 45, 90, 130, 175, 260, 370, 480, 570, 630, 680, 720, 760, 800], [985, 955, 915, 880, 850, 880, 912, 948, 1010, 1100, 1230, 1420, 1900, 9000]).astype('float32')
top = cv2.GaussianBlur(top, (0, 0), 3); d = v - top; S = 1 / (1 + np.exp(np.clip(-d / 2.2, -60, 60))); off = (v > 800) & (au > 178); A[off] = 0; F[off] = 0
fold = np.zeros((H, W), 'float32')
for x0, y0, x1, y1, wd, amp in [(-480, 1000, -330, 1330, 46, -.13), (480, 1000, 330, 1330, 46, -.13), (-60, 1120, -130, 1700, 40, .07), (90, 1130, 150, 1700, 42, -.08), (-250, 930, -110, 1200, 34, -.05), (250, 940, 120, 1210, 34, -.05)]:
    L = np.hypot(x1 - x0, y1 - y0); t = np.clip(((u - x0) * (x1 - x0) + (v - y0) * (y1 - y0)) / L ** 2, 0, 1); fold += amp * np.exp(-(np.hypot(u - x0 - t * (x1 - x0), v - y0 - t * (y1 - y0)) / wd) ** 2)
rng = np.random.default_rng(2); body = 1.05 - .3 * (au / 720) ** 2.2 - .10 * (u / 720) + fold + .02 * rng.normal(0, 1, (H, W)).astype('float32')
body += .13 * np.exp(-((d - 26) / 5) ** 2) * (au < 185) - .10 * np.exp(-((d - 36) / 5) ** 2) * (au < 185)
shirt = np.float32([112, 78, 48])[None, None] * body[..., None]
F = F * (1 - (np.clip(1 + d / 40, 0, 1) * (d < 0) * .25)[..., None])
B = cv2.GaussianBlur(bg, (0, 0), 1.3); B = B * (1 - .16 * cv2.GaussianBlur(np.maximum(A, S), (0, 0), 24)[..., None])
C = B * (1 - A[..., None]) + F; C = C * (1 - S[..., None]) + shirt * S[..., None]
cv2.imwrite(out, np.clip(C, 0, 255).astype('uint8'), [cv2.IMWRITE_WEBP_QUALITY, 84])
