"""Cuts the published figures into the still pictures the page shows.
Usage: python3 -I images.py <folder of downloads, one subfolder PMCnnn per article> <output folder> [name ...]
Needs Pillow. Every picture: crop to the panel, black out machine text and panel letters, resize, save as WebP. Findings and the authors' own arrows are left as published."""
import sys, os, glob, json
from PIL import Image, ImageDraw
# name: (article and end of the file name, crop x0 y0 x1 y1 as fractions, widest side in px, brightness gain, blacked-out boxes as fractions of the crop)
P = {
 'oralis-dwi-top':  ('9553694/*.001.jpg', (.507, .0, 1, .443), 520, 1.5, []),
 'oralis-dwi-mid':  ('9553694/*.001.jpg', (.247, .51, .752, .953), 520, 1.9, []),
 'oralis-ct-later': ('9553694/*.002.jpg', (.01, .04, .343, .905), 520, 1, []),
 'oralis-ct-first': ('9553694/*.002.jpg', (.375, .04, .7, .905), 520, 1, []),
 'oralis-angio':    ('9553694/*.002.jpg', (.734, .04, 1, .908), 520, 1, []),
 'clot-angio':      ('12187033/*i02.jpg', (0, 0, 1, 1), 750, 1, []),
 'clot-angio-open': ('12187033/*i03.jpg', (0, 0, .95, .96), 750, 1, []),
 'clot-tee':        ('12187033/*i04.jpg', (0, 0, .92, .84), 750, 1, [(0, 0, .09, .12), (.5, 0, .56, .04), (.8, 0, 1, .36)]),
 'camper-ct':       ('12335057/*Fig2_HTML.jpg', (0, 0, .463, .387), 620, 1, [(0, .92, .07, 1)]),
 'camper-cta':      ('12335057/*Fig2_HTML.jpg', (.4655, 0, 1, .387), 620, 1, [(0, .92, .06, 1)]),
 'camper-dsa':      ('12335057/*Fig2_HTML.jpg', (0, .391, 1, 1), 900, 1, []),
 'camper-tee':      ('12335057/*Fig3_HTML.jpg', (.2, .06, .86, 1), 797, 1, []),
 'camper-jet':      ('12335057/*Fig4_HTML.jpg', (.18, .2, .86, 1), 700, 1, []),
 'staph-ct':        ('9423763/*i01.jpg', (.07, .03, .93, .98), 700, 1, []),
 'staph-swi':       ('9423763/*i02.jpg', (.05, .04, .5, 1), 520, 1.9, [(.88, .88, 1, 1)]),
 'staph-dwi':       ('9423763/*i02.jpg', (.52, .04, 1, 1), 520, 1.25, [(.92, .86, 1, 1)]),
 'cat-dsa-1':       ('8714346/*i01.jpg', (.006, .006, .492, .494), 620, 1, []),
 'cat-dsa-2':       ('8714346/*i01.jpg', (.502, .006, .987, .494), 620, 1, []),
 'cat-dsa-3':       ('8714346/*i01.jpg', (.008, .504, .492, .988), 620, 1, []),
 'cat-surgery':     ('8714346/*i01.jpg', (.502, .504, .987, .988), 620, 1, []),
 'both-ct-bleed':   ('11465605/*i01.jpg', (0, 0, .47, .525), 560, 1, [(0, 0, .09, .07)]),
 'both-ct-infarct': ('11465605/*i01.jpg', (.53, 0, 1, .525), 560, 1, [(0, 0, .13, .08), (.88, .88, 1, 1)]),
 'both-dwi':        ('11465605/*i01.jpg', (.02, .54, .49, 1), 560, 1.15, [(0, 0, .09, .07)]),
 'both-dsa-cut':    ('11465605/*i02.jpg', (0, 0, .5, .525), 560, 1, []),
 'both-dsa-new':    ('11465605/*i02.jpg', (.555, .53, 1, 1), 560, 1, []),
 'lung-dwi-low':    ('11874883/*i03.jpg', (0, 0, .5, 1), 560, 1, []),
 'lung-dwi-top':    ('11874883/*i04.jpg', (0, 0, .475, .94), 560, 1, []),
 'lung-tee':        ('11874883/*i05.jpg', (0, .02, 1, .98), 760, 1, [(.66, 0, .76, .06)]),
 'lung-chest':      ('11874883/*i06.jpg', (0, .09, 1, .9), 750, 1, []),
 'lung-cells':      ('11874883/*i07.jpg', (.015, .02, .49, .97), 500, 1, []),
 'ovary-dwi-top':   ('12539496/*gr1.jpg', (.001, .003, .295, .497), 420, 1, [(0, 0, .15, .23)]),
 'ovary-dwi-low':   ('12539496/*gr1.jpg', (.001, .503, .295, .997), 420, 1, [(0, 0, .15, .23)]),
 'ovary-spleen':    ('12539496/*gr1.jpg', (.302, .003, .632, .313), 480, 1, [(0, 0, .11, .25)]),
 'ovary-kidney':    ('12539496/*gr1.jpg', (.302, .32, .632, .631), 480, 1, [(0, 0, .11, .25)]),
 'ovary-mass':      ('12539496/*gr1.jpg', (.64, .285, .998, .7), 480, 1, [(0, 0, .11, .22)]),
 'lupus-cta':       ('10640721/*i01.jpg', (.1, 0, .82, 1), 640, 1, []),
 'lupus-tee':       ('10640721/*i02.jpg', (.02, .05, .4, .9), 560, 1, [(0, 0, .27, .25), (.55, 0, .7, .14), (0, .52, .12, .68)]),
 'young-after':     ('12657074/*.002.jpg', (.08, .05, .99, .93), 484, 1, [(0, 0, .13, .08), (.52, 0, .6, .1)]),
 'apl-dwi':         ('8625368/*g001.jpg', (.008, .025, .325, .96), 420, 1, [(0, .82, .15, 1)]),
 'apl-dsa':         ('8625368/*g001.jpg', (.336, .025, .652, .96), 420, 1, []),
 'apl-dsa-open':    ('8625368/*g001.jpg', (.665, .025, .993, .96), 420, 1, []),
 'apl-cells':       ('8625368/*g002.jpg', (.012, .012, .985, .975), 640, 1, []),
 'apl-valve':       ('8625368/*g003.jpg', (.006, .01, .342, .322), 420, 1, []),
 'fibro-spleen':    ('6679706/*i02.jpg', (.1, .11, 1, .99), 640, 1, [(.38, .93, .6, 1)]),
 'fibro-dwi':       ('6679706/*i05.jpg', (.08, 0, .97, 1), 720, 1, [(.36, 0, .52, .05), (.36, .95, .52, 1)]),
 'fibro-tee':       ('6679706/*i06.jpg', (.1, .12, .98, .93), 700, 1, [(0, 0, .06, .3), (.05, 0, .16, .06), (0, .43, .1, .6), (0, .8, .15, 1)]),
 'fibro-micro':     ('6679706/*i07.jpg', (0, 0, 1, 1), 640, 1, []),
 'ie-dwi':          ('13097575/*Fig2_HTML.jpg', (.0, .0, .487, .985), 520, 1.5, [(0, .85, .13, 1)]),
 'ie-dwi-low':      ('13097575/*Fig2_HTML.jpg', (.505, .0, 1, .985), 520, 1.5, [(0, .85, .13, 1)]),
 'nbte-dwi':        ('11273749/*g1.jpg', (.02, .06, .98, .94), 640, 1.45, []),
 'mb-t2':           ('10564872/*Fig2_HTML.jpg', (.325, .002, .616, .445), 520, 1, []),
 'mb-mra':          ('10564872/*Fig2_HTML.jpg', (.639, .002, 1, .445), 520, 1, []),
 'mb-ct':           ('10564872/*Fig2_HTML.jpg', (.002, .508, .315, .955), 520, 1, []),
 'mb-cta':          ('10564872/*Fig2_HTML.jpg', (.335, .508, .636, .955), 520, 1, []),
 'skin-janeway':    ('10184876/*i05.jpg', (0, 0, 1, 1), 640, 1, []),
 'skin-osler':      ('10184876/*i03.jpg', (0, 0, 1, 1), 640, 1, []),
 'skin-splinter':   ('10184876/*i07.jpg', (0, 0, 1, 1), 640, 1, []),
 'cons-ct':         ('7058387/*i03.jpg', (0, 0, 1, 1), 700, 1, []),
 'cons-xray':       ('7058387/*i01.jpg', (0, 0, 1, 1), 700, 1, []),
 'regress':         ('13373205/*Fig3_HTML.jpg', (0, 0, 1, 1), 668, 1, []),
}
if __name__ == '__main__':
    src, out, *want = sys.argv[1:]; os.makedirs(out, exist_ok=True); size = {}
    for name, (f, (x0, y0, x1, y1), big, gain, hide) in P.items():
        p = os.path.join(out, name + '.webp')
        if not want or name in want:
            im = Image.open(glob.glob(os.path.join(src, 'PMC' + f))[0]).convert('RGB'); w, h = im.size
            im = im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))); w, h = im.size; d = ImageDraw.Draw(im)
            for a, b, c, e in hide: d.rectangle((a * w, b * h, c * w, e * h), fill=(0, 0, 0))
            if gain != 1: im = im.point(lambda v: min(255, round(v * gain)))
            k = min(1, big / max(w, h)); im = im.resize((round(w * k), round(h * k)), Image.LANCZOS) if k < 1 else im
            im.save(p, quality=80, method=5)
        size[name] = list(Image.open(p).size)
    json.dump(size, open(os.path.join(out, 'img.json'), 'w'), separators=(',', ':'))
    print(len(size), 'pictures', sum(os.path.getsize(os.path.join(out, n + '.webp')) for n in size) // 1024, 'kB')
