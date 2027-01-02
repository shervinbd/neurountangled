import sys;sys.path.insert(0,'/home/user/w/hs2');from sim import *
edge=lambda q,w=.05:sm(-q,-1-w,-1+w)
def ivh(s,wt=.95,dep=True):
    """Blood in the ventricles, layered at the back because the patient lies face up."""
    ys=np.broadcast_to(yy,s.vt.shape);t=np.percentile(ys[s.vt],82);w=G2(s.vt,.4)*(sm(ys+1.5*s.noise(5),t-1,t+2) if dep else 1)*wt;s.blood(w)
def htn():
    s=Head(144,1);c,r=(27,-5,65),(12.5,21,15.5);s.push(c,r,.5,8);s.masks();e=s.ell(c,r,8)+.11*s.noise(6)+.055*s.noise(2.2);s.blood(edge(e));e2=s.ell((17,-9,75),(9,6,6),-30)+.08*s.noise(3);s.blood(edge(e2));s.edema(sm(-e,-1.45,-1.12)*(.35+.65*s.wm));ivh(s)
    hu=63+2.5*s.noise(3)-3*sm(e,.7,1);mark(s,'ct','Putamen',(27,-5,65));mark(s,'ct','Blood in the ventricle',(24,36,62));finish(s,'htn',hu)
def caa():
    s=Head(81,2);c,r=(-36,34,86),(14,20,14);s.push(c,r,.45);s.masks();e=s.ell(c,r)+.10*s.noise(4)+.05*s.noise(2);w=edge(e)
    for a,b,q in(((-36,24,88),(-47,2,93),(5.6,2.6)),((-40,30,92),(-52,20,99),(5.4,2.4)),((-34,44,90),(-38,60,97),(5,2.2)),((-30,30,94),(-26,20,106),(5.4,2.4)),((-44,40,84),(-56,42,80),(4.2,2.4))):
        a,b=np.array(a,float),np.array(b,float);u=b-a;L=(u**2).sum();t=np.clip(((xx-a[0])*u[0]+(yy-a[1])*u[1]+(zz-a[2])*u[2])/L,0,1);d=np.sqrt((xx-a[0]-t*u[0])**2+(yy-a[1]-t*u[1])**2+(zz-a[2]-t*u[2])**2)/(q[0]+(q[1]-q[0])*t);w=np.maximum(w,edge(d+.10*s.noise(3),.08))
    s.blood(w);near=np.sqrt((xx+44)**2+(yy-26)**2+((zz-97)*1.1)**2);s.blood(.85*s.fl*(edt(s.h)<17)*(xx<-9)*sm(-near-5*s.noise(6),-34,-22));s.edema(sm(-e,-1.5,-1.1)*(.3+.7*s.wm))
    hu=62+3*s.noise(3);mark(s,'ct','Finger-like projections',(-45,6,92));mark(s,'ct','Blood in the sulci',(-40,2,104));finish(s,'caa',hu)
def tangle(s,c,R,n,rad):
    T=[]
    for _ in range(n):
        p=s.r.normal(size=(7,3));p*=(R*s.r.uniform(.45,1,(7,1)))/np.linalg.norm(p,axis=1,keepdims=True);T.append(s.tube(p*[1,1,.95]+c,s.r.uniform(*rad,3)))
    return T
def avm():
    s=Head(57,3);c,r=(35,22,74),(14,18,15);s.push(c,r,.5);s.masks();e=s.ell(c,r)+.08*s.noise(5)+.05*s.noise(2);s.blood(edge(e));s.edema(sm(-e,-1.3,-1.1)*(.3+.7*s.wm))
    n=np.array((44,44,82.));T=tangle(s,n,9.5,26,(.45,1.15));T=[(s.inside(q),r_) for q,r_ in T];s.art.append((T,(54,285,185)))
    feed=[s.tube([(24,-17,53),(35,-19,55),(43,-14,58),(47,-2,62),(52,10,66),(51,24,71),(53,33,76),(46,38,80)],(1.5,1.8,1.7,1.9,1.8),w=1.1,keep=True),s.tube([(47,-2,62),(54,2,70),(50,14,77),(56,24,82),(47,36,84)],(1.1,1.3,1.2),w=1,keep=True)];s.art.append((feed,(46,340,180)))
    dr=[s.tube([(43,42,86),(45,34,92),(38,38,98),(33,34,102),(24,40,105),(13,37,109),(1,41,109)],(2.2,2.8,2.4,2.9,2.4,2.6),w=.7,keep=True)];s.art.append((dr,(54,285,275)))
    s.art.append(([(np.array([(46,42,84),(40,47,79),(47,49,77)]),np.array([.9,.7,.8]))],(190,360,260)))
    hu=63+2.5*s.noise(3);mark(s,'ct','Dense vessels beside the clot',(46,46,83));mark(s,'cta','Nidus',n);mark(s,'cta','Large feeding artery',(51,20,70));mark(s,'ctv','Large draining vein',(33,35,101));finish(s,'avm',hu)
def an(P=(-36,-22,57)):
    s=Head(75,4);P=np.array(P,float);c,r=P+(-5,9,-3),(9,14,8);s.push(tuple(c),r,.4);s.masks();e=s.ell(c,r)+.09*s.noise(4)+.05*s.noise(2);s.blood(edge(e))
    d=np.sqrt(((xx-P[0])/1.25)**2+((yy-P[1]-2)/1.1)**2+((zz-P[2]+1)/.75)**2);bas=np.sqrt((xx/1.3)**2+((yy+14)/1.1)**2+((zz-46)/.8)**2);nv=1-s.vt;ic=~s.bone&(edt(~s.h)<9)&(edt(edt(~s.h)<9)>6.5)&~nd.binary_dilation(s.bone,iterations=1)&(s.half(s.ct)>-12);cs=sm(-G2(s.half(s.ct),.6),-24,-14)*ic;cs=np.maximum(cs,.9*G2(cs,.8))*nv;s.H=s.H+0
    s.H=np.maximum(s.H,cs*np.maximum(.97*sm(-d-3*s.noise(6),-52,-30),.92*sm(-bas-3*s.noise(6),-46,-28)));ivh(s,.8)
    hu=60+3*s.noise(3);D=P+(-1.5,-4.2,3.2);sac=[(np.array([D,D+(-1.6,-1.8,1.2)]),np.array([3.5,2.5])),s.tube([P,D],(1.5,1.7))];s.art.append((sac,(50,330,190)));s.info['tip']=D.tolist()
    mark(s,'ct','Blood in the sylvian fissure',tuple(c));mark(s,'ct','Blood in the basal cisterns',(-6,-14,45));mark(s,'cta','Aneurysm',D);finish(s,'an',hu)
def cvt():
    s=Head(39,5);F=[((25,16,98),(15,24,17),1),((-20,28,102),(9,15,11),.6)];s.push(F[0][0],F[0][1],.33);s.masks();n1,n2,n3=s.noise(5),s.noise(2.6),s.noise(8)
    for c,r,b in F:
        e=s.ell(c,r);s.edema(1.05*sm(-(e+.16*n3+.05*n1),-1.25,-.95)*(.55+.45*s.wm));q=s.ell(c,tuple(np.array(r)*(.6 if b==1 else .45)))+.30*n2+.14*n1;s.blood(edge(q,.1));s.blood(.85*sm(n2+.4*n1-1.4*np.maximum(e-.25,0),1.1,1.45)*(e<.95))
    seg=(s.sin&(zz>58)&(yy>-20))|(s.sin&(zz<=58)&(xx<3));seg=nd.binary_closing(seg,iterations=2);sh=edt(~nd.binary_erosion(seg,iterations=1))
    E2=f32(nd.distance_transform_edt(seg,sampling=(9,.9,.9)));s.clot=(f32(E2>1.0),f32(seg)*(E2<=1.0));q=np.argwhere(seg&(zz>85)&(yy>30));p=q[len(q)//2];s.info['sss']=[float((p[2]-109.5)*.9),float((p[1]-109.5)*.9),float(p[0]+.5)]
    # a clotted cortical vein over the left convexity
    s.art.append(([s.tube([(3,31,112),(9,24,112),(15,25,111),(21,17,110),(28,19,107),(33,12,104)],(1.5,1.3,1.4),w=.6,keep=True)],(74,0,0)))
    hu=60+4*n2;P=s.info['sss'];mark(s,'ct','Dense sinus',P);mark(s,'ct','Patchy bleed and swelling',(25,16,98));mark(s,'ctv','No contrast in the sinus',P);t=np.argwhere(seg&(zz<45)&(xx<-30));t=t[len(t)//2];mark(s,'ctv','Transverse sinus also blocked',((t[2]-109.5)*.9,(t[1]-109.5)*.9,t[0]+.5));finish(s,'cvt',hu)
def met():
    s=Head(73,6);c,r=(29,-36,86),(10.5,11.5,10.5);b,q=(-33,50,68),(6,6.5,6);s.push(c,tuple(np.array(r)*1.7),.4);s.push(b,q,.4);s.masks();n=s.noise(3);n2=s.noise(2);e=s.ell(c,r)+.13*s.noise(4.5)+.06*n2;e2=s.ell(b,q)+.13*n+.05*n2;s.blood(edge(e));s.blood(.6*edge(e2,.1));n3=s.noise(8)
    s.edema(1.15*sm(-(s.ell(c,(24,29,22))+.16*n3),-1.15,-.8)*(.12+.88*s.wm));s.edema(1.1*sm(-(s.ell(b,(15,17,13))+.16*n3),-1.15,-.8)*(.12+.88*s.wm))
    lv=sm(s.ell(c,r)*0+yy-(c[1]+1),-.8,.8);hu=58+7*np.clip(s.noise(3.5),-1.6,1.4)+2*lv
    def ex(s,ct,cta,ctv):
        w=U(G2((sm(e+.10*n,.74,.9)*sm(-e,-1.14,-1.02)*(1+.0*n)),.3))+U(G2(edge(s.ell((c[0]-8,c[1]+7,c[2]-3),(5.8,4.8,5.5))+.2*n+.08*n2),.3));w2=U(G2(sm(e2,.55,.75)*sm(-e2,-1.2,-1.02),.3));w=np.clip(w+w2,0,1)*(ct<130);nod=U(G2(edge(s.ell((c[0]-8,c[1]+7,c[2]-3),(5.8,4.8,5.5))+.2*n+.08*n2),.3))
        ct=ct*(1-nod)+(43+s.noi[0])*nod;cta=cta+w*14;return ct,cta,ctv*(1-w)+np.maximum(ctv,112+8*U_(n)+s.noi[1])*w
    mark(s,'ct','Wide swelling around a small bleed',(29,-18,86));mark(s,'ct','Second lesion',b);mark(s,'ctv','Enhancing nodule',(c[0]-8,c[1]+7,c[2]-3));mark(s,'ctv','Enhancing rim',b);finish(s,'met',hu,ex)
def cav():
    s=Head(39,7,True);c=np.array((-36,6,84.));s.push(tuple(c),(10,10,9),.18);s.masks();n=s.noise(2);w=np.zeros_like(s.H);hu=np.full(w.shape,52,'float32')
    for k in range(17):
        p=s.r.normal(size=3);p*=s.r.uniform(2.5,7.5)/np.linalg.norm(p);r=s.r.uniform(2.6,4.4);v=edge(s.ell(c+p,(r,r,r))+.10*n,.1);hu=hu*(1-v)+s.r.choice([44,50,58,66,72])*v;w=np.maximum(w,v)
    s.blood(w*.97);s.edema(.5*sm(-(s.ell(c,(13.5,14,12))+.1*s.noise(5)),-1.1,-.85)*s.wm);s.art.append(([(np.array([c+(2,-4,1),c+(-4,3,-2),c+(4,3,2)]),np.array([1.5,1.2,1.]))],(135,150,150)))
    j=c+(11,3,6);T=[s.tube([j+(np.cos(a)*L,np.sin(a)*L*1.1,h),j+(np.cos(a)*L*.5+1,np.sin(a)*L*.5,h*.4),j],(.3,.5,.7),w=.9) for a,L,h in((.6,11,6),(1.5,12,3),(2.4,11,8),(4.2,11,7),(5.0,13,4),(5.7,11,9),(0,9,-7))];T.append(s.tube([j,j+(-3,4,8),j+(-8,8,16),j+(-9,12,22),j+(-3,15,27)],(1.0,1.2,1.2,1.2),w=.8));s.art.append((T,(0,85,205)))
    mark(s,'ct','Small patchy bleed with calcium',c);mark(s,'ctv','Developmental venous anomaly',j);finish(s,'cav',hu)
def oac():
    s=Head(18,8);c,r=(34,20,86),(19,28,18);s.push(c,r,.6);s.masks();a1,a2=s.ell(c,r),s.ell((40,-10,80),(12,13,12));e=np.minimum(a1,a2)+.06*s.noise(5)+.035*s.noise(2);s.blood(edge(e));s.edema(sm(-e,-1.3,-1.08)*(.35+.65*s.wm))
    lv=np.where(a2+.05*s.noise(3)<a1,sm(yy+0*xx+0*zz,-11.3,-10.3),sm(yy+0*xx+0*zz,17.5,18.5));hu=41+33*lv+1.5*s.noise(3);mark(s,'ct','Fluid level',(34,18,86));mark(s,'ct','Second fluid level',(40,-11,80));finish(s,'oac',hu)
def ht():
    """Bleeding into a one-day-old left middle cerebral infarct, with the feeding branch still blocked."""
    s=Head(114,9);c,r=(47,10,78),(25,31,23);s.push(c,(18,24,17),.35);s.masks();n,n2,n3=s.noise(4),s.noise(2.2),s.noise(8);e=s.ell(c,r)+.13*n3+.05*n;s.edema(1.05*sm(-e,-1.08,-.93)*(xx>16))
    b=s.ell((36,6,74),(11,15,10))+.30*n+.18*n2;s.blood(edge(b,.1)*(e<.95));s.blood(.8*sm(n2+.5*n-1.3*np.maximum(s.ell((44,16,82),(20,24,18))-.4,0),.95,1.35)*(e<.9))
    def ex(s,ct,cta,ctv):
        w=U(sm(-s.ell((49,2,70),(17,24,15)),-1.05,-.9));v=np.clip((cta-62)/40,0,1)*(ct<130)*w;return ct,cta*(1-v)+(40+s.noi[1])*v,ctv
    hu=58+4*n2;mark(s,'ct','Dark infarct reaching the cortex',(58,24,84));mark(s,'ct','Patchy blood inside it',(36,6,74));mark(s,'cta','Missing branches',(50,0,68));finish(s,'ht',hu,ex)
def tr():
    """Contusions under the frontal lobes and at the temporal pole, with scalp swelling on the opposite side."""
    s=Head(57,10,True);L=[((13,-54,64),(10,10,8.5),1),((-11,-56,66),(7,7.5,6.5),.9),((46,-21,45),(8.5,9.5,8),1)];s.push(L[0][0],(12,12,10),.3);s.push(L[2][0],(11,12,10),.3);s.masks();n,n2=s.noise(3.2),s.noise(1.8)
    for c,r,k in L:
        e=s.ell(c,r)+.38*n+.24*n2;s.blood(k*edge(e,.12));s.edema(sm(-(s.ell(c,tuple(np.array(r)*1.5))+.15*n),-1.1,-.85))
    s.blood(.8*s.fl*(edt(s.h)<9)*sm(-np.sqrt((xx-50)**2+(yy+8)**2+(zz-62)**2)-3*n,-26,-16))
    def ex(s,ct,cta,ctv):
        air=nd.binary_opening(s.half(ct)<-300,iterations=2);sk=nd.binary_dilation(s.bone,iterations=9);q=np.sqrt(((xx+52)/26)**2+((yy-56)/26)**2+((zz-84)/24)**2);d=edt(~s.bone);t=11*np.clip(1.25-q,0,1)+0*d;w=U(G2((d<t)&(~s.bone)&(~nd.binary_dilation(s.h,iterations=3))&(q<1.25),.6))
        s.info['scalp']=float(w.sum());return[v*(1-w)+(b+k)*w for v,b,k in((ct,52,s.noi[0]),(cta,54,s.noi[1]),(ctv,56,s.noi[1]))]
    hu=61+5*n2;mark(s,'ct','Frontal contusion',L[0][0]);mark(s,'ct','Temporal contusion',L[2][0]);mark(s,'ct','Scalp swelling, opposite side',(-60,68,84));finish(s,'tr',hu,ex)
def ca():
    """No bleed: calcium in both globus pallidus nuclei and both dentate nuclei."""
    s=Head(81,11,True);s.masks();n,n2=s.noise(3),s.noise(1.6);W=np.zeros_like(s.H)
    for x in(-1,1):
        W=np.maximum(W,edge(s.ell((x*19,-4,64),(4.6,10.5,6.5),x*-24)+.22*n+.16*n2,.12));W=np.maximum(W,.8*edge(s.ell((x*16,33,24),(6.5,3.4,3.2),x*30)+.25*n+.16*n2,.14))
    hv=U_(118+16*n2)
    def ex(s,ct,cta,ctv):w=U(G2(W*s.h,.35))*(ct<130);return[v*(1-w)+(hv+k)*w for v,k in((ct,s.noi[0]),(cta,s.noi[1]),(ctv,s.noi[1]))]
    mark(s,'ct','Calcium in the globus pallidus',(-19,-4,64));mark(s,'ct','The same on the other side',(19,-4,64));mark(s,'ct','Calcium in the cerebellum',(16,33,24));finish(s,'ca',60+0*n,ex)
if __name__=='__main__':t=time.time();globals()[sys.argv[1]]();print(round(time.time()-t))
