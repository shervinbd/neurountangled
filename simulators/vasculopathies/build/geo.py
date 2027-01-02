import numpy as np,pickle,json
from scipy import ndimage as nd
from scipy.ndimage import map_coordinates as mc,gaussian_filter1d as g1
from skimage.graph import route_through_array
rng=np.random.default_rng(7)
v=np.load('v.npy');g=np.load('g.npy');g2=nd.gaussian_filter(g,1.2);R=pickle.load(open('paths3.pkl','rb'))
def snap(p,r=3):
    a=[int(c)-r for c in p];s=g2[a[0]:p[0]+r+1,a[1]:p[1]+r+1,a[2]:p[2]+r+1];i=np.unravel_index(s.argmax(),s.shape);return tuple(int(a[k]+i[k]) for k in range(3))
def route(ps):
    out=[]
    for a,b in zip(ps,ps[1:]):
        lo=np.minimum(a,b)-6;hi=np.maximum(a,b)+7;lo=np.maximum(lo,0);hi=np.minimum(hi,g.shape);s=g2[tuple(slice(i,j) for i,j in zip(lo,hi))]
        q,_=route_through_array(1/(.02+np.clip((s-1)/3.5,0,1)**2),tuple(np.array(a)-lo),tuple(np.array(b)-lo),geometric=True);q=np.array(q)+lo;out+=list(q if not out else q[1:])
    return np.array(out)
W={'IR':[(196,236,125),(195,250,139),(192,254,147),(191,246,154),(200,230,156)],'IL':[(146,236,125),(143,252,138),(146,257,147),(152,249,154),(142,229,155)]}
ALL={}
for k,o in R.items():
    if k[0]=='I':
        cav=[snap(p) for p in W[k]];base=dict((n,p) for n,p in o if n!='auto')['term'];i=np.argmin(((base-np.array(cav[0]))**2).sum(1));ica=np.vstack([base[:i],route(cav)]);T=np.array(cav[-1]);new=[('ica',ica)]
        for n,p in o:
            if n=='term':continue
            if ((p[:,1]>262)&(p[:,2]<157)).any():continue
            d=((p-T)**2).sum(1);j=np.argmin(d)
            if d[j]>60:continue
            # leave the trunk for good after the last pass near the terminus
            near=np.where(d<30)[0];new.append((n,np.vstack([ica,p[(near[-1] if len(near) else j)+1:]])))
        ALL[k]=new
    else:ALL[k]=o
# merge paths into trees of branches
def build(paths):
    par={};order=[]
    for n,p in paths:
        prev=None
        for q in map(tuple,p.astype(int)):
            if q not in par:par[q]=prev;order.append(q)
            prev=q
    kids={}
    for q in order:kids.setdefault(par[q],[]).append(q)
    depth={}
    for q in reversed(order):depth[q]=1+max([depth[c] for c in kids.get(q,[])],default=0)
    br=[];st=[(kids[None][0],None,None)]
    while st:
        q,pb,pn=st.pop();line=[pn] if pn else [];i=len(br);br.append(None)
        while True:
            line.append(q);c=sorted(kids.get(q,[]),key=lambda c:-depth[c])
            if not c:break
            for e in c[1:]:
                if depth[e]>=14:st.append((e,i,q))
            q=c[0]
        br[i]=dict(p=np.array(line,float),par=pb,at=pn)
    return br
def center(p,keep0):
    q=p.copy()
    for _ in range(6):
        off=np.zeros_like(q);ws=0;m=np.zeros(len(q))
        for d in np.stack(np.meshgrid(*[[-2,-1,0,1,2]]*3),-1).reshape(-1,3):
            w=mc(g2,(q+d).T,order=1,mode='nearest')**4;off+=w[:,None]*d;m+=w
        q+=.6*off/m[:,None];s=g1(q,2,axis=0,mode='nearest')
        if keep0:s[0]=p[0]
        q=s
    return q
def resample(p,step=2.0):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];n=max(3,int(L[-1]/step)+1);t=np.linspace(0,L[-1],n);return np.stack([np.interp(t,L,p[:,i]) for i in range(3)],1)
def radius(p):
    t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]+1e-9;a=np.where(abs(t[:,2:3])<.8,[[0,0,1.]],[[1.,0,0]]);n=np.cross(t,a);n/=np.linalg.norm(n,axis=1)[:,None];b=np.cross(t,n)
    pk=mc(g,p.T,order=1,mode='nearest');th=1+.45*(np.maximum(pk,1.5)-1);rs=np.arange(0,8,.25);O=[]
    for an in np.linspace(0,2*np.pi,12,endpoint=False):
        d=np.cos(an)*n+np.sin(an)*b;s=np.stack([mc(g,(p+r*d).T,order=1,mode='nearest') for r in rs]);below=s<th;O.append(np.where(below.any(0),rs[below.argmax(0)],8))
    return np.median(O,0)
B=[]
def add(p,r,lab,side,par=-1,at=0):B.append(dict(p=p,r=r,lab=lab,side=side,par=par,at=at));return len(B)-1
for k,paths in ALL.items():
    br=build(paths);idx={}
    side=k[1]
    for i,b in enumerate(br):
        if b is None:continue
        kp=b['par'] is not None;p=resample(center(b['p'],False))
        if kp:
            P=B[idx[b['par']]]['p'];at=int(np.argmin(((P-b['at'])**2).sum(1)));p=np.vstack([P[at],p[2:]]) if len(p)>4 else np.vstack([P[at],p])
        r=np.clip(g1(nd.median_filter(radius(p),5,mode='nearest'),2,mode='nearest'),.55,5.2)
        if kp:r=np.minimum(r,B[idx[b['par']]]['r'][at]*.95)
        idx[i]=add(p,r,k[0],side,idx[b['par']] if kp else -1,at if kp else 0)
print(len(B),[(i,b['lab'],b['side'],len(b['p']),b['par'],[int(x) for x in b['p'][0]],[int(x) for x in b['p'][-1]],round(float(b['r'].mean()),2)) for i,b in enumerate(B)])
pickle.dump(B,open('B.pkl','wb'))
