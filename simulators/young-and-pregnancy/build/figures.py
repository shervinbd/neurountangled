"""Crops the published CC BY and CC BY-NC figures used by the cases. Usage: figures.py SOURCE_DIR (one folder per PMC id)."""
import sys, os, glob
from PIL import Image, ImageChops
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'figs')
F = {  # name: (PMC id, end of the file name, crop as fractions or None)
 'web-dsa': ('PMC13069465', 'g004', None), 'web-mri': ('PMC13069465', 'g001', None), 'web-stent': ('PMC13069465', 'g002', None),
 'pfo-mri': ('PMC10636518', 'i02', None), 'pfo-bubble': ('PMC10636518', 'i05', None), 'pfo-closed': ('PMC10636518', 'i06', None),
 'ie-echo': ('PMC12501806', 'i01', None), 'ie-mri': ('PMC12501806', 'i03', None), 'ie-dsa': ('PMC12501806', 'i05', None),
 'ie-after': ('PMC12501806', 'i06', None), 'ie-clot': ('PMC12501806', 'i07', None),
 'nine-ct': ('PMC6140730', 'Fig1', None), 'nine-dsa': ('PMC6140730', 'Fig2', None),
 'ppcm-ctp': ('PMC9606850', 'i01', None), 'ppcm-mri': ('PMC9606850', 'i02', None),
 'ecl-mri': ('PMC10386880', 'i01', None), 'late-ct': ('PMC11007472', 'i01', None), 'late-mri': ('PMC11007472', 'i02', None)}
for name, (pmc, tail, box) in F.items():
    im = Image.open(glob.glob(f'{src}/{pmc}/*{tail}.jpg')[0]).convert('RGB')
    if box: im = im.crop([round(b * im.size[i % 2]) for i, b in enumerate(box)])
    diff = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L').point(lambda v: 255 if v > 24 else 0)
    im = im.crop(diff.getbbox())
    im.save(f'{out}/{name}.webp', quality=86); print(name, im.size)
