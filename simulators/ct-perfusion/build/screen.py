import nibabel as nib,numpy as np,json,os,sys
from scipy import ndimage as nd
from scipy.optimize import minimize
from multiprocessing import Pool
os.environ['OMP_NUM_THREADS']='1'
def P(s,k): return f'isles/raw_data/{s}/ses-01/'+(f'{s}_ses-01_ctp.nii.gz' if k=='ctp' else f'perfusion-maps/{s}_ses-01_{k}.nii.gz')
def rot(a):
    c,s=np.cos(a),np.sin(a);X=np.array([[1,0,0],[0,c[0],-s[0]],[0,s[0],c[0]]]);Y=np.array([[c[1],0,s[1]],[0,1,0],[-s[1],0,c[1]]]);Z=np.array([[c[2],-s[2],0],[s[2],c[2],0],[0,0,1]]);return X@Y@Z
def run(s):
  try:
    if not os.path.exists(P(s,'ctp')) or not os.path.exists(P(s,'tmax')):return dict(s=s,err='none')
    n=nib.load(P(s,'ctp'));C=np.asarray(n.dataobj,'f4');z=np.array(n.header.get_zooms()[:3]);o=dict(s=s,shape=C.shape,dz=round(float(z[2]),1))
    nx,ny=C.shape[0]//2*2,C.shape[1]//2*2
    L=C[:nx,:ny].reshape(nx//2,2,ny//2,2,C.shape[2],C.shape[3]).mean((1,3));np.save(f'lo/{s}.npy',np.clip(np.round(L*4),-32000,32000).astype('i2'))
    T,F,V,M=[np.asarray(nib.load(P(s,k)).dataobj,'f4') for k in('tmax','cbf','cbv','mtt')]
    base=C[...,1:5].mean(-1);np.savez_compressed(f'lo/{s}_m.npz',T=T,F=F,V=V,M=M,base=base.astype('i2'))
    vx=float(z.prod())/1000;br=(T>0)&(F>0)
    b=nd.gaussian_filter(base,(1,1,0));tis=br&(b>17)&(b<60)&nd.binary_erosion(br,np.ones((5,5,1)));tis&=V<np.percentile(V[tis],96)
    # midline from skull
    sk=base>300;mx=np.argwhere(sk)[:,0];mid=(np.percentile(mx,.5)+np.percentile(mx,99.5))/2;Rt=np.zeros(T.shape,bool);Rt[:int(mid)]=1
    def cl(m,ml):
        m=nd.binary_opening(m,np.ones((3,3,1)));l,k=nd.label(m,np.ones((3,3,3)));q=np.bincount(l.ravel())*vx;q[0]=0;return (q>ml)[l]
    sT=nd.gaussian_filter(T,(1.2,1.2,.3));hy=cl(tis&(sT>6),3);vr,vl=(hy&Rt).sum()*vx,(hy&~Rt).sum()*vx;side=Rt if vr>vl else ~Rt
    ref=F[tis&~side&(T<6)].mean();rc=nd.gaussian_filter(F,(1.2,1.2,.3))/ref;co=cl(hy&(rc<.3),1);anyc=cl(tis&(rc<.3),2)
    o.update(t6R=round(vr),t6L=round(vl),core=round(co.sum()*vx),lowany=round(anyc.sum()*vx),t4=round(cl(tis&(sT>4),3).sum()*vx),medT=round(float(np.median(T[tis])),1),medTc=round(float(np.median(T[tis&~side])),1),cbfref=round(float(ref),1),asym=round(float(F[tis&side].mean()/F[tis&~side].mean()),2))
    # curves
    E=L-L[...,1:4].mean(-1,keepdims=True);b2=nd.zoom(br.astype('f4'),(L.shape[0]/br.shape[0],L.shape[1]/br.shape[1],1),order=0)>.5;b2=nd.binary_dilation(b2,np.ones((5,5,1)));mb=L[...,1:4].mean(-1);b2&=(mb<120)&(mb>0)
    e=nd.gaussian_filter1d(E[b2],1,axis=-1);pk=e.max(-1);tp=e.argmax(-1);hi=pk>np.percentile(pk,98.5);ta=np.percentile(tp[hi],8);A=e[hi&(tp<=ta+1)];a=A[np.argsort(-A.max(-1))[:40]].mean(0);w=e[np.argsort(-e.sum(-1))[:60]].mean(0)
    o.update(aifpk=int(a.argmax()),aifmax=round(float(a.max())),vofpk=int(w.argmax()),vofmax=round(float(w.max())),vofend=round(float(w[-3:].mean()/w.max()),2),aif=a.round(1).tolist(),vof=w.round(1).tolist())
    # motion: bone edge shift per frame in plane, and slice mismatch
    B=np.clip(L,100,900)-100;r=B[...,2];zz=range(2,L.shape[2]-2,3);sh=[]
    for t in range(L.shape[3]):
        q=[]
        for k in zz:
            f=np.fft.ifft2(np.fft.fft2(r[...,k])*np.conj(np.fft.fft2(B[...,k,t]))).real;i=np.unravel_index(f.argmax(),f.shape);q.append([(v+m//2)%m-m//2 for v,m in zip(i,f.shape)])
        sh.append(np.hypot(*np.median(q,0))*2)
    res=[float(np.abs(B[...,t]-r).mean()) for t in range(L.shape[3])];o.update(shift=round(max(sh),1),res=round(max(res)/max(1e-3,float(r.mean())),3),rest=int(np.argmax(res)))
    # lesion into CTP space
    dp=f'isles/derivatives/{s}/';dt=nib.load(dp+f'ses-01/perfusion-maps/{s}_ses-01_space-ncct_tmax.nii.gz');D=np.asarray(dt.dataobj,'f4');dz=np.array(dt.header.get_zooms()[:3]);st=(4,4,1);D4=nd.uniform_filter(D,(4,4,1))[::4,::4]
    flip=np.sign(np.diag(dt.affine[:3,:3]))*-1; # to LPS direction for x,y
    Dv=D4[::-1] if dt.affine[0,0]>0 else D4;Dv=Dv[:,::-1] if dt.affine[1,1]>0 else Dv;hz=np.array([dz[0]*4,dz[1]*4,dz[2]])
    G=np.argwhere(br)[::max(1,br.sum()//9000)];p=G*z;cp=p.mean(0);cd=np.argwhere(Dv>0).mean(0)*hz;Ts=nd.gaussian_filter(T,(1.2,1.2,0))[tuple(G.T)];Ds=nd.gaussian_filter(Dv,(.4,.4,0));Ts=np.minimum(Ts,15);Ds=np.minimum(Ds,15)
    def tr(x,p=p):return ((p-cp)@rot(x[:3]*.05).T+cd+x[3:]*3)/hz
    def cost(x):
        v=nd.map_coordinates(Ds,tr(x).T,order=1);return -np.corrcoef(v,Ts)[0,1]
    best=None
    for a0 in(-6,-3,0,3,6):
        r_=minimize(cost,[a0,0,0,0,0,0],method='Powell',options=dict(maxiter=6,xtol=.02,ftol=1e-3))
        if best is None or r_.fun<best.fun:best=r_
        if best.fun<-.93:break
    o['reg']=round(-best.fun,3);Lm=np.asarray(nib.load(dp+f'ses-02/{s}_ses-02_space-ncct_lesion-msk.nii.gz').dataobj)>.5;o['lesion']=round(float(Lm.sum()*dz.prod()/1000),1)
    Lm=Lm[::-1] if dt.affine[0,0]>0 else Lm;Lm=Lm[:,::-1] if dt.affine[1,1]>0 else Lm
    g=np.argwhere(np.ones(T.shape,bool));cc=tr(best.x,g*z)*[4,4,1]+[1.5,1.5,0];LM=(nd.map_coordinates(Lm.astype('f4'),cc.T,order=1)>.5).reshape(T.shape)
    vis=float(LM.sum()*vx);o.update(lesin=round(vis,1),lesT6=round(float((LM&hy).sum()*vx),1),lesT4=round(float((LM&(sT>4)).sum()*vx),1),coreles=round(float((co&LM).sum()*vx),1),coreout=round(float((co&~LM).sum()*vx),1),x=best.x.tolist())
    np.savez_compressed(f'lo/{s}_k.npz',LM=LM,hy=hy,co=co,tis=tis)
    return o
  except Exception as e:
    import traceback;return dict(s=s,err=traceback.format_exc()[-300:])
if __name__=='__main__':
    S=sorted(os.listdir('isles/raw_data'));S=S if len(sys.argv)<2 else S[:int(sys.argv[1])]
    with Pool(4) as p,open('screen.jsonl','w') as f:
        for r in p.imap_unordered(run,S):f.write(json.dumps(r)+'\n');f.flush()
