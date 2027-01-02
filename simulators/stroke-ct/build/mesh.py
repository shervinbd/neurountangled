# Vessel surface from CTA minus plain CT, plus a faint brain outline. Files: header [nv,nt,nbv,nbt] uint32, then int16 xyz (mm*200), uint32 triangles.
import numpy as np,json,sys,SimpleITK as I,re,time
from scipy import ndimage as nd
from skimage.measure import marching_cubes
from multiprocessing import Pool
import fast_simplification as fs
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1)
def run(c):
    t0=time.time();p=c['p'];d=np.load(f'g/{p:03d}.npz');q=.6;ct=d['ct'].astype('float32')
    fr=lambda a,px,dz:(lambda m:(m.SetSpacing((px,px,dz)),m.SetOrigin((-416*.45/2+px/2,-516*.45/2-20+px/2,-62+dz/2)),m)[-1])(I.GetImageFromArray(a.astype('float32')))
    g=I.Image(312,387,250,I.sitkFloat32);g.SetSpacing((q,)*3);g.SetOrigin((-416*.45/2+q/2,-516*.45/2-20+q/2,-62+q/2))
    rs=lambda im,o=I.sitkLinear,T=I.Transform():I.GetArrayFromImage(I.Resample(im,g,T,o,-1000.))
    f=fr(d['cta'],.45,1.);A=rs(f,I.sitkBSpline if 0 else I.sitkLinear);C=rs(fr(ct,.45,1.));B=rs(fr(d['hull'],.9,1.))>.5
    z,y,x=np.meshgrid(-62+(np.arange(250)+.5)*q,-516*.45/2-20+(np.arange(387)+.5)*q,-416*.45/2+(np.arange(312)+.5)*q,indexing='ij',sparse=True)
    base=(np.abs(x)<30)&(y>-52)&(y<13)&(z<-12)&(z>-46);dB=nd.distance_transform_edt(~B)*q;di=nd.distance_transform_edt(B)*q;need=np.where((y>22)&(z<8),7.,np.where((y<-45)&(z<18),5.,2.4))+np.zeros_like(di);need=np.where((np.abs(x)<8)&((z>12)|(y<-45)),12.,need);need=np.where((np.abs(x)<9)&(y<-40)&(z>-22),99.,need);al=((di>need)&((z>-30)|(y<-20)))|base&(dB<40);bone=nd.binary_dilation(C>200,iterations=1)
    cow=rs(fr(d['cow_segmentation']>0,.9,1.),I.sitkNearestNeighbor)>.5;lev=float(np.percentile(A[cow&(C<120)],70));th=max(110,min(lev*.42,150));sub=A-np.clip(C,0,None)
    th=max(72 if lev<130 else 105,min(lev*.42,150));G=nd.gaussian_filter(A,.5);inb=base&(dB>.6);bd=nd.binary_dilation(C>260,np.ones((3,3,3)))
    m=np.where(inb,(G>max(th,(.95 if lev<130 else .62)*lev))&(sub>(.6 if lev<130 else .42)*lev)&~bd&(C>5)&(C<140),(G>th)&(sub>.36*lev)&(C<150)&~nd.binary_dilation(C>200))&al
    m=np.where(inb,nd.binary_opening(m,np.ones((2,2,2))),m);l,n=nd.label(m,np.ones((3,3,3)));b=np.bincount(l.ravel(),minlength=n+1);bi=np.bincount(l[inb&m],minlength=n+1);hit=np.zeros(n+1,bool);hit[np.unique(l[cow&m])]=True;keep=((b>(420 if lev<130 else 200))&(bi<b*.5))|(hit&(b>40));cy=nd.mean(np.broadcast_to(y,m.shape),l,np.arange(n+1));cx=np.abs(nd.mean(np.broadcast_to(x,m.shape),l,np.arange(n+1)));keep&=hit|((cy>-58)&(cx>12)&(lev>130));keep[0]=False;K=keep[l]
    F=np.where(nd.binary_dilation(K)&al,G,0);F=np.where(K,np.maximum(F,th*1.05),np.minimum(F,th*.98))
    F=nd.gaussian_filter(F,.45);v,t,_,_=marching_cubes(F,th*.72);t=t.astype('int64');n0=len(t);T=95000
    if n0>T:v,t=fs.simplify(v.astype('float32'),t,target_count=T)
    P=np.stack([v[:,2]*q-416*.45/2+q/2,v[:,1]*q-516*.45/2-20+q/2,v[:,0]*q-62+q/2],-1)
    H=nd.gaussian_filter(nd.binary_closing(np.pad(B[::4,::4,::4],6),iterations=4)[6:-6,6:-6,6:-6].astype('float32'),1.2);H=np.pad(H,2);hv,ht,_,_=marching_cubes(H,.5);hv,ht=fs.simplify(hv.astype('float32'),ht.astype('int64'),target_count=5000);hv=(hv-2)*4*q;HP=np.stack([hv[:,2]-416*.45/2,hv[:,1]-516*.45/2-20,hv[:,0]-62],-1)
    with open(f"out/{c['id']}-vessels.bin",'wb') as o:
        o.write(np.array([len(P),len(t),len(HP),len(ht)],'uint32').tobytes())
        for a in(P,HP):o.write(np.round(a*200).clip(-32767,32767).astype('int16').tobytes() if 0 else np.round(a*200).astype('int16').tobytes())
        if (len(P)+len(HP))*6%4:o.write(b'\0\0')
        o.write(t.astype('uint32').tobytes());o.write(ht.astype('uint32').tobytes())
    import base64;open(f"out/{c['id']}-vessels.txt",'wb').write(base64.b64encode(open(f"out/{c['id']}-vessels.bin",'rb').read()))
    M=[K[:, :, ::-1].any(1)[::-1],K[:,:,::1].any(2)[::-1]];from PIL import Image;D=lambda ax,r=0:np.where(K.any(ax),255-150*K.argmax(ax)/K.shape[ax],0)
    fr_=np.where(K[:,::-1].any(1),255-170*K[:,::-1].argmax(1)/K.shape[1],0)[::-1,::-1];top=np.where(K[::-1].any(0),255-170*K[::-1].argmax(0)/K.shape[0],0)[::-1,::-1];h=max(len(fr_),len(top));P2=lambda q:np.pad(q,((0,h-len(q)),(0,0)));Image.fromarray(np.hstack([P2(fr_),P2(top)]).astype('uint8')).save(f"out/{c['id']}-m.png")
    np.savez(f"out/{c['id']}-m.npz",P=P,t=t);return c['id'],'level',round(lev),'th',round(th),n0,len(P),len(t),round(time.time()-t0)
if __name__=='__main__':
    with Pool(2) as p:
        for r in p.imap_unordered(run,json.load(open('cases.json'))):print(r,flush=True)
