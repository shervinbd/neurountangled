"""Turns the published videos into the frame sheets the page plays.
Usage: python3 -I clips.py <folder of downloads, one subfolder per PMC number> <output folder> [name ...]
Needs ffmpeg and Pillow. Every clip: crop to the scan sector, black out machine text next to it, thin the frames, resize, save as WebP sheets."""
import sys, subprocess, json, os
from PIL import Image, ImageDraw
X2 = lambda x, y: [(x - .02, y - .02), (x + .05, y - .02), (x + .15, y + .17), (x + .11, y + .19)]
box = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
# name: (file, crop x0 y0 x1 y1 as fractions, start s, length s, frames per s kept, output width, blacked-out shapes)
C = {
 'la-thrombus':   ('9271426/mmc3.mp4', (.19, .1, .83, .93), 0, 4, 12, 480, [box(.545, .1, .585, .17), box(.595, .1, .66, .24), box(.15, .08, .33, .26), box(.15, .55, .22, .66), box(.15, .8, .23, .94)]),
 'la-thrombus-2': ('9271426/mmc4.mp4', (.19, .1, .83, .93), 0, 3, 12, 480, [box(.545, .1, .585, .17), box(.595, .1, .66, .24), box(.15, .08, .33, .26), box(.15, .55, .22, .66), box(.15, .8, .23, .94)]),
 'mech-ok-mitral':('9271426/mmc2.mp4', (.35, .15, .85, .65), 0, 3.2, 12, 420, []),
 'lv-thrombus':   ('8530822/mmc1.mp4', (.16, .07, .89, 1), 0, 4, 12, 480, [box(.1, 0, .35, .15), box(.1, .5, .175, .73), box(.55, .08, .6, .16), [(.67, .32), (.72, .3), (.78, .43), (.74, .45)]]),
 'lv-contrast':   ('8530822/mmc3.mp4', (.2, .08, .76, 1), 0, 4, 12, 440, [box(.53, .09, .58, .17), box(.65, .1, .8, .42), [(.7, .52), (.77, .5), (.87, .72), (.83, .74)], box(.18, .06, .3, .2)]),
 'laa-clear':     ('13712475/mmc4.mp4', (.1, .06, .94, .93), 0, 1.55, 20, 480, [box(0, 0, .3, .3), box(0, .45, .105, .65), box(0, .77, .17, 1), box(.565, .09, .62, .17), [(.67, .22), (.72, .2), (.86, .46), (.82, .48)]]),
 'laa-thrombus':  ('3053217/1476-7120-9-8-S3.AVI', (.1, .14, .87, .82), 0, .66, 30, 440, [box(.6, .1, .73, .29)]),
 'bubble-pfo':    ('13007523/mmc6.mp4', (.11, .05, 1, .99), 0, 6.7, 10, 460, [box(0, .3, .215, .4), box(.13, .05, .26, .2), box(0, .8, .16, .91), box(.6, .05, .65, .13), [(.72, .22), (.77, .22), (.89, .42), (.85, .44)]]),
 'bubble-lung':   ('13389262/mmc2.mp4', (.1, .1, .94, .99), .4, 10.4, 8, 460, [box(0, .1, .27, .3), box(0, .5, .13, .65), box(0, .8, .16, .91), box(.56, .1, .62, .18), X2(.70, .28), box(.9, .925, 1, 1)]),
 'bubble-none':   ('13712475/mmc3.mp4', (.1, .1, .92, .99), 2.8, 8, 8, 460, [box(0, .1, .27, .36), box(0, .5, .125, .65), box(0, .8, .155, .91), box(.56, .1, .62, .18), X2(.765, .37)]),
 'transit':       ('12441429/mmc2.mp4', (.1, .1, .94, .93), 0, 1.25, 20, 480, [box(0, .1, .27, .33), box(.56, .1, .62, .18), box(0, .8, .15, .93), [(.73, .32), (.78, .32), (.85, .46), (.81, .49)]]),
 'asa':           ('2850880/1476-7120-8-6-S4.WMV', (.1, .1, .8, .82), 0, 1.3, 24, 440, [box(.74, 0, 1, .22)]),
 'asa-2':         ('2850880/1476-7120-8-6-S3.WMV', (.1, .1, .9, .75), 0, 1.25, 24, 440, [box(.74, 0, 1, .22)]),
 'veg-bio':       ('5423006/13256_2017_1274_MOESM1_ESM.wmv', (0, 0, 1, .82), 0, 1.75, 15, 480, [box(.95, .04, 1, .31)]),
 'nbte':          ('13007521/mmc3.mp4', (.135, .3, .53, .94), 0, 2.4, 15, 420, []),
 'nbte-tte':      ('13007521/mmc1.mp4', (.1, 0, .86, .87), 0, 2, 15, 440, []),
 'nbte-cancer':   ('3053217/1476-7120-9-8-S1.AVI', (.28, .14, .84, .82), 0, .5, 30, 440, [box(.55, .1, .72, .27)]),
 'fibro':         ('11733998/mmc1.mp4', (.26, .28, .78, .86), 0, 2.6, 15, 480, []),
 'fibro-2':       ('11733998/mmc2.mp4', (.1, .2, .86, .86), 0, .95, 24, 520, []),
 'lambl':         ('13712475/mmc1.mp4', (.14, .47, .985, .935), 0, 1.45, 20, 520, []),
 'lambl-3d':      ('13712475/mmc2.mp4', (.4, .3, .9, .86), 0, 1.4, 14, 420, []),
 'arch':          ('13712475/mmc5.mp4', (.545, .5, .985, .935), 0, 2.4, 14, 460, []),
 'arch-3d':       ('13712475/mmc6.mp4', (.05, .22, .96, .86), 0, 2.4, 12, 520, []),
 'mech-clot':     ('13007521/mmc5.mp4', (.14, .2, .53, .93), 0, 2.4, 15, 420, [box(.1, .1, .27, .25)]),
 'mech-clot-3d':  ('13007521/mmc6.mp4', (.3, .09, .8, .9), 0, 2.4, 11, 420, []),
 'mech-stuck':    ('12441437/mmc2.mp4', (.2, .1, .7, .5), 0, 1.2, 15, 440, []),
 'mech-freed':    ('12441437/mmc3.mp4', (.2, .22, .7, .62), 0, 2.6, 15, 440, []),
 'mech-ok':       ('12861624/mmc2.mp4', (.2, .2, .8, .75), 0, 4, 12, 440, []),
 'mech-ok-tee':   ('12861624/mmc1.mp4', (.18, .1, .78, .93), 0, 2.4, 15, 420, []),
 'bio-clot':      ('12441402/mmc1.mp4', (.1, .28, .77, .93), 0, 3.6, 12, 480, [box(0, .8, .147, .92)]),
}
if __name__ == '__main__':
    src, out, *want = sys.argv[1:]; os.makedirs(out, exist_ok=True); mp = os.path.join(out, 'clips.json')
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    for name, (f, (x0, y0, x1, y1), t0, dur, fps, W, hide) in C.items():
        if want and name not in want: continue
        p = os.path.join(src, f)
        w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split('\n')[0].strip(',').split(',')[:2])
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-i', p, '-t', str(dur), '-vf', f'fps={fps}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        n = len(raw) // (w * h * 3); H = round(W * (y1 - y0) * h / ((x1 - x0) * w)); per = 48; files = 0
        bg = (17, 20, 18) if name == 'bio-clot' else (0, 0, 0)
        for s in range(0, n, per):
            k = min(per, n - s); S = Image.new('RGB', (W * min(6, k), H * -(-k // 6)))
            for i in range(k):
                im = Image.frombytes('RGB', (w, h), raw[(s + i) * w * h * 3:(s + i + 1) * w * h * 3]); d = ImageDraw.Draw(im)
                for poly in hide: d.polygon([(a * w, b * h) for a, b in poly], fill=bg)
                S.paste(im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))).resize((W, H), Image.LANCZOS), (i % 6 * W, i // 6 * H))
            S.save(os.path.join(out, f'{name}-{files}.webp'), quality=58, method=5); files += 1
        meta[name] = [W, H, n, fps]; print(name, meta[name], sum(os.path.getsize(os.path.join(out, f'{name}-{i}.webp')) for i in range(files)) // 1024, 'kB', flush=True)
    json.dump(meta, open(mp, 'w'), separators=(',', ':'))
