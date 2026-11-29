const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const elements={},db=new Map();
const env=vm.createContext({document:{documentElement:{dataset:{}},querySelector:()=>({}),getElementById:id=>elements[id]??={}},window:{scrollY:0},scrollTo(){},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},setInterval(){},navigator:{},crypto:require('node:crypto').webcrypto,confirm:()=>true,prompt:()=>'',alert(){},URL});
const run=s=>vm.runInContext(s,env);
for(const m of fs.readFileSync('index.html','utf8').matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g))run(m[1]?fs.readFileSync(m[1],'utf8'):m[2]);
for(const tab of ['today','day','week','calendar','tasks','review','more','habits','music','focus','settings']){env.go(tab);assert.ok(elements.app.innerHTML.length>100)}
assert.equal((elements.tabs.innerHTML.match(/<button/g)||[]).length,5);
assert.equal((env.musicView().match(/class="music-track"/g)||[]).length,8);
run("state.timer={started:Date.now()-6*MIN,pausedMs:MIN,subject:'FAR',taskId:'test',date:today()};pauseFocus()");assert.ok(run('state.timer.pausedAt'));run('pauseFocus();stopTimer();stopTimer()');assert.equal(run("state.logs.filter(l=>l.taskId==='test').length"),1);assert.equal(run("state.logs.find(l=>l.taskId==='test').minutes"),5);
for(const n of [1,7,31]){const parts=run("structuredMessages(Array.from({length:"+n+"},(_,i)=>shift(selected,i)),planSlots(selected))");assert.ok(parts.every(p=>p.entry.length<=2000))}
run("selected='2026-12-01';const exerciseItem=dayItems(selected).find(e=>e.category==='筋トレ');agendaWrite(()=>state.agendaEdits[exerciseItem.id]={...exerciseItem,deleted:true})");assert.ok(!env.dayItems('2026-12-01').some(e=>e.category==='筋トレ'));env.agendaUndo();assert.ok(env.dayItems('2026-12-01').some(e=>e.category==='筋トレ'));
run("period='month'");assert.equal(env.reportRange().end,'2026-12-31');

const d='2026-12-01';const original=env.dayItems(d).find(e=>e.category==='筋トレ');
run("state.agendaEdits??={};state.agendaEdits["+JSON.stringify(original.id)+"]={..."+JSON.stringify(original)+",date:'2026-12-03',status:'実施済',actual:40,custom:true};selected='2026-12-03'");
assert.ok(!env.dayItems(d).some(e=>e.id===original.id));assert.equal(env.exerciseStats(['2026-12-03']).minutes,40);
assert.ok(env.habitChecks().includes('selected>達成'));assert.ok(env.weekly(d).sunUsed<=180);
assert.equal(env.dayItems('2026-12-08').filter(e=>e.category==='筋トレ').length,1);
assert.ok(!env.dayItems('2026-12-06').some(e=>e.category==='筋トレ'));
for(const date of run('weekDays')(d)){assert.ok(env.dayItems(date).filter(e=>e.category==='睡眠').reduce((v,e)=>v+run('mins')(e.end)-run('mins')(e.start),0)>=420)}
console.log('PASS: move and origin suppression, next-week recurrence, exercise auto-status, reserve cap, sleep duration');

// Off days still allow intentional entries and protect sleep and exercise.
run("state.days['2026-12-08']={type:'off',availableTimes:[{start:'10:00',end:'11:00'}]};state.days['2026-12-13']={type:'off'};weekCache.clear()");
for(const date of ['2026-12-08','2026-12-13']){
  assert.ok(!env.dayItems(date).some(e=>['FAR','簿記論','学習予備'].includes(e.category)));
  assert.ok(!env.planSlots(date).some(s=>s.date===date));
}
assert.ok(env.dayItems('2026-12-08').some(e=>e.category==='筋トレ'));
assert.equal(env.weekly('2026-12-13').sunUsed,0);
run("state.events.push({id:'intentional',date:'2026-12-08',start:'12:00',end:'12:20',category:'簿記論',name:'自分で追加した学習'})");
assert.ok(env.dayItems('2026-12-08').some(e=>e.id==='event/intentional'));
assert.ok(!env.structuredMessages(['2026-12-08'],env.planSlots('2026-12-08')).some(p=>p.entry.includes('個別問題 2問')));
run("state.days['2026-12-08'].type='remote';weekCache.clear()");
assert.ok(env.dayItems('2026-12-08').some(e=>e.category==='簿記論'));

(async()=>{const before=run('JSON.stringify(state)');await env.restore({files:[{text:async()=>'{bad'}]});assert.equal(run('JSON.stringify(state)'),before);await env.restore({files:[{text:async()=>before}]});assert.equal(db.get('study-os-local-v1-before-restore'),before);assert.equal(run("state.logs.find(l=>l.taskId==='test').minutes"),5);console.log('PASS: screens, timer, library, planner, exports, period, backup and restore')})().catch(e=>{console.error(e);process.exitCode=1});