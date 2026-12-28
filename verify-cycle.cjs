const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const elements={},db=new Map();
const env=vm.createContext({document:{body:{dataset:{}},addEventListener(){},documentElement:{dataset:{}},querySelector:()=>({}),querySelectorAll:()=>[],getElementById:id=>elements[id]??={querySelector:()=>id==="app"?null:{replaceChildren(){}}}},Event,window:{scrollY:0,dispatchEvent(){},addEventListener(){}},scrollTo(){},localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},setInterval(){},navigator:{},crypto:require('node:crypto').webcrypto,confirm:()=>true,prompt:()=>'',alert(){},URL,URLSearchParams,location:{search:""},MutationObserver:class{observe(){}},setTimeout(){},clearTimeout(){}});
const run=s=>vm.runInContext(s,env);
for(const m of fs.readFileSync('index.html','utf8').matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g))run(m[1]?fs.readFileSync(m[1],'utf8'):m[2]);
for(const tab of ['today','day','week','calendar','tasks','review','more','habits','music','focus','settings','strategy','management']){env.go(tab);assert.ok(elements.app.innerHTML.length>100)}
assert.ok(env.strategyView().includes('受験ロードマップ'));
run("localStorage.setItem('life-os-roadmap-v1',JSON.stringify({REG:'2027-06-01'}));delete state.settings.examDates;migrateStrategy(state)");
assert.equal(run('state.settings.examDates.REG'),'2027-06-01');
run("localStorage.setItem('life-os-roadmap-v1',JSON.stringify({REG:'2027-05-01'}));migrateStrategy(state)");
assert.equal(run('state.settings.examDates.REG'),'2027-06-01');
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

// A fixed daily bookkeeping occurrence must move even when the report already exists.
run(`const NativeDate=Date;Date=class extends NativeDate{constructor(...args){super(...(args.length?args:['2026-12-14T10:57:00']))} static now(){return new Date().getTime()}};selected='2026-12-14';state.days[selected]={type:'office'};state.missedTimes=[{date:selected,start:'06:00',end:'09:30',resume:selected+' 10:57',study:60,summary:'旧記録',earlierSlots:[]}];weekCache.clear();`);
assert.ok(env.missedPanel('2026-12-14').includes('残っている予定を再調整'));
env.registerMissed(0);
assert.equal(run('state.missedTimes.length'),1);
assert.equal(run("dayItems(selected).find(e=>e.category==='簿記論').start"),'20:30');
assert.equal(run("dayItems(selected).find(e=>e.category==='仕事').start"),'09:00');
env.undoRecovery();
assert.equal(run("dayItems(selected).find(e=>e.category==='簿記論').start"),'07:00');
assert.equal(run('state.missedTimes[0].summary'),'旧記録');
run("state.missedTimes=[];weekCache.clear();$('missStart').value='06:00';$('missEnd').value='09:30';$('missReason').value='睡眠・移動'");
env.registerMissed();
assert.equal(run("dayItems(selected).find(e=>e.category==='簿記論').end"),'20:50');

// Regression: auto-repair a stored record once, keep work and undo.
run("state.missedTimes=[{date:selected,start:'06:00',end:'09:30',resume:selected+' 10:57',study:60,summary:'旧記録',earlierSlots:[]}];state.agendaEdits={};delete state.settings.recoveryRepairV23;weekCache.clear()");
env.repairPendingRecovery();
assert.equal(run("dayItems(selected).find(e=>e.category==='簿記論').start"),'20:30');
assert.equal(run("dayItems(selected).find(e=>e.category==='仕事').start"),'09:00');
assert.ok(env.timetable('2026-12-14',[]).includes('未実行時間 06:00–09:30'));
assert.ok(!env.timetable('2026-12-14',[]).includes('data-category="振替元"'));
env.undoRecovery();env.repairPendingRecovery();
assert.equal(run("dayItems(selected).find(e=>e.category==='簿記論').start"),'07:00');
assert.ok(env.recoveryNotice('2026-12-14').includes('残っている予定を再調整'));
console.log('PASS: legacy recovery, protected work, separate marker, undo');
run("const oldBooking=dayItems(selected).find(e=>e.category==='簿記論');state.agendaEdits[oldBooking.id]={...oldBooking,custom:true,start:'18:00',end:'18:20',status:'予定'};state.missedTimes[0].summary=oldBooking.name+' → '+selected+' 18:00〜18:20';weekCache.clear()");
env.repairOfficeRecoveryV24();
assert.equal(run("dayItems(selected).find(e=>e.category==='簿記論').start"),'20:30');
assert.ok(run("dayItems(selected).some(e=>e.category==='移動'&&e.start==='18:00'&&e.end==='19:00')"));
assert.ok(run("dayItems(selected).some(e=>e.category==='食事'&&e.start==='19:30'&&e.end==='20:30'&&e.name.includes('入浴'))"));
assert.ok(run("weekly(selected).slots.filter(s=>s.date===selected).every(s=>s.end<=1080||s.start>=1250)"));
console.log('PASS: v23 office recovery migration and protected evening');
run("state.days[selected]={type:'office'};weekCache.clear()");
assert.equal(run("dayItems(selected).find(e=>e.category==='有酸素運動').end"),'19:30');
assert.equal(run("dayItems(selected).find(e=>e.name.includes('入浴')).start"),'19:30');
assert.ok(run("releasedTimes(selected).some(r=>r.start==='21:00'&&r.end==='22:30')"));
assert.ok(run("weekly(selected).slots.some(s=>s.date===selected&&s.start===1290&&s.end===1340&&s.kind==='available')"));
assert.ok(run("dayItems(selected).some(e=>e.nightly&&e.start==='22:30'&&e.end==='23:00')"));
run("state.days[selected].type='remote';weekCache.clear()");
assert.equal(run("dayItems(selected).find(e=>e.category==='有酸素運動').end"),'18:30');
assert.equal(run("mins(dayItems(shift(selected,1)).find(e=>e.category==='筋トレ').end)-mins(dayItems(shift(selected,1)).find(e=>e.category==='筋トレ').start)"),60);
console.log('PASS: cardio duration, strength and evening routine, automatic released time');
(async()=>{const before=run('JSON.stringify(state)');await env.restore({files:[{text:async()=>'{bad'}]});assert.equal(run('JSON.stringify(state)'),before);await env.restore({files:[{text:async()=>before}]});assert.equal(db.get('study-os-local-v1-before-restore'),before);assert.equal(run("state.logs.find(l=>l.taskId==='test').minutes"),5);console.log('PASS: screens, timer, library, planner, exports, period, backup and restore')})().catch(e=>{console.error(e);process.exitCode=1});

// Run the dated rollover fixtures under the existing regression workflow.
require('./tests/replan.test.cjs');
