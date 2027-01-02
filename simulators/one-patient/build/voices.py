"""Make every spoken line with the Kokoro-82M voice model. Speech engine: say.py from the Stroke syndrome simulator."""
import json,re,subprocess,sys,os,numpy as np,say,soundfile as sf
from concurrent.futures import ProcessPoolExecutor as Pool
V=dict(pt=('am_fenrir',.72),wf=('af_sarah',.98),nu=('af_heart',1.04),ph=('am_onyx',1.05),ra=('am_michael',1.0),iv=('bm_george',1.0))
def make(j):
    k,(who,text,*p)=j;v,s=V[who];segs=[]
    for i,b in enumerate(re.split(r'\[([\d.]+)\]',text)):
        if i%2==0:segs.append([b.strip(),0])
        else:segs[-1][1]=float(b)
    if p and p[0]=='anomic':s=.84
    x=say.speak(segs,p[0] if p else None,v,s);SR=say.SR;y=np.concatenate([np.zeros(int(.08*SR)),x,np.zeros(int(.22*SR))]);l=y[abs(y)>.05*abs(y).max()];y*=.11/np.sqrt(np.mean(l**2));h=SR//20;e=[np.sqrt(np.mean(y[i:i+h]**2)) for i in range(0,len(y),h)];y=np.tanh(say.room(y,len(k))*1.05)
    w=f'/tmp/q{k}.wav';sf.write(w,y,SR);subprocess.run([say.FF,'-y','-loglevel','error','-i',w,'-ac','1','-b:a','40k',f'out/{k}.mp3'],check=True);os.remove(w);return k,''.join(str(min(9,int(q*50))) for q in e)
if __name__=='__main__':
    L=json.load(open('lines.json'));os.makedirs('out',exist_ok=True)
    with Pool(4,initializer=say.init) as p:env=dict(p.map(make,L.items()))
    json.dump(env,open('env.json','w'));print(len(env),sum(map(len,env.values()))/20,'s')
