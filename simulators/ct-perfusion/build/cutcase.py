# practice case u: the real scan stopped by computer after 36 seconds, maps calculated from what is left
import numpy as np,json,nibabel as nib
from scipy import ndimage as nd
from PIL import Image
import cut
from bake import SX,SY,u8,sheet
N=36;i='u';A={a['id']:a for a in json.load(open('ans3.json'))};cut.A=A;a=A[i];s=a['src'];L=np.load(f'lo/{s}.npy').astype('f4')/4;Ls=nd.gaussian_filter(L,(1.3,1.3,.4,.8));k=np.load(f'lo/{s}_k.npz');m=np.load(f'lo/{s}_m.npz')
f=lambda m:m[:m.shape[0]//2*2,:m.shape[1]//2*2].reshape(m.shape[0]//2,2,m.shape[1]//2,2,-1).mean((1,3))
tis,hy,br=f(k['tis'])>.5,f(k['hy'])>.5,f((m['T']>0)&(m['F']>0))>.5;z=np.array(nib.load(f'isles/raw_data/{s}/ses-01/{s}_ses-01_ctp.nii.gz').header.get_zooms()[:3])
F,T=cut.solve(i,N,Ls);E=Ls[...,:N]-Ls[...,1:5].mean(-1,keepdims=True);V=np.clip(E,0,None).sum(-1)/np.clip(a['aif'][:N],0,None).sum() if 0 else np.clip(E.sum(-1),0,None)
ok=np.zeros_like(tis);ok[L.shape[0]//2:]=1;ref=tis&ok&(T<6);F=F*a['ref']/F[ref].mean();V=V*np.median(f(m['V'])[ref])/np.median(V[ref]);M=np.clip(V/np.maximum(F,.5)*60,0,25)
base=m['base'].astype('f4');zs=[q for q in range(k['tis'].shape[2]) if k['tis'][...,q].sum()*z[0]*z[1]>2500];z0,z1=zs[0],zs[-1]+1;sk=np.argwhere(base[...,z0:z1]>250);ox=(np.percentile(sk[:,0],[.2,99.8]).mean()+.5)*z[0]-SX/2;oy=(np.percentile(sk[:,1],[.2,99.8]).mean()+.5)*z[1]-SY/2
X,Y=np.meshgrid(np.arange(SX)+.5+ox,np.arange(SY)+.5+oy);Xs,Ys=(X/z[0])/2-.5,(Y/z[1])/2-.5
sm=lambda v:np.stack([nd.map_coordinates(v[...,q].astype('f4'),[Xs,Ys],order=1) for q in range(z0,z1)])
val=np.stack([nd.map_coordinates(((m['T']>0)&(m['F']>0))[...,q].astype('f4'),[X/z[0]-.5,Y/z[1]-.5],order=0) for q in range(z0,z1)])>.5
g=lambda v,q:np.where(val,u8(np.clip(sm(v)/q,0,1)*254+1),0).astype('uint8')
Image.fromarray(np.concatenate([sheet(g(v,q),8) for v,q in((F,80),(V,12),(M,25),(np.maximum(T,.1),20))])).save('out/u-maps.webp',lossless=True,method=6)
im=Image.open('out/u-cine.webp')
if im.size[0]==84*27:im.crop((0,0,84*18,im.size[1])).save('out/u-cine.webp',quality=90,method=6)
full=dict(t6=a['py']['t6'],core=a['py']['core']) if 'full' not in a else a['full']
a.update(T=18,secs=N,aif=a['aif'][:N],vof=a['vof'][:N],move=a['move'][:N],full=full,free=1,stop=N);json.dump(list(A.values()),open('ans3.json','w'));print(full,np.percentile(M[ref],[10,50,90]))
