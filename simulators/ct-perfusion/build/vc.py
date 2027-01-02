# vessel curves with a vein search limited to the midline at the back of the head
import numpy as np,json,nibabel as nib
from scipy import ndimage as nd
from multiprocessing import Pool
A={a['id']:a for a in json.load(open('ans.json'))}
from bake import SX,SY
def go(i):
    a=A[i];s=a['src'];L=np.load(f'lo/{s}.npy').astype('f4')/4;m=np.load(f'lo/{s}_m.npz');base=m['base'].astype('f4');k=np.load(f'lo/{s}_k.npz')['tis'];br=(m['T']>0)&(m['F']>0)
    z=np.array(nib.load(f'isles/raw_data/{s}/ses-01/{s}_ses-01_ctp.nii.gz').header.get_zooms()[:3])
    z0=[q for q in range(k.shape[2]) if k[...,q].sum()*z[0]*z[1]>2500][0];z1=z0+a['n'];sk=np.argwhere(base[...,z0:z1]>250);ox=(np.percentile(sk[:,0],[.2,99.8]).mean()+.5)*z[0]-SX/2;oy=(np.percentile(sk[:,1],[.2,99.8]).mean()+.5)*z[1]-SY/2
    E=L-L[...,1:4].mean(-1,keepdims=True);mb=L[...,1:4].mean(-1);bone=nd.binary_dilation((mb>150)|(L.max(-1)>700),np.ones((5,5,1)));ok=nd.zoom(br.astype('f4'),np.array(mb.shape)/br.shape,order=0)>.5;ok=nd.binary_dilation(ok,np.ones((3,3,1)))&(mb<100)&(mb>5);ok[...,:z0]=0;ok[...,z1:]=0
    I=np.argwhere(ok);X=(I[:,0]*2+1)*z[0]-ox-SX/2;Y=(I[:,1]*2+1)*z[1]-oy-SY/2;e=E[ok];ee=nd.gaussian_filter1d(e,1.2,axis=-1);pk=ee.max(-1);tp=ee.argmax(-1);bn=bone[ok];th,t,_=a['mid'];d=np.abs(X*np.cos(th)+Y*np.sin(th)-t)
    # noise measure: high-frequency content relative to peak
    r=np.abs(e-ee).mean(-1)/np.maximum(pk,1)
    V=(d<7)&(Y>5)&(pk>40)&~bn;A_=(Y<25)&(Y>-55)&(d<62)&(pk>40)&~bn
    def top(M,sc,n):j=np.where(M)[0];return j[np.argsort(-sc[j])[:n]]
    jv=top(V,pk*(1-np.clip(8*r,0,.9)),15);tv=np.median(tp[jv]);M=A_&(tp<tv-1)&(tp>4);cand=top(M,pk*(1-np.clip(8*r,0,.9)),60);te=np.percentile(tp[cand],25);ja=cand[tp[cand]<=te+1][:12]
    pos=lambda j:[int(I[j,2]-z0),round(float(X[j]+SX/2),1),round(float(Y[j]+SY/2),1)]
    return i,dict(aif=[round(float(q),1) for q in np.median(e[ja],0)],vof=[round(float(q),1) for q in np.median(e[jv],0)],pa=pos(ja[0]),pv=pos(jv[0]))
if __name__=='__main__':
    with Pool(4) as p:B=dict(p.map(go,list(A),1))
    for i in A:A[i].update(B[i])
    json.dump(list(A.values()),open('ans2.json','w'))
