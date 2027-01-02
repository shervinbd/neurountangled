# Turns the downloaded DWI (get.py, SOOP dataset, CC0) into one tiled image per case: 6 tiles a row, 208 x 252 px at 0.9 mm, patient's right on the left.
# Run in the folder that holds s/sub-*/tr.nii.gz and ac.nii.gz:  python3 bake.py OUT_FOLDER
import sys,json,numpy as np,nibabel as nb
from scipy import ndimage as N
from PIL import Image
C=dict(plaque=653,mca=270,lacune=527,carotid=461,carotid2=892,wrongside=34,afsmall=1290,afbig=198,doac=677,pfo=253,pfo2=662,aps=639,esus=456,afmid=870)
W,H,mm=208,252,.9;M={}
for k,n in C.items():
    i=nb.as_closest_canonical(nb.load(f's/sub-{n}/tr.nii.gz'));t=np.asarray(i.dataobj,dtype=np.float32).squeeze();z=i.header.get_zooms()[:3]
    m=np.asarray(nb.as_closest_canonical(nb.load(f's/sub-{n}/ac.nii.gz')).dataobj).squeeze()>0
    ref=np.percentile(t,70);b=N.binary_opening(t>np.median(t[t>ref])*.45,iterations=2);keep=np.where(b.sum((0,1))*z[0]*z[1]>4200)[0];ks=range(keep[0],keep[-1]+1)
    q=np.where(b);cx,cy=(np.percentile(q[0],1)+np.percentile(q[0],99))/2,(np.percentile(q[1],1)+np.percentile(q[1],99))/2;top=np.median(t[b])*3.0
    if k=='pfo':top=np.median(t[t>np.percentile(t,99)*.35])*3.0  # the noise floor is high in this scan, so the first mask is too wide
    X=cx-(np.arange(W)-(W-1)/2)*mm/z[0];Y=cy-(np.arange(H)-(H-1)/2)*mm/z[1];g=np.meshgrid(Y,X,indexing='ij');R=-(-len(ks)//6);S=np.zeros((R*H,6*W),'u1')
    for j,s in enumerate(ks):S[j//6*H:j//6*H+H,j%6*W:j%6*W+W]=np.clip(N.map_coordinates(t[:,:,s],[g[1],g[0]],order=1)/top,0,1)*255
    Image.fromarray(S).save(f'{sys.argv[1]}/{k}.webp',quality=88,method=6)
    c=m.sum((0,1));M[k]=dict(n=len(ks),z=int(c.argmax()-ks[0]),lo=int(np.where(c)[0][0]-ks[0]),hi=int(np.where(c)[0][-1]-ks[0]),ml=round(float(m.sum()*np.prod(z)/1000),1),sub=n)
print(json.dumps(M))
