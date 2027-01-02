# Builds the artery tree (nodes) and the node that feeds each voxel. MNI drawing space for deep and brainstem parts, real brain space for cortex.
import numpy as np,json,pickle,ants,pandas as pd,nibabel as nib,gzip,base64
from scipy.spatial import cKDTree
from scipy import ndimage as nd
from scipy.ndimage import gaussian_filter1d as g1
Z=np.load('real.npz');o=Z['o'];sp=float(Z['sp']);AT=np.load('warp.npz')['atl'];M=Z['M'].transpose(2,1,0).astype(bool)
# the brain mask misses the front of the medulla: add bright tissue there
_t=Z['t1'].transpose(2,1,0);_X=[np.arange(k)*sp+o[i] for i,k in enumerate(_t.shape)];_x,_y,_z=np.meshgrid(*_X,indexing='ij')
_m=(_z<-42)&(abs(_x-1.5)<11)&(_y<-14)&(_y>-40)&(nd.gaussian_filter(_t.astype('float32'),.7)>95);_m=nd.binary_opening(_m,iterations=2);_l,_n=nd.label(_m)
_k=np.bincount(_l[M&_m]);_k[0]=0;_m=_l==_k.argmax();print('medulla added',int((_m&~M).sum()),[(_y[_m&(abs(_z-h)<.4)].min(),_y[_m&(abs(_z-h)<.4)].max(),_x[_m&(abs(_z-h)<.4)].min(),_x[_m&(abs(_z-h)<.4)].max()) for h in(-60,-55,-50,-46)]);M=M|_m
D=json.load(open('../syn/brain.json'));VV=json.load(open('vessels2.json'))
def w(P):
    q=pd.DataFrame(np.atleast_2d(np.asarray(P,float))*[-1.,-1,1],columns=list('xyz'));return ants.apply_transforms_to_points(3,q,['inv0.mat','inv1.nii.gz'],whichtoinvert=[True,False]).values[:,:3]*[-1,-1,1]
def res(P,s=1.):
    P=np.asarray(P,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];m=max(4,int(round(t[-1]/s))+1);return np.stack([np.interp(np.linspace(0,t[-1],m),t,P[:,k]) for k in range(3)],1)
def smooth(a,q=2.):
    e=np.vstack([2*a[0]-a[1:9][::-1],a,2*a[-1]-a[-9:-1][::-1]]) if len(a)>9 else a;s=g1(e,q,axis=0,mode='nearest');s=s[8:-8] if len(a)>9 else s;s[0],s[-1]=a[0],a[-1];return s
B=[];ID={}
def add(id,s,p,r0,r1,par=None,at=None,end=None,mni=None,grp=None):
    """p: real-space points. par: (id,side) of the parent, at: index on it (nearest point if None). end: (id,side) it rejoins."""
    p=np.asarray(p,float).copy();pi=-1;k=0
    if par is not None:
        pi=ID[par];Q=B[pi]['p'];k=at if at is not None else int(np.linalg.norm(Q-p[0],axis=1).argmin());p[0]=Q[k]
    ei=-1;ek=0
    if end is not None:
        ei=ID[end];Q=B[ei]['p'];ek=int(np.linalg.norm(Q-p[-1],axis=1).argmin());p[-1]=Q[ek]
    ID[(id,s)]=len(B);B.append(dict(id=id,s=s,a=pi,k=k,e=ei,ek=ek,p=p,r=(r0,r1),mni=mni,g=grp or id))
A2={(v['id'],v['s']):np.array(v['p']).reshape(-1,3)/10 for v in VV};PAR={i:(VV[v['a']]['id'],v['k']) if v['a']>=0 else None for i,v in enumerate(VV)};RR={v['id']:v['r'] for v in VV}
Dn={}
for a in D['art']:Dn.setdefault((a['id'],{'L':-1,'R':1,'M':0}[a['s']]),[]).append(np.array(a['p'],float).reshape(-1,3))
def dn(id,s,i=0):return Dn[(id,s)][i]
def ad(id,s,P,r0,r1,par=None,end=None,grp=None,st=1.,at=None):
    m=res(P,st);add(id,s,w(m),r0,r1,par,at,end,m,grp)
fl=lambda s,P:[(s*-x,y,z) for x,y,z in P] # hand points are given for the left (x<0)
for s in(-1,1): # vertebral arteries end where the basilar starts
    P=dn('va',s);P=P[P[:,2]>-88];ad('va',s,P,1.6,1.55)
ad('ba',0,dn('ba',0),1.9,1.7,('va',-1),at=len(B[ID[('va',-1)]]['p'])-1)
B[ID[('va',1)]].update(e=ID[('ba',0)],ek=0);B[ID[('va',1)]]['p'][-1]=B[ID[('ba',0)]]['p'][0]
for s in(-1,1):
    for i,b in enumerate(['ica','m1','sup','inf','orb','pre','prc','cen','apa','ate','mte','pte','ppa','ang','toc','a1','a2','per','cma','fpo','aif','sma','pac','pcu']):
        j=next(j for j,v in enumerate(VV) if v['id']==b and v['s']==s);pa=PAR[j];add(b,s,A2[(b,s)],*RR[b],par=(pa[0],s) if pa else None,at=pa[1] if pa else None)
    n=len(B[ID[('ica',s)]]['p'])
    # perforators of the front circulation
    for i,(q,f) in enumerate(zip([0,1,2],[.22,.42,.62])):ad(f'lsa{i+1}',s,dn('lsa',s,q),.5,.3,('m1',s),grp='lsa')
    P=fl(s,[(-3,13,-13),(-7,13,-13),(-12,11,-12),(-14,11,-7),(-14,12,-1),(-13,13,5)]);ad('heu',s,P,.55,.3,('a1',s),at=len(B[ID[('a1',s)]]['p'])-1)
    ad('ach',s,dn('acha',s,0),.65,.4,('ica',s),at=n-7);ad('ach2',s,dn('acha',s,1),.45,.3,('ach',s),grp='ach');ad('ach3',s,dn('acha',s,2),.45,.3,('ach',s),grp='ach')
add('aco',0,res([B[ID[('a1',-1)]]['p'][-1],B[ID[('a1',1)]]['p'][-1]]),.75,.75,('a1',-1),at=len(B[ID[('a1',-1)]]['p'])-1,end=('a1',1))
for s in(-1,1):
    ad('p1',s,dn('p1',s),1.25,1.15,('ba',0),at=len(B[ID[('ba',0)]]['p'])-1)
    P2=dn('p2',s);ad('p2',s,P2[:int(len(P2)*.86)],1.15,1.0,('p1',s),at=len(B[ID[('p1',s)]]['p'])-1)
    n=len(B[ID[('ica',s)]]['p']);ad('pco',s,dn('pcom',s),.6,.6,('ica',s),end=('p1',s),at=n-10)
    e=len(B[ID[('p1',s)]]['p'])-1;B[ID[('pco',s)]].update(ek=e);B[ID[('pco',s)]]['p'][-1]=B[ID[('p1',s)]]['p'][-1]
    for b in('cal','poc'):
        Q=A2[(b,s)];q0=B[ID[('p2',s)]]['p'][-1];Q=Q[np.arange(len(Q))>=8];add(b,s,smooth(res(np.vstack([q0,Q])),2.5),*RR[b],par=('p2',s),at=len(B[ID[('p2',s)]]['p'])-1)
    Q=A2[('pit',s)];add('pit',s,smooth(res(np.vstack([Q[0],Q[6:]])),2.),*RR['pit'],par=('p2',s))
    ad('spl',s,dn('spl',s),.45,.3,('p2',s),at=len(B[ID[('p2',s)]]['p'])-1)
    ad('tub',s,fl(s,[(-13,-5,-15),(-11,-5,-10),(-10,-6,-4),(-9,-7,2),(-10,-8,8)]),.45,.3,('pco',s))
    ad('prf',s,dn('perch',s),.5,.3,('p1',s));
    ad('mid1',s,dn('ipb',s,0),.42,.3,('p1',s),grp='mid');ad('mid2',s,dn('ipb',s,1),.42,.3,('p1',s),grp='mid')
    ad('tge1',s,dn('tg',s,0),.45,.3,('p2',s),grp='tge');ad('tge2',s,dn('tg',s,1),.45,.3,('p2',s),grp='tge')
    ad('pch',s,fl(s,[(-20,-32,-8),(-19,-34,-3),(-17,-34,2),(-15,-32,7),(-12,-29,11),(-9,-24,14)]),.5,.3,('p2',s))
    ad('tec',s,dn('tect',s),.42,.3,('p2',s))
    ad('sca',s,dn('sca',s,0),.95,.45,('ba',0));ad('sca2',s,dn('sca',s,1),.75,.4,('sca',s),grp='sca')
    ad('aic',s,dn('aica',s,0),.8,.4,('ba',0));ad('aic2',s,dn('aica',s,1),.45,.3,('aic',s),grp='aic')
    ad('lab',s,fl(s,[(-21,-25,-43),(-27,-23,-42),(-33,-22,-42)]),.4,.35,('aic',s))
    for i,z in enumerate((-22,-26.5,-31,-35.5,-40)):
        y0=np.interp(z,[-45,-38,-30,-22,-15],[-16,-11,-10,-10,-10]);ad(f'pp{i+1}',s,fl(s,[(0,y0,z),(-1.2,y0-3,z-.5),(-2.8,y0-9,z-1),(-3,y0-15,z-1),(-2.6,y0-22,z-.6)]),.42,.28,('ba',0),grp='pp')
    for i,z in enumerate((-24,-31,-38)):
        y0=np.interp(z,[-45,-38,-30,-22,-15],[-16,-11,-10,-10,-10]);ad(f'sc{i+1}',s,fl(s,[(0,y0,z-.7),(-7,y0-3,z-1),(-12,y0-8,z-1),(-12,y0-14,z-1),(-9.5,y0-21,z-1)]),.42,.28,('ba',0),grp='scp')
    ad('pic',s,dn('pica',s),.85,.4,('va',s));
    ad('pic2',s,fl(s,[(-9,-58,-62),(-16,-60,-60),(-26,-60,-58),(-36,-60,-54),(-44,-62,-46)]),.6,.35,('pic',s),grp='pic')
    ad('lme1',s,dn('latmed',s,0),.42,.3,('va',s),grp='lme');ad('lme2',s,dn('latmed',s,1),.42,.3,('va',s),grp='lme')
P=dn('asa',0,0);P=P[(P[:,2]>-84)];ad('asa',0,P,.65,.5,('va',-1))
P=dn('asa',0,1);P=P[:9];ad('asa2',0,P,.6,.6,('va',1),end=('asa',0),grp='asa')
for s in(-1,1):ad('mme',s,dn('asam',s),.42,.3,('asa',0));ad('mme2',s,fl(s,[(0,-37,-64),(-1,-38,-63),(-1.4,-41,-62),(-1.6,-46,-61)]),.42,.3,('asa',0),grp='mme')
# nodes
STEP=4.;N=[];n0=0
for b in B:
    L=np.linalg.norm(np.diff(b['p'],axis=0),axis=1).sum();m=max(2,int(round(L/STEP))+1);b['n0']=n0;b['m']=m;n0+=m
    # an artery passes through the tissue it feeds from its first third on
print('branches',len(B),'nodes',n0)
def nodes(b,sp_): # node positions in 'mni' or 'p'
    q=b[sp_];i=np.linspace(0,len(q)-1,b['m']);return np.stack([np.interp(i,np.arange(len(q)),q[:,k]) for k in range(3)],1)
def vor(P,keys,sp_,pen={}):
    """nearest branch point -> node id. keys: list of (id,side) or (id,side,min fraction)"""
    X=[];I=[];E=[]
    for k in keys:
        b=B[ID[(k[0],k[1])]];q=b[sp_];f0=k[2] if len(k)>2 else 0;j=np.arange(len(q));j=j[j>=f0*(len(q)-1)];X.append(q[j]);I.append(b['n0']+np.round(j/(len(q)-1)*(b['m']-1)).astype(int));E.append(np.full(len(j),pen.get(k[0],0.)))
    X=np.vstack(X);I=np.concatenate(I);E=np.concatenate(E)[:,None]*1.
    d,i=cKDTree(np.hstack([X,E])).query(np.hstack([P,np.zeros((len(P),1))]));return I[i],d
# --- deep and back circulation territories, in MNI space
an=nib.load('atl.nii.gz');A=np.asarray(an.dataobj).astype(int);ao=an.affine[:3,3];F=np.full(A.shape,-1,'int32')
def put(mask,keys,pen={},maxd=None):
    q=np.argwhere(mask)
    if not len(q):return
    n,d=vor(q+ao,keys,'mni',pen)
    if maxd is not None:q,n=q[d<maxd],n[d<maxd]
    F[tuple(q.T)]=n
X=np.stack(np.meshgrid(*[np.arange(k)+ao[i] for i,k in enumerate(A.shape)],indexing='ij'),-1);x,y,z=X[...,0],X[...,1],X[...,2]
def near(P,r): # distance to a drawn path below r
    d,_=cKDTree(res(P,.5)).query(X.reshape(-1,3)[box],distance_upper_bound=r+1);m=np.zeros(A.size,bool);m[box]=d<r;return m.reshape(A.shape)
box=np.flatnonzero(((abs(x)<45)&(y>-70)&(y<35)&(z<35)).ravel())
for s,j in((-1,0),(1,1)):
    side=(x*s>0)
    lls=A==5+j;tha=(A==21+j);amt=(A==23+j)
    midb=(np.isin(A,(25+j,21+j)))&(z<-5)&(z>=-20)&(abs(x)<19)&(y<-9)&(y>-41)
    midb&=~(tha&(z>-8)&(y<-20)&(abs(x)>11)) # geniculate and pulvinar stay thalamic
    put(lls,[(f'lsa{i}',s,.15) for i in(1,2,3)])
    ac=np.zeros(A.shape,bool)
    for i,r in((2,4.6),(3,4.4)):ac|=near(B[ID[(f'ach{i}',s)]]['mni'],r)
    h=B[ID[('heu',s)]]['mni'];hm=lls|(np.isin(A,(3+j,1+j,7+j))&(abs(x)<24)&(abs(x)>4)&(y>2)&(y<22)&(z<6)&(z>-12))
    put(near(h[int(len(h)*.35):],7.5)&hm&(z<8)&(y>5),[('heu',s,.3)])
    put(tha,[('tub',s,.4),('prf',s,.45),('tge1',s,.35),('tge2',s,.35),('pch',s,.2)])
    put(ac&(lls|tha|(A==11+j)|(A==0)),[('ach2',s,.15),('ach3',s,.15)])
    put(amt&(y>-19),[('ach',s,.1)]);put(amt&(y<=-19),[('p2',s,.35),('pch',s,.0)],{'pch':3})
    put(midb,[('mid1',s,.3),('mid2',s,.3),('prf',s,.1),('tec',s,.35)],{'prf':0})
    st=A==25+j
    pon=st&(z<-20)&(z>=-46);par=pon&(abs(x)<np.where(y>-28,9,4))
    put(par,[(f'pp{i}',s,.15) for i in range(1,6)])
    put(pon&~par,[(f'sc{i}',s,.3) for i in(1,2,3)]+[('aic2',s,.0),('sca',s,.0)],{'sca':1.5})
    put(pon&(y<-30)&(abs(x)>1.4)&(z>-31),[('sca',s,.0)])
    med=st&(z<-46);mm=med&(abs(x)<3.4);put(mm,[('mme',s,.1),('mme2',s,.1)]);put(med&~mm,[('lme1',s,.2),('lme2',s,.2),('pic',s,.05)],{'pic':3.5})
    put(A==27+j,[('sca',s,.3),('sca2',s,.1)])
    put(A==29+j,[('pic',s,.35),('pic2',s,.1),('aic',s,.45),('aic2',s,.2)],{'aic':7,'aic2':3})
# keep the deep lesions out of the ventricles later; warp to the real brain
im=ants.image_read('atl.nii.gz');T=ants.image_read('t1b.nii.gz')
# genericLabel is slow with many labels: carry the voxel index through a nearest-neighbour warp
Fw=ants.apply_transforms(T,im.new_image_like((F+1).astype('float32')),['fwd0.nii.gz','fwd1.mat'],interpolator='nearestNeighbor').numpy().round().astype(int)-1
Fw[~M]=-1
# --- cortex, in the real brain
R=Fw.copy()
def putr(mask,keys,pen={}):
    q=np.argwhere(mask&(R<0)&M);n,_=vor(q*sp+o,keys,'p',pen);R[tuple(q.T)]=n
for s,j in((-1,0),(1,1)):
    K=lambda *a:[(k,s,f) for k,f in a]
    putr(np.isin(AT,(1+j,)),K(('fpo',.2),('cma',.0),('per',.0),('aif',.1),('sma',.1),('pac',.1),('pcu',.1),('a2',.3)),{'a2':1})
    putr(np.isin(AT,(3+j,)),K(('per',0),('a2',.5)))
    putr(AT==7+j,K(('orb',.2),('pre',.2),('prc',.2),('cen',.25)))
    zz=np.arange(M.shape[2])[None,None]*sp+o[2];yy=np.arange(M.shape[1])[None,:,None]*sp+o[1]
    lowp=(AT==9+j)&(zz<20)&(yy<-18);putr(lowp,K(('pte',.1),('toc',.2),('ppa',.2),('ang',.3)),{'ppa':8,'ang':12});putr(AT==9+j,K(('cen',.35),('apa',.25),('ppa',.2),('ang',.25)))
    putr(AT==11+j,K(('ate',.2),('mte',.2),('pte',.2),('toc',.2)))
    putr(AT==13+j,K(('ang',.3),('toc',.3)),{'ang':3})
    putr(AT==15+j,K(('sup',.2),('inf',.0)))
    putr(AT==17+j,K(('pit',.2),))
    putr(AT==19+j,K(('cal',.1),('poc',.1),('pit',.5),('spl',.2)),{'cal':4})
    putr(AT==5+j,K(('lsa1',.3),('lsa2',.3),('lsa3',.3)))
L=np.isin(AT,(31,32));R[L]=-1
# brain voxels no atlas parcel claims take the nearest label
t1=Z['t1'].transpose(2,1,0);tis=M&(t1>70)&~L
_,ix=nd.distance_transform_edt(R<0,return_indices=True);d=nd.distance_transform_edt(R<0);fill=tis&(R<0)&(d*sp<12);R[fill]=R[tuple(ix[:,fill])]
tis&=M
pickle.dump(dict(M=M,AT=AT,B=B,ID=ID,R=R.astype('int16'),Fw=Fw,tis=tis,n=n0),open('tree.pkl','wb'))
own=np.zeros(n0,int);
for i,b in enumerate(B):own[b['n0']:b['n0']+b['m']]=i
c=np.bincount(own[R[(R>=0)&tis]],minlength=len(B))*sp**3/1000
for i,b in enumerate(B):print(b['id'],b['s'],b['m'],round(c[i],1),end=' | ')
print();print('total ml',c.sum().round())
