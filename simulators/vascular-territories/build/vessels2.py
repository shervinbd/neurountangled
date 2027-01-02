# Draws the large brain arteries on this brain. Trunks follow hand-placed points; cortical branches run along the grooves
# of the brain surface (shortest path that prefers deep sulci) between hand-placed anatomical landmarks. Usage: python vessels.py ../mri
import sys,json,gzip,base64,numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter1d as g1
O=sys.argv[1];OUT=sys.argv[2];
import ants,pandas as pd
def wrp(P):
    q=pd.DataFrame(np.atleast_2d(np.asarray(P,float))*[-1.,-1,1],columns=list('xyz'));return ants.apply_transforms_to_points(3,q,['inv0.mat','inv1.nii.gz'],whichtoinvert=[True,False]).values[:,:3]*[-1,-1,1]
D=json.load(open(O+'/brain.json'))[0];un=lambda s,t:np.frombuffer(gzip.decompress(base64.b64decode(s)),t)
P=un(D['p'],np.int16).reshape(-1,3)/100;F=un(D['i'],np.uint32).reshape(-1,3).astype(int);dep=un(D['d'],np.uint8)/10
n=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);N=np.zeros_like(P);[np.add.at(N,F[:,k],n) for k in range(3)];N/=np.linalg.norm(N,axis=1)[:,None]+1e-9
E=np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]);L=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)
W=L*(1.35-.85*np.clip(dep[E].mean(1)/7,0,1))+1.2*np.maximum(0,dep[E].mean(1)-9)*L  # along the grooves, but not down to their floor
G=coo_matrix((np.r_[W,W],(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),shape=(len(P),)*2).tocsr()
# id, name, parent, r0, r1, trunk points (left side), then surface landmarks
T=[
('ica','internal carotid artery',None,2.3,1.9,[(-25,-20,-64),(-24,-16,-48),(-22,-12,-35),(-16,-5,-30),(-11,3,-25),(-13,6,-19),(-15,1,-13),(-15,1,-10)],[]),
('m1','middle cerebral artery, M1 trunk','ica',1.6,1.45,[(-15,1,-10),(-22,3,-10),(-30,4,-11),(-37,3,-9)],[]),
('sup','superior division','m1',1.3,1.05,[(-37,3,-9),(-39,10,-4),(-39,12,4),(-39,8,10)],[]),
('inf','inferior division','m1',1.3,1.05,[(-37,3,-9),(-41,-5,-6),(-42,-16,0),(-43,-26,8)],[]),
('orb','orbitofrontal branch','sup@.35',.8,.45,[(-39,11,-3),(-43,20,-4)],[(-44,30,-6),(-36,46,-4)]),
('pre','prefrontal branch','sup@.6',.85,.45,[(-39,12,4),(-45,17,5)],[(-50,20,10),(-46,32,22),(-36,40,34)]),
('prc','precentral branch','sup@.85',.9,.45,[(-39,9,9),(-47,6,8)],[(-54,8,12),(-50,8,30),(-38,8,50)]),
('cen','central branch','sup@1',.9,.45,[(-39,8,10),(-45,0,11),(-52,-6,11)],[(-58,-6,16),(-50,-10,40),(-36,-18,58)]),
('apa','anterior parietal branch','sup@1',.85,.45,[(-39,8,10),(-43,-8,13),(-50,-20,15)],[(-58,-20,20),(-50,-28,44),(-36,-36,58)]),
('ate','anterior temporal branch','inf@.12',.8,.45,[(-38,0,-9),(-46,2,-12)],[(-54,4,-14),(-54,-6,-28)]),
('mte','middle temporal branch','inf@.45',.85,.45,[(-42,-11,-3),(-52,-14,-1)],[(-60,-14,-4),(-61,-24,-14),(-58,-34,-20)]),
('pte','posterior temporal branch','inf@.8',.85,.45,[(-43,-21,4),(-53,-28,6)],[(-62,-30,4),(-60,-42,-4),(-56,-52,-14)]),
('ppa','posterior parietal branch','inf@1',.95,.45,[(-43,-26,8),(-47,-33,16)],[(-57,-34,24),(-52,-40,36),(-38,-52,52)]),
('ang','angular branch','inf@1',.95,.45,[(-43,-26,8),(-48,-36,13)],[(-54,-46,18),(-50,-56,28),(-38,-70,40)]),
('toc','temporo-occipital branch','inf@1',.9,.45,[(-43,-26,8),(-50,-37,9)],[(-60,-44,6),(-54,-60,2),(-42,-78,4)]),
('a1','anterior cerebral artery, A1','ica',1.25,1.2,[(-15,1,-10),(-9,5,-10),(-3,9,-8)],[]),
('a2','anterior cerebral artery, A2','a1',1.2,.95,[(-3,9,-8),(-2.4,16,-6),(-2.4,26,0),(-2.4,34,9),(-2.4,33,19)],[]),
('per','pericallosal artery','a2',.95,.5,[(-2.4,33,19),(-2.4,24,26),(-2.4,8,31),(-2.4,-10,33),(-2.4,-28,31),(-2.4,-42,24)],[]),
('cma','callosomarginal artery','a2@.85',.9,.6,[(-2.4,34,11),(-2.6,41,20),(-2.6,36,32),(-2.6,22,40),(-2.6,6,44),(-2.6,-10,46)],[]),
('fpo','frontopolar branch','a2@.6',.7,.4,[(-2.4,28,3),(-2.6,40,4),(-3,50,8),(-5,58,14)],[]),
('aif','middle internal frontal branch','cma@.55',.75,.4,[(-2.6,30,36),(-2.8,32,46),(-5,32,52)],[(-10,32,52),(-22,32,46)]),
('sma','posterior internal frontal branch','cma@.8',.8,.4,[(-2.6,10,43),(-2.8,12,54),(-5,12,62)],[(-10,12,62),(-22,12,58)]),
('pac','paracentral branch','cma@1',.75,.4,[(-2.6,-10,46),(-2.8,-18,56),(-5,-22,66)],[(-10,-24,68),(-20,-28,66)]),
('pcu','precuneal branch','per@.8',.75,.4,[(-2.4,-24,32),(-2.6,-40,40),(-3,-54,48),(-6,-60,56)],[(-12,-60,58),(-22,-62,52)]),
('bas','basilar artery',None,1.9,1.7,[(0,-25,-60),(0,-24,-44),(0,-21,-28),(0,-16,-15)],[]),
('p1','posterior cerebral artery','bas',1.25,1.05,[(0,-16,-15),(-7,-15,-13),(-15,-19,-13),(-19,-28,-11),(-17,-38,-6)],[]),
('cal','calcarine branch','p1',.9,.45,[(-17,-38,-6),(-14,-50,-1),(-11,-64,3),(-9,-78,4),(-8,-92,3)],[]),
('poc','parieto-occipital branch','p1',.85,.45,[(-17,-38,-6),(-14,-50,2),(-11,-62,14),(-10,-72,26),(-12,-78,36)],[]),
('pit','posterior inferior temporal branch','p1@.8',.8,.45,[(-19,-29,-11),(-27,-38,-16),(-36,-48,-17)],[(-44,-56,-18),(-50,-62,-14)]),
]
def line(a,s=1.):
    a=np.array(a,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(a,axis=0),axis=1))];m=max(4,int(t[-1]/s));return np.stack([np.interp(np.linspace(0,t[-1],m),t,a[:,k]) for k in range(3)],1)
def smooth(a,q):
    e=np.vstack([2*a[0]-a[1:9][::-1],a,2*a[-1]-a[-9:-1][::-1]]) if len(a)>9 else a;s=g1(e,q,axis=0,mode='nearest');s=s[8:-8] if len(a)>9 else s;s[0],s[-1]=a[0],a[-1];return s
B=[];ID={}
for sd in(-1,1):
    ok=np.where(P[:,0]*sd>1.5)[0];K=cKDTree(P[ok]);snap=lambda q:ok[K.query(q)[1]]
    for id,nm,par,r0,r1,tr,su in T:
        if id=='bas' and sd>0:continue
        fl=np.array([-sd,1,1]);tr=[np.array(q)*fl for q in tr];su=[np.array(q)*fl for q in su];pi=None;at=0
        if su:su=list(wrp(su))
        if id in('aif','sma','pac','pcu'):tr=[tr[0]]+list(wrp(tr[1:]))
        if par:
            k,_,f=par.partition('@');pi=ID.get((k,sd),ID.get((k,-1)));Q=B[pi]['p'];at=int(round((len(Q)-1)*float(f or 1)));tr[0]=Q[at]
        a=smooth(line(tr),2.2)
        if su:
            V=[snap(q) for q in su];w=[]
            for u,v in zip(V,V[1:]):
                _,pr=dijkstra(G,indices=u,return_predecessors=True);path=[v]
                while path[-1]!=u:path.append(pr[path[-1]])
                w+=path[::-1]
            c=P[w]+N[w]*1.1;c=smooth(line(np.vstack([a[-1:],c])),1.6);tree=cKDTree(P);d,i=tree.query(c[4:]);h=((c[4:]-P[i])*N[i]).sum(1);c[4:]+=N[i]*np.clip(.9-h,0,2.5)[:,None];c=smooth(c,1.1);a=np.vstack([a,c[1:]])
            a=smooth(a,1.0)
        a=a[::1];R=np.linspace(r0,r1,len(a));ID[(id,sd)]=len(B);B.append(dict(id=id,n=nm,s=sd,par=pi,at=at,p=a,r=R))
json.dump([dict(id=b['id'],n=b['n'],s=b['s'],a=-1 if b['par'] is None else b['par'],k=b['at'],p=np.round(b['p']*10).astype(int).ravel().tolist(),r=[round(float(b['r'][0]),2),round(float(b['r'][-1]),2)]) for b in B],open(OUT,'w'),separators=(',',':'))
import os;print(len(B),0)
for b in B[:29]:print(b['id'],len(b['p']),b['p'][0].round(),b['p'][-1].round())
