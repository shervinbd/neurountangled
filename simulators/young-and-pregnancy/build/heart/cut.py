# Step 2: open the septum for the PFO, cut the heart open, thin it, shade it, bake the cut face.
import numpy as np,pyvista as pv,json,trimesh,fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,distance_transform_edt,map_coordinates
from PIL import Image
f=np.load('fields.npz');P,T,tag=f['P'],f['T'],f['tag'];A,ez=f['A'],f['ez'];o=f['c7']
n4=np.cross(f['c7']-A,f['c8']-A);n4/=np.linalg.norm(n4)
if n4@(f['c10']-o)<0:n4=-n4
ex=np.cross(ez,n4);F=np.stack([ex,ez,n4]);loc=lambda p:(p-o)@F.T
Q=loc(P);D={k:f[k]@F.T for k in('d1','d2','d3')}          # everything in the frame of the four-chamber view
cells=np.hstack([np.full((len(T),1),4),T]).ravel();g=pv.UnstructuredGrid(cells,np.full(len(T),10,np.uint8),Q)
for k in('rho','phi','Z','V'):g.point_data[k]=f[k]
for k in D:g.point_data[k]=D[k]
g.cell_data['tag']=tag;g.cell_data['fib']=f['fib']@F.T
ell=lambda h,c,rh,rn:np.where(abs(Q[:,0]+17)<11,np.sqrt(((h-c)/rh)**2+(Q[:,2]/rn)**2)-1,1)
g.point_data['fr']=ell(Q[:,1],12,7.5,8.5);g.point_data['fl']=ell(Q[:,1],15.5,11,9.5)
W=g.extract_cells(np.isin(tag,[1,2,3,4,5,6]+list(range(18,25))))
def part(ts,k=None):
    c=W.extract_cells(np.isin(W.cell_data['tag'],ts));return c.clip_scalar(k,invert=False,value=0) if k else c
W=pv.merge([part([1,2,5,6,18,19,20,21,22,23,24]),part([4],'fr'),part([3],'fl')],merge_points=True)
W.cell_data['tag']=np.asarray(W.cell_data['tag']).astype(int)
from embreex import rtcore_scene
def surf(m):
    s=m.extract_surface(algorithm='dataset_surface').triangulate().clean(tolerance=1e-4,absolute=True);v,t=np.asarray(s.points,float),s.faces.reshape(-1,4)[:,1:].copy();k=trimesh.Trimesh(v,t,process=False);trimesh.repair.fix_winding(k);t=np.array(k.faces)
    # outward side, checked piece by piece
    import scipy.sparse as sp
    from scipy.sparse.csgraph import connected_components as cc
    e=np.vstack([t[:,[0,1]],t[:,[1,2]]]);n,l=cc(sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(v),)*2),False);fl=l[t[:,0]];vol=np.bincount(fl,np.einsum('ij,ij->i',v[t[:,0]],np.cross(v[t[:,1]],v[t[:,2]])),n);big=np.bincount(fl,minlength=n);print('pieces',big[big>50],'vol',vol[big>50].round(0));t=np.where((vol[fl]<0)[:,None],t[:,::-1],t);return v,t[big[fl]>50]
tree=cKDTree(Q)
full={k:np.asarray(g.point_data[k],float) for k in('rho','phi','Z','V')}
def carry(v,a,k=4):
    d,i=tree.query(v,k=k);w=1/(d+1e-3);w/=w.sum(1)[:,None];return np.einsum('ij,ij...->i...',w,a[i])
ptag=np.zeros((len(Q),25),bool)
for t in range(1,25):ptag[np.unique(T[tag==t]),t]=True
near=lambda v,*k:cKDTree(Q[ptag[:,k].any(1)]).query(v)[0]
def taubin(v,t,n,fixed):
    import scipy.sparse as sp
    e=np.vstack([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);M=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(v),)*2).tocsr();M=M+M.T;M.data[:]=1;M=sp.diags(1/np.asarray(M.sum(1)).ravel())@M
    for _ in range(n):
        for l in(.5,-.52):v=np.where(fixed[:,None],v,v+l*(M@v-v))
    return v
def ao(v,nr,whole):
    r=trimesh.ray.ray_pyembree.RayMeshIntersector(whole) if hasattr(trimesh.ray,'ray_pyembree') else whole.ray
    rng=np.random.default_rng(1);K=96;u=rng.normal(size=(K,3));u/=np.linalg.norm(u,axis=1)[:,None];tot=np.zeros(len(v));
    for k in u:
        dr=nr+k*.98;dr/=np.linalg.norm(dr,axis=1)[:,None];ix,ry,_=r.intersects_id(v+nr*.35,dr,multiple_hits=False,return_locations=True)
        h=np.ones(len(v));dd=np.linalg.norm(_-(v+nr*.35)[ry],axis=1);h[ry]=np.clip(dd/70,0,1)**.8;tot+=h
    return tot/K
def lic(vx,vy,mask,seed,L=26):
    rng=np.random.default_rng(seed);N=gaussian_filter(rng.random(mask.shape),1.1);N=(N-N.mean())/N.std();y,x=np.mgrid[:mask.shape[0],:mask.shape[1]].astype(float);s=np.zeros(mask.shape);c=0
    for sg in(1,-1):
        a,b=x.copy(),y.copy()
        for _ in range(L):
            u=map_coordinates(vx,[b,a],order=1,mode='nearest');w=map_coordinates(vy,[b,a],order=1,mode='nearest');a+=sg*u*1.3;b+=sg*w*1.3;s+=map_coordinates(N,[b,a],order=1,mode='nearest');c+=1
    s/=c;return s/s[mask].std()
out={'parts':[]};blob=b''
def pack(a,q=None):
    global blob
    r=[len(blob),a.size];blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4);return r
fr={}
# the two planes: four chambers, and left ventricle with the aortic valve
av=loc(f['c9'][None])[0];ap=loc(A[None])[0];n3=np.cross(av-0,ap-0);n3/=np.linalg.norm(n3);n3=n3 if n3[2]>0 else -n3
for name,nr in(('four',np.array([0,0,1.])),('long',n3)):
    up=np.array([0,1.,0]);xr=np.cross(up,nr);xr/=np.linalg.norm(xr);up=np.cross(nr,xr);out[name]={'n':nr.round(4).tolist(),'x':xr.round(4).tolist(),'y':up.round(4).tolist()}
    # texture of the cut face
    S=.11;w,h=int(150/S),int(170/S);X0,Y0=-75,-95
    xs,ys=np.meshgrid(X0+np.arange(w)*S,Y0+np.arange(h)*S);pts=xs[...,None]*xr+ys[...,None]*up
    pr=pv.PolyData(pts.reshape(-1,3)).sample(W);ok=np.asarray(pr['vtkValidPointMask']).reshape(h,w)>0;tg=np.asarray(pr['tag']).reshape(h,w)*ok;ro=np.asarray(pr['rho']).reshape(h,w);fb=np.asarray(pr['fib']).reshape(h,w,3);fx,fy=fb@xr,fb@up
    # wall direction where the atria and vessels have no fibres
    de=gaussian_filter(distance_transform_edt(ok),5);gy,gx=np.gradient(de);gl=np.hypot(gx,gy)+1e-6;at=~np.isin(tg,[1,2]);sg=np.sign(fx*-gy+fy*gx);sg[sg==0]=1
    fx=np.where(at,-gy/gl,fx*.45*sg+(-gy/gl)*.55);fy=np.where(at,gx/gl,fy*.45*sg+(gx/gl)*.55);l=np.hypot(fx,fy)+1e-6
    st=lic(gaussian_filter(fx/l,3),gaussian_filter(fy/l,3),ok,3);rng=np.random.default_rng(5);lo=gaussian_filter(rng.normal(size=ok.shape),18);lo/=lo.std();hi=gaussian_filter(rng.normal(size=ok.shape),2.2);hi/=hi.std()
    d=distance_transform_edt(ok)*S;col=np.zeros((h,w,3));mus=np.array([134,48,42.]);atr=np.array([158,82,72.]);ves=np.array([205,160,142.]);fat=np.array([226,188,120.])
    for t,cc in((1,mus),(2,mus+[8,6,4]),(3,atr),(4,atr+[2,-2,0]),(5,ves),(6,ves-[8,4,-6])):col[tg==t]=cc
    col[(tg>17)]=atr
    for i in range(3):
        c=col[...,i];blur=gaussian_filter(c*ok,6)/np.maximum(gaussian_filter(ok*1.,6),1e-3);col[...,i]=blur
    col*=(1+.085*st+.05*lo+.03*hi)[...,None]
    # white streaks of connective tissue
    ww=np.clip(st-1.5,0,1.2)[...,None]*.24;col=col*(1-ww)+np.array([214,160,146.])*ww
    # fat under the outer surface of the ventricles, and the pale inner lining
    vv=np.isin(tg,[1,2]);thick=np.where(tg==2,.75,.88)+.05*lo
    fa=np.clip((ro-thick)/.06,0,1)*vv;fa=gaussian_filter(fa*1.,2)[...,None];col=col*(1-fa*.8)+(fat*(1+.08*hi[...,None]))*fa*.8
    en=np.clip(1-d/.7,0,1)[...,None];col=col*(1-.55*en)+np.array([226,176,160.])*.55*en
    idx=distance_transform_edt(~ok,return_distances=False,return_indices=True);col=col[idx[0],idx[1]]
    im=Image.fromarray(np.clip(col,0,255).astype(np.uint8)[::-1]);im=im.resize((int(w*.75),int(h*.75)),3);im.save(f'out/cut-{name}.webp',quality=84,method=6);out[name]['uv']=[X0,Y0,w*S,h*S]
    # the two halves
    for half,inv,tris in(('back',True,46000),('front',False,17000)):
        m=W.clip(normal=nr,origin=(0,0,0),invert=inv);v,t=surf(m);cap=abs(v@nr)<1e-3
        c0=cap[t].all(1);rim=np.zeros(len(v),bool);rim[t[c0].ravel()]=True
        v=taubin(v,t,7,rim)
        v2,t2=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=tris if half=='back' else tris,agg=7)
        v2=v2.astype(float);tn=np.cross(v2[t2[:,1]]-v2[t2[:,0]],v2[t2[:,2]]-v2[t2[:,0]]);tn/=np.linalg.norm(tn,axis=1)[:,None]+1e-9
        cp=(abs(v2[t2]@nr).max(1)<.35)&(abs(tn@nr)>.93)
        # separate vertices for the cut face so that the edge stays sharp
        iS,iC=np.unique(t2[~cp]),np.unique(t2[cp]);v3=np.vstack([v2[iS],v2[iC]]);ms=np.zeros(len(v2),int);ms[iS]=np.arange(len(iS));mc=np.zeros(len(v2),int);mc[iC]=len(iS)+np.arange(len(iC));t3=np.vstack([ms[t2[~cp]],mc[t2[cp]]]);nS=int((~cp).sum())
        me=trimesh.Trimesh(v2,t2,process=False);ms2=trimesh.Trimesh(v3,t3,process=False);vn=np.array(ms2.vertex_normals);wh=trimesh.Trimesh(v,t,process=False)
        a=ao(v3,vn,wh);at={k:carry(v3,full[k]) for k in('rho','Z','V')};ip=tree.query(v3)[1];ph=full['phi'][ip]
        # colours
        dV,dA,dGA,dPA=near(v3,1,2),near(v3,3,4),near(v3,5),near(v3,6);wv=np.clip(1-dV/2.5,0,1);wa=np.clip(1-dA/2.5,0,1)*(1-wv);wg=np.clip(1-np.minimum(dGA,dPA)/2.5,0,1)*(1-wv)*(1-wa)
        rho3=np.where(at['rho']<0,0,at['rho']);outer=(rho3>.5)&(wv>.5)
        base=wv[:,None]*np.where(outer[:,None],[150,58,48],[150,64,56])+wa[:,None]*np.array([176,104,92.])+wg[:,None]*np.array([214,166,146.]);base+=(1-wv-wa-wg)[:,None]*np.array([178,110,98.])
        # fat along the grooves
        gr=np.minimum(near(v3,3,4,18),99);kn=outer*np.exp(-(gr/9)**2);lvn=cKDTree(Q[ptag[:,1]]).query(v3)[0];rvn=cKDTree(Q[ptag[:,2]]).query(v3)[0];seam=0
        kind=np.where(outer,1,0)
        fat3=np.clip(kn*1.1,0,1)[:,None];base=base*(1-fat3*.75)+np.array([224,186,118.])*fat3*.75
        rgb=np.clip(np.c_[base,a*255],0,255).astype(np.uint8)
        uv=np.c_[np.where(at['Z']>-1,ph,0)/np.pi,np.clip(at['Z'],-1,1),np.where(wv>.5,1-2*outer,0)];uv=np.clip(uv*127,-127,127).astype(np.int8);uv=np.c_[uv,np.zeros(len(uv),np.int8)]
        i16=lambda q:np.clip(np.round(q*200),-32767,32767).astype(np.int16)
        q={'name':name,'half':half,'nv':len(v3),'cut':nS*3,'p':pack(i16(v3)),'i':pack(t3.astype(np.uint16 if len(v3)<65536 else np.uint32).ravel()),'c':pack(rgb.ravel()),'u':pack(uv.ravel())}
        for k in D:q[k]=pack(i16(carry(v3,D[k])))
        out['parts'].append(q);print(name,half,len(v3),len(t3),nS,'cap',int(cp.sum()),'ao',a.min().round(2),a.mean().round(2))
# rings of the valves, and named places that move with the heart
from collections import defaultdict
def ring(t,keep,N=48):
    q=np.unique(T[tag==t]);b=q[ptag[q][:,keep].any(1)];c=Q[b].mean(0);u,s,vt=np.linalg.svd(Q[b]-c,full_matrices=False);nm=vt[2];a=vt[0];bb=np.cross(nm,a);an=np.arctan2((Q[b]-c)@bb,(Q[b]-c)@a);r=[]
    for k in range(N):
        th=-np.pi+2*np.pi*k/N;d=np.abs((an-th+np.pi)%(2*np.pi)-np.pi);w=np.exp(-(d/.09)**2);r.append((Q[b]*w[:,None]).sum(0)/w.sum())
    return np.array(r),nm
out['ring']={}
for nme,t,kp in(('mv',7,[1,3]),('tv',8,[2,4]),('av',9,[1,5]),('pv',10,[2,6])):
    r,nm=ring(t,kp);out['ring'][nme]={'p':r.round(2).tolist(),**{k:carry(r,D[k]).round(2).tolist() for k in D}};print(nme,'radius',np.linalg.norm(r-r.mean(0),axis=1).min().round(1),np.linalg.norm(r-r.mean(0),axis=1).max().round(1),nm.round(2))
axis=loc(f['ctr'])[::3];out['axis']=axis.round(2).tolist();out['ends']={str(k):loc(f[f'c{k}'][None])[0].round(1).tolist() for k in list(range(1,25))}
# anchor of the papillary muscles and any inner wall point: asked for by the page through the same fields
en=(full['rho']<.03)&(full['Z']>0)&(full['V']<0);enr=(full['rho']<.03)&(full['Z']>0)&(full['V']>0)
np.savez('q.npz',Q=Q,**D,en=en,enr=enr,**full,ptag=ptag,F=F,o=o)
out['len']=len(blob);open('out/heart.bin','wb').write(blob);json.dump(out,open('out/heart.json','w'),separators=(',',':'));print('bytes',len(blob))
