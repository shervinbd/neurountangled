# Three neighboring DWI slices for each real patient (SOOP, OpenNeuro ds004889, CC0). Run in a folder that holds participants.tsv as p.tsv.
import csv,os,sys,json,urllib.request,numpy as np,nibabel as nib
from PIL import Image
U='https://s3.amazonaws.com/openneuro.org/ds004889/';OUT=sys.argv[1]
P={r['participant_id'][4:]:r for r in csv.DictReader(open('p.tsv'),delimiter='\t')}
for n in '124,401,1480,1398,703,581,289,376,390,96'.split(','):
    for k,p in(('m',f'derivatives/lesion_masks/sub-{n}/dwi/sub-{n}_space-TRACE_desc-lesionAcute_mask.nii.gz'),('t',f'sub-{n}/dwi/sub-{n}_rec-TRACE_dwi.nii.gz')):
        if not os.path.exists(f'{k}{n}.nii.gz'):open(f'{k}{n}.nii.gz','wb').write(urllib.request.urlopen(U+p).read())
    t=nib.as_closest_canonical(nib.load(f't{n}.nii.gz'));T=np.asarray(t.dataobj,float);T=T.reshape(T.shape[:3]);K=np.asarray(nib.as_closest_canonical(nib.load(f'm{n}.nii.gz')).dataobj)>.5
    c=K.sum((0,1));z=int(c.argmax());hi=np.percentile(T[...,z-1:z+2],99.8);dx,dy=t.header.get_zooms()[:2];b=np.argwhere(T[...,z]>hi*.12)
    cx,cy=(np.percentile(b,1,axis=0)+np.percentile(b,99,axis=0))/2;S=1.5;W,H=int(170*S),int(206*S);o=Image.new('L',(W*3,H))
    for j,k in enumerate((z-1,z,z+1)): # seen from below, front at the top: the patient's right is on the left
        s=np.clip(T[::-1,::-1,k].T/hi*255,0,255).astype('uint8');im=Image.fromarray(s).resize((round(s.shape[1]*dx*S),round(s.shape[0]*dy*S)),Image.BICUBIC);X=(T.shape[0]-1-cx)*dx*S;Y=(T.shape[1]-1-cy)*dy*S;o.paste(im.crop((round(X-W/2),round(Y-H/2),round(X-W/2)+W,round(Y-H/2)+H)),(j*W,0))
    o.save(f'{OUT}/{n}.webp',quality=84,method=6);r=P[n];print(n,o.size,os.path.getsize(f'{OUT}/{n}.webp'),r['sex'],r['age'],r['nihss'],r['etiology'],round(K.sum()*abs(np.linalg.det(t.affine[:3,:3]))/1000,1))
