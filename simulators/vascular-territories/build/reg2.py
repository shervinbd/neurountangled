import sys,json,numpy as np,ants,nibabel as nib,nilearn,os,base64,shutil
from PIL import Image
Z=np.load('real.npz');o=Z['o'];sp=float(Z['sp']);A=np.diag([sp,sp,sp,1.]);A[:3,3]=o
def sv(a,f,A=A):nib.save(nib.Nifti1Image(a.astype('float32'),A),f);return ants.image_read(f)
# array order z,y,x -> x,y,z
brain=(Z['t1'].astype('float32')*Z['M']).transpose(2,1,0);T=sv(brain,'t1b.nii.gz')
p=os.path.dirname(nilearn.__file__)+'/datasets/data/mni_icbm152_';g=nib.load(p+'gm_tal_nlin_sym_09a_converted.nii.gz');w=nib.load(p+'wm_tal_nlin_sym_09a_converted.nii.gz');t=nib.load(p+'t1_tal_nlin_sym_09a_converted.nii.gz')
print(t.shape,t.affine)
G,W,K=[np.asarray(i.dataobj).astype(float).squeeze() for i in(g,w,t)];print(G.max(),K.max())
from scipy import ndimage as nd
m=(K/K.max()>.0)&(nd.binary_fill_holes(nd.binary_closing((G+W)/max(G.max(),W.max())>.2,iterations=3)))
F=sv(K*m,'mni.nii.gz',t.affine)
T2=ants.resample_image(T,(1.5,1.5,1.5),False,0);F2=ants.resample_image(F,(1.5,1.5,1.5),False,0);r=ants.registration(T2,F2,'SyNRA',reg_iterations=(100,70,40),random_seed=1)
for k in('fwdtransforms','invtransforms'):
    for i,f in enumerate(r[k]):shutil.copy(f,f'{k[:3]}{i}'+('.mat' if f.endswith('.mat') else '.nii.gz'))
at=nib.load('../atlas/Atlas_182/ArterialAtlas.nii');a=np.asarray(at.dataobj).squeeze();a=a[::-1].copy() # to +x
AA=np.eye(4);AA[:3,3]=[90-181,-126,-72];L=sv(a,'atl.nii.gz',AA)
out=ants.apply_transforms(T,L,r['fwdtransforms'],interpolator='genericLabel').numpy().astype('uint8')
wm=ants.apply_transforms(T,F,r['fwdtransforms']).numpy();np.savez_compressed('warp.npz',atl=out,mni=wm)
print(ants.image_mutual_information(T,ants.from_numpy(wm,origin=T.origin,spacing=T.spacing,direction=T.direction)))
import colorsys
C=np.array([[0,0,0]]+[[int(255*c) for c in colorsys.hsv_to_rgb((i//2*.29)%1,.8,.6+.4*(i%2))] for i in range(32)],'uint8')
def pan(mm,ax=2):
    i=int((mm-o[ax])/sp);s=[slice(None)]*3;s[ax]=i;s=tuple(s);b=brain[s].T[::-1];l=out[s].T[::-1];q=np.stack([np.clip(b,0,255)]*3,-1);c=C[l];return np.where(l[...,None]>0,q*.55+c*.45,q).astype('uint8'),np.stack([np.clip(wm[s].T[::-1]/wm.max()*255,0,255)]*3,-1).astype('uint8')
r1=[pan(z) for z in(-45,-30,-15,0,10,25,45)];Image.fromarray(np.vstack([np.hstack([a for a,_ in r1]),np.hstack([b for _,b in r1])])).save('w1.png')
r2=[pan(z,1) for z in(-80,-55,-25,-15,0,20)]+[];Image.fromarray(np.vstack([np.hstack([a for a,_ in r2]),np.hstack([b for _,b in r2])])).save('w2.png')
