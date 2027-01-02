import nibabel as nib,numpy as np,pickle
from scipy import ndimage as nd
from skimage.filters import sato,apply_hysteresis_threshold as hy
from skimage.morphology import skeletonize
from PIL import Image
n=nib.as_closest_canonical(nib.load('/root/v/dl/091.nii.gz'));a=np.asarray(n.dataobj,dtype=np.float32);z=np.array(n.header.get_zooms())
iso=.5;a=nd.zoom(a,z/iso,order=1);print(a.shape)
bg=nd.gaussian_filter(a,12);a=a/np.maximum(bg,np.percentile(bg,30));g=nd.gaussian_filter(a,.6)
v=sato(g,sigmas=[1,1.6,2.6],black_ridges=False);np.save('/root/v/g.npy',g.astype('f4'));np.save('/root/v/v.npy',v.astype('f4'))
print(np.percentile(g,[50,90,99,99.5,99.9]),np.percentile(v,[50,90,99,99.5,99.9]))
m=hy(v,np.percentile(v,98.3),np.percentile(v,99.6))|(g>np.percentile(g,99.7));m=nd.binary_closing(m,iterations=1)
l,k=nd.label(m,np.ones((3,3,3)));s=nd.sum(m,l,range(1,k+1));o=np.argsort(-s)[:12];print([(int(s[i]),[int(x) for x in nd.center_of_mass(l==i+1)]) for i in o])
keep=np.isin(l,[i+1 for i in np.where(s>500)[0]]);np.save('/root/v/m.npy',keep)
def pic(q):q=q.T[::-1,::-1];return Image.fromarray((np.clip(q/q.max(),0,1)*255).astype('u1'))
X=(v*keep);S=Image.new('L',(1500,900));w=0
for i,ax in enumerate([1,0,2]):
    p=pic(X.max(ax)**.5);S.paste(p.resize((int(p.width*1.4),int(p.height*1.4))),(w,0));w+=int(p.width*1.4)+8
S.save('/tmp/seg.png')
