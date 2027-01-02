import os,zipfile,re,base64,zlib,struct,io,json,numpy as np,trimesh
from scipy.spatial import cKDTree
z=zipfile.ZipFile(os.path.join(os.environ['EUL'],'all.zip'));N=z.namelist()
def vtp(b):
    head,rest=b.split(b'<AppendedData',1);enc=b'base64' in rest[:40]
    raw=rest[rest.index(b'_')+1:]
    out=[]
    for m in re.finditer(rb'<DataArray ([^>]*?)/?>',head,re.S):
        a=dict(re.findall(rb'(\w+)="([^"]*)"',m[1]));off=int(a[b'offset']);t={b'Float64':'<f8',b'Float32':'<f4',b'Int32':'<i4',b'Int64':'<i8'}[a[b'type']]
        def dec(s,n): return base64.b64decode(s[:(n+2)//3*4])
        s=raw[off:]
        nb=struct.unpack('<I',dec(s,4)[:4])[0]
        hl=12+4*nb;h=struct.unpack('<%dI'%(3+nb),dec(s,hl)[:hl]) if nb else (0,0,0)
        p=(hl+2)//3*4;tot=sum(h[3:]);d=dec(s[p:],tot) if tot else b'';o=0;r=b''
        for c in h[3:]: r+=zlib.decompress(d[o:o+c]);o+=c
        v=np.frombuffer(r,t);k=int(a.get(b'NumberOfComponents',1));out.append((a[b'Name'].decode(),v.reshape(-1,k) if k>1 else v))
    return out
def stl(n): return trimesh.load(io.BytesIO(z.read(n)),file_type='stl')
if __name__=='__main__':
    R=[]
    for n in N:
        if not n.endswith('_plaque.stl') or '__MACOSX' in n: continue
        c=n.rsplit('/',1)[1][5:-11];d=n.rsplit('/',1)[0]
        v=[x for x in N if x.startswith(d) and c in x and x.endswith('.vtp') and '__MACOSX' not in x]
        if not v: continue
        try:
            A=vtp(z.read(v[0]));rad=[x for k,x in A if k.startswith('Maximum')][0];P=[x for k,x in A if k=='Points'][0]
            con=[x for k,x in A if k=='connectivity'];off=[x for k,x in A if k=='offsets'];
            con=[x for x in con if len(x)][0];off=[x for x in off if len(x)][0]
            pl=stl(n);T=cKDTree(pl.vertices);s=0;row=[]
            for e in off:
                l=con[s:e];s=e;r=rad[l];p=P[l];q=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]
                near=T.query(p)[0]<r+2
                i=np.where(near,r,99).argmin();far=q>q[i]+12
                row.append((round(float(q[-1])),round(2*float(r[i]),2),round(2*float(np.median(r[far])),2) if far.sum()>5 else None))
            R.append((c,round(abs(pl.volume)),row));print(*R[-1])
        except Exception as x: print(c,'ERR',x)
    json.dump(R,open('pick.json','w'))
