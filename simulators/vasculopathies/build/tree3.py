import numpy as np,pickle,sys
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric
from skimage.morphology import skeletonize
from multiprocessing import Pool
v=np.load('v.npy');g=np.load('g.npy');b=np.load('b.npy')
w=np.maximum(np.clip(v/.35,0,1),np.clip((g-1.2)/1.8,0,1)*.9)
g2=nd.gaussian_filter(g,1.2);w=w*(.55+.45*np.clip(g2/4,0,1))       # favor the bright core so paths stay central
X,Y,Z=np.meshgrid(*[np.arange(n) for n in v.shape],indexing='ij',sparse=True)
def snap(p,r=4):
    a=[max(0,int(c)-r) for c in p];s=g2[a[0]:p[0]+r+1,a[1]:p[1]+r+1,a[2]:p[2]+r+1];i=np.unravel_index(s.argmax(),s.shape);return tuple(int(a[k]+i[k]) for k in range(3))
be=nd.binary_erosion(b,iterations=5)
def run(ji):
    job=jobs[ji]
    name,root,box,way,auto=job
    root=(int(root[0]),int(root[1]),int(root[2]));W=np.where(w>.06,w,0)*1.
    if auto is not None and name[0]!='E':pass
    lo=[box[0][0],box[1][0],box[2][0]];hi=[box[0][1],box[1][1],box[2][1]];sl=tuple(slice(a,c) for a,c in zip(lo,hi));q=W[sl]
    cost=np.where(q>.06,1/(.01+q**2),400.)
    for f in [f for f in way.get('block',[])]:
        cost[tuple(slice(max(0,f[k][0]-lo[k]),max(0,f[k][1]-lo[k])) for k in range(3))]=-1
    M=MCP_Geometric(cost);M.find_costs([tuple(np.array(root)-lo)]);out=[]
    for n,p in way['pts'].items():
        p=snap(p,way.get('r',4));out.append((n,np.array(M.traceback(tuple(np.array(p)-lo)))+lo))
    if auto is not None:
        A=auto();A=A[sl]&(w[sl]>.33);l,k=nd.label(A,np.ones((3,3,3)));s=nd.sum(A,l,range(1,k+1));sk=skeletonize(np.isin(l,np.where(s>30)[0]+1))
        nb=nd.convolve(sk.astype(int),np.ones((3,3,3),int),mode='constant')*sk
        for e in np.argwhere(nb==2):
            try:p=np.array(M.traceback(tuple(e)))
            except Exception:continue
            r=np.convolve(q[tuple(p.T)],np.ones(10)/10,'valid').min() if len(p)>12 else 0
            if r>.2:out.append(('auto',p+lo))
    return name,out
F=lambda x0,x1,y0,y1,z0,z1:((x0,x1),(y0,y1),(z0,z1))
H=v.shape[2]
post=[(130,150,225,262,100,160),(188,206,226,262,100,160)]
P=[((a,c),(d,e),(f,h)) for a,c,d,e,f,h in post]
jobs=[
 ('IR',snap((216,234,3),3),F(166,328,120,345,0,H),dict(pts=dict(term=(200,230,156),m1=(243,251,158),a1=(173,230,158)),block=[((166,206),(100,223),(100,150)),((205,240),(195,222),(0,60))]),lambda:be&(Z>158)&(Y>150)),
 ('IL',snap((110,231,3),3),F(0,176,120,345,0,H),dict(pts=dict(term=(142,228,155),m1=(98,247,158),a1=(166,238,158)),block=[((130,176),(100,225),(100,150)),((95,130),(195,220),(0,60))]),lambda:be&(Z>158)&(Y>150)),
 ('VR',snap((221,205,3),3),F(130,235,90,226,0,H),dict(pts=dict(ba=(172,216,137),p2=(199,173,137),pl=(150,165,137),pl2=(135,157,147),p3=(182,150,158),pl3=(140,150,137),scr=(199,190,125),aica=(152,216,125)),block=P),lambda:be&(Z>132)&(Y<200)&(Z<205)&(X>138)&(X<206)),
 ('VL',snap((113,212,3),3),F(95,180,90,226,0,140),dict(pts=dict(vbj=(172,212,92)),block=P),None),
 ('ER',snap((253,230,14),3),F(215,328,120,330,0,H),dict(pts=dict(sta=(309,190,205),mx=(228,288,125)),r=7,block=[((205,232),(190,240),(0,200))]),None),
 ('EL',snap((111,240,14),3),F(0,122,120,330,0,H),dict(pts=dict(sta=(20,190,205),mx=(116,290,125)),r=7),None)]
if __name__=='__main__':
    with Pool(4) as p:R=dict(p.map(run,range(len(jobs)),chunksize=1))
    for k,o in R.items():print(k,len(o),[(n,len(p),[int(c) for c in p[-1]]) for n,p in o if n!='auto'])
    pickle.dump(R,open('paths3.pkl','wb'))
    from PIL import Image,ImageDraw
    W,D,HH=v.shape;S=Image.new('RGB',(1500,1300),'white');d=ImageDraw.Draw(S);C=dict(IR='red',IL='#a0f',VR='#08f',VL='#0aa',ER='#080',EL='#570')
    for k,o in R.items():
        for n,p in o:
            x,y,z=p.T
            for pts in ([(2*(W-a),2*(HH-c)) for a,c in zip(x,z)],[(660+2*(D-a),2*(HH-c)) for a,c in zip(y,z)],[(2*(W-a),450+2*(D-c)) for a,c in zip(x,y)]):d.line([(int(a),int(c)) for a,c in pts],fill=C[k],width=2)
    S.save('/tmp/t.png')
