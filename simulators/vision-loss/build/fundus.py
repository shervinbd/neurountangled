# Crops the retina photographs to the round image, and saves them for the page.
# Run: python3 fundus.py <folder with RFMiD png files> <retinal detachment figure> <output folder>
import sys,numpy as np,cv2
src,rd,out=sys.argv[1:4];N=900
USE='v91 r892 v217 v547 t136 v218 v339 t91 r953 v16 t71 t61 v135 t278 v150 t276 v329'.split()
def crop(a):
    m=a.max(2)>18;m=cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_OPEN,np.ones((9,9)));ys,xs=np.where(m)
    x0,x1=np.percentile(xs,.02),np.percentile(xs,99.98);y0,y1=np.percentile(ys,.02),np.percentile(ys,99.98)
    r=max(x1-x0,y1-y0)/2;cx,cy=(x0+x1)/2,(y0+y1)/2;return cx,cy,r
for k in USE:
    a=cv2.imread(f'{src}/{k}.png');h=1424/a.shape[0];a=cv2.resize(a,None,fx=h,fy=h,interpolation=cv2.INTER_AREA);cx,cy,r=crop(a)
    p=60;b=cv2.copyMakeBorder(a,p,p,p,p,cv2.BORDER_CONSTANT);cx+=p;cy+=p;s=N/(2*r);M=np.float32([[s,0,N/2-cx*s],[0,s,N/2-cy*s]]);b=cv2.warpAffine(b,M,(N,N),flags=cv2.INTER_AREA)
    cv2.imwrite(f'{out}/{k}.webp',b,[cv2.IMWRITE_WEBP_QUALITY,86]);print(k,round(cx-p),round(cy-p),round(r))
# retinal detachment: cut from the published figure; the thin green scan grid is filled in from the pixels beside it
a=cv2.imread(rd)[38:518,96:578].copy();g=np.zeros(a.shape[:2],'uint8')
f=a.astype(int);g[(f[...,1]-f[...,2]>-40)&(f[...,1]>95)&(f[...,1]-f[...,0]>18)]=1
for (x0,y0,x1,y1) in [(102,103,108,372),(370,103,376,372),(102,103,376,109),(102,234,376,241),(102,364,376,371)]:g[y0:y1,x0:x1]=1
a=cv2.inpaint(a,g,4,cv2.INPAINT_TELEA);a=cv2.bilateralFilter(a,7,14,5);h,w=a.shape[:2];yy,xx=np.mgrid[:h,:w];a[(xx-w/2)**2+(yy-h/2)**2>(min(h,w)/2-1)**2]=0
a=cv2.resize(a,(N,N),interpolation=cv2.INTER_CUBIC);cv2.imwrite(f'{out}/rd.webp',a,[cv2.IMWRITE_WEBP_QUALITY,86])
