"""Two created posterior fossa bleeds for the measuring cases. Same engine as cases.py, plain CT only, 5 mm slices, with the drawn clot in the tissue as the mask. Blood in the fourth ventricle is drawn but left out of the mask."""
import sys;sys.path.insert(0,'/home/user/w/hs2');from sim import *
edge=lambda q,w=.05:sm(-q,-1-w,-1+w)
def save(s,name,hu,iv=None):
    P=U(G2(s.H,.45));H=P if iv is None else np.maximum(P,U(G2(iv,.45)));E=U(G2(s.E,.8))*(1-H);ct=s.ct;ok=ct<130;ct-=12.5*E*ok*np.clip((ct-8)/14,0,1);ct[:]=ct*(1-H*ok)+(U_(hu)+s.noi[0])*H*ok
    a=lambda v:v[:NZ//5*5].reshape(-1,5,N,N).mean(1);np.savez_compressed(f'sim/{name}.npz',a=a(ct),h=a(f32((P>.5)&ok))>=.5);print(name,round(float((P>.5).sum()*PX*PX/1000),2),'mL drawn')
def pons():
    s=Head(144,21);c,r=(-2,-1,29),(12.5,9.5,9.5);s.push(c,r,.35);s.masks();e=s.ell(c,r)+.09*s.noise(4)+.04*s.noise(2);w=edge(e);s.blood(w)
    v=G2((s.fl>.45)&(abs(xx+1)<11)&(yy>5)&(yy<27)&(zz>17)&(zz<48),.6);l,_=nd.label(v>.4);b=np.bincount(l.ravel());b[0]=0;iv=.97*G2(l==b.argmax(),.5)*(1-w);print('iv mL',round(float((iv>.5).sum()*.81/1000),2))
    s.edema(sm(-e,-1.35,-1.08)*.7);save(s,'c13',62+2*s.noise(3),iv)
def cbl():
    s=Head(73,22)
    for c,r,f in(((-15,-22,72),(13,22,16),.68),((15,-22,72),(13,22,16),.68),((-24,30,66),(14,22,16),.68),((24,30,66),(14,22,16),.68),((-37,20,46),(10,17,10),.8),((37,20,46),(10,17,10),.8),((0,-2,62),(7,14,12),.7)):swell(s,c,r,f)
    c,r=(20,33,22),(20,17,14);s.push(c,r,.62,-25);s.masks();e=s.ell(c,r,-25)+.13*s.noise(5)+.05*s.noise(2);s.blood(edge(e));s.edema(sm(-e,-1.4,-1.08)*.75);save(s,'c12',63+2.5*s.noise(3))
def swell(s,c,r,f):
    """Enlarges what lies inside the ellipsoid, used for the ventricles."""
    s.push(c,r,f,0,.5)
if __name__=='__main__':globals()[sys.argv[1]]()
