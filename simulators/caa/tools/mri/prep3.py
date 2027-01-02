import ants,numpy as np
from PIL import Image
P='raw/sub-010277_ses-01_';D=dict(np.load('vol.npz'))
ref=ants.image_read('ref.nii.gz');T2=ref.new_image_like(D['t2']);bm=ref.new_image_like((D['bm']>.5).astype('float32'))
mgc=ants.image_read('mgc.nii.gz').numpy();sw={k:ants.image_read(f'swi_{k}.nii.gz').numpy() for k in('pos','neg')}
# arrays are in file order; build images with own geometry. ants=LPS: +x left,+y posterior
def mk(a,fx,ang):
    a=a[::fx] ;im=ants.from_numpy(np.ascontiguousarray(a),spacing=(.8,)*3)
    # file axis1 = anterior; axis2 = superior (tested); axis0 +/-R
    c,s=np.cos(ang),np.sin(ang);M=np.array([[1,0,0],[0,-c,-s],[0,-s,c]],float)
    im.set_direction(M);ctr=np.array([0,17,8.]);im.set_origin(tuple(ctr-M@(np.array(a.shape)*.4)));return im
res={}
for fx in(1,-1):
    for fz in(1,-1):
      for ang in(-.4,.0,.4):
        im=mk(mgc[:,:,::fz],fx,ang)
        r=ants.registration(T2,im,'Rigid',initial_transform='id.mat',mask=bm,aff_metric='mattes',aff_iterations=(150,60,0,0),aff_shrink_factors=(6,4,2,1),aff_smoothing_sigmas=(3,2,1,0))
        w=ants.apply_transforms(ref,im,r['fwdtransforms']);mi=ants.image_mutual_information(T2*bm,w*bm)
        print(fx,fz,ang,round(mi,4),flush=True);res[(fx,fz,ang)]=(mi,r['fwdtransforms'])
rank=sorted(res,key=lambda k:res[k][0]);print([ (k,round(res[k][0],4)) for k in rank])
fx,fz,ang=rank[0];im=mk(mgc[:,:,::fz],fx,ang)
from functools import partial
T1=ref.new_image_like(D['t1'])
r=ants.registration(T2,im,'Rigid',initial_transform=res[rank[0]][1][0],mask=bm,aff_metric='mattes',aff_iterations=(200,200,100,20),aff_shrink_factors=(4,3,2,1),aff_smoothing_sigmas=(2,1,1,0));tx=r['fwdtransforms']
ap=lambda a,i='bSpline':ants.apply_transforms(ref,mk(a[:,:,::fz],fx,ang),tx,interpolator=i).numpy()
D['mg']=ap(mgc);D['spos']=ap(sw['pos']);D['sneg']=ap(sw['neg']);D['cov']=ap(np.ones(mgc.shape,'float32'),'linear');D.pop('mg0',None);np.savez('vol.npz',**D)
