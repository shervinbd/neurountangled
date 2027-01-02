# Scan sheets and numbers for the CT perfusion reader. CT, MRI and lesion outline are put on the perfusion scan's own grid with the fitted transform.
import numpy as np,nibabel as nib,json,sys
from scipy import ndimage as nd
from scipy.optimize import minimize
from PIL import Image
from multiprocessing import Pool
from screen import rot
R={r['s'][-4:]:r for r in map(json.loads,open('screen.jsonl'))};INFO={r['s'][-4:]:r for r in json.load(open('info.json'))}
SX,SY,COL=168,208,4  # tile in mm
def sheet(v,col=COL):
    n,h,w=v.shape;r=-(-n//col);o=np.zeros((r*h,col*w),v.dtype)
    for i,t in enumerate(v):o[i//col*h:i//col*h+h,i%col*w:i%col*w+w]=t
    return o
u8=lambda v:np.clip(np.round(v),0,255).astype('uint8')
def ax(v,f=1):return np.moveaxis(v,2,0).transpose(0,2,1)  # x,y,z -> z,y,x
def bake(c):
    i,p=c['id'],c['p'];s='sub-stroke'+p;m=np.load(f'lo/{s}_m.npz');k=np.load(f'lo/{s}_k.npz');T,F,V,M,base=[m[a].astype('f4') for a in('T','F','V','M','base')];tis,LM,hy,co=[k[a] for a in('tis','LM','hy','co')]
    P=f'isles/raw_data/{s}/ses-01/{s}_ses-01_';z=np.array(nib.load(P+'ctp.nii.gz').header.get_zooms()[:3]);br=(T>0)&(F>0);n=T.shape
    zs=[q for q in range(n[2]) if tis[...,q].sum()*z[0]*z[1]>2500];z0,z1=zs[0],zs[-1]+1
    hd=nd.binary_opening(base[...,z0:z1]>-200,np.ones((5,5,1)))|(base[...,z0:z1]>200);sk=base[...,z0:z1]>250;xs=np.where(sk.any((1,2)))[0];ys=np.where(sk.any((0,2)))[0]
    cx,cy=(np.percentile(np.argwhere(sk)[:,0],[.2,99.8]).mean()+.5)*z[0],(np.percentile(np.argwhere(sk)[:,1],[.2,99.8]).mean()+.5)*z[1];ox,oy=cx-SX/2,cy-SY/2  # mm of tile corner
    def coords(d,off=(0,)):  # voxel coordinates of a d-mm in-plane grid
        X,Y=np.meshgrid((np.arange(int(SX/d))+.5)*d+ox,(np.arange(int(SY/d))+.5)*d+oy);return X/z[0]-.5,Y/z[1]-.5
    def samp(v,d,order=1,cval=0):
        X,Y=coords(d);return np.stack([nd.map_coordinates(v[...,q].astype('f4'),[X,Y],order=order,cval=cval) for q in range(z0,z1)])
    # follow-up scans through the rigid fit
    dt=nib.load(f'isles/derivatives/{s}/ses-01/perfusion-maps/{s}_ses-01_space-ncct_tmax.nii.gz');dz=np.array(dt.header.get_zooms()[:3]);D=np.asarray(dt.dataobj,'f4')
    fl=lambda v:(lambda a:a[:,::-1] if dt.affine[1,1]>0 else a)(v[::-1] if dt.affine[0,0]>0 else v)
    D4=fl(nd.uniform_filter(D,(4,4,1))[::4,::4]);G=np.argwhere(br)[::max(1,br.sum()//9000)];cp=(G*z).mean(0);hz=np.array([dz[0]*4,dz[1]*4,dz[2]]);cd=np.argwhere(D4>0).mean(0)*hz;x=R[p]['x'];Q=rot(np.array(x[:3])*.05).T
    def far(path,d,sg,offs,order=1):
        v=np.asarray(nib.load(path).dataobj,'f4');v=nd.gaussian_filter(v,(sg/dz[0],sg/dz[1],0)) if sg else v;v=fl(v);X,Y=coords(d);out=[]
        for q in range(z0,z1):
            a=0
            for o in offs:
                g=np.stack([X.ravel()*z[0],Y.ravel()*z[1],np.full(X.size,(q+o/z[2])*z[2])],1);cc=((g-cp)@Q+cd+np.array(x[3:])*3)/hz*[4,4,1]+[1.5,1.5,0];a=a+nd.map_coordinates(v,cc.T,order=order,cval=float(v.min()))
            out.append((a/len(offs)).reshape(X.shape))
        return np.stack(out)
    dv=f'isles/derivatives/{s}/ses-02/{s}_ses-02_space-ncct_'
    h=z[2]/2-1;ct=far(P+'ncct.nii.gz',.5,.35,(-h,0,h));mri=far(dv+'dwi.nii.gz',.75,.3,(0,));les=far(dv+'lesion-msk.nii.gz',1,0,(0,))>.5
    sv=lambda a,n,q:Image.fromarray(a).save(f'out/{i}-{n}.webp',quality=q,method=6)
    sv(sheet(u8((ct+10)*2)),'ct',95)
    ref=np.percentile(mri[mri>np.percentile(mri,60)],50);top=np.percentile(mri,99.7);b1=nd.binary_dilation(samp(br,.75,0)>.5,np.ones((1,9,9)),iterations=2);mri=np.where(b1,mri,0);top=np.percentile(mri,99.7);sv(sheet(u8(mri/max(top,ref*2.6)*250)),'mri',90)
    if len(sys.argv)>2:return dict(id=i)
    val=samp(br,1,0)>.5
    # holes in a map are kept as holes: nearest neighbour at 1 mm (native is 1 mm)
    g=lambda v,m:np.where(val,u8(np.clip(samp(v,1,0)/m,0,1)*254+1),0).astype('uint8')
    stack=np.concatenate([sheet(g(v,q),8) for v,q in((F,80),(V,12),(M,25),(T,20))]);Image.fromarray(stack).save(f'out/{i}-maps.webp',lossless=True,method=6)
    mid=symm(base,z,z0,z1,cx,cy);side=np.ones_like(tis)
    b=lambda v:samp(v,1,0)>.5
    code=(b(tis)*1+les*2+val*4)*32;Image.fromarray(sheet(code.astype('uint8'))).save(f'out/{i}-mask.webp',lossless=True,method=6)
    # contrast passage: 2 mm, two-second means
    L=np.load(f'lo/{s}.npy').astype('f4')/4;nt=L.shape[3]//2;X,Y=coords(2);X=(X+.5)/2-.5;Y=(Y+.5)/2-.5;L2=L[...,:nt*2].reshape(*L.shape[:3],nt,2).mean(-1)
    C=np.stack([np.stack([nd.map_coordinates(nd.gaussian_filter(L2[:,:,q,t],.45),[X,Y],order=1,cval=-1000) for t in range(nt)]) for q in range(z0,z1)])  # z,t,y,x
    e=np.where(C<100,(C+20)*1.6,192+(C-100)/640*63);sv(np.concatenate([np.concatenate(list(q),1) for q in u8(e)]),'cine',82)
    # arterial and venous curves: automatic pick inside the brain, away from bone
    E=L-L[...,1:4].mean(-1,keepdims=True);mb=L[...,1:4].mean(-1);bone=nd.binary_dilation(mb>150,np.ones((5,5,3)));ok=nd.zoom(br.astype('f4'),np.array(mb.shape)/br.shape,order=0)>.5;ok=nd.binary_dilation(ok,np.ones((3,3,1)))&~bone&(mb<90)&(mb>5);ok[...,:z0]=0;ok[...,z1:]=0
    ee=nd.gaussian_filter1d(E,1,axis=-1);pk=ee.max(-1);tp=ee.argmax(-1);I=np.argwhere(ok);pv,tv=pk[ok],tp[ok];ev=ee[ok];rough=np.abs(np.diff(E[ok],2,axis=-1)).mean(-1)/pv
    hi=pv>np.percentile(pv,98.5);ta=np.percentile(tv[hi],10);w=np.where(hi&(tv<=ta+2),pv*(1-np.clip(rough*2,0,.8)),0);ja=np.argsort(-w)[:12];a=E[ok][ja].mean(0)
    w=np.where(tv>=np.median(tv[ja])+1,ev.sum(-1),0);jv=np.argsort(-w)[:20];v=E[ok][jv].mean(0)
    def pos(j):q=I[j];return [int(q[2]-z0),round(float(((q[0]*2+1)*z[0]-ox)),1),round(float(((q[1]*2+1)*z[1]-oy)),1)]
    vx=float(z.prod())/1000;inf=INFO[p];nh=lambda a:(lambda q:None if q is None else round(float(q),1))(inf.get(a) if inf.get(a) not in('',None,'nan') else None)
    o=dict(id=i,src=s,n=z1-z0,mm=round(float(z[2]),1),T=nt,secs=L.shape[3],mid=mid,age=nh('Age'),sex=inf.get('Sex'),nihss=nh('NIHSS at admission'),af=inf.get('Atrial fibrillation'),tici=inf.get('TICI postinterventional'),lesion=R[p]['lesion'],py=dict(t6=R[p]['t6R']+R[p]['t6L'],core=R[p]['core']),ref=R[p]['cbfref'],aif=[round(float(q),1) for q in a],vof=[round(float(q),1) for q in v],pa=pos(ja[0]),pv=pos(jv[0]))
    o['zl']=[int(q) for q in les.sum((1,2))];o['zh']=[int(q) for q in samp(hy,1,0).sum((1,2))];o['zc']=[int(q) for q in samp(co,1,0).sum((1,2))]
    return o
def symm(base,z,z0,z1,cx,cy):  # mirror line in tile mm: x = x0 + k (y - SY/2), from the skull
    s=nd.gaussian_filter(np.clip(base[...,z0:z1],0,400).max(2)[...] if 0 else np.clip(base[...,(z0+z1)//2:],0,300).mean(2),2);Y=np.arange(0,SY,3.);X=np.arange(0,SX,3.);gx,gy=np.meshgrid(X-SX/2,Y-SY/2)
    def f(v):
        a,t=v[0]*.05,v[1]*2;u=np.array([np.cos(a),np.sin(a)]);d=(gx*u[0]+gy*u[1]-t);rx,ry=gx-2*d*u[0],gy-2*d*u[1];q=lambda x,y:nd.map_coordinates(s,[(x+cx)/z[0]-.5,(y+cy)/z[1]-.5],order=1);return -np.corrcoef(q(gx,gy).ravel(),q(rx,ry).ravel())[0,1]
    b=min((minimize(f,[a,0],method='Nelder-Mead') for a in(-5,0,5)),key=lambda r:r.fun);return [round(float(b.x[0]*.05),3),round(float(b.x[1]*2),1),round(float(-b.fun),2)]
if __name__=='__main__':
    L=json.load(open('cases.json'));L=[c for c in L if len(sys.argv)<2 or c['id'] in sys.argv[1]]
    with Pool(4) as p:A=p.map(bake,L,1)
    json.dump(A,open('ans.json' if len(sys.argv)<2 else 'ans1.json','w'))
    for a in A:print({k:v for k,v in a.items() if k not in('aif','vof','zl')})
