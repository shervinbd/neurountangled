# Moves the brainstem limits to the section maps of Tatu et al. 1996 (sections V to XII). Run after build.py and before export.py and stem.py.
# Midbrain: the inner branches stop beside the red nucleus, so the medial lemniscus belongs to the outer and roof branches.
# Lower pons: the side of the tegmentum, behind the medial lemniscus, belongs to the AICA and not to the outer basilar branches.
import os,pickle,numpy as np,ants,pandas as pd
from scipy.spatial import cKDTree
if not os.path.exists('tree0.pkl'):os.rename('tree.pkl','tree0.pkl')
T=pickle.load(open('tree0.pkl','rb'));B,R,tis=[T[k] for k in('B','R','tis')];Z=np.load('real.npz');o=Z['o'];sp=float(Z['sp'])
def w(P):
    q=pd.DataFrame(np.asarray(P,float)*[-1.,-1,1],columns=list('xyz'));return ants.apply_transforms_to_points(3,q,['inv0.mat','inv1.nii.gz'],whichtoinvert=[True,False]).values[:,:3]*[-1,-1,1]
own=np.array([i for i,b in enumerate(B) for _ in range(b['m'])]);n0=np.cumsum([0]+[b['m'] for b in B]);ids=np.array([b['id'] for b in B]);at={(b['id'],{-1:'L',1:'R'}.get(b['s'],b['s'])):i for i,b in enumerate(B)}
G=np.stack(np.meshgrid(np.arange(-24,25),np.arange(-48,-4),np.arange(-50,0),indexing='ij'),-1).reshape(-1,3).astype(float);tree=cKDTree(w(G))
X=np.argwhere(tis);d,i=tree.query(X*sp+o,distance_upper_bound=2);X=X[d<2];x,y,z=G[i[d<2]].T;lab=R[tuple(X.T)];a=np.abs(x);s=np.where(x<0,'L','R');now=ids[own[lab]]
def give(mask,*to):
    for S in 'LR':
        m=mask&(s==S);J=[at[(k,S)] for k in to]
        if not m.any():continue
        P=[np.asarray(B[j]['p'],float).reshape(-1,3) for j in J];N=np.concatenate([n0[j]+np.round(np.arange(len(p))/(len(p)-1)*(B[j]['m']-1)).astype(int) for j,p in zip(J,P)])
        R[tuple(X[m].T)]=N[cKDTree(np.concatenate(P)).query(X[m]*sp+o)[1]];print(to,S,round(m.sum()*sp**3/1000,2),'ml')
inner=(now=='mid1')&(a>=7.5)&(z>-21)&(y<-18)
give(inner&(y>=-25.5),'mid2');give(inner&(y<-25.5),'tec')
outer=np.isin(now,['sc2','sc3'])&(z<=-27)&(z>-47)&((y<-29)|((a>8)&(y<-27)));med=(a<6.2)&(y>=-32)   # the medial half of the lemniscus goes with the inner branches
give(outer&med,'pp3','pp4','pp5');give(outer&~med,'aic2')
T['R']=R;pickle.dump(T,open('tree.pkl','wb'))
