"""Masks and a computed venous phase for each leveled head."""
import numpy as np,sys
from scipy import ndimage as nd
from PIL import Image
from multiprocessing import Pool
SP=np.array([1.,.45,.45]);S2=(1.,.9,.9)
G=lambda a,mm:nd.gaussian_filter(np.asarray(a,'float32'),np.array(mm)/SP,truncate=3)
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
edt=lambda m:nd.distance_transform_edt(m,sampling=S2).astype('float32')
dil=lambda m,r:edt(~m)<=r
ero=lambda m,r:edt(m)>r
opn=lambda m,r:dil(ero(m,r),r)
up=lambda m:np.repeat(np.repeat(m,2,1),2,2)
def big(m):l,k=nd.label(m);b=np.bincount(l.ravel());b[0]=0;return l==b.argmax()
def base(i):
    d=np.load(f'g/{i:03d}.npz');ct,cta,cow=d['ct'].astype('float32'),d['cta'].astype('float32'),d['cow']
    x=np.where((ct[60:120]>300).any((0,1)))[0];y=np.where((ct[60:120]>300).any((0,2)))[0];s=(0,240-(y.min()+y.max())//2,240-(x.min()+x.max())//2);ct,cta,cow=[np.roll(a,s,(0,1,2)) for a in(ct,cta,cow)]
    h2=lambda a:a.reshape(140,240,2,240,2).mean((2,4));c,a=h2(ct),h2(cta);bone=c>180;soft=nd.gaussian_filter(c,.6);t=(soft>-8)&(soft<90)&~bone
    top=np.zeros_like(bone)
    for k in range(140):
        r=nd.binary_closing(np.pad(bone[k],12),np.ones((7,7)))[12:-12,12:-12];f=nd.binary_fill_holes(r)&~r;top[k]=f
    e=ero(t,3.2);up_=top.copy();up_[:92]=False;e&=(top|(np.arange(140)<92)[:,None,None]);l,k=nd.label(e);b=np.bincount(l[up_&e]);b[0]=0;h=dil(l==b.argmax(),4.2)&~bone&(soft<130)&(soft>-15);h=ero(dil(h,3),3)&~bone&(soft>-15)
    m0=float(np.median(a[h&(c>20)&(c<45)]));B=edt(~bone);g=nd.gaussian_filter(a,(.7,.8,.8));hh=dil(h,4)&~bone&(a<450)
    Z,Y,X=np.ogrid[:140,:240,:240];Bi=B
    roi=hh&(B<13)&(((abs(X-120)<9)&((Z>75)|(Y>185)))|((Y>150)&(Z<62))|((Y>132)&(Z<46)&(abs(X-120)>40)&(B<9)))
    q=g[hh&(abs(X-120)<6)&(B<11)&(Z>75)&(Y>120)];P=max(m0+45,float(np.percentile(q,97)));fr={57:.62,73:.85,81:.62,114:.62}.get(i,.5);th=np.where((abs(X-120)<6)&(B<8)&(Z>70),m0+.3*(P-m0),m0+fr*(P-m0))
    s0=roi&(g>th)&(B>1.2);s0=dil(ero(s0,1.0),1.3)&roi&(g>th-8);l,k=nd.label(s0);b=np.bincount(l.ravel());b[0]=0;bz=(b*.81>250);sin=bz[l]|((b*.81>25)[l]&(abs(X-120)<7)&(Z>75))
    deep=hh&(abs(X-120)<9)&(Y>125)&(Y<205)&(Z>40)&(Z<85)&(B>10)&(g>m0+28);deep=ero(deep,.8);deep=dil(deep,1.2)&hh&(g>m0+20)
    ve=hh&(g>m0+30)
    return dict(ct=ct.astype('int16'),cta=cta.astype('int16'),cow=cow,h=h,sin=sin,deep=deep,ve=ve,m0=m0,P=P),(a,h,sin,deep,hh)
def f(i):
    b,(a,h,sin,deep,hh)=base(i);np.savez(f'g/b{i:03d}.npz',**b);o=[]
    for ax in(0,1,2):
        m=np.where(ero(h,1.)|sin,a,-50).max(ax);u=np.stack([np.clip((m+20)/320,0,1)*255]*3,-1).astype('uint8')
        for q,c in((sin,[127,20,20]),(deep,[20,60,127])):q=q.any(ax);u[q]=u[q]//2+np.array(c,'uint8')
        u=Image.fromarray(u);u=u.resize((300,300)) if ax==0 else u.transpose(1).resize((300,194));o.append(u)
    return o,round(sin.sum()*.81/1000,1),round(float(np.median(a[sin]))),round(b['m0']),round(b['P']),round(h.sum()*.81/1000)
if __name__=='__main__':
    L=eval(sys.argv[1])
    with Pool(4) as p:R=p.map(f,L)
    T=Image.new('RGB',(1840,300*4))
    for j,(o,*r) in enumerate(R):
        print(L[j],r);x=j%2*920
        for q,u in enumerate(o):T.paste(u,(x+q*305,j//2*300))
    T.save('sin.jpg')
