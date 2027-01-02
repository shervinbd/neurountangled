"""Cuts three 24-hour recordings of the PhysioNet Long-Term AF Database into what the page needs.
Usage: python3 -I rhythm.py <folder with NN.dat and NN.atr> <output folder>
For each recording: NN.bin holds 10-second strips of the first lead, 8 bits per sample, 1 unit = 0.02 mV; rhythm.json holds the heart rate trend, the strip times and the labels that came with the recording: the AF intervals, the early beats in each strip (seconds into the strip, A from the atria, V from the ventricles) and the strips without early beats whose spacing still varies by more than a quarter."""
import sys, json, os
import numpy as np
FS, GAIN, SEC = 128, 202.429, 10
EARLY = {5: 'V', 8: 'A'}
CODES = {1, 5, 8}  # normal, ventricular and atrial premature beats
FLAG = {'118': [], '38': [], '05': [261.0155 * 60, 279.066 * 60, 861.2755 * 60]}  # moments the page points out as flagged
def ann(f):
    b = open(f, 'rb').read(); i = t = 0; out = []
    while i + 1 < len(b):
        w = b[i] | b[i + 1] << 8; i += 2; a, d = w >> 10, w & 1023
        if a == 0 and d == 0: break
        if a == 59: t += ((b[i] | b[i + 1] << 8) << 16) | (b[i + 2] | b[i + 3] << 8); i += 4; continue
        if a == 63: out[-1][2] = b[i:i + d].decode('latin1').strip('\0'); i += d + (d & 1); continue
        if a in (60, 61, 62): continue
        t += d; out.append([t, a, ''])
    return out
def smooth(x, n):
    c = np.cumsum(np.pad(x, (n // 2 + 1, n - n // 2 - 1), mode='edge')); return (c[n:] - c[:-n]) / n
src, out = sys.argv[1:]; os.makedirs(out, exist_ok=True); J = {}
for r in ('118', '38', '05'):
    A = ann(f'{src}/{r}.atr'); sig = np.fromfile(f'{src}/{r}.dat', '<i2').reshape(-1, 2)[:, 0]
    beats = np.array([a[0] for a in A if a[1] in CODES]) / FS; z, T = beats[0], beats[-1]  # the electrodes were off before the first and after the last beat
    rr = np.diff(beats); ok = (rr > .25) & (rr < 3); tb, hr = beats[1:][ok], 60 / rr[ok]
    trend = []
    for s in range(0, int(T - z), 60):
        h = hr[(tb >= z + s) & (tb < z + s + 60)]
        trend.append([int(round(v)) for v in np.percentile(h, (10, 50, 90))] if len(h) > 15 else [0, 0, 0])
    R = [(a[0] / FS, a[2]) for a in A if a[1] == 28] + [(T, '')]
    af = [[max(0, round(a - z, 1)), round(b - z, 1)] for (a, n), (b, _) in zip(R, R[1:]) if n == '(AFIB']
    times = sorted([(z + k, '') for k in range(0, int(T - z) - SEC, 300)] + [(t - 3, 'flag') for t in FLAG[r]]); buf = bytearray()
    for t, _ in times:
        a = int(t * FS); pad = 2 * FS; lo = max(0, a - pad); x = sig[lo:a + SEC * FS + pad].astype(float) / GAIN
        x = x - smooth(x, int(FS * .8)); x = x[a - lo:a - lo + SEC * FS]; buf += np.clip(np.round(x / .02), -127, 127).astype(np.int8).tobytes()
    early, uneven = {}, []
    for i, (t, _) in enumerate(times):
        b = [(a[0] / FS - t, a[1]) for a in A if a[1] in CODES and 0 <= a[0] / FS - t < SEC and not any(x <= a[0] / FS - z <= y for x, y in af)]; d = np.diff([x for x, _ in b])
        if e := [[round(x, 2), EARLY[c]] for x, c in b if c in EARLY]: early[i] = e
        elif len(b) > 5 and np.ptp(d) > .25 * np.median(d): uneven.append(i)
    open(f'{out}/{r}.bin', 'wb').write(buf)
    J[r] = dict(sec=round(T - z), trend=trend, at=[round(t - z, 1) for t, _ in times], flag=[i for i, (_, f) in enumerate(times) if f], af=af, early=early, uneven=uneven, apc=sum(a[1] == 8 for a in A), beats=len(beats))
    print(r, len(times), 'strips', len(buf) // 1024, 'kB', af, J[r]['apc'], len(beats))
json.dump(J, open(f'{out}/rhythm.json', 'w'), separators=(',', ':'))
