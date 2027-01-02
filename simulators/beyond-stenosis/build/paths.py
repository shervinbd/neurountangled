# center lines of the six real carotids, with the widest ball that fits at each point -> paths.js
# usage: EUL=<folder with all.zip from doi.org/10.5281/zenodo.7634643> python3 paths.py ../paths.js w_021_right ...
import sys,json
import numpy as np,pick
from scipy.spatial import cKDTree
o={}
for n in sys.argv[2:]:
    c=[x for x in pick.N if n+'_' in x and '__MAC' not in x];g=lambda k:[x for x in c if k in x][0]
    A=pick.vtp(pick.z.read(g('.vtp')));R=[x for k,x in A if k.startswith('Max')][0];P=[x for k,x in A if k=='Points'][0]
    con=[x for k,x in A if k=='connectivity' and len(x)][0];off=[x for k,x in A if k=='offsets' and len(x)][0];ls=[];s=0
    for e in off: ls.append(con[s:e]);s=e
    L=[(P[l],R[l]) for l in ls];L=[(p[::-1],r[::-1]) if p[0,2]>p[-1,2] else (p,r) for p,r in L]
    p,r=L[0];q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    div=[cKDTree(b).query(p)[0]>1 for b,_ in L[1:]];b=min(np.argmax(d) for d in div if d.any() and q[np.argmax(d)]>15)
    pl=pick.stl(g('plaque'));near=cKDTree(pl.vertices).query(p)[0]<r+2.5
    i=np.where((q>q[b]-2)&(q<q[b]+30)&near,r,99).argmin();ctr=p[i]   # same origin as bake.py
    o[n]=[]
    for p,r in L[:2]:
        q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.arange(0,q[-1],1.5)
        v=np.c_[[np.interp(t,q,p[:,k]-ctr[k]) for k in range(3)]].T;o[n].append([round(float(x),1) for row in np.c_[v[:,0],v[:,2],-v[:,1],np.interp(t,q,r)] for x in row])
    print(n,[len(x)//4 for x in o[n]])
open(sys.argv[1],'w').write('/* Center lines of the six real carotids, every 1.5 mm: x, y, z, radius. The internal carotid comes first. Made by build/paths.py */\nexport const PATHS = '+json.dumps(o,separators=(',',':')).replace('"','')+';\n')
