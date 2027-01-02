# Brain surface as two closed halves, so that the inner side can be shown. Same scan as the rest.
import numpy as np,pickle,json,gzip,base64
from scipy import ndimage as nd
from skimage import measure
import fast_simplification as fs
Z=np.load('real.npz');T=pickle.load(open('tree.pkl','rb'));o=Z['o'];sp=float(Z['sp']);t1=Z['t1'].transpose(2,1,0).astype('f4');M,R,B,AT=T['M'],T['R'],T['B'],T['AT']
own=np.array([b['s'] for b in B for _ in range(b['m'])])
x=(np.arange(M.shape[0])*sp+o[0])[:,None,None]
sd=np.where(R>=0,own[np.maximum(R,0)],0);sd=np.where(sd==0,np.where(x<0,-1,1),sd)
_,ix=nd.distance_transform_edt(~((R>=0)&T['tis']),return_indices=True);sd=sd[tuple(ix)]
side=nd.gaussian_filter((sd>0).astype("f4"),2.6) # smooth border between the halves
vent=np.isin(AT,(31,32));V=np.where(M,np.where(vent,np.maximum(t1,105),t1),0);V=nd.gaussian_filter(V,.7);lev=78.
out={k:[] for k in'vfd'};n0=0;split=0
for s in(-1,1):
    h=(side if s>0 else 1-side);W=np.minimum(V,h*2*lev);lb,_=nd.label(W>lev);c=np.bincount(lb.ravel());c[0]=0;W=np.where((lb==c.argmax())|(lb==0),W,0)
    solid=nd.binary_fill_holes(lb==c.argmax());W=np.where(solid,np.maximum(W,lev+15),W) if False else W
    v,f,_,_=measure.marching_cubes(np.pad(W,1),lev);v=(v-1)
    hull=nd.binary_closing(np.pad(lb==c.argmax(),14),iterations=12)[14:-14,14:-14,14:-14];D=nd.distance_transform_edt(hull)*sp
    # biggest shell only: inner pockets are never seen
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as cc
    _,L=cc(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(v),)*2));big=np.bincount(L).argmax();f=f[L[f[:,0]]==big]
    u,inv=np.unique(f,return_inverse=True);v=v[u];f=inv.reshape(-1,3)
    for it in range(12): # Taubin smoothing
        for lam in(.5,-.53):
            S=np.zeros_like(v);k=np.zeros(len(v))
            for a,b in((0,1),(1,2),(2,0)):
                for d in range(3):S[:,d]+=np.bincount(f[:,a],v[f[:,b],d],len(v))+np.bincount(f[:,b],v[f[:,a],d],len(v))
                k+=np.bincount(f[:,a],minlength=len(v))+np.bincount(f[:,b],minlength=len(v))
            v=v+lam*(S/k[:,None]-v)
    print(s,len(v),len(f),end=' -> ');v,f=fs.simplify(v.astype('f4'),f.astype('i4'),target_count=115000);print(len(v),len(f))
    dep=nd.map_coordinates(D,v.T,order=1);v=v*sp+o;P=v[f];vol=np.einsum('ij,ij->i',P[:,0],np.cross(P[:,1],P[:,2])).sum()/6;print('vol',vol/1000)
    if vol<0:f=f[:,::-1]
    out['v'].append(v);out['f'].append(f+n0);out['d'].append(dep);n0+=len(v)
    if s<0:split=len(f)*3
v=np.vstack(out['v']);f=np.vstack(out['f']);d=np.concatenate(out['d']);z=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
json.dump([dict(k='brain',n=len(v),f=len(f),split=split,p=z((v*100).round().astype('int16')),i=z(f.astype('uint32')),d=z((d*10).clip(0,255).astype('uint8')))],open('../site/mri/brain.json','w'))
import os;print(os.path.getsize('../site/mri/brain.json'),np.percentile(d*10,[1,25,50,75,99]))
