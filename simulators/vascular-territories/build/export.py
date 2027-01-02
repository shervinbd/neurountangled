import numpy as np,json,pickle,gzip,base64,sys,shutil
sys.argv=['x'];from scipy import ndimage as nd
from scipy.spatial import cKDTree
import ants,pandas as pd,nibabel as nib
O='/home/user/w/site/mri/'
T=pickle.load(open('tree.pkl','rb'));B,ID,R,tis,M,AT=[T[k] for k in('B','ID','R','tis','M','AT')];Z=np.load('real.npz');o=Z['o'];sp=float(Z['sp']);D=json.load(open('../syn/brain.json'))
def w(P):
    q=pd.DataFrame(np.atleast_2d(np.asarray(P,float))*[-1.,-1,1],columns=list('xyz'));return ants.apply_transforms_to_points(3,q,['inv0.mat','inv1.nii.gz'],whichtoinvert=[True,False]).values[:,:3]*[-1,-1,1]
z64=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
# arteries: points every ~1 mm (0.1 mm units), parent, second attachment, node range
art=[dict(id=b['id'],g=b['g'],s=b['s'],a=b['a'],k=b['k'],e=b['e'],ek=b['ek'],m=b['m'],r=[round(float(x),2) for x in b['r']],p=np.round(b['p']*10).astype(int).ravel().tolist()) for b in B]
# territory volume at 1.5 mm, grown outwards so that every surface point finds an owner
RR=np.where(tis,R,-1);_,ix=nd.distance_transform_edt(RR<0,return_indices=True);G=RR[tuple(ix)];d=nd.distance_transform_edt(RR<0)*sp;G=np.where(d<5,G,-1)
q=np.argwhere(tis);lo=np.maximum(0,q.min(0)-6)//2*2;hi=np.minimum(np.array(R.shape),q.max(0)+7)
S=G[lo[0]:hi[0]:2,lo[1]:hi[1]:2,lo[2]:hi[2]:2];Ts=tis[lo[0]:hi[0]:2,lo[1]:hi[1]:2,lo[2]:hi[2]:2]
# border zones: tissue within 7 mm of the line between two major territories
sup=np.isin(AT,range(1,25))&tis;side=np.where(AT%2==1,1,2)
def edge(a,b,r):
    da=nd.distance_transform_edt(~a)*sp;db=nd.distance_transform_edt(~b)*sp;return (da<r)&(db<r)&(a|b)
BZ=np.zeros(R.shape,'uint8')
for j in(0,1):
    aca=np.isin(AT,(1+j,3+j))&tis;mca=np.isin(AT,(7+j,9+j,11+j,13+j,15+j))&tis;pca=np.isin(AT,(17+j,19+j))&tis;lls=(AT==5+j)&tis
    zc=np.arange(R.shape[2])*sp+o[2];yc=np.arange(R.shape[1])*sp+o[1];up=zc[None,None,:]>18
    e=edge(aca,mca,5)&(zc[None,None,:]>8);BZ[e]=1+3*j;e=edge(mca,pca,5);BZ[e]=2+3*j
    e=edge(lls,mca,5)&up;BZ[e]=3+3*j
Bs=BZ[lo[0]:hi[0]:2,lo[1]:hi[1]:2,lo[2]:hi[2]:2]
Vv={r['k']:r['d'] for r in json.load(open('/mnt/project-files/caa-brain-explorer/site/brain-data.json')) if 'k' in r}['vol'];print('mask',len(Vv['mask']))
vol=dict(mask=Vv['mask'],mri=dict(dim=Vv['dim'],cols=Vv['cols'],org=[float(v) for v in Vv['org']],sp=float(Vv['sp'])),dim=list(S.shape),org=(o+lo*sp).tolist(),sp=1.5,node=z64((S+1).astype('uint16').transpose(2,1,0)),tis=z64(np.packbits(Ts.transpose(2,1,0))),bz=z64(Bs.astype('uint8').transpose(2,1,0)))
# what each function needs: for every sampled point, the nodes that feed it and their share
X=np.argwhere(tis);tree=cKDTree(X*sp+o);lab=R[tuple(X.T)];bzl=BZ[tuple(X.T)]
def shares(P,r,no=()):
    out=[]
    for i in tree.query_ball_point(P,r):
        if len(i)<4:continue
        i=[j for j in i if GR[lab[j]] not in no]
        if len(i)<4:continue
        n,c=np.unique(lab[i],return_counts=True);c=c/c.sum();b=np.bincount(bzl[i],minlength=7)[1:]/len(i);k=c>=.04
        out.append([np.c_[n[k],np.round(c[k]/c[k].sum()*100)].astype(int).ravel().tolist(),[round(float(v),2) for v in b] if b.any() else 0])
    u=[]
    for x in out:
        if x not in u:u.append(x)
    return u
fn={};GR=np.array([b['g'] for b in B for _ in range(b['m'])]);NOT={}
for k,g in dict(opt='tub ate a2 mid m1 inf lsa pit prf orb',arm='lme tub sca',leg='lme tub sca pcu',face='lme tub sca',n12='lme pic',tri='pic mme',sym='tec mid mme pp prf',mlf='mid',amb='mme',dc='lme',st='mme ppa ang inf toc pte').items():NOT[k]=set(g.split())
TR={k:np.array(t['p'],float).reshape(-1,3) for k,t in D['tract'].items()};LAT={'n6':1,'mlf':1,'spl':1}
def res(P,s=2.5):
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];m=max(3,int(t[-1]/s)+1);return np.stack([np.interp(np.linspace(0,t[-1],m),t,P[:,k]) for k in range(3)],1)
USE=dict(arm=2.6,leg=2.6,face=2.6,dc=2.4,st=2.2,tri=2.2,opt=2.6,orl=3.2,oru=3.2,n3=2,n6=2,n7=2,n12=2,amb=2,mlf=1.8,sym=2,vg=2,scp=2.2,icp=2.2,mcp=2.6,stn=2.2,cpc=2.4)
CUT=dict(n3=lambda p:p[:,1]<-14,n6=lambda p:p[:,1]<-20,n7=lambda p:p[:,1]<-24,n12=lambda p:p[:,1]<-31,amb=lambda p:p[:,1]<-38,tri=lambda p:(p[:,1]<-30)&(p[:,2]>-64),icp=lambda p:p[:,2]>-60,sym=lambda p:(p[:,2]>-60)&(p[:,2]<-12),cpc=lambda p:(p[:,2]<-16)&(p[:,0]<0),stn=lambda p:np.arange(len(p))<4,arm=lambda p:p[:,2]>-60,leg=lambda p:p[:,2]>-60,dc=lambda p:(p[:,2]>-60),st=lambda p:(p[:,2]>-60)&(p[:,2]<25),scp=lambda p:((p[:,2]<-24)|(p[:,0]>2))&(p[:,0]<8)&(p[:,2]<-6),mcp=lambda p:p[:,0]<-13,face=lambda p:(p[:,2]>-34)&(p[:,0]<0))
def line(name,P,r):
    fn[name]={s:shares(w(P*[1 if k<0 else -1,1,1]),r,NOT.get(name,())) for s,k in(('L',-1),('R',1))}
for k,r in USE.items():
    P=res(TR[k]);P=P[CUT[k](P)] if k in CUT else P;line(k,P,r)
BALL=dict(broca=([(-50,18,14),(-46,26,8),(-50,10,20)],7),wern=([(-60,-40,12),(-58,-48,16)],7),smg=([(-54,-36,30)],8),ang=([(-44,-64,36),(-48,-58,28)],8),bpt=([(-54,-56,-8)],8),fef=([(-32,-5,48),(-28,-4,52)],7),sma=([(-7,4,56),(-7,-4,58)],7),cing=([(-6,24,30)],7),legm=([(-6,-28,60)],7),armm=([(-38,-22,52)],7),facem=([(-54,-6,30)],7),insula=([(-37,4,4)],6),
 v1=([(-8,-84,2),(-10,-74,8),(-12,-90,-2)],6),v1u=([(-9,-80,-4)],5),v1l=([(-9,-82,12)],5),pole=([(-14,-98,0)],6),att=([(-54,-44,36),(-46,-52,42)],8),fus=([(-32,-52,-16)],7),splen=([(-4,-40,14),(-12,-42,12)],4),hip=([(-26,-20,-16),(-30,-30,-10)],4),amy=([(-23,-4,-20)],4),
 cau=([(-12,14,6)],4),lent=([(-26,2,4)],5),tha=([(-10,-10,8)],4),thm=([(-4,-18,4)],3),vpl=([(-18,-21,4),(-16,-20,8)],3),pul=([(-14,-30,8)],4),teg=([(-3.5,-32.5,-23),(-3.5,-33.5,-28)],2),
 cbs=([(-24,-56,-24),(-14,-60,-14)],7),cbi=([(-24,-66,-50),(-14,-60,-52)],7),nod=([(-4,-52,-36)],4),floc=([(-20,-36,-46)],4),dent=([(-15,-58,-34)],4),vest=([(-6,-39,-44),(-7,-40,-48)],2.5),gazep=([(-3,-34,-32)],2),basp=([(-6,-22,-30),(-6,-22,-36)],3))
for k,(P,r) in BALL.items():line(k,np.array(P,float),r)
for k in fn:print(k,{s:len(v) for s,v in fn[k].items()},end='; ')
json.dump([dict(k='tree',d=art),dict(k='vol',d=vol),dict(k='fn',d=fn)],open(O+'tree.json','w'),separators=(',',':'))
nuc={}
import os;print('\n',S.shape,os.path.getsize(O+'tree.json'),(BZ>0).sum()*sp**3/1000)
