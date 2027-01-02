# Writes simulated strokes, PRES and a pituitary hemorrhage into one healthy volunteer's MRI (OpenNeuro ds000221, CC0).
# Input: the t1 and flair sprites of the CAA brain explorer. Output: sprites of 12 slices per case and sequence.
import sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
SRC,OUT=sys.argv[1:3];nx,ny,nz=232,274,194;C=16;sp=.75;org=np.array([-87.,-122,-63.5]);rng=np.random.default_rng(4)
def vol(n):
    a=np.asarray(Image.open(f'{SRC}/{n}.webp').convert('L'));return np.stack([a[(k//C)*ny:(k//C+1)*ny,(k%C)*nx:(k%C+1)*nx] for k in range(nz)],0).astype('float32')
T1,FL=vol('t1'),vol('flair')
Z,Y,X=np.meshgrid(*[np.arange(n)*sp+o for n,o in((nz,org[2]),(ny,org[1]),(nx,org[0]))],indexing='ij');Z,Y,X=[a.astype('float32') for a in(Z,Y,X)]
# brain: tissue on T1, joined, without scalp and skull
t=nd.gaussian_filter(T1,1);b=nd.binary_erosion((t>85)&(t<250),iterations=4);l,n=nd.label(b);b=l==(np.bincount(l[l>0]).argmax());b=nd.binary_dilation(b,iterations=5)
brain=nd.binary_closing(b,iterations=4)&(Z>-50)
tis=nd.gaussian_filter(((T1>88)&brain).astype('float32'),.6)   # gray and white matter, not fluid
gray=nd.gaussian_filter(((T1>80)&(T1<172)&brain).astype('float32'),.7)
def nf(s):
    a=nd.gaussian_filter(rng.standard_normal((nz//2,ny//2,nx//2)).astype('float32'),s/2);a/=a.std();return nd.zoom(a,2,order=1)[:nz,:ny,:nx]
N1,N2=nf(9),nf(4)
S=lambda v,w:1/(1+np.exp(-np.clip(v/w,-30,30)))
def blob(c,r,w=.10):  # soft ellipsoid with a wavy edge
    d=np.sqrt(sum(((a-q)/s)**2 for a,q,s in zip((X,Y,Z),c,r)));return S(1-d+.10*N1+.05*N2,w*.6)
side=lambda s:S(X*s-.8,.4)
def occ(s,pole=1):    # medial occipital lobe on side s (+1 right); pole=0 leaves the tip alone
    m=np.maximum(blob((s*10,-77,1),(16,25,19)),blob((s*19,-62,-10),(12,16,8)))*side(s)*S(-Y-54+3.2*N2+2.5*N1+.25*np.abs(X),1.3)
    return m if pole else m*S(Y+91,1.5)
les={
 'occL':occ(-1,0),
 'tipL':blob((-12,-99,-2),(17,12,14))*side(-1),
 'both':np.maximum(occ(1),occ(-1)),
 'tempR':np.maximum(blob((50,-26,-6),(17,25,12)),blob((40,-44,2),(14,14,10)))*side(1),
 'parL':np.maximum(blob((-46,-48,34),(18,20,14)),blob((-34,-50,24),(13,15,12)))*side(-1),
}
zs={'default':np.linspace(-14,32,12),'parL':np.linspace(-2,48,12)}
def dwi(v,l):
    csf=S(v-58,7);base=np.where(brain,58+.22*np.clip(v,0,190),4)*(csf*.86+.14);base*=nd.gaussian_filter(brain.astype('float32'),1)
    a=base+l*tis*(178-6*N2);a=nd.gaussian_filter(a,(1.5,1.25,1.25));a=nd.zoom(nd.zoom(a,(1,.42,.42),order=1),(1,ny/round(ny*.42),nx/round(nx*.42)),order=1)[:nz,:ny,:nx]
    return a+rng.normal(0,2.6,a.shape)
def save(name,v,z,ax=0):
    ks=[int(round((q-org[2 if ax==0 else 1])/sp)) for q in z];im=[]
    for k in ks:
        s=(v[k] if ax==0 else v[:,k,:])[::-1,::-1];s=np.clip(s,0,255).astype('uint8')
        if ax: s=np.pad(s,((40,40),(0,0)))   # coronal slices padded to the same tile height
        im.append(s)
    h,w=im[0].shape;M=np.zeros((h*3,w*4),'uint8')
    for i,s in enumerate(im):M[i//4*h:(i//4+1)*h,i%4*w:(i%4+1)*w]=s
    Image.fromarray(M).save(f'{OUT}/{name}.webp',quality=80,method=6)
for n,l in les.items():
    z=zs.get(n,zs['default']);save(n+'-dwi',dwi(FL,l),z);save(n+'-flair',FL+l*tis*(60+34*gray-6*N2)*np.clip(1.25-FL/330,.4,1),z)
    v=(l*tis>.5);print(n,'ml',round(v.sum()*sp**3/1000),'slice',int(np.argmin(abs(z-(Z[v].mean())))))
save('normal-dwi',dwi(FL,FL*0),zs['default']);save('normal-flair',FL,zs['default'])
# PRES: swelling under the cortex at the back of both hemispheres, FLAIR bright, DWI nearly unchanged
pr=sum(blob(c,r,.3) for c,r in [((24,-80,10),(15,17,17)),((-25,-82,8),(16,16,18)),((30,-62,34),(14,17,12)),((-30,-64,33),(14,18,12)),((14,-84,22),(9,13,11)),((-13,-86,22),(9,12,11))]);pr=np.clip(pr,0,1)
wm=nd.gaussian_filter(((T1>158)&brain).astype('float32'),1.3);pr=pr*np.clip(.25+1.1*wm,0,1)*S(np.abs(X)-3,1)
z=np.linspace(-8,44,12);save('pres-flair',FL+pr*tis*(82+10*N2),z);save('pres-dwi',dwi(FL,pr*.07),z)
# pituitary hemorrhage pressing on the chiasm: coronal slices, bright and partly dark on T1
d=np.maximum(blob((0,2,-22),(13,10,9),.06),blob((0,3,-13),(9.5,8.5,8.5),.06));z=np.linspace(-9,15,12)
tex=nd.gaussian_filter(rng.standard_normal(T1.shape).astype('float32'),1.6);tex/=tex.std();low=S(-Z-24+1.5*N2,1)   # settled blood cells form a darker lower layer
def rim(v,c):e=np.exp(-((d-.5)/.22)**2);return v*(1-d)+d*c-e*26
save('pit-t1',rim(T1,214-88*low+9*tex),z,1);save('pit-flair',rim(FL,188-70*low+11*tex),z,1)
