"""DIAS frames to WebP, whole frame, no other change. python3 -I bake_plates.py <DIAS folder> <output folder>"""
import sys, glob
from PIL import Image
for s, i in ((41, 3), (66, 5), (107, 6), (53, 3)):
    f = glob.glob(f'{sys.argv[1]}/**/image_s{s}_i{i}.png', recursive=True)[0]
    Image.open(f).convert('L').save(f'{sys.argv[2]}/s{s}.webp', quality=82)
