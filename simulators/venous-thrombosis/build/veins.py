# Name the traced veins: 1 vein of Trolard, 2 vein of Labbe, 3 right cortical, 4 left cortical
import numpy as np,sys
from scipy import ndimage as nd
from skimage.graph import route_through_array
P={'012':dict(tro=(7,[30,116,172]),lab=561,no=[19,287,445,300,303,482,58,8,187]),'002':dict(tro=(72,[184,184,157]),lab=600,no=[4,487,1,284,42,405])}
i=sys.argv[1];p=P[i];d=np.load(f'/tmp/w{i}.npz');a=d['a'];l=d['l'];o=np.load(f'/tmp/b/t{i}.npz')['out'];calc=nd.binary_dilation(a>300,iterations=3)
o[calc]=0;v=np.zeros(o.shape,'uint8');k=~np.isin(o,p['no'])&(o>0);L,_=nd.label(k,np.ones((3,3,3)));s=np.bincount(L.ravel());s[0]=0;k&=(s>120)[L]
X=int(np.argwhere(l==43)[:,0].mean());v[k]=4;v[:X][k[:X]]=3;v[o==p['lab']]=2
c,f=p['tro'];w=np.where(o==c,1.,40.);w[l==43]=.6;sin=np.argwhere(l==43);j=sin[np.linalg.norm((sin-np.array(f))*[1,1,.2],axis=1).argmin()]
if i=='012':j=sin[abs(sin[:,1]-230).argmin()]
path,_=route_through_array(w,f,tuple(j));t=np.ones(o.shape,bool);t[tuple(np.array(path).T)]=0;D=nd.distance_transform_edt(t)*.6;v[(D<3)&(o==c)&(l!=43)]=1
print(i,[int((v==q).sum()*.216) for q in(1,2,3,4)]);np.savez_compressed(f'/tmp/b/v{i}.npz',v=v)
