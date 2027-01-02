# cortical veins: contrast-filled voxels inside the skull that join a labelled sinus and are not labelled arteries
import nibabel as nib,numpy as np,glob,sys
from scipy import ndimage as nd
from skimage import measure
from PIL import Image
R=glob.glob('/tmp/tbx/Top*')[0]
def load(i,sp):
    im=nib.load(f'{R}/imagesTr_topbrain/topcow_ct_{i}_0000.nii.gz');z=im.header.get_zooms();a=np.asarray(im.dataobj).astype('float32');l=np.asarray(nib.load(f'{R}/labelsTr_TB56/topcow_ct_{i}.nii.gz').dataobj).astype('uint8')
    f=[q/sp for q in z];return nd.zoom(nd.gaussian_filter(a,[max(0,.42*(1/q-1)) if q<1 else 0 for q in f]),f,order=1),nd.zoom(l,f,order=0)
def icv(a,sp):
    b=a>260;b=nd.binary_closing(np.pad(b,8),iterations=int(3/sp))[8:-8,8:-8,8:-8]
    s=(a>-10)&(a<200)&~nd.binary_dilation(b,iterations=1);s=nd.binary_erosion(s,iterations=int(4/sp));L,n=nd.label(s)
    c=np.array(a.shape)//2;box=L[c[0]-15:c[0]+15,c[1]-15:c[1]+15,c[2]-5:c[2]+25];k=np.bincount(box[box>0]).argmax();m=L==k
    m=nd.binary_dilation(m,iterations=int(4/sp)+1)&~b;return nd.binary_fill_holes(nd.binary_closing(m,iterations=3)&~b)
if __name__=='__main__':
    for i in sys.argv[1].split(','):
        sp=.6;a,l=load(i,sp);m=icv(a,sp);print(i,a.shape,'icv ml',m.sum()*sp**3/1000)
        art=nd.binary_dilation((l>0)&(l<37),iterations=2);v=(l>=37)&(l<=48)
        g=nd.gaussian_filter(a,.6);T=float(np.median(a[l==43]))*.5+20;print('thr',T)
        c=(g>T)&nd.binary_dilation(m,iterations=2)&~art&(a<450);L,n=nd.label(c|v,np.ones((3,3,3)));ids=np.unique(L[v]);ids=ids[ids>0];q=np.isin(L,ids)&~v
        b=nd.binary_dilation(a>450,iterations=1);q&=~b
        L,n=nd.label(q,np.ones((3,3,3)));sz=np.bincount(L.ravel());sz[0]=0;q=(sz>60)[L];print('cortical ml',q.sum()*sp**3/1000,(sz>60).sum())
        np.savez_compressed(f'/tmp/w{i}.npz',a=a.astype('int16'),l=l,m=m,q=q)
        P=[]
        for ax in(0,1,2):
            p=lambda k:k.max(ax).T[::-1] if ax<2 else k.max(ax).T
            P.append(np.stack([p(v)*230,p(q)*200,p((l>0)&(l<37))*200],-1).astype('uint8'))
        P.append(np.repeat((m[m.shape[0]//2].T[::-1]*90)[...,None],3,2).astype('uint8'))
        H=max(p.shape[0] for p in P);Image.fromarray(np.hstack([np.pad(p,((0,H-p.shape[0]),(0,4),(0,0))) for p in P])).save(f'/tmp/c{i}.png')
