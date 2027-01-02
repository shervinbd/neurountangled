# ring check against the native maps: same 21-point average as the page vs a finely sampled 4.6 mm disc on the original grid
import re,io,contextlib
src=open(__import__('os').path.join(__import__('os').path.dirname(__file__),'check_adc.py')).read().split("bad=0;rng=[]")[0];exec(src)
import json
def setup(k):
    n=C[k];d=f's/{n}/';T=rd(d+'tr.nii.gz');Ai=rd(d+'adc.nii.gz');t=I.GetArrayFromImage(T);a=I.GetArrayFromImage(Ai);b=norm(t,a);zz,yy,xx=np.where(b)
    p=T.TransformContinuousIndexToPhysicalPoint(((xx.min()+xx.max())/2,(yy.min()+yy.max())/2,0.));D=np.array(T.GetDirection()).reshape(3,3);raw,A,_=nii(d+'adc.nii.gz');sc=1000 if np.median(a[b])<20 else 1
    P=np.array(Image.open(f'../scans/{k}-d.webp').convert('RGB'));nz=json.load(open('meta.json'))[k]['n'];V=np.stack([P[(i//6)*258:(i//6)*258+258,(i%6)*208:(i%6)*208+208] for i in range(nz)])
    bt=np.clip(np.load(f's/{n}/b.npz')['t']/4*255,0,255).astype(np.uint8);z0=[z for z in range(len(bt)-nz+1) if (bt[z+nz//2]==V[nz//2,...,0]).mean()>.999][0]
    o=np.array(p)-D[:,0]*.9*207/2-D[:,1]*.9*257/2;inv=np.linalg.inv(np.vstack([A,[0,0,0,1]]));sp=T.GetSpacing()[2]
    def nat(z,y,x):
        g=np.arange(-2.6,2.61,.2);X,Y=np.meshgrid(g,g);m=X**2+Y**2<=(5.2/2)**2;q=np.c_[(x+X[m]),(y+Y[m])]
        w=(o+q[:,:1]*.9*D[:,0]+q[:,1:]*.9*D[:,1]+(z+z0)*sp*D[:,2])*[-1,-1,1];ijk=(inv@np.c_[w,np.ones(len(w))].T)[:3];v=N.map_coordinates(raw,ijk,order=1)*sc;return v
    return V,nat
def page(V,z,y,x):
    c=[int(V[z,y+j,x+i,1])*10 for j in range(-2,3) for i in range(-2,3) if i*i+j*j<=5];return round(np.mean(np.array(c,float))/10)*10,min(c),max(c)
if __name__=='__main__':
    r=np.random.default_rng(3);tot={}
    for k in C:
        V,nat=setup(k);M=V[...,2]>60;S1=np.ones((1,3,3));g=V[...,1]*10.;br=N.binary_erosion(V[...,0]>30,structure=S1,iterations=5)
        sets={'fluid edge':br&(g>1100)&(g<1900)&~M,'normal':br&(g>600)&(g<1000)&~M}
        if M.any():sets['small lesion' if k in'pkgn' else 'lesion']=M&br
        for s,m in sets.items():
            q=np.argwhere(m);q=q[r.choice(len(q),min(80,len(q)),replace=False)]
            for z,y,x in q:
                v=nat(z,y,x);tot.setdefault(s,[]).append((page(V,z,y,x)[0]-v.mean(),(v>2550).mean()))
    for s,v in tot.items():v=np.array(v);u=v[v[:,1]==0,0];print(s,len(v),'median abs',np.median(abs(u)).round(1),'p95',np.percentile(abs(u),95).round(),'bias',u.mean().round(1),'| touching cap',(v[:,1]>0).mean().round(3),'bias there',v[v[:,1]>0,0].mean().round() if (v[:,1]>0).any() else '-')
