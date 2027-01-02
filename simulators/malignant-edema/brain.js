/* The swelling brain: a real CT volume, bent by displacement fields that were computed beforehand (build/solve.py). */
(function(){'use strict';
const COL=8,LV=5;
const lerp=(a,b,t)=>a+(b-a)*t,clip=(x,a,b)=>x<a?a:x>b?b:x;
async function pixels(src){
  const im=new Image();im.src=(window.FILES&&window.FILES[src])||src;await im.decode();
  const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;
  const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);
  return {d:g.getImageData(0,0,c.width,c.height).data,w:c.width};
}
/* unpack a sheet of slices into one array per channel */
function unpack(p,n,h,w,ch){
  const o=Array.from({length:ch},()=>new Uint8Array(n*h*w));
  for(let i=0;i<n;i++){const X=i%COL*w,Y=(i/COL|0)*h;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const s=((Y+y)*p.w+X+x)*4,t=(i*h+y)*w+x;for(let c=0;c<ch;c++)o[c][t]=p.d[s+c];}}
  return o;
}
/* trilinear sample; g = {n,h,w}, coordinates in samples of that grid, clamped at the edge */
function tri(a,g,z,y,x,off){
  z=clip(z,0,g.n-1.001);y=clip(y,0,g.h-1.001);x=clip(x,0,g.w-1.001);
  const Z=z|0,Y=y|0,X=x|0,fz=z-Z,fy=y-Y,fx=x-X,w=g.w,wh=w*g.h,i=(off||0)+Z*wh+Y*w+X;
  const p=(a[i]*(1-fx)+a[i+1]*fx)*(1-fy)+(a[i+w]*(1-fx)+a[i+w+1]*fx)*fy;
  const j=i+wh,q=(a[j]*(1-fx)+a[j+1]*fx)*(1-fy)+(a[j+w]*(1-fx)+a[j+w+1]*fx)*fy;
  return p+(q-p)*fz;
}
class Brain{
  constructor(name){this.name=name;this.runs={};}
  async load(){
    const m=this.meta=window.BRAINS[this.name],b='brain/'+this.name;
    const [ct,cf,m1,m2]=await Promise.all([pixels(b+'-ct.webp'),pixels(b+'-c.webp'),pixels(b+'-m1.webp'),pixels(b+'-m2.webp')]);
    this.ct=unpack(ct,m.ct.n,m.ct.h,m.ct.w,1)[0];this.csf=unpack(cf,m.ct.n,m.ct.h,m.ct.w,1)[0];
    const k=m.mask,A=unpack(m1,k.n,k.h,k.w,3),B=unpack(m2,k.n,k.h,k.w,3);
    this.mask={part:A[0],mca:A[1],ica:A[2],cbl:B[0]};this.vent=B[1];this.inside=B[2];return this;
  }
  async field(kind){
    if(!this.runs[kind]){const r=this.meta.runs[kind],b=`brain/${this.name}-${kind}`;
      const [u,e]=await Promise.all([pixels(b+'-u.webp'),pixels(b+'-e.webp')]);
      this.runs[kind]={r,u:unpack(u,r.n*LV,r.h,r.w,3),e:unpack(e,r.n*LV,r.h,r.w,1)[0]};}
    return this.runs[kind];
  }
  /* where the tissue now at grid point (z,y,x) came from: offset in grid voxels. s runs from 0 to 1. */
  pull(f,s,z,y,x,out){
    const r=f.r,k=s*LV,a=Math.min(LV-1,Math.floor(k)),t=k-a,wh=r.n*r.h*r.w,mm=this.meta.mm*4;
    const Z=z/3-r.org[0],Y=y/3-r.org[1],X=x/3-r.org[2];
    if(s<=0||Z<0||Y<0||X<0||Z>r.n-1||Y>r.h-1||X>r.w-1){out[0]=out[1]=out[2]=0;return out;}
    for(let c=0;c<3;c++){const hi=tri(f.u[c],r,Z,Y,X,a*wh)-128,lo=a?tri(f.u[c],r,Z,Y,X,(a-1)*wh)-128:0;out[c]=(lo+(hi-lo)*t)/mm;}
    return out;
  }
  squeeze(f,s,z,y,x){
    const r=f.r,k=s*LV,a=Math.min(LV-1,Math.floor(k)),t=k-a,wh=r.n*r.h*r.w,q=[z/3-.5-r.org[0],y/3-.5-r.org[1],x/3-.5-r.org[2]];
    if(s<=0||q[0]<-1||q[1]<-1||q[2]<-1||q[0]>r.n||q[1]>r.h||q[2]>r.w)return 0;
    const hi=tri(f.e,r,...q,a*wh),lo=a?tri(f.e,r,...q,(a-1)*wh):0;return (lo+(hi-lo)*t)/255;
  }
  /* where a landmark has moved to */
  push(f,s,p){const o=[0,0,0];let q=p.slice();for(let i=0;i<14;i++){this.pull(f,s,q[0],q[1],q[2],o);q=[lerp(q[0],p[0]-o[0],.7),lerp(q[1],p[1]-o[1],.7),lerp(q[2],p[2]-o[2],.7)];}return q;}
  plane(view){const c=this.meta.ct;return view==='axial'?{w:c.w,h:c.h}:{w:c.w,h:Math.round(c.n*c.st[0]/c.st[1])};}
  /* grid point <-> picture point */
  toGrid(view,at,px,py){const c=this.meta.ct;return view==='axial'?[at,c.org[1]+py*c.st[1],c.org[2]+px*c.st[2]]:[c.org[0]+(this.plane(view).h-1-py)*c.st[1],at,c.org[2]+px*c.st[2]];}
  toPic(view,g){const c=this.meta.ct;return view==='axial'?[(g[2]-c.org[2])/c.st[2],(g[1]-c.org[1])/c.st[1]]:[(g[2]-c.org[2])/c.st[2],this.plane(view).h-1-(g[0]-c.org[0])/c.st[1]];}
  /* o: {view, at, kind, s swelling 0-1, dark density loss 0-1, tint, lo, hi} */
  draw(img,o){
    const m=this.meta,c=m.ct,k=m.mask,{w,h}=this.plane(o.view),f=this.runs[o.kind],D=img.data,M=this.mask[o.kind],off=[0,0,0],br=m.br,cs=m.cs;
    const gw=(br-cs)/30,drop=o.dark*10.5*gw,lo=o.lo,sc=255/(o.hi-o.lo);let i=0;
    for(let py=0;py<h;py++)for(let px=0;px<w;px++,i+=4){
      const g=this.toGrid(o.view,o.at,px,py);
      this.pull(f,o.s,g[0],g[1],g[2],off);
      const z=g[0]+off[0],y=g[1]+off[1],x=g[2]+off[2];
      let v=tri(this.ct,c,(z-c.org[0])/c.st[0],(y-c.org[1])/c.st[1],(x-c.org[2])/c.st[2]),a=0;
      if(v<br*1.75){const mz=(z-k.org[0])/2,my=(y-k.org[1])/2,mx=(x-k.org[2])/2;
        if(mz>=0&&my>=0&&mx>=0&&mz<k.n&&my<k.h&&mx<k.w){
          const ins=tri(this.inside,k,mz,my,mx)/255;
          if(ins>.05){
            const cf=tri(this.csf,c,(z-c.org[0])/c.st[0],(y-c.org[1])/c.st[1],(x-c.org[2])/c.st[2])/255;let left=cf;a=tri(M,k,mz,my,mx)/255;
            /* sulci close: the fluid share of the point gives way to brain, the grain of the scan stays */
            if(cf>.02){const e=this.squeeze(f,o.s,z,y,x),ve=tri(this.vent,k,mz,my,mx)/255;
              const q=clip((e-.12)/.75,0,1)*(1-ve)+clip((e-.55)/.4,0,1)*ve;left=cf*(1-q);v+=(cf-left)*(br-cs)*.97;}
            if(v>br*.8)v+=(br-v)*.3*a*o.dark*(1-left);
            v-=drop*a*(1-left);
          }}}
      const t=clip((v-lo)*sc,0,255);
      if(o.tint&&a>.02){const q=.34*clip(a*1.4,0,1);D[i]=t*(1-q)+255*q;D[i+1]=t*(1-q)+120*q;D[i+2]=t*(1-q)+60*q;}
      else D[i]=D[i+1]=D[i+2]=t;
      D[i+3]=255;
    }
    return img;
  }
}
window.Brain=Brain;
})();
