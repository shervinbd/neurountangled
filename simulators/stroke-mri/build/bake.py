# DWI grid -> 208x258 at 0.9 mm (DWI, ADC, masks) and FLAIR (and T1) at 416x516, 0.45 mm, one tile per DWI slice
import SimpleITK as I,numpy as np,os,sys
from multiprocessing import Pool
from sheet import rd
from sheet2 import reg,norm
I.ProcessObject.SetGlobalDefaultNumberOfThreads(1)
def grid(T,c,w,h,mm,dz=0):
    o=I.Image(w,h,T.GetSize()[2],I.sitkFloat32);o.SetSpacing((mm,mm,T.GetSpacing()[2]));o.SetDirection((1,0,0,0,1,0,0,0,1));o.SetOrigin((c[0]-mm*(w-1)/2,c[1]-mm*(h-1)/2,c[2]+dz));return o
def bake(n,t1=False,refreg=True):
    d=f's/{n}/';T=rd(d+'tr.nii.gz');A=rd(d+'adc.nii.gz');F=rd(d+'fl.nii.gz')
    X=reg(F,T,d);t=I.GetArrayFromImage(T);a=I.GetArrayFromImage(A)
    b=norm(t,a);zz,yy,xx=np.where(b);p=[T.TransformContinuousIndexToPhysicalPoint((float(xx.min()+xx.max())/2,float(yy.min()+yy.max())/2,float(k))) for k in(0,)][0]
    # in-plane grid follows scanner axes; z of slice taken at its center
    S=T.GetSize();D=np.array(T.GetDirection()).reshape(3,3)
    def smp(img,X,w,h,mm,sub=(0,),mode=I.sitkLinear):
        out=0
        for s in sub:
            g=I.Image(w,h,S[2],I.sitkFloat32);g.SetSpacing((mm,mm,T.GetSpacing()[2]));g.SetDirection(T.GetDirection());o=np.array(p)-D[:,0]*mm*(w-1)/2-D[:,1]*mm*(h-1)/2+D[:,2]*s;g.SetOrigin(o.tolist());out=out+I.GetArrayFromImage(I.Resample(img,g,X,mode,0.))
        return out/len(sub)
    E=I.Transform();nt=np.median(t[b]);na=np.median(a[b]);print(n,'ADC median',na)
    ts=smp(T,E,208,258,.9,mode=I.sitkLinear)/nt;as_=smp(A,E,208,258,.9)*(1000 if na<20 else 1)
    fl=smp(F,X,416,516,.45,(-1.5,0,1.5));bb=norm(ts,as_);f2=fl[:,::2,::2];fl=fl/np.median(f2[bb])
    r=dict(t=ts,a=as_,f=fl)
    for k in('ac','ch'):
        if os.path.exists(d+k+'.nii.gz'):r[k]=smp(rd(d+k+'.nii.gz'),E,208,258,.9)>.5
        else:r[k]=np.zeros(ts.shape,bool)
    if t1:
        M=I.N4BiasFieldCorrection(rd(d+'t1.nii.gz')[::2,::2,::2]) if False else rd(d+'t1.nii.gz');Y=reg(M,T,d);r['t1']=smp(M,Y,416,516,.45,(-1.8,-.9,0,.9,1.8)) ;r['t1c']=smp(M,Y,416,516,.45)
    np.savez(f's/{n}/b.npz',**r)
if __name__=='__main__':
    with Pool(2,maxtasksperchild=1) as p:p.starmap(bake,[(x.split('t')[0],x.endswith('t')) for x in sys.argv[1].split(",")],chunksize=1)
