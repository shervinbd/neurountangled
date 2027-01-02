import SimpleITK as I,numpy as np,sys
from PIL import Image
from scipy import ndimage as nd
from multiprocessing import Pool
def sheet(a,C=7):
    h,w=a[0].shape;R=-(-len(a)//C);o=np.zeros((R*h,C*w),a[0].dtype)
    for i,t in enumerate(a):o[i//C*h:i//C*h+h,i%C*w:i%C*w+w]=t
    return o
def run(q):
    i,n,rx,ry,rz,top=q;d=f's/{i:03d}/';F=I.ReadImage(d+'ncct.nii.gz',I.sitkFloat32);A=I.GetArrayFromImage(F);sp=F.GetSpacing()
    m=nd.binary_opening(A>-200,np.ones((1,9,9)));l,k=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,k+1)));z,y,x=np.where(m)
    zt=z.max();s=z>zt-int(90/sp[2]);cx,cy=(x[s].min()+x[s].max())/2,(y[s].min()+y[s].max())/2
    c=np.array(F.TransformContinuousIndexToPhysicalPoint((float(cx),float(cy),float(zt))));c[2]-=top
    def res(img,T,dz,nz,fill=-1000.):
        # grid in patient space, LPS: x to the left, y to the back; rotated about the center to level the head
        R=I.Euler3DTransform(tuple(c+[0,0,-55]),rx,ry,rz);X=I.CompositeTransform([T,R]) if T else R
        return I.Resample(img,(416,516,nz),X,I.sitkLinear,(c[0]-207.5*.45,c[1]-257.5*.45,c[2]-140),(.45,.45,dz),(1,0,0,0,1,0,0,0,1),fill)
    ct=I.GetArrayFromImage(res(F,None,1.,140));cta=I.GetArrayFromImage(res(I.ReadImage(d+'cta.nii.gz',I.sitkFloat32),I.ReadTransform(d+'cta.tfm'),1.,140))
    P=I.GetArrayFromImage(res(I.ReadImage(d+'lvo_mask.nii.gz',I.sitkFloat32),None,1.,140,0.))>.3
    a=[np.clip(np.round(ct[5*k:5*k+5].mean(0)+40),0,255).astype('uint8') for k in range(28)]
    Image.fromarray(sheet(a)).save(f'out/{n}-ct.webp',lossless=True,method=4)
    M=[np.clip(np.round(cta[max(0,int(round(2.5*k+1.25))-3):int(round(2.5*k+1.25))+3].max(0)),-100,923).astype('int32')+100 for k in range(56)]
    for h in(0,1):
        w=sheet(M[h*28:h*28+28]);Image.fromarray(np.stack([w&255,w>>8,w*0],-1).astype('uint8')).save(f'out/{n}-cta{h}.webp',lossless=True,exact=True,method=4)
    o=np.argwhere(P);print(n,ry,rz,'occ zyx',o.mean(0) if len(o) else None)
    win=lambda v,l,w:np.clip((v-(l-w/2))/w*255,0,255).astype('uint8')
    s=[win(a[k].astype(float)-40,38,80)[::2,::2] for k in range(28)];Image.fromarray(sheet(s)).save(f'out/{n}-p.png')
    s=[win(M[k].astype(float)-100,220,600)[::2,::2] for k in range(8,36)];Image.fromarray(sheet(s)).save(f'out/{n}-q.png')
    if len(o):
        z0,y0,x0=o.mean(0).astype(int);Image.fromarray(np.hstack([win(cta[z0-4:z0+5].max(0),220,600),np.kron(win(cta[:,:,x0-6:x0+7].max(2)[::-1],220,600),np.ones((2,1),'uint8'))[:516].repeat(1,1) if 0 else win(cta[z0+6:z0+14].max(0),220,600)])).save(f'out/{n}-o.png')
        S=win(cta[:,:,x0-7:x0+8].max(2)[::-1],220,600);C=win(cta[:,y0-10:y0+11].max(1)[::-1],220,600);Image.fromarray(np.hstack([S,C])).resize((932,310)).save(f'out/{n}-s.png')
if __name__=='__main__':
    A=eval(sys.argv[1])
    with Pool(2) as p:p.map(run,A)
