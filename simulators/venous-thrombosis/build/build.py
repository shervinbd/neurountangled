"""Pack one TopBrain contrast CT for the page.
Writes <id>.jpg (contrast scan) and <id>p.jpg (computed plain look), one code per voxel, plus one <id>-<site>.webp overlay per clot site:
R clot, G edema, B blood (0-255 weights). Nothing in the contrast sheet is altered; the page adds the overlay."""
import sys;sys.path.insert(0,'/tmp/b');sys.path.insert(0,'/tmp')
import numpy as np,json,os
from scipy import ndimage as nd
from PIL import Image
from seg import load,icv
SP=.75
def code(h):return np.interp(h,[-150,-20,120,440,1500],[0,10,150,230,255])
SPEC={ # patient: list of (site name, clot labels, options)
 '012':[('sss',[43],{}),('ts-r',[45,47],{}),('ts-l',[46,48],{'labbe':1}),('cort',[],{'trolard':1}),('deep',[37,38,39,40],{})],
 '014':[('sss',[43],{'noinf':1})],'020':[('ts-l',[46,48],{})],'011':[('deep',[37,38,39,40],{})],'002':[('cort',[],{'trolard':1,'side':1})],'024':[('ts-r',[45,47],{'noinf':1})],
 '026':[],'007':[],'018':[]}
def smooth(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ell(sh,c,r):
    g=np.ogrid[tuple(slice(0,s) for s in sh)];return np.sqrt(sum(((q-k)/(u/SP))**2 for q,k,u in zip(g,c,r)))
def main(i):
    rng=np.random.default_rng(int(i));a,l=load(i,SP);m=icv(a,SP);head=nd.binary_opening(a>-250,iterations=2);z=np.argwhere(np.isin(l,[45,46,47,48,44])|((l>=35)&(l<=36)))[:,2]
    b=[(max(0,q.min()-3),q.max()+4) for q in np.nonzero(head)];zl=max(0,int(np.percentile(z,1))-14);b[2]=(max(b[2][0],zl),b[2][1]);cut=tuple(slice(*q) for q in b);off=np.array([q[0] for q in b])
    full=(a.shape,off);a,l,m=a[cut],l[cut],m[cut];sh=a.shape
    ven=None
    if i in('012','002'):
        t=np.load(f'/tmp/b/v{i}.npz')['v'];ix=[np.clip(((np.arange(s)+o)*SP/.6).round().astype(int),0,t.shape[k]-1) for k,(s,o) in enumerate(zip(sh,off))];ven=t[np.ix_(*ix)] # 1 Trolard, 2 Labbe, 3+ others
    g=nd.gaussian_filter(a,.6);bone=nd.binary_opening(a>330,iterations=1);D=nd.distance_transform_edt(~bone);base=float(np.median(a[m]));top=float(np.median(a[l==43]))
    # plain look: take the contrast out of vessels
    sinus=l>=37;lab=nd.binary_dilation(l>0,iterations=2)&(a<430)&nd.binary_dilation(l>0,iterations=1 if False else 2);M2=nd.binary_dilation(m,iterations=2)
    av=smooth(g,base+14,base+38)*((M2&(D>1.6))|lab)*(a<430);av=np.maximum(av,nd.gaussian_filter((l>0).astype('float32'),.6)*(a<430))
    w=(m&(av<.15)&(a>0)&(a<base+25)).astype('float32');loc=nd.gaussian_filter(a*w,4)/np.maximum(nd.gaussian_filter(w,4),1e-3);loc=np.where(nd.gaussian_filter(w,4)>.02,loc,base)
    res=(a-nd.gaussian_filter(a,2))[m&(av<.1)];sd=float(1.48*np.median(abs(res)));nz=nd.gaussian_filter(rng.normal(size=sh).astype('float32'),.55);nz*=sd/nz.std()
    sv=nd.gaussian_filter(np.isin(l,range(37,49)).astype('float32'),.8);fill=np.where(sv>.05,loc-base+38+12*np.clip(sv*1.4,0,1),loc-1)
    p=a*(1-av)+(fill+nz)*av;br=nd.gaussian_filter(m.astype('float32'),1);p=p+(34-base)*br  # brain sits near 34 HU without contrast
    fq=nd.gaussian_filter(a,2.0);csf=smooth(-fq,-(base-6),-(base-22))
    depth=nd.distance_transform_edt(m)*SP;wm=(.35+.65*smooth(depth,3,10))*m*(1-csf)
    def noise(s):q=nd.gaussian_filter(rng.normal(size=[-(-n//2) for n in sh]).astype('float32'),s/SP/2);q=nd.zoom(q/q.std(),2,order=1)[tuple(slice(0,n) for n in sh)];return q
    cen=lambda ks:np.argwhere(np.isin(l,ks)).mean(0)
    sheets={'':code(a),'p':code(p)};info=dict(id=i,w=sh[0],h=sh[1],n=sh[2],sp=SP,sd=round(sd,1),base=round(base,1),sinus=round(top),sites={},off=[int(x) for x in off])
    col=int(np.ceil(np.sqrt(sh[2]*sh[1]/sh[0])));rows=-(-sh[2]//col);info['col']=col
    def sheet(v,dt='uint8'):
        S=np.zeros((rows*sh[1],col*sh[0])+v.shape[3:],dt)
        for k in range(sh[2]):y,x=divmod(k,col);S[y*sh[1]:(y+1)*sh[1],x*sh[0]:(x+1)*sh[0]]=np.swapaxes(v[:,:,k],0,1)
        return S
    for k,v in sheets.items():Image.fromarray(sheet(np.clip(np.round(v),0,255).astype('uint8'))).save(f'out/{i}{k}.jpg',quality=91,optimize=False)
    mid=cen([43])[0]
    for name,ks,o in SPEC[i]:
        c=np.isin(l,ks)
        if o.get('labbe'):c|=ven==2
        if o.get('trolard'):c|=ven==1
        if name=='sss' and o.get('noinf'):
            y=np.argwhere(l==43)[:,1];c&=np.arange(sh[1])[None,:,None]>np.percentile(y,42)
        # fill the lumen out to the wall, leave the outer rim enhancing
        lum=nd.binary_dilation(c,iterations=2)&(g>base+30)&(a<430)&~((l>0)&~c);rim=name in('sss','ts-r','ts-l');C=nd.gaussian_filter((c|(nd.binary_dilation(c,iterations=1)&lum)).astype('float32'),.55);C=np.clip(C*1.25,0,1);full_=nd.binary_dilation(c,iterations=1)&(lum|c);ring=nd.gaussian_filter((full_&~nd.binary_erosion(full_,iterations=1)).astype('float32'),.6)*rim;ring=np.clip(ring*1.7,0,1)
        E=np.zeros(sh,'float32');B=np.zeros(sh,'float32')
        if not o.get('noinf'):
            n1=noise(6);n2=noise(3)
            if name=='sss':
                q=np.argwhere(l==43);y0=np.percentile(q[:,1],[8,92]);yc=y0[0]+.55*(y0[1]-y0[0]);zt=q[:,2].max()
                T=[((mid+26/SP,yc,zt-27/SP),(17,27,20),1),((mid-24/SP,yc-8/SP,zt-24/SP),(13,19,15),.0)]
            elif name.startswith('ts'):
                s=1 if name=='ts-l' else -1;q=np.argwhere(l==(46 if s>0 else 45));xm=np.percentile(q[:,0],85 if s>0 else 15);zz=q[abs(q[:,0]-xm)<6].mean(0);T=[((zz[0]-s*8/SP,zz[1]-20/SP,zz[2]+20/SP),(17,25,17),1)]
            elif name=='cort':
                q=np.argwhere(ven==1);k=q[abs(q[:,2]-np.percentile(q[:,2],55))<4].mean(0);s=np.sign(k[0]-mid);T=[((k[0]-s*15/SP,k[1]-2,k[2]),(15,17,16),1)]
            else:
                q=cen([39,40]) if np.isin(l,[39,40]).any() else cen([37]);T=[((q[0]+s*13/SP,q[1]-3/SP,q[2]-3/SP),(11,17,11),1 if s>0 else .0) for s in(1,-1)]+[((q[0]+s*22/SP,q[1]-20/SP,q[2]-1),(7,13,10),0) for s in(1,-1)]
            info.setdefault('foci',{})[name]=[[int(x) for x in t[0]] for t in T]
            for c0,r,bl in T:
                d=ell(sh,c0,r);side=np.sign(np.arange(sh[0])-mid)[:,None,None]==np.sign(c0[0]-mid)
                E=np.maximum(E,smooth(-(d+.13*n1),-1.08,-.78)*side)
                if bl:
                    rr=np.array(r)*(.5 if name!='deep' else .38);cc=np.array(c0,float)
                    if name!='deep':cc[0]+=np.sign(c0[0]-mid)*4/SP
                    e=ell(sh,cc,rr);B=np.maximum(B,smooth(-(e+.30*n2+.12*n1)-.10*n2,-1.05,-.8)*side)
                    B=np.maximum(B,.8*smooth(n2+.4*n1-1.1*np.maximum(d-.2,0),1.35,1.6)*(d<.85)*side)  # scattered smaller spots
            E*=np.where(m,wm if name!='deep' else (1-csf)*m,0);B*=m*(depth>2.5)*(1-.7*csf)
            if name=='cort':
                near=nd.distance_transform_edt(~(ven==1))*SP;B=np.maximum(B,.85*csf*M2*(depth<9)*smooth(-near,-9,-4)*smooth(n1,-.8,.2))
            E=nd.gaussian_filter(E,.8);B=nd.gaussian_filter(B,.6)
        E=E*(1-np.minimum(1,C*2));E=np.where(C>.25,ring,E)  # inside a clotted sinus G holds the enhancing wall
        q=lambda v,k:(np.round(np.clip(v,0,1)*k)*(255/k)).round().astype('uint8')
        Image.fromarray(sheet(np.stack([q(C,15),q(E,15),q(B*(1-C),15)],-1))).save(f'out/{i}-{name}.webp',lossless=True,quality=60,method=3)
        cp=np.argwhere(C>.5);w0=cp[abs(cp-np.median(cp,0)).sum(1).argmin()];info['sites'][name]=dict(rim=int(rim),at=w0.tolist(),ml=round(float(C.sum()*SP**3/1000),1),edema=round(float((E>.3).sum()*SP**3/1000),1),blood=round(float((B>.5).sum()*SP**3/1000),1))
        np.savez_compressed(f'out/{i}-{name}.npz',C=(C*255).astype('uint8'),E=(E*255).astype('uint8'),B=(B*255).astype('uint8'))
    np.savez_compressed(f'out/{i}.npz',a=a.astype('int16'),p=p.astype('int16'),l=l,m=m,off=off,ven=ven if ven is not None else 0)
    json.dump(info,open(f'out/{i}.json','w'));print(info,{f:os.path.getsize('out/'+f)//1024 for f in os.listdir('out') if f.startswith(i) and f[-3:] in('jpg','ebp')})
main(sys.argv[1])
