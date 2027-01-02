// The artery model: a tree traced on one real healthy scan, plus the way each disease reshapes it over time.
// Distances are in mm. x points to the patient's right, y to the front, z up.
const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
/** Value of a list of stage values at a position between stages. */
export const at=(list,s)=>{const i=clamp(Math.floor(s),0,list.length-1);return mix(list[i],list[Math.min(i+1,list.length-1)],clamp(s-i))};
const rand=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
const bump=(x,half)=>Math.abs(x)>=half?0:.5+.5*Math.cos(Math.PI*x/half);

export function build(json){
  let n=0;const branches=json.b.map(b=>{const count=b.t.length,first=n;n+=count;return{first,count,parent:b.a[0],at:b.a[1],side:b.s,drawn:!!b.n,d0:b.d[0],d1:b.d[1],raw:b}});
  const T={n,branches,pos:new Float32Array(n*3),tan:new Float32Array(n*3),r:new Float32Array(n),lab:new Array(n),right:new Uint8Array(n),d:new Float32Array(n),run:new Float32Array(n),way:new Float32Array(n),branch:new Uint16Array(n),prev:new Int32Array(n),feed:new Array(n),rnd:new Float32Array(n)};
  branches.forEach((b,i)=>{const{p,r,t}=b.raw;let len=0;
    for(let k=0;k<b.count;k++){const j=b.first+k;for(let c=0;c<3;c++)T.pos[3*j+c]=p[3*k+c]/20;T.r[j]=r[k]/100;T.lab[j]=t[k];T.right[j]=b.side==='R'?1:0;T.branch[j]=i;if(k)len+=dist(T.pos,j,j-1);T.run[j]=len;
      T.prev[j]=k?j-1:b.parent<0?-1:branches[b.parent].first+b.at}
    b.len=len;const base=b.parent<0?0:T.way[branches[b.parent].first+b.at];
    const root=b.parent<0?(t[0]==='V'?'V':b.side):branches[b.parent].feed;b.feed=root;
    for(let k=0;k<b.count;k++){const j=b.first+k,a=b.first+Math.max(0,k-1),z=b.first+Math.min(b.count-1,k+1);T.d[j]=b.d0+(b.d1-b.d0)*(len?T.run[j]/len:0);T.way[j]=base+T.run[j];T.feed[j]=root;T.rnd[j]=rand(i+1);
      let l=0;for(let c=0;c<3;c++){const v=T.pos[3*z+c]-T.pos[3*a+c];T.tan[3*j+c]=v;l+=v*v}l=Math.sqrt(l)||1;for(let c=0;c<3;c++)T.tan[3*j+c]/=l}
    delete b.raw});
  return T;
}
const dist=(p,a,b)=>Math.hypot(p[3*a]-p[3*b],p[3*a+1]-p[3*b+1],p[3*a+2]-p[3*b+2]);

// Beads: regular narrow and normal stretches along an artery, about one every `period` mm.
const beads=(T,j,period)=>smooth(-.25,.75,Math.sin(2*Math.PI*T.run[j]/period+T.rnd[j]*6.28));
// Irregular lesions: up to three short ones on some branches, each with its own place, length, depth and start.
function patches(T,j,{share,half,seed}){const b=T.branch[j],B=T.branches[b];if(rand(b*3+seed)>share)return null;let best=null;
  for(let q=0;q<Math.max(1,Math.min(3,B.len/22|0));q++){const c=B.len*(.15+.7*rand(b*7+q*13+seed)),h=half*(.6+rand(b+q*5+seed)*.9),v=bump(T.run[j]-c,h);if(v>0&&(!best||v>best.v))best={v,deep:.62+.38*rand(b*11+q+seed),when:rand(b*17+q*3+seed)}}return best}
const brain=l=>'MAPCB'.includes(l);

/** Narrowing 0..1 at node j (negative means wider). s is the position between stages. */
const SHAPES={
  healthy:()=>0,
  rcvs(T,j,s){const l=T.lab[j],d=T.d[j];if(l==='S')return 0;if(l==='I')return d>-10?at([0,.05,.3,.1,0],s)*bump(d+3,8):0;if(!brain(l)||(T.lab[j]==='B'&&d<-12))return 0;
    const far=at([.4,.85,.7,.3,0],s),mid=at([.05,.6,.9,.38,0],s),near=at([0,.12,.95,.38,0],s),a=d<30?mix(near,mid,clamp(d/30)):mix(mid,far,clamp((d-30)/45)),P=d<30?13:12,b=beads(T,j,P),deep=.55+.45*rand(Math.floor(T.run[j]/P+T.rnd[j]-.25)*3.7+T.branch[j]);
    return a*(b*(d<30?.74:.76)*deep+.05)-a*(1-b)*.12},
  pacns(T,j,s,v){if(v==='small')return 0;const l=T.lab[j];if(!brain(l)&&!(l==='I'&&T.d[j]>-14))return 0;const p=patches(T,j,{share:.68,half:7.5,seed:4});if(!p)return 0;const grow=smooth(p.when*2.1-.3,p.when*2.1+.9,s+.25);return p.v*p.deep*grow*.98},
  moyamoya(T,j,s){const l=T.lab[j],d=T.d[j];
    if(l==='I'){const tip=at([.5,.66,.9,1,1,1],s)*smooth(-16,-3,d),all=at([0,0,.05,.2,.4,.7],s)*smooth(-75,-20,d);return Math.max(tip,all)}
    if(l==='M'||l==='A'){const near=at([.28,.48,.88,1,1,1],s),far=at([0,-.08,.2,.42,.62,.8],s);return mix(near,far,smooth(8,34,d))}
    if(l==='P')return at([0,0,.03,.3,.45,.6],s)*smooth(4,14,d);if(l==='S')return at([0,-.35,-.5,-.2,.3,.7],s);return 0},
  cervical(T,j,s,v){const l=T.lab[j],z=T.pos[3*j+2];
    if(v==='vertebral'){if(l!=='V'||!T.right[j]||z>-34)return 0;return at([.82,.86,.3,.06],s)*smooth(-112,-94,z)*(1-smooth(-66,-56,z))-at([0,.1,.55,.5],s)*bump(z+66,6)}
    if(l!=='I'||!T.right[j]||z>-24)return 0;const taper=smooth(-112,-84,z)*(1-smooth(-44,-31,z));return at([.84,.93,.42,.1],s)*taper-at([0,.15,.95,.8],s)*bump(z+46,6)},
  intracranial(T,j,s){if(T.lab[j]!=='V'||!T.right[j])return 0;const z=T.pos[3*j+2];return at([.7,.78,.45,.2],s)*(bump(z+44,7)+bump(z+31,4)*.75)-at([.7,1.15,.8,.45],s)*bump(z+37.5,5)},
  icad(T,j,s){const l=T.lab[j],R=T.right[j],d=T.d[j],one=(c,h,list)=>bump(d-c,h)*at(list,s);
    if(l==='M'&&R&&T.branch[j]===T.mR)return one(8.5,6,[.42,.7,.86,.84]);if(l==='M'&&!R&&T.branch[j]===T.mL)return one(14,5,[.15,.25,.34,.36]);
    if(l==='I'&&d>-45)return at([.15,.25,.32,.34],s)*(.4+.6*(.5+.3*Math.sin(T.run[j]*.71)+.2*Math.sin(T.run[j]*1.37+2)))*smooth(-45,-36,d);if(l==='B')return at([.12,.2,.28,.3],s)*bump(T.d[j]+18,7);return 0},
  spasm(T,j,s){const l=T.lab[j],d=T.d[j],a=at([0,.3,.72,.5,.05],s);if(l==='I')return a*.62*smooth(-14,-5,d);if(l==='A')return a*(1-.55*smooth(35,80,d))*(.9+.1*Math.sin(d*.5));if(l==='M')return a*(1-.75*smooth(22,58,d))*(.92+.08*Math.sin(d*.4+T.rnd[j]*6));if(l==='P'||l==='B')return a*.35*(1-smooth(20,50,d));return 0},
  vzv(T,j,s){const l=T.lab[j],R=T.right[j],d=T.d[j],g=at([0,.6,1,.5],s);if(l==='M'&&R&&T.branch[j]===T.mR)return g*.86*bump(d-7,8);if(l==='A'&&R&&d<16)return g*.6*bump(d-6,7);if(l==='I'&&R)return g*.5*bump(d+2,7);
    if(!brain(l))return 0;const p=patches(T,j,{share:l==='P'||l==='C'?.3:R?.42:.14,half:5,seed:21});return p?p.v*p.deep*g*.85:0},
  infect(T,j,s){const l=T.lab[j],d=T.d[j],R=T.right[j],g=at([.06,.5,1,.6],s),n=.75+.25*Math.sin(T.run[j]*.8+T.rnd[j]*6);if(l==='M'&&d<34)return g*(R?.62:.84)*(.35+.65*bump(d-12,9))*n*(1-smooth(24,34,d));if(l==='A'&&d<30)return g*(R?.45:.7)*n*bump(d-12,14);if(l==='I')return g*.5*smooth(-9,-2,d);if(l==='P'&&d<18)return g*.4*n*(1-smooth(8,18,d));if(l==='B')return g*.6*n*bump(d+13,9);
    if(!brain(l))return 0;const p=patches(T,j,{share:.2,half:5,seed:33});return p?p.v*p.deep*g*.7:0},
  gca(T,j,s){const l=T.lab[j],d=T.d[j],z=T.pos[3*j+2];if(l==='E')return z>-66?at([.55,.72,.75],s)*(.35+.65*beads(T,j,16))*smooth(-66,-50,z):0;if(l==='V')return at([.12,.5,.86],s)*bump(z+50,18);if(l==='I')return at([.05,.3,.55],s)*bump(d+42,16);return 0},
  fmd(T,j,s){const l=T.lab[j],z=T.pos[3*j+2];const wave=(a,b)=>{const w=smooth(a,a+10,z)*(1-smooth(b-9,b,z));return w*(.12+.42*Math.sin(2*Math.PI*T.run[j]/6.5))};if(l==='I')return wave(-98,-44);if(l==='V')return wave(-112,-66)*(T.right[j]?.75:.35);return 0},
  radiation(T,j,s){const l=T.lab[j];if(!'MAIP'.includes(l))return 0;const i=3*j,q=Math.hypot(T.pos[i]-8,T.pos[i+1]-9,T.pos[i+2]-5),f=1-smooth(17,32,q);return at([0,.5,.88],s)*f*(.8+.2*Math.sin(T.run[j]*.55+T.rnd[j]*6))*(T.right[j]?1:.72)},
  sickle(T,j,s){const l=T.lab[j],d=T.d[j],k=T.right[j]?.78:1;if(l==='I')return at([.18,.6,.95],s)*k*smooth(-17,-4,d);if(l==='M'||l==='A')return k*mix(at([.15,.55,.96],s),at([0,.02,.28],s),smooth(10,30,d));return 0},
  fca(T,j,s){const l=T.lab[j],d=T.d[j];if(T.right[j])return 0;const a=at([.5,.8,.6,.28],s),band=.7+.3*Math.sin(2*Math.PI*d/5);if(l==='I')return a*.85*smooth(-11,-2,d);if(l==='M'&&(T.branch[j]===T.mL||d<20))return a*(1-smooth(19,27,d))*band;if(l==='A')return a*.8*(1-smooth(12,20,d))*band;return 0},
};
// Collateral supply keeps some contrast beyond a block. New vessels open only in the diseases that grow them.
const COLLATERAL={moyamoya:s=>at([.3,.4,.5,.5,.42,.36],s),sickle:()=>.5,radiation:()=>.45,icad:()=>.5,pacns:()=>.45,gca:()=>.6,cervical:()=>.6};
const NETWORK={moyamoya:s=>at([.03,.6,1,.72,.34,0],s),sickle:s=>at([0,.1,.7],s),radiation:s=>at([0,.05,.3],s)};
const TWIGS={moyamoya:s=>at([0,0,.12,.5,.85,1],s)};
const SAC={spasm:s=>s<1?1:0};

/** Fills out = {w: relative width, c: contrast 0..1, a: how abnormal 0..1} for one disease at one moment. */
export function shape(T,id,s,variant,out){
  const f=SHAPES[id];if(!f)throw Error('Unknown disease '+id);
  if(T.mR===undefined){T.mR=T.branches.findIndex(b=>b.parent<0&&b.feed==='R');T.mL=T.branches.findIndex(b=>b.parent<0&&b.feed==='L')}
  const coll=(COLLATERAL[id]||(()=>.25))(s),net=(NETWORK[id]||(()=>0))(s),twig=(TWIGS[id]||(()=>0))(s),sac=(SAC[id]||(()=>0))(s);
  for(let j=0;j<T.n;j++){const l=T.lab[j],p=T.prev[j];let w,c,a;
    if(l==='N'||l==='D'){const o=l==='N'?net:twig,on=clamp(o*1.35-T.rnd[j]*.35);w=on;c=on>0.02?1:0;a=on>0.02?-1:0}
    else if(l==='X'){w=sac;c=sac;a=sac?1:0}
    else{const x=clamp(f(T,j,s,variant),-1.5,.985);w=1-x;a=x<0?Math.min(1,-x*1.6):smooth(.14,.6,x);const up=p<0?1:out.c[p];c=up>coll?Math.max(coll,up*smooth(.02,.12,w)):up;if(l==='O')c=1}
    out.w[j]=w;out.c[j]=c;out.a[j]=a}
  return out;
}
export const blank=T=>({w:new Float32Array(T.n).fill(1),c:new Float32Array(T.n).fill(1),a:new Float32Array(T.n)});
export const diseases=Object.keys(SHAPES);
/** Finds the traced node nearest a labeled place: {l: territory, s: side, d: mm beyond the circle of Willis} or {l, s, z}. */
export function find(T,{l,s,d,z,main}){let best=-1,e=1e9;for(let j=0;j<T.n;j++){if(T.lab[j]!==l||(s&&(T.right[j]?'R':'L')!==s))continue;const B=T.branches[T.branch[j]];if(main&&B.parent>=0)continue;const q=(z===undefined?Math.abs(T.d[j]-d):Math.abs(T.pos[3*j+2]-z))+(B.drawn?3:0);if(q<e){e=q;best=j}}return best}
