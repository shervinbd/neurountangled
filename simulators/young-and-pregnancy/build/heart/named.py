# Step 3: named places with their motion, the septum shape, the coronary arteries, and the brain.
import numpy as np,json,base64
from scipy.spatial import cKDTree
z=np.load('q.npz');Q,pt=z['Q'],z['ptag'];D={k:z[k] for k in('d1','d2','d3')};out=json.load(open('out/heart.json'));tr=cKDTree(Q)
def nm(p,k=6):
    p=np.atleast_2d(p);d,i=tr.query(p,k=k);w=1/(d+.5);w/=w.sum(1)[:,None];return {'p':p.round(2).tolist(),**{q:np.einsum('ij,ijk->ik',w,D[q][i]).round(2).tolist() for q in D}}
en,er=Q[z['en']],Q[z['enr']]
def wall(E,y,dirx,dirz):
    e=E[abs(E[:,1]-y)<3];c=e.mean(0);v=e-c;a=np.array([dirx,0,dirz]);a=a/np.linalg.norm(a);return e[np.argmax(v@a-abs(v@np.array([a[2],0,-a[0]]))*.6)]
P={'pap1':wall(en,-46,.25,-1),'pap2':wall(en,-42,1,-.6),'papL1':wall(en,-46,-.35,-1),'papL2':wall(en,-44,.3,-1),'papr':wall(er,-34,-.5,-1),'papr2':wall(er,-36,.35,-1),'apex':en[np.argmin(en[:,1])]}
print({k:v.round(1).tolist() for k,v in P.items()});out['pt']={k:nm(v) for k,v in P.items()}
# interatrial septum: x as a quadratic of height and depth
la,ra=Q[pt[:,3]],Q[pt[:,4]];d,i=cKDTree(ra).query(la);s=(la+ra[i])[d<1.4]/2;s=s[(abs(s[:,0]+17)<8)&(s[:,1]>2)&(s[:,1]<32)&(abs(s[:,2])<14)]
B=lambda h,n:np.stack([np.ones_like(h),h,n,h*h,h*n,n*n],-1);co=np.linalg.lstsq(B(s[:,1],s[:,2]),s[:,0],rcond=None)[0];print('septum residual',np.abs(B(s[:,1],s[:,2])@co-s[:,0]).mean(),B(np.array([5.,15,24]),np.zeros(3))@co);out['sept']=co.round(5).tolist()
sx=lambda h:float((B(np.array([h*1.]),np.array([0.]))@co)[0]);out['septm']=nm([[sx(h),h,0] for h in(4.,15.,27.)],12)
# coronary arteries follow the grooves on the outside
rho=z['rho'];outer=(rho>.93)
def line(P0,key,lo,hi,N=16,sg=5):
    k=key(P0);r=[]
    for q in np.linspace(lo,hi,N):
        w=np.exp(-((k-q)/sg)**2);r.append((P0*w[:,None]).sum(0)/w.sum())
    return np.array(r)
epi=Q[outer];te=cKDTree(epi)
sep=Q[pt[:,1]&pt[:,2]];lad=[]
for y in np.linspace(-6,-80,17):
    q=sep[abs(sep[:,1]-y)<4];q=q[q[:,2]>=np.percentile(q[:,2],96)];lad.append(q.mean(0)+[0,0,.9])
rg=Q[pt[:,2]&pt[:,4]];tc=np.mean(out['ring']['tv']['p'],0);an=np.degrees(np.arctan2(-(rg[:,0]-tc[0]),rg[:,2]-tc[2]));dd=np.linalg.norm((rg-tc)[:,[0,2]],axis=1);rca=[]
for a in np.linspace(-20,150,18):
    k=abs(an-a)<8;q=rg[k];q=q[dd[k]>=np.percentile(dd[k],93)].mean(0);v=(q-tc)*[1,0,1];rca.append(q+v/np.linalg.norm(v)*1.2)
sm=lambda r:np.array([np.average(r[max(0,i-1):i+2],axis=0) for i in range(len(r))]);lad,rca=sm(np.array(lad)),sm(np.array(rca))
out['cor']={'lad':nm(lad),'rca':nm(rca)};print(lad[::5].round(0).tolist(),rca[::5].round(0).tolist())
b=np.load('brain.npz');p=np.round(b['p']*100).astype(np.int16);blob=open('out/heart.bin','rb').read()[:out['len']]
def pack(a):
    global blob
    r=[len(blob),a.size];blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4);return r
out['len2']=0;out['brain']={'p':pack(p.ravel()),'i':pack(b['i'].astype(np.uint16).ravel()),'d':pack(b['d'])}
v=json.load(open('/mnt/project-files/aphasia-simulator/mri/vessels.json'));out['art']=[{'id':x['id'],'r':x['r'],'p':np.array(x['p']).reshape(-1,3)[::4].tolist()} for x in v if x['s']==-1 and x['id'] in 'ica m1 sup inf orb pre prc cen apa ate mte pte ppa ang toc'.split()]
import gzip
gz=gzip.compress(blob,9);open('/tmp/app/heart.bin','wb').write(gz);json.dump(out,open('/tmp/app/heart.json','w'),separators=(',',':'));print(len(blob),len(gz))
