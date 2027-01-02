import test from'node:test';import assert from'node:assert/strict';import fs from'fs';
import{rope,pascal,CLOSURE,STOPS,CAUSES,drugs}from'../logic.js';
test('RoPE runs from 0 to 10',()=>{
 assert.equal(rope({age:25,cortical:true}),10);assert.equal(rope({age:75,htn:1,dm:1,prior:1,smoker:1}),0);
 assert.equal(rope({age:45,cortical:true}),8);assert.equal(rope({age:69}),5)});
test('PASCAL',()=>{assert.equal(pascal(7,true),'probable');assert.equal(pascal(7,false),'possible');assert.equal(pascal(6,true),'possible');assert.equal(pascal(6,false),'unlikely');assert.equal(CLOSURE.probable.hr,.1)});
const at=(l,n)=>drugs(STOPS.find(s=>s.label===l)).find(d=>d[0]===n)[1];
test('pregnancy drugs change at the right week',()=>{
 assert.equal(STOPS.length,44);assert.equal(at('Week 5','Warfarin'),'no');assert.equal(at('Week 6','Warfarin'),'no');assert.equal(at('Week 12','Warfarin'),'no');assert.equal(at('Week 13','Warfarin'),'no');assert.equal(at('Week 14','Warfarin'),'care');assert.equal(at('Week 36','Warfarin'),'no');assert.equal(at('Week 4 after birth','Warfarin'),'ok');
 for(const s of STOPS){assert.equal(drugs(s)[0][1],'ok');if(s.post==null){assert.equal(drugs(s).find(d=>d[0]==='DOACs')[1],'no');assert.equal(drugs(s).find(d=>d[0]==='ACE inhibitor or ARB')[1],'no')}for(const d of drugs(s))assert.ok(d[2].length>10)}});
const why=(l,n)=>drugs(STOPS.find(s=>s.label===l)).find(d=>d[0]===n);
test('rules from the full 2026 texts',()=>{
 for(const l of['Week 10','Week 38','First 48 hours after birth','Day 3 to 7 after birth','Week 2 after birth','Week 6 after birth'])assert.equal(at(l,'Clot-dissolving drug'),'care',l);
 assert.match(why('First 48 hours after birth','Heparin or LMWH')[2],/obstetrics and anesthesia/);assert.equal(at('Day 3 to 7 after birth','Heparin or LMWH'),'ok');assert.equal(at('Week 8 after birth','Clot-dissolving drug'),'ok');assert.match(why('Day 3 to 7 after birth','Clot-dissolving drug')[2],/10 days/);assert.doesNotMatch(why('Week 2 after birth','Clot-dissolving drug')[2],/cesarean/);
 assert.equal(at('Week 20','Gadolinium'),'care');assert.match(why('Week 38','Heparin or LMWH')[2],/24 hours after full-dose/);
 for(const s of STOPS)for(const d of drugs(s))assert.doesNotMatch(d[2],/[Ss]hield|undefined/)});
test('points from the December 2026 review',async()=>{
 const{CASES,ROWS,TOPICS}=await import('../data.js'),{SCENES}=await import('../scenes.js');
 for(const l of['First 48 hours after birth','Week 12 after birth'])assert.match(why(l,'DOACs')[2],/Avoid apixaban/);
 for(const s of STOPS)assert.match(drugs(s).find(d=>d[0].startsWith('Labetalol'))[2],/160 systolic or 110 diastolic, either one/);
 for(const map of[127,135,150])for(const pre of[true,false]){const c=SCENES.auto.caption(0,{map,pre});assert.match(c,/emergency/,c)}
 for(const c of CASES)assert.ok(c.now?.length>40,c.id);
 assert.match(CASES.find(c=>c.id==='nine-weeks').steps[1].opts.find(o=>o[2])[0],/last well/);
 assert.match(why('Week 10','Warfarin')[2],/mechanical valve/);assert.match(CASES.find(c=>c.id==='breathless').steps[1].opts.find(o=>o[2])[0],/last well, bleeding/);
 assert.doesNotMatch(JSON.stringify([ROWS,TOPICS,CASES]),/160\/110/)});
test('points from the third review',async()=>{
 const{CALLS,REFS,ROWS}=await import('../data.js');
 for(const s of STOPS)assert.match(drugs(s)[0][2],/blocked large artery/);
 assert.equal(CALLS.length,5);for(const c of CALLS){assert.ok(c.q&&c.a);for(const r of c.r)assert.ok(REFS[r],r)}
 assert.doesNotMatch(JSON.stringify(ROWS),/No warfarin/)});
test('cause levels are 0 to 3 and each cause peaks somewhere',()=>{for(const[n,f]of CAUSES){const v=STOPS.map(f);assert.ok(v.every(x=>[0,1,2,3].includes(x)),n);assert.equal(Math.max(...v),3,n)}assert.equal(CAUSES[0][1]({week:19}),0)});
test('content: every citation, figure and answer key is valid',async()=>{const{REFS,TOPICS,ROWS,WHO,CASES}=await import('../data.js'),{SCENES}=await import('../scenes.js');
 for(const[k,[t,d]]of Object.entries(REFS)){assert.match(d,/^(10\.\d{4,}\/|https:\/\/www\.(nice\.org\.uk|fda\.gov)\/)/,k);assert.match(t,/20\d\d/,k)}
 for(const l of Object.values(TOPICS))for(const T of l){for(const r of T.refs||[])assert.ok(REFS[r],r);if(T.facts)assert.ok(SCENES[T.id],T.id)}
 for(const[h,,d]of ROWS)for(const k of Object.keys(d))assert.ok(WHO.some(w=>w[0]===k),h);
 for(const c of CASES){assert.ok(REFS[c.src]);const f=c.endfig?(Array.isArray(c.endfig[0])?c.endfig:[c.endfig]):[];for(const s of c.steps){assert.equal(s.opts.filter(o=>o[2]).length,1,s.ask);f.push(...(s.fig||[]))}for(const[n]of f)assert.ok(fs.existsSync(new URL(`../figs/${n}.webp`,import.meta.url)),n)}});
test('scene captions exist at every moment',async()=>{const{SCENES}=await import('../scenes.js');for(const s of Object.values(SCENES))for(let t=0;t<=1;t+=.05)for(const on of[false,true])assert.ok(s.caption(t,{on,map:120,pre:true}).length>20)});
test('nothing about childhood stroke is left, and every reference is used',async()=>{const d=await import('../data.js'),read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),all=['data.js','app.js','logic.js','scenes.js','index.html'].map(read).join('\n');
 assert.doesNotMatch(all,/pediatric|PedNIHSS|toddler|newborn|neonat|sickle|childhood|#children|class 2b/i);assert.deepEqual(Object.keys(d.TOPICS),['young','pregnancy']);
 const body=all.slice(all.indexOf('/* ---- side by side'));for(const k of Object.keys(d.REFS))assert.match(body,new RegExp(`['"]${k}['"]|[{,]${k}:`),k);
 const used=new Set(JSON.stringify(d.CASES).match(/"[a-z]+-[a-z0-9]+"/g)?.map(x=>x.slice(1,-1)));for(const f of fs.readdirSync(new URL('../figs',import.meta.url)))assert.ok(used.has(f.slice(0,-5)),f)});
test('one heartbeat: smooth, and the inflow and outflow valves are never open together',async()=>{const{beat}=await import('../heart3d.js');let q=beat(-.002),top=0;for(let p=0;p<=1;p+=.002){const b=beat(p);for(const k in b){assert.ok(b[k]>=-.01&&b[k]<=1.01,k+p);assert.ok(Math.abs(b[k]-q[k])<.12,`${k} jumps at ${p.toFixed(3)}`)}assert.ok(Math.min(b.av,b.sl)<.05,'valves '+p);top=Math.max(top,b.sq);q=b}assert.ok(top>.95)});
test('review 26 December: low-dose warfarin is never called safe, a cesarean is weighed and not a flat no',async()=>{const{VALVE,CALLS,TOPICS,ROWS}=await import('../data.js'),all=JSON.stringify([CALLS,TOPICS,ROWS,STOPS.map(drugs)]);
 assert.doesNotMatch(all,/risk to the baby was similar/);assert.match(all,/babies are still lost or harmed/);assert.match(all,/not an automatic no/);assert.match(all,/If seizures go on/);
 assert.equal(VALVE[2][2].slice(0,4),'92.0');assert.equal(VALVE[3][3].slice(0,3),'2.3')});
test('seizure drugs: eclampsia kept apart, valproate never a backup',async()=>{const{SEIZURES,REFS,CASES}=await import('../data.js');
 assert.equal(SEIZURES.length,6);assert.match(SEIZURES[0][1],/^Magnesium/);assert.match(SEIZURES[2][1],/benzodiazepine/);assert.match(SEIZURES[5][1],/^No preventive/);
 for(const s of STOPS)assert.equal(drugs(s).find(d=>d[0]==='Valproate')[1],s.post==null?'no':'care');
 assert.doesNotMatch(JSON.stringify(CASES),/This team used valproate/);assert.ok(REFS.status&&REFS.ich)});
