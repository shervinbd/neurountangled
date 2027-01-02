# Trace surface veins: bright superficial tubes that can be followed to a labelled sinus.
import sys;sys.path.insert(0,'/tmp/b')
import numpy as np
from scipy import ndimage as nd
from skimage import measure,morphology as mo
from skimage.graph import MCP_Geometric
def trace(a,l,m,sp,minlen=22):
    """a HU float, l TopBrain labels, m intracranial mask. Returns int map: component id of every cortical vein (0 none) and info list."""
    g=nd.gaussian_filter(a,.6);bone=nd.binary_opening(a>330,iterations=1);D=nd.distance_transform_edt(~bone)*sp
    sin=(l>=43)&(l<=48);art=nd.binary_dilation((l>0)&(l<37),iterations=2)
    base=float(np.median(a[m]));top=float(np.median(a[l==43]));T=base+max(28,.27*(top-base))
    M=nd.binary_dilation(m,iterations=3)
    c=(g>T)&M&(D>1.4)&(D<12)&~art&~nd.binary_dilation(sin,iterations=2)&(a<420)
    L,n=nd.label(c,np.ones((3,3,3)));sz=np.bincount(L.ravel());o=nd.find_objects(L);good=[]
    for i,s in enumerate(o,1):
        if sz[i]*sp**3<25:continue
        e=max((q.stop-q.start)*sp for q in s)
        if e>=minlen*.55:good.append(i)
    keep=np.isin(L,good)
    cost=np.where(M|sin,1/np.clip((g-base)/(T-base),.08,1.6),60.);cost[bone]=60;cost[keep]=.5;cost[art]=60;cost[sin]=.2
    ds=2;pad=[(0,s%ds) for s in a.shape]
    mcp=MCP_Geometric(cost);cum,_=mcp.find_costs(np.argwhere(sin&~nd.binary_erosion(sin)))
    out=np.zeros(a.shape,'int16');info=[]
    for i in good:
        p=np.argwhere(L==i);j=cum[tuple(p.T)].argmin();q=tuple(p[j]);path=np.array(mcp.traceback(q));gap=path[~keep[tuple(path.T)]&~sin[tuple(path.T)]]
        glen=len(gap)*sp;gm=float(g[tuple(gap.T)].mean()) if len(gap) else 999
        ok=(glen<7) or (glen<26 and gm>base+.55*(T-base))
        end=path[0];info.append(dict(i=i,ml=sz[i]*sp**3/1000,ext=[(s.stop-s.start)*sp for s in o[i-1]],gap=glen,gapHU=gm,sinus=int(l[tuple(end)]),end=end.tolist(),far=p[cum[tuple(p.T)].argmax()].tolist(),c=p.mean(0).round().tolist(),ok=bool(ok)))
        if ok:
            out[L==i]=i;t=np.zeros(a.shape,bool);t[tuple(gap.T)]=1 if len(gap) else 0;t=nd.binary_dilation(t,iterations=1);out[t&(out==0)&~sin]=i
    return out,info,dict(base=base,T=T,top=top)
if __name__=='__main__':
    from PIL import Image
    i=sys.argv[1];d=np.load(f'/tmp/w{i}.npz');a=d['a'].astype('float32');l=d['l'];out,info,mt=trace(a,l,d['m'],.6);print(i,mt)
    for r in sorted(info,key=lambda r:-r['ml'])[:26]:print(r['i'],'ml%.2f'%r['ml'],[round(x) for x in r['ext']],'gap%.0f/%.0f'%(r['gap'],r['gapHU']),r['sinus'],'end',r['end'],'far',r['far'],r['ok'])
    np.savez_compressed(f'/tmp/b/t{i}.npz',out=out);rng=np.random.default_rng(3);C=rng.integers(90,255,(out.max()+1,3)).astype('uint8');C[0]=0;P=[];X=a.shape[0]//2;ss=(l>=43)
    def pr(o,s,ax):
        k=np.argmax(o>0,ax);v=np.take_along_axis(o,np.expand_dims(k,ax),ax).squeeze(ax);r=C[v];r[(v==0)&s.max(ax)]=(70,70,110);r=r.swapaxes(0,1);return r if ax==2 else r[::-1]
    P=[pr(out[:X],ss[:X],0),pr(out[X:][::-1],ss[X:][::-1],0),pr(out[:,:,::-1],ss[:,:,::-1],2)]
    H=max(p.shape[0] for p in P);im=Image.fromarray(np.hstack([np.pad(p,((0,H-p.shape[0]),(0,4),(0,0))) for p in P]));im.resize((im.width*3//2,im.height*3//2),0).save(f'/tmp/b/t{i}.png')
