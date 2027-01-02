# Slices, ASPECTS regions, perfusion maps and measurements for the reader, from the aligned patient scans.
import numpy as np,json,sys
from scipy import ndimage as nd
from PIL import Image
from multiprocessing import Pool
Z0=-62;S0=-52;NS=28;COL=7;OUT='out/'
def sheet(v):
    a=[v[k][::-1,::-1] for k in range(len(v))];h,w=a[0].shape;R=-(-len(a)//COL);o=np.zeros((R*h,COL*w),v.dtype)
    for i,t in enumerate(a):o[i//COL*h:i//COL*h+h,i%COL*w:i%COL*w+w]=t
    return o
slab=lambda v,f=np.mean:np.stack([f(v[S0-Z0+5*i:S0-Z0+5*i+5].astype('float32'),axis=0) for i in range(NS)])
u8=lambda v:np.clip(np.round(v),0,255).astype('uint8')
def keep(a,f):
    Image.fromarray(a).save(f,lossless=True,exact=True,method=5)
    b=np.asarray(Image.open(f));assert (b==(a if a.ndim==3 else a[...,None])).all(),f
def bleed(ct,cta):
    # a right putaminal hematoma with a thin rim of edema, added to this patient's CT
    r=np.random.default_rng(5);z,y,x=np.meshgrid(np.arange(150)+Z0+.5,(np.arange(516)-257.5)*.45-20,(np.arange(416)-207.5)*.45,indexing='ij',sparse=True)
    def n(s,q):
        a=nd.gaussian_filter(r.standard_normal((75,129,104)).astype('float32'),s);a/=a.std();return nd.zoom(a,(2,4,4),order=1)
    e=np.sqrt(((x-28-.1*(y+2))/9.5)**2+((y+2)/19)**2+((z-4)/14.5)**2)+.085*n(4,0)+.05*n(1.7,0);sg=lambda q:1/(1+np.exp(-np.clip(q,-30,30)))
    a=sg((1-e)/.05);b=sg((1.36-e)/.07)*(1-a);ok=(ct>-5)&(ct<80);d=ct*1.;d-=b*ok*9*(ct>16);t=62+3*n(1.7,0)-7*np.clip(e,0,1)**4;d=np.where(ct<200,d*(1-a)+(t+(ct-32)*.45)*a,d);c=np.where(ct<200,np.where(cta<140,cta*(1-a)+(t+8+(cta-40)*.5)*a,cta)-b*ok*8,cta)
    return d,c,round(float((e<1).sum()*.45**2/1000),1)
def run(c):
    i=c['id'];d=np.load(f"g/{c['p']:03d}.npz");ct,cta=d['ct'].astype('float32'),d['cta'].astype('float32');m=json.load(open(f"s/{c['p']:03d}/m.json"));A=dict(id=i,src=m['subject_id'],age=m['age'],sex=m['sex'],nihss=m['nihss_admission'],side=c.get('side'),core=c.get('core'))
    A['occ']=d['occ'].tolist()
    if c.get('bleed'):ct,cta,A['ml']=bleed(ct,cta);A['mark']=[28,-2,4]
    keep(sheet(u8(slab(ct)+40)),OUT+i+'-ct.webp')  # one gray level is 1 HU, from -40 to 215
    if not c.get('bleed'):
        # 6 mm maximum-intensity slabs every 2.5 mm, at 1 HU per step from -100 to 923: low byte in red, high bits in green
        M=[cta[max(0,int(round(S0-Z0+2.5*k+1.25))-3):int(round(S0-Z0+2.5*k+1.25))+3].max(0) for k in range(56)]
        for h in(0,1):
            w=sheet(np.clip(np.round(np.stack(M[h*28:h*28+28]))+100,0,1023).astype('uint16'));keep(np.stack([w&255,w>>8,w*0],-1).astype('uint8'),OUT+f'{i}-cta{h}.webp')
        # coronal and sagittal: 6 mm maximum-intensity slabs every 3 mm, full 150 mm height, stored like the axial CTA
        def slabs(v,ax,c0,n,o):
            f=lambda q:int(np.clip(round((c0+3*q-o)/.45),7,v.shape[ax]-7));return np.stack([np.take(v,range(f(q)-7,f(q)+6),ax).max(ax)[::-1,::-1] for q in range(n)])
        for nm,v in(('coronal',slabs(cta,1,-124,72,-136.1)),('sagittal',slabs(cta,2,-81,55,-93.6))):
            w=np.clip(np.round(v),-100,923).astype('int32')+100;w=sheet(w[:,::-1,::-1]);keep(np.stack([w&255,w>>8,w*0],-1).astype('uint8'),OUT+f'{i}-{nm}.webp')
    k5=[S0-Z0+5*k+2 for k in range(NS)];lab,left=d['lab'][k5],np.broadcast_to(np.arange(208)[None,None]<104,(NS,258,208));hull=d['hull'][k5]
    Image.fromarray(np.stack([sheet((lab*20).astype('uint8')),sheet((left*255).astype('uint8')),sheet((hull*255).astype('uint8'))],-1)).save(OUT+i+'-reg.webp',lossless=True)
    if c.get('bleed'):return A
    h=ct.reshape(150,258,2,208,2).mean((2,4));sm=nd.gaussian_filter(h,(1,1.3,1.3));T,F,V,MT=[d[k] for k in('tmax','cbf','cbv','mtt')];val=(T>0)&(MT>0)
    hol=nd.binary_dilation((sm<14)&(sm>-20),iterations=2);tis=d['hull']&val&(sm>17)&(sm<60)&~hol&nd.binary_erosion(d['hull'],np.ones((1,3,3)),iterations=2);tis&=V<np.percentile(V[tis],97)
    L=np.broadcast_to(np.arange(208)[None,None]<104,T.shape);sd=c.get('side');S={'L':L,'R':~L}.get(sd,np.ones_like(L));O=~S if sd else S;vx=.81/1000
    ref=float(F[tis&O&(T<6)].mean());rc=F/ref
    def cl(m,ml=1.5):
        m=nd.binary_opening(m,np.ones((1,3,3)));l,n=nd.label(m,np.ones((3,3,3)));b=np.bincount(l.ravel())*vx;b[0]=0;return (b>ml)[l]
    sT=nd.gaussian_filter(T,.8);reg=tis&S;hy=cl(reg&(sT>6)) if sd else np.zeros_like(tis);hy=nd.binary_closing(hy,np.ones((3,3,3)))&reg;sF=nd.gaussian_filter(rc,.7);co=cl(hy&(sF<.3),.5)
    vol=lambda m:round(float(m.sum()*vx),1);A['vol']=dict(core=vol(co),t4=vol(cl(reg&(sT>4))|hy) if sd else 0,t6=vol(hy),t8=vol(hy&(sT>8)),t10=vol(hy&(sT>10)));A['vol']['cbf38']=vol(hy&(sF<.38));A['vol']['cbv34']=None
    def st(m):return [round(float(np.mean(q[m])),1) for q in(F,V,MT,T)] if m.sum()*vx>.5 else None
    pen=hy&~co;mir=(hy[:,:,::-1]&tis&O) if sd else tis;A['val']=dict(core=st(co),slow=st(pen),other=st(mir if sd else tis))
    assert not (co&~hy).any();A['lesion']=round(float(d['lesion_mask'].sum()*vx));A['ref']=round(ref,1)
    P=lambda v:np.stack([v[k-2:k+3].mean(0) for k in k5]);show=np.stack([val[k] for k in k5])&nd.binary_dilation(hull,np.ones((1,3,3)),iterations=2);q=lambda v,m:sheet((np.clip(P(v)/m,0,1)*254+1).astype('uint8')*show)
    code=np.where(co,200,np.where(hy,100,0))[k5].astype('uint8');Image.fromarray(np.stack([q(F,80),q(V,12),q(T,20)],-1)).save(OUT+i+'-pa.webp',lossless=True,method=4);Image.fromarray(np.stack([q(MT,25),sheet(code),sheet((show*255).astype('uint8'))],-1)).save(OUT+i+'-pb.webp',lossless=True,method=4)
    A['zpeak']=int(np.argmax([hy[k].sum() for k in k5])) if sd else 13;return A
if __name__=='__main__':
    with Pool(4) as p:R=p.map(run,json.load(open('cases.json')),1)
    json.dump(R,open('ans.json','w'),indent=0)
    for r in R:print(r)
