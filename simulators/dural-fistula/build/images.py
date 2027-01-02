"""Crops the published figures into the pictures this simulator shows.
Run: python3 build/images.py folder-with-figures   (files named PMCnumber_figure.jpg)
Panels that show a date of birth or a patient number are cut away on purpose."""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'img')
CROP = {
  'tin-ct': ('8588929_1', (95, 65, 665, 700)), 'tin-mra': ('8588929_2', (0, 0, 800, 440)),
  'cav-mri': ('8773681_1', (379, 6, 730, 257)), 'cav-ct': ('8773681_2', (10, 16, 346, 330)), 'cav-cta': ('8773681_2', (372, 9, 708, 330)), 'cav-dsa': ('8773681_3', (366, 6, 688, 325)),
  'aph-ctp': ('10158245_1', (0, 2, 744, 247)), 'aph-bleed': ('10158245_1', (0, 255, 744, 503)), 'aph-veins': ('10158245_1', (373, 511, 742, 747)), 'aph-dsa1': ('10158245_2', (337, 2, 742, 406)), 'aph-dsa2': ('10158245_2', (337, 416, 742, 820)), 'aph-sten': ('10158245_2', (2, 416, 325, 820)),
  'inc-mri': ('8608377_1', (165, 8, 640, 500)), 'inc-lat': ('8608377_2', (10, 10, 740, 606)), 'inc-ap': ('8608377_3', (10, 10, 740, 630)),
  'cog-mri': ('12351508_1', (0, 0, 750, 376)), 'cog-dsa1': ('12351508_2', (0, 60, 750, 755)), 'cog-dsa2': ('12351508_3', (0, 0, 750, 678)),
  'cer-mri': ('11424768_1', (0, 0, 762, 284)), 'cer-ct': ('11424768_3', (0, 10, 700, 800)), 'cer-dsa': ('11424768_5', (0, 0, 401, 188)),
  'ble-ct': ('9399927_1', (40, 5, 345, 309)), 'ble-3d': ('9399927_1', (40, 313, 345, 617)), 'ble-dsa': ('9399927_1', (398, 313, 703, 617)),
  'tha-mri': ('9024346_1', (0, 0, 729, 318)), 'tha-cta': ('9024346_1', (463, 323, 729, 617)), 'tha-dsa': ('9024346_2', (0, 0, 335, 460)), 'tha-sts': ('9024346_2', (0, 862, 335, 1339)),
  'ste-mri': ('7557726_1', (237, 31, 607, 700)), 'ste-ap': ('7557726_2', (41, 54, 385, 318)), 'ste-lat': ('7557726_2', (438, 54, 782, 318)),
  'spi-mri': ('9748628_1', (0, 6, 750, 510)), 'spi-dsa': ('9748628_3', (0, 0, 750, 340)),
  'sdh-ct': ('9728939_1', (0, 14, 497, 242)), 'sdh-cta': ('9728939_1', (252, 300, 497, 494)), 'sdh-dsa': ('9728939_2', (0, 0, 750, 753)),
  'sei-mri': ('10943149_2', (0, 0, 205, 460)), 'sei-dsa': ('10943149_2', (207, 0, 440, 230)),
}
os.makedirs(OUT, exist_ok=True)
for k, (f, box) in CROP.items(): Image.open(os.path.join(sys.argv[1], f + '.jpg')).convert('RGB').crop(box).save(os.path.join(OUT, k + '.webp'), quality=84, method=6)
print(len(CROP), 'pictures')
