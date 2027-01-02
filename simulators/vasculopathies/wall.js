// A slice through the diseased artery: the tissue, and how vessel wall MRI would show the same slice before and after contrast.
import{at}from'./arteries.js?v=20261230b';
// Each number is a list over the stages of the disease. out: outer radius, lum: open channel, off: how far the channel is pushed to one side,
// tone: muscle in spasm, cells: inflammation, plaque, clot: blood inside the wall, grow: thickened inner layer, scar: fibrous wall, t1: brightness of the wall before contrast,
// enh: brightness of the wall after contrast, ecc: enhancement on one side only, giant: giant cells, blood: blood outside the artery, sick: sickled cells
const D={out:1,lum:.76,off:0,tone:0,cells:0,plaque:0,clot:0,grow:0,scar:0,t1:0,enh:0,ecc:0,giant:0,blood:0,sick:0,ridge:0};
export const WALLS={
  healthy:{},
  rcvs:{out:[.94,.86,.8,.91,1],lum:[.62,.46,.32,.58,.76],tone:[.45,.75,1,.4,0],enh:[.02,.06,.1,.04,0]},
  pacns:{out:[1,1.05,1.1,1.1],lum:[.66,.5,.36,.24],cells:[.35,.75,1,1],enh:[.5,.8,1,1],grow:[0,.1,.3,.5]},
  moyamoya:{out:[.88,.8,.68,.58,.52,.48],lum:[.5,.4,.24,.08,.03,.02],grow:[.4,.6,.8,1,1,1],enh:[.06,.08,.1,.08,.06,.05]},
  cervical:{out:[1.2,1.24,1.12,1.02],lum:[.42,.36,.6,.72],off:[.42,.46,.24,.05],clot:[1,1,.45,.05],t1:[.3,1,.75,.05],enh:[.1,.15,.2,.05],ecc:[1,1,1,1]},
  intracranial:{out:[1.18,1.3,1.2,1.1],lum:[.42,.38,.5,.62],off:[.42,.48,.36,.2],clot:[.9,1,.65,.25],t1:[.3,1,.7,.2],enh:[.25,.4,.35,.15],ecc:[1,1,1,1]},
  icad:{out:[1.06,1.12,1.16,1.16],lum:[.6,.44,.32,.33],off:[.24,.38,.46,.45],plaque:[.45,.75,1,.95],enh:[.3,.65,.95,.6],ecc:[1,1,1,1]},
  spasm:{out:[1,.94,.84,.9,1],lum:[.76,.62,.38,.52,.74],tone:[0,.45,1,.65,.05],blood:[1,.85,.6,.3,.05],enh:[0,.12,.3,.25,.1]},
  vzv:{out:[1,1.05,1.12,1.02],lum:[.76,.54,.34,.54],cells:[.12,.75,1,.3],enh:[.12,.8,1,.4],grow:[0,.2,.5,.4]},
  infect:{out:[1,1.06,1.12,1.04],lum:[.74,.56,.34,.5],cells:[.1,.75,1,.4],enh:[.08,.75,1,.45],grow:[.05,.35,.7,.65]},
  gca:{out:[1.08,1.14,1.16],lum:[.6,.46,.26],cells:[.7,1,1],giant:[.6,1,1],enh:[.75,1,1],grow:[.15,.45,.8]},
  fmd:{out:1,lum:.52,scar:.9,ridge:1,enh:0},
  radiation:{out:[1,1.03,1.02],lum:[.76,.5,.26],scar:[0,.6,1],cells:[0,.3,.35],grow:[0,.4,.7],enh:[0,.6,.8]},
  sickle:{out:[1,.94,.86],lum:[.68,.42,.12],grow:[.25,.7,1],sick:[1,1,1],enh:[.04,.08,.1]},
  fca:{out:[1.03,1.08,1.06,1.02],lum:[.48,.3,.42,.62],cells:[.7,1,.6,.15],enh:[.7,1,.6,.2],grow:[.1,.2,.2,.15]},
};
export function wallAt(id,s,variant){const w=WALLS[id]||{},o={};for(const k in D)o[k]=w[k]===undefined?D[k]:Array.isArray(w[k])?at(w[k],s):w[k];return o}
// The clean edge of a crescent that hugs the far side of the wall.
const inner=(w,L,O,U)=>mix(L*1.18,O*.95-w.off*U,.55);
const rnd=i=>{const x=Math.sin(i*91.7+13.1)*9631.7;return x-Math.floor(x)};
const ring=(g,cx,cy,r,wob=0,n=0,ph=0)=>{g.beginPath();for(let i=0;i<=96;i++){const a=i/96*6.28319,q=r*(1+wob*Math.sin(a*n+ph)+wob*.35*Math.sin(a*(n*2+1)));g.lineTo(cx+q*Math.cos(a),cy+q*Math.sin(a))}g.closePath()};

export function drawWall(cv,w,time=0){
  const g=cv.getContext('2d'),W=cv.width,H=cv.height,k=W/600;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
  // tissue
  const S=H,cx=S/2,cy=S/2,U=S*.36,fold=w.tone*.075,ox=cx+w.off*U*.92,oy=cy-w.off*U*.4,L=w.lum*U,O=w.out*U;
  g.fillStyle=w.blood>.02?`rgb(${mix(236,176,w.blood)},${mix(226,66,w.blood)},${mix(205,58,w.blood)})`:'#ece2cd';g.fillRect(0,0,S,H);
  if(w.blood>.02){g.fillStyle='#8e1620';for(let i=0;i<260*w.blood;i++)cell(g,rnd(i)*S,rnd(i+500)*H,3.2*k)}
  ring(g,cx,cy,O*1.13,.012,7);g.fillStyle='#d9a98f';g.fill();                       // outer layer
  ring(g,cx,cy,O,.006,9);g.fillStyle=mixc([190,82,84],[168,46,66],w.tone);g.fill(); // muscle
  g.save();ring(g,cx,cy,O,.006,9);g.clip();g.lineWidth=1.1*k;g.strokeStyle='#ffffff2e';for(let i=0;i<9;i++){ring(g,mix(ox,cx,(i+1)/9),mix(oy,cy,(i+1)/9),mix(L*1.05,O,(i+.6)/9),.012,11+i,i);g.stroke()}
  if(w.scar>.02){g.globalAlpha=w.scar*.85;ring(g,ox,oy,mix(L,O,.72));g.fillStyle='#d8c9dc';g.fill();g.globalAlpha=1}
  if(w.clot>.02){g.globalAlpha=Math.min(1,w.clot*1.6);crescent(g,cx,cy,O*.97,ox,oy,inner(w,L,O,U));g.fillStyle='#64101f';g.fill('evenodd');g.fillStyle='#a32838';for(let i=0;i<120;i++){const a=2.2+rnd(i)*2.3,q=O*(.35+.58*rnd(i+70)),x=cx+q*Math.cos(a),y=cy-q*Math.sin(a)*-1;if(Math.hypot(x-ox,y-oy)>inner(w,L,O,U)+4*k)cell(g,x,y,3.1*k)}g.globalAlpha=1}
  if(w.plaque>.02){g.globalAlpha=1;crescent(g,cx,cy,O*.9,ox,oy,inner(w,L,O,U));g.fillStyle='#e9c66b';g.fill('evenodd');const px=cx-O*.36,py=cy+O*.2;g.beginPath();g.ellipse(px,py,O*.36*w.plaque,O*.23*w.plaque,-.9,0,7);g.fillStyle='#f8ecae';g.fill();g.strokeStyle='#fffbe5';g.lineWidth=1.6*k;for(let i=0;i<16*w.plaque;i++){const x=px+(rnd(i)-.5)*O*.42,y=py+(rnd(i+9)-.5)*O*.34;g.beginPath();g.moveTo(x,y);g.lineTo(x+7*k,y+5*k);g.stroke()}}
  if(w.grow>.02){ring(g,ox,oy,mix(L,O*.86,.62*w.grow+.12),.02,5);g.fillStyle='#e8b9b4';g.fill();g.strokeStyle='#c98f92';g.lineWidth=k;for(let i=1;i<4;i++){ring(g,ox,oy,mix(L,O*.86,(.62*w.grow+.12)*i/4),.03,6,i);g.stroke()}}
  g.restore();
  if(w.cells>.02){const n=230*w.cells;for(let i=0;i<n;i++){const a=rnd(i)*6.283,q=mix(L*1.12,O*1.12,Math.sqrt(rnd(i+300))),f=q/O,x=mix(ox,cx,f)+q*Math.cos(a),y=mix(oy,cy,f)+q*Math.sin(a);g.beginPath();g.arc(x,y,2.7*k,0,7);g.fillStyle='#3d2c86';g.fill()}}
  if(w.giant>.02)for(let i=0;i<7*w.giant;i++){const a=i*.95+.3,q=mix(L,O,.55),x=cx+q*Math.cos(a),y=cy+q*Math.sin(a);g.beginPath();g.ellipse(x,y,12*k,8*k,a,0,7);g.fillStyle='#c78bc6';g.fill();g.fillStyle='#35246f';for(let j=0;j<7;j++){g.beginPath();g.arc(x+8*k*Math.cos(j*.7+a),y+5.4*k*Math.sin(j*.7+a),1.8*k,0,7);g.fill()}}
  // inner elastic layer and channel
  ring(g,ox,oy,L*1.05,fold,13);g.fillStyle='#f6dfc4';g.fill();ring(g,ox,oy,L,fold*1.15,13);g.fillStyle='#7d0f1c';g.fill();g.save();g.clip();
  const n=Math.min(170,Math.round(170*w.lum*w.lum/.58)+3);for(let i=0;i<n;i++){const a=rnd(i)*6.283+Math.sin(time*.5+i)*.16,q=Math.sqrt(rnd(i+40))*L*.96+Math.sin(time*.8+i*2)*2*k;cell(g,ox+q*Math.cos(a),oy+q*Math.sin(a),5.2*k,w.sick&&i%3===0,a)}g.restore();
  // MRI: the same shapes in gray, drawn small and enlarged so it has the grain of a real 0.5 mm scan
  const m=S*.485,X=W-m,gap=H-2*m;mri(g,X,0,m,w,0);mri(g,X,H-m,m,w,1);
  function mri(g,X,Y,m,w,post){const n=46,t=mri.c||(mri.c=document.createElement('canvas'));t.width=t.height=n;const c=t.getContext('2d',{willReadFrequently:true}),u=n*.31,mx=n/2,O=w.out*u,L=w.lum*u,ox=mx+w.off*u*.92,oy=mx-w.off*u*.4,G=v=>`rgb(${v},${v},${v})`;
    c.fillStyle=G(w.blood>.3&&!post?62:44);c.fillRect(0,0,n,n);ring(c,mx,mx,O*1.05);c.fillStyle=G(96+(post?10:0));c.fill();
    const lit=post?w.enh*112:0;if(lit>4){c.globalAlpha=1;if(w.ecc>.5){crescent(c,mx,mx,O*1.05,ox,oy,L*1.05);c.save();c.clip('evenodd');const q=c.createLinearGradient(mx+O,mx-O*.5,mx-O,mx+O*.5);q.addColorStop(.35,G(106));q.addColorStop(.75,G(Math.min(250,106+lit)));c.fillStyle=q;c.fillRect(0,0,n,n);if(w.plaque>.3){c.beginPath();c.ellipse(mx-O*.38,mx+O*.22,O*.26,O*.15,-.9,0,7);c.fillStyle=G(96);c.fill()}c.restore()}else{ring(c,mx,mx,O*1.05);c.fillStyle=G(Math.min(250,106+lit));c.fill()}}
    if(w.clot>.02){crescent(c,mx,mx,O*.98,ox,oy,inner(w,L,O,u));c.fillStyle=G(100+w.t1*150);c.fill('evenodd')}
    ring(c,ox,oy,L);c.fillStyle=G(12);c.fill();
    const q=c.getImageData(0,0,n,n);for(let i=0;i<n*n;i++){const e=(rnd(i+post*4000)-.5)*22;for(let j=0;j<3;j++)q.data[4*i+j]+=e}c.putImageData(q,0,0);
    g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(t,X,Y,m,m)}
}
const mix=(a,b,t)=>a+(b-a)*t,mixc=(a,b,t)=>`rgb(${a.map((v,i)=>Math.round(mix(v,b[i],t)))})`;
function cell(g,x,y,r,sick,a=0){g.beginPath();if(sick){g.ellipse(x,y,r*1.5,r*.45,a,0,7);g.fillStyle='#ff9d86'}else{g.arc(x,y,r,0,7);g.fillStyle='#b9202c'}g.fill();if(!sick&&r>4){g.beginPath();g.arc(x,y,r*.45,0,7);g.fillStyle='#8f1520';g.fill()}}
function crescent(g,cx,cy,R,ox,oy,r){g.beginPath();g.arc(cx,cy,R,0,6.2832);g.closePath();g.moveTo(ox+r,oy);g.arc(ox,oy,r,0,6.2832);g.closePath()}
