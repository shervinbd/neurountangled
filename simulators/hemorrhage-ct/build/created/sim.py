"""Adds one bleeding cause to a real plain CT and CTA, and computes a matching venous phase.
Points are (x, y, z) in mm: x to the patient's left, y to the back, both from the middle of the head; z up from the bottom of the block."""
import numpy as np,sys,json,os,time
from scipy import ndimage as nd
from scipy.interpolate import splprep,splev
from PIL import Image
sys.path.insert(0,'/home/user/w/hs2')
N=440;NZ=140;PX=.45;Z0=8;DZ=3;NS=44;OUT='sim/'
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
f32=lambda a:np.asarray(a,'float32')
def G(a,mm):return nd.gaussian_filter(f32(a),(mm/1.,mm/PX,mm/PX),truncate=3)
def G2(a,mm):return nd.gaussian_filter(f32(a),(mm/1.,mm/.9,mm/.9),truncate=3)
def U(a):  # half-resolution weight to full resolution
    return np.clip(nd.zoom(f32(a),(1,2,2),order=1,grid_mode=True,mode='nearest'),0,1)
edt=lambda m:f32(nd.distance_transform_edt(m,sampling=(1,.9,.9)))
zz,yy,xx=np.meshgrid(np.arange(NZ)+.5,(np.arange(N//2)-N/4+.5)*.9,(np.arange(N//2)-N/4+.5)*.9,indexing='ij',sparse=True);zz,yy,xx=f32(zz),f32(yy),f32(xx)
class Head:
    def __init__(s,i,seed,flip=False):
        b=np.load(f'g/b{i:03d}.npz');q=slice(20,460);h=slice(10,230);o=(slice(None),slice(None),slice(None,None,-1)) if flip else (slice(None),)*3
        s.ct,s.cta,s.cow=[b[k][:,q,q][o].astype('float32') for k in('ct','cta','cow')];s.h,s.sin,s.deep,s.ve=[b[k][:,h,h][o] for k in('h','sin','deep','ve')];s.r=np.random.default_rng(seed)
        c2=s.half(s.ct);s.bone=c2>180;m=s.h&(c2>18)&(c2<48);a=31-float(np.median(c2[m]));s.ct+=a*np.clip((250-s.ct)/150,0,1)*(s.ct>-60);d=40-float(np.median(s.half(s.cta)[m]));s.cta+=d*np.clip((600-s.cta)/200,0,1)*(s.cta>-60)
        e=nd.binary_erosion(m,iterations=3);E=np.repeat(np.repeat(e,2,1),2,2);s.sd=[1.3*float(np.median(abs((v-G(v,1.1))[E]))) for v in(s.ct,s.cta)];s.noi=[]
        for d_ in s.sd:n=nd.gaussian_filter(f32(s.r.standard_normal((NZ,N,N))),(.8,.9,.9));s.noi.append(n*d_/n.std())
        s.H=np.zeros((NZ,N//2,N//2),'float32');s.E=s.H.copy();s.info={};s.C=[];s.art=[];s.vein=[];s.marks={};s.clot=None
    half=staticmethod(lambda a:a.reshape(NZ,N//2,2,N//2,2).mean((2,4)))
    def noise(s,mm):n=nd.gaussian_filter(f32(s.r.standard_normal((NZ//2,110,110))),(mm/2,mm/1.8,mm/1.8));n/=n.std();return nd.zoom(n,2,order=1)
    def ell(s,c,r,ang=0):
        a=np.deg2rad(ang);x,y=xx-c[0],yy-c[1];u,v=x*np.cos(a)+y*np.sin(a),-x*np.sin(a)+y*np.cos(a);return np.sqrt((u/r[0])**2+(v/r[1])**2+((zz-c[2])/r[2])**2)
    def push(s,c,r,f=.5,ang=0,fall=1.6):
        """Swelling: tissue outside the ellipsoid moves away from it, less so near the skull. Gives midline shift and narrow sulci."""
        e=np.maximum(s.ell(c,r,ang),.02);k=np.where(e>1,(np.maximum(1-f/e**3,.02))**(1/3),(1-f)**(1/3))-1;k=k*np.exp(-np.maximum(e-1,0)/fall)*sm(edt(~s.bone&s.h),0,14)
        D=[U_(k*(g-q)/w) for g,q,w in((zz,c[2],1.),(yy,c[1],PX),(xx,c[0],PX))]
        m=np.maximum.reduce([abs(d) for d in D])>.04;b=nd.find_objects(m.astype("int32"))[0];g=np.ogrid[b];P=[np.asarray(q,'float32')+d[b] for q,d in zip(g,D)]
        for n in('ct','cta'):
            v=getattr(s,n);w=nd.map_coordinates(v,P,order=1,mode='nearest');hf=(nd.map_coordinates(s.noi[n=='cta'],P,order=0));o=v[b];keep=np.clip(np.maximum.reduce([abs(d[b]) for d in D])*2,0,1);w=w+.55*hf*(w>-30)*(w<120);v[b]=np.where(o>220 if n=='ct' else (nd.zoom(f32(s.bone),(1,2,2),order=0)[b]>0),o,o*(1-keep)+w*keep)
        P2=[p[:,::2,::2] for p in P];P2=[P2[0],P2[1]/2,P2[2]/2];b2=(b[0],slice(b[1].start//2,b[1].start//2+P2[0].shape[1]),slice(b[2].start//2,b[2].start//2+P2[0].shape[2]))
        for n in('sin','deep','ve'):v=f32(getattr(s,n));t=nd.map_coordinates(v,P2,order=1)>.5;q=getattr(s,n).copy();q[b2]=t;setattr(s,n,q)
        s.csf=None
    def masks(s):
        c=G2(s.half(s.ct),.7);s.fl=f32(sm(-c,-19,-11))*nd.binary_dilation(s.h,iterations=2);s.depth=edt(s.h&(s.fl<.5));s.wm=sm(-G2(s.half(s.ct),1.6),-33.5,-29)*sm(s.depth,1.5,5)*s.h
        v=(s.fl>.5)&(edt(s.h)>17)&(abs(xx)<45)&(zz>42);l,k=nd.label(v);b=np.bincount(l.ravel());b[0]=0;s.vt=np.isin(l,np.where(b*.81>900)[0])
    def blood(s,w):s.H=np.maximum(s.H,f32(w)*nd.binary_erosion(s.h|(s.bone==0)&nd.binary_dilation(s.h,iterations=1),iterations=1))
    def edema(s,w):s.E=np.maximum(s.E,f32(w)*s.h*(1-s.fl))
    def inside(s,Q,m=2.4):
        """Moves path points that touch the skull back into the head."""
        if not hasattr(s,'dp'):s.dp=nd.gaussian_filter(edt(~s.bone&nd.binary_dilation(s.h,iterations=2)),1);s.gr=np.gradient(s.dp)
        Q=Q.copy()
        for _ in range(60):
            c=np.array([Q[:,2]-.5,Q[:,1]/.9+N/4-.5,Q[:,0]/.9+N/4-.5]);bad=nd.map_coordinates(s.dp,c,order=1)<m
            if not bad.any():break
            g=np.array([nd.map_coordinates(q,c,order=1) for q in(s.gr[2],s.gr[1],s.gr[0]*0)]).T;l=np.linalg.norm(g,axis=1,keepdims=True);t=-Q*[1,1,0];t/=np.linalg.norm(t,axis=1,keepdims=True)+1e-6;Q+=np.where(l>.15,g/np.maximum(l,.15),t)*bad[:,None]*.5
        for k in range(3):Q[:,k]=nd.gaussian_filter1d(Q[:,k],3)
        return Q
    def tube(s,P,r,n=None,smooth=0,w=0,keep=False):
        P=np.array(P,float);n=n or int(max(20,np.linalg.norm(np.diff(P,axis=0),axis=1).sum()/.35));t,_=splprep(P.T,s=smooth,k=min(3,len(P)-1));Q=np.array(splev(np.linspace(0,1,n),t)).T;
        if w:d=nd.gaussian_filter1d(s.r.standard_normal((n,3)),7,axis=0);Q+=w*d/d.std()*np.sin(np.pi*np.linspace(0,1,n))[:,None]**.5
        if keep:Q=s.inside(Q)
        R=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(np.atleast_1d(r))),np.atleast_1d(r));return Q,R
def U_(a):return nd.zoom(f32(a),(1,2,2),order=1,grid_mode=True,mode='nearest')
def draw(tubes):
    """Weight volume (0 to 1) for tubes given as (points, radii)."""
    W=np.zeros((NZ,N,N),'float32')
    for Q,R in tubes:
        for (x,y,z),r in zip(Q,R):
            c=np.array([z-.5,y/PX+N/2-.5,x/PX+N/2-.5]);e=np.array([r+1,(r+.7)/PX,(r+.7)/PX]);a=np.maximum(np.floor(c-e).astype(int),0);b=np.minimum(np.ceil(c+e).astype(int)+1,[NZ,N,N])
            if (b<=a).any():continue
            g=np.ogrid[a[0]:b[0],a[1]:b[1],a[2]:b[2]];d=np.sqrt((g[0]-c[0])**2+((g[1]-c[1])*PX)**2+((g[2]-c[2])*PX)**2);s=tuple(slice(p,q) for p,q in zip(a,b));W[s]=np.maximum(W[s],np.clip(.5-(d-r)/.6,0,1))
    return W
def finish(s,name,hu,extra=None):
    """Paints blood, edema, vessels and enhancement, then writes the three series."""
    ct,cta=s.ct,s.cta;H=U(G2(s.H,.45));E=U(G2(s.E,.8))*(1-H);ok=(ct<130)
    hv=U_(hu) if np.ndim(hu) else hu;ct-=12.5*E*ok*np.clip((ct-8)/14,0,1);cta-=12*E*(cta<90)*np.clip((cta-10)/18,0,1)
    ct[:]=ct*(1-H*ok)+(hv+s.noi[0])*H*ok;ah=H*(cta<700)*(ct<130);cta[:]=cta*(1-ah)+(hv+6+s.noi[1])*ah
    S=np.clip(U(G2(s.sin,.35))*1.15,0,1);D=U(G2(s.deep,.3));art=np.clip((cta-120)/60,0,1)*(cta<700)*(ct<130);nb=(ct<230)
    ctv=cta.copy();ctv=np.where(art*(1-S)>.05,ctv*(1-.42*art*(1-S)),ctv);nb2=edt(~(s.half(cta)>420))>3.2;ve=U(G2(s.ve&nb2,.5))*(ct<130)*(1-H);ctv+=ve*70*np.clip((cta-62)/70,0,1)*np.clip((230-ctv)/60,0,1)
    for w,t in((D*(1-H),205),(S,235)):ctv=np.where(nb,ctv*(1-w)+np.maximum(ctv,t+s.noi[1])*w,ctv)
    if s.clot is not None:
        c,rim=[U(G2(q,.35)) for q in s.clot];c=np.clip(c*1.2,0,1)
        ct[:]=np.where(nb,ct*(1-c)+(72+s.noi[0])*c,ct);rs=np.clip(U(G2(nd.binary_dilation((s.clot[0]+s.clot[1])>.5),.3))*1.3,0,1);cta[:]=np.where(nb,cta*(1-rs)+np.minimum(cta,112+s.noi[1])*rs,cta);cta[:]=np.where(nb,cta*(1-c)+(76+s.noi[1])*c,cta);ctv=np.where(nb,ctv*(1-rs)+np.minimum(ctv,130+s.noi[1])*rs,ctv);ctv=np.where(nb,ctv*(1-c)+(78+s.noi[1])*c,ctv);ctv=np.where(nb,ctv*(1-rim*.75)+(185+s.noi[1])*rim*.75,ctv)
    for t,(a,b,c) in s.art:W=draw(t);ct[:]=ct*(1-W)+np.maximum(ct,a+s.noi[0])*W if a else ct;cta[:]=cta*(1-W)+np.maximum(cta,b+s.noi[1])*W;ctv=ctv*(1-W)+np.maximum(ctv,c+s.noi[1])*W
    if extra:ct,cta,ctv=extra(s,ct,cta,ctv)
    V=dict(ct=ct,cta=cta,ctv=ctv);os.makedirs(OUT,exist_ok=True)
    for n,v in V.items():
        M=[]
        for k in range(NS):
            z=Z0+DZ*k;M.append(v[z:z+DZ].mean(0) if n=='ct' else v[max(0,z-1):z+DZ+2].max(0) if n=='cta' else v[z:z+DZ].max(0))
        lo,st=(-40,1) if n=='ct' else (-100,3);im=np.zeros((-(-NS//6)*N,6*N),'uint8')
        for k,a in enumerate(M):im[k//6*N:k//6*N+N,k%6*N:k%6*N+N]=np.clip(np.rint((a-lo)/st),0,255)
        Image.fromarray(im).save(f'{OUT}{name}-{n}.png',compress_level=1)
    ml=lambda w:round(float((w>.5).sum()*.81/1000),1);s.info.update(ml=ml(s.H),edema=ml(s.E));json.dump(dict(marks=s.marks,**s.info),open(f'{OUT}{name}.json','w'));print(name,s.info,[round(x,1) for x in s.sd],flush=True)
K=lambda z:int(round((z-Z0-1.5)/DZ))
def mark(s,k,t,p):s.marks.setdefault(k,[]).append([K(p[2]),round(p[0]/PX+N/2),round(p[1]/PX+N/2),t])
