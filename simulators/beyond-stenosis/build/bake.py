# six real carotids -> small binary meshes (int16 positions, uint8 wall shear, uint16/32 index) + facts
# usage: EUL=<folder with all.zip and the *_wss.vtu files from doi.org/10.5281/zenodo.7634643> python3 bake.py <out folder> w_021_right ...
import os,sys
import numpy as np,pick,json,re,base64,zlib,struct,trimesh,fast_simplification as fs
from scipy.spatial import cKDTree
OUT=sys.argv[1];W=sys.argv[2:]
def vtu(n):
    d=open(os.path.join(os.environ['EUL'],f'{n}_wss.vtu'),'rb').read();o={};comp=b'compressor' in d[:400];h64=b'header_type="UInt64"' in d[:400];H='Q' if h64 else 'I';hs=8 if h64 else 4
    for m in re.finditer(rb'<DataArray type="(\w+)" Name="(\w+)"[^>]*>\s*([^<]*)</DataArray>',d):
        s=m[3].strip()
        if comp:
            nb=struct.unpack('<'+H,base64.b64decode(s[:12])[:hs])[0];hl=((3+nb)*hs+2)//3*4;h=struct.unpack('<%d%s'%(3+nb,H),base64.b64decode(s[:hl])[:(3+nb)*hs]);b=base64.b64decode(s[hl:]);r=b'';p=0
            for c in h[3:]: r+=zlib.decompress(b[p:p+c]);p+=c
        else: r=base64.b64decode(s)[hs:]
        o[m[2].decode()]=np.frombuffer(r,{b'Float64':'<f8',b'Float32':'<f4',b'Int32':'<i4',b'Int64':'<i8',b'UInt8':'u1'}[m[1]])
    return o
def dec(m,n):
    m.merge_vertices();v,f=fs.simplify(m.vertices.astype('f4'),m.faces,target_count=n);return v,f
facts={}
for n in W:
    c=[x for x in pick.N if n+'_' in x and '__MAC' not in x];g=lambda k:[x for x in c if k in x][0]
    A=pick.vtp(pick.z.read(g('.vtp')));R=[x for k,x in A if k.startswith('Max')][0];P=[x for k,x in A if k=='Points'][0]
    con=[x for k,x in A if k=='connectivity' and len(x)][0];off=[x for k,x in A if k=='offsets' and len(x)][0];ls=[];s=0
    for e in off: ls.append(con[s:e]);s=e
    p=P[ls[0]];r=R[ls[0]];
    if p[0,2]>p[-1,2]: print('flip');p=p[::-1];r=r[::-1]
    q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
    div=[ (cKDTree(P[l]).query(p)[0]>1.0) for l in ls[1:]];big=[d for d in div]; b=min(np.argmax(d) for d in big if d.any() and q[np.argmax(d)]>15)
    pl=pick.stl(g('plaque'));near=cKDTree(pl.vertices).query(p)[0]<r+2.5
    seg=(q>q[b]-2)&(q<q[b]+30);i=np.where(seg&near,r,99).argmin();far=(q>q[i]+12)&(q<q[i]+35)
    if far.sum()<5: far=q>q[i]+8
    mn,ds=2*r[i],2*np.median(r[far]);print(n,'len',round(q[-1]),'bif',round(q[b]),'min@',round(q[i]),round(mn,2),'distal',round(ds,2),'narrow',round(100*(1-mn/ds)),'vol',round(pl.volume))
    L=pick.stl(g('lumen'));lv,lf=dec(L,15000);pv,pf=dec(pl,min(7000,len(pl.faces)))
    V=vtu(n);wp=V['Points'].reshape(-1,3);w=V['WSS_systolic'];w=w if w.ndim==1 and len(w)==len(wp) else np.linalg.norm(w.reshape(len(wp),-1),axis=1)
    k=1 if np.abs(wp).max()>5 else 1000
    dd,ii=cKDTree(wp*k).query(lv,k=4);ws=w[ii].mean(1);print('  wss',np.round(np.percentile(w,[5,50,95,99,100]),2),'dist',np.round(np.percentile(dd[:,0],[50,95]),2))
    ctr=p[i].copy();lo=min(lv.min(),pv.min());sc=200.0
    lq=np.round((lv-ctr)*sc).astype('<i2');pq=np.round((pv-ctr)*sc).astype('<i2')
    u8=np.where(dd[:,0]>1,0,np.clip(np.sqrt(np.clip(ws,0,40)/40)*254+1,1,255)).astype('u1')
    head=np.array([len(lq),len(lf),len(pq),len(pf)],'<u4')
    u8b=u8.tobytes()+b'\0'*(-len(u8)%4)
    def pad(b): return b+b'\0'*(-len(b)%4)
    open(f'{OUT}/{n}.bin','wb').write(head.tobytes()+pad(lq.tobytes())+u8b+pad(lf.astype('<u2').tobytes())+pad(pq.tobytes())+pad(pf.astype('<u2').tobytes()))
    facts[n]=dict(narrow=int(round(100*(1-mn/ds))),min=round(float(mn),1),distal=round(float(ds),1),vol=int(round(pl.volume)),wss95=round(float(np.percentile(w,95)),1))
json.dump(facts,open(OUT+'/facts.json','w'),indent=1);print(facts)
