"""Cut the panels of the open-access figures. Input: figures taken from the PDFs in the PMC Open Access subset, in the folder given as argument 1."""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
SRC, OUT = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / 'real'
F = {'dorsal': 'PMC5223551_p3_0', 'bad72': 'PMC4258946_p2_0', 'pons2': 'PMC5608109_p3_0', 'lsa': 'PMC5921325_p3_0', 'sad': 'PMC10289301_p7_0', 'laa': 'PMC10289301_p6_0',
     'sym': 'PMC10076565_p5_0', 'asym': 'PMC10076565_p5_6', 'cbl': 'PMC6081255_p6_0', 'hip': 'PMC12802711_p4_0', 'svd': 'PMC5728059_p6_0', 'ppi': 'PMC5728059_p5_1', 'rec': 'PMC12081491_p4_1', 'rec3': 'PMC10457062_p4_0', 'quad': 'PMC5223551_p2_0', 'mquad': 'PMC7829315_p5_0'}
C = {  # name: figure, left, top, right, bottom
    'bad72-dwi': ('bad72', 0, 0, 285, 279), 'bad72-dsa': ('bad72', 292, 0, 577, 279), 'bad72-ax': ('bad72', 586, 0, 867, 279), 'bad72-sag': ('bad72', 0, 284, 285, 479),
    'lat-dwi': ('dorsal', 110, 640, 545, 1095), 'lat-wall': ('dorsal', 618, 590, 1183, 1148), 'dor-dwi': ('dorsal', 110, 120, 500, 520), 'dor-wall': ('dorsal', 618, 8, 1183, 566),
    'lac-dwi': ('pons2', 0, 560, 508, 1112), 'lac-mra': ('pons2', 518, 560, 1030, 1112), 'lac-t2': ('pons2', 1040, 560, 1550, 1112),
    'far-dwi': ('lsa', 4, 4, 1544, 380), 'far-wall': ('lsa', 1562, 4, 1944, 386), 'near-dwi': ('lsa', 6, 398, 1540, 794), 'near-wall': ('lsa', 1564, 410, 1940, 794),
    'laa-dwi1': ('laa', 0, 0, 490, 490), 'laa-dwi2': ('laa', 498, 0, 990, 490), 'laa-mra': ('laa', 0, 498, 490, 985), 'laa-wall': ('laa', 498, 498, 990, 985),
    'sym-pre': ('sym', 618, 548, 1232, 1112), 'sym-post': ('sym', 1238, 548, 1850, 1112), 'asym-pre': ('asym', 618, 542, 1232, 1101), 'asym-post': ('asym', 1238, 542, 1850, 1101), 'sym-dwi': ('sym', 942, 0, 1515, 540), 'asym-dwi': ('asym', 1022, 0, 1465, 535),
    'cbl-mra': ('cbl', 0, 0, 788, 520), 'cbl-dwi': ('cbl', 800, 0, 1302, 520), 'cbl-t2': ('cbl', 0, 534, 430, 926), 'cbl-post': ('cbl', 868, 534, 1302, 926),
    'hip-dwi': ('hip', 0, 0, 650, 598), 'hip-mra': ('hip', 680, 0, 1326, 598), 'hip-wall': ('hip', 1356, 0, 2008, 598),
    'svd-dwi': ('svd', 0, 0, 386, 332), 'svd-swi': ('svd', 394, 0, 780, 332), 'svd-fl': ('svd', 1182, 0, 1558, 332), 'svd-t2': ('svd', 1566, 0, 1949, 332),
    'ppi-dwi': ('ppi', 0, 0, 645, 555), 'ppi-mra': ('ppi', 652, 0, 1297, 555), 'ppi-wall': ('ppi', 1304, 0, 1949, 555),
    'rec-mra1': ('rec3', 0, 0, 400, 397), 'rec-dwi1': ('rec3', 404, 0, 802, 397), 'rec-wall1': ('rec3', 806, 0, 1206, 397), 'rec-mra2': ('rec3', 0, 402, 400, 799), 'rec-dwi2': ('rec3', 404, 402, 802, 799), 'rec-wall2': ('rec3', 806, 402, 1206, 799),
    'q-dorsal': ('quad', 748, 6, 1070, 328), 'q-ventral': ('quad', 1094, 6, 1416, 328), 'q-right': ('quad', 748, 352, 1070, 674), 'q-left': ('quad', 1094, 352, 1416, 674),
    'm-sup': ('mquad', 0, 0, 745, 745), 'm-inf': ('mquad', 780, 0, 1520, 745), 'm-ven': ('mquad', 1555, 0, 2300, 745), 'm-dor': ('mquad', 2330, 0, 3071, 745),
}
def trim(im):  # white gaps between the panels
    a = np.array(im); x0, y0, x1, y1 = 0, 0, im.width, im.height
    while (a[y0:y1, x0] > 200).mean() > .9: x0 += 1
    while (a[y0:y1, x1 - 1] > 200).mean() > .9: x1 -= 1
    while (a[y0, x0:x1] > 200).mean() > .9: y0 += 1
    while (a[y1 - 1, x0:x1] > 200).mean() > .9: y1 -= 1
    return im if (x0, y0, x1, y1) == (0, 0, *im.size) else im.crop((x0 + 2, y0 + 2, x1 - 2, y1 - 2))
for n, (f, *b) in C.items():
    im = trim(Image.open(SRC / f'{F[f]}.png').convert('L').crop(b))
    if max(im.size) > 1500 or (im.width > 620 and im.width < 1000): im.thumbnail((1400, 560) if im.width > 1000 else (560, 560), Image.LANCZOS)
    im.save(OUT / f'{n}.webp', quality=86, method=6)
# One slice of the border zone scan in ../stroke-cause (SOOP, CC0): number 13, in a mosaic 6 wide
m = Image.open(OUT.parent.parent / 'stroke-cause/scans/Lborder-d.webp').convert('L'); w, h = 208, 258
m.crop((13 % 6 * w, 13 // 6 * h, 13 % 6 * w + w, 13 // 6 * h + h)).resize((w * 2, h * 2), Image.LANCZOS).save(OUT / 'border-dwi.webp', quality=86, method=6)
