# The teaching brain "m": a real scan (SOOP sub-18) plus smooth maps of where a made lesion goes.
# T2 is worked out from the DWI and ADC (it equals the b=0 image). The T2* look is made from T2.
import numpy as np
from scipy import ndimage as N
from PIL import Image
O='/home/user/site/scans/m-'
b=np.load('s/18/b.npz');S=slice(1,24)
t,a,f,T1=[np.nan_to_num(b[k])[S].astype(np.float32) for k in('t','a','f','t1c')]
a=np.clip(a/np.median(a[(t>.6)&(t<1.6)&(a>0)])*780,0,2550)
T2=t*np.exp(np.clip(a,0,3000)/1000-.78);up=lambda v,o=1:np.stack([N.zoom(s,2,order=o) for s in v]);T2=np.minimum(T2,4.2);q=np.clip((a-1700)/500,0,1);q=np.stack([N.gaussian_filter(v,.6) for v in q]);T2=T2*(1-q)+q*np.maximum(T2,3.5+.1*(T2-3.5));T2=np.stack([N.gaussian_filter(v,.35) for v in T2]);T2=np.clip(up(T2,3),0,8)
brain=t>.45
for z in range(len(t)):
    q=N.binary_opening(brain[z],iterations=3);l,k=N.label(q);q=l==(np.argmax(np.bincount(l.ravel())[1:])+1) if k else q;brain[z]=N.binary_fill_holes(N.binary_closing(q,iterations=4))
M=up(brain.astype(np.float32))>.5
WMv=np.percentile(T1[M],80);T1=T1/WMv
Z=len(t);print(Z,WMv)
z,y,x=np.ogrid[:Z,:516,:416];y=y*.45;x=x*.45;MID=106*.9
rng=np.random.default_rng(4)
def nz(s):r=N.gaussian_filter(rng.standard_normal((Z,516,416)),s);return r/r.std()
def dist(I):return np.where(I,N.distance_transform_edt(I,sampling=(6,.45,.45)),-N.distance_transform_edt(~I,sampling=(6,.45,.45)))
def egg(cz,cy,cx,rz,ry,rx,rot,n):
    c,s=np.cos(rot),np.sin(rot);dx,dy=x-cx,y-cy;return (dx*c+dy*s)**2/rx**2+(dy*c-dx*s)**2/ry**2+((z*6-cz*6)/rz)**2<1+n
n1=.3*nz((.7,15,15))+.13*nz((.5,6,6));n2=.3*nz((.7,13,13))+.15*nz((.5,6,6));n3=nz((.7,16,16))+.5*nz((.5,7,7))
deep=egg(12.4,104,MID-26,13,19,10.5,.12,n1)          # right putamen
lob=egg(15.2,154,MID+33,12,15,12,-.5,n2)              # left parietal lobe
fl=lambda d:N.gaussian_filter(d,(0,1.5,1.5))
# infarct: a wedge of the left MCA
ang=np.degrees(np.arctan2(y-112,x-MID-14));w=(np.abs(ang-8+8*n3)<31)&(x>MID+19+4*n3)&(np.abs(z-14.2+.5*n3)<3.3)&M
inf=N.gaussian_filter(w.astype(np.float32),(.3,3,3))
Q=lambda v,h:np.clip(v/h*255,0,255).astype(np.uint8)
def sheet(v,h,w):
    R=-(-Z//6);s=np.zeros((R*h,6*w)+v.shape[3:],np.uint8)
    for i in range(Z):s[i//6*h:i//6*h+h,i%6*w:i%6*w+w]=v[i]
    return Image.fromarray(s)
# T2*: flatter contrast, signal loss above the sinuses and ear bones, dark deep veins
ss=np.clip(T2,0,5)**.6
drop=1-.85*np.exp(-(((y-48)/16)**2+((x-MID)/17)**2))*np.clip((8-z)/3,0,1)
for sgn in(-1,1):drop=drop*(1-.7*np.exp(-(((y-118)/9)**2+((x-MID-sgn*52)/10)**2))*np.clip((6-z)/2,0,1))
ss=ss*drop
for n,v,h in(('t1',T1,1.6),('t2',T2,4.5),('f',f,3.2),('s',ss,2.4)):sheet(Q(v,h),516,416).save(O+n+'.webp',quality=86,method=5)
sheet(np.stack([Q(t,4),(a/10).astype(np.uint8),np.zeros_like(t,np.uint8)],-1),258,208).save(O+'d.webp',lossless=True,method=4)
E=lambda d:np.clip(128+fl(d)*8,0,255).astype(np.uint8)
L=np.stack([E(dist(deep)),E(dist(lob)),Q(inf,1)],-1)[:,::2,::2]
sheet(L,258,208).save(O+'l.webp',lossless=True,method=5)
# territories (approximate, by position): 1 ACA 2 MCA 3 PCA 4 deep MCA branches 5 vertebrobasilar
X=np.abs(x-MID);v=np.full((Z,516,416),2,np.uint8);yy=np.broadcast_to(y,v.shape);XX=np.broadcast_to(X,v.shape);zz=np.broadcast_to(z,v.shape)
v[(XX<np.interp(zz,[7,12,17,22],[13,13,17,26]))&(yy<np.interp(zz,[7,12,17,22],[82,80,150,185]))]=1
v[(yy>np.interp(zz,[7,12,17,22],[128,146,164,190])-.28*(XX-10))&(yy-150>-(62-XX)*.55)&(yy>np.interp(zz,[7,12,17,22],[122,140,160,188]))]=3
v[(zz>=10.5)&(zz<=14.5)&(XX<16)&(yy>112)&(yy<142)]=3
v[(zz>=9.5)&(zz<=15.5)&(((XX-22)/13)**2+((yy-102)/21)**2<1)]=4
v[(zz<=8)&(yy>112)&(XX<np.interp(yy,[112,125,140,200],[15,22,46,46]))]=5
v[~M]=0;sheet(v[:,::2,::2]*40,258,208).save(O+'v.webp',lossless=True,method=5)
np.savez('mod.npz',T1=T1,T2=T2,f=f,ss=ss,L=L,v=v)
G=lambda q,h:Q(q,h)[::2,::2]
rows=[]
for k in range(1,Z,2):rows.append(np.hstack([G(T1[k],1.6),G(T2[k],4.5),G(ss[k],2.4),L[k,:,:,0],L[k,:,:,1],L[k,:,:,2],v[k,::2,::2]*50]))
P=[np.vstack(rows[i::2]) for i in(0,1)];h=max(p.shape[0] for p in P);Image.fromarray(np.hstack([np.pad(p,((0,h-p.shape[0]),(0,0))) for p in P])).resize((1900,h*1900//2912)).save('mod.jpg',quality=80)
