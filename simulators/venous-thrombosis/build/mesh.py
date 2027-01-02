# 3D geometry for the page, from the same patient (012), in the voxel grid of the packed scan
import numpy as np,json,gzip,base64
from scipy import ndimage as nd
from skimage import measure
import trimesh
d=np.load('out/012.npz');l=d['l'];m=d['m'];v=d['ven'];O={};P=6
def mk(q,s=.8,lv=.42,dec=None,it=6):
    f=nd.gaussian_filter(np.pad(q.astype('float32'),P),s);V,F,_,_=measure.marching_cubes(f,lv);t=trimesh.Trimesh(V-P,F[:,::-1],process=True);trimesh.smoothing.filter_taubin(t,iterations=it)
    if dec and len(t.faces)>dec:
        import fast_simplification as fs;V,F=fs.simplify(t.vertices.astype('float32'),t.faces,1-dec/len(t.faces));t=trimesh.Trimesh(V,F)
    if t.volume<0:t.invert()
    return t
G={'sss':l==43,'conf':l==44,'ts-r':l==45,'sig-r':l==47,'ts-l':l==46,'sig-l':l==48,'sts':l==38,'vog':l==37,'icv':(l==39)|(l==40),'bvr':(l==41)|(l==42),'tro':v==1,'lab':v==2,'cr':v==3,'cl':v==4}
al=nd.label((l>=37)|(v>0),np.ones((3,3,3)))[0];zc=np.bincount(al.ravel());zc[0]=0;main=nd.binary_dilation(al==zc.argmax(),iterations=2)|(l>=37)
for k in('cr','cl','lab','tro'):
    q=nd.binary_dilation(G[k],iterations=1);L,_=nd.label(q);n=np.bincount(L.ravel());touch=np.unique(L[q&main]);G[k]=G[k]&(np.isin(L,touch[touch>0])|(n>900)[L])
ica=((l==35)|(l==36));yy,zz=np.ogrid[0:1,0:l.shape[1],0:l.shape[2]][1:];G['cav']=nd.binary_dilation(ica&(yy<100)&(zz>52)&(zz<72),iterations=4)
D={'cr':26000,'cl':26000,'tro':6000,'lab':9000,'sss':9000}
T={k:mk(nd.binary_dilation(q,iterations=1) if k=='tro' else q,.7 if k in('tro','lab','cr','cl') else .9,.33 if k in('tro','lab','cr','cl','icv','bvr') else .42,D.get(k,5000)) for k,q in G.items()}
fm=nd.zoom(m.astype('float32'),.5,order=1)>.5;fm=nd.binary_opening(fm,iterations=3);t=mk(fm,1.6,.5,14000,20);t.apply_scale(2);T['shell']=t
for s in('sss','ts-r','ts-l','cort','deep'):
    q=np.load(f'out/012-{s}.npz')
    for k,n,th in(('E','e',70),('B','b',110)):
        f=nd.binary_opening(nd.gaussian_filter((q[k]*(q['C']<60)).astype('float32'),1)>th,iterations=1);L,c=nd.label(f);z=np.bincount(L.ravel());z[0]=0;f=(z>150)[L];T[f'{n}:{s}']=mk(f,1.2,.4,5000)
gz=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
with open('out/veins.json','w') as f:
    f.write('[\n'+',\n'.join(json.dumps(dict(k=k,n=len(t.vertices),f=len(t.faces)*3,p=gz((t.vertices*50).round().astype('<i2')),i=gz(t.faces.astype('<u4').ravel() if len(t.vertices)>65535 else t.faces.astype('<u2').ravel()))) for k,t in T.items())+'\n]\n')
for k,t in T.items():print(k,len(t.vertices),t.bounds.round().tolist())
