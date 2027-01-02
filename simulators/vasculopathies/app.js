import{build,shape,blank,find}from'./arteries.js?v=20261230b';
import{angiogram}from'./angio.js?v=20261230b';
import{wallAt,drawWall}from'./wall.js?v=20261230b';
import{REFS,FIGS,AUTHORS,DISEASES,byId,PRESENTATIONS,OTHERS,TESTS,CASES,COMPARE,COMPARE_ROWS}from'./data.js?v=20261230b';
import{rcvs2,rcvs2Scope,mark}from'./logic.js?v=20261230b';
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)],main=$('#main');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const calm=matchMedia('(prefers-reduced-motion: reduce)');
const PLAY='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 2l12 7-12 7z"/></svg>',PAUSE='<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M3 2h4v14H3zM11 2h4v14h-4z"/></svg>';
let T,live=[];

/* One viewer: angiogram, time slider and artery wall. It keeps its canvas while the disease changes. */
class Viewer{
  constructor(el,{compact=false,labels=true,time=true,onview}={}){
    this.el=el;this.labels=labels;this.compact=compact;this.onview=onview;this.s=0;this.speed=0;this.out=blank(T);el.classList.add('viewer');
    el.innerHTML=`<div class="screen dsa" data-img="sim"><canvas tabindex="0" role="img"></canvas><svg aria-hidden="true"></svg><b class="side a"></b><b class="side z"></b><span class="when"></span></div>
    ${time?`<div class="time"><button type="button" class="play" aria-label="Play">${PLAY}</button><input type="range" min="0" step="0.01" aria-label="Time"></div>`:''}
    <div class="bar"><div class="seg look" role="group" aria-label="Image type"><button type="button" data-v="dsa">Angiogram</button><button type="button" data-v="3d">3D</button></div>
    <div class="seg turn" role="group" aria-label="View"><button type="button" data-v="0">Front</button><button type="button" data-v="1.5708">Side</button></div>
    <div class="seg area" role="group" aria-label="Area"><button type="button" data-v="brain">Brain</button><button type="button" data-v="circle">Base</button><button type="button" data-v="neck">Neck</button></div>
    <div class="seg feed" role="group" aria-label="Artery injected"><button type="button" data-v="R">Right carotid</button><button type="button" data-v="L">Left</button><button type="button" data-v="V">Vertebral</button><button type="button" data-v="all">All</button></div>
    <button type="button" class="tool inject" title="Watch the contrast arrive">Inject</button>${labels?'<button type="button" class="tool labs">Labels</button><button type="button" class="tool well">Healthy</button>':''}</div>
    <div class="wall"><p class="now"></p><canvas data-img="sim" width="900" height="600" role="img"></canvas><ul><li>Drawing of a slice through the artery</li><li>Simulated wall MRI, before (top) and after contrast</li></ul><details><summary>Limits of real wall MRI</summary><p>Small far arteries are hard to resolve, and motion blurs the wall. Slow flow next to the wall can look like thickening or enhancement. Ring and one-sided patterns overlap between diseases. Enhancement can also follow clot retrieval, coiling, stenting or radiation. Read it with the story, the angiogram and the spinal fluid (references ${ref(20)} and ${ref(24)}).</p></details></div>`;
    this.cv=$('.screen canvas',el);this.wall=$('.wall canvas',el);this.range=$('input',el);this.g=angiogram(this.cv,T);
    if(!this.g){$('.screen',el).insertAdjacentHTML('beforeend','<p class="no">This browser cannot draw the arteries. Turn on hardware acceleration or try another browser.</p>')}
    this.showLabs=labels;this.well=false;
    const seg=(cls,fn)=>$('.'+cls,el).addEventListener('click',e=>{const b=e.target.closest('button');if(b){fn(b.dataset.v);this.onview&&this.onview(this)}});
    seg('look',v=>this.look({mode:v}));seg('turn',v=>this.look({yaw:+v,pitch:0}));seg('area',v=>this.look({frame:v}));seg('feed',v=>this.look({feed:v}));
    $('.inject',el).onclick=()=>this.inject();
    if(labels){$('.labs',el).onclick=()=>{this.showLabs=!this.showLabs;this.draw()};$('.well',el).onclick=()=>{this.well=!this.well;this.update()}}
    if(this.range){this.range.oninput=()=>{this.stop();this.go(+this.range.value)};$('.play',el).onclick=()=>this.speed?this.stop():this.play()}
    let drag=null;this.cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY,this.g?.view.yaw,this.g?.view.pitch];this.cv.setPointerCapture(e.pointerId)});
    this.cv.addEventListener('pointermove',e=>{if(!drag||!this.g)return;this.look({yaw:drag[2]+(e.clientX-drag[0])*.008,pitch:e.pointerType==='touch'?drag[3]:clamp(drag[3]+(e.clientY-drag[1])*.006,-1.2,1.2)});this.onview&&this.onview(this)});
    for(const n of['pointerup','pointercancel'])this.cv.addEventListener(n,()=>drag=null);
    this.cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key];if(k&&this.g){e.preventDefault();this.look({yaw:this.g.view.yaw+k[0],pitch:clamp(this.g.view.pitch+k[1],-1.2,1.2)});this.onview&&this.onview(this)}});
    this.ro=new ResizeObserver(()=>{this.g?.resize();this.draw()});this.ro.observe(this.cv);live.push(this);
  }
  show(id,{variant,stage,keep}={}){this.d=byId[id];this.stop();this.variant=variant||this.d.variants?.[0][0];this.well=false;const n=this.d.stages.length;if(this.range){this.range.max=n-1;$('.time',this.el).classList.toggle('one',n<2);this.range.hidden=n<2;$('.play',this.el).hidden=n<2}
    if(this.g&&!keep)Object.assign(this.g.view,{feed:this.feedFor(),frame:this.d.frame,yaw:this.d.yaw,pitch:0,front:1e4});this.go(stage??this.d.start);this.look({})}
  feedFor(){return this.variant==='vertebral'?'V':this.d.feed}
  go(s){this.s=s;if(this.range)this.range.value=s;this.update()}
  update(){const d=this.d;if(this.g)this.g.set(shape(T,this.well?'healthy':d.id,this.s,this.variant,this.out));const i=Math.min(d.stages.length-1,Math.round(this.s)),n=$('.now',this.el);
    if(this.labels){const key=i+(this.well?'h':'');if(n.dataset.k!==d.id+key){n.dataset.k=d.id+key;n.innerHTML=`<span>${this.well?'The same arteries without disease.':esc(d.stages[i][1])}</span>`;$('.when',this.el).textContent=this.well?'Healthy':d.stages[i][0]}this.range&&this.range.setAttribute('aria-valuetext',d.stages[i][0])}
    if(!$('.wall',this.el).hidden){drawWall(this.wall,wallAt(this.well?'healthy':d.id,this.s,this.variant),this.s*4);this.wall.setAttribute('aria-label',`Slice through the artery and wall MRI: ${this.labels?d.stages[i][1]:'unknown case'}`)}
    this.draw()}
  look(v){if(!this.g)return;const g=this.g,f=v.feed;Object.assign(g.view,v);if(f)g.refeed(f);
    for(const[c,x]of[['look',g.view.mode],['area',g.view.frame],['feed',g.view.feed]])$$('.'+c+' button',this.el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===x));$$('.turn button',this.el).forEach(b=>b.setAttribute('aria-pressed',Math.abs(+b.dataset.v-g.view.yaw)<.03&&!g.view.pitch));
    $('.screen',this.el).className='screen '+(g.view.mode==='3d'?'solid':'dsa');g.view.mark=this.labels&&this.showLabs;this.draw()}
  draw(){if(!this.g||!this.d)return;const g=this.g;if(this.labels){$('.labs',this.el).setAttribute('aria-pressed',this.showLabs);$('.well',this.el).setAttribute('aria-pressed',this.well)}g.view.mark=this.labels&&this.showLabs;g.draw();const y=g.view.yaw,a=Math.cos(y),b=Math.sin(y),S=$$('.side',this.el);S[0].textContent=a>.75?'R':a<-.75?'L':b>.75?'Front':b<-.75?'Back':'';S[1].textContent=a>.75?'L':a<-.75?'R':b>.75?'Back':b<-.75?'Front':'';
    this.cv.setAttribute('aria-label',`${g.view.mode==='3d'?'3D model':'Angiogram'} of the arteries${this.labels?', '+(this.well?'healthy':this.d.name+', '+this.d.stages[Math.round(this.s)][0]):''}. Drag or use the arrow keys to turn it.`);this.pins()}
  pins(){const sc=$('.screen',this.el),svg=$('svg',sc);$$('.lab',sc).forEach(e=>e.remove());svg.innerHTML='';if(!this.showLabs||this.well||!this.labels||this.inj)return;const w=sc.clientWidth,h=sc.clientHeight,used=[[0,0,150,36],[w-110,0,w,36],[0,h*.45,34,h*.55],[w-34,h*.45,w,h*.55]];
    for(const m of this.d.marks){if(this.s<m.from||this.s>m.to||(m.v&&m.v!==this.variant))continue;const j=m.j??(m.j=find(T,m.at));if(j<0)continue;if(this.g.view.feed!=='all'&&T.feed[j]!==this.g.view.feed)continue;const p=this.g.project(j),x=p.x*w,y=p.y*h;if(x<4||x>w-4||y<4||y>h-4)continue;
      const e=document.createElement('span');e.className='lab';e.textContent=m.t;sc.append(e);const ew=e.offsetWidth,eh=e.offsetHeight;let best=null;
      for(const[dx,dy]of[[46,-44],[46,44],[-46,-44],[-46,44],[70,0],[-70,0],[30,-92],[30,92],[-30,92],[-30,-92],[100,-70],[-100,70]]){let lx=x+dx-(dx<0?ew:0),ly=y+dy-eh/2;const out=Math.max(0,6-lx)+Math.max(0,lx+ew-w+6)+Math.max(0,6-ly)+Math.max(0,ly+eh-h+6);lx=clamp(lx,6,w-ew-6);ly=clamp(ly,6,h-eh-6);let hit=used.reduce((q,u)=>q+(lx<u[2]+4&&lx+ew+4>u[0]&&ly<u[3]+4&&ly+eh+4>u[1]?200:0),0);if(x>lx-5&&x<lx+ew+5&&y>ly-5&&y<ly+eh+5)hit+=300;const c=out*3+hit+(dy?0:60)+Math.hypot(dx,dy)*.2-(Math.abs(lx+ew/2-w/2)/w)*30;if(!best||c<best.c)best={c,lx,ly}}
      e.style.left=best.lx+'px';e.style.top=best.ly+'px';used.push([best.lx,best.ly,best.lx+ew,best.ly+eh]);const qx=clamp(x,best.lx,best.lx+ew),qy=clamp(y,best.ly,best.ly+eh);svg.insertAdjacentHTML('beforeend',`<line x1="${x}" y1="${y}" x2="${qx}" y2="${qy}"/><circle cx="${x}" cy="${y}" r="3.5" fill="#ffb21f" stroke="#1c1c1e"/>`)}}
  play(){const n=this.d.stages.length-1;if(this.s>=n-.01)this.go(0);if(calm.matches){this.go(Math.min(n,Math.floor(this.s)+1));return}this.speed=1;this.btn();let last=performance.now();const step=t=>{if(!this.speed)return;const dt=Math.min(.1,(t-last)/1000);last=t;this.go(Math.min(n,this.s+dt*.5));if(this.s>=n){this.stop();return}this.raf=requestAnimationFrame(step)};this.raf=requestAnimationFrame(step)}
  stop(){this.speed=0;cancelAnimationFrame(this.raf);this.btn()}
  btn(){const b=$('.play',this.el);if(b){b.innerHTML=this.speed?PAUSE:PLAY;b.setAttribute('aria-label',this.speed?'Pause':'Play')}}
  inject(){if(!this.g||calm.matches)return;cancelAnimationFrame(this.inj);const start=performance.now(),from=this.g.view.frame==='neck'?0:this.g.view.frame==='circle'?120:90;const step=t=>{const q=(t-start)/2600;this.g.view.front=from+q*(430-from);if(q>=1){this.g.view.front=1e4;this.inj=0;this.draw();return}this.inj=requestAnimationFrame(step);this.draw()};this.inj=requestAnimationFrame(step)}
  end(){this.stop();cancelAnimationFrame(this.inj);this.ro.disconnect();this.cv.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()}
}
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const clear=()=>{live.forEach(v=>v.end());live=[]};
const ref=n=>`<a href="https://doi.org/${REFS[n-1][1]}" title="${esc(REFS[n-1][0])}">${n}</a>`;
const figs=d=>`<div class="figs">${d.figs.map(k=>{const f=FIGS[k];return`<figure><a href="figs/${k}.webp" target="_blank" rel="noopener"><img data-img="real" data-img-text="${k==='pacns_histo'?'Real tissue':''}" src="figs/${k}.webp" alt="${esc(f.alt)}" loading="lazy"></a><figcaption>${esc(f.cap)}<small><a href="https://doi.org/${f.doi}">${esc(f.src)}</a>, ${f.by}</small></figcaption></figure>`}).join('')}</div>`;
const facts=d=>`<dl class="facts">${d.rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
const picker=(list,cur,label)=>`<div class="pick long" role="group" aria-label="${label}">${list.map(d=>`<button type="button" data-id="${d.id}" aria-pressed="${d.id===cur}">${esc(d.short||d.name)}</button>`).join('')}</div><label class="sel"><span>${label}</span><select>${list.map(d=>`<option value="${d.id}"${d.id===cur?' selected':''}>${esc(d.name)}</option>`).join('')}</select></label>`;
const onPick=fn=>{$('.pick').onclick=e=>{const b=e.target.closest('button');if(b)fn(b.dataset.id)};$('.pick+.sel select').onchange=e=>fn(e.target.value)};
const syncPick=id=>{$$('.pick button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===id));$('.pick+.sel select').value=id};
const variants=(d,v)=>d.variants?`<div class="var" role="group" aria-label="Form">${d.variants.map(([k,t])=>`<button type="button" data-v="${k}" aria-pressed="${k===v}">${esc(t)}</button>`).join('')}</div>`:'';

/* By disease */
function disease(id){
  id=byId[id]?id:'rcvs';let v;
  if(main.dataset.page!=='disease'){clear();main.dataset.page='disease';main.innerHTML=picker(DISEASES,id,'Disease')+'<div class="work"><section aria-label="Arteries"></section><div class="right"></div></div>';new Viewer($('.work>section'));onPick(k=>location.hash='disease-'+k)}
  v=live[0];syncPick(id);const d=byId[id];v.show(id);
  $('.right').innerHTML=`<div><h2>${esc(d.name)}</h2><p class="line">${esc(d.line)}</p>${variants(d,v.variant)}</div>
  <div class="key"><div><h3>Strongest evidence</h3><p>${esc(d.clue)}</p></div><div><h3>The trap</h3><p>${esc(d.trap)}</p></div></div>
  ${facts(d)}<section><h3 class="t">Often confused with</h3><ul class="tell">${d.tell.map(([k,t])=>`<li><button type="button" data-id="${k}"><b>${esc(byId[k].short)}</b><span>${esc(t)}</span></button></li>`).join('')}</ul></section>
  <section><h3 class="t">In real patients</h3>${figs(d)}</section><p class="src">References ${d.refs.map(ref).join(', ')}</p>`;
  $('.tell').onclick=e=>{const b=e.target.closest('button');if(b)location.hash=`compare-${id}-${b.dataset.id}`};
  const w=$('.var');if(w)w.onclick=e=>{const b=e.target.closest('button');if(!b)return;v.show(id,{variant:b.dataset.v,stage:v.s});$$('button',w).forEach(x=>x.setAttribute('aria-pressed',x===b))};
}
/* By presentation */
function presentation(id){
  const p=PRESENTATIONS.find(x=>x.id===id)||PRESENTATIONS[0];
  if(main.dataset.page!=='presentation'){clear();main.dataset.page='presentation';main.innerHTML=picker(PRESENTATIONS,p.id,'Presentation')+'<div class="work"><section aria-label="Arteries"></section><div class="right"></div></div>';new Viewer($('.work>section'));onPick(k=>location.hash='presentation-'+k)}
  syncPick(p.id);const v=live[0];
  $('.right').innerHTML=`<div><h2>${esc(p.name)}</h2><p class="line">${esc(p.ask)}</p></div><div class="key"><div><h3>First steps</h3><p>${esc(p.first)}</p></div></div>
  <section><h3 class="t">What to weigh, most typical first</h3><ol class="cand">${p.list.map(([k,t],i)=>`<li><button type="button" data-id="${k}"><i>${i+1}</i><b>${esc(byId[k].short)}</b><span>${esc(t)}</span></button></li>`).join('')}</ol></section><section><h3 class="t">Not drawn here, but do not miss</h3><dl class="facts">${(p.others||[]).map(k=>`<div><dt>${esc(OTHERS[k][0])}</dt><dd>${esc(OTHERS[k][1])}${OTHERS[k][2]?` <small>(reference ${ref(OTHERS[k][2])})</small>`:''}</dd></div>`).join('')}</dl><p>${esc(p.also)}</p></section><div id="more"></div>`;
  const choose=k=>{v.show(k);$$('.cand button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===k));const d=byId[k];$('#more').innerHTML=`<div class="key"><div><h3>${esc(d.name)}</h3><p>${esc(d.clue)}</p></div></div><div class="btns"><a class="ghost" style="display:grid;place-content:center;text-decoration:none" href="#disease-${k}">Read more about ${esc(d.short)}</a></div>`};
  $('.cand').onclick=e=>{const b=e.target.closest('button');if(b)choose(b.dataset.id)};choose(p.list[0][0]);
}
/* Compare */
function compare(a,b){
  a=byId[a]?a:'rcvs';b=byId[b]?b:a==='pacns'?'rcvs':'pacns';const opt=c=>DISEASES.map(d=>`<option value="${d.id}"${d.id===c?' selected':''}>${esc(d.name)}</option>`).join('');
  clear();main.dataset.page='compare';main.innerHTML=`<div class="shared"><div class="time"><button type="button" class="play" aria-label="Play both">${PLAY}</button><input type="range" min="0" max="1" step="0.004" aria-label="Course of both diseases, from start to end"></div></div>
  <div class="pair"><div><label class="sel"><span>First disease</span><select id="a">${opt(a)}</select></label><section aria-label="First disease"></section></div><div><label class="sel"><span>Second disease</span><select id="b">${opt(b)}</select></label><section aria-label="Second disease"></section></div></div>
  <table><colgroup><col><col><col></colgroup><thead><tr><td style="border:0"></td><th scope="col">${esc(byId[a].short)}</th><th scope="col">${esc(byId[b].short)}</th></tr></thead><tbody>${COMPARE_ROWS.map((r,i)=>`<tr><th scope="row">${r}</th><td>${esc(COMPARE[a][i])}</td><td>${esc(COMPARE[b][i])}</td></tr>`).join('')}<tr><th scope="row">Strongest evidence</th><td>${esc(byId[a].clue)}</td><td>${esc(byId[b].clue)}</td></tr></tbody></table>`;
  const S=$$('.pair section'),twin=v=>{const o=live.find(x=>x!==v);if(o&&o.g&&v.g)o.look({yaw:v.g.view.yaw,pitch:v.g.view.pitch,mode:v.g.view.mode})};
  const V=[a,b].map((id,i)=>{const v=new Viewer(S[i],{compact:true,onview:twin});v.show(id);$('.time',v.el).querySelectorAll('.play,input').forEach(e=>e.remove());v.range=null;return v});
  const R=$('.shared input'),B=$('.shared .play');let on=false,raf;const set=q=>{R.value=q;V.forEach(v=>v.go(q*(v.d.stages.length-1)))},stop=()=>{on=false;cancelAnimationFrame(raf);B.innerHTML=PLAY;B.setAttribute('aria-label','Play both')};
  R.oninput=()=>{stop();set(+R.value)};B.onclick=()=>{if(on)return stop();if(+R.value>.995)set(0);if(calm.matches){set(Math.min(1,+R.value+.25));return}on=true;B.innerHTML=PAUSE;B.setAttribute('aria-label','Pause');let last=performance.now();const step=t=>{if(!on||!R.isConnected)return;const q=Math.min(1,+R.value+Math.min(.1,(t-last)/1000)*.11);last=t;set(q);if(q>=1)return stop();raf=requestAnimationFrame(step)};raf=requestAnimationFrame(step)};
  set(.5);$('#a').onchange=e=>location.hash=`compare-${e.target.value}-${b}`;$('#b').onchange=e=>location.hash=`compare-${a}-${e.target.value}`;
}
/* Practice */
const done=new Map();
function practice(){
  clear();main.dataset.page='practice';const c=CASES.find(x=>!done.has(x.id));
  if(!c){const n=[...done.values()].filter(Boolean).length;main.innerHTML=`<div class="right"><div><h2>You solved ${n} of ${CASES.length} cases</h2>${n<CASES.length?`<p class="line">Worth another look: ${CASES.filter(x=>!done.get(x.id)).map(x=>`<a href="#disease-${x.dx}">${esc(byId[x.dx].short)}</a>`).join(', ')}.</p>`:''}<div class="btns"><button type="button" class="go">Try again</button></div></div></div>`;$('.go').onclick=()=>{done.clear();practice()};return}
  window.Neurountangled?.start?.(c.id);const got=[];let v=null;
  main.innerHTML=`<div class="work"><section aria-label="Angiogram" class="viewer"><p class="blankv">Order the angiogram to see it here.</p></section><div class="right"><div><p class="count">Case ${done.size+1} of ${CASES.length}</p><p class="story">${esc(c.story)}</p></div>
  <section><h3 class="t">Order tests</h3><div class="tests">${Object.keys(c.tests).map(k=>`<button type="button" data-k="${k}">${TESTS[k]}</button>`).join('')}</div><ol class="res" aria-live="polite" style="margin-top:12px"></ol></section>
  <section><h3 class="t">Your diagnosis</h3><div class="opts">${c.opts.map(o=>`<button type="button" data-o="${o}">${esc(byId[o].name)}</button>`).join('')}</div><button type="button" class="unsure">Not enough information yet</button><p class="hint" aria-live="polite"></p></section><section class="verdict" aria-live="polite"></section></div></div>`;
  const open=early=>{clear();const s=$('.work>section');s.innerHTML='';v=new Viewer(s,{labels:false,time:false});$('.wall',s).hidden=true;v.show(c.dx,{stage:c.stage,variant:c.variant});if(early){v.well=true;v.update()}if(v.g)v.look({feed:'all',frame:'brain',yaw:0})};
  $('.tests').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;b.disabled=true;got.push(b.dataset.k);$('.res').insertAdjacentHTML('beforeend',`<li><b>${TESTS[b.dataset.k]}</b><span>${esc(c.tests[b.dataset.k][0])}</span></li>`);if(b.dataset.k==='angio'||(b.dataset.k==='later'&&c.normalFirst)){open(!!c.normalFirst&&!got.includes('later'));if(innerWidth<960)$('.work>section').scrollIntoView({block:'start',behavior:calm.matches?'auto':'smooth'})}};
  $('.unsure').onclick=()=>{const m=mark(c,got,'');$('.hint').textContent=m.settled.length?`You have strong evidence already. Look again at: ${m.settled.map(k=>TESTS[k]).join(', ')}.`:got.length?'That is fair. Nothing you have ordered is strong evidence yet. Which test would change your mind?':'That is fair. Start with the test that rules out the most dangerous cause.'};
  $('.opts').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;$('.unsure').disabled=true;$('.hint').textContent='';const m=mark(c,got,b.dataset.o),names=l=>l.map(k=>TESTS[k]).join(', ');done.set(c.id,m.right);window.Neurountangled?.done(c.id,m.right?1:0);
    $$('.opts button').forEach(x=>{x.disabled=true;if(x.dataset.o===c.dx||x.dataset.o===c.also)x.classList.add('yes');else if(x===b)x.classList.add('wrong')});$$('.tests button').forEach(x=>x.disabled=true);
    const s=$('.work>section');clear();s.innerHTML='';v=new Viewer(s);v.show(c.dx,{stage:c.stage,variant:c.variant});
    const wrong=m.right?'':byId[c.dx].tell.find(t=>t[0]===b.dataset.o);
    $('.verdict').innerHTML=`<h3 class="${m.right?'good':'badt'}">${m.right?'Correct':'The answer is different'}: ${esc(byId[c.dx].name)}${c.also?` with ${esc(byId[c.also].name.toLowerCase())}`:''}</h3><p>${esc(c.why)}</p><p><b>Rule out first.</b> ${esc(c.rule)}</p>${wrong?`<p><b>${esc(byId[b.dataset.o].short)}</b> is the less likely answer. ${esc(wrong[1])}</p>`:''}
    <ul class="res" style="margin-top:14px">${m.settled.length?`<li><b>Strongest evidence</b><span>${names(m.settled)}</span></li>`:''}${m.missed.length?`<li><b>Would have added strong evidence</b><span>${m.missed.map(k=>`${TESTS[k]}: ${esc(c.tests[k][0])}`).join(' ')}</span></li>`:''}${m.little.length?`<li><b>Changed little here</b><span>${names(m.little)}. Ordering it can still be reasonable.</span></li>`:''}</ul>
    <div class="btns"><button type="button" class="go">${done.size<CASES.length?'Next case':'See your result'}</button>${m.right?'':`<a class="ghost" style="display:grid;place-content:center;text-decoration:none" href="#compare-${c.dx}-${b.dataset.o}">Compare the two</a>`}</div>`;
    $('.go').onclick=()=>{practice();scrollTo(0,0)};$('.verdict').scrollIntoView({block:'nearest',behavior:calm.matches?'auto':'smooth'})};
}
/* Score */
const picks={};
function score(){
  clear();main.dataset.page='score';const Q=[['thunderclap','Thunderclap headache, single or repeated','+5'],['trigger','Trigger just before it, such as childbirth, a vasoconstrictor drug or orgasm','+3'],['female','Female sex','+1'],['sah','Subarachnoid hemorrhage','+1'],['carotid','Internal carotid artery inside the skull is narrowed','−2']],G=[['imaging','CT, MR or catheter angiogram shows narrowed arteries inside the skull'],['first','This is the first time it has been found'],['age','Age 18 to 55'],['aneurysm','A ruptured aneurysm has been ruled out']],box=([k,t,p])=>`<label><input type="checkbox" name="${k}"${picks[k]?' checked':''}><span>${t}</span>${p?`<b>${p}</b>`:''}</label>`;
  main.innerHTML=`<div class="score"><form><h2 style="font-size:clamp(26px,2.8vw,38px)">RCVS₂ score</h2><fieldset><legend>First, does the score apply?</legend>${G.map(box).join('')}</fieldset><fieldset><legend>Then tick what is present</legend>${Q.map(box).join('')}</fieldset></form>
  <div class="total" aria-live="polite"><output></output><h3></h3><div class="scale" aria-hidden="true"><i></i><i></i><i></i></div><div class="pin" aria-hidden="true"><i></i></div><p class="say"></p></div>
  <div style="grid-column:1/-1"><h3 class="t">How well it works</h3><p>In the original study, 5 or more had 99% specificity and 90% sensitivity for RCVS. A score of 2 or less had 100% specificity and 85% sensitivity for ruling it out. In a second group of 159 patients with RCVS and 47 with CNS vasculitis, 5 or more had 94% specificity and 86% sensitivity (reference ${ref(1)}). A later study asked a different question. In 55 patients already diagnosed with RCVS, the score predicted narrowed arteries on the angiogram with 94% specificity and 64% sensitivity (reference ${ref(22)}). Those figures do not show how well it separates RCVS from other diseases.</p><p>The score was built to separate RCVS from CNS vasculitis, moyamoya, atherosclerosis and radiation damage. Intracranial dissection and childhood arteriopathy were not in the study, so a score cannot rule them in or out. It does not replace the search for bleeding, venous thrombosis or infection.</p></div></div>`;
  const f=$('form'),up=()=>{for(const[k]of[...G,...Q])picks[k]=f.elements[k].checked;const r=rcvs2(picks),miss=rcvs2Scope(picks);$('.total').classList.toggle('off',!!miss.length);$('output').textContent=miss.length?'–':String(r.score).replace('-','−');$('.total h3').textContent=miss.length?'Cannot be read yet':{high:'RCVS is likely',middle:'Not decisive',low:'RCVS is unlikely'}[r.band];$('.say').textContent=miss.length?({imaging:'The score is only for patients whose angiogram already shows narrowing. Do not use it when the first vascular imaging is normal.',first:'The score was built for newly found narrowing.',age:'The score was built for ages 18 to 55.',aneurysm:'A ruptured aneurysm can also score 5 or more. Rule it out first.'})[miss[0]]:{high:'A score of 5 or more strongly supports RCVS in the appropriate population. Additional invasive angiography may not be necessary in typical cases. Consider follow-up CT or MR angiography within about 12 weeks to document that the arteries reopen, and earlier if symptoms recur or the patient gets worse. Look for a neck dissection too.',middle:'Three findings favor RCVS: repeated thunderclap headaches, blood only over the surface, or a normal brain scan with a clear trigger. Add spinal fluid and wall MRI, then repeat CT or MR angiography.',low:'Look for vasculitis, atherosclerosis, moyamoya and the other causes in this simulator.'}[r.band];$('.pin').hidden=!!miss.length;$('.pin i').style.left=(r.score+2+.0)/12*100+'%'};f.onchange=up;up();
}
function route(){if(location.hash==='#licenses')return;const[p,a,b]=location.hash.slice(1).split('-'),pages={disease,presentation,compare,practice,score},k=pages[p]?p:'disease';const from=main.dataset.page;$$('#tabs a').forEach(x=>x.hash==='#'+k?x.setAttribute('aria-current','page'):x.removeAttribute('aria-current'));pages[k](a,b);const n=$('#tabs'),c=$('#tabs [aria-current]');n.scrollLeft=c.offsetLeft-n.offsetLeft-60;if(from&&(from!==k||k==='compare'))scrollTo(0,0)}
$('#refs').innerHTML=REFS.map(([t,d])=>`<li>${esc(t.replace(/\.$/,''))}. <a href="https://doi.org/${d}">doi:${d}</a></li>`).join('');
function credit([doi,{src,crop,v}]){const n=src.map(s=>s.split(', figure ')[1]);return`<li>Patient images: ${esc(AUTHORS[doi])}, ${n.length>1?'figures':'figure'} ${esc(n.join(', '))} (<a href="https://doi.org/${doi}">article</a>), <a href="https://creativecommons.org/licenses/by/${v}/">CC BY ${v}</a>. Compressed${crop?' and cropped':''} here.</li>`}
{const m={};for(const f of Object.values(FIGS)){const q=m[f.doi]??={src:[],crop:false,v:f.v||'4.0'};q.src.push(f.src);q.crop||=/cropped/.test(f.by)||/\d[A-Z]/.test(f.src.split('figure ')[1])}$('#credits').insertAdjacentHTML('beforeend',Object.entries(m).map(credit).join(''))}
$('#credits').insertAdjacentHTML('beforeend','<li>Typefaces: <a href="../../assets/fonts/figtree-LICENSE.txt">Figtree</a> and <a href="../../assets/fonts/rounded-LICENSE.txt">Rounded M+ 1c</a>, SIL Open Font License 1.1. Changed: Rounded M+ 1c keeps Latin letters only.</li>');
fetch('vessels.json').then(r=>{if(!r.ok)throw 0;return r.json()}).then(j=>{T=build(j);route();addEventListener('hashchange',route)}).catch(e=>{main.innerHTML='<p>The artery model did not load. Reload the page to try again.</p>';if(e)console.error(e)});
