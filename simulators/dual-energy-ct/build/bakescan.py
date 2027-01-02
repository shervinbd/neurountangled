"""Packs the calculated scans: base as lossy webp, material maps as lossless webp, marks as json."""
import json,sys,os;from multiprocessing import Pool;import numpy as np;from PIL import Image;from scipy import ndimage as nd
N=440;S='/root/w/isles/sim/';O='/root/w/app/scans/'
def clean(a):
    for j in range(0,a.shape[0],N):
        for i in range(0,a.shape[1],N):
            t=a[j:j+N,i:i+N];m=nd.binary_opening(t>12,iterations=2)
            if not m.any():t[:]=0;continue
            l,_=nd.label(nd.binary_dilation(m,iterations=9));b=np.bincount(l.ravel());b[0]=0;k=nd.binary_fill_holes(l==b.argmax());t[~nd.binary_dilation(k,iterations=2)]=0
    return a
def f(n):
    Image.fromarray(clean(np.array(Image.open(S+n+'-b.png')))).save(O+n+'-b.webp',quality=80,method=4);Image.open(S+n+'-m.png').save(O+n+'-m.webp',lossless=True,method=4)
    return n,json.load(open(S+n+'.json'))['marks'].get('d',[]),[os.path.getsize(O+n+x)//1024 for x in('-b.webp','-m.webp')]
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap(f,'stain blood mixed calc sulci hidden calmix lab'.split()):print(json.dumps(r))
