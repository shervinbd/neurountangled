/* Treatment tab: results of the decompressive surgery trials. Every count is a published one, in people.
   n: randomized with a known result. mrs: how many had each Rankin score, from 0-2 to 6 (death), at 12 months. */
(function(root){'use strict';
const T={
under:{name:'60 or younger',src:'DECIMAL, DESTINY and part of HAMLET, pooled: 93 people aged 18 to 60, treated within 48 hours',ref:26,surgery:[7,15,16,2,11],medical:[1,8,1,2,30],
  diff:{alive:[50,33,67],four:[51,34,69],three:[23,5,41]}},
over:{name:'Over 60',src:'DESTINY II: people aged 61 to 82, treated within 48 hours. 109 of the 112 had a known result at one year',ref:30,surgery:[0,3,15,9,20],medical:[0,3,7,5,47]}};
const SCORES=[['0 to 2','No more than slight disability. Looks after their own affairs without help.'],['3','Needs some help, but walks without another person.'],['4','Cannot walk or care for their body without help.'],['5','Bedridden, needs constant care.'],['6','Died.']];
/* which scores count as a good result */
const GOOD={alive:['Survived',4],four:['Rankin 0 to 4',3],three:['Rankin 0 to 3',2]};
const sum=a=>a.reduce((s,x)=>s+x,0),pct=(x,n)=>Math.round(x/n*100);
const share=(a,good,living)=>{const k=sum(a.slice(0,GOOD[good][1])),n=sum(living?a.slice(0,4):a);return {k,n,p:pct(k,n)};};
const Treat={T,SCORES,GOOD,share,sum,pct};
if(typeof module!=='undefined')module.exports=Treat;
if(typeof document==='undefined'){root.Treat=Treat;return;}
const $=s=>document.querySelector(s),S={age:'under',good:'alive',who:'all'},ref=n=>`<a href="#refs">[${n}]</a>`;
const seg=(id,opts,key)=>{$(id).innerHTML=opts.map(([v,t])=>`<button type="button" value="${v}" aria-pressed="${S[key]===v}">${t}</button>`).join('');
  if(!$(id).dataset.on){$(id).dataset.on=1;$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;S[key]=b.value;draw();$(`${id} [value="${b.value}"]`).focus();});}};
function draw(){
  const t=T[S.age],living=S.who==='living';
  seg('#tage',Object.entries(T).map(([k,v])=>[k,v.name]),'age');seg('#twho',[['all','Everyone'],['living','Survivors only']],'who');
  seg('#tgood',Object.entries(GOOD).filter(([k])=>!living||k!=='alive').map(([k,v])=>[k,v[0]]),'good');
  const bar=(name,a)=>{const b=living?a.slice(0,4):a,n=sum(b),g=share(a,S.good,living);
    return `<div class="tb"><p><b>${name}</b> <span>${n} people</span></p><div class="stackbar" role="img" aria-label="${name}: ${b.map((x,i)=>`Rankin ${SCORES[i][0]}, ${x} people`).join('; ')}">${b.map((x,i)=>x?`<i class="m${i}${i<GOOD[S.good][1]?'':' off'}" style="flex:${x}">${x/n>=.06?pct(x,n)+'%':''}</i>`:'').join('')}</div><p class="tg"><b>${g.p}%</b> ${S.good==='alive'?'survived':'had a Rankin score of '+GOOD[S.good][0].slice(7)}<span> (${g.k} of ${n})</span></p></div>`;};
  $('#tbars').innerHTML=bar('With surgery',t.surgery)+bar('Without surgery',t.medical);
  $('#tkey').innerHTML=SCORES.slice(0,living?4:5).map(([s,d],i)=>`<li><i class="m${i}"></i><span><b>${i===4?'Died':'Rankin '+s}</b>${i===4?'':': '+d}</span></li>`).join('');
  const a=share(t.surgery,S.good,living),b=share(t.medical,S.good,living),d=t.diff?.[S.good];let m;
  if(living)m=(S.good==='three'?'By this measure, survivors look worse after surgery. Surgery keeps alive people who would have died, and many of them live with disability. ':S.age==='under'?'Most survivors reach this level in both groups. This view hides the people who died. ':'Survivors look the same in both groups. This view hides that more people survived with surgery. ')+'To judge the operation, compare everyone.';
  else if(d)m={alive:`About ${d[0]} more in every 100 were alive at one year.`,four:`About ${d[0]} more in every 100. This was the main result of the pooled analysis.`,three:`About ${d[0]} more in every 100. The gain is smaller when a good result means walking without another person.`}[S.good]+` 95% confidence interval ${d[1]} to ${d[2]}.`;
  else m={alive:'Many more people survived. Most of them needed help to walk and to care for their body.',four:'More people lived without the most severe disability. The main result of the trial was this one at 6 months: 38% with surgery and 18% without, odds ratio 2.91, 95% confidence interval 1.06 to 7.49.',three:`Almost no difference: ${a.k} people with surgery and ${b.k} without. Nobody had a score of 0 to 2.`}[S.good];
  $('#tsay').textContent=m;$('#tsrc').innerHTML=`${t.src} ${ref(t.ref)}. Bars show the Rankin score one year after the stroke. Percentages are rounded${S.age==='under'?', and the pooled differences can be a point away from them':''}.`;
  $('#ttable').innerHTML=SCORES.map(([s],i)=>`<tr><td data-l="Rankin score">${i===4?'Died':s}</td><td data-l="With surgery">${t.surgery[i]} of ${sum(t.surgery)} (${pct(t.surgery[i],sum(t.surgery))}%)</td><td data-l="Without">${t.medical[i]} of ${sum(t.medical)} (${pct(t.medical[i],sum(t.medical))}%)</td></tr>`).join('');
}
$('#twho').addEventListener('click',e=>{if(e.target.closest('[value=living]')&&S.good==='alive')S.good='four';},true);
draw();
})(typeof window==='undefined'?globalThis:window);
