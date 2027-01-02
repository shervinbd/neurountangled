(function(){'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],L=window.Logic,NS='http://www.w3.org/2000/svg';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const press=(box,v)=>[...box.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',b.value===v));
const fill=(box,list,cb)=>{box.innerHTML=list.map(([v,t])=>`<button type="button" value="${v}">${t}</button>`).join('');box.addEventListener('click',e=>{const b=e.target.closest('button');if(b)cb(b.value);});};

/* ---------- tabs ---------- */
const TABS=['learn','why','who','treatment','practice'];
function tab(id,focus){
  if(!TABS.includes(id))id='learn';
  TABS.forEach(t=>{const b=$('#t-'+t),on=t===id;b.setAttribute('aria-selected',on);b.tabIndex=on?0:-1;$('#'+t).hidden=!on;if(on&&focus)b.focus();});
  if(id!=='learn')stop();if(id==='practice'&&!P.ready)openCase(0);
}
$('.tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){const id=b.id.slice(2);tab(id);history.replaceState(null,'','#'+id);}});
$('.tabs').addEventListener('keydown',e=>{const d={ArrowRight:1,ArrowLeft:-1}[e.key];if(!d)return;const i=TABS.findIndex(t=>$('#t-'+t).getAttribute('aria-selected')==='true');tab(TABS[(i+d+TABS.length)%TABS.length],true);e.preventDefault();});

/* ---------- Learn ---------- */
const S={brain:'young',kind:'mca',view:'axial',at:96,h:0,pace:'usual',mark:'septum',tint:false},loaded={};
let B=null,F=null,img=null,playing=0,token=0;
const cv=$('#ct'),g=cv.getContext('2d'),over=$('#over');
const get=n=>loaded[n]||(loaded[n]=new window.Brain(n).load());
async function load(){
  const my=++token;$('#wait').hidden=false;
  try{const b=await get(S.brain),f=await b.field(S.kind);if(my!==token)return;B=b;F=f;$('#wait').hidden=true;sliceRange();size();draw();}
  catch(e){if(my===token){$('#wait').hidden=false;$('#wait').textContent='The scan did not load. Reload the page to try again.';}}
}
const pace=()=>L.PACE[S.pace],now=()=>L.read(window.BRAINS[S.brain],S.kind,S.h,pace()),patient=()=>L.patient(window.BRAINS[S.brain],S.kind,S.h,pace());
function sliceRange(){const m=window.MARKS[S.brain],r=S.view==='axial'?m.range:m.cor;const e=$('#slice');e.min=r[0];e.max=r[1];S.at=Math.min(r[1],Math.max(r[0],S.at));e.value=S.at;}
function size(){const p=B.plane(S.view);if(cv.width!==p.w||cv.height!==p.h||!img){cv.width=p.w;cv.height=p.h;img=g.createImageData(p.w,p.h);}
  const box=$('#pic').getBoundingClientRect(),k=Math.min(box.width/p.w,box.height/p.h);cv.style.width=p.w*k+'px';cv.style.height=p.h*k+'px';
  over.setAttribute('viewBox',`0 0 ${p.w} ${p.h}`);over.style.width=p.w*k+'px';over.style.height=p.h*k+'px';over.style.left=(box.width-p.w*k)/2+'px';over.style.top=(box.height-p.h*k)/2+'px';}
let queued=false;
function draw(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;paint();});}
const WIN={young:[20,165],old:[0,150]};
function paint(){
  const r=now();panel(r);if(!B||B.name!==S.brain||!B.runs[S.kind])return;
  F=B.runs[S.kind];const w=WIN[S.brain];
  B.draw(img,{view:S.view,at:S.at,kind:S.kind,s:r.s,dark:r.dark,tint:S.tint,lo:w[0],hi:w[1]});g.putImageData(img,0,0);marks(r);
}
function marks(r){
  const m=window.MARKS[S.brain],p=B.plane(S.view),t=[];
  t.push(`<text class="over-o" x="6" y="${p.h/2}">R</text><text class="over-o" x="${p.w-13}" y="${p.h/2}">L</text>`);
  if(S.mark){
    let k=m[S.mark];if(S.mark==='dark')k=k[S.kind];
    const q=B.push(F,r.s,k),axis=S.view==='axial'?0:1,near=Math.abs(q[axis]-S.at)<=(axis?6:5);
    if(near){
      const [x,y]=B.toPic(S.view,q),line=S.mark==='septum'?m.sepLine:S.mark==='pineal'?m.pinLine:null;
      if(line&&S.view==='axial'){
        const a=B.toPic('axial',[S.at,...line[0]]),b=B.toPic('axial',[S.at,...line[1]]),u=[b[0]-a[0],b[1]-a[1]],n=Math.hypot(...u),k0=B.toPic('axial',k),s=((k0[0]-a[0])*u[0]+(k0[1]-a[1])*u[1])/n/n,c=[a[0]+u[0]*s,a[1]+u[1]*s],d=S.mark==='septum'?r.septum:r.pineal,e=d/(window.BRAINS[S.brain].mm*B.meta.ct.st[2]);
        t.push(`<line class="over-l" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/><line class="over-d" x1="${c[0]}" y1="${c[1]}" x2="${c[0]-e}" y2="${c[1]}"/><circle class="over-r" cx="${c[0]-e}" cy="${c[1]}" r="2.6"/><text class="over-t" x="${c[0]-e-5}" y="${c[1]-6}" text-anchor="end">${d<.5?'on the midline':'≈ '+d.toFixed(0)+' mm'}</text>`);
      }else t.push(`<circle class="over-r" cx="${x}" cy="${y}" r="12"/>`);
    }}
  over.innerHTML=t.join('');
}
/* no scale came with the scans, so every mm and mL is approximate */
const mm=x=>x<.5?'0 mm':`≈ ${x.toFixed(0)} mm`,ml=x=>{const v=Math.round(x/5)*5;return v?`≈ ${v} mL`:'0 mL';};
const signed=x=>{const v=Math.round(x*100-100);return v>0?`+${v}%`:v<0?`−${-v}%`:'0%';};
const LAB={hemi:[['Septum',r=>mm(r.septum),'shift'],['Pineal',r=>mm(r.pineal),'shift'],['Infarct and edema',r=>ml(r.infarct),'together'],['Growth',r=>ml(r.added),'since the start'],['Fluid ratio',r=>r.ratio.toFixed(2),'infarct side to other side']],
cbl:[['Posterior fossa fluid',r=>r.squeeze<.005?'0%':'−'+Math.round(r.squeeze*100)+'%','fourth ventricle and cisterns'],['Lateral ventricles',r=>signed(r.vent),'volume of both, change'],['Infarct and edema',r=>ml(r.infarct),'together'],['Growth',r=>ml(r.added),'since the start'],['Septum',r=>mm(r.septum),'shift']]};
let lastExam='';
function panel(r){
  const cbl=S.kind==='cbl',q=patient(),e=L.exam(S.kind,q.r);
  $('#sliceout').textContent=S.view==='axial'?`about ${Math.round((S.at-window.MARKS[S.brain].range[0])*1.04)} mm above the lowest`:`about ${Math.round((S.at-window.MARKS[S.brain].cor[0])*1.04)} mm from the front one`;
  $('#timeout').textContent=L.clock(S.h);$('#time').value=L.toSlider(S.h);$('#time').setAttribute('aria-valuetext',L.clock(S.h));
  $('#read').innerHTML=LAB[cbl?'cbl':'hemi'].map(([n,f,u])=>`<div><dt>${n}</dt><dd>${f(r)}</dd><dd class="u">${u}</dd></div>`).join('');
  $('#lvl').textContent=e.level;
  $('#lvlwhy').textContent=q.held?'Shown as at the worst point. Many patients this ill die. The model does not say whether this person would live or wake.':cbl?`The posterior fossa has lost about ${Math.round(r.squeeze*100)}% of its fluid. The lateral ventricles are ${r.vent>1.015?`about ${Math.round(r.vent*100-100)}% larger`:r.vent<.985?`about ${Math.round(100-r.vent*100)}% smaller`:'unchanged'}.`:r.pineal<.5?'The pineal gland has not moved.':`The pineal gland has moved about ${r.pineal.toFixed(0)} mm.`;
  alarm(q);
  const key=S.kind+q.r.level+e.rows.map(x=>x[1]).join();
  if(key!==lastExam){lastExam=key;$('#exam').innerHTML=e.rows.map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('');}
  face(e);
  const list=window.FINDS[cbl?'cbl':'hemi'];
  if($('#find').dataset.k!==S.kind+S.brain){$('#find').dataset.k=S.kind+S.brain;$('#find').innerHTML=list.map(f=>`<li><button type="button" value="${f[0]}"><b>${f[1]}</b><i></i><small>${f[2]}</small></button></li>`).join('');}
  $$('#find button').forEach((b,i)=>{b.setAttribute('aria-pressed',b.value===S.mark);b.querySelector('i').textContent=list[i][3](r);});
  const d=$('#cdot');if(d){const v=cbl?r.squeeze*100:r.pineal,[x,y]=chartXY(S.h,v);d.setAttribute('cx',x);d.setAttribute('cy',y);$('#cline').setAttribute('x1',x);$('#cline').setAttribute('x2',x);}
}
/* the safety note: no treatment, only that this is an emergency */
let lastAlarm='';
function alarm(q){
  const n=q.r.level,t=!q.warned?'':n<2?`<b>A warning.</b> New sleepiness after a large infarct is an emergency, and waiting is not safe. It calls for close watching and early care where neurosurgery and intensive care are at hand <a href="#refs">[25]</a>. From ${L.clock(q.warning)} on, the clock shows a schematic course, not what will happen to a real patient.`
    :`<b>Emergency.</b> A patient who can no longer be kept awake is in danger of dying. This calls for specialist help at once <a href="#refs">[8]</a> <a href="#refs">[25]</a>.${q.after?` From ${L.clock(q.crisis)} on, the scan shows only what the anatomy would do if this person survived.`:''}`;
  if(t!==lastAlarm){lastAlarm=t;const a=$('#alarm');a.innerHTML=t;a.hidden=!t;a.classList.toggle('stop',n>1);}
}
/* the face, seen from in front: the patient's left is on the right. One sheet per state: open, half shut, shut. */
const FACE={pics:{},now:'',old:null,since:0,raf:0,next:0};
function facePic(n){const p=FACE.pics[n]||(FACE.pics[n]={face:new Image(),eyes:new Image()});for(const k of ['face','eyes'])if(!p[k].src){const f=`face/${n}-${k}.webp`;p[k].src=(window.FILES&&window.FILES[f])||f;p[k].onload=()=>drawFace(performance.now());}return p;}
const ready=p=>p&&p.face.naturalWidth&&p.eyes.naturalWidth;
function face(e){
  const n=L.portrait(e,S.brain);if(n===FACE.now)return;
  const old=FACE.now;FACE.now=n;facePic(n);if(old&&ready(FACE.pics[old]))FACE.old=old;FACE.since=performance.now();FACE.next=FACE.since+2500;
  $('#face').setAttribute('aria-label',`Face of the patient: ${e.level.toLowerCase()}, ${e.lids>.5?'eyes open':e.lids?'eyes nearly shut':'eyes shut'}${e.droop?`, the ${e.droop} side of the mouth droops`:''}`);
  $('#eyes').setAttribute('aria-label','Close view of the eyes. '+e.rows.filter(r=>r[0]==='Eyes'||r[0]==='Pupils').map(r=>r.join(': ')).join(' '));
  $('#eyecap').textContent=e.lids>.5?'The eyes, close up':'The eyes, with the lids lifted by the examiner';
  drawFace(FACE.since);if(!calm&&!FACE.raf)FACE.raf=requestAnimationFrame(faceTick);
}
/* lids: 0 open, 1 half shut, 2 shut. The drowsy patient closes them slowly and for longer. */
function lidsAt(t,slow){const d=t-FACE.next;if(d<0)return 0;const [a,b,c]=slow?[900,1500,900]:[70,50,110];
  if(d<a)return 2*d/a;if(d<a+b)return 2;if(d<a+b+c)return 2*(1-(d-a-b)/c);FACE.next=t+(slow?1800:2600)+Math.random()*2600;return 0;}
function drawFace(t){
  const p=FACE.pics[FACE.now];if(!ready(p))return;
  const mix=calm||!FACE.old?1:Math.min(1,(t-FACE.since)/450),n=Math.round(p.face.naturalHeight/480),lid=calm||n<3?0:lidsAt(t,/-1(-old)?$/.test(FACE.now)),key=[FACE.now,mix,lid].join();
  if(mix===1)FACE.old=null;if(key===FACE.key)return;FACE.key=key;
  for(const k of ['face','eyes']){const c=$('#'+k),g=c.getContext('2d'),put=(im,f,al)=>{g.globalAlpha=al;g.drawImage(im,0,f*c.height,c.width,c.height,0,0,c.width,c.height);};
    if(mix<1)put(FACE.pics[FACE.old][k],0,1);const lo=Math.floor(lid),fr=lid-lo;
    if(mix<1)put(p[k],0,mix);else{put(p[k],lo,1);if(fr>.01)put(p[k],lo+1,fr);}g.globalAlpha=1;}
}
function faceTick(t){if(!$('#learn').hidden)drawFace(t);FACE.raf=requestAnimationFrame(faceTick);}
function stop(){cancelAnimationFrame(playing);playing=0;const q=patient();$('#play').textContent=S.h>=335?'Start again':q.after?'Show the rest':S.h>0?'Go on':'Let it swell';}
function play(){
  if(playing){stop();return;}
  if(S.h>=335)S.h=0;$('#play').textContent='Pause';let t0=null,v0=L.toSlider(S.h);const dur=calm?1:16000;
  const step=t=>{if(t0===null)t0=t;const v=Math.min(100,v0+(t-t0)/dur*100),was=S.h,q=patient(),c=[q.warning,q.crisis].find(x=>x!==null&&was<x&&L.toHours(v)>=x),halt=c!==undefined;S.h=halt?c:L.toHours(v);paint();if(!halt&&v<100&&playing)playing=requestAnimationFrame(step);else{playing=0;stop();}};
  playing=requestAnimationFrame(step);
}
/* chart */
const CH={w:760,h:320,l:52,r:16,t:44,b:34};let cmax=14;
const chartXY=(h,v)=>[CH.l+L.toSlider(h)/100*(CH.w-CH.l-CH.r),CH.h-CH.b-v/cmax*(CH.h-CH.t-CH.b)];
function chart(){
  const cbl=S.kind==='cbl',narrow=innerWidth<620;CH.w=narrow?400:760;CH.h=narrow?300:320;cmax=cbl?50:14;
  const val=r=>cbl?r.squeeze*100:r.pineal,vent=r=>Math.max(0,r.vent*100-100),k=pace(),cut={},path=(n,rest,val)=>{const c=cut[n]=L.crisis(window.BRAINS[n],S.kind,k),to=c===null?100:L.toSlider(c);let d='';if(rest&&c===null)return d;
    for(let v=rest?to:0;v<=(rest?100:to);v=v<to?Math.min(to,v+1):v+1){const h=L.toHours(v),[x,y]=chartXY(h,val(L.read(window.BRAINS[n],S.kind,h,k)));d+=(d?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);if(!rest&&v>=to)break;}return d;};
  const lim=[0,...L.BANDS,14],o=[];
  if(!cbl)L.LEVELS.forEach((n,i)=>{const y0=chartXY(0,lim[i])[1],y1=chartXY(0,lim[i+1])[1];o.push(`<rect x="${CH.l}" y="${y1}" width="${CH.w-CH.l-CH.r}" height="${y0-y1}" fill="var(--b${i})"/><text class="lb" x="${CH.w-CH.r-6}" y="${(y0+y1)/2+4}" text-anchor="end">${n}</text>`);});
  L.STOPS.forEach(h=>{const x=chartXY(h,0)[0];o.push(`<text x="${x}" y="${CH.h-12}" text-anchor="middle">${h<48?h+' h':'d '+h/24}</text>`);});
  (cbl?[0,10,20,30,40,50]:[0,3,6,9,12]).forEach(v=>o.push(cbl?`<line class="gl" x1="${CH.l}" x2="${CH.w-CH.r}" y1="${chartXY(0,v)[1]}" y2="${chartXY(0,v)[1]}"/>`:'',`<text x="${CH.l-7}" y="${chartXY(0,v)[1]+4}" text-anchor="end">${v}${cbl?'%':''}</text>`));
  /* the patient on top: what the exam shows, for the brain chosen above */
  let from=0,lv=0;const seg=(a,b,n)=>{const x0=chartXY(a,0)[0],x1=chartXY(b,0)[0];o.push(`<rect x="${x0}" y="12" width="${x1-x0}" height="22" fill="var(--b${n})" stroke="var(--line)"/>`,x1-x0>(narrow?52:66)?`<text class="lb" x="${(x0+x1)/2}" y="27.5" text-anchor="middle">${L.LEVELS[n]}</text>`:'');};
  for(let h=0;h<=336;h+=.5){const n=L.patient(window.BRAINS[S.brain],S.kind,h,k).r.level;if(n!==lv){seg(from,h,lv);from=h;lv=n;}}seg(from,336,lv);
  o.push(`<text x="${CH.l-7}" y="27.5" text-anchor="end">Patient</text>`);
  const other=S.brain==='young'?'old':'young',nm={young:'Tight brain',old:'Shrunken brain'};
  const tag=(n,c,val,t)=>{const [x,y]=chartXY(L.PEAK/k,val(L.read(window.BRAINS[n],S.kind,L.PEAK,1)));return `<text class="lb" x="${x}" y="${Math.max(CH.t+12,y-9)}" text-anchor="middle" fill="${c}">${t}</text>`;},me=S.brain;
  const line=(n,val,c,w,dash)=>o.push(`<path class="cv" d="${path(n,0,val)}" stroke="${c}" stroke-width="${w}" ${dash?'stroke-dasharray="6 5"':''}/><path class="cv rest" d="${path(n,1,val)}" stroke="${c}" stroke-width="${w}"/>`);
  if(cbl){line(me,vent,'var(--save)',3);line(me,val,'var(--mark)',3.5);o.push(tag(me,'',val,narrow?'Fluid lost':'Posterior fossa fluid lost'),tag(me,'',vent,narrow?'Ventricles larger':'Lateral ventricles larger'));}
  else{line(other,val,'var(--dim)',2.5,1);line(me,val,'var(--mark)',3.5);o.push(tag(other,'',val,nm[other]),tag(me,'',val,nm[me]));}
  o.push(`<line id="cline" y1="${CH.t}" y2="${CH.h-CH.b}" stroke="currentColor" opacity=".45"/><circle id="cdot" class="dot" r="7" fill="var(--mark)"/>`);
  $('#chart').innerHTML=`<svg viewBox="0 0 ${CH.w} ${CH.h}" role="img" aria-label="${cbl?'Fluid lost from the posterior fossa and gain of the lateral ventricles':'Pineal shift in approximate millimeters'} over two weeks${cbl?'':', for both brains'}">${o.join('')}</svg>`;
  $('#charth').textContent=cbl?'What cerebellar edema does to the fluid':'How far the pineal gland moves';
  $('#chartp').textContent=cbl?`Change in percent, ${nm[me].toLowerCase()}. One line is all the fluid lost from the posterior fossa, the fourth ventricle and cisterns together. The other is the gain in volume of the lateral ventricles. The strip on top shows the patient.`
    :'Approximate millimeters from the midline. The bands show the waking level that went with each shift in patients with a one-sided mass. Real patients overlap widely. The strip on top shows the patient with the brain chosen above.';
  $('#chartn').innerHTML=(cbl?'In this model either line can make the patient sleepy. The limits were set by hand and do not prove a blocked ventricle.':'Bands after Ropper <a href="#refs">[3]</a>. In that study no patient fell between 4 and 6 mm.')+(cut[me]!==null||(!cbl&&cut[other]!==null)?' The dotted part begins at stupor. It shows what the anatomy would do if the person survived, not a recovery.':'')+' Speed changes the edema only, not how fast the infarct turns dark. Tap the chart to move the clock. The time axis is stretched over the first days.';
}
$('#chart').addEventListener('click',e=>{const s=$('#chart svg').getBoundingClientRect(),x=(e.clientX-s.left)/s.width*CH.w;stop();S.h=L.toHours(Math.min(100,Math.max(0,(x-CH.l)/(CH.w-CH.l-CH.r)*100)));stop();draw();});
function set(o,keepSlice){
  const was=S.kind;Object.assign(S,o);
  if(o.kind&&(o.kind==='cbl')!==(was==='cbl'))S.mark=o.mark||(o.kind==='cbl'?'fourth':'septum');
  if((o.kind||o.brain)&&!keepSlice){const m=window.MARKS[S.brain],q=m[S.mark]&&S.mark!=='dark'?m[S.mark]:m.dark[S.kind];S.at=S.view==='axial'?q[0]:m.coronal;if(S.kind==='cbl'&&S.view==='coronal')S.at=q[1];}
  press($('#kind'),S.kind);press($('#brain'),S.brain);press($('#view'),S.view);press($('#pace'),S.pace);chart();load();draw();if(!playing)stop();
}
fill($('#kind'),window.KINDS,v=>set({kind:v}));fill($('#brain'),window.BRAINS_UI,v=>set({brain:v}));fill($('#pace'),[['fast','Fast'],['usual','Medium'],['slow','Slow']],v=>set({pace:v}));
$('#view').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.view=b.value;const m=window.MARKS[S.brain];let q=m[S.mark];if(S.mark==='dark')q=q[S.kind];S.at=S.view==='axial'?q[0]:q[1];press($('#view'),S.view);if(B){img=null;sliceRange();size();}draw();});
$('#slice').addEventListener('input',e=>{S.at=+e.target.value;draw();});
$('#time').addEventListener('input',e=>{if(playing)stop();S.h=L.toHours(+e.target.value);stop();draw();});
$('#play').addEventListener('click',play);$('#tint').addEventListener('change',e=>{S.tint=e.target.checked;draw();});
$('#find').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S.mark=S.mark===b.value?'':b.value;
  if(S.mark&&B){let k=window.MARKS[S.brain][S.mark];if(S.mark==='dark')k=k[S.kind];const q=B.push(B.runs[S.kind]||F,now().s,k);S.at=Math.round(S.view==='axial'?q[0]:q[1]);$('#slice').value=S.at;S.at=+$('#slice').value;}draw();});
$('#pic').addEventListener('wheel',e=>{if(e.ctrlKey||!e.shiftKey)return;e.preventDefault();const s=$('#slice');s.value=+s.value-Math.sign(e.deltaY||e.deltaX)*2;S.at=+s.value;draw();},{passive:false});
$('#ticks').innerHTML=L.STOPS.map(h=>`<span>${h<48?h+' h':'d '+h/24}</span>`).join('');
/* comparisons */
const EXP=[
['One infarct, two brains','A whole MCA infarct on day 4. The tight brain has less fluid to give up.',[['Tight brain',{brain:'young',kind:'mca',h:96,mark:'pineal'}],['Shrunken brain',{brain:'old',kind:'mca',h:96,mark:'pineal'}]]],
['Half the territory','The same tight brain on day 4. A smaller infarct closes the sulci beside it and moves the midline only a little.',[['Part of the MCA',{brain:'young',kind:'part',h:96,mark:'septum'}],['Whole MCA',{brain:'young',kind:'mca',h:96,mark:'septum'}]]],
['Day 1 and day 3','The scan that looks calm on the first day is not the last word.',[['24 hours',{brain:'young',kind:'mca',h:24,mark:'pineal'}],['72 hours',{brain:'young',kind:'mca',h:72,mark:'pineal'}]]]];
$('#exp').innerHTML=EXP.map((x,i)=>`<article><h3>${x[0]}</h3><p>${x[1]}</p><div class="qnav">${x[2].map((b,j)=>`<button type="button" data-e="${i},${j}">${b[0]}</button>`).join('')}</div></article>`).join('');
$('#exp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const [i,j]=b.dataset.e.split(',');stop();const o={...EXP[i][2][j][1],view:'axial',pace:'usual'};S.mark=o.mark;img=null;set(o);stop();$('.pick').scrollIntoView({behavior:calm?'auto':'smooth'});});

/* ---------- Why ---------- */
let stage=1;
function cell(n){
  const R=(x,y)=>`<ellipse cx="${x}" cy="${y}" rx="11" ry="7" fill="#c0392b"/>`,sw=[0,1,1,1,1,.35][n],leak=n>=3&&n<5,ion=n===2||leak,D=['#2b7bbb','#d08a17','#7b4fa3'];
  const drop=(x,y,s=1)=>`<path d="M${x} ${y-9*s}q${7*s} ${9*s} 0 ${13*s}q${-7*s} ${-4*s} 0 ${-13*s}Z" fill="${D[0]}"/>`,na=(x,y)=>`<circle cx="${x}" cy="${y}" r="6.5" fill="${D[1]}"/>`,pr=(x,y)=>`<rect x="${x-6}" y="${y-6}" width="12" height="12" rx="3" fill="${D[2]}"/>`;
  const arrow=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor" stroke-width="2.5" marker-end="url(#ah)"/>`;
  const cells=[[110,75],[290,62],[470,78]].map(([x,y])=>`<ellipse cx="${x}" cy="${y}" rx="${56+16*sw}" ry="${30+12*sw}" fill="light-dark(#e6e2ee,#4a4555)" stroke="light-dark(#83799a,#a99fc0)" stroke-width="2"/><circle cx="${x}" cy="${y}" r="11" fill="light-dark(#a99fc0,#a99fc0)"/>`).join('');
  const gap=n===3?16:n===4?36:0,wall=[];for(let x=20;x<580;x+=94)wall.push(`<rect x="${x+gap/2}" y="196" width="${90-gap}" height="13" rx="6" fill="light-dark(#d98f79,#b86f5c)"/><rect x="${x+gap/2}" y="282" width="${90-gap}" height="13" rx="6" fill="light-dark(#d98f79,#b86f5c)"/>`);
  let s='';
  if(n===0)s+=[60,200,380,540].map(x=>na(x,150)).join('')+[130,300,460].map(x=>drop(x,155)).join('');
  if(n===1)s+=arrow(185,150,150,112)+arrow(365,150,330,108)+arrow(545,152,512,114)+na(195,158)+na(375,158)+drop(110,98)+drop(290,90)+drop(470,100)+na(135,60)+na(315,50);
  if(ion)s+=arrow(110,235,110,152)+arrow(300,235,300,150)+arrow(490,235,490,152)+na(130,165)+na(318,162)+na(508,166)+drop(88,165,1.2)+drop(276,164,1.2)+drop(466,166,1.2)+drop(200,150)+drop(400,150)+drop(110,98)+drop(290,90)+drop(470,100);
  if(leak)s+=pr(160,160)+pr(350,168)+pr(228,165)+pr(440,160)+drop(30,160,1.2)+drop(560,160,1.2);
  if(n===4)s+=R(208,172)+R(395,150)+R(115,178)+R(530,140);
  if(n===5)s+=drop(200,158)+arrow(210,150,300,150);
  const inC=[[60,245],[180,252],[330,240],[430,254],[545,244]].map(p=>R(...p)).join('')+[[120,262],[260,230],[390,266],[500,226]].map(p=>pr(...p)).join('')+[[90,226],[290,264],[470,250]].map(p=>na(...p)).join('');
  $('#cell').innerHTML=`<svg viewBox="0 0 600 350" role="img" aria-label="${window.STAGES[n][1]}"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill="currentColor"/></marker></defs><rect x="0" y="208" width="600" height="76" fill="light-dark(#fbe3dc,#45231e)"/>${cells}${wall.join('')}${inC}${s}<g font-family="Figtree,sans-serif" font-size="15" font-weight="600" fill="currentColor"><text x="8" y="22">Brain cells</text><text x="8" y="314">Capillary</text><g transform="translate(120,332)" font-weight="500">${drop(0,0)}<text x="12" y="3">Water</text>${na(90,-2)}<text x="102" y="3">Sodium</text>${pr(190,-2)}<text x="202" y="3">Protein</text>${R(290,-2)}<text x="307" y="3">Red cell</text></g></g></svg>`;
  $('#stagetext').innerHTML=window.STAGES[n][2];press($('#stage'),String(n));
}
$('#stage').innerHTML=window.STAGES.map((x,i)=>`<button type="button" value="${i}">${x[1]}<small>${i?x[0]:'Healthy'}</small></button>`).join('');
$('#stage').addEventListener('click',e=>{const b=e.target.closest('button');if(b)cell(+b.value);});cell(stage);
const ROOM={young:45,old:125};
function pv(){
  const v=+$('#vol').value,w=460,h=290,X=x=>46+x/200*(w-60),Y=p=>h-36-p/70*(h-56),o=[],line=n=>{let d='';for(let x=0;x<=200;x+=2){const p=L.pressure(x,ROOM[n]);if(p>70)break;d+=(x?'L':'M')+X(x).toFixed(1)+' '+Y(p).toFixed(1);}return d;};
  [0,20,40,60].forEach(p=>o.push(`<line class="gl" x1="46" x2="${w-14}" y1="${Y(p)}" y2="${Y(p)}"/><text x="38" y="${Y(p)+4}" text-anchor="end">${p}</text>`));[0,50,100,150,200].forEach(x=>o.push(`<text x="${X(x)}" y="${h-16}" text-anchor="middle">${x}</text>`));
  const a=L.pressure(v,ROOM.young),b=L.pressure(v,ROOM.old),c=p=>Math.min(70,p);
  o.push(`<text x="${w-14}" y="${h-2}" text-anchor="end">mL added, approximate</text><text x="4" y="12">mmHg, schematic</text><path class="cv" d="${line('young')}" stroke="var(--core)"/><path class="cv" d="${line('old')}" stroke="var(--link)"/><circle class="dot" cx="${X(v)}" cy="${Y(c(a))}" r="7" fill="var(--core)"/><circle class="dot" cx="${X(v)}" cy="${Y(c(b))}" r="7" fill="var(--link)"/><text class="lb" x="${X(62)}" y="${Y(52)}" text-anchor="end">Tight</text><text class="lb" x="${X(145)}" y="${Y(52)}" text-anchor="end">Shrunken</text>`);
  $('#pv').innerHTML=`<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Pressure against added volume in a tight and in a shrunken brain">${o.join('')}</svg>`;$('#volout').textContent=v+' mL';
  const say=p=>p<16?'normal':p<25?'rising':p<50?'high':p<70?'very high':'very high, off the chart';
  $('#pvtext').textContent=`On this schematic curve, tight brain: pressure ${say(a)}. Shrunken brain: ${say(b)}.`;
}
$('#vol').addEventListener('input',pv);pv();

/* ---------- Who ---------- */
$('#signs').innerHTML=window.SIGNS.map(r=>`<tr><td data-l="Sign">${r[0]}</td><td data-l="When">${r[1]}</td><td data-l="Study">${r[2]}</td></tr>`).join('');
$('#reflist').innerHTML=window.REFS.map(r=>`<li>${r}</li>`).join('');
function total(){const o={shift:+$('#shift').value};$$('#score input').forEach(i=>o[i.dataset.k]=i.checked);const t=L.edema(o);$('#total').textContent=t;
  $('#totaltext').textContent=t>=7?'In the original study, 93% of patients with 7 points or more had the outcome. All of them already had cerebral edema on their record.':'Below 7 points, the score does not rule out edema: many patients who had the outcome scored lower.';}
$('#score').addEventListener('change',total);total();

/* ---------- Practice ---------- */
const P={i:0,ready:false,at:0,ans:{},pts:[],rule:false},C=window.CASES,pg=$('#pct').getContext('2d'),sheets={};
const sheet=f=>{if(!sheets[f]){const im=new Image();im.src=(window.FILES&&window.FILES[`scans/${f}.webp`])||`scans/${f}.webp`;sheets[f]=im;}return sheets[f];};
const done=c=>c.q.every((q,k)=>P.ans[c.id]&&P.ans[c.id][k]!==undefined),score=c=>c.q.filter((q,k)=>P.ans[c.id][k]===q.a).length/c.q.length;
function openCase(i){P.ready=true;P.i=i;const c=C[i];P.at=c.start;P.pts=[];P.rule=false;P.ans[c.id]=P.ans[c.id]||{};$('#pslice').value=P.at;questions();pdraw();}
function pdraw(){
  const c=C[P.i],im=sheet(c.file),go=()=>{if(C[P.i]!==c)return;pg.fillStyle='#000';pg.fillRect(0,0,330,330);pg.drawImage(im,P.at%6*330,(P.at/6|0)*330,330,330,0,0,330,330);};
  if(im.complete&&im.naturalWidth)go();else im.onload=go;
  $('#psliceout').textContent=`${P.at+1} of 18`;$('#ruler').setAttribute('aria-pressed',P.rule);$('#ppic').classList.toggle('rule',P.rule);
  const o=['<text class="over-o" x="6" y="165">R</text><text class="over-o" x="316" y="165">L</text>'],dot=p=>`<circle class="over-r" cx="${p[0]}" cy="${p[1]}" r="4"/>`,ln=(a,b,k)=>`<line class="${k}" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  const foot=(a,b,p)=>{const u=[b[0]-a[0],b[1]-a[1]],s=((p[0]-a[0])*u[0]+(p[1]-a[1])*u[1])/(u[0]**2+u[1]**2);return [a[0]+u[0]*s,a[1]+u[1]*s];};
  let say='';
  if(P.rule){P.pts.forEach(p=>o.push(dot(p)));if(P.pts.length>1)o.push(ln(P.pts[0],P.pts[1],'over-l'));
    if(P.pts.length===3){const [a,b,p]=P.pts;o.push(ln(foot(a,b,p),p,'over-d'));say=`Your shift: about ${(L.offLine(a,b,p)*c.mm).toFixed(0)} mm, if the head is of average size: the scan came without a scale. Tap again to start over.`;}
    else say=(P.near?'That is too close to the first point. ':'')+['Tap where the falx meets the skull in front.','Tap where the falx meets the skull at the back.','Tap the septum between the two frontal horns.'][P.pts.length];}
  else if(done(c)&&c.line&&P.at===c.line.slice){const {a,b,p,text}=c.line;o.push(ln(a,b,'over-l'),ln(foot(a,b,p),p,'over-d'),dot(p),`<text class="over-t" x="${p[0]+9}" y="${p[1]-8}">${text}</text>`);}
  else if(done(c)&&c.line)say=`The midline is drawn on slice ${c.line.slice+1}.`;
  $('#pover').innerHTML=o.join('');$('#rsay').textContent=say;
}
function questions(){
  const c=C[P.i],A=P.ans[c.id];$('#casetitle').textContent=`Scan ${P.i+1} of ${C.length}`;$('#ruler').hidden=!c.line;
  $('#dots').innerHTML=C.map((x,i)=>{const d=P.ans[x.id]&&done(x),s=d?score(x):0;return `<button type="button" value="${i}" aria-pressed="${i===P.i}" aria-label="Scan ${i+1}${d?`, ${Math.round(s*100)}% right`:''}" class="${d?(s===1?'ok':'mid'):''}">${i+1}</button>`;}).join('');
  let open=true;const h=c.q.map((q,k)=>{if(!open)return '';const a=A[k],dn=a!==undefined;if(!dn)open=false;
    return `<section class="q"><h3>${q.t}</h3><div class="opt">${q.o.map((t,j)=>`<button type="button" data-q="${k}" value="${j}" ${dn?'disabled':''} class="${dn?(j===q.a?'right':j===a?'wrong':''):''}">${t}</button>`).join('')}</div>${dn?`<p class="fb"><b>${a===q.a?'Correct.':'Not this one.'}</b> ${q.w}</p>`:''}</section>`;});
  if(done(c)){const all=C.every(x=>P.ans[x.id]&&done(x)),n=C.reduce((s,x)=>s+(P.ans[x.id]?x.q.filter((q,k)=>P.ans[x.id][k]===q.a).length:0),0),m=C.reduce((s,x)=>s+x.q.length,0);
    h.push(`${all?`<p class="big">All seven scans done: ${n} of ${m} answers right.</p>`:''}<div id="brief"></div><div class="qnav"><button type="button" data-n="next">Next case</button><button type="button" class="alt" data-n="again">Try again</button></div>`);}
  $('#qs').innerHTML=h.join('');const D=done(c)&&window.Neurountangled?.graded?.({id:c.id,...window.DEBRIEFS[c.id]},c.q.map((q,k)=>[q.t,q.o[A[k]],q.o[q.a]]),'Nothing. You answered every question correctly.');if(D)$('#brief').append(D);
}
$('#qs').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const c=C[P.i];
  if(b.dataset.n==='again'){P.ans[c.id]={};openCase(P.i);return;}
  if(b.dataset.n==='next'){openCase((P.i+1)%C.length);$('#practice').scrollIntoView({behavior:calm?'auto':'smooth'});return;}
  P.ans[c.id][b.dataset.q]=+b.value;P.rule=false;P.pts=[];
  if(done(c)){if(c.line){P.at=c.line.slice;$('#pslice').value=P.at;}window.Neurountangled?.done(c.id,score(c));}
  questions();pdraw();const f=$$('#qs .fb').pop();if(f){f.tabIndex=-1;f.focus({preventScroll:true});}
});
$('#dots').addEventListener('click',e=>{const b=e.target.closest('button');if(b)openCase(+b.value);});
$('#pslice').addEventListener('input',e=>{P.at=+e.target.value;P.pts=[];pdraw();});
$('#ruler').addEventListener('click',()=>{P.rule=!P.rule;P.pts=[];P.near=false;pdraw();});
$('#ppic').addEventListener('click',e=>{if(!P.rule)return;const r=$('#ppic').getBoundingClientRect(),p=[(e.clientX-r.left)/r.width*330,(e.clientY-r.top)/r.height*330];if(P.pts.length>2)P.pts=[];const a=P.pts[0];P.near=P.pts.length===1&&Math.hypot(p[0]-a[0],p[1]-a[1])<80;if(!P.near)P.pts.push(p);pdraw();});

let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(B&&!$('#learn').hidden)size();chart();draw();},120);});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(TABS.includes(h))tab(h);});
window.SIM={S,P,set,draw,now,openCase};
set({});stop();if(TABS.includes(location.hash.slice(1)))tab(location.hash.slice(1));
})();
