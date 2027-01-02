import SimpleITK as I,numpy as np,json
from PIL import Image
from scipy import ndimage as nd
from bake import sheet,slab,u8,keep,S0,Z0,NS
def frame(px,dz):
    im=I.Image(int(round(416*.45/px)),int(round(516*.45/px)),int(round(150/dz)),I.sitkFloat32);im.SetSpacing((px,px,dz));im.SetDirection((-1,0,0,0,-1,0,0,0,1));im.SetOrigin((416*.45/2-px/2,516*.45/2+20-px/2,Z0+dz/2));return im
E=I.ReadTransform('E.tfm');R='s/038/';f=frame(.45,1.);h=frame(.9,1.)
rs=lambda n,g,X,m=I.sitkLinear,b=0.:I.GetArrayFromImage(I.Resample(I.ReadImage(R+n+'.nii.gz',I.sitkFloat32),g,X,m,b))
ct=rs('ncct',f,E,b=-1000.);X=I.CompositeTransform([I.ReadTransform(R+'cta.tfm'),E]);cta=rs('cta',f,X,b=-1000.)
keep(sheet(u8(slab(ct)+40)),'out/ct.webp')
M=[cta[max(0,int(round(S0-Z0+2.5*k+1.25))-3):int(round(S0-Z0+2.5*k+1.25))+3].max(0) for k in range(56)]
for q in(0,1):
    w=sheet(np.clip(np.round(np.stack(M[q*28:q*28+28]))+100,0,1023).astype('uint16'));keep(np.stack([w&255,w>>8,w*0],-1).astype('uint8'),f'out/cta{q}.webp')
# occlusion centre in the frame
a=I.ReadImage(R+'lvo_mask.nii.gz');A=I.GetArrayFromImage(a);l,k=nd.label(A>0,np.ones((3,3,3)));occ=[]
for q in range(1,k+1):
    c=nd.center_of_mass(l==q)[::-1];p=E.GetInverse().TransformPoint(a.TransformContinuousIndexToPhysicalPoint([float(x) for x in c]));occ.append([round(-p[0],1),round(-p[1],1),round(p[2],1)])
print('occ',occ)
# perfusion
H=ct.reshape(150,258,2,208,2).mean((2,4));T,F,V,MT=[np.nan_to_num(rs(n,h,E)) for n in('tmax','cbf','cbv','mtt')]
print([round(float(np.percentile(q,99)),1) for q in(T,F,V,MT)])
sm=nd.gaussian_filter(H,(1,1.3,1.3))
ring=nd.binary_closing(H>200,np.ones((1,5,5)));hull=np.stack([nd.binary_fill_holes(r)&~r for r in ring]);hull=nd.binary_opening(hull,np.ones((1,5,5)));hull&=(H>-5)&(H<95)|nd.binary_closing((H>-5)&(H<95),np.ones((1,5,5)))
l,k=nd.label(hull);hull=l==np.bincount(l[l>0]).argmax()
val=(T>0)&(MT>0);hol=nd.binary_dilation((sm<14)&(sm>-20),iterations=2);tis=hull&val&(sm>17)&(sm<60)&~hol&nd.binary_erosion(hull,np.ones((1,3,3)),iterations=2);tis&=V<np.percentile(V[tis],97)
L=np.broadcast_to(np.arange(208)[None,None]<104,T.shape);S,O=L,~L;vx=.81/1000;ref=float(F[tis&O&(T<6)].mean());rc=F/ref
def cl(m,ml=1.5):
    m=nd.binary_opening(m,np.ones((1,3,3)));l,n=nd.label(m,np.ones((3,3,3)));b=np.bincount(l.ravel())*vx;b[0]=0;return (b>ml)[l]
sT=nd.gaussian_filter(T,.8);hy=cl(tis&S&(sT>6));hy=nd.binary_closing(hy,np.ones((3,3,3)))&tis&S;sF=nd.gaussian_filter(rc,.7);co=cl(hy&(sF<.3),.5);vol=lambda m:round(float(m.sum()*vx),1)
print('core',vol(co),'t6',vol(hy),'t10',vol(hy&(sT>10)),'cbf38',vol(hy&(sF<.38)),'other side t6',vol(cl(tis&O&(sT>6))))
k5=[S0-Z0+5*k+2 for k in range(NS)];P=lambda v:np.stack([v[k-2:k+3].mean(0) for k in k5]);show=np.stack([val[k] for k in k5])&nd.binary_dilation(hull[k5],np.ones((1,3,3)),iterations=2);q=lambda v,m:sheet((np.clip(P(v)/m,0,1)*254+1).astype('uint8')*show)
code=np.where(co,200,np.where(hy,100,0))[k5].astype('uint8')
Image.fromarray(np.stack([q(F,80),q(V,12),q(T,20)],-1)).save('out/pa.webp',lossless=True,method=4);Image.fromarray(np.stack([q(MT,25),sheet(code),sheet((show*255).astype('uint8'))],-1)).save('out/pb.webp',lossless=True,method=4)
# previews
def pv(v,lo,hi,n,ks):Image.fromarray(np.hstack([np.clip((v[k][::-1,::-1]-lo)/(hi-lo)*255,0,255).astype('uint8') for k in ks])).save(n)
s=slab(ct);pv(s,10,70,'p-ct.png',[8,10,11,12]);pv(s,18,54,'p-ct2.png',[11,12,13,15]);i0=int(round((occ[0][2]+50.75)/2.5));pv(np.stack(M),0,450,'p-cta.png',[i0-1,i0,i0+1,i0+4]);print('cta slice',i0,'px',416-(occ[0][0]+93.6)/.45,516-(occ[0][1]+136.1)/.45);pv(P(T),0,16,'p-t.png',[10,12,14,16,18])
