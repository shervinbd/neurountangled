# rigid CTA -> NCCT, saved at 0.8 mm on the NCCT frame
import SimpleITK as I,numpy as np,sys,os,time
from multiprocessing import Pool
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1)
def reg(i):
    t0=time.time();d=f's/{i:03d}/';F=I.ReadImage(d+'ncct.nii.gz',I.sitkFloat32);M=I.ReadImage(d+'cta.nii.gz',I.sitkFloat32)
    f=I.Clamp(F,I.sitkFloat32,-200,1200);m=I.Clamp(M,I.sitkFloat32,-200,1200)
    s=lambda a,q:I.Resample(a,[int(n*z/q) for n,z in zip(a.GetSize(),a.GetSpacing())],I.Transform(),I.sitkLinear,a.GetOrigin(),(q,q,q),a.GetDirection(),-200.)
    f2,m2=s(f,2.),s(m,2.);best=None
    for init in (I.Euler3DTransform(),I.CenteredTransformInitializer(f2,m2,I.Euler3DTransform(),I.CenteredTransformInitializerFilter.GEOMETRY)):
        T=I.Euler3DTransform(init);T.SetCenter(f2.TransformContinuousIndexToPhysicalPoint([x/2 for x in f2.GetSize()])) if init.GetName()!='CompositeTransform' and T.GetCenter()==(0,0,0) else None
        R=I.ImageRegistrationMethod();R.SetMetricAsCorrelation();R.SetMetricSamplingStrategy(R.REGULAR);R.SetMetricSamplingPercentage(.25);R.SetInterpolator(I.sitkLinear);R.SetOptimizerAsRegularStepGradientDescent(2.,.002,120);R.SetOptimizerScalesFromPhysicalShift();R.SetShrinkFactorsPerLevel([3,1]);R.SetSmoothingSigmasPerLevel([3,0]);R.SetInitialTransform(T,True)
        try:R.Execute(f2,m2);v=R.GetMetricValue()
        except Exception as e:v=9
        if best is None or v<best[0]:best=(v,T)
    I.WriteTransform(best[1],d+'cta.tfm');return i,round(best[0],3),[round(x,2) for x in best[1].GetParameters()],M.GetSpacing(),M.GetSize(),round(time.time()-t0)
if __name__=='__main__':
    with Pool(4) as p:
        for r in p.imap_unordered(reg,eval(sys.argv[1])):print(r,flush=True)
