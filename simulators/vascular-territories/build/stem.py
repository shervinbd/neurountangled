# Three brainstem cross-sections for the page: which node feeds each 1 mm cell, and each tract at that level. Run after export.py.
import json,pickle,numpy as np,ants,pandas as pd,gzip,base64
from scipy.spatial import cKDTree
T=pickle.load(open('tree.pkl','rb'));B,R,tis=[T[k] for k in('B','R','tis')];Z=np.load('real.npz');o=Z['o'];sp=float(Z['sp'])
def w(P):
    q=pd.DataFrame(np.atleast_2d(np.asarray(P,float))*[-1.,-1,1],columns=list('xyz'));return ants.apply_transforms_to_points(3,q,['inv0.mat','inv1.nii.gz'],whichtoinvert=[True,False]).values[:,:3]*[-1,-1,1]
X=np.argwhere(tis);tree=cKDTree(X*sp+o);lab=R[tuple(X.T)];GR=np.array([b['g'] for b in B for _ in range(b['m'])]);NOT={k:set(g.split()) for k,g in dict(arm='lme tub sca',n12='lme pic',tri='pic mme',sym='tec mid mme pp prf',mlf='mid',amb='mme',dc='lme',st='mme').items()}
# level: height, half width, front, back, then points on the left side in MNI space
LV=[('mid',-12,20,-6,-43,dict(arm=[(-9.5,-13.7),(-12.6,-15.2),(-14.7,-16.3)],n3=[(-4.6,-17),(-4.6,-20),(-3,-24.5)],scp=[(-4.2,-23.5)],dc=[(-11.3,-26.9)],st=[(-13.4,-28.4)])),
 ('pons',-33,24,-11,-45,dict(arm=[(-6.1,-21.4),(-7.2,-22.4),(-4.6,-23.6)],dc=[(-5.7,-30.1)],st=[(-12,-31.5)],gazep=[(-3,-34)],n7=[(-5.1,-37.9),(-9,-33)],mlf=[(-1.2,-38)],tri=[(-12.6,-32)],sym=[(-12.3,-34.7)],mcp=[(-15,-27),(-17,-29)])),
 ('med',-52,12,-28,-51,dict(arm=[(-3.2,-31.7),(-4.2,-32)],n12=[(-3.4,-35.5),(-2.6,-40)],dc=[(-1.9,-39.6)],amb=[(-6.6,-39.7)],st=[(-8.4,-38)],tri=[(-8.6,-42.4)],sym=[(-8.7,-42)],vest=[(-6,-43)],icp=[(-10,-42.5)]))]
out=[]
for id,z,hw,y1,y0,S in LV:
    xs=np.arange(-hw,hw+1);ys=np.arange(y1,y0-1,-1);P=np.array([(x,y,z) for y in ys for x in xs],float);d,i=tree.query(w(P));g=np.where(d<4,lab[i]+1,0).astype('uint16')
    f={}
    for k,Q in S.items():
        f[k]={}
        for s,m in(('L',1),('R',-1)):
            a=[]
            for idx in tree.query_ball_point(w([(x*m,y,z) for x,y in Q]),2.2):
                j=[lab[q] for q in idx if GR[lab[q]] not in NOT.get(k,())]
                if len(j)<3:continue
                n,c=np.unique(j,return_counts=True);c=c/c.sum();h=c>=.04;a.append(np.c_[n[h],np.round(c[h]*100)].astype(int).ravel().tolist())
            f[k][s]=a
        assert f[k]['L'] and f[k]['R'],(id,k)
    out.append(dict(id=id,x=-hw,y=y1,w=len(xs),h=len(ys),g=base64.b64encode(g.tobytes()).decode(),f=f));print(id,{B[int(np.searchsorted([b['n0'] for b in B],q-1,'right')-1)]['id'] for q in np.unique(g) if q})
json.dump(out,open('../site/mri/stem.json','w'),separators=(',',':'))
