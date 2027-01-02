"""Turns the published videos into the frame sheets the page plays.
Usage: python3 -I clips.py <folder of downloads, one subfolder per PMC number> <output folder> [name ...]
Needs ffmpeg and Pillow. Every clip: crop to the scan sector, black out machine text next to it, thin the frames, resize, save as WebP sheets."""
import sys, subprocess, json, os, glob
from PIL import Image, ImageDraw
X2 = lambda x, y: [(x - .02, y - .02), (x + .05, y - .02), (x + .15, y + .17), (x + .11, y + .19)]
box = lambda a, b, c, d: [(a, b), (c, b), (c, d), (a, d)]
# name: (file, crop x0 y0 x1 y1 as fractions, start s, length s, frames per s kept, output width, blacked-out shapes)
C = {
 'veg-bio':       ('5423006/13256_2017_1274_MOESM1_ESM.wmv', (0, 0, 1, .82), 0, 1.75, 15, 480, [box(.95, .04, 1, .31)]),
 'young-1':       ('12657074/*f1.mov', (.05, .22, .93, .86), 0, 2.2, 15, 480, [box(0, .84, .14, 1)]),
 'young-2':       ('12657074/*f2.mov', (.05, .2, .93, .86), 0, 2.2, 15, 480, [box(0, .82, .4, 1)]),
 'cons':          ('7058387/*i01.mp4', (.12, .17, .93, .96), 0, 1.7, 18, 460, [box(0, .1, .3, .36), box(.57, .1, .64, .24), box(0, .55, .1, .72), box(0, .88, .22, 1), box(.86, .85, 1, 1)]),
 'ovary-aortic':  ('12539496/mmc1.mp4', (.105, .3, .985, .925), 0, 2.2, 15, 620, [box(.0, .8, .13, .96), box(.33, .28, .37, .36), box(0, .28, .108, .96)]),
 'ovary-mitral':  ('12539496/mmc2.mp4', (.09, .18, .985, .91), 0, 2.3, 14, 620, [box(0, .1, .27, .33), box(.83, .1, .88, .2), box(.952, .1, 1, .42), box(0, .82, .09, 1)]),
 'lupus-stack':   ('10640721/*i01.mp4', (.17, .02, .85, .92), 0, 9.7, 3, 440, []),
}
if __name__ == '__main__':
    src, out, *want = sys.argv[1:]; os.makedirs(out, exist_ok=True); mp = os.path.join(out, 'clips.json')
    meta = json.load(open(mp)) if os.path.exists(mp) else {}
    for name, (f, (x0, y0, x1, y1), t0, dur, fps, W, hide) in C.items():
        if want and name not in want: continue
        p = glob.glob(os.path.join(src, 'PMC' + f))[0]
        w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.strip().split('\n')[0].strip(',').split(',')[:2])
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t0), '-i', p, '-t', str(dur), '-vf', f'fps={fps}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        n = len(raw) // (w * h * 3); H = round(W * (y1 - y0) * h / ((x1 - x0) * w)); per = 48; files = 0
        for s in range(0, n, per):
            k = min(per, n - s); S = Image.new('RGB', (W * min(6, k), H * -(-k // 6)))
            for i in range(k):
                im = Image.frombytes('RGB', (w, h), raw[(s + i) * w * h * 3:(s + i + 1) * w * h * 3]); d = ImageDraw.Draw(im)
                for poly in hide: d.polygon([(a * w, b * h) for a, b in poly], fill=(0, 0, 0))
                S.paste(im.crop((round(x0 * w), round(y0 * h), round(x1 * w), round(y1 * h))).resize((W, H), Image.LANCZOS), (i % 6 * W, i // 6 * H))
            S.save(os.path.join(out, f'{name}-{files}.webp'), quality=58, method=5); files += 1
        meta[name] = [W, H, n, fps]; print(name, meta[name], sum(os.path.getsize(os.path.join(out, f'{name}-{i}.webp')) for i in range(files)) // 1024, 'kB', flush=True)
    json.dump(meta, open(mp, 'w'), separators=(',', ':'))
