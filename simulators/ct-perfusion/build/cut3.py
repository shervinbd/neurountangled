# sheets for the "scan cut short" lesson: patient b, own maps at each stop. Rows: stops; first block relative flow, second Tmax, third mask (32 slow, 64 low flow)
import numpy as np,json,nibabel as nib
from scipy import ndimage as nd
from PIL import Image
import cut
from bake import SX,SY,u8
ST=[24,26,28,30,35,40,45,50,55];i='b';a=cut.A[i];s=a['src'];L=np.load(f'lo/{s}.npy').astype('f4')/4;Ls=nd.gaussian_filter(L,(1.3,1.3,.4,.8));k=np.load(f'lo/{s}_k.npz');m=np.load(f'lo/{s}_m.npz')
f=lambda m:m[:m.shape[0]//2*2,:m.shape[1]//2*2].reshape(m.shape[0]//2,2,m.shape[1]//2,2,-1).mean((1,3))>.5
tis,hy,br=f(k['tis']),f(k['hy']),f((m['T']>0)&(m['F']>0));z=np.array(nib.load(f'isles/raw_data/{s}/ses-01/{s}_ses-01_ctp.nii.gz').header.get_zooms()[:3]);vx=z.prod()*4/1000;side=np.zeros_like(tis);side[:L.shape[0]//2]=1
base=m['base'].astype('f4');zs=[q for q in range(k['tis'].shape[2]) if k['tis'][...,q].sum()*z[0]*z[1]>2500];z0,z1=zs[0],zs[-1]+1;sk=np.argwhere(base[...,z0:z1]>250);ox=(np.percentile(sk[:,0],[.2,99.8]).mean()+.5)*z[0]-SX/2;oy=(np.percentile(sk[:,1],[.2,99.8]).mean()+.5)*z[1]-SY/2
X,Y=np.meshgrid((np.arange(84)+.5)*2+ox,(np.arange(104)+.5)*2+oy);X=(X/z[0])/2-.5;Y=(Y/z[1])/2-.5
sm=lambda v,o=1:np.concatenate([nd.map_coordinates(v[...,q].astype('f4'),[X,Y],order=o) for q in range(z0,z1)],1)
def cl(m,ml):
    m=nd.binary_opening(m,np.ones((2,2,1)));l,_=nd.label(m,np.ones((3,3,3)));q=np.bincount(l.ravel())*vx;q[0]=0;return (q>ml)[l]
F_,T_,M_,V=[],[],[],[]
b=sm(br)>.5
for N in ST:
    F,T=cut.solve(i,N,Ls);ref=np.mean(F[tis&~side&(T<6)]);h=cl(tis&side&(T>6),3);c=cl(tis&side&(F/ref<.3),1);V.append([N,round(h.sum()*vx),round(c.sum()*vx)]);F_.append(np.where(b,u8(np.clip(sm(F/ref)/2,0,1)*254+1),0));T_.append(np.where(b,u8(np.clip(sm(T)/20,0,1)*254+1),0));M_.append((sm(h)>.5)*64+(sm(c)>.5)*128)
Image.fromarray(np.concatenate(F_+T_).astype('uint8')).save('out/b-cut.webp',quality=92,method=6);Image.fromarray(np.concatenate(M_).astype('uint8')).save('out/b-cutmask.webp',lossless=True,method=6)
A=json.load(open('ans3.json'))
for q in A:
    if q['id']=='b':q['cut']=V
json.dump(A,open('ans3.json','w'));print(V)
