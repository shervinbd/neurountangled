import nibabel as nib,numpy as np,json,os
from PIL import Image
n=nib.as_closest_canonical(nib.load('/home/user/w/dl/rh/x/subarachnoid_hemorrhage_rhuh/sah_rhuh_024/sah_rhuh_024_ct.nii.gz'))
a=np.asarray(n.dataobj,'float32');print(a.shape,n.header.get_zooms(),a.min(),a.max(),np.percentile(a[a>1],[5,50,95]))
T=[]
b=np.argwhere(a>5);lo,hi=b.min(0),b.max(0)
v=[a[:,:,k:k+5].mean(2).T[::-1] for k in range(lo[2],hi[2]-4,5)]
v=v[3:27]
S=max(hi[0]-lo[0],hi[1]-lo[1])+13;S+=S%2;H=v[0].shape[0]
cx=(lo[0]+hi[0])//2;cy=H-1-(lo[1]+hi[1])//2
R=-(-len(v)//6);N=440;im=np.zeros((R*N,6*N),'uint8')
for k,s in enumerate(v):
    p=np.pad(s,S)[cy+S-S//2:cy+S+S//2,cx+S-S//2:cx+S+S//2]
    t=np.asarray(Image.fromarray(np.clip(p+40,0,255)).resize((N,N),3));t=np.where(t<42,0,t)
    im[k//6*N:k//6*N+N,k%6*N:k%6*N+N]=np.clip(np.rint(t),0,255)
o='/home/user/w/app/scans/ct4.webp';Image.fromarray(im).convert('RGB').save(o,quality=88,method=4)
f='/home/user/w/meta.json';M=json.load(open(f));M['ct4']=dict(n=len(v),S=N,mm=round(S/N,4),dz=5,lo=-40,st=1,off=[0,0],sc=N/S,kb=os.path.getsize(o)//1024);json.dump(M,open(f,'w'));print(M['ct4'])
i=Image.fromarray(im).point(lambda v:max(0,min(255,int((v-40)/80*255))));i.thumbnail((1500,1500));i.save('/home/user/w/v_ct4.jpg')
