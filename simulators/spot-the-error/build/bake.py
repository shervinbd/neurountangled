"""Makes the scan pictures of the report cases from the scans of other simulators. Run: python3 build/bake.py (needs Pillow and numpy)"""
import os
from PIL import Image
import numpy as np
H=os.path.dirname(os.path.abspath(__file__));S=H+'/../../';O=H+'/../img/'
def cut(f,z,w,h): r,c=divmod(z,6);return np.array(Image.open(S+f).convert('RGB'))[r*h:(r+1)*h,c*w:(c+1)*w].astype(float)
save=lambda a,n:Image.fromarray(np.clip(a,0,255).astype('uint8')).save(O+n+'.webp',quality=88,method=6)
# hemorrhage-ct, case c3: three slices, window 80, level 40. The files hold HU + 40
save(np.hstack([(cut('hemorrhage-ct/scans/c3.webp',z,448,448)[60:448,50:398,0]-40)/80*255 for z in (13,15,17)]),'bleed')
# stroke-mri, case e, slice 8: DWI, ADC and FLAIR, at the same brightness as in that simulator
d=cut('stroke-mri/scans/e-d.webp',8,208,258);f=cut('stroke-mri/scans/e-f.webp',8,416,516)[...,0]
big=lambda a:np.array(Image.fromarray(np.clip(a,0,255).astype('uint8')).resize((416,516),Image.LANCZOS)).astype(float)
save(np.hstack([big(d[...,0]/63.75/2.8*255),big(d[...,1]*10/1900*255),f/79.7/2.4*255]),'ages')
# stroke-ct, cases k and p: the slices that tools/group-bake.py already made
for a,b in (('ct-k','dark'),('ct-p','normal')): Image.open(S+f'../group/pics/{a}.webp').convert('RGB').save(O+b+'.webp',quality=88,method=6)
