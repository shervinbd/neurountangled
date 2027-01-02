# From the CAA brain explorer (healthy volunteer, OpenNeuro ds000221, CC0): the brain surface and a light FLAIR volume.
# Usage: python brain.py CAA_SITE_DIR OUT_DIR
import sys,json,numpy as np,base64,gzip
from PIL import Image
from collections import defaultdict
Image.MAX_IMAGE_PIXELS=None
S,O=sys.argv[1:3];D={r['k']:r['d'] for r in json.load(open(S+'/brain-data.json')) if 'k' in r};v=D['vol'];nx,ny,nz=v['dim'];C=v['cols']
un=lambda s,t:np.frombuffer(gzip.decompress(base64.b64decode(s)),t)
m=np.unpackbits(un(v['mask'],np.uint8))[:nx*ny*nz].reshape(nz,ny,nx)
a=np.asarray(Image.open(S+'/mri/flair.webp').convert('L'));f=np.stack([a[(k//C)*ny:(k//C+1)*ny,(k%C)*nx:(k%C+1)*nx] for k in range(nz)])
ks=np.arange(32,32+48*3,3);sheet=lambda q:np.concatenate([np.concatenate([q[k] for k in ks[r*8:r*8+8]],1) for r in range(6)],0)
F,M=sheet(f),sheet(m)
Image.fromarray(np.stack([F,(M*255).astype('uint8'),F*0],-1).astype('uint8')).save(O+'/flair.webp',quality=82,method=6)  # red: signal, green: inside the skull
json.dump([dict(nx=nx,ny=ny,cols=8,rows=6,z0=v['org'][2]+32*v['sp'],dz=3*v['sp'],ox=v['org'][0],oy=v['org'][1],sp=v['sp'])],open(O+'/flair.json','w'))
json.dump([dict(k='brain',**D['brain'])],open(O+'/brain.json','w'));import os;print([(x,os.path.getsize(f'{O}/{x}')) for x in os.listdir(O)])
p=un(D['brain']['p'],np.int16).reshape(-1,3)/100;print(p.min(0),p.max(0))
for q in [(-50,18,12),(-48,2,28),(-60,-40,14),(-58,-36,30),(-58,-54,-6),(-44,-62,36),(-8,12,58)]:
    d=np.linalg.norm(p-q,axis=1);print(q,p[d.argmin()],d.min().round(1))
