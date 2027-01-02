# Writes map.json: a label for every voxel of the brain, and where each pathway and area runs, so that any infarct can be localized.
# Needs antspyx, nibabel, nilearn, pillow, scipy, pandas. usage: python build/map.py WORKDIR CerebrA_dseg.nii.gz CerebrA_dseg.tsv
# Labels: CerebrA (Manera 2020, CC0) on the MNI 2009 template. Pathways: the hand-drawn MNI paths of the Stroke syndromes simulator.
import sys,os,json,gzip,base64,shutil,csv,re,glob
import numpy as np,ants,nibabel as nib,nilearn,pandas as pd
from PIL import Image
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS=None
W,SEG,TSV=sys.argv[1:4];H=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));V=H+'/../vascular-territories/';un=lambda s,t:np.frombuffer(gzip.decompress(base64.b64decode(s)),t)
v={r['k']:r['d'] for r in json.load(open(V+'mri/tree.json'))}['vol'];m=v['mri'];nx,ny,nz=m['dim'];C=m['cols'];o=np.array(m['org']);sp=m['sp']
def sv(a,f,org,s):A=np.diag([s,s,s,1.]);A[:3,3]=org;nib.save(nib.Nifti1Image(a.astype('float32'),A),W+'/'+f);return ants.image_read(W+'/'+f)
M=np.unpackbits(un(v['mask'],np.uint8))[:nx*ny*nz].reshape(nz,ny,nx);a=np.asarray(Image.open(V+'mri/t1.webp').convert('L'));t1=np.stack([a[(q//C)*ny:(q//C+1)*ny,(q%C)*nx:(q%C+1)*nx] for q in range(nz)])
T=sv((t1.astype('float32')*M).transpose(2,1,0),'t1b.nii.gz',o,sp)
# --- same alignment as vascular-territories/build/reg2.py
if not os.path.exists(W+'/fwd0.nii.gz'):
    p=glob.glob(os.path.dirname(nilearn.__file__)+'/datasets/data/mni_icbm152_t1*')[0].split('t1_tal')[0];g,w,t=[nib.load(p+k+'_tal_nlin_sym_09a_converted.nii.gz') for k in('gm','wm','t1')];G,Q,K=[np.asarray(i.dataobj).astype(float).squeeze() for i in(g,w,t)]
    k=(K/K.max()>0)&nd.binary_fill_holes(nd.binary_closing((G+Q)/max(G.max(),Q.max())>.2,iterations=3));nib.save(nib.Nifti1Image((K*k).astype('float32'),t.affine),W+'/mni.nii.gz');F=ants.image_read(W+'/mni.nii.gz')
    r=ants.registration(ants.resample_image(T,(1.5,)*3,False,0),ants.resample_image(F,(1.5,)*3,False,0),'SyNRA',reg_iterations=(100,70,40),random_seed=1)
    for k in('fwdtransforms','invtransforms'):
        for i,f in enumerate(r[k]):shutil.copy(f,f'{W}/{k[:3]}{i}'+('.mat' if f.endswith('.mat') else '.nii.gz'))
def w(P):
    q=pd.DataFrame(np.atleast_2d(np.asarray(P,float))*[-1.,-1,1],columns=list('xyz'));return ants.apply_transforms_to_points(3,q,[W+'/inv0.mat',W+'/inv1.nii.gz'],whichtoinvert=[True,False]).values[:,:3]*[-1,-1,1]
# --- labels in template space
S=nib.load(SEG);L=np.asarray(S.dataobj).astype(int);ao=S.affine[:3,3];ROW=list(csv.DictReader(open(TSV),delimiter='\t'));NM={}
for r in ROW:NM.setdefault(r['name'],[]).append(int(r['index']))
N=lambda *n:np.isin(L,sum((NM[k] for k in n),[]))
x,y,z=np.meshgrid(*[np.arange(k)+ao[i] for i,k in enumerate(L.shape)],indexing='ij');D=lambda a:nd.distance_transform_edt(~a)
for r in ROW:
    if r['hemisphere']=='L' and (L==int(r['index'])).any():assert np.median(x[L==int(r['index'])])<=0,r
name=sorted(k for k in NM if 'entricle' not in k and k not in('Brainstem','Optic Chiasm'))+['Midbrain','Pons','Medulla','Internal capsule, front limb','Internal capsule, back limb','Corona radiata','Centrum semiovale','Corpus callosum'];ID={k:i+1 for i,k in enumerate(name)};R=np.zeros(L.shape,'uint8')
for k in name:
    if k in NM:R[N(k)]=ID[k]
st=N('Brainstem');R[st&(z>-20)]=ID['Midbrain'];R[st&(z<=-20)&(z>-46)]=ID['Pons'];R[st&(z<=-46)]=ID['Medulla']
R[N('Ventral Diencephalon')&(z<-4)&(y<-12)&(abs(x)<20)]=ID['Midbrain']
free=(L==0);cau,put,tha,ven=D(N('Caudate')),D(N('Putamen','Pallidum')),D(N('Thalamus')),D(N('Lateral Ventricle'));deep=free&(z>-8)&(z<20)&(abs(x)>6)&(abs(x)<34)
back=deep&(put<8)&(tha<8);front=deep&(put<8)&(cau<8)&(y>-2)&~(tha<cau);cc=free&(abs(x)<11)&(ven<9)&(z>0)&(z<34)
cr=free&(z>=18)&(z<32)&(abs(x)<34)&(abs(x)>9)&(ven<14);cs=free&(z>=32)&(abs(x)<36)&(abs(x)>10)
for q,k in((cs,'Centrum semiovale'),(cr,'Corona radiata'),(cc,'Corpus callosum'),(back,'Internal capsule, back limb'),(front,'Internal capsule, front limb')):
    if k=='Centrum semiovale':q=q&(D(R>0)>4)
    R[q]=ID[k]
sv(R,'lab.nii.gz',ao,1.);T2=ants.image_read(W+'/lab.nii.gz');dim,org=v['dim'],np.array(v['org']);ref=sv(np.zeros(dim),'ref.nii.gz',org,v['sp'])
O=ants.apply_transforms(ref,T2,[W+'/fwd0.nii.gz',W+'/fwd1.mat'],interpolator='nearestNeighbor').numpy().round().astype('uint8')
tis=np.unpackbits(un(v['tis'],np.uint8))[:np.prod(dim)].reshape(dim[::-1]).transpose(2,1,0).astype(bool)
# tissue without a label takes the nearest one; white matter more than 3 mm from it is called white matter under that place (128 is added)
i=nd.distance_transform_edt(O==0,return_indices=True);d,ix=i;fill=O[tuple(ix)];A=np.where(O>0,O,fill+np.where(d*v['sp']>3,128,0));A[~tis]=0;A=A.astype("uint8")
# --- pathways and areas, copied from vascular-territories/build/export.py
Y=json.load(open(H+'/../stroke-syndromes/brain.json'));TR={k:np.array(t['p'],float).reshape(-1,3) for k,t in Y['tract'].items()};src=open(V+'build/export.py').read()
def res(P,s=2.5):
    t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];k=max(3,int(t[-1]/s)+1);return np.stack([np.interp(np.linspace(0,t[-1],k),t,P[:,j]) for j in range(3)],1)
NOT={};E=dict(np=np);exec(re.search(r'^for k,g in (dict\(opt=.*?\))\.items',src,re.M).group(0).replace('for k,g in ','NOT0=').replace('.items',''),E);exec(re.search(r'^USE=.*',src,re.M).group(0),E);exec(re.search(r'^CUT=.*',src,re.M).group(0),E);exec(re.search(r'^BALL=dict\(.*?\n(?=for )',src,re.M|re.S).group(0),E)
P={};flat=lambda q:np.round(q,1).tolist()
for k,r in E['USE'].items():
    q=res(TR[k]);q=q[E['CUT'][k](q)] if k in E['CUT'] else q;P[k]=dict(r=r,no=E['NOT0'].get(k,''),L=flat(w(q)),R=flat(w(q*[-1,1,1])))
for k,(q,r) in E['BALL'].items():q=np.array(q,float);P[k]=dict(r=r,no='',L=flat(w(q)),R=flat(w(q*[-1,1,1])))
json.dump(dict(names=name,lab=base64.b64encode(gzip.compress(A.transpose(2,1,0).tobytes(),9)).decode(),fn=P,mid=[round(float(q),1) for q in w([(0,-30,z) for z in range(-60,-4,5)])[:,0]],midz=[round(float(q),1) for q in w([(0,-30,z) for z in range(-60,-4,5)])[:,2]]),open(H+'/map.json','w'),separators=(',',':'))
c=np.bincount(A[tis]&127,minlength=len(name)+1)*v['sp']**3/1000;print({k:round(c[i],1) for k,i in ID.items()},'none',c[0],os.path.getsize(H+'/map.json'))
print('midbrain',w([(-5,-21,-13)]),'caudate',w([(-12,14,6)]))
# picture to check by eye
import colorsys
co=np.array([[0,0,0]]+[[int(255*q) for q in colorsys.hsv_to_rgb(i*.382%1,.85,1)] for i in range(127)],'uint8');im=[]
for mm in(-50,-32,-14,2,10,22,36,52):
    k=int(round((mm-org[2])/v['sp']));kk=int(round((mm-o[2])/sp));g=t1[kk][::-1,::-1];xi=((np.arange(nx)*sp+o[0]-org[0])/v['sp']).round().astype(int);yi=((np.arange(ny)*sp+o[1]-org[1])/v['sp']).round().astype(int);l=A[np.clip(xi,0,dim[0]-1)][:,np.clip(yi,0,dim[1]-1),k].T[::-1,::-1]
    q=np.stack([g]*3,-1);im.append(np.where((l>0)[...,None],q*.6+co[l&127]*.4*np.where(l>127,.4,1)[...,None],q).astype('uint8'))
Image.fromarray(np.vstack([np.hstack(im[:4]),np.hstack(im[4:])])).save(W+'/check.png')
