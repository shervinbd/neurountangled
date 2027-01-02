import json,os;from seg3 import *
from skimage.measure import label as lab
from multiprocessing import Pool
ORDER=['0090','0064','0060','0106','0073','0014','0015','0021','0034'];OUT='app/scans/'
from scipy.spatial import ConvexHull
def axes(M,d):
    p=np.argwhere(M);e=p[ConvexHull(p).vertices];D=np.hypot(*(e[:,None]-e[None]).transpose(2,0,1));i,j=np.unravel_index(D.argmax(),D.shape);u=(e[j]-e[i])/D.max();v=np.array([-u[1],u[0]]);al=p@u;pe=p@v;best=(0,)
    for t in np.arange(al.min(),al.max(),.5):
        q=pe[abs(al-t)<.7]
        if len(q) and np.ptp(q)>best[0]:best=(np.ptp(q),t,q.min(),q.max())
    b=[best[1]*u+best[2]*v,best[1]*u+best[3]*v];return (D.max()+1)*d,(best[0]+1)*d,[e[i],e[j]],b
def go(t):
    i,n=t;a,l,z,h=run3(n);nz=a.shape[2];c=lab(nd.binary_opening(a>-200,np.ones((5,5,1))),connectivity=1);q=np.bincount(c.ravel());q[0]=0;p=np.argwhere((c==q.argmax()).any(2));lo,hi=p.min(0),p.max(0);S=min(512,int((hi-lo).max())+13);S+=S%2;o=[int(np.clip((lo[j]+hi[j]-S)//2,0,512-S)) for j in (0,1)]
    C=6;R=-(-nz//C);im=np.zeros((R*S,C*S),'uint8');ms=im.copy()
    for k in range(nz):
        y,x=k//C*S,k%C*S;im[y:y+S,x:x+S]=np.clip(np.rint(a[o[0]:o[0]+S,o[1]:o[1]+S,k]+40),0,255).T;ms[y:y+S,x:x+S]=h[o[0]:o[0]+S,o[1]:o[1]+S,k].T*255
    Image.fromarray(im).convert('RGB').save(f'{OUT}c{i+1}.webp',quality=90,method=5);Image.fromarray(ms).convert('RGB').save(f'{OUT}c{i+1}-m.webp',lossless=True)
    k=int(h.sum((0,1)).argmax());cc,_=nd.label(h[:,:,k]);qq=np.bincount(cc.ravel());qq[0]=0;A,B,pa,pb=axes(cc==qq.argmax(),z[0]);ar=h.sum((0,1))/(cc==qq.argmax()).sum()
    f=lambda P:[[round(float(P[m][j]-o[j]+.5),1) for j in (0,1)] for m in (0,1)]
    back=np.asarray(Image.open(f'{OUT}c{i+1}.webp').convert('L')).astype(int);
    return dict(id=f'c{i+1}',src=n,S=S,nz=nz,mm=round(z[0],4),dz=z[2],k=k,A=round(A,1),B=round(B,1),pa=f(pa),pb=f(pb),n=int((ar>0).sum()),C=float(((ar>.75)+.5*((ar>.25)&(ar<=.75))).sum()*z[2]),vol=round(float(h.sum()*np.prod(z)/1000),1),off=o),int(os.path.getsize(f'{OUT}c{i+1}.webp')/1024),float(abs(back-im)[ms>0].mean()),float((back-im)[ms>0].mean())
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    with Pool(4) as p:r=p.map(go,enumerate(ORDER))
    json.dump([x[0] for x in r],open('scans.json','w'));[print(x) for x in r]
