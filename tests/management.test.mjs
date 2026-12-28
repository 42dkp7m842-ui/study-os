import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {webcrypto} from 'node:crypto';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const elements={},storage=new Map();
const context=vm.createContext({
 document:{body:{dataset:{}},documentElement:{dataset:{}},addEventListener(){},querySelector:()=>({}),querySelectorAll:()=>[],getElementById:id=>elements[id]??={querySelector:()=>id==="app"?null:{replaceChildren(){}}}},
 window:{scrollY:0,dispatchEvent(){},addEventListener(){}},scrollTo(){},Event,structuredClone,
 localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
 setInterval(){},navigator:{},crypto:webcrypto,confirm:()=>true,prompt:()=>'',alert(){},URL,URLSearchParams,location:{search:""},MutationObserver:class{observe(){}},setTimeout(){},clearTimeout(){}
});
const run=s=>vm.runInContext(s,context);
for(const m of read('index.html').matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g))run(m[1]?read(m[1]):m[2]);
test('old record, weekly accounting, approval, restore',async()=>{
 const old=run("JSON.stringify(state)");
 run("checkBackup(state);Board.open('2026-12-26');Board.setDay('mode',2)");
 assert.equal(run("Board.booking('2026-12-25')[0].start"),'22:15');
 assert.match(run("Board.booking('2026-12-26')[0].name"),/月次・四半期・年度/);
 run("state.management.weeks['2026-12-21']={meetingTime:'10:00',initial:500,revised:400,plan:'plan',nextBudget:700};state.logs.push({date:'2026-12-21',minutes:25,subject:'FAR'});weekCache.clear();Board.approve()");
 assert.equal(run("state.management.weeks['2026-12-28'].initial"),700);
 assert.equal(run("Board.stats('2026-12-21').actual"),25);
 assert.ok(run("planSlots('2026-12-26').filter(s=>s.date==='2026-12-26').every(s=>s.end<='10:00'||s.start>='11:00')"));
 const latest=storage.get('study-os-local-v1');
 const restore=text=>context.restore({files:[{text:async()=>text}]});
 await restore(old);
 assert.equal(run('state.management'),undefined);
 await restore(latest);
 assert.equal(run("state.management.weeks['2026-12-28'].instruction"),'plan');
 assert.throws(()=>run("Board.validate({weeks:{'2026-12-21':{meetingTime:'24:15'}},days:{}})"));
});
test('PWA identity and installed assets',()=>{
 const manifest=JSON.parse(read('manifest.webmanifest'));
 assert.equal(manifest.start_url,'./index.html');
 assert.equal(manifest.scope,'./');
 assert.equal(manifest.id,undefined);
 for(const n of [180,192,512])assert.ok(read('sw.js').includes('management-'+n+'.png'));
});
test('v49 goals, modes, minutes, forecasts and past approvals stay readable',()=>{
 run(`state.management={policy:{sop:'SOP'},days:{'2026-12-25':{mode:'縮小稼働',phone:true}},weeks:{'2026-12-21':{meetingTime:'11:30',kpi:'old KPI',initial:1200,remaining:15,minutes:'old notes',approvals:[{report:'old report',date:'2026-12-26'}]}}};checkBackup(state);Board.open('2026-12-26')`);
 assert.equal(run("Board.booking('2026-12-26')[0].start"),'11:30');
 assert.equal(run("Board.stats('2026-12-21').forecast"),40);
 for(const v of ['old notes','old report','old KPI','SOP'])assert.ok(elements.app.innerHTML.includes(v));
});
test('nightly review is 30 minutes every day and respects meetings, sleep and custom events',()=>{
 run("state=seed();weekCache.clear()");
 for(const d of run("weekDays('2026-12-14')")){
  const rows=run("dayItems('"+d+"')");
  const [n]=rows.filter(e=>e.nightly);
  assert.equal(rows.filter(e=>e.nightly).length,1);
  assert.equal(run("mins('"+n.end+"')-mins('"+n.start+"')"),30);
  assert.ok(rows.filter(e=>!e.nightly&&!['FAR','学習予備'].includes(e.category)).every(e=>e.start>=n.end||e.end<=n.start));
  assert.ok(run("planSlots('"+d+"').filter(s=>s.date==='"+d+"').every(s=>s.start>='"+n.end+"'||s.end<='"+n.start+"')"));
 }
 assert.equal(run("dayItems('2026-12-18').find(e=>e.nightly).start"),'22:30');
 assert.equal(run("dayItems('2026-12-20').find(e=>e.nightly).start"),'22:30');
 run("state.events.push({date:'2026-12-20',id:'custom',name:'call',start:'22:30',end:'23:00'})");
 assert.equal(run("dayItems('2026-12-20').find(e=>e.nightly).start"),'22:00');
 assert.ok(!run("dayItems('2026-12-11').some(e=>e.nightly)"));
});
