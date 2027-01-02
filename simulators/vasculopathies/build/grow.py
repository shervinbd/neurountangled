import numpy as np,pickle,json
from scipy.ndimage import gaussian_filter1d as g1
from scipy.spatial import cKDTree
rng=np.random.default_rng(11)
B=pickle.load(open('B.pkl','rb'))
a,b=B[26]['p'],B[13]['p'];d=cKDTree(b).query(a)[0];cut=np.where((d<3)&(np.arange(len(a))>20))[0]
if len(cut):B[26]['p']=a[:cut[0]-1];B[26]['r']=B[26]['r'][:cut[0]-1]
for i,b in enumerate(B):
    if b['par']<0:print(i,b['lab'],b['side'],len(b['p']),b['p'][0].round(),b['p'][-1].round())
# left vertebral ends just short of the basilar: join it
bt=B[28]['p'];
for i,b in enumerate(B):
    if b['par']<0 and b['lab']=='V' and i!=28:
        e=b['p'][-1];D=np.linalg.norm(bt-e,axis=1)+1e3*(bt[:,2]<e[2]+3);k=D.argmin();print('VB',i,e,bt[k],D[k]);t=np.linspace(0,1,8)[1:,None];q=e+(bt[k]-e)*t;n=len(b['p']);b['p']=np.vstack([b['p'],q]);s=g1(b['p'],2,axis=0,mode='nearest');b['p'][n-6:-1]=s[n-6:-1];b['r']=np.r_[b['r'],np.full(7,b['r'][-3:].mean())]
TERM={'R':np.array([200,230,156.]),'L':np.array([142,229,155.])};MB={'R':np.array([242,250,160.]),'L':np.array([99,246,160.])}
# territory of every node -------------------------------------------------
def lab(b):
    p=b['p'];n=len(p);s=b['side']
    if b['lab']=='E':return ['E']*n
    if b['lab']=='V':
        out=[]
        for q in p:
            if q[2]<88:out.append('V')
            elif q[2]<134 and abs(q[0]-172)<9 and 205<q[1]<225 :out.append('B')
            elif q[2]<131 and q[1]<222 and b['par']>=0:out.append('C')
            else:out.append('P')
        return out
    t=TERM[s];o=[];st=B[b['par']]['L'][b['at']] if b['par']>=0 else 'I'
    for q in p:
        if st=='I' and q[2]>150 and np.linalg.norm(q-t)<5:
            st='T'
        elif st=='T' and np.linalg.norm(q-t)>5:
            st='A' if abs(q[0]-171)<abs(t[0]-171) else 'M'
        o.append('I' if st=='T' else st)
    return o
for b in B:
    b['L']=lab(b)
    if b['par']>=0 and b['lab']=='I' :b['L'][0]=b['L'][1]
def add(p,L,side,par,at,r=None):B.append(dict(p=p,r=r,L=[L]*len(p),side=side,par=par,at=at,lab=L,new=True));return len(B)-1
# brain surface: ellipsoid fitted to the scanned part of this brain ---------
C=np.array([172,184,172.]);S=np.array([131,157,150.])
def surf(n):
    u=rng.normal(size=(n,3));u/=np.linalg.norm(u,axis=1)[:,None];return u
def pts(kind,side,n):
    sg=1 if side=='R' else -1;o=[]
    while len(o)<n:
        u=surf(1)[0]
        if kind in('M','PC','AS'):
            u[0]=abs(u[0])*sg;q=C+u*S*rng.choice([.93,.86,.97]);
            ax=abs(q[0]-172)
            if kind=='M' and (ax<48 or q[2]<128 or (q[1]<75) or (q[2]<165 and q[1]<120)):continue
            if kind=='PC' and not((q[1]<95 and q[2]<225 and q[2]>140) or (ax<95 and q[2]<140 and q[2]>120 and q[1]<200)):continue
            if kind=='AS' and not(ax<52 and q[2]>200 and q[1]>95):continue
        else:
            rr=np.sqrt(rng.uniform(0.12,.92));th=rng.uniform(0,2*np.pi);q=np.array([172+sg*rng.uniform(4,9),C[1]+S[1]*rr*np.cos(th),C[2]+S[2]*rr*np.sin(th)])
            if kind=='A' and not(q[2]>205-(q[1]-184)*.35 and q[1]>85 and np.hypot(q[1]-190,(q[2]-185)*1.2)>42):continue
            if kind=='PM' and not(q[1]<105 and 135<q[2]<235):continue
        o.append(q)
    return np.array(o)
def grow(seeds,att,L,side,step=3.2,kill=7.5,infl=95):
    """space colonization: seeds are (branch,node index) already in the tree"""
    N=[B[i]['p'][k] for i,k in seeds];par=[None]*len(N);dirs=[None]*len(N)
    for j,(i,k) in enumerate(seeds):
        p=B[i]['p'];k0=max(0,k-4);t=p[k]-p[k0] if k>0 else p[1]-p[0];dirs[j]=t/(np.linalg.norm(t)+1e-9)
    A=att.copy();kids={}
    for it in range(260):
        if not len(A):break
        T=cKDTree(np.array(N));d,ix=T.query(A);A=A[d>kill];ix=ix[d>kill];d=d[d>kill]
        if not len(A):break
        grew=0;ok=d<infl if it<40 else d<1e9
        for j in np.unique(ix[ok]):
            v=A[(ix==j)&ok]-N[j];v=(v/np.linalg.norm(v,axis=1)[:,None]).sum(0);v/=np.linalg.norm(v)+1e-9
            nd=v*.55+dirs[j]*.75+rng.normal(size=3)*.24;nd/=np.linalg.norm(nd);q=N[j]+nd*step
            e=(q-C)/S;l=np.linalg.norm(e)
            if l>.985:q=C+e/l*.985*S
            if len(kids.get(j,[]))>=2 or (kids.get(j) and min(np.linalg.norm(q-N[c]) for c in kids[j])<step*.8):continue
            N.append(q);par.append(j);dirs.append(nd);kids.setdefault(j,[]).append(len(N)-1);grew+=1
        if not grew:break
    ns=len(seeds);dep=[1]*len(N)
    for i in range(len(N)-1,ns-1,-1):dep[par[i]]=max(dep[par[i]],dep[i]+1)
    st=[(j,None) for j in range(ns)]
    while st:
        j,br=st.pop();cs=sorted(kids.get(j,[]),key=lambda c:-dep[c])
        for c in cs:
            line=[j,c];q=c
            while True:
                k=sorted(kids.get(q,[]),key=lambda e:-dep[e])
                if not k:break
                line.append(k[0]);q=k[0]
            if len(line)<4:continue
            p=np.array([N[i] for i in line]);p2=g1(p,1.4,axis=0,mode='nearest');p2[0]=p[0]
            pb,at=(seeds[j] if j<ns else where[j]);bi=add(p2,L,side,pb,at)
            for m,i in enumerate(line[1:],1):where[i]=(bi,m)
            for i in line[1:]:
                for e in sorted(kids.get(i,[]),key=lambda e:-dep[e])[1:]:pending.append((i,e))
        while pending:
            i,e=pending.pop();line=[i,e];q=e
            while True:
                k=sorted(kids.get(q,[]),key=lambda e:-dep[e])
                if not k:break
                line.append(k[0]);q=k[0]
            if len(line)<4:continue
            p=np.array([N[x] for x in line]);p2=g1(p,1.4,axis=0,mode='nearest');p2[0]=B[where[i][0]]['p'][where[i][1]]
            bi=add(p2,L,side,*where[i])
            for m,x in enumerate(line[1:],1):where[x]=(bi,m)
            for x in line[1:]:
                for y in sorted(kids.get(x,[]),key=lambda y:-dep[y])[1:]:pending.append((x,y))
where={};pending=[]
ends=lambda L,s,f=lambda q:True:[(i,len(b['p'])-1) for i,b in enumerate(B) if b['L'][-1]==L and b['side']==s and not b.get('new') and f(b['p'][-1])]
for s in 'RL':
    where.clear();grow(ends('M',s),pts('M',s,640),'M',s)
    where.clear();grow(ends('A',s),np.vstack([pts('A',s,170),pts('AS',s,120)]),'A',s)
    # posterior cerebral: right branches lie at x>172
    e=[(i,len(b['p'])-1) for i,b in enumerate(B) if b['L'][-1]=='P' and not b.get('new') and (b['p'][-1][0]>172)==(s=='R')]
    where.clear();grow(e,np.vstack([pts('PC',s,190),pts('PM',s,60)]),'P',s)
for b in B:
    if b['L'][-1]=='P' and b.get('new'):b['side']='R' if b['p'][-1][0]>172 else 'L'
def path(P,n):  # smooth path through points
    P=np.array(P,float);t=np.linspace(0,len(P)-1,n);q=np.stack([np.interp(t,range(len(P)),P[:,i]) for i in range(3)],1);r=g1(q,n/len(P)/2.2,axis=0,mode='nearest');r[0]=P[0];r[-1]=P[-1];return r
# lenticulostriates and the moyamoya network (zero width until disease)
for s,sg in(('R',1),('L',-1)):
    for i,b in enumerate(B):
        if b['side']==s and not b.get('new') and b['par']==-1 and b['L'][0]=='I':
            M=[k for k in range(len(b['p'])) if b['L'][k]=='M'][:22];Ti=[k for k in range(len(b['p'])) if b['L'][k]=='I'][-14:]
            for j in range(6):
                k=M[2+j*3];p=b['p'][k];w=p+np.array([sg*rng.uniform(-4,6),rng.uniform(-10,-2),18]);e=p+np.array([sg*(6+j*1.5),rng.uniform(-26,0),rng.uniform(34,48)])
                add(path([p,p+[0,-2,8],w,e],18),'S',s,i,k)
            for j in range(64):
                k=rng.choice(M[:12]+Ti);p=b['p'][k];e=p+np.array([sg*rng.uniform(-14,22),rng.uniform(-30,10),rng.uniform(14,52)]);n=5;w=[p]
                for f in np.linspace(0,1,n+2)[1:]:w.append(p+(e-p)*f+rng.normal(size=3)*np.array([5.5,5,4.5]))
                add(path(w,16),'N',s,i,int(k))
# neck: internal and external carotids meet below the scan, vertebrals run down the spine
for i,b in list(enumerate(B)):
    if b['par']!=-1 or b.get('new'):continue
    p0=b['p'][0];sg=1 if p0[0]>172 else -1;b['p']=b['p'][1:];b['r']=b['r'][1:];b['L']=b['L'][1:];p0=b['p'][0]
    for c in B:
        if c['par']==i:c['at']=max(0,c['at']-1)
    if b['L'][0]=='I':P=[[172+sg*62,222,-190],[172+sg*60,222,-130],[172+sg*56,214,-105],[172+sg*50,218,-60],[p0[0]+sg*2,p0[1]-3,-22],p0];L='I'
    elif b['L'][0]=='V':P=[[172+sg*44,190,-190],[172+sg*36,184,-130],[172+sg*37,188,-90],[172+sg*36,186,-45],[p0[0]+sg*3,p0[1]-6,-14],p0];L='V'
    else:P=[[172+sg*57,215,-108],[172+sg*50,236,-88],[172+sg*62,246,-40],p0];L='E'
    q=path(P,int(sum(np.linalg.norm(np.diff(np.array(P,float),axis=0),axis=1))/2.4))[:-1];n=len(q)
    r1=b['r'][:6].mean();r=np.full(n,r1)
    if L=='I':
        z=q[:,2];r=np.where(z<-118,6.2,np.where(z<-88,5.6-(z+118)/30*1.2,0));r=np.where(r==0,np.interp(z,[-88,-40,0],[4.4,4.3,r1]),r);r=g1(r,2)
    b['p']=np.vstack([q,b['p']]);sm=g1(b['p'],2.5,axis=0,mode='nearest');lo,hi=max(1,n-9),min(len(b['p'])-1,n+7);w=np.clip(np.minimum(np.arange(lo,hi)-lo,hi-np.arange(lo,hi))/4,0,1)[:,None];b['p'][lo:hi]=b['p'][lo:hi]*(1-w)+sm[lo:hi]*w;b['r']=np.r_[r,b['r']];b['L']=(['K' if (L=='I' and z<-104) else L for z in q[:,2]])+b['L']
    for c in B:
        if c['par']==i:c['at']+=n
# scalp branches of the superficial temporal arteries
for i,b in list(enumerate(B)):
    if b['L'][-1]=='E' and b['p'][-1][2]>180:
        p=b['p'][-1];sg=1 if p[0]>172 else -1;s=b['side']
        for fy in(60,10,-55):
            w=[p]
            for f in np.linspace(.15,1,8):
                e=np.array([sg*np.cos(f*1.05),fy/150*f*1.3,np.sin(f*1.05)*.95+.1]);e/=np.linalg.norm(e);w.append(np.array([172,184,185])+e*np.array([146,172,150])+rng.normal(size=3)*2.5)
            add(path(w,48),'E',s,i,len(b['p'])-1)
            j=len(B)-1
            for h in(12,22,32):  # transdural twigs, drawn only in late moyamoya
                p1=B[j]['p'][h];add(path([p1,p1+(C-p1)*.1+rng.normal(size=3)*5,p1+(C-p1)*.2+rng.normal(size=3)*9,p1+(C-p1)*.22+rng.normal(size=3)*16],14),'D',s,j,h)
# communicating artery and a berry aneurysm on it (zero width until subarachnoid hemorrhage)
ra=B[13]['p'];la=B[26]['p'];D=np.linalg.norm(ra[:,None]-la[None],axis=2)+40*((ra[:,None,2]>172)|(ra[:,None,2]<160));i,j=np.unravel_index(D[6:,6:].argmin(),D[6:,6:].shape);i+=6;j+=6
print('acom',ra[i],la[j]);k=add(path([ra[i],(ra[i]+la[j])/2+[0,1,0],la[j]],6),'O','R',13,int(i));m=(ra[i]+la[j])/2
B.append(dict(p=path([m,m+[1,5,3],m+[2,11,6],m+[2,14,7]],12),r=None,L=['X']*12,side='R',par=k,at=3,lab='X',new=True))
# radii of grown branches: thin twigs, wider toward the trunk
kids={}
for i,b in enumerate(B):kids.setdefault(b['par'],[]).append(i)
def flow(i):
    b=B[i];n=len(b['p']);f=np.full(n,1.);
    for c in kids.get(i,[]):f[:B[c]['at']+1]+=flow(c)*.8
    b['f']=f;return f[0]
for i in kids[-1]:flow(i)
for i,b in enumerate(B):
    if b['r'] is None:
        L=b['L'][0]
        if L in'SO':r=np.linspace(.42,.3,len(b['p'])) if L=='S' else np.full(6,1.1)
        elif L in'ND':r=np.linspace(.8,.45,len(b['p']))
        elif L=='X':r=np.array([1.2,1.6,2.4,3.6,4.6,5.2,5.3,5.1,4.5,3.4,2,0.3])
        elif L=='E':r=np.linspace(1.15,.55,len(b['p']))
        else:
            r=.62*b['f']**.36;r=np.minimum(r,B[b['par']]['r'][min(b['at'],len(B[b['par']]['r'])-1)]*.92);r=g1(np.minimum.accumulate(r),2)
        b['r']=r
    elif b['L'][-1] in 'MAP':pass
# path length from the circle of Willis, used to make disease move inward or outward
for i,b in enumerate(B):
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(b['p'],axis=0),axis=1))]*.5;b['len']=l
for i,b in enumerate(B):
    P=b['par']
    if P<0:b['d']=b['len'].copy()
    else:b['d']=B[P]['d'][min(b['at'],len(B[P]['d'])-1)]+b['len']
root0={}
for i,b in enumerate(B):
    k=i
    while B[k]['par']>=0:k=B[k]['par']
    b['root']=k
for k in set(b['root'] for b in B):
    L=B[k]['L']
    if L[-1] in 'MA' :z=[j for j,x in enumerate(L) if x=='I'][-1];root0[k]=B[k]['d'][z]
    elif k==28:z=[j for j,x in enumerate(L) if x=='B'][-1];root0[k]=B[k]['d'][z]
    else:root0[k]=0
O=np.array([172,215,150.]);out=dict(note='x right, y front, z up, in 1/20 mm. t: territory per node. d: mm of artery beyond the circle of Willis.',b=[])
tot=0
for i,b in enumerate(B):
    p=np.round((b['p']-O)*.5*20).astype(int);tot+=len(p)
    out['b'].append(dict(p=p.ravel().tolist(),r=np.round(np.asarray(b['r'])*.5*100).astype(int).tolist(),t=''.join(b['L']),s=b['side'],a=[b['par'],int(b['at'])],d=[round(float(x-root0[b['root']]),0) for x in b['d'][[0,-1]]],n=1 if b.get('new') else 0))
json.dump(out,open('vessels.json','w'),separators=(',',':'));import os;print(len(B),tot,os.path.getsize('vessels.json'))
from PIL import Image,ImageDraw
I=Image.new('L',(1500,1000),235);d=ImageDraw.Draw(I)
for b in B:
    if b['L'][0] in 'NDX':continue
    p=b['p'];r=b['r']
    for k in range(len(p)-1):
        w=max(1,int(round(r[k]*3)));d.line([(700-2*(p[k][0]-0),2*(330-p[k][2])*.95),(700-2*p[k+1][0],2*(330-p[k+1][2])*.95)],fill=60,width=w);d.line([(1500-2*(p[k][1]),2*(330-p[k][2])*.95),(1500-2*p[k+1][1],2*(330-p[k+1][2])*.95)],fill=60,width=w)
I.save('/tmp/g.png')
