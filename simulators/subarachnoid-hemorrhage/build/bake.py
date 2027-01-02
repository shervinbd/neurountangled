"""Bakes the scan sheets. Grey value = (HU - lo) / st, six slices a row, lowest slice first."""
from pair import *
import json,os
from scipy import ndimage as nd
from PIL import Image
OUT='/home/user/w/app/scans/'
def crop(v):
    b=v>-200;l,_=nd.label(nd.binary_opening(b,np.ones((1,9,9))));q=np.bincount(l.ravel());q[0]=0;p=np.argwhere((l==q.argmax()).sum(0)>max(2,len(v)*.12));lo,hi=p.min(0),p.max(0);S=int((hi-lo).max())+13;S+=S%2;S=min(S,512);return S,[int(np.clip((lo[j]+hi[j]-S)//2,0,512-S)) for j in(0,1)]
def sheet(n,v,box,mm,dz,lo,st,q):
    S,o=box;T=440 if S>440 else S;R=-(-len(v)//6);im=np.zeros((R*T,6*T),'uint8')
    for k,a in enumerate(v):
        t=np.clip(np.rint((a[o[0]:o[0]+S,o[1]:o[1]+S]-lo)/st),0,255).astype('uint8');im[k//6*T:k//6*T+T,k%6*T:k%6*T+T]=np.asarray(Image.fromarray(t).resize((T,T),3))
    Image.fromarray(im).convert('RGB').save(f'{OUT}{n}.webp',quality=q,method=4)
    return dict(n=len(v),S=T,mm=round(mm*S/T,4),dz=dz,lo=lo,st=st,off=o,sc=T/S,kb=os.path.getsize(f'{OUT}{n}.webp')//1024)
def vtx(v,z):return z[np.where((v>-200).sum((1,2))>3000)[0][-1]]
def ct(c,sel):
    R=[r for n,r in ser(c) if r.endswith(sel)][0];v,z,s,o=vol(R);d=abs(z[1]-z[0]);w=max(1,round(5/d));v=np.stack([v[i:i+w].mean(0) for i in range(0,len(v)-w+1,w)]);z=z[:len(v)*w:w];t=vtx(v,z);k=(z>t-138)&(z<t+4);v=v[k];return v,s[0],w*d
def cta(v,z,mm):
    t=vtx(v,z);A=[];Z=np.arange(t-118,t-22,2.4)
    for q in Z:A.append(v[abs(z-q)<=3.1].max(0))
    return np.stack(A),Z
CT={'ct1':(452,'CT Plain'),'ct2':(48,'CT Plain'),'ct3':(413,'CT Plain 3mm'),'ct4':(403,'5MM STD'),'ct5':(33,'CT Plain'),'ct6':(489,'CT 5mm'),'inf':(348,'CT Plain')}
CA={'cta1':452,'cta2':48,'cta3':'084','cta4':'197','cta5':33,'cta6':'121'}
def go(k):
    if k in CT:v,mm,dz=ct(*CT[k]);return k,sheet(k,v,crop(v),mm,round(dz,2),-40,1,88)
    c=CA[k]
    if isinstance(c,int):v,z,s,o=vol(max([(n,r) for n,r in ser(c) if '4cc' in r])[1]);mm=s[0]
    else:
        q=np.load(f'/home/user/w/dl/an/{c}.npz');v=q['v'].astype('float32');z=q['o'][2]+np.arange(len(v))*q['s'][2];mm=q['s'][0]
    m,Z=cta(v,z,mm);b=crop(m);i=sheet(k,m,b,mm,2.4,-100,3,84);i['z0']=float(Z[0]);return k,i
if __name__=='__main__':
    a=sys.argv[1:] or [*CT,*CA]
    with Pool(4) as p:R=dict(p.map(go,a,chunksize=1))
    f='/home/user/w/meta.json';M=json.load(open(f)) if os.path.exists(f) else {};M.update(R);json.dump(M,open(f,'w'));[print(k,v) for k,v in R.items()]
