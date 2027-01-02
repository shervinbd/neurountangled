import nibabel as nib,glob,os,numpy as np,pickle
from scipy import ndimage as nd
from skimage.morphology import convex_hull_image
from multiprocessing import Pool
from PIL import Image,ImageDraw
R='dl/phe/PHE-SICH-CT-IDS/SubdatasetA_NIFIT/NIFIT/'
def seg(n):
    I=nib.load(R+f'set/{n}.nii.gz');a=np.asarray(I.dataobj,'float32');l=np.asarray(nib.load(R+f'label/{n}.nii.gz').dataobj)>.5;z=I.header.get_zooms();ax=''.join(nib.aff2axcodes(I.affine))
    if a.shape!=l.shape:return n,None,(a.shape,l.shape)
    s=nd.gaussian_filter(a,(1.3,1.3,0));hull=np.zeros(l.shape,bool)
    for k in range(l.shape[2]):
        if l[:,:,k].sum()>30:hull[:,:,k]=nd.binary_dilation(convex_hull_image(l[:,:,k]),iterations=2)
    m=(s>46)&(s<110)&hull&~l;b=nd.binary_dilation(a>200,iterations=2);m&=~b
    m=nd.binary_opening(m,np.ones((3,3,1)));c,k=nd.label(m,np.ones((3,3,3)));
    if k==0:return n,None,'none'
    q=np.bincount(c.ravel());q[0]=0;h=np.isin(c,np.flatnonzero(q>max(60,.02*q.max())));h=np.stack([nd.binary_fill_holes(h[:,:,i]) for i in range(h.shape[2])],-1)
    v=float(h.sum()*np.prod(z)/1000);np.savez_compressed(f'seg/{n}.npz',h=h,l=l)
    return n,v,(a.shape,[round(float(x),2) for x in z],ax,round(float(l.sum()*np.prod(z)/1000),1),round(float(a[h].mean()),1),round(float(s[h].std()),1))
def tile(n,k=None,w=(40,80),sz=230,out=True):
    I=nib.load(R+f'set/{n}.nii.gz');a=np.asarray(I.dataobj,'float32');d=np.load(f'seg/{n}.npz');h=d['h'];k=h.sum((0,1)).argmax() if k is None else k
    q=nd.gaussian_filter(a[:,:,k],.5).T;q=(np.clip((q-w[0]+w[1]/2)/w[1],0,1)*255).astype('uint8');q=np.stack([q]*3,-1)
    if out:e=h[:,:,k].T;q[e&~nd.binary_erosion(e)]=[255,60,60]
    return Image.fromarray(q).resize((sz,sz))
if __name__=='__main__':
    os.makedirs('seg',exist_ok=True);ns=sorted(os.path.basename(f)[:4] for f in glob.glob(R+'set/*.gz'))
    with Pool(4) as p:r=p.map(seg,ns)
    pickle.dump(r,open('seg.pkl','wb'))
    for x in r:print(*x)
    g=[x for x in r if x[1]];g.sort(key=lambda x:x[1])
    for pg in range(0,len(g),40):
        o=Image.new('RGB',(8*230,5*230))
        for i,x in enumerate(g[pg:pg+40]):
            t=tile(x[0],w=(50,70),out=False);ImageDraw.Draw(t).text((3,3),f'{x[0]} {x[1]:.0f}mL',fill='yellow');o.paste(t,(i%8*230,i//8*230))
        o.save(f'g{pg//40}.jpg',quality=88)
