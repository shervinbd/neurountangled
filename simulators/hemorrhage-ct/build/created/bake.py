"""Packs the created scans as webp sheets and writes clues.json (marks and volumes)."""
import json,sys;import numpy as np;from PIL import Image;from scipy import ndimage as nd
N=440
def clean(p):  # blacks out the head holder and other loose pieces around the head
    a=np.array(Image.open(p))
    for j in range(0,a.shape[0],N):
        for i in range(0,a.shape[1],N):
            t=a[j:j+N,i:i+N];m=nd.binary_opening(t>12,iterations=2)
            if not m.any():continue
            l,_=nd.label(nd.binary_dilation(m,iterations=9));b=np.bincount(l.ravel());b[0]=0;k=nd.binary_fill_holes(l==b.argmax());t[~nd.binary_dilation(k,iterations=2)]=0
    return Image.fromarray(a)
o={}
for n in (sys.argv[3:] or 'htn caa avm an cvt met cav oac ht tr ca'.split()):
    j=json.load(open(f'sim/{n}.json'));o[n]=dict(marks=j['marks'],ml=j['ml'],edema=j['edema'])
    for t in('ct','cta','ctv'):clean(f'sim/{n}-{t}.png').save(f'{sys.argv[1]}/sim-{n}-{t}.webp',quality=84,method=4)
json.dump(o,open(sys.argv[2],'w'),indent=1)
