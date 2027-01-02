# Straighten patient 38 to the frame the CT reader uses, using that reader's own patient f sheet as the template
import SimpleITK as I,numpy as np,sys,time
from PIL import Image
t0=time.time()
P='/mnt/project-files/stroke-ct-reader/cases/'
def tmpl(n):
    s=np.asarray(Image.open(P+n+'-ct.webp'));s=s if s.ndim==2 else s[...,0]
    v=np.stack([s[k//7*516:k//7*516+516,k%7*416:k%7*416+416][::-1,::-1] for k in range(28)]).astype('float32')-40
    m=I.GetImageFromArray(v[:,::2,::2].copy());m.SetSpacing((.9,.9,5.));m.SetDirection((-1,0,0,0,-1,0,0,0,1));m.SetOrigin((416*.45/2-.45,516*.45/2+20-.45,-52+2.5));return m
A=tmpl('f');N=I.ReadImage('s/038/ncct.nii.gz',I.sitkFloat32)
cl=lambda a,lo=-40,hi=200:I.Clamp(a,I.sitkFloat32,lo,hi)
N2=I.Resample(N,[256,276,70],I.Transform(),I.sitkLinear,N.GetOrigin(),(N.GetSpacing()[0]*2,N.GetSpacing()[1]*2,N.GetSpacing()[2]),N.GetDirection(),-1000.)
c0=N.TransformContinuousIndexToPhysicalPoint([x/2 for x in N.GetSize()]);best=None
for dz in(-20,0,20):
    T=I.Similarity3DTransform();T.SetCenter((0,18.,15.));T.SetTranslation((c0[0],c0[1]-18,c0[2]-15+dz+10))
    R=I.ImageRegistrationMethod();R.SetMetricAsCorrelation();R.SetMetricSamplingStrategy(R.REGULAR);R.SetMetricSamplingPercentage(.3);R.SetInterpolator(I.sitkLinear);R.SetOptimizerAsRegularStepGradientDescent(3.,.003,150);R.SetOptimizerScalesFromPhysicalShift();R.SetShrinkFactorsPerLevel([3,1]);R.SetSmoothingSigmasPerLevel([2,1]);R.SetInitialTransform(T,True)
    try:R.Execute(cl(A),cl(N2));v=R.GetMetricValue()
    except Exception as e:print(e);v=9
    print(dz,round(v,3),T.GetScale(),T.GetTranslation())
    if best is None or v<best[0]:best=(v,T)
T=best[1];E=I.Euler3DTransform();E.SetCenter(T.GetCenter());E.SetMatrix((np.array(T.GetMatrix())/T.GetScale()).tolist(),1e-6);E.SetTranslation(T.GetTranslation());I.WriteTransform(E,'E.tfm')
print([round(x,2) for x in E.GetParameters()],round(time.time()-t0))
