# Put each patient in one upright frame (true size, 0.45 mm pixels) and carry the ASPECTS regions over from the atlas head.
import SimpleITK as I,numpy as np,sys,time,pickle,os
from multiprocessing import Pool
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1)
PX,DZ,NX,NY,NZ,Z0=.45,1.,416,516,150,-62.   # frame: x right, y front, z up, mm from atlas origin
def frame(px,dz):
    im=I.Image(int(round(NX*.45/px)),int(round(NY*.45/px)),int(round(NZ*1./dz)),I.sitkFloat32);im.SetSpacing((px,px,dz));im.SetDirection((-1,0,0,0,-1,0,0,0,1));im.SetOrigin((NX*.45/2-px/2,NY*.45/2+20-px/2,Z0+dz/2));return im
def reg(f,m,T,metric='c',it=150,levels=((4,3),(2,1)),mask=None,lbf=False,pct=.3):
    R=I.ImageRegistrationMethod();R.SetMetricAsCorrelation() if metric=='c' else R.SetMetricAsMattesMutualInformation(40);R.SetMetricSamplingStrategy(R.REGULAR);R.SetMetricSamplingPercentage(pct);R.SetInterpolator(I.sitkLinear)
    if mask is not None:R.SetMetricFixedMask(mask)
    if lbf:R.SetOptimizerAsLBFGSB(1e-5,it)
    else:R.SetOptimizerAsRegularStepGradientDescent(3.,.003,it);R.SetOptimizerScalesFromPhysicalShift()
    R.SetShrinkFactorsPerLevel([a for a,_ in levels]);R.SetSmoothingSigmasPerLevel([b for _,b in levels]);R.SetInitialTransform(T,True);R.Execute(f,m);return R.GetMetricValue()
def run(i):
    t0=time.time();P=pickle.load(open('atl.pkl','rb'));hu=P['hu'];sp=.8
    def img(a):
        m=I.GetImageFromArray(a.transpose(2,1,0).astype('float32'));m.SetSpacing((sp,)*3);m.SetDirection((-1,0,0,0,-1,0,0,0,1));m.SetOrigin((-P['o'][0],-P['o'][1],P['o'][2]));return m
    A=img(hu);N=I.ReadImage(f's/{i:03d}/ncct.nii.gz',I.sitkFloat32);cl=lambda a,lo=-100,hi=300:I.Clamp(a,I.sitkFloat32,lo,hi)
    g=frame(2.,2.);AF=I.Resample(A,g,I.Transform(),I.sitkLinear,-100.);best=None
    c0=N.TransformContinuousIndexToPhysicalPoint([x/2 for x in N.GetSize()])
    bn=np.argwhere(I.GetArrayViewFromImage(N)[::2,::4,::4]>300)[:,::-1]*[4,4,2];top=N.TransformContinuousIndexToPhysicalPoint([float(x) for x in np.median(bn,0)])
    zt=max(N.TransformContinuousIndexToPhysicalPoint([float(x) for x in b])[2] for b in bn[::50])
    for dz in(0,18,-18):
        T=I.Similarity3DTransform();T.SetCenter((0,18.,10.));T.SetTranslation((top[0],top[1]-18,zt-80+dz))
        v=reg(cl(AF),cl(N),T,'c');
        if best is None or v<best[0]:best=(v,T)
    v,T=best;E=I.Euler3DTransform();E.SetCenter(T.GetCenter());E.SetMatrix((np.array(T.GetMatrix())/T.GetScale()).tolist(),1e-6);E.SetTranslation(T.GetTranslation())
    NF=I.Resample(N,g,E,I.sitkLinear,-1000.);aff=I.AffineTransform(3);aff.SetCenter((0,18.,10.));aff.SetMatrix((np.eye(3)/T.GetScale()).ravel().tolist())
    v2=reg(cl(NF),cl(A),aff,'c');NB=cl(NF,-20,90);AB=cl(A,-20,90);bm=I.Cast(I.Resample(img(P['hull']),g,aff,I.sitkLinear,0.)>.5,I.sitkUInt8);bm=I.BinaryDilate(bm,(3,3,3))
    B=I.BSplineTransformInitializer(NF,[4,4,3]);A2=I.Resample(AB,g,aff,I.sitkLinear,-20.);v3=reg(I.DiscreteGaussian(NB,1.5),I.DiscreteGaussian(A2,1.5),B,'c',40,((2,1),),bm,True,.25)
    C=I.CompositeTransform([aff,B]);h=frame(.9,1.)
    lab=I.GetArrayFromImage(I.Resample(img(P['REG']),h,C,I.sitkNearestNeighbor,0.)).astype('uint8');hl=I.GetArrayFromImage(I.Resample(img(P['hull']),h,C,I.sitkLinear,0.))>.5;Lf=I.GetArrayFromImage(I.Resample(img(P['L']),h,C,I.sitkLinear,0.))>.5
    from scipy import ndimage as nd
    cth=I.GetArrayFromImage(I.Resample(N,h,E,I.sitkLinear,-1000.));bn=nd.binary_closing(cth>250,np.ones((1,5,5)));br=(cth>-5)&(cth<95)&~bn&nd.binary_dilation(hl,iterations=5);br=nd.binary_opening(br,np.ones((1,3,3)),iterations=2);l_,k_=nd.label(br);br=l_==np.bincount(l_[l_>0]).argmax();br=nd.binary_closing(br,np.ones((1,3,3)),iterations=4)&~bn
    ring=nd.binary_closing(cth>200,np.ones((1,5,5)));inn=np.stack([nd.binary_fill_holes(r)&~r for r in ring]);inn=nd.binary_opening(inn,np.ones((1,5,5)))
    for z in range(len(inn)):  # a gap in the skull ring leaves the slice empty: close wider, else use the soft-tissue mask
        for w in (11,17,25):
            if inn[z].sum()>=.8*hl[z].sum():break
            r=np.pad(ring[z],30);r=nd.binary_closing(r,np.hypot(*np.mgrid[-(w//2):w//2+1,-(w//2):w//2+1])<=w/2)[30:-30,30:-30];inn[z]=nd.binary_opening(nd.binary_fill_holes(r)&~r,np.ones((5,5)))
        if inn[z].sum()<.8*hl[z].sum():inn[z]=nd.binary_fill_holes(br[z])
    Zs=np.arange(len(br))+Z0+.5;br=np.where((Zs>4)[:,None,None],inn&nd.binary_dilation(hl,iterations=9),br)
    lab=lab*(nd.binary_dilation(lab>0));W=np.stack([nd.gaussian_filter((lab==q).astype('float32'),(.8,1.8,1.8))*(1.25 if q in(1,3) else 1) for q in range(11)]);W[0]*=.8;lab=(W.argmax(0)*br).astype('uint8');hl=br
    f=frame(.45,1.);o=dict(lab=lab,hull=hl,left=Lf);o['ct']=np.round(I.GetArrayFromImage(I.Resample(N,f,E,I.sitkBSpline3,-1000.))).clip(-1024,3000).astype('int16')
    M=I.ReadImage(f's/{i:03d}/cta.nii.gz',I.sitkFloat32);X=I.CompositeTransform([I.ReadTransform(f's/{i:03d}/cta.tfm'),E]);o['cta']=I.GetArrayFromImage(I.Resample(M,f,X,I.sitkLinear,-1000.)).astype('int16')
    for c in('tmax','cbf','cbv','mtt'):
        a=I.ReadImage(f's/{i:03d}/{c}.nii.gz',I.sitkFloat32);q=np.nan_to_num(I.GetArrayFromImage(a));b=I.GetImageFromArray(q);b.CopyInformation(a);o[c]=I.GetArrayFromImage(I.Resample(b,h,E,I.sitkLinear,0.)).astype('float32')
    for c in('lvo_mask','cow_segmentation','lesion_mask'):
        a=I.ReadImage(f's/{i:03d}/{c}.nii.gz',I.sitkFloat32);o[c]=I.GetArrayFromImage(I.Resample(a,h,E,I.sitkNearestNeighbor,0.)).astype('uint8')
    a=I.GetArrayFromImage(I.ReadImage(f's/{i:03d}/lvo_mask.nii.gz'));from_=[]
    l,k=nd.label(a>0,np.ones((3,3,3)));Ei=E.GetInverse()
    for q in range(1,k+1):
        c=nd.center_of_mass(l==q)[::-1];p=Ei.TransformPoint(N.TransformContinuousIndexToPhysicalPoint([float(x) for x in c]));from_.append([round(-p[0],1),round(-p[1],1),round(p[2],1)])
    o['occ']=from_;np.savez(f'g/{i:03d}.npz',**o);return i,round(v,3),round(v2,3),round(v3,3),'scale',round(T.GetScale(),3),'occ',from_,round(time.time()-t0)
if __name__=='__main__':
    if not os.path.exists('atl.pkl'):
        P=pickle.load(open('../ct/anat.pkl','rb'));m=P['hull'];o=[]
        for k in('MX','MY','MZ'):
            ax='MX MY MZ'.split().index(k);a=P[k][m];ix=np.argwhere(m)[:,ax];o.append(float(np.median(a-ix*.8)))
        print(o);pickle.dump(dict(hu=P['hu'],hull=P['hull'],REG=P['REG'],L=P['L'],o=o),open('atl.pkl','wb'),4)
    with Pool(4) as p:
        for r in p.imap_unordered(run,eval(sys.argv[1])):print(r,flush=True)
