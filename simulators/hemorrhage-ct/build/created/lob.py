"""Real lobar bleeds from Seg-CQ500: thin CT averaged to 5 mm slices, expert mask averaged the same way."""
import sys,numpy as np,nibabel as nib,scipy.ndimage as nd
from PIL import Image,ImageDraw
D='/home/user/w/dl/cq/Seg-CQ500/data/volumes/CQ500-CT-'
def load(n):
    g=lambda f:nib.as_closest_canonical(nib.load(D+n+f));i=g('/CT.nii');a=np.asarray(i.dataobj).astype('float32').transpose(2,1,0)[:,::-1,::-1];h=(np.asarray(g('/ICH_mask.nii.gz').dataobj)>0).transpose(2,1,0)[:,::-1,::-1];z=[float(x) for x in i.header.get_zooms()]
    k=max(1,round(5/z[2]));m=len(a)//k;av=lambda v:v[:m*k].reshape(m,k,*v.shape[1:]).mean(1);return av(a),av(h.astype('float32'))>=.5,(z[0],k*z[2]),h.sum()*np.prod(z)/1000
if __name__=='__main__':
    for n in sys.argv[1:]:
        a,h,z,v=load(n);q=[i for i in range(len(a)) if h[i].any()];q=list(range(max(0,q[0]-1),min(len(a),q[-1]+2)));S=330;T=Image.new('RGB',(6*S,-(-len(q)//6)*S))
        for j,i in enumerate(q):
            u=(np.clip(a[i]/80,0,1)*255).astype('uint8');u=np.stack([u]*3,-1);e=h[i];u[e&~nd.binary_erosion(e)]=[255,60,60];t=Image.fromarray(u).crop((66,66,446,446)).resize((S,S));ImageDraw.Draw(t).text((3,3),f'{n} {i} {h[i].sum()*z[0]**2/100:.1f}cm2',fill='yellow');T.paste(t,(j%6*S,j//6*S))
        T.save(f'lob/{n}.jpg');print(n,a.shape,z,round(v,1),round(h.sum()*z[0]**2*z[1]/1000,1))
