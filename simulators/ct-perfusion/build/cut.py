# own deconvolution (block-circulant SVD) on the real contrast curves, with the scan stopped early
import numpy as np,json,sys,nibabel as nib
from scipy import ndimage as nd
A={a['id']:a for a in json.load(open('ans2.json'))}
def solve(i,N,L,ref=None):
    a=A[i];E=L[...,:N]-L[...,1:5].mean(-1,keepdims=True);n=2*N;aif=np.zeros(n);aif[:N]=np.maximum(np.array(a['aif'][:N]),0)
    C=np.stack([np.roll(aif,k) for k in range(n)],1);U,S,W=np.linalg.svd(C);inv=np.where(S>.12*S[0],1/np.maximum(S,1e-9),0);P=(W.T*inv)@U.T
    r=E.reshape(-1,N)@P[:,:N].T;pk=r.max(1);t=r.argmax(1).astype('f4');j=r.argmax(1);y0,y1,y2=[np.take_along_axis(r,((j+k)%n)[:,None],1)[:,0] for k in(-1,0,1)];t+=np.where(np.abs(y0-2*y1+y2)>1e-9,.5*(y0-y2)/(y0-2*y1+y2),0);t=np.where(t>=N,0,t)
    return pk.reshape(E.shape[:3]),np.clip(t,0,None).reshape(E.shape[:3])
def run(i,Ns):
    s=A[i]['src'];L=np.load(f'lo/{s}.npy').astype('f4')/4;L=nd.gaussian_filter(L,(1.3,1.3,.4,.8));k=np.load(f'lo/{s}_k.npz');f=lambda m:m[:m.shape[0]//2*2,:m.shape[1]//2*2].reshape(m.shape[0]//2,2,m.shape[1]//2,2,-1).mean((1,3))>.5
    tis,hy=f(k['tis']),f(k['hy']);z=np.array(nib.load(f'isles/raw_data/{s}/ses-01/{s}_ses-01_ctp.nii.gz').header.get_zooms()[:3]);vx=z.prod()*4/1000;mid=L.shape[0]/2;R=np.zeros_like(tis);R[:int(mid)]=1;side=R if (hy&R).sum()>(hy&~R).sum() else ~R
    def cl(m,ml):
        m=nd.binary_opening(m,np.ones((2,2,1)));l,_=nd.label(m,np.ones((3,3,3)));q=np.bincount(l.ravel())*vx;q[0]=0;return (q>ml)[l]
    out={}
    for N in Ns:
        F,T=solve(i,N,L);ref=np.mean(F[tis&~side&(T<6)]);h=cl(tis&side&(T>6),3);c=cl(h&(F/ref<.3),1);out[N]=(F/ref,T,round(h.sum()*vx),round(c.sum()*vx));print(i,N,'slow',out[N][2],'core',out[N][3],'dice',round(2*(h&hy).sum()/(h.sum()+hy.sum()),2),flush=True)
    return out
if __name__=='__main__':
    for i in sys.argv[1]:run(i,[20,25,30,35,40,45,50,55])
