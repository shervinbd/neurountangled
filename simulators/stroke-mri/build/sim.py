import numpy as np,sys
from scipy import ndimage as N
from PIL import Image
def up(v):return N.zoom(v,(1,2,2),order=1)
sg=lambda x:1/(1+np.exp(-np.clip(x,-30,30)))
def tissue(b):
    t,a,T1=b['t'],b['a'],b['t1'];na=np.median(a[(t>.6)&(t<1.6)&(a>0)]);a=a/na*780
    m=t>.45
    for z in range(len(m)):
        q=N.binary_opening(m[z],iterations=3);l,k=N.label(q);q=l==(np.argmax(np.bincount(l.ravel())[1:])+1) if k else q;m[z]=N.binary_fill_holes(N.binary_closing(q,iterations=4))
    M=up(m.astype(np.float32))>.5;x=np.where(M&(T1<np.percentile(T1[M],98.5)),T1,0)[:,::4,::4]
    W=np.stack([N.gaussian_filter(N.percentile_filter(s,88,size=28),7) for s in x]);W=N.zoom(W,(1,4,4),order=1);p=np.where(W>0,T1/np.maximum(W,1),0)
    return a,M,p
def noise(sh,s,seed):
    r=np.random.default_rng(seed).standard_normal(sh);r=N.gaussian_filter(r,s);return r/r.std()
def el(z,y,x,Z,cz,cy,cx,rz,ry,rx,rot=0):
    c,s=np.cos(rot),np.sin(rot);dx,dy=x-cx,y-cy;u=(dx*c+dy*s)/rx;v=(-dx*s+dy*c)/ry;return sg((1-np.sqrt(u*u+v*v+((z-cz)/rz)**2))*6)
def run(kind,n):
    b=np.load(f's/{n}/b.npz');a,M,p=tissue(b);t,f=b['t'],b['f'];Z=len(t);z,y,x=np.ogrid[:Z,:516,:416];y=y/2.;x=x/2.
    WM=sg((p-.86)/.025)*M;GM=sg((p-.60)/.03)*sg((.88-p)/.02)*M;csf=sg((.55-p)/.04)
    if kind=='pres':
        d=np.stack([N.distance_transform_edt(~((GM[k]>.5)&N.binary_opening(GM[k]>.5))) for k in range(Z)])*.45
        nz=noise((Z,516,416),(.9,15,15),5);sym=.62*(nz+nz[:,:,::-1])/1.4142+.45*nz
        post=sg((y-166+4.5*np.maximum(z-15,0))/6)*sg((z-9.3)*2)*sg((21.5-z)*2)
        front=.9*sg((86-y)/6)*sg((z-17.3)*3)*sg((21.4-z)*3)*sg((40-np.abs(x-104))/4)
        w=np.clip(post*sg((sym+.45)/.16)+front*sg((sym-.75)/.2),0,1)*np.clip(WM*sg((15-d)/2)+.55*GM,0,1);w=N.gaussian_filter(w,(.25,2.2,2.2));t2,da,sp=1.35,680.,None
        foc=el(z,y,x,Z,16.2,170,143,1.3,9,9)*np.clip(GM+.3*WM,0,1);foc=N.gaussian_filter(foc,(0,2.5,2.5));
    elif kind=='seizure':
        nz=noise((Z,516,416),(1.,22,22),8)
        reg=sg((x-107)/1.5)*sg((y-128-3.2*np.maximum(z-15,0)+7*nz)/5)*sg((z-9.5)*3)*sg((19.6-z)*2)
        w=reg*GM*(.72+.28*sg(nz/.4));w=np.maximum(w,.0)
        pul=el(z,y,x,Z,13.6,147,116.5,1.2,7,7.5)*sg((p-.7)/.04)*M;hip=(el(z,y,x,Z,10.3,136,128,1.1,13,6,-.25)+el(z,y,x,Z,11.6,152,128,.9,10,5,-.35))*sg((.97-p)/.02)*sg((p-.55)/.03)*M
        w=np.clip(w+.85*pul+.9*np.clip(hip,0,1),0,1);w=N.gaussian_filter(w,(.2,1.6,1.6));t2,da,foc=.42,-210.,None
    else:
        nz=noise((Z,516,416),(.8,9,9),3);w=0;mid=103.5
        w=w+1.25*el(z,y,x,Z,14.2,160,mid,1.2,9,21)*sg((z-13)*4)
        for s in(-1,1):
            L=lambda cz,cy,cx,rz,ry,rx,r:el(z,y,x,Z,cz,cy,mid+s*cx,rz,ry,rx,-s*r)
            w=w+L(17,125,28,1.6,19,5.5,.05)+L(15.3,121,27,.95,17,4.5,.12)+L(13.9,126,21,.95,13,3.4,.35)+L(12.7,127,19,.8,10,3.4,.35)+.8*L(11.3,124,12,.9,5,4,.6)
        w=np.clip(w,0,1)*WM**.5*(.85+.15*np.tanh(nz));w=N.gaussian_filter(w,(.2,2,2));t2,da,foc=.10,-400.,None
    w=np.clip(w,0,1)*(1-csf);wl=w[:,::2,::2]*.5+N.uniform_filter(w,(1,2,2))[:,::2,::2]*.5
    D=da*wl;A=a+D
    tf=1+t2*w;S=t*(1+t2*wl)*np.exp(-D/1000)
    if foc is not None:
        fl=foc[:,::2,::2];A-=(D+230)*fl;S=S*np.exp((D+230)/1000*fl)
    F=f*tf
    mask=wl>.35
    np.savez(f's/{n}/sim.npz',t=S.astype(np.float32),a=A.astype(np.float32),f=F.astype(np.float32),ac=mask,ch=np.zeros_like(mask))
    print(kind,n,mask.sum()*.81*6/1000,'mL adc',np.median(A[mask]),'dwi',np.median(S[mask]),'fl',np.median(F[:,::2,::2][mask]))
    G=lambda v,h:(np.clip(v/h,0,1)*255).astype(np.uint8);zs=[k for k in range(9,22)][:12];R=[]
    for v,h in((S,2.8),(A,2000),(F[:,::2,::2],2.4)):R.append(np.hstack([G(v[k],h)[20:240,14:194] for k in zs]))
    im=np.vstack([R[0][:,:1080],R[1][:,:1080],R[2][:,:1080],R[0][:,1080:],R[1][:,1080:],R[2][:,1080:]]);Image.fromarray(im).resize((1620,1980)).save(f'sim_{kind}.jpg',quality=85)
if __name__=='__main__':
    for q in sys.argv[1:]:run(*q.split(':'))
