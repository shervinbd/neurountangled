# careful per-case hematoma segmentation: connected blood-density region in the closed edema neighborhood, holes and gray pockets filled
import sys,numpy as np,nibabel as nib
from seg import R
from scipy import ndimage as nd
from skimage.morphology import disk,convex_hull_image
from PIL import Image,ImageDraw
def load(n):
    I=nib.load(R+f'set/{n}.nii.gz');a=np.asarray(I.dataobj,'float32');l=np.asarray(nib.load(R+f'label/{n}.nii.gz').dataobj)>.5
    if nib.aff2axcodes(I.affine)[1]=='A':a=a[:,::-1];l=l[:,::-1]
    return a,l,[float(x) for x in I.header.get_zooms()]
def run(n,thr=48,close=4,pad=4):
    a,l,z=load(n);s=nd.gaussian_filter(a,(1.6,1.6,0));bone=nd.binary_dilation(a>180,iterations=5)
    R0=np.zeros(l.shape,bool)
    for k in range(l.shape[2]):
        if l[:,:,k].sum()>30:R0[:,:,k]=nd.binary_dilation(convex_hull_image(l[:,:,k]),iterations=pad)
    m=(s>thr)&(s<115)&R0&~bone
    m=nd.binary_opening(m,disk(2)[:,:,None]);c,k=nd.label(m,np.ones((3,3,3)));q=np.bincount(c.ravel());q[0]=0
    h=np.isin(c,np.flatnonzero(q>max(40,.004*q.max())))
    for i in range(h.shape[2]):
        h[:,:,i]=nd.binary_fill_holes(nd.binary_closing(np.pad(h[:,:,i],12),disk(close))[12:-12,12:-12])
    return a,l,z,h
def mont(n,h,a,z,out,ks=None,W=(45,80)):
    ks=ks or [k for k in range(h.shape[2]) if h[:,:,k].any()];ks=list(range(max(0,ks[0]-1),min(a.shape[2],ks[-1]+2)));S=330;C=6
    o=Image.new('RGB',(C*S,-(-len(ks)//C)*S))
    for i,k in enumerate(ks):
        q=(np.clip((nd.gaussian_filter(a[:,:,k],.7)-W[0]+W[1]/2)/W[1],0,1)*255).astype('uint8').T;q=np.stack([q]*3,-1);e=h[:,:,k].T;q[e&~nd.binary_erosion(e)]=[255,60,60]
        t=Image.fromarray(q).crop((91,91,421,421)).resize((S,S));ImageDraw.Draw(t).text((3,3),f'{n} z{k} {h[:,:,k].sum()*z[0]*z[1]/100:.1f}cm2',fill='yellow');o.paste(t,(i%C*S,i//C*S))
    o.save(out,quality=86)
if __name__=='__main__':
    for n in sys.argv[1:]:
        a,l,z,h=run(n);mont(n,h,a,z,f's_{n}.jpg');np.savez_compressed(f'seg/f{n}.npz',h=h);print(n,a.shape,[round(x,2) for x in z],round(h.sum()*np.prod(z)/1000,1),[int(h[:,:,k].sum()*z[0]*z[1]) for k in range(h.shape[2])])
