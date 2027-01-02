# head movement against the start of the scan, from the skull: rigid 3D fit per second; largest shift of a point 80 mm from the center
import numpy as np,json,nibabel as nib,os
from scipy import ndimage as nd
from multiprocessing import Pool
from screen import rot
A=json.load(open('ans2.json'))
def go(a):
    s=a['src'];L=np.load(f'lo/{s}.npy').astype('f4')/4;z=np.array(nib.load(f'isles/raw_data/{s}/ses-01/{s}_ses-01_ctp.nii.gz').header.get_zooms()[:3]);h=np.array([z[0]*2,z[1]*2,z[2]])
    B=nd.gaussian_filter(np.clip(L,150,1000),(1,1,0,0));R=np.median(B[...,1:4],-1);g=np.stack(np.gradient(R),-1)/h;mag=np.abs(g).sum(-1);mag[:,:,[0,-1]]=0;I=np.argwhere(mag>np.percentile(mag,93));I=I[::max(1,len(I)//9000)]
    p=I*h;c=np.array(R.shape)*h/2;q=p-c;r0=R[tuple(I.T)];G=g[tuple(I.T)]
    J=np.concatenate([G,np.cross(q,G)],1);out=[];x=np.zeros(6)
    H=np.linalg.pinv(J)
    for t in range(L.shape[3]):
        # inverse-compositional: find motion so that B(moved p)=R(p)
        T=np.eye(4);T[:3,3]=0
        if t:T=Tp.copy()
        for _ in range(12):
            y=(q@T[:3,:3].T+T[:3,3]+c)/h;v=nd.map_coordinates(B[...,t],y.T,order=1,mode='nearest');e=v-r0;w=np.abs(e)<250
            d=np.linalg.lstsq(J[w],e[w],rcond=None)[0] if w.sum()>200 else np.zeros(6)
            D=np.eye(4);D[:3,:3]=rot(d[3:]);D[:3,3]=d[:3];T=T@np.linalg.inv(D)
            if np.abs(d[:3]).max()<.02 and np.abs(d[3:]).max()<3e-4:break
        Tp=T;K=np.array([[80,0,0],[-80,0,0],[0,80,0],[0,-80,0],[0,0,60]]);out.append(round(float(np.linalg.norm(K@T[:3,:3].T+T[:3,3]-K,axis=1).max()),1))
    return a['id'],out
if __name__=='__main__':
    with Pool(4) as p:B=dict(p.map(go,A,1))
    for a in A:a['move']=B[a['id']];print(a['id'],a['src'][-4:],max(a['move']),a['move'][::3])
    json.dump(A,open('ans3.json','w'))
