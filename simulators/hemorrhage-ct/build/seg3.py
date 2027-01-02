import sys,json;from seg2 import *
ROI={'0064':(115,175,165,290,7,14),'0034':(285,400,195,365,15,24),'0106':(245,405,180,300,13,20),'0073':(232,340,155,270,8,16),'0021':(270,365,235,372,9,16),'0015':(165,250,185,312,11,19),'0014':(100,235,200,400,12,22),'0133':(135,270,145,325,9,19),'0060':(270,362,178,305,12,19),'0090':(184,240,252,306,8,12),'0039':(200,262,215,300,10,14)}
SG={'0060':2.0}
T={'0060':37,'0073':43,'0015':43,'0133':44,'0021':45}
def run3(n):
    a,l,z=load(n);x0,x1,y0,y1,k0,k1=ROI[n];s=nd.gaussian_filter(a,(SG.get(n,1.1),)*2+(0,));t=T.get(n,46);m=np.zeros(a.shape,bool);bone=nd.binary_dilation(a>200,iterations=4)
    m[x0:x1,y0:y1,k0:k1+1]=((s>t)&(s<120)&~bone)[x0:x1,y0:y1,k0:k1+1];m=nd.binary_opening(m,disk(2)[:,:,None])
    c,k=nd.label(m,np.ones((3,3,3)));q=np.bincount(c.ravel());q[0]=0;h=np.isin(c,np.flatnonzero(q>=max(60,.004*q.max())))
    for i in range(h.shape[2]):h[:,:,i]=nd.binary_fill_holes(h[:,:,i])
    return a,l,z,h
if __name__=='__main__':
    for n in sys.argv[1:]:
        a,l,z,h=run3(n);mont(n,h,a,z,f's_{n}.jpg');np.savez_compressed(f'seg/f{n}.npz',h=h);print(n,[round(x,2) for x in z],round(h.sum()*np.prod(z)/1000,1),{k:round(h[:,:,k].sum()*z[0]*z[1]/100,1) for k in range(h.shape[2]) if h[:,:,k].any()},round(a[h].mean()))
