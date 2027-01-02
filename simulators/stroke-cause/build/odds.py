# Recorded cause by simple infarct pattern, from the outlines of the open dataset
import json,csv,numpy as np,nibabel as nb,collections
from scipy import ndimage as N
from multiprocessing import Pool
R='/home/user/w/soop/s/';F=json.load(open('/home/user/w/soop/feat.json'))
def f(o):
    A=nb.as_closest_canonical(nb.load(R+o['n']+'/ac.nii.gz'));a=np.squeeze(A.get_fdata())>.5;z=A.header.get_zooms()[:3]
    if not o['C']:return None
    l,_=N.label(a,np.ones((3,3,3)));big=np.argmax(np.bincount(l.ravel())[1:])+1;q=np.argwhere(l==big)*z
    from scipy.spatial import ConvexHull
    p=q[:,:2];d=0
    for s in np.unique(q[:,2]):
        u=p[q[:,2]==s];u=u[np.unique(np.r_[u[:,0].argsort()[[0,-1]],u[:,1].argsort()[[0,-1]],(u.sum(1)).argsort()[[0,-1]],(u[:,0]-u[:,1]).argsort()[[0,-1]]])];d=max(d,np.sqrt(((u[:,None]-u[None])**2).sum(-1)).max()+z[0])
    P=[c[1] for c in o['C']];both=min(P)<-.06 and max(P)>.06
    return o['e'],'both' if both else 'several' if o['k']>1 else 'small' if d<=20 else 'large'
if __name__=='__main__':
    with Pool(4) as p:L=[x for x in p.map(f,F,chunksize=16) if x]
    C=collections.Counter(L);T={k:[C[(e,k)] for e in '12345'] for k in('small','large','several','both')};print(len(L));[print(k,v,sum(v),(100*np.array(v)/sum(v)).round()) for k,v in T.items()]
    json.dump(T,open('/home/user/w/odds.json','w'))
