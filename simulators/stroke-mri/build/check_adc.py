import numpy as np,json,SimpleITK as I
from PIL import Image
from scipy import ndimage as N
from sheet import rd
from sheet2 import norm
import gzip,struct
C={'a':'124','b':'401','d':'1398','e':'1480','g':'214','i':'1014','j':'251','k':'1245','l':'233','n':'892','o':'122','p':'52'}
def nii(f): # own reader, independent of SimpleITK
    r=gzip.open(f).read();e='<' if struct.unpack('<i',r[:4])[0]==348 else '>';dim=struct.unpack(e+'8h',r[40:56]);dt=struct.unpack(e+'h',r[70:72])[0];vo=int(struct.unpack(e+'f',r[108:112])[0]);sl,si=struct.unpack(e+'2f',r[112:120])
    d=np.frombuffer(r,{2:'u1',4:e+'i2',8:e+'i4',16:e+'f4',64:e+'f8',512:e+'u2'}[dt],offset=vo,count=int(np.prod(dim[1:4]))).reshape(dim[1:4],order='F').astype(float)
    if sl:d=d*sl+si
    qf,sf=struct.unpack(e+'2h',r[252:256]);A=np.array(struct.unpack(e+'12f',r[280:328])).reshape(3,4) if sf>0 else None;return d,A,sf
bad=0;rng=[];rl=[]
for k,n in C.items():
    d=f's/{n}/';T=rd(d+'tr.nii.gz');Ai=rd(d+'adc.nii.gz');t=I.GetArrayFromImage(T);a=I.GetArrayFromImage(Ai);b=norm(t,a);zz,yy,xx=np.where(b)
    p=T.TransformContinuousIndexToPhysicalPoint(((xx.min()+xx.max())/2,(yy.min()+yy.max())/2,0.));D=np.array(T.GetDirection()).reshape(3,3)
    raw,A,sf=nii(d+'adc.nii.gz')
    if A is None:print(k,'no sform');continue
    sc=1000 if np.median(a[b])<20 else 1
    P=np.array(Image.open(f'../scans/{k}-d.webp').convert('RGB'));nz=json.load(open('meta.json'))[k]['n'];V=np.stack([P[(i//6)*258:(i//6)*258+258,(i%6)*208:(i%6)*208+208] for i in range(nz)])
    B=np.load(f's/{n}/b.npz');bt=np.clip(B['t']/4*255,0,255).astype(np.uint8);z0=[z for z in range(len(bt)-nz+1) if (bt[z+nz//2]==V[nz//2,...,0]).mean()>.999][0]
    M=V[...,2]>60;g=V[...,1]*10.;br=N.binary_erosion(V[...,0]>30,iterations=2);
    sets={'normal':br&~N.binary_dilation(M,iterations=4)&(g>600)&(g<1000),'CSF':br&(g>2000)&(g<2500)&~M}
    if M.any():sets.update(lesion=N.binary_erosion(M,structure=np.ones((1,3,3))),edge=M&~N.binary_erosion(M,structure=np.ones((1,3,3))))
    inv=np.linalg.inv(np.vstack([A,[0,0,0,1]]));out=[];r=np.random.default_rng(1)
    for s,m in sets.items():
        q=np.argwhere(m);q=q[r.choice(len(q),min(400,len(q)),replace=False)];o=np.array(p)-D[:,0]*.9*207/2-D[:,1]*.9*257/2
        w=o+q[:,2:3]*.9*D[:,0]+q[:,1:2]*.9*D[:,1]+(q[:,:1]+z0)*T.GetSpacing()[2]*D[:,2];w=w*[-1,-1,1] # LPS to RAS
        ijk=(inv@np.c_[w,np.ones(len(w))].T)[:3];v=N.map_coordinates(raw,ijk,order=1)*sc;e=np.abs(np.clip(v,0,2550)-g[tuple(q.T)]);out.append(f'{s} med {np.median(e):.0f} p99 {np.percentile(e,99):.0f}');bad+=np.percentile(e,99)>25
        for z,y,x in q[:150]:
            c=[g[z,y+j,x+i] for j in range(-2,3) for i in range(-2,3) if i*i+j*j<=5 and 0<=y+j<258 and 0<=x+i<208];rng.append((s,max(c)-min(c)))
    side=''
    if M.any():
        mk,Am,_=nii(d+('ac' if (B['ac'].any()) else 'ch')+'.nii.gz');Am=Am if Am is not None else A;q=np.argwhere(mk>0);X=(Am@np.c_[q,np.ones(len(q))].T)[0];bq=np.argwhere(np.abs(raw*sc-800)<200);bx=np.median((A@np.c_[bq,np.ones(len(bq))].T)[0]);px=np.where(M)[2]
        mid=json.load(open('meta.json'))[k]['mid'];side=f'| NIfTI left share {(X<bx).mean():.2f} packed {(px>mid).mean():.2f}'
    print(k,n,'xdir',round(D[0,0],2),'; '.join(out),side)
print('bad',bad)
for s in('normal','lesion','edge','CSF'):v=[y for x,y in rng if x==s];print(s,np.percentile(v,[10,50,75,90,95]))
