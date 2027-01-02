import SimpleITK as I,numpy as np,json,sys
from PIL import Image
from scipy import ndimage as nd
from b0 import sheet
from multiprocessing import Pool
def run(a):
    i,n=a;R=f's/{i:03d}/';D=I.ReadImage(R+'dwi.nii.gz',I.sitkFloat32);A=I.ReadImage(R+'adc.nii.gz',I.sitkFloat32);M=I.ReadImage(R+'lesion_mask.nii.gz',I.sitkFloat32)
    m=json.load(open(R+'m.json'));NS=22
    if i==38:E=I.ReadTransform('E.tfm');z0=-47.5
    else:E=I.Transform();z0=None
    d=I.GetArrayFromImage(D);b=nd.binary_opening(d>np.percentile(d,60)*1.0,iterations=2) if z0 is None else None
    g=I.Image(208,258,NS,I.sitkFloat32);g.SetSpacing((.9,.9,5.));g.SetDirection((-1,0,0,0,-1,0,0,0,1))
    if z0 is None:
        l,k=nd.label(d>np.percentile(d,85));q=np.argwhere(l==np.bincount(l[l>0]).argmax());c=(np.percentile(q,2,0)+np.percentile(q,98,0))/2;p=D.TransformContinuousIndexToPhysicalPoint([float(c[2]),float(c[1]),float(c[0])]);top=D.TransformContinuousIndexToPhysicalPoint([0.,0.,float(np.percentile(q[:,0],99.5))])[2]
        # head pitch as in patient 38 is not needed: slices stay in the CT plane of the dataset
        g.SetOrigin((p[0]+.9*103.5,p[1]+.9*128.5,top-5*NS+2.5))
    else:g.SetOrigin((416*.45/2-.45,516*.45/2+20-.45,z0))
    def rs(im,mode=I.sitkLinear):
        o=0
        for dz in(-1.5,0,1.5):
            h=I.Image(g);h.SetOrigin((g.GetOrigin()[0],g.GetOrigin()[1],g.GetOrigin()[2]+dz));o=o+I.GetArrayFromImage(I.Resample(im,h,E,mode,0.))
        return o/3
    dw,ad,ma=rs(D),rs(A),rs(M)
    br=dw>.35*np.percentile(dw,95);br=nd.binary_erosion(br,np.ones((1,5,5)));ad=ad*800/np.median(ad[br]);nm=np.median(dw[br]);print(n,i,m['age'],m['sex'],'dwi med',nm,'adc med',np.median(ad[br]),'lesion ml',round(float((ma>.5).sum()*.81*5/1000),1))
    L=ma>.5;print(' lesion ADC',np.median(ad[L]),'DWI ratio',np.median(dw[L])/nm,'slices',np.where(L.any((1,2)))[0].tolist(),'peak',int(L.sum((1,2)).argmax()),'len mm',[round(float(np.ptp(np.argwhere(L)[:,k])*s)) for k,s in((1,.9),(2,.9))])
    dd=nd.binary_dilation(L,np.ones((1,7,7)))
    o=np.stack([sheet(np.clip(dw/nm*70,0,255).astype('uint8')),sheet(np.clip(ad/10,0,255).astype('uint8')),sheet((dd*255).astype('uint8'))],-1)
    Image.fromarray(o).save(f'out/mri-{n}.webp',lossless=True,method=4)
    k=int(L.sum((1,2)).argmax());f=lambda v,q:np.clip(v[q][::-1,::-1],0,255).astype('uint8')
    Image.fromarray(np.hstack([f(dw/nm*70,k-1),f(dw/nm*70,k),f(dw/nm*70,k+1),f(ad/8,k)])).save(f'p-mri-{n}.png')
if __name__=='__main__':
    with Pool(3) as p:p.map(run,[(38,'s'),(136,'m'),(80,'l')])
