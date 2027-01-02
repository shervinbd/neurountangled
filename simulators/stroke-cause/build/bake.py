# DWI grid to 208x258 at 0.9 mm (DWI, ADC, outline); FLAIR aligned to DWI at 416x516, 0.45 mm. One tile per DWI slice.
import SimpleITK as I,numpy as np,os,json
from scipy import ndimage as N
from PIL import Image
from multiprocessing import Pool
R='/home/user/w/soop/s/';O='/home/user/w/site/scans/';os.makedirs(O,exist_ok=True)
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1)
C=dict(lacune='1050',carotid='892',af='681',pons='718',dissect='1391',monitor='792',pfo='253',lv='1678',endo='122',cancer='1482',two='622',esus='643',web='69',
 Lwedge='1338',Lscatter='458',Lborder='141',Llacune='472',Lbranch='1375',Lmulti='1580',Lpica='435',Ldeep='518',Lsmall2='149',Lwedge2='759')
def rd(p):
    v=I.ReadImage(p,I.sitkFloat32)
    if v.GetDimension()==4:v=v[:,:,:,0]
    return I.DICOMOrient(v,'LPS')
def reg(F,T):
    r=I.ImageRegistrationMethod();r.SetMetricAsMattesMutualInformation(40);r.SetMetricSamplingStrategy(r.RANDOM);r.SetMetricSamplingPercentage(.2,7);r.SetInterpolator(I.sitkLinear)
    r.SetOptimizerAsRegularStepGradientDescent(1.,1e-3,120);r.SetOptimizerScalesFromPhysicalShift();r.SetShrinkFactorsPerLevel([4,2]);r.SetSmoothingSigmasPerLevel([2,1])
    r.SetInitialTransform(I.CenteredTransformInitializer(T,F,I.Euler3DTransform(),I.CenteredTransformInitializerFilter.GEOMETRY) if 0 else I.Euler3DTransform(),inPlace=False)
    c=T.TransformContinuousIndexToPhysicalPoint([(s-1)/2 for s in T.GetSize()]);e=I.Euler3DTransform();e.SetCenter(c);r.SetInitialTransform(e,inPlace=False)
    return r.Execute(T,F)
def one(a):
    k,n=a;d=R+n+'/';T=rd(d+'tr.nii.gz');A=rd(d+'adc.nii.gz');F=rd(d+'fl.nii.gz');M=rd(d+'ac.nii.gz');H=rd(d+'ch.nii.gz') if os.path.exists(d+'ch.nii.gz') else None
    X=reg(F,T);t=I.GetArrayFromImage(T);th=np.percentile(t,99)*.2;b=N.binary_opening(t>th,iterations=2);l,_=N.label(b);b=l==np.argmax(np.bincount(l.ravel())[1:])+1
    zz,yy,xx=np.where(b);p=T.TransformContinuousIndexToPhysicalPoint(((xx.min()+xx.max())/2.,(yy.min()+yy.max())/2.,0.));S=T.GetSize();D=np.array(T.GetDirection()).reshape(3,3)
    def smp(im,X,w,h,mm,sub=(0,)):
        o=0
        for s in sub:
            g=I.Image(w,h,S[2],I.sitkFloat32);g.SetSpacing((mm,mm,T.GetSpacing()[2]));g.SetDirection(T.GetDirection());g.SetOrigin((np.array(p)-D[:,0]*mm*(w-1)/2-D[:,1]*mm*(h-1)/2+D[:,2]*s).tolist());o=o+I.GetArrayFromImage(I.Resample(im,g,X,I.sitkLinear,0.))
        return o/len(sub)
    E=I.Transform();nt=np.median(t[b]);ts=smp(T,E,208,258,.9)/nt;ad=smp(A,E,208,258,.9);na=np.median(ad[(ts>.5)&(ad>0)])
    p10=10.**round(np.log10(800/na));ad=ad*p10;print(k,'ADC brain median',na,'scale',p10,flush=True)
    fl=smp(F,X,416,516,.45,(-1.5,0,1.5));bb=(ts>.5);fl/=np.median(fl[:,::2,::2][bb]);ac=smp(M,E,208,258,.9)>.5;ch=smp(H,E,208,258,.9)>.5 if H is not None else np.zeros_like(ac)
    ar=np.array([N.binary_opening(s>.45,iterations=3).sum() for s in ts]);z=np.where(ar>2200)[0];z0,z1=max(0,z.min()-1),min(len(ts)-1,z.max());q=slice(z0,z1+1);ts,ad,fl,ac,ch=[v[q] for v in(ts,ad,fl,ac,ch)]
    Z=len(ts);Rw=-(-Z//6)
    def sheet(v,w,h):
        o=np.zeros((Rw*h,6*w),np.uint8)
        for i in range(Z):o[i//6*h:i//6*h+h,i%6*w:i%6*w+w]=v[i]
        return Image.fromarray(o)
    c8=lambda v:np.clip(np.nan_to_num(v),0,255).astype(np.uint8);up=lambda v:np.stack([np.asarray(Image.fromarray(s).resize((416,516),Image.BICUBIC)) for s in v.astype(np.float32)])
    sheet(c8(ts/4*255),208,258).save(O+k+'-d.webp',quality=90,method=5);sheet(c8(ad/10),208,258).save(O+k+'-a.webp',quality=84,method=5);sheet(c8(fl/3.2*255),416,516).save(O+k+'-f.webp',quality=78,method=5)
    sheet((ac*120+ch*240*(~ac)).astype(np.uint8),208,258).save(O+k+'-m.webp',lossless=True)
    lb,nc=N.label(ac,np.ones((3,3,3)));vol=np.bincount(lb.ravel())[1:]*.81*T.GetSpacing()[2]/1000
    s=ac.sum((1,2));sl=[int(x) for x in np.where(s)[0]];core=ac&(ad<1500)
    nb=(ts>.6)&(ts<1.4)&(ad>550)&(ad<1050)&~ac&~ch
    m=dict(n=Z,z=int(s.argmax()),sl=[sl[0],sl[-1]],k=int((vol>.03).sum()),ml=round(float(ac.sum()*.81*T.GetSpacing()[2]/1000),1),adc=int(round(np.median(ad[core]),-1)),norm=int(round(np.median(ad[nb]),-1)),gap=round(T.GetSpacing()[2],1),src='sub-'+n)
    # preview: DWI, ADC, FLAIR for up to 7 lesion slices
    pk=sl if len(sl)<=9 else [sl[i] for i in np.linspace(0,len(sl)-1,9).round().astype(int)];rows=[np.hstack([c8(x) for x in(np.where(N.binary_dilation(ac[z])&~ac[z],255,ts[z]/3*255),ad[z]/7,fl[z,::2,::2]/2.4*255)]) for z in pk]
    im=Image.fromarray(np.hstack([np.vstack([r[:,j*208:j*208+208] for j in range(3)]) for r in rows]));im.resize((im.width*6//10,im.height*6//10)).save(f'/home/user/w/pv/{k}.jpg',quality=80);return k,m
if __name__=='__main__':
    os.makedirs('/home/user/w/pv',exist_ok=True)
    with Pool(4) as p:J=dict(p.imap_unordered(one,C.items()))
    J={k:J[k] for k in C};json.dump(J,open('/home/user/w/scans.json','w'));[print(k,v) for k,v in J.items()]
