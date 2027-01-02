"""Levels each head (rigid, no scaling) and writes plain CT and CTA on one grid: 480 x 480 x 140, 0.45 x 0.45 x 1 mm, x to the patient's left, y to the back, z up."""
import SimpleITK as I,numpy as np,sys,os
from multiprocessing import Pool
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1);I.ProcessObject.SetGlobalWarningDisplay(False)
def grid(px,dz,c,nz):n=int(round(480*.45/px));im=I.Image(n,n,int(nz/dz),I.sitkFloat32);im.SetSpacing((px,px,dz));im.SetOrigin((c[0]-(n-1)/2*px,c[1]-(n-1)/2*px,c[2]-nz+dz/2));return im
def head(F):
    A=I.GetArrayFromImage(F);from scipy import ndimage as nd
    m=nd.binary_opening(A[:,::4,::4]>150,np.ones((1,2,2)));l,k=nd.label(m);m=l==1+np.argmax(nd.sum(m,l,range(1,k+1)));z,y,x=np.where(m);sp=F.GetSpacing()
    D=np.array(F.GetDirection()).reshape(3,3);P=(np.stack([x*4,y*4,z],1)*sp)@D.T+F.GetOrigin();top=P[:,2].max();s=P[:,2]>top-80;return np.array([(P[s,0].min()+P[s,0].max())/2,(P[s,1].min()+P[s,1].max())/2,top+3])
def reg(f,m,T,mask=None):
    R=I.ImageRegistrationMethod();R.SetMetricAsCorrelation();R.SetMetricSamplingStrategy(R.REGULAR);R.SetMetricSamplingPercentage(.3);R.SetInterpolator(I.sitkLinear);R.SetOptimizerAsRegularStepGradientDescent(2.,.002,150);R.SetOptimizerScalesFromPhysicalShift();R.SetShrinkFactorsPerLevel([3,1]);R.SetSmoothingSigmasPerLevel([3,1]);R.SetInitialTransform(T,True);R.Execute(f,m);return R.GetMetricValue()
cl=lambda a:I.Clamp(a,I.sitkFloat32,-100,400)
def ref():
    F=I.ReadImage('s/114/ncct.nii.gz',I.sitkFloat32);c=head(F);T=I.Euler3DTransform();T.SetTranslation(c.tolist());g=grid(2.,2.,(0,0,0),130)
    for _ in range(3):  # level left to right against its own mirror image
        A=I.Resample(F,g,T,I.sitkLinear,-1000.);B=I.GetImageFromArray(I.GetArrayFromImage(A)[:,:,::-1]);B.CopyInformation(A);M=I.Euler3DTransform();M.SetCenter((0,0,-55));reg(cl(A),cl(B),M);p=M.GetParameters();H=I.Euler3DTransform();H.SetCenter((0,0,-55));H.SetRotation(0,-p[1]/2,-p[2]/2);H.SetTranslation((p[3]/2,0,0))
        C=I.CompositeTransform([T,H]);q=np.array(T.GetMatrix()).reshape(3,3);h=np.array(H.GetMatrix()).reshape(3,3);N=I.Euler3DTransform();N.SetMatrix((q@h).ravel().tolist(),1e-6);N.SetTranslation(C.TransformPoint((0,0,0)));T=N;print('mirror',[round(x,3) for x in p])
    return T
def run(q):
    i,Rp,Rm=q;d=f's/{i:03d}/';F=I.ReadImage(d+'ncct.nii.gz',I.sitkFloat32);T=I.Euler3DTransform();T.SetMatrix(Rm);T.SetTranslation(Rp)
    if i!=114:
        g=grid(2.,2.,(0,0,0),120);A=I.Resample(I.ReadImage('s/114/ncct.nii.gz',I.sitkFloat32),g,T,I.sitkLinear,-1000.);best=None;c=head(F)
        for a in(0,.3,-.3):
            S=I.Similarity3DTransform();S.SetCenter((0,0,-55));S.SetRotation((1,0,0),a);S.SetTranslation(c.tolist());v=reg(cl(A),cl(F),S)
            if best is None or v<best[0]:best=(v,S)
        S=best[1];T=I.Euler3DTransform();T.SetCenter((0,0,-55));T.SetMatrix((np.array(S.GetMatrix())/S.GetScale()).tolist(),1e-5);T.SetTranslation(S.GetTranslation())
        f=I.Resample(F,grid(1.,1.,(0,0,0),150),T,I.sitkLinear,-1000.);h=head(f);h[1]=h[1];U=I.Euler3DTransform();U.SetTranslation(h.tolist());C=I.CompositeTransform([T,U]);v=round(best[0],3)
    else:C=T;v=0
    h=grid(.45,1.,(0,0,0),140);X=I.CompositeTransform([I.ReadTransform(d+'cta.tfm'),C]);o={}
    o['ct']=I.GetArrayFromImage(I.Resample(F,h,C,I.sitkLinear,-1000.)).astype('int16');o['cta']=I.GetArrayFromImage(I.Resample(I.ReadImage(d+'cta.nii.gz',I.sitkFloat32),h,X,I.sitkLinear,-1000.)).astype('int16')
    o['cow']=I.GetArrayFromImage(I.Resample(I.ReadImage(d+'cow_segmentation.nii.gz',I.sitkFloat32),h,C,I.sitkNearestNeighbor,0.)).astype('uint8');np.savez(f'g/{i:03d}.npz',**o)
    return i,v,{int(k):[int(x) for x in np.argwhere(o['cow']==k).mean(0)] for k in np.unique(o['cow']) if k}
if __name__=='__main__':
    T=ref();L=eval(sys.argv[1])
    with Pool(4) as p:
        for r in p.imap_unordered(run,[(i,T.GetTranslation(),T.GetMatrix()) for i in L]):print(r,flush=True)
