# Builds everything the page loads: five real MRI volumes, brain meshes, and lesions written into the voxels.
import numpy as np,json,gzip,base64,trimesh,fast_simplification,os
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage import measure
from PIL import Image
rng=np.random.default_rng(5);sp=.75
D=np.load('vol.npz');G=np.load('seg0.npz');org0=D['org']-np.array([0,1,9.]) # AC at 0,0,0
V0=G['V'];c0=G['c']
# tidy brain mask: drop bridges to orbit/petrous, keep largest part
c=nd.binary_opening(c0,structure=nd.generate_binary_structure(3,1),iterations=3);l,k=nd.label(c);c=l==np.bincount(l[l>0]).argmax();c=nd.binary_dilation(c,iterations=3)&c0;l,k=nd.label(c);c=l==np.bincount(l[l>0]).argmax()
c=nd.binary_fill_holes(c)
pad=lambda m,n:np.pad(m,n)
hull=nd.distance_transform_edt(~pad(c,20))<13;hull=(nd.distance_transform_edt(hull)>13)[20:-20,20:-20,20:-20]|c;hull=nd.binary_fill_holes(hull)
near=nd.distance_transform_edt(~hull)*sp
z=np.arange(c.shape[2])*sp+org0[2]
keep=near<22
ix=np.where(keep.any((1,2)))[0];iy=np.where(keep.any((0,2)))[0];iz=np.where(keep.any((0,1))&(z>-64))[0]
sl=tuple(slice(i[0],i[-1]+1) for i in(ix,iy,iz));org=org0+np.array([s.start for s in sl])*sp
c,hull,near,V0=[a[sl] for a in(c,hull,near,V0)];dim=c.shape;print('dim',dim,'org',org)
be=nd.binary_erosion(c,iterations=2);S1=nd.gaussian_filter(V0.astype('float32'),.8);WM=(S1>172)&be
def norm(k,med,gam=1.):
    v=np.maximum(D[k][sl],0);v=v/np.median(v[WM]);v=v**gam*med
    return v
fade=np.clip((22-near)/3,0,1)
VOL={'SWI':norm('spos',150,1.35),'T2*':nd.gaussian_filter(norm('mg',150,1.5),(.75,.75,.5)),'T2':norm('t2',74,1.08),'FLAIR':norm('fl',118,1.15),'T1':V0*.98}
lo=nd.gaussian_filter
for q in VOL:
    v=VOL[q]
    if q in('SWI','T2*'): # even out the remaining coil shading
        w=be.astype('float32');b=lo(np.where(be,np.clip(v,60,220),0),14)/np.maximum(lo(w,14),1e-3);b=np.where(b>0,b,150);v=v*np.clip(150/np.maximum(b,80),.7,1.5)
    h=np.percentile(v[hull],99.8);v=np.where(v>200,200+(v-200)*55/max(60,h*1.3-200),v);VOL[q]=np.clip(v*fade,0,255).astype('float32');print(q,'wm',np.median(VOL[q][WM]),'gm',np.median(VOL[q][be&(S1>105)&(S1<130)]),'csf',np.median(VOL[q][hull&(S1<50)]))
X,Y,Z=[a.astype('float32') for a in np.meshgrid(*[np.arange(n)*sp+o for n,o in zip(dim,org)],indexing='ij')]
P=np.stack([X,Y,Z],-1)
I=lambda p:tuple(np.round((np.asarray(p[:3])-org)/sp).astype(int))
# ---- deep nuclei
def ell(cn,r):return ((np.abs(X)-cn[0])/r[0])**2+((Y-cn[1])/r[1])**2+((Z-cn[2])/r[2])**2<1
S2=nd.gaussian_filter(V0.astype('float32'),1.3)
def clean(m):
    m=nd.binary_opening(m,iterations=1);l,k=nd.label(m);o=np.zeros_like(m)
    for s in(-1,1):
        q=l*(X*s>0);b=np.bincount(q[q>0]) if (q>0).any() else [0];o|=(l==np.argmax(b))&(X*s>0)
    return nd.binary_closing(o,iterations=2)
put=clean(ell((25,3,1),(8.5,18,13))&(S2>98)&(S2<163));caud=clean((ell((13,13,8),(7,13,13))|ell((15,-1,18),(5.5,14,7)))&(S2>98)&(S2<160))
thal=clean(ell((11,-17,7),(11.5,15,9.5))&(S2>105)&(S2<190)&(np.abs(X)>1.5));pal=clean(ell((18,-3,-1),(7,9,6.5))&~nd.binary_dilation(put)&(S2>140)&(np.abs(X)>11))
for n,m in dict(thal=thal,put=put,caud=caud,pal=pal).items():print(n,round(m.sum()*sp**3))
deep=thal|put|caud|pal
low=(S1<72)&hull&(np.abs(X)<38)&(Y>-62)&(Y<40)&(Z>-24)&(Z<36);l,k=nd.label(nd.binary_erosion(low));vent=np.zeros_like(low);cc=np.bincount(l.ravel());cc[0]=0
for s in(-1,1):
    q=ell((9,10,16),(9,14,10))&(X*s>0)&(l>0);vent|=l==np.bincount(l[q]).argmax()
vent=nd.binary_dilation(vent)&low;print('vent ml',vent.sum()*sp**3/1000)
infra=((Y<-36)&(Z<-10-np.abs(X)*.36-np.maximum(0,-Y-55)*.30))|((Y<-10)&(Z<-14)&(np.abs(X)<17))
sup=c&~infra
dist=nd.distance_transform_edt(hull)*sp;kdeep=nd.distance_transform_edt(~(deep|vent))*sp
# ---- noise fields
def nf(s):
    n=nd.gaussian_filter(rng.standard_normal(dim).astype('float32'),s);return n/n.std()
n1,n2,n5,n3=nf(.6),nf(1.8),nf(6),nf(3.4)
sig=lambda x:1/(1+np.exp(-np.clip(x,-30,30)))
def lobe(p):
    x,y,z=p[:3]
    if y<-70 and z<36 or y<-80:return'occipital'
    if abs(x)>27 and z<4+max(0,-y-20)*.25 and y>-70 and y<20:return'temporal'
    if y<-22-(56-z)*.12:return'parietal'
    return'frontal'
def snap(p,m,R=25):
    q=np.argwhere(m[tuple(slice(max(0,i-int(R/sp)),i+int(R/sp)) for i in I(p))]);b=np.array([max(0,i-int(R/sp)) for i in I(p)]);q=(q+b)*sp+org;return q[np.linalg.norm(q-np.array(p[:3]),axis=1).argmin()]
PATCH=[]
STG=[] # patches for the other hematoma and subarachnoid ages, loaded by the page only when asked for
def put_patch(id,box,vals,under=None,late=False): # vals: seq -> array for that box; stores 0 where unchanged (against `under`, if a layer lies below)
    st=5. if late else 2.5
    r={'id':id,'b':[int(s.start) for s in box],'n':[int(s.stop-s.start) for s in box],'q':{}}
    for q,v in vals.items():
        base=VOL[q][box];v=np.clip(np.where(near[box]>1.5,base,v),1,255);d=np.abs(v-(base if under is None else under[q]))>3
        if d.sum()<4:continue
        a=np.where(d,np.maximum(1,np.round(v/st)*st),0).astype(np.uint8);r['q'][q]=a
    (STG if late else PATCH).append(r)
def box(p,R):
    i=I(p);n=int(np.ceil(R/sp));return tuple(slice(max(0,a-n),min(d,a+n+1)) for a,d in zip(i,dim))
def bleed(id,p,r):
    B=box(p,r*2.4+1.5);d=P[B]-np.array(p,'float32');A=np.linalg.qr(rng.standard_normal((3,3)))[0]*rng.uniform(.82,1.2,3);e=np.linalg.norm(d@A,axis=-1)+.22*r*n2[B]*.6
    o={}
    for q,k,v in(('SWI',1.5,9),('T2*',1.12,30),('T2',.8,40),('FLAIR',.8,70)):
        a=sig((r*k-e)/.26)*(1 if q[-1] in'I*' else .45);b=VOL[q][B];o[q]=b+(v+4*np.abs(n1[B])-b)*a
    put_patch(id,B,o)
cs=lambda b,v,a:b+(v-b)*a
ICHM={}
def hema(id,p,r,ax,dp=False):
    B=box(p,r*2.3);d=P[B]-np.array(p,'float32');A=np.linalg.qr(rng.standard_normal((3,3))*.25+np.eye(3))[0]
    e=np.linalg.norm((d@A)/np.array(ax),axis=-1)/r;e=e*(1+.0)+.17*n5[B]+.12*n3[B]+.03*n2[B]
    inn=hull[B]&(near[B]<=0);e=np.where(inn,e,9);cor=nd.gaussian_filter((e<1).astype('float32'),.7) # mm-soft edge
    H=e<1;l,k=nd.label(H);H=nd.binary_fill_holes(l==np.bincount(l[l>0]).argmax());dd=nd.gaussian_filter((nd.distance_transform_edt(~H)-nd.distance_transform_edt(H)).astype('float32'),.9)*sp # + outside
    a=sig(-(dd+.1)/.42)
    # edema creeps along white matter
    w=(S1[B]>150)&c[B]|H;ed=np.full(H.shape,99.,'float32');cur=H.copy();st=nd.generate_binary_structure(3,1)
    for i in range(1,17):
        nx=nd.binary_dilation(cur,st)&w;ed[nx&~cur]=i*sp*.85;cur=nx
    L=r*.42+1.6*n5[B]+.8*n2[B];E=nd.gaussian_filter(sig((L-ed)/1.1)*(w&~H),.8)*(1-a);rim=np.exp(-((dd+.9)/1.0)**2);lvl=np.clip((d[...,1]/r),-1,1)
    b={q:VOL[q][B] for q in VOL};EV={'FLAIR':205+7*n1[B]+8*n2[B],'T2':158+7*n1[B]+8*n2[B],'T1':158+5*n1[B],'SWI':168.,'T2*':176.};EA={'FLAIR':.92,'T2':.9,'T1':.8,'SWI':.4,'T2*':.6}
    noise=20*n3[B]+12*n2[B]+6*n1[B]
    for g in(2,0,1,3,4): # ages: 0 hyperacute, 1 acute, 2 early subacute (default), 3 late subacute, 4 chronic. Signal follows Weerink et al. 2023, Table 2
        dg=dd+(.42*r if g==4 else 0);Lg={0:r*.16+.6,1:r*.34+1.2,2:r*.42+1.6,3:r*.25+1,4:3.6}[g]+(1.6*n5[B]+.8*n2[B])*(1 if g in(1,2) else .5)
        if g==4: # no swelling any more: a scar around a shrunken cavity
            Eg=nd.gaussian_filter(sig((Lg-dg)/.8)*(c[B]&(S1[B]>120)).astype('float32'),.6)*sig(dg/.4)
        else:Eg=nd.gaussian_filter(sig((Lg-ed)/1.1)*(w&~H),.8)*(1-a)
        ag=a if g!=4 else sig(-(dg+.1)/.42);R=lambda at,wd:np.exp(-((dg+at)/wd)**2);u={q:cs(b[q],EV[q],Eg*EA[q]*(.95 if g==4 else 1)) for q in b};o={}
        if g==4:u['SWI'],u['T2*']=b['SWI'],b['T2*']
        bs,bt=sig(-(dg-1.5)/.4),sig(-(dg-.6)/.45)
        if g==2:
            o['FLAIR']=cs(u['FLAIR'],np.clip(66+20*n3[B]+12*n2[B]+7*n1[B]-34*rim,10,130),a)
            o['T2']=cs(u['T2'],np.clip(68+22*n3[B]+14*n2[B]+6*n1[B]-48*rim,8,150),a)
            o['T1']=cs(u['T1'],128+10*n2[B]+5*n1[B]+88*np.exp(-((dd+1.9)/1.7)**2),a)
            o['SWI']=cs(u['SWI'],np.clip(34+20*n3[B]+14*n2[B]+6*n1[B],4,100)*(1-.95*np.exp(-((dd+.4)/1.9)**2))+3,bs)
            o['T2*']=cs(u['T2*'],np.clip(60+24*n3[B]+12*n2[B]+5*n1[B],16,135)*(1-.85*np.exp(-((dd+.5)/1.4)**2))+8,bt)
        else:
            q0={0:dict(T1=(124,.35),T2=(168,.7),FLAIR=(172,.7),SWI=(186,.6),T=(186,.6)),1:dict(T1=(116,.35),T2=(26,.45),FLAIR=(34,.45),SWI=(12,.3),T=(20,.4)),
                3:dict(T1=(226,.45),T2=(192,.6),FLAIR=(206,.5),SWI=(204,.6),T=(192,.6)),4:dict(T1=(38,.3),T2=(226,.4),FLAIR=(24,.3),SWI=(128,1.3),T=(150,1.1))}[g];q0['T2*']=q0.pop('T')
            rm={0:dict(T2=(.5,.8,.45),FLAIR=(.5,.8,.4),SWI=(-.1,1.0,.95),T=(.1,.8,.85),T1=(0,1,0)),1:dict(T2=(0,1,0),FLAIR=(0,1,0),SWI=(0,1,0),T=(0,1,0),T1=(0,1,0)),
                3:dict(T2=(.3,1.1,.85),FLAIR=(.3,1.1,.8),SWI=(-.2,1.9,.98),T=(.1,1.5,.93),T1=(.2,.7,.35)),4:dict(T2=(-.3,1.3,.92),FLAIR=(-.3,1.3,.3),SWI=(-.3,2.1,.98),T=(-.1,1.7,.95),T1=(0,1,0))}[g];rm['T2*']=rm.pop('T')
            for q in b:
                m,k=q0[q];at,wd,dp_=rm[q];al=bs if q=='SWI' else bt if q=='T2*' else (sig(-(dg-.8)/.42) if g==4 and q in('T2','FLAIR') else ag)
                o[q]=cs(u[q],np.clip(m+k*noise,3,250)*(1-dp_*R(at,wd))+3,al)
        sfx='' if g==2 else f'@{g}';put_patch(id+'e'+sfx,B,{q:u[q] for q in('FLAIR','T2','T1','SWI','T2*')},late=g!=2);put_patch(id+sfx,B,o,under={q:np.round(u[q]) for q in u},late=g!=2)
    v,f,_,_=measure.marching_cubes(nd.gaussian_filter(np.pad(a,2),1.),.5);v=(v-2)*sp+np.array([s.start for s in B])*sp+org;ICHM[id]=trimesh.Trimesh(v,f)
sd=nd.gaussian_filter((nd.distance_transform_edt(~c)-nd.distance_transform_edt(c)).astype('float32'),.6)*sp # + in CSF
ventn=nd.binary_dilation(vent,iterations=4)
def sider(id,p,r,acute=False,late=False):
    B=box(p,r*1.25);d=np.linalg.norm(P[B]-np.array(p,'float32'),axis=-1)/r+.16*n5[B];g=sig((1-d)/.07)*(~ventn[B]);b={q:VOL[q][B] for q in VOL};o={}
    if acute:
        f=nd.gaussian_filter(g*sig((sd[B]-.0)/.3)*sig((dist[B]-2.2)/.5)*hull[B],.55);w=np.clip(.9+.14*n3[B]+.1*n2[B],.3,1.05)
        h={'FLAIR':cs(b['FLAIR'],206+10*n2[B]+6*n1[B],f*w),'SWI':cs(b['SWI'],120,f*.18),'T1':cs(b['T1'],104+8*n2[B],f*.7)};put_patch(id+'@0',B,h,late=True)
        o['FLAIR']=cs(b['FLAIR'],214+10*n2[B]+6*n1[B],f*w);o['SWI']=cs(b['SWI'],16+10*n2[B]+5*n1[B],np.clip(f*w*1.25,0,1));o['T2*']=cs(b['T2*'],40+14*n2[B],np.clip(f*w*1.1,0,1));o['T2']=cs(b['T2'],150+15*n2[B],f*.6);o['T1']=cs(b['T1'],108+8*n2[B],f*.8)
    else: # hemosiderin in the outermost cortex: two dark lines facing each other across a sulcus
        pat=np.clip(1.12+.2*n3[B]+.1*n2[B],.4,1)
        for q,wd,v,ce in(('SWI',1.15,6,-.1),('T2*',.92,22,-.1),('T2',.6,48,-.1)):
            a=np.exp(-np.abs((sd[B]-ce)/wd)**2.4)*g*pat*hull[B]*(1 if q!='T2' else .55);o[q]=cs(b[q],v+4*np.abs(n1[B]),a)
    put_patch(id,B,o,late=late)
# ---- where things go
PL={'ich':[[27,-72,14,14.5,'right occipital',(.95,1.2,.9)],[-32,36,18,11.5,'left frontal',(.9,1.15,1)],[46,-34,-8,9.5,'right temporal',(.85,1.3,.85)]],
 'dich':[[-26,-2,4,12.5,'left putamen',(.72,1.35,.95)]],
 'css':[[34,-24,54,18,'right central sulcus'],[-24,6,58,17,'left frontal'],[-30,-60,46,17,'left parietal'],[-18,-86,16,16,'left occipital']],
 'csah':[[32,-54,50,15,'right parietal']],
 'dcmb':[[12,-18,8,1.7,'right thalamus',thal],[-12,-21,9,1.6,'left thalamus',thal],[25,-2,4,1.45,'right putamen',put],[-13,13,8,1.5,'left caudate',caud],[18,-4,0,1.35,'right pallidum',pal],[3,-26,-28,1.6,'pons',c&(S1>150)&(Z<-20)]],
 'cbl':[[36,-66,-34,1.7,'right cerebellar cortex'],[-26,-76,-36,1.6,'left cerebellar cortex'],[2,-60,-27,1.45,'vermis'],[-42,-58,-34,1.6,'left cerebellar cortex']]}
FND={k:[] for k in PL}
inner=nd.binary_erosion(c,iterations=3)
for k,L in PL.items():
    for i,q in enumerate(L):
        p=np.array(q[:3],float)
        if k=='dcmb':p=snap(q,nd.binary_erosion(q[5],iterations=2))
        if k=='cbl':p=snap(q,inner&infra&(dist>3)&(dist<8) if abs(q[0])>9 else inner&infra)
        if k in('css','csah'):p=snap(q,(np.abs(sd)<.8)&hull&(dist>4))
        if k=='ich':p=snap(q,(S1>165)&inner&(dist>q[3]*.72)&(kdeep>q[3]*1.0+1))
        FND[k].append([*[round(float(a),2) for a in p],q[3],q[4]]);id=f'{k}{i}'
        if k in('ich','dich'):hema(id,p,q[3],q[5])
        elif k in('css','csah'):sider(id,p,q[3],k=='csah')
        else:bleed(id,p,q[3])
rs=rng.bit_generator.state # everything below draws from its own stream, so the lesions made so far keep their shape
print(FND)
# microbleeds: cortex/white matter junction, weighted to the back of the brain, clear of veins on SWI
vein=nd.minimum_filter(nd.gaussian_filter(VOL['SWI'],.6),size=7)<112
cand=np.argwhere(sup&inner&(S1>140)&(S1<188)&(dist>5)&(dist<22)&(kdeep>13)&~vein)[::3]*sp+org
cand=cand[(cand[:,2]>-26)&(cand[:,2]<56)&(np.abs(cand[:,0])>9)&~((cand[:,2]<-6)&(np.abs(cand[:,0])<24))]
W=np.array([{'occipital':3.6,'temporal':1.7,'parietal':1.4,'frontal':.7}[lobe(p)] for p in cand]);cm=[cand[np.linalg.norm(cand-np.array([26,-78,12]),axis=1).argmin()]]
while len(cm)<40:
    p=cand[rng.choice(len(cand),p=W/W.sum())]
    if min(np.linalg.norm(p-q) for q in cm)>8:cm.append(p)
CM=[]
for i,p in enumerate(cm):
    r=round(float(rng.choice([1.05,1.2,1.35,1.5,1.7,2.1],p=[.2,.25,.2,.15,.12,.08])),2) if i else 1.6;CM.append([*[round(float(a),2) for a in p],r,('left ' if p[0]<0 else 'right ')+lobe(p)]);bleed(f'cmb{i}',p,r)
# perivascular spaces: fine curved channels fanning from the ventricle roof through the centrum semiovale
dg=nd.distance_transform_edt(S1>168)*sp;cs0=np.argwhere(WM&sup&(Z>21)&(Z<43)&(np.abs(X)>13)&(Y>-58)&(Y<40)&(dg>1.8))*sp+org;PV=[];tube=np.full(dim,9.,'float32');tlow=tube.copy();NL=16
for s in(-1,1):
    cc=cs0[cs0[:,0]*s>0];w=np.exp(-((cc[:,2]-31)/2.3)**2);w/=w.sum();got=[]
    for _ in range(6000):
        p=cc[rng.choice(len(cc),p=w)]
        if got and min(np.linalg.norm((p-q)*[1,1,1.5]) for q in got)<2.9:continue
        t=p-np.array([13*s,p[1]*.5-6,p[2]-3]);t[2]=t[2]*.25+rng.normal(0,.6);t/=np.linalg.norm(t);h=rng.uniform(2,6.5);bd=np.cross(t,[0,0,1.])*rng.normal(0,.09)*h;u=np.linspace(-1,1,15)[:,None];L=p+t*h*u+bd*(u**2)
        ii=np.round((L-org)/sp).astype(int);v=S1[tuple(ii.T)]
        if v.min()<176:continue
        got.append(p);r=float(rng.choice([.42,.52,.65,.85],p=[.25,.35,.28,.12]));PV.append([*np.round(L[0],1).tolist(),*np.round(L[-1],1).tolist(),round(r,2)])
        lo_=np.maximum(ii.min(0)-3,0);hi=ii.max(0)+4;B=tuple(slice(a,b) for a,b in zip(lo_,hi));kd=cKDTree(p+t*h*np.linspace(-1,1,60)[:,None]+bd*(np.linspace(-1,1,60)[:,None]**2));t_=kd.query(P[B].reshape(-1,3))[0].reshape(P[B].shape[:3])/r;tube[B]=np.minimum(tube[B],t_)
        if len(got)<=NL:tlow[B]=np.minimum(tlow[B],t_)
        if len(got)>=80:break
    print('pvs',s,len(got))
def crossing(t,s): # separate bright channels on each axial slice, one side
    m=(t<1.6)&(X*s>0);n=[nd.label(m[:,:,k],np.ones((3,3)))[1] for k in range(dim[2])];k=int(np.argmax(n));return[int(n[k]),round(float(k*sp+org[2]),1)]
PVN={'pvl':[crossing(tlow,-1),crossing(tlow,1)],'pvs':[crossing(tube,-1),crossing(tube,1)]};print('worst slice count L,R',PVN)
R_=np.argwhere(tlow<4);B=tuple(slice(a,b+1) for a,b in zip(R_.min(0),R_.max(0)));a=np.exp(-(tlow[B]/1.5)**2)*np.clip(.86+.13*n2[B],.5,1.05)
put_patch('pvl',B,{'T2':cs(VOL['T2'][B],200,a),'FLAIR':cs(VOL['FLAIR'][B],84,a*.75),'T1':cs(VOL['T1'][B],104,a*.8)})
R_=np.argwhere(tube<4);B=tuple(slice(a,b+1) for a,b in zip(R_.min(0),R_.max(0)));a=np.exp(-(tube[B]/1.5)**2)*np.clip(.86+.13*n2[B],.5,1.05)
put_patch('pvs',B,{'T2':cs(VOL['T2'][B],200,a),'FLAIR':cs(VOL['FLAIR'][B],84,a*.75),'T1':cs(VOL['T1'][B],104,a*.8)})
MS=[];cw=np.argwhere(WM&sup&(dg>2)&(dg<5.5)&(Z>-2)&(Z<48)&(np.abs(X)>17)&(kdeep>9))*sp+org;f=np.zeros(dim,'float32');fl=None
while len(MS)<28:
    p=cw[rng.integers(len(cw))]
    if p[0]*(1 if len(MS)%2 else -1)>0 and all(np.linalg.norm(p-np.array(q[:3]))>10 for q in MS):
        r=round(float(rng.uniform(1.5,2.9)),2);MS.append([*[round(float(a),2) for a in p],r]);B=box(p,r*2.2);A=np.linalg.qr(rng.standard_normal((3,3)))[0]*rng.uniform(.75,1.25,3);e=np.linalg.norm((P[B]-p)@A,axis=-1)/r+.2*n2[B];f[B]=np.maximum(f[B],sig((1-e)/.17))
        if len(MS)==6:fl=f.copy()
for id,f in(('wml',fl),('wmh',f)):
    f=f*np.clip((S1-140)/25,0,1);R_=np.argwhere(f>.02);B=tuple(slice(a,b+1) for a,b in zip(R_.min(0),R_.max(0)))
    put_patch(id,B,{'FLAIR':cs(VOL['FLAIR'][B],203+7*n1[B],f[B]*.92),'T2':cs(VOL['T2'][B],140+5*n1[B],f[B]*.85),'T1':cs(VOL['T1'][B],150,f[B]*.7)})
# ---- additions: deep cerebellar bleeds, more fresh subarachnoid blood, siderosis beside a hematoma, look-alikes, inflammatory edema
rng=np.random.default_rng(11)
FND['cbd']=[]
for i,q in enumerate([[15,-56,-36,1.6,'right dentate region'],[-15,-57,-37,1.5,'left dentate region'],[19,-50,-38,1.35,'right cerebellar white matter']]):
    p=snap(q,inner&infra&(dist>11)&(S1>140));FND['cbd'].append([*[round(float(a),2) for a in p],q[3],q[4]]);bleed(f'cbd{i}',p,q[3])
for i,q in enumerate([[-46,-22,44,14,'left central sulcus'],[28,16,52,14,'right frontal']],1):
    p=snap(q,(np.abs(sd)<.8)&hull&(dist>4));FND['csah'].append([*[round(float(a),2) for a in p],q[3],q[4]]);sider(f'csah{i}',p,q[3],True)
for i,q in enumerate(FND['csah']):sider(f'csah{i}@2',np.array(q[:3]),q[3],False,late=True)
p=snap([47,-62,17],(np.abs(sd)<.8)&hull&(dist>3));FND['cssn']=[[*[round(float(a),2) for a in p],9.5,'right occipital, touching the hematoma']];sider('cssn0',p,9.5)
def cavern(id,p,r): # mulberry: locules of different age inside a complete iron rim, no edema
    B=box(p,r*2);d=np.linalg.norm(P[B]-np.array(p,'float32'),axis=-1);loc=rng.uniform(-1,1,(60,3));loc=loc[np.linalg.norm(loc,axis=1)<1][:22]*r*.74;k,ix=cKDTree(loc+p).query(P[B].reshape(-1,3));k=k.reshape(d.shape);ix=ix.reshape(d.shape);e=d/r+.12*n3[B]+.05*n2[B]
    a=sig((1-e)/.06);sep=np.clip((k-1.25)/.7,0,1);br=rng.uniform(0,1,len(loc))[ix];rim=np.exp(-((e-.93)/.13)**2);b={q:VOL[q][B] for q in VOL};o={}
    o['T2']=cs(b['T2'],np.clip((70+175*br)*(1-.75*sep)*(1-.93*rim),6,235),a);o['FLAIR']=cs(b['FLAIR'],np.clip((70+150*br)*(1-.7*sep)*(1-.9*rim),8,225),a);o['T1']=cs(b['T1'],np.clip((105+130*(br>.4)*br)*(1-.45*sep)*(1-.45*rim),30,235),a)
    for q,kx in(('SWI',1.3),('T2*',1.15)):o[q]=cs(b[q],np.clip(10+130*(br>.55)*(1-sep)*(e<.75),4,150)+4*np.abs(n1[B]),sig((kx-e)/.06))
    put_patch(id,B,o)
p=snap([-46,-20,-12],(S1>160)&inner&(dist>8));FND['cav']=[[*[round(float(a),2) for a in p],6.2,'left temporal']];cavern('cav0',p,6.2)
m=nd.gaussian_filter((pal&(n2>-.6)).astype('float32'),.7);m=np.clip(m*1.5,0,1);R_=np.argwhere(m>.03);B=tuple(slice(a,b+1) for a,b in zip(R_.min(0),R_.max(0)));mb=m[B];FND['cal']=[]
put_patch('cal0',B,{'SWI':cs(VOL['SWI'][B],12+4*np.abs(n1[B]),mb),'T2*':cs(VOL['T2*'][B],26+4*np.abs(n1[B]),mb*.95),'T2':cs(VOL['T2'][B],52,mb*.4),'FLAIR':cs(VOL['FLAIR'][B],85,mb*.35)})
for s_ in(1,-1):
    q=np.argwhere(pal&(X*s_>0)).mean(0)*sp+org;FND['cal'].append([*[round(float(a),2) for a in q],7.,'both globi pallidi'])
# veins the volunteer really has, that look like a dot on one axial slice: dark there, and still dark 4 mm up and down
sw=nd.gaussian_filter(VOL['SWI'],.5);mn=nd.minimum_filter(sw,size=(5,5,1));ring=nd.uniform_filter(sw,size=(11,11,1));loc_=(sw<=mn+1e-3)&(sw<90)&(ring>125)&(np.abs(X)>10)&(Z>8)&(Z<48)
for k in(-5,-3,3,5):loc_&=np.roll(mn,-k,2)<105
V=np.argwhere(loc_);V=V[np.argsort(sw[tuple(V.T)])];VN=[]
for v in V:
    q=v*sp+org
    if all(np.linalg.norm(q-np.array(u[:3]))>14 for u in VN) and min(np.linalg.norm(q-np.array(u[:3])) for u in CM)>7:VN.append([*[round(float(a),2) for a in q],1.6,('left ' if q[0]<0 else 'right ')+lobe(q)])
    if len(VN)==4:break
VN=[[39.0,-62.75,38.5,1.6,'right parietal'],[6.75,-91.25,-13.25,1.6,'right occipital']] # picked by eye from the candidates: round on axial, a clear line on coronal
FND['vein']=VN;print('veins',VN)
def inflam(id,p,ax,vv=1.): # vasogenic edema: confluent, runs right up to the cortex, spares it
    B=box(p,max(ax)*1.5);d=np.linalg.norm((P[B]-np.array(p,'float32'))/np.array(ax),axis=-1)+.2*n5[B]+.07*n3[B];wm=nd.gaussian_filter((c[B]&(S1[B]>146)&~deep[B]&~ventn[B]).astype('float32'),.6);a=np.clip(sig((1-d)/.09)*np.clip(wm*1.25,0,1),0,1);b={q:VOL[q][B] for q in VOL}
    put_patch(id,B,{'FLAIR':cs(b['FLAIR'],208+6*n1[B]+8*n2[B],a*.93),'T2':cs(b['T2'],156+6*n1[B]+8*n2[B],a*.9),'T1':cs(b['T1'],142+5*n1[B],a*.8),'SWI':cs(b['SWI'],166,a*.35),'T2*':cs(b['T2*'],172,a*.5)})
FND['ri']=[[-34,-54,26,24,'left temporal, parietal and occipital'],[34,-50,28,20,'right parietal']]
inflam('ri0',FND['ri'][0][:3],(17,27,20));inflam('ri1',FND['ri'][1][:3],(15,24,17))
print({k:FND[k] for k in('cbl','cbd','csah','cssn','cav','cal','ri')})
# ---- meshes
def mc(vol,lev,n,sm):
    v,fa,_,_=measure.marching_cubes(np.pad(vol,1),lev);v=(v-1)*sp+org;m=trimesh.Trimesh(v,fa,process=True);m=max(m.split(only_watertight=False),key=lambda c:len(c.faces));trimesh.smoothing.filter_taubin(m,iterations=sm)
    v,fa=fast_simplification.simplify(m.vertices.astype('float32'),m.faces.astype('int32'),target_count=n);m=trimesh.Trimesh(v,fa,process=True)
    if m.volume<0:m.invert()
    return m
solid=c|nd.binary_dilation(vent,iterations=3)|deep
fl_=np.where(solid,np.where(c,S1,150),20).astype('float32');fl_[nd.binary_erosion(solid,iterations=2)&(S1<120)]=130
brain=mc(nd.gaussian_filter(fl_,.7),84,150000,5);print('brain',len(brain.vertices),len(brain.faces))
depth=nd.map_coordinates(dist,((brain.vertices-org)/sp).T,order=1)
def pair(m,n):return trimesh.util.concatenate([mc(nd.gaussian_filter((m&(X*s>0)).astype('float32'),1.2),.45,n,12) for s in(-1,1)])
nuc={'thal':pair(thal,2400),'put':pair(put,2400),'pal':pair(pal,1200),'caud':pair(caud,2400)}
def small(m,n=1800):
    v,fa=fast_simplification.simplify(m.vertices.astype('float32'),m.faces.astype('int32'),target_count=n);m=trimesh.Trimesh(v,fa);trimesh.smoothing.filter_taubin(m,iterations=5)
    if m.volume<0:m.invert()
    return m
b64=lambda a:base64.b64encode(gzip.compress(np.ascontiguousarray(a).tobytes(),9)).decode()
mesh=lambda m:dict(n=len(m.vertices),f=len(m.faces),p=b64(np.round(m.vertices*100).astype(np.int16)),i=b64(m.faces.astype(np.uint32)))
os.makedirs('site/mri',exist_ok=True)
cols=int(np.ceil(np.sqrt(dim[2]*dim[1]/dim[0])));rows=int(np.ceil(dim[2]/cols));FN={'SWI':'swi','T2*':'t2star','T2':'t2','FLAIR':'flair','T1':'t1'}
for q,v in VOL.items():
    M=np.zeros((rows*dim[1],cols*dim[0]),np.uint8)
    for k in range(dim[2]):r_,c_=divmod(k,cols);M[r_*dim[1]:(r_+1)*dim[1],c_*dim[0]:(c_+1)*dim[0]]=v[:,:,k].T
    Image.fromarray(M).convert('RGB').save(f'site/mri/{FN[q]}.webp',quality=84,method=6)
    print(q,M.shape,os.path.getsize(f'site/mri/{FN[q]}.webp'))
out=dict(vol=dict(dim=list(dim),org=org.tolist(),sp=sp,cols=cols,mask=b64(np.packbits(hull.transpose(2,1,0).ravel()))),brain={**mesh(brain),'d':b64((depth*10).clip(0,255).astype(np.uint8))},nuc={k:mesh(m) for k,m in nuc.items()},ichm={k:mesh(small(m)) for k,m in ICHM.items()},place=FND,pvn=PVN,cmb=CM,pvs=PV,ms=MS,
 patch=[dict(id=r['id'],b=r['b'],n=r['n'],q={q:b64(a.transpose(2,1,0)) for q,a in r['q'].items()}) for r in PATCH])
nt='MRI and brain surface derived from MPI-Leipzig Mind-Brain-Body, OpenNeuro ds000221 (CC0), one healthy volunteer. SWI computed from the gradient echo magnitude and phase. Lesions are simulated additions.'
open('site/brain-data.json','w').write('[\n'+json.dumps({'notice':nt})+',\n'+',\n'.join(json.dumps({'k':k,'d':v},separators=(',',':')) for k,v in out.items())+'\n]\n')
enc=lambda L:[dict(id=r['id'],b=r['b'],n=r['n'],q={q:b64(a.transpose(2,1,0)) for q,a in r['q'].items()}) for r in L]
open('site/stages.json','w').write('[\n'+',\n'.join(json.dumps(x,separators=(',',':')) for x in enc(STG))+'\n]\n');print('STAGES',os.path.getsize('site/stages.json'),len(STG))
print('BYTES',os.path.getsize('site/brain-data.json'),{k:len(json.dumps(v))//1000 for k,v in out.items()})
import pickle;pickle.dump((VOL,PATCH+STG,org,FND,CM,PV,MS,dict(put=put,thal=thal,pal=pal,caud=caud,vent=vent)),open('bake.pkl','wb'))
