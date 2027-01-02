import numpy as np,json
from scipy import ndimage as N
from PIL import Image
C={'a':'124','b':'401','c':'18s','d':'1398','e':'1480','f':'1103s','g':'214','h':'271s','i':'1014','j':'251','k':'1245','l':'233'}
O='/home/user/site/scans/';META={}
def mid(t,b):
    k=[z for z in range(len(t)) if b[z].sum()>9000];S=np.clip(t[k[len(k)//3:len(k)//3*2+1]].mean(0),0,1.6);S=N.gaussian_filter(S,1.5);best=(9e9,)
    for ang in np.arange(-10,10.1,1):
        R=N.shift(N.rotate(S,ang,reshape=False,order=1),0)
        for m in np.arange(92,117,1.):
            d=int(round(2*m-207));Q=R[:,::-1];Q=np.roll(Q,d,1);e=((R-Q)**2)[30:230,20:188].mean()
            if e<best[0]:best=(e,ang,m)
    return best[1:]
import sys
META=json.load(open('meta.json')) if len(sys.argv)>1 else {}
for k,n in C.items():
    if len(sys.argv)>1 and k not in sys.argv[1].split(','):continue
    sim=n.endswith('s');v=np.load(f"s/{n.rstrip('s')}/{'sim' if sim else 'b'}.npz");t,a,f,ac,ch=[v[q] for q in('t','a','f','ac','ch')]
    a=np.clip(np.nan_to_num(a),0,2550)
    b=(t>.45);b=np.stack([N.binary_opening(s,iterations=3) for s in b]);ar=b.sum((1,2));z=np.where(ar>2500)[0];z0,z1=max(0,z.min()-1),min(len(t)-1,z.max());sl=slice(z0,z1+1);t,a,f,ac,ch,b=[q[sl] for q in(t,a,f,ac,ch,b)]
    Z=len(t);R=-(-Z//6);D=np.zeros((R*258,6*208,3),np.uint8);F=np.zeros((R*516,6*416),np.uint8)
    for i in range(Z):
        y,x=i//6,i%6;D[y*258:y*258+258,x*208:x*208+208]=np.dstack([np.clip(t[i]/4*255,0,255),a[i]/10,ac[i]*120+ch[i]*240]).astype(np.uint8);F[y*516:y*516+516,x*416:x*416+416]=np.clip(f[i]/3.2*255,0,255)
    Image.fromarray(D).save(O+k+'-d.webp',lossless=True,method=5);Image.fromarray(F).save(O+k+'-f.webp',quality=86,method=5)
    ang,m=mid(t,b)
    if not(ac.any() or ch.any()):META[k]=dict(n=Z,mid=float(m),ang=float(ang),src=n);print(k,META[k]);np.savez(f'p_{k}.npz',t=t,a=a,f=f);continue
    M=ac if ac.any() else ch;nb=b&(a>550)&(a<1050)&~ac&~ch;f2=f[:,::2,::2];zz=np.where(M.any((1,2)))[0];nb=nb&np.isin(np.arange(Z),zz)[:,None,None];core=M&(a<1500 if ac.any() else a<9999)
    r=lambda q:round(float(np.median(q[core])/np.median(q[nb])),2)
    META[k]=dict(n=Z,z=int(M.sum((1,2)).argmax()),range=[int(zz[0]),int(zz[-1])],mid=float(m),ang=float(ang),adc=[int(round(float(np.median(a[core])),-1)),int(round(float(np.median(a[nb])),-1))],r=[r(t),r(a),r(f2)],ml=round(float(M.sum()*.81*6/1000)),src=n);print(k,META[k])
    np.savez(f'p_{k}.npz',t=t,a=a,f=f)
json.dump(META,open('meta.json','w'))
