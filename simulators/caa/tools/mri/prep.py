# Real five-contrast MRI of one volunteer (OpenNeuro ds000221, sub-010277, CC0): true SWI from GRE magnitude + phase, all aligned to MNI axes at 0.75 mm
import ants,numpy as np,time
from scipy import ndimage as nd
P='raw/sub-010277_ses-01_';t0=time.time();L=lambda q:ants.image_read(P+q+'.nii.gz')
def log(*a):print(round(time.time()-t0),*a,flush=True)
t1,i2,t2,fl,mg,ph=[L(q) for q in('acq-mp2rage_T1w','inv-2_mp2rage','T2w','acq-highres_FLAIR','acq-mag_GRE','acq-phase_GRE')]
if i2.dimension==4:i2=ants.slice_image(i2,3,0)
a=i2.numpy();fg=nd.gaussian_filter(a,1)>np.percentile(a,99)*.09
t1c=t1.new_image_like(np.where(fg,t1.numpy(),0).astype('float32'))
# SWI: homodyne high-pass phase, negative mask to the 4th power
m=mg.numpy().astype(float);p=ph.numpy().astype(float);print('phase',p.min(),p.max(),mg.shape,mg.spacing)
p=(p-p.min())/(p.max()-p.min())*2*np.pi-np.pi;z=m*np.exp(1j*p);lp=nd.gaussian_filter(z.real,(3.2,3.2,3.2))+1j*nd.gaussian_filter(z.imag,(3.2,3.2,3.2))
hp=np.angle(z*np.conj(lp))
np.save('hp.npy',hp.astype('float32'))
n4=lambda im,k=2:ants.n4_bias_field_correction(im,mask=im.new_image_like((nd.gaussian_filter(im.numpy(),2)>np.percentile(im.numpy(),90)*.25).astype('float32')),shrink_factor=4,convergence={'iters':[40,40,30],'tol':1e-6})
mgc=n4(mg);log('n4 mag');t2c=n4(t2);flc=n4(ants.resample_image(fl,(1,.6,.6),False,0));log('n4 all')
for s,nm in((1,'pos'),(-1,'neg')):
    k=np.clip(1+s*hp/np.pi,0,1);k[(s*hp)>0]=1;ants.image_write(mg.new_image_like((mgc.numpy()*k**4).astype('float32')),f'swi_{nm}.nii.gz')
T=ants.image_read('tpl-MNIColin27_res-1_T1w.nii.gz')
r0=ants.registration(T,t1c,'Rigid');log('rigid')
sp=.75;ref=ants.make_image((232,288,248),spacing=(sp,)*3,origin=None) if 0 else None
# reference grid: x -87..87, y -119..85 , z -73..90 in RAS  (ants uses LPS)
import nibabel as nib
o=np.array([-87,-121,-74.]);n=(232,274,220);A=np.diag([sp,sp,sp,1.]);A[:3,3]=o;nib.save(nib.Nifti1Image(np.zeros(n,'float32'),A),'ref.nii.gz');ref=ants.image_read('ref.nii.gz')
ap=lambda im,tx,i='bSpline':ants.apply_transforms(ref,im,tx,interpolator=i)
T1=ap(t1c,r0['fwdtransforms']);out={'t1':T1}
for k,im in(('t2',t2c),('fl',flc),('mg',mgc)):
    r=ants.registration(t1c,im,'Rigid',aff_metric='mattes');tx=r0['fwdtransforms']+r['fwdtransforms'];out[k]=ap(im,tx);log(k)
    if k=='mg':
        for nm in('pos','neg'):out['s'+nm]=ap(ants.image_read(f'swi_{nm}.nii.gz'),tx)
        out['cov']=ap(im.new_image_like(np.ones(im.shape,'float32')),tx,'linear')
s=ants.registration(T1,T,'SyNRA',reg_iterations=(60,40,20));log('syn')
np.savez('stage.npz') if 0 else None
D=np.load('stage.npz');lab=T.new_image_like(D['lab'].astype('float32'));inf=T.new_image_like(D['infra'].astype('float32'))
bm=ants.image_read('tpl-MNIColin27_res-1_desc-brain_mask.nii.gz')
for k,im in(('lab',lab),('infra',inf),('bm',bm)):out[k]=ap(im,s['fwdtransforms'],'genericLabel' if k=='lab' else 'linear')
np.savez('vol.npz',**{k:v.numpy().astype('float32') for k,v in out.items()},org=o,sp=sp)
import shutil
for i,f in enumerate(s['invtransforms']):shutil.copy(f,f'inv{i}'+('.mat' if f.endswith('.mat') else '.nii.gz'));print('inv',i,f)
log('done')
