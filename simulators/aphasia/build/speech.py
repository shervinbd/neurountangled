# Speaks scripts.js with the Kokoro voice model (Apache 2.0). Usage: node build/dump.mjs > s.json; python speech.py s.json MODEL VOICEDIR OUT
import sys,json,re,subprocess,os,numpy as np
from kokoro_onnx import Kokoro
src,model,vd,out=sys.argv[1:5];S=json.load(open(src));part=int(sys.argv[5]) if len(sys.argv)>5 else 0;n=int(sys.argv[6]) if len(sys.argv)>6 else 1
vz='voices%d.npz'%part;np.savez(vz,**{f[:-4]:np.fromfile(f'{vd}/{f}',np.float32).reshape(-1,1,256) for f in os.listdir(vd)})
import onnxruntime as ort
so=ort.SessionOptions();so.intra_op_num_threads=1
K=Kokoro.from_session(ort.InferenceSession(model,so),vz) if hasattr(Kokoro,'from_session') else Kokoro(model,vz)
SR=24000;sil=lambda s:np.zeros(int(s*SR),'float32')
def say(t,v,sp,es=False):
    a,_=K.create(t,voice=v,speed=sp,lang='es' if es else 'en-gb' if v[0]=='b' else 'en-us');a=np.asarray(a,'float32').ravel()
    w=np.where(abs(a)>.006)[0];a=a[max(0,w[0]-600):w[-1]+1800] if len(w) else a;r=np.sqrt((a**2).mean());return a*np.clip(.075/max(r,1e-4),.3,3)
def chunks(t):  # [pause] splits; mark kinds are dropped, spelling overrides used
    t=re.sub(r'\{\w:([^{}=]*)(?:=([^{}]*))?\}',lambda m:m[2] or m[1],t)
    for c in re.split(r'(\[[\d.]+\])',t):
        if re.fullmatch(r'\[[\d.]+\]',c):yield float(c[1:-1]),None
        elif re.search(r'\w',c):yield 0,c.strip(' ')
os.makedirs(out,exist_ok=True);T={}
jobs=[(p,k) for p in S for k in('talk','pic','comp','rep','name')][part::n]
for p,k in jobs:
    A=[sil(.15)];t=[];pos=.15
    for turn in p[k]:
        w,x=turn[0],turn[1];b=pos
        if w=='A':a=[sil(1.3)]
        else:
            a=[]
            for s,c in chunks(x):
                if c is None:a.append(sil(s))
                else:
                    if not re.search(r'[.?!]$',c):c=c.rstrip(',')+('.' if len(c.split())<4 else ',')  # a lone word with a comma gets stray sounds
                    a.append(say(c,p['voice'] if w=='P' else p['ex'],p['speed'] if w=='P' else .95,turn[2:3]==['es']))
            a.append(sil(.45))
        a=np.concatenate(a);A.append(a);pos+=len(a)/SR;t.append([round(b,2),round(pos,2)])
    a=np.clip(np.concatenate(A),-1,1);f=f"{out}/{p['id']}-{k}.mp3"
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','48k',f],input=a.tobytes(),check=True);T[f"{p['id']}-{k}"]=t
json.dump(T,open(f'times{part}.json','w'))
