"""Make the bleed-without-a-clot scan: a computer-added deep bleed in the left putamen of TopBrain 012, with every vein left as scanned.
Run from the project folder: python -I build/bleed.py <project folder>. Writes scans/012-ich.webp (R clot = 0, G edema, B blood)."""
import sys,json,numpy as np
from scipy import ndimage as nd
from PIL import Image
root=sys.argv[1]+'/scans/';i='012';info=next(s for s in json.load(open(root+'scans.json')) if s['id']==i);w,h,n,col,SP=(info[k] for k in('w','h','n','col','sp'))
rng=np.random.default_rng(12)
def noise(s):q=nd.gaussian_filter(rng.normal(size=(n,h,w)).astype('float32'),s/SP);return q/q.std()
def smooth(x,a,b):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
a=np.asarray(Image.open(root+i+'p.jpg').convert('L'));p=np.stack([a[k//col*h:(k//col+1)*h,k%col*w:(k%col+1)*w] for k in range(n)]).astype('float32')
hu=nd.gaussian_filter(np.interp(p,[0,10,150,230,255],[-150,-20,120,440,1500]),1.6);csf=smooth(-hu,-24,-12)
c,r=(121,99,104),(9,17,12);z,y,x=np.ogrid[:n,:h,:w];t=.18;X=(x-c[0])*SP;Y=(y-c[1])*SP;Z=(z-c[2])*SP
u,v=X*np.cos(t)-Y*np.sin(t),X*np.sin(t)+Y*np.cos(t);d=np.sqrt((u/r[0])**2+(v/r[1])**2+(Z/r[2])**2)+.17*noise(4.5)+.08*noise(2)
B=smooth(-d,-1.06,-.92)*(1-.8*csf);dist=nd.distance_transform_edt(B<.5)*SP+0.9*noise(4);E=smooth(-dist,-6.5,-3)*(1-csf)
B=nd.gaussian_filter(B,.5);E=nd.gaussian_filter(E,.8);q=lambda v:(np.round(np.clip(v,0,1)*15)*17).astype('uint8');V=np.stack([np.zeros_like(q(E)),q(E),q(B)],-1);rows=-(-n//col)
S=np.zeros((rows*h,col*w,3),'uint8')
for k in range(n):S[k//col*h:(k//col+1)*h,k%col*w:(k%col+1)*w]=V[k]
Image.fromarray(S).save(root+i+'-ich.webp',lossless=True,quality=60,method=3);print('blood %.1f mL, edema %.1f mL'%((B>.5).sum()*SP**3/1000,(E>.3).sum()*SP**3/1000))
