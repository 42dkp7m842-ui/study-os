'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const html=read('index.html');
function boot(when='2026-12-28T10:30:00'){
 const db=new Map(),elements={};
 const env=vm.createContext({
  document:{body:{dataset:{}},documentElement:{dataset:{}},addEventListener(){},querySelector:()=>({}),querySelectorAll:()=>[],
   getElementById:id=>elements[id]??={querySelector:()=>id==='app'?null:{replaceChildren(){}}}},
  window:{scrollY:0,scrollTo(){},dispatchEvent(){},addEventListener(){}},scrollTo(){},Event,structuredClone,
  localStorage:{getItem:k=>db.get(k)||null,setItem:(k,v)=>db.set(k,v)},
  setInterval(){},setTimeout(){},clearTimeout(){},navigator:{},crypto:require('node:crypto').webcrypto,
  confirm:()=>true,prompt:()=>'5',alert(){},URL,URLSearchParams,location:{search:''},MutationObserver:class{observe(){}},
  when,Date:class extends Date{constructor(...args){super(...(args.length?args:[env.when]))}static now(){return new Date(env.when).getTime()}}
 });
 const run=s=>vm.runInContext(s,env);
 for(const m of html.matchAll(/<script(?: src="([^"?]+)[^"]*")?>([\s\S]*?)<\/script>/g))run(m[1]?read(m[1]):m[2]);
 assert.match(elements.app.innerHTML,/未完了から今日に割り当て/);
 run(`const rows=()=>planSlots(today()).filter(r=>r.date===today());
 const record=(row,value)=>saveTimetableStatus({dataset:{date:row.date,item:row.materialItem||'',task:row.id,key:lessonStatusKey(row.date,row),start:row.start,end:row.end,subject:row.subject,title:row.title},value});
 const log=(date,minutes,title='MCQ｜Basic Concepts',taskId='mcq-0')=>state.logs.push({taskId,date,title,minutes,subject:'FAR',id:uid()});
 const step=()=>studyProgressMap(today()).get('mcq-0');
 const refresh=(at)=>{when=at;selected=today();weekCache.clear();render()};
 const reset=()=>{state=migrateStrategy(migratePlan(seed()));weekCache.clear()};
 const candidate=id=>Replan.snapshot().list.find(r=>r.id===id);
 const pick=(id,kind,n)=>{const data=Replan.snapshot(),x=data.list.find(r=>r.id===id),w=Replan.windows(data,x).find(r=>r.type===kind&&r.max>=n);return w&&Replan.assign(data.day,x,w,w.a,n)};`);
 return run;
}
test('No review from an unrecorded plan, partial study, stale due or cached review',()=>{
 const r=boot('2027-01-05T05:30:00');
 r(`reset();log('2026-12-05',10);state.tasks.find(t=>t.id==='mcq-0').due='2026-12-08';
 state.rolloverPlans={[today()]:{signature:rolloverSignature(today()),rows:[{id:'mcq-0',title:'3日後復習｜Basic Concepts',subject:'FAR',date:today(),kind:'required',start:'06:00',end:'06:20'}]}};
 render()`);
 assert.equal(r("step().left"),110);
 assert.equal(r("step().next"),undefined);
 assert.equal(r("['2027-01-05','2027-01-21','2027-02-01'].flatMap(planSlots).filter(s=>s.date>=today()&&rolloverReviewKey(s.title)).length"),0);
 assert.ok(r("rows().length>0"));
 r(`log('2027-01-04',110);log('2026-12-20',30,'7日後復習｜Basic Concepts');log('2026-12-28',75,'講義8','lecture-0-8')`);
 assert.equal(r("step().next.due"),'2027-01-05');
 assert.equal(r("step().next.left"),15);
 assert.equal(r("studyProgressMap(today()).get('lecture-0-8').next"),undefined);
});
test('Each stage waits for the previous completion. A late review shifts all later dates',()=>{
 const r=boot('2027-01-05T22:59:00');
 r(`reset();log('2026-12-14',120);log('2026-12-18',20,'3日後復習｜MCQ');log('2026-12-23',5,'1日後復習｜MCQ');render()`);
 assert.equal(r("step().next.left"),10);
 assert.equal(r("step().next.label"),'1日後復習');
 assert.equal(r("planSlots(today()).filter(x=>x.id==='mcq-0'&&x.date>today()).reduce((n,x)=>n+mins(x.end)-mins(x.start),0)"),10);
 assert.equal(r("planSlots('2027-01-18').some(x=>x.id==='mcq-0'&&rolloverReviewKey(x.title))"),false);
 r("log('2027-01-05',10,'1日後復習｜MCQ')");
 assert.equal(r("step().next.due"),'2027-01-07');
 assert.equal(r("step().next.left"),20);
 r("refresh('2027-01-07T05:00:00')");
 assert.equal(r("rows().find(x=>x.id==='mcq-0').title.split('｜')[0]"),'3日後復習');
 r("log('2027-01-07',20,'3日後復習｜MCQ')");
 assert.equal(r("step().next.due"),'2027-01-11');
 r("refresh('2027-01-22T05:00:00');log('2027-01-13',25,'7日後復習｜MCQ')");
 assert.equal(r("step().next.due"),'2027-01-20');
 r("log('2027-01-20',30,'14日後復習｜MCQ')");
 assert.equal(r("step().next"),undefined);
});
test('Manual score does not complete a partial exercise. Explicit completion has a real date',()=>{
 const r=boot();
 r("reset();$('logTask').value='mcq-0';$('logMinutes').value=15;$('logAccuracy').value='100';$('logReason').value='';addLog()");
 assert.equal(r("step().left"),105);
 assert.equal(r("step().next"),undefined);
 r("setStatus('mcq-0','done')");
 assert.equal(r("step().next.due"),'2026-12-29');
 assert.equal(r("step().left"),0);
 r("setStatus('mcq-0','active')");
 assert.equal(r("step().next"),undefined);
});
test('Swap, split, reload and undo leave previous logs, displaced tasks and breaks intact',()=>{
 const r=boot();
 r("const old=JSON.stringify(rows()),oldHistory=JSON.stringify(state.logs),original=JSON.stringify(state.dailyPlans[today()].original)");
 assert.ok(r("pick('mcq-0','swap',15)"));
 r("state=JSON.parse(localStorage.getItem(KEY));render();const picked=rows().find(r=>r.pickId)");
 assert.equal(r("candidate('mcq-0').left"),105);
 assert.equal(r("step().next"),undefined);
 assert.ok(r("rows().some(r=>r.pickTail===picked.pickId&&r.start===picked.end)"));
 assert.equal(r("JSON.stringify(state.dailyPlans[today()].original)"),r('original'));
 assert.equal(r("JSON.stringify(state.logs)"),r("oldHistory"));
 assert.ok(r("rolloverValidRows(today(),rows())"));
 assert.ok(r("Replan.undo(picked.pickId)"));
 assert.equal(r("JSON.stringify(rows())"),r("old"));
 assert.equal(r("Replan.undo(picked.pickId)"),false);
});
test('Partial then complete credits the difference once. Undoing completion keeps actual minutes',()=>{
 const r=boot();
 r("reset();log('2026-12-24',120);render()");
 assert.ok(r("pick('mcq-0','swap',15)"));
 r("const row=rows().find(r=>r.pickId); record(row,'一部実施')");
 assert.equal(r("step().next.left"),10);
 assert.equal(r("Replan.undo(row.pickId)"),false);
 r("record(row,'実施済');save();save()");
 assert.equal(r("state.logs.filter(l=>l.date===today()).reduce((n,l)=>n+l.minutes,0)"),15);
 assert.equal(r("step().next.due"),'2026-12-30');
 r("record(row,'予定')");
 assert.equal(r("step().next.left"),10);
 assert.equal(r("state.logs.filter(l=>l.date===today()).length"),1);
});
test('Uncompleted and partial picks reappear on later study days. TBS and off days are protected',()=>{
 const r=boot('2026-12-29T07:10:00');
 assert.ok(r("pick('mcq-0','swap',40)"));
 r("record(rows().find(r=>r.pickId),'一部実施');refresh('2026-12-30T07:10:00')");
 assert.equal(r("candidate('mcq-0').left"),115);
 assert.equal(r("candidate('mcq-0').group"),'missed');
 assert.equal(r("candidate('tbs-0')"),undefined);
 assert.equal(r("step().next"),undefined);
 assert.ok(r("pick('mcq-0','free',25)"));
 r("refresh('2027-01-01T07:00:00')");
 assert.equal(r("candidate('mcq-0').left"),115);
 assert.equal(r("Replan.windows(Replan.snapshot(),candidate('mcq-0')).length"),0);
 assert.equal(r("rows().length"),0);
 r("refresh('2027-01-10T10:00:00')");
 assert.equal(r("Replan.windows(Replan.snapshot(),candidate('mcq-0')).length"),0);
 r("refresh('2027-01-15T05:00:00')");
 assert.ok(r("candidate('tbs-0')"));
});
test('Reject overlaps, stale choices, active timers and failed saves without changing the plan',()=>{
 const r=boot('2027-01-07T05:45:00');
 r(`const d=Replan.snapshot(),x=candidate('mcq-1'),w=Replan.windows(d,x).find(w=>w.type==='swap');
 const previous=JSON.stringify(state.rolloverPlans);`);
 assert.equal(r("Replan.assign(d.day,x,w,540,10)"),false);
 assert.equal(r("Replan.assign(d.day,x,w,w.a,w.max+1)"),false);
 assert.equal(r("state.timer={date:d.day,planStart:w.row.start};Replan.assign(d.day,x,w,w.a,5)"),false);
 r("state.timer=null;const orig=localStorage.setItem;localStorage.setItem=()=>{throw Error('quota')}");
 assert.equal(r("Replan.assign(d.day,x,w,w.a,5)"),false);
 assert.equal(r("JSON.stringify(state.rolloverPlans)"),r("previous"));
 r("localStorage.setItem=orig;when='2027-01-08T05:45:00'");
 assert.equal(r("Replan.assign(d.day,x,w,w.a,5)"),false);
});
test('Daily bookkeeping is tracked by occurrence. No double booking or double counting',()=>{
 const r=boot();
 assert.ok(r("pick('studying-boki','swap',20)"));
 assert.equal(r("candidate('studying-boki').left"),0);
 r("record(rows().find(r=>r.pickId),'実施済');refresh('2026-12-29T07:20:00')");
 assert.equal(r("Replan.snapshot().list.some(x=>x.id==='studying-boki'&&x.from==='2026-12-28')"),false);
});
test('All versioned scripts/styles and the v86 manual are in the offline release',()=>{
 const worker=read('sw.js');
 assert.match(html,/id="embedded-user-guide"[\s\S]+2026年12月28日 更新 · v86/);
 for(const [,url] of html.matchAll(/(?:src|href)="(\.\/[^"]+\.(?:css|js)\?v=[^"]+)"/g))assert.ok(worker.includes("'"+url+"'"),url);
 assert.match(worker,/study-os-v86-/);
});

test('Approved carryover is independent of a later booking. Unapproved imports are never assigned',()=>{
 const r=boot('2026-12-29T08:30:00');
 r(`state.tasks.push({id:'import1',name:'Additional material',subject:'REG',materialImport:{},kind:'mcq',minutes:60,status:'todo'},
 {id:'import2',name:'Not approved',subject:'REG',materialImport:{},kind:'mcq',minutes:60,status:'todo'});
 const imported={category:'教材学習',status:'予定',materialTaskId:'import1',materialSubject:'REG',name:'Additional material',fixed:true};
 state.agendaEdits={a:{...imported,id:'a',date:'2026-12-28',start:'07:20',end:'07:50'},b:{...imported,id:'b',date:today(),start:'17:00',end:'17:30'}};
 weekCache.clear();render()`);
 assert.equal(r("candidate('import2')"),undefined);
 assert.equal(r("candidate('import1').left"),30);
 assert.ok(r("pick('import1','free',25)"));
 assert.equal(r("candidate('import1').left"),5);
 r("record(rows().find(r=>r.pickId),'実施済')");
 assert.equal(r("candidate('import1').left"),5);
 assert.equal(r("state.agendaEdits.b.start"),'17:00');
});
test('Returning after midnight follows today, protects a running timer and retains the old schedule',()=>{
 const r=boot();
 r(`const original=JSON.stringify(rows());document.querySelector=q=>q.startsWith('meta')?{}:null;
 when='2026-12-29T09:00:00';state.timer={started:Date.now()};resumeToday()`);
 assert.equal(r('selected'),'2026-12-28');
 r("state.timer=null;resumeToday()");
 assert.equal(r('selected'),'2026-12-29');
 assert.equal(r("JSON.stringify(state.rolloverPlans['2026-12-28'].rows)"),r('original'));
});
test('Manual errands can move once and undo, while custom study and private appointments stay protected',()=>{
 const r=boot('2026-12-29T08:40:00');
 r(`state.agendaEdits={'manual/t':{id:'manual/t',manual:true,origin:'2026-12-25',date:'2026-12-25',start:'18:00',end:'18:15',category:'その他',name:'Errand'},
   'manual/fixed':{id:'manual/fixed',manual:true,date:today(),start:'17:00',end:'18:00',category:'外出',name:'Fixed'}};
 weekCache.clear();render()`);
 assert.ok(r("pick('manual/t','free',15)"));
 assert.equal(r("candidate('manual/t')"),undefined);
 assert.equal(r("state.agendaEdits['manual/fixed'].start"),'17:00');
 assert.equal(r("state.agendaEdits['manual/t'].date"),'2026-12-29');
 r('agendaUndo()');
 assert.equal(r("state.agendaEdits['manual/t'].date"),'2026-12-25');
});
test('A review completed several days late is not counted twice via the task library or a custom block name',()=>{
 const r=boot('2027-01-15T07:00:00');
 r(`reset();log('2027-01-10',120);render();const first=rows().find(s=>s.id==='mcq-0');
 state.logs.push({date:today(),taskId:first.id,planStart:first.start,title:'Morning｜'+first.title,minutes:5});
 materialGroup=materialCatalog().find(g=>g.subjects.some(s=>s[0]==='FAR')).id;materialSubject='FAR';materialStatus='review';`);
 assert.equal(r("step().next.left"),10);
 assert.ok(r("tasksView().includes('次の復習 2027-01-11（残り10分）')"));
 assert.ok(r("!tasksView().includes('MCQ｜Financial Statements')"));
 r("record(first,'実施済')");
 assert.equal(r("step().next.due"),'2027-01-17');
 assert.ok(r("tasksView().includes('次の復習 2027-01-17（残り20分）')"));
});

test('A missed hand-picked slice gets the next normal opening without inflating the backlog',()=>{
 const r=boot('2027-01-05T10:30:00');
 assert.ok(r("pick('mcq-18','swap',15)"));
 r("record(rows().find(r=>r.pickId),'一部実施');refresh('2027-01-06T05:30:00')");
 assert.equal(r("rows()[0].id"),'mcq-18');
 assert.equal(r("mins(rows()[0].end)-mins(rows()[0].start)"),10);
 assert.equal(r("candidate('mcq-18').total"),115);
 r("record(rows()[0],'実施済');refresh('2027-01-07T05:30:00')");
 assert.notEqual(r("rows()[0].id"),'mcq-18');
 assert.equal(r("candidate('mcq-18').total"),105);
});
