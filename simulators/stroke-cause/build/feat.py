import csv,json,os,numpy as np,nibabel as nb
from scipy import ndimage as N
from multiprocessing import Pool
R='/home/user/w/soop/s/'
def f(r):
    n=r['participant_id'][4:];d=R+n+'/'
    if not os.path.exists(d+'ac.nii.gz'):return None
    try:
        T=nb.as_closest_canonical(nb.load(d+'tr.nii.gz'));A=nb.as_closest_canonical(nb.load(d+'ac.nii.gz'))
        t=np.squeeze(T.get_fdata(dtype=np.float32));a=np.squeeze(A.get_fdata())>.5
        if t.ndim>3 or a.shape!=t.shape:return None
        v=np.prod(T.header.get_zooms()[:3])/1000
        b=t>np.percentile(t,99)*.2;b=N.binary_opening(b,iterations=2);l,k=N.label(b);b=l==np.argmax(np.bincount(l.ravel())[1:])+1
        xs=np.where(b.any((1,2)))[0];mx=(xs.min()+xs.max())/2;zs=np.where(b.sum((0,1))>200)[0]
        l,k=N.label(a,np.ones((3,3,3)));C=[]
        for i in range(1,k+1):
            q=np.argwhere(l==i);vol=len(q)*v
            if vol<.03:continue
            c=q.mean(0);C.append([round(float(vol),2),round(float((c[0]-mx)/(xs.max()-xs.min())),2),round(float(c[1]/t.shape[1]),2),round(float((c[2]-zs.min())/(zs.max()-zs.min())),2)])
        C.sort(reverse=True)
        s=np.median(t[b]);con=float(np.median(t[a])/s) if a.any() else 0
        return dict(n=n,e=r['etiology'].strip('"')[0],sex=r['sex'],age=r['age'],nih=r['nihss'],prior=r['priorstroke'],ml=round(float(a.sum()*v),1),k=len(C),C=C[:12],con=round(con,2),nz=t.shape[2])
    except Exception as e:return None
rows=[r for r in csv.DictReader(open('/home/user/w/soop/participants.tsv'),delimiter='\t') if r['etiology'].strip('"')[:1] in '12345']
with Pool(4) as p:O=[x for x in p.map(f,rows,chunksize=8) if x]
json.dump(O,open('/home/user/w/soop/feat.json','w'));print(len(O))
import collections
for e in '12345':
    q=[o for o in O if o['e']==e];print(e,len(q),'median ml',np.median([o['ml'] for o in q]),'k>=3',np.mean([o['k']>=3 for o in q]).round(2),'both sides',np.mean([any(c[1]<-.06 for c in o['C']) and any(c[1]>.06 for c in o['C']) for o in q]).round(2),'one <1.5ml',np.mean([o['k']==1 and o['ml']<1.8 for o in q]).round(2))
