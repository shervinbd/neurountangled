import sys,json,numpy as np,base64,gzip,ants,time,nibabel as nib,nilearn,os
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
S='/mnt/project-files/caa-brain-explorer/site';D={r['k']:r['d'] for r in json.load(open(S+'/brain-data.json')) if 'k' in r};v=D['vol'];nx,ny,nz=v['dim'];C=v['cols'];o=np.array(v['org']);sp=v['sp']
un=lambda s,t:np.frombuffer(gzip.decompress(base64.b64decode(s)),t)
M=np.unpackbits(un(v['mask'],np.uint8))[:nx*ny*nz].reshape(nz,ny,nx)
def vol(k):
    a=np.asarray(Image.open(f'{S}/mri/{k}.webp').convert('L'));return np.stack([a[(q//C)*ny:(q//C+1)*ny,(q%C)*nx:(q%C+1)*nx] for q in range(nz)])
t1,fl,t2=[vol(k) for k in('t1','flair','t2')];print(t1.shape,M.mean())
# find row orientation: compare with brain mesh y range
np.savez_compressed('real.npz',t1=t1,fl=fl,t2=t2,M=M,o=o,sp=sp)
Image.fromarray(np.hstack([t1[90],fl[90],t2[90],M[90]*255])).save('chk.png')
