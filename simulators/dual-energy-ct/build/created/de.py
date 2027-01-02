"""Dual-energy cases. Adds blood, contrast and calcium to a real plain head CT and writes two maps per slice:
base (HU + 40 at either tube voltage, without iodine or added calcium) and mat (R iodine in 0.04 mg/mL steps, G hydroxyapatite in 1 mg/mL steps).
The page computes the 80 kV and Sn140 kV images, and everything made from them."""
import sys;sys.path.insert(0,'/root/w/hs2');from sim import *
edge=lambda q,w=.05:sm(-q,-1-w,-1+w)
Ks=240 # material maps are smooth, so half size is enough
def new(i,seed,flip=False):s=Head(i,seed,flip);s.I=np.zeros_like(s.H);s.Ca=np.zeros_like(s.H);return s
def add(s,k,w):setattr(s,k,np.maximum(getattr(s,k),f32(w)*s.h))
def grey(s):return 1-.62*s.wm
def out(s,name,hu):
    ct=s.ct;H=U(G2(s.H,.45));E=U(G2(s.E,.8))*(1-H);ok=ct<130
    ct-=11*E*ok*np.clip((ct-8)/14,0,1);hv=U_(hu) if np.ndim(hu) else hu;ct[:]=ct*(1-H*ok)+(hv+s.noi[0])*H*ok
    I=G2(s.I,.55)*(~s.bone);Ca=G2(s.Ca,.4)*(~s.bone);B=[];M=[]
    for k in range(NS):
        z=Z0+DZ*k;B.append(ct[z:z+DZ].mean(0));M.append((I[z:z+DZ].mean(0),Ca[z:z+DZ].mean(0)))
    im=np.zeros((-(-NS//6)*N,6*N),'uint8');h=N//2;mt=np.zeros((-(-NS//6)*h,6*h,3),'uint8')
    for k,(a,(i,c)) in enumerate(zip(B,M)):
        im[k//6*N:k//6*N+N,k%6*N:k%6*N+N]=np.clip(np.rint(a+40),0,255);t=mt[k//6*h:k//6*h+h,k%6*h:k%6*h+h];t[...,0]=np.clip(np.rint(i/.04),0,255);t[...,1]=np.clip(np.rint(c),0,255)
    os.makedirs('sim',exist_ok=True);Image.fromarray(im).save(f'sim/{name}-b.png',compress_level=1);Image.fromarray(mt).save(f'sim/{name}-m.png',compress_level=1)
    v=.81/1000;s.info.update(blood=round(float((s.H>.5).sum()*v),1),iodine=round(float((s.I>.4).sum()*v),1),imax=round(float(I.max()),2),camax=round(float(Ca.max())));json.dump(dict(marks=s.marks,**s.info),open(f'sim/{name}.json','w'));print(name,s.info,flush=True)
def nuclei(s,x):
    """Lentiform and caudate head on one side (x = 1 for the patient's left), with uneven filling and soft borders."""
    n,n2=s.noise(4),s.noise(1.8);g=.55+.45*grey(s)
    e=np.minimum(s.ell((x*24,-6,67),(8,17,13),x*-22),s.ell((x*31,4,68),(5,14,11),x*-8));l=edge(e+.16*n+.10*n2,.22)*g
    c=np.maximum(edge(s.ell((x*14,-23,73),(5.2,8.5,10),x*-15)+.14*n+.08*n2,.2),.8*edge(s.ell((x*19,-19,70),(5,4,6))+.2*n2,.25))*g;return l,c,n,n2
def stain():
    s=new(75,31);s.masks();l,c,n,n2=nuclei(s,1);s.edema(.5*np.maximum(l,c));ins=.55*edge(s.ell((40,2,70),(4,18,13),-6)+.2*n,.2)*grey(s)
    add(s,'I',(1-s.fl)*np.maximum(np.maximum(l*(1.6+.22*n+.16*n2),c*(1.35+.2*n2)),ins*1.3));mark(s,'d','Lentiform nucleus',(25,-4,66));mark(s,'d','Caudate head',(14,-23,74));out(s,'stain',40)
def blood():
    s=new(114,32);s.push((36,2,74),(14,18,13),.3);s.masks();n,n2,n3=s.noise(4),s.noise(2.2),s.noise(8);e=s.ell((44,8,78),(23,29,21))+.13*n3+.05*n;s.edema(sm(-e,-1.08,-.93)*(xx>14));b=s.ell((32,1,72),(11,16,11))+.26*n+.15*n2;s.blood(edge(b,.1))
    mark(s,'d','Blood in the infarct',(32,1,72));out(s,'blood',61+3*n2)
def mixed():
    s=new(39,33,True);s.push((-29,0,68),(12,18,13),.3);s.masks();l,c,n,n2=nuclei(s,-1);e=s.ell((-38,4,74),(22,28,20))+.14*s.noise(8);s.edema(.9*sm(-e,-1.08,-.93)*(xx<-14))
    b=s.ell((-30,5,68),(8,12,10))+.3*n+.2*n2;s.blood(edge(b,.1));w=np.maximum(l,.8*edge(s.ell((-36,3,70),(8,17,12),10)+.2*n+.12*n2,.3)*(.5+.5*grey(s)));add(s,'I',(1-s.fl)*np.maximum(w*(1.5+.2*n+.15*n2),c*1.4)*(1-.45*(s.H>.5)))
    mark(s,'d','Blood and contrast',(-31,6,68));mark(s,'d','Contrast only',(-26,-16,68));out(s,'mixed',59+3*n2)
def calc():
    s=new(81,34);s.masks();n,n2=s.noise(3),s.noise(1.6);W=np.zeros_like(s.H)
    for x in(-1,1):W=np.maximum(W,edge(s.ell((x*19,-4,64),(4.4,10,6.5),x*-24)+.22*n+.16*n2,.12))
    add(s,'Ca',W*(34+4*n2));mark(s,'d','Globus pallidus',(19,-4,64));mark(s,'d','Globus pallidus',(-19,-4,64));out(s,'calc',40)
def sulci():
    s=new(73,35);s.masks();n,n2=s.noise(5),s.noise(2);d=edt(s.h);cs=G2(s.fl,.4)*(1-s.vt)*(d<24)*(xx<-14);cs=np.clip(cs*1.3,0,1);r=np.sqrt((xx+48)**2+(yy-6)**2+((zz-90)*1.0)**2)+4*n;w=cs*sm(-r,-40,-26)
    gy=.5*edge(s.ell((-48,4,84),(16,24,18))+.25*n,.2)*(d<9)*grey(s);add(s,'I',np.maximum(2.3*w*(1+.1*n2),.7*gy));mark(s,'d','Contrast in the sulci',(-48,4,92));out(s,'sulci',40)
def hidden():
    """Dense contrast with a small bleed inside it: easy to miss on the mixed image."""
    s=new(144,36);s.masks();l,c,n,n2=nuclei(s,-1);b=edge(s.ell((-27,7,66),(5.6,7,6))+.16*n+.08*n2,.1);s.edema(.7*np.maximum(l,c));s.blood(b)
    add(s,'I',(1-s.fl)*np.maximum(l*(2.7+.3*n+.2*n2),c*(2.2+.25*n2))*(1-.25*b));mark(s,'d','Small bleed inside the contrast',(-27,7,66));mark(s,'d','Contrast only',(-14,-23,74));out(s,'hidden',60)
def calmix():
    """An old calcified spot next to contrast: the spot stays bright on the virtual non-contrast image although nothing bled."""
    s=new(57,37,True);s.masks();l,c,n,n2=nuclei(s,1);s.edema(.5*np.maximum(l,c));add(s,'I',(1-s.fl)*np.maximum(l*(1.6+.2*n+.15*n2),c*1.4));k=edge(s.ell((19,-3,63),(4,8.5,6),-24)+.2*n2+.1*n,.12);k2=edge(s.ell((-19,-3,63),(3.6,7.5,5.5),24)+.2*n2+.1*n,.12)
    add(s,'Ca',np.maximum(k,k2)*30);mark(s,'d','Calcium',(19,-3,63));mark(s,'d','Calcium on the other side',(-19,-3,63));mark(s,'d','Contrast only',(28,-6,66));out(s,'calmix',40)
def lab():
    """A plain head with nothing added. The first material map holds only where the visitor's own blood, contrast or calcium goes (0 to 1)."""
    s=new(62,38);s.masks();l,c,n,n2=nuclei(s,1);w=np.clip(np.maximum(l,.8*c)*1.25,0,1);add(s,'I',w*10.2);out(s,'lab',40)
if __name__=='__main__':globals()[sys.argv[1]]()
