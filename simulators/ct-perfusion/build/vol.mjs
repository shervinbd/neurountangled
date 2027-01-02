// measures core and slow tissue with the page's own code, from raw sheets dumped by python
import fs from 'fs';import { blur, measure, volume, W, H, A } from '../logic.js';import { DATA } from '../data.js';
const out={};for(const [i,d] of Object.entries(DATA)){const raw=new Uint8Array(fs.readFileSync(`./raw/${i}.bin`)),N=d.n*A,T=new Float32Array(N),F=new Float32Array(N),t=new Uint8Array(N);
for(let k=0;k<N;k++){F[k]=raw[k]?(raw[k]-1)/254*80/d.ref:0;T[k]=raw[N+k]?(raw[N+k]-1)/254*20:0;t[k]=raw[2*N+k];}
const m=measure({T:blur(T,d.n),F:blur(F,d.n),tissue:t,n:d.n,mm:d.mm},30,6,d.free);out[i]={core:+volume(m.core,m.ml).toFixed(1),slow:+volume(m.slow,m.ml).toFixed(1)};}
fs.writeFileSync('./vol.json',JSON.stringify(out));console.log(out);
