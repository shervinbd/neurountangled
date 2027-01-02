import sys,json,os;sys.path[:0]=['/home/user/w','/home/user/w/hs2'];os.chdir('/home/user/w')
import numpy as np,nibabel as nib;from PIL import Image;import lob
from seg3 import load as L
from seg2 import R
S_={s['id']:s for s in json.load(open('scans.json'))};rng=np.random.default_rng(1);tot=[]
def rd(id,s,m=''):
    im=np.asarray(Image.open(f'app/scans/{id}{m}.webp').convert('L')).astype(float);S=s['S'];return np.stack([im[k//6*S:k//6*S+S,k%6*S:k%6*S+S] for k in range(s['nz'])])
for id,s in S_.items():
    w=rd(id,s)-40;m=rd(id,s,'-m')>128;S=s['S']
    if id in('c10','c11'):
        a,h,z,_=lob.load({'c10':'15','c11':'256'}[id]);i=nib.load(lob.D+{'c10':'15','c11':'256'}[id]+'/CT.nii');print(id,'native',i.header.get_zooms())
    elif int(id[1:])<10: a,_,z=L(s['src'])[:3];a=a.transpose(2,1,0)
    else: d=np.load(f'isles/sim/{id}.npz');a=d['a']
    if 'off' in s: o=[s['off'][1],s['off'][0]];a=a[:,o[0]:o[0]+S,o[1]:o[1]+S]
    else: # find offset by best match
        k=s['k'];best=min(((np.abs(np.clip(a[k,y:y+S,x:x+S],-40,215)-w[k])[::9,::9].mean(),y,x) for y in range(a.shape[1]-S+1) for x in range(a.shape[2]-S+1)));a=a[:,best[1]:best[1]+S,best[2]:best[2]+S]
    r=2/s['mm'];Y,X=np.mgrid[:S,:S];e=[]
    P=np.argwhere(m);Q=np.argwhere((a[:,:,:]>0)&(a<80));P=np.r_[P[rng.integers(len(P),size=40)],Q[rng.integers(len(Q),size=60)]]
    for k,y,x in P:
        c=(X-x)**2+(Y-y)**2<=r*r;v=np.clip(a[k][c],-40,215);
        if v.max()<100:e.append(w[k][c].mean()-v.mean())
    e=np.array(e);tot+=list(e);cx=np.argwhere(m)[:,2].mean();hx=np.argwhere((a>200).any(0))[:,1];mid=(hx.min()+hx.max())/2
    print(id,'n',len(e),'mean abs',round(abs(e).mean(),2),'max',round(abs(e).max(),2),'bias',round(e.mean(),2),'| clot x-mid mm',round((cx-mid)*s['mm'],1))
t=np.array(tot);print('all',len(t),abs(t).mean().round(2),np.percentile(abs(t),95).round(2),abs(t).max().round(2),t.mean().round(2))
