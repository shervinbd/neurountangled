"""Join the clips in ../voice into one voice.mp3, and write each clip's byte range to voice-at.js."""
import glob, json, os
at, n = {}, 0
with open('../voice.mp3', 'wb') as o:
    for f in sorted(glob.glob('../voice/*.mp3')):
        b = open(f, 'rb').read(); o.write(b); at[os.path.basename(f)[:-4]] = [n, len(b)]; n += len(b)
open('../voice-at.js', 'w').write('// Byte range [start, length] of each clip in voice.mp3. Written by build/pack.py.\nconst VOICE_AT=' + json.dumps(at, separators=(',', ':')) + ';\n')
