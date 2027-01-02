"""Bakes measuring cases c10 to c13 and finds which slices are close enough to the largest area to measure on (all cases)."""
import sys,json,os;sys.path[:0]=['/home/user/w','/home/user/w/hs2'];os.chdir('/home/user/w')
import numpy as np;from PIL import Image;from scipy import ndimage as nd;from bake import axes;import lob
OUT='app/scans/'
def main_piece(h,r=3):  # the clot itself: leaves out thin surface blood and slices under 8% of the largest area
    o=nd.binary_opening(h,np.ones((1,r,r)));l,_=nd.label(o,np.ones((3,3,3)));b=np.bincount(l.ravel());b[0]=0;m=l==b.argmax();s=m.sum((1,2));m[s<.08*s.max()]=0;return m
def bake(id,a,h,z,q=88,at=None):  # at: slice to measure on, when the largest one has the clot in two pieces
    s=nd.binary_opening(a>-200,np.ones((1,7,7)));l,_=nd.label(s);b=np.bincount(l.ravel());b[0]=0;p=np.argwhere((l==b.argmax()).any(0));lo,hi=p.min(0),p.max(0);S=min(int((hi-lo).max())+13,*a.shape[1:]);S-=S%2;o=[int(np.clip((lo[j]+hi[j]-S)//2,0,a.shape[1+j]-S)) for j in(0,1)];a,h=[v[:,o[0]:o[0]+S,o[1]:o[1]+S] for v in(a,h)]
    nz=len(a);R=-(-nz//6);im=np.zeros((R*S,6*S),'uint8');ms=im.copy()
    for k in range(nz):y,x=k//6*S,k%6*S;im[y:y+S,x:x+S]=np.clip(np.rint(a[k]+40),0,255);ms[y:y+S,x:x+S]=h[k]*255
    Image.fromarray(im).convert('RGB').save(f'{OUT}{id}.webp',quality=q,method=5);Image.fromarray(ms).convert('RGB').save(f'{OUT}{id}-m.webp',lossless=True)
    ar=h.sum((1,2));k=at or int(ar.argmax());c,_=nd.label(h[k]);b=np.bincount(c.ravel());b[0]=0;M=(c==b.argmax()).T;A,B,pa,pb=axes(M,z[0]);f=lambda P:[[round(float(v)+.5,1) for v in q] for q in P];r=ar/ar.max()
    back=np.asarray(Image.open(f'{OUT}{id}.webp').convert('L')).astype(int);print(id,'webp error in clot, HU',round(float(abs(back-im)[ms>0].mean()),2),'areas',{i:round(float(v*z[0]**2/100),1) for i,v in enumerate(ar) if v})
    return dict(id=id,S=S,nz=nz,mm=round(z[0],4),dz=round(z[1],2),k=k,A=round(A,1),B=round(B,1),pa=f(pa),pb=f(pb),n=int((ar>0).sum()),C=round(float(((r>.75)+.5*((r>.25)&(r<=.75))).sum()*z[1]),1),vol=round(float(h.sum()*z[0]**2*z[1]/1000),1))
new=[]
a,h,z,_=lob.load('15');h=main_piece(h);new.append(bake('c10',a,h,z))
a,h,z,_=lob.load('256');h=main_piece(h,9);new.append(bake('c11',a,h,(z[0],5.),at=12))
for i in('c12','c13'):d=np.load(f'isles/sim/{i}.npz');new.append(bake(i,d['a'],d['h'],(.45,5.)))
old=[s for s in json.load(open('scans.json')) if int(s['id'][1:])<10];json.dump(old+new,open('scans.json','w'));[print(json.dumps(x)) for x in new]
for s in old+new:
    m=np.asarray(Image.open(f"{OUT}{s['id']}-m.webp").convert('L'))>128;S=s['S'];ar=np.array([m[k//6*S:k//6*S+S,k%6*S:k%6*S+S].sum() for k in range(s['nz'])]);print(s['id'],s['k'],[k for k in range(s['nz']) if ar[k]>=.9*ar.max()],round(ar.max()*s['mm']**2/100,1))
