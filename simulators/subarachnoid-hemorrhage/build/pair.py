import sys;sys.path.insert(0,'/home/user/w/s')
from hfsheet import *
def vol(r):
    S=load(r);z=np.array([s[0] for s in S]);v=np.stack([s[2].pixel_array*float(s[2].RescaleSlope)+float(s[2].RescaleIntercept) for s in S]).astype('float32');return v,z,[float(x) for x in S[0][2].PixelSpacing],np.array([float(x) for x in S[0][2].ImagePositionPatient])
G=lambda a,l,w:np.clip((a-(l-w/2))/w*255,0,255).astype('uint8')
def pr(c):
    R=ser(c);P=[r for n,r in R if r.endswith('CT Plain')][0];Q=max([(n,r) for n,r in R if '4cc' in r])[1]
    v,z,s,o=vol(P);w,y,t,q=vol(Q);z0=max(z[0],y[0]);top=min(z[-1],y[-1]);ss=(top-z[0]);A=[];B=[]
    # skull base estimate: use fixed distances under vertex
    air=(v>-200).sum((1,2));vt=z[np.where(air>3000)[0][-1]]
    for d in (110,100,92,84,76,68):
        k=np.argmin(abs(z-(vt-d)));A.append(np.asarray(Image.fromarray(G(v[k],40,80)).resize((340,340))))
        j=np.argmin(abs(y-(vt-d)));h=int(6/abs(y[1]-y[0]));m=w[max(0,j-h):j+h+1].max(0);B.append(np.asarray(Image.fromarray(G(m,250,600)[96:416,96:416]).resize((340,340))))
    im=Image.fromarray(np.vstack([np.hstack(A),np.hstack(B)]));ImageDraw.Draw(im).text((4,4),str(c),fill=255);return im
if __name__=='__main__':
    with Pool(3) as p:R=p.map(pr,[33,406,348,452,48],chunksize=1)
    for i in (0,3):
        X=R[i:i+3];S=Image.new('L',(2040,680*len(X)))
        for j,x in enumerate(X):S.paste(x,(0,680*j))
        S.save(f'/home/user/w/pr{i//3}.jpg',quality=88)
