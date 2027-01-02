# Step 1: motion fields on the full CT heart (Zenodo 4590294, heart 18). Units mm.
import numpy as np,pyvista as pv
from scipy.spatial import cKDTree
import scipy.sparse as sp,scipy.sparse.linalg as sl
m=pv.read('/tmp/h/18.vtu');P=np.asarray(m.points,float);T=m.cells_dict[10];tag=np.asarray(m.cell_data['ID']).astype(int)
rho,phi,Z,V=[np.asarray(m.point_data[k+'.dat'],float) for k in('RHO','PHI','Z','V')]
n=len(P);C=P[T].mean(1);cen={i:C[tag==i].mean(0) for i in range(1,25)}
nt=lambda *k:np.unique(T[np.isin(tag,k)])
isn=lambda *k:np.isin(np.arange(n),nt(*k))
vent=(Z>-1)&isn(1,2);lv=vent&(V<0);rv=vent&(V>0)
A=P[lv][np.argmin(Z[lv]+ (rho[lv]<.9)*9)];B=cen[7];ez=B-A;L=np.linalg.norm(ez);ez/=L
print('LV length',L)
# LV cavity axis, one centre for each level
s=(P-A)@ez;endo=lv&(rho<.05);lev=np.linspace(4,L,26);ctr=np.array([P[endo&(abs(s-l)<2.5)].mean(0) if (endo&(abs(s-l)<2.5)).sum()>20 else A+ez*l for l in lev])
k=np.ones(5)/5;ctr=np.stack([np.convolve(np.pad(ctr[:,i],2,'edge'),k,'valid') for i in range(3)],1)
ax=lambda q:np.stack([np.interp(q,lev,ctr[:,i]) for i in range(3)],1)
c=ax(s);r=P-c;r-=np.outer(r@ez,ez);R=np.linalg.norm(r,axis=1);er=r/np.maximum(R,1e-6)[:,None]
dl=cKDTree(P[lv]).query(P)[0]           # distance from the left ventricle
ex=cen[2]-cen[1];ex-=ez*(ex@ez);ex/=np.linalg.norm(ex);side=np.clip(((P-A)@ex)/45,0,1)
sm=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def rot(v,a):# about ez
    ca,sa=np.cos(a)[:,None],np.sin(a)[:,None];return v*ca+np.cross(np.tile(ez,(len(v),1)),v)*sa+np.outer(v@ez,ez)*(1-ca)
zz=np.clip(s/L,-.05,1.1)
def ventr(lon,lonR,en,ep,rvin,tw):
    q=np.clip(rho,0,1);g=1-.45*sm((zz-.75)/.25)
    # radius change: strong inside, weak outside
    dr=np.where(lv,-R*(en*(1-q)+ep*q)*g,0)
    dr=np.where(rv,-np.minimum(rvin*.3*dl,rvin*9)*(1-.4*sm((zz-.75)/.25)) - R*ep*np.exp(-dl/12),dr)
    a=np.radians(tw)*(1-1.35*np.clip(zz,0,1))*np.exp(-dl/14)
    d=er*dr[:,None];new=rot(r+d,a);d=new-r
    return d-np.outer(np.clip(s,0,None)*(lon+(lonR-lon)*side),ez)
E=np.vstack([T[:,[a,b]] for a in range(4) for b in range(a+1,4)]);W=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(n,n)).tocsr();W=W+W.T;W.data[:]=1;D=sp.diags(np.asarray(W.sum(1)).ravel());Lap=(D-W).tocsr()
def harmonic(val,fix):
    fr=~fix;out=val.copy();M=sl.LinearOperator((fr.sum(),)*2,matvec=lambda x,d=1/Lap.diagonal()[fr]:d*x);K=Lap[fr][:,fr]
    for i in range(3):
        x,e=sl.cg(K,-Lap[fr][:,fix]@val[fix,i],rtol=1e-5,maxiter=4000,M=M);out[fr,i]=x;assert e==0
    return out
Dn=sp.diags(1/D.diagonal())@W
def soft(d,k,keep=.5):
    for _ in range(k):d=keep*d+(1-keep)*(Dn@d)
    return d
ends=isn(18,19,20,21,22,23,24)
# far end of the aorta and the pulmonary artery: nearly still
top={}
for t,v in((5,9),(6,10)):
    q=C[tag==t];ax0=np.linalg.eigh(np.cov((q-q.mean(0)).T))[1];h=(P-cen[v]);d=cen[t]-cen[v];d/=np.linalg.norm(d);x=h@d;nn=isn(t);top[t]=nn&(x>np.percentile(x[nn],88))
still=ends|top[5]|top[6]
def whole(d,f=still,kv=12):
    d=soft(np.where(vent[:,None],d,0),0);fix=vent|f;v=np.where(vent[:,None],d,0.);v[top[5]|top[6]]=v[top[5]|top[6]]
    return soft(harmonic(v,fix),kv)
d1=whole(ventr(.17,.23,.37,.05,1.,11))
# atrial kick
d2v=ventr(-.03,-.035,-.03,-.012,-.15,0)
la,ra=isn(3),isn(4);dla,dra=cKDTree(P[la]).query(P)[0],cKDTree(P[ra]).query(P)[0]
d2=whole(d2v)
for a,o,k in((la,dra,3),(ra,dla,4)):
    dv=cKDTree(P[ends]).query(P)[0];w=sm((o-2)/9)*sm(dv/10)*sm(cKDTree(P[vent]).query(P)[0]/8);d2-=((P-cen[k])*.17*w[:,None])*a[:,None]
d2=soft(d2,15)
# a stretched, weak left ventricle
g=1-.6*sm((zz-.7)/.3);q=np.clip(rho,0,1);dd=np.where(lv,R*(.36*(1-q)+.20*q)*g,0);dd=np.where(rv,R*.20*np.exp(-dl/18)*g+1.5,dd)
d3=whole(er*dd[:,None]-np.outer(np.clip(1-s/L,0,1)*5*lv,ez),kv=25)
la_c=(P-cen[3])*.12*(sm(dla*0+1)*la)[:,None];d3=soft(d3+la_c*sm(cKDTree(P[ends]).query(P)[0]/8)[:,None]*sm((dra-1)/8)[:,None],12)
def vol(d):# cavity volume of the left ventricle from its inner wall, closed at the valve
    from scipy.spatial import ConvexHull
    return ConvexHull((P+d)[endo]).volume/1000
print('LV ml: diastole %.0f systole %.0f | weak: %.0f %.0f'%(vol(0),vol(d1),vol(d3),vol(d3+.17*d1)))
print('max',[np.linalg.norm(d,axis=1).max().round(1) for d in(d1,d2,d3)],'valve descent',(d1[isn(7)]@ez).mean(),(d1[isn(8)]@ez).mean())
np.savez('/tmp/h/fields.npz',P=P,T=T,tag=tag,rho=rho,phi=phi,Z=Z,V=V,d1=d1,d2=d2,d3=d3,fib=np.asarray(m.cell_data['fibres']),A=A,ez=ez,L=L,lev=lev,ctr=ctr,ex=ex,**{f'c{i}':cen[i] for i in cen})
