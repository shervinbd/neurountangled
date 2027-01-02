/* Time course, readouts and the patient. Pure functions, tested in tests/logic.test.mjs. */
(function(root){'use strict';
const STOPS=[0,12,24,48,72,96,120,168,240,336];           // hours, evenly spaced on the slider
/* share of the full swelling. The hemisphere peaks on day 4 and settles. The cerebellum grows fast for two days, then stays near a plateau (Wang 2022). */
const SWELL={hemi:[[0,0],[6,.05],[12,.15],[24,.4],[48,.76],[72,.94],[96,1],[120,.98],[168,.86],[240,.55],[336,.3]],
  cbl:[[0,0],[6,.13],[12,.25],[24,.47],[48,.745],[72,.96],[96,1],[168,1],[240,.96],[336,.85]]};
const PACE={fast:2,usual:1,slow:.5},PEAK=96;               // illustrative: the same course, run faster or slower
const DARK=[[0,0],[3,.08],[6,.2],[12,.42],[24,.68],[48,.9],[72,1],[168,1],[240,.9],[336,.7]];
const at=(T,h)=>{if(h<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(h<=T[i][0]){const [a,p]=T[i-1],[b,q]=T[i];return p+(q-p)*(h-a)/(b-a);}return T[T.length-1][1];};
const toHours=v=>{const n=STOPS.length-1,k=Math.min(n-1,Math.floor(v/100*n));return STOPS[k]+(v/100*n-k)*(STOPS[k+1]-STOPS[k]);};
const toSlider=h=>{const n=STOPS.length-1;for(let k=0;k<n;k++)if(h<=STOPS[k+1])return (k+(h-STOPS[k])/(STOPS[k+1]-STOPS[k]))/n*100;return 100;};
const clock=h=>h<48?`${Math.round(h)} h`:`day ${(h/24).toFixed(h%24<1||h%24>23?0:1)}`;
const LEVELS=['Awake','Drowsy','Stuporous','Comatose'];
const BANDS=[3,6,8],CBL=[.385,.405,.425];                 // pineal shift in mm (after Ropper 1986); share of posterior fossa fluid lost (set by hand)
/* values of a run at swelling s (0 to 1) */
function values(run,s){
  const L=run.lv,k=s*L,i=Math.min(L-1,Math.floor(k)),t=k-i,o={};
  for(const key of ['pin','sep','lvL','lvR','cL','cR','pf','inf']){
    const lo=i?run.at[i-1][key]:(key==='pin'||key==='sep'?0:run.base[key]),hi=run.at[i][key];o[key]=lo+(hi-lo)*t;}
  return o;
}
function read(brain,kind,h,pace=1){
  const run=brain.runs[kind],cbl=kind==='cbl',s=at(SWELL[cbl?'cbl':'hemi'],h*pace),v=values(run,s),b=run.base;
  const r={h,s,dark:at(DARK,h),pineal:Math.max(0,-v.pin),septum:Math.max(0,-v.sep),
    infarct:v.inf,added:v.inf-b.inf,left:v.lvL/b.lvL,right:v.lvR/b.lvR,vent:(v.lvL+v.lvR)/(b.lvL+b.lvR),sulci:v.cL/b.cL,
    ratio:(v.cL+v.lvL)/(v.cR+v.lvR),fossa:v.pf/b.pf};
  r.squeeze=1-r.fossa;
  r.level=cbl?Math.max(r.vent<1.2?0:1,CBL.filter(x=>r.squeeze>=x).length):BANDS.filter(x=>r.pineal>=x).length;
  return r;
}
/* the first hour at which a run reaches a waking level, or null: 1 drowsy (the warning), 2 stupor (the crisis) */
function first(brain,kind,pace,level){for(let h=0;h<=336;h+=.5)if(read(brain,kind,h,pace).level>=level)return h;return null;}
const warning=(brain,kind,pace=1)=>first(brain,kind,pace,1),crisis=(brain,kind,pace=1)=>first(brain,kind,pace,2);
/* the patient at an hour. After stupor nobody wakes by themselves here: once the anatomy begins to recede, the patient stays as at the worst point. */
function patient(brain,kind,h,pace=1){
  const w=warning(brain,kind,pace),c=crisis(brain,kind,pace),held=c!==null&&h>PEAK/pace;
  return {warning:w,warned:w!==null&&h>=w,crisis:c,after:c!==null&&h>=c,held,r:read(brain,kind,held?PEAK/pace:h,pace)};
}
/* what the examiner finds. The infarct is always on the patient's left. */
function exam(kind,r){
  const L=r.level,e={level:LEVELS[L]},big=kind==='mca'||kind==='ica';
  if(kind==='cbl'){
    e.lids=[1,.72,.25,0][L];e.gaze=L>=2?-.35:0;e.pupils=L>=2?[.55,.55]:[1,1];e.droop=L>=2?'left':'';
    e.rows=[['Waking',['Awake and talking. Dizzy, with headache and vomiting.','Falls asleep during the exam, wakes to voice.','Opens the eyes only to repeated, strong stimulation.','No eye opening, even to pain.'][L]],
      ['Eyes',['Nystagmus. Full movements.','Nystagmus. Looking to the left is now slower.','Cannot look to the left: the pons is being pressed.','Neither eye crosses to the left.'][L]],
      ['Pupils',['Equal, reactive.','Equal, reactive.','Small, still reactive.','Small, barely reactive.'][L]],
      ['Corneal reflex',['Present on both sides.','Weaker on the left.','Absent on the left.','Absent on both sides.'][L]],
      ['Limbs',['Clumsy left arm and leg, no weakness.','Clumsy left arm and leg.','Moves all limbs to pain.','No purposeful response to pain.'][L]],
      ['Soles',L<2?'Toes go down.':'Toes go up on both sides.']];
  }else{
    e.lids=[1,.72,.25,0][L];e.gaze=kind==='part'?.35:.85;e.droop='right';
    e.pupils=L<2?[1,1]:L===2?[1,1.25]:r.pineal>11?[1.75,1.9]:[1,1.85];
    e.rows=[['Waking',['Awake.','Falls asleep during the exam, wakes to voice.','Opens the eyes only to repeated, strong stimulation.','No eye opening, even to pain.'][L]],
      ['Speech',L>=2?'None. The aphasia no longer explains this.':big?'No words, follows no commands. This is aphasia: judge waking by the eyes, not by the answers.':'Few, effortful words. Follows simple commands.'],
      ['Eyes',kind==='part'?'Drift to the left, but cross to the right.':L>=3?'Rest to the left.':'Turned to the left, toward the infarct.'],
      ['Pupils',L<2?'Equal, reactive.':L===2?'Left slightly larger, still reactive.':r.pineal>11?'Both large and fixed.':'Left large and fixed.'],
      ['Limbs',L>=3?'Right side does not move. The left hand no longer pushes the examiner away.':big?(kind==='ica'?'Right face, arm and leg paralyzed.':'Right face and arm paralyzed, leg weak.'):'Right face and arm weak.'],
      ['Breathing',['Regular.','Regular.','Waxes and wanes.','Irregular.'][L]]];
  }
  /* the picture that shows this: same signs, same file */
  e.face=`${kind==='cbl'?'cbl':kind==='part'?'part':'mca'}-${L}${e.pupils[0]>1.5?'-both':''}`;
  return e;
}
/* the picture for an exam: the shrunken brain belongs to an older person */
const portrait=(e,brain)=>e.face+(brain==='old'?'-old':'');
/* the published EDEMA score (Ong 2017) */
function edema(o){return (o.cistern?3:0)+(o.glucose?2:0)+(o.none?1:0)+(o.first?1:0)+[0,1,2,4,7][o.shift||0];}
/* distance of a point from the line between two others, in the units given */
function offLine(a,b,p){return Math.abs((b[0]-a[0])*(a[1]-p[1])-(a[0]-p[0])*(b[1]-a[1]))/Math.hypot(b[0]-a[0],b[1]-a[1]);}
/* pressure against added volume, a schematic curve: flat while fluid can leave, then steep */
function pressure(vol,room){return Math.min(90,10+Math.max(0,vol)*2/room+10*(Math.pow(10,Math.max(0,vol-room)/32)-1));}
root.Logic={STOPS,SWELL,PACE,PEAK,BANDS,CBL,DARK,LEVELS,at,toHours,toSlider,clock,values,read,warning,crisis,patient,exam,portrait,edema,offLine,pressure};
})(typeof window==='undefined'?globalThis:window);
