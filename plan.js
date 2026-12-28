const PLAN_START='2026-11-22';
const FIRST_DAY=[['08:00','09:15','FAR','required'],['09:30','10:05','国徴','required']];
// Lecture viewing is input; automatic spaced review is reserved for output practice.
const LECTURE_REVIEW_END='2026-12-14';
const FAR_TBS_START='2027-01-15';
const FAR_TBS_POLICY_FROM='2026-12-14';
function materialAllowedOn(task,day){return !(task?.subject==='FAR'&&task.kind==='tbs'&&day>=FAR_TBS_POLICY_FROM&&day<FAR_TBS_START)}
function needsTaskReview(task){return task?.kind!=='lecture'}
function normalizeLectureReview(data){
 for(const t of data.tasks||[])if(!needsTaskReview(t)){
  if(t.status==='review')t.status='done';
  if(t.due)t.due='';
 }
 return data;
}
function migratePlan(data) {
  normalizeLectureReview(data);
  if(!data.settings.taxDateMigrated){
    if(data.settings.taxExam==='2027-08-01')data.settings.taxExam='';
    data.settings.taxDateMigrated=true;
  }
  if(!data.settings.taxAug5Migrated){
    if(!data.settings.taxExam)data.settings.taxExam='2027-08-05';
    data.settings.taxAug5Migrated=true;
  }
  for(const task of data.tasks) {
    const match=/^tax-(theory|problem)-\d+-(\d+)$/.exec(task.id);
    if(!match)continue;
    const label=match[1]==='theory'?'理論':'問題';
    const oldLabel='｜'+label+(Number(match[2])+1)+'（仮ラベル）';
    if(task.name.endsWith(oldLabel))task.name=task.name.slice(0,-oldLabel.length)+'｜'+label+match[2]+'（仮ラベル）';
  }
  return data;
}
function planTargets(date) {
  if(weekStart(date)==='2026-12-28')return {FAR:720+capacity('2026-12-28').required,国徴:0};
  if(weekDays(date)[6]>=accountingStart)return {FAR:weekStart(date)<state.settings.farExam?1260:0,国徴:0};
  if(weekStart(date)<weekStart(PLAN_START))return {FAR:0,国徴:0};
  if(weekStart(date)===weekStart(PLAN_START))return {FAR:75,国徴:35};
  if(weekDays(date).some(taxOnlyDay)){
    return weekDays(date).reduce((totals,day)=>{
      if(taxOnlyDay(day)){
        const type=['sunday','office','office','office','remote','remote','saturday'][dow(day)];
        totals.国徴+=taxMinutes(day,type);
      }else if(day<state.settings.farExam){
        for(const [start,end,subject,kind] of templateBlocks(day))if(kind==='required')totals[subject]+=mins(end)-mins(start);
      }
      return totals;
    },{FAR:0,国徴:0});
  }
  return weeklyTargets;
}
function orderedPlanTasks(subject) {
  // Completed items retain their place on the timeline so marking a task
  // complete cannot shift a later lesson into a previously scheduled slot.
  const tasks=state.tasks.filter(t=>t.subject===subject && !t.materialImport && !/^lecture-0-[1-6]$/.test(t.id));
  if(subject==='国徴')return taxMaterials(tasks);
  const lessons=tasks.filter(t=>t.kind==='lecture');
  const exercises=tasks.filter(t=>t.kind==='mcq'||t.kind==='tbs');
  const pending=new Map(exercises.map(t=>[t,Math.max(0,Number(t.minutes)||0)]));
  const ordered=[];
  function appendPractice(kind,budget) {
    for(const task of exercises){
      if(task.kind!==kind || !pending.get(task))continue;
      const minutes=Math.min(budget,pending.get(task));
      ordered.push({...task,minutes});
      pending.set(task,pending.get(task)-minutes);
      budget-=minutes;
      if(!budget)break;
    }
  }
  for(const lesson of lessons){
    ordered.push(lesson);
    // Keep the initial Sunday and Monday morning as previously scheduled.
    if(lesson.id==='lecture-0-7')continue;
    appendPractice('mcq',lesson.id==='lecture-0-8'?15:30);
    appendPractice('tbs',15);
  }
  for(const task of tasks){
    if(task.kind==='lecture')continue;
    if(!pending.has(task))ordered.push(task);
    else if(pending.get(task)>0)ordered.push({...task,minutes:pending.get(task)});
  }
  return ordered;
}
function weeklyRecovery(cap, sun, sunParts, carry) {
  const slots=[], lost=[];
  for(const day of cap)for(const block of day.slots){
    if(block.kind!=='required')continue;
    for(const [start,end] of block.parts)slots.push({date:day.date,start,end,subject:block.subject,kind:block.kind});

  }
  const targets=planTargets(sun);
  for(const subject of ['FAR','国徴']){
    const allocated=slots.filter(s=>s.subject===subject).reduce((n,s)=>n+s.end-s.start,0);
    if(subject==='国徴'&&sun>=accountingStart)continue;
    const deficit=Math.max(0,targets[subject]+(carry[subject]||0)-allocated);
    if(deficit)lost.push({subject,minutes:deficit});
  }
  const lostMinutes=lost.reduce((total,block)=>total+block.minutes,0);
  const reports=(state.missedTimes||[]).filter(r=>r.date<=sun&&r.resume.slice(0,10)>=cap[0].date);
  const cutoff=reports.map(r=>r.resume).sort().at(-1)||'';
  function eligible(date,parts){
    if(typeOf(date)==='off'||date<cutoff.slice(0,10))return [];
    const floor=date===cutoff.slice(0,10)?mins(cutoff.slice(11)):0;
    return parts.map(([a,b])=>[Math.max(floor,a),b]).filter(([a,b])=>a<b);
  }
  function recover(date, parts, kind, limit=Infinity) {
    parts=eligible(date,parts);
    let used=0;
    const excluded=Object.values(state.agendaEdits||{}).filter(e=>e.recovery?.date===date).map(e=>[mins(e.recovery.start),mins(e.recovery.end)]);
    const occupied=date>=combinedEveningStart?slots.filter(s=>s.date===date).map(s=>[s.start,s.end]):[];
    for(const [start,end] of parts.flatMap(([a,b])=>gaps([...excluded,...occupied],a,b))){
      let cursor=start;
      while(cursor<end&&used<limit){
        const need=lost.find(block=>block.minutes>0 && (block.subject!=='国徴'||date<accountingStart) && date<(block.subject==='FAR'?state.settings.farExam:taxEnd()));
        if(!need)break;
        const minutes=Math.min(end-cursor,need.minutes,limit-used);
        slots.push({date,start:cursor,end:cursor+minutes,subject:need.subject,kind});
        cursor+=minutes;
        need.minutes-=minutes;
        used+=minutes;
      }
    }
    return used;
  }
  let availableUsed=0, bufferUsed=0;
  let priorSunday=0;
  const earlier=reports.at(-1)?.earlierSlots||[];
  for(const slot of earlier.filter(s=>s.date>=cap[0].date&&s.date<=sun&&typeOf(s.date)!=='off')){
    const need=lost.find(n=>n.subject===slot.subject);
    if(!need?.minutes)continue;
    const occupied=slots.filter(s=>s.date===slot.date).map(s=>[s.start,s.end]);
    for(const [a,b] of freeParts(slot.date,slot.start,slot.end,occupied)){
      const n=Math.min(b-a,need.minutes);
      if(!n)break;
      slots.push({...slot,start:a,end:a+n});need.minutes-=n;
      if(slot.kind==='buffer')bufferUsed+=n;
      else if(slot.kind==='available')availableUsed+=n;
      else priorSunday+=n;
    }
  }
  for(const day of cap.filter((d,i)=>i<6||weekendLearning(d.date)))availableUsed+=recover(day.date,availableTimeParts(day.date),'available');
  for(const day of cap.filter((d,i)=>i<6||weekendLearning(d.date)))for(const block of day.slots){
    if(block.kind==='buffer')bufferUsed+=recover(day.date,block.parts,'buffer',180-bufferUsed);
  }
  const occupied=slots.filter(slot=>slot.date===sun&&slot.kind==='available').map(slot=>[slot.start,slot.end]);
  const remainingSun=eligible(sun,sunParts.flatMap(([start,end])=>freeParts(sun,start,end,occupied)));
  let sundayBookkeeping=null, recoveryParts=remainingSun;
  const id=sun+'/bookkeeping';
  if(sun>=accountingStart && !weekendLearning(sun) && !state.agendaEdits?.[id] && lost.some(b=>b.minutes>0&&sun<(b.subject==='FAR'?state.settings.farExam:taxEnd()))){
    const total=remainingSun.reduce((n,[a,b])=>n+b-a,0);
    const fit=remainingSun.find(([a,b])=>b-a>=20);
    if(total>20&&fit){
      const start=fit[0],end=start+20;
      sundayBookkeeping={id,date:sun,origin:sun,start:hh(start),end:hh(end),name:'スタディング｜簿記論の個別問題 2問',category:'簿記論',fixed:true};
      recoveryParts=remainingSun.flatMap(([a,b])=>gaps([[start,end]],a,b));
    }
  }
  const recovered=priorSunday+recover(sun,recoveryParts,'emergency');
  if(!recovered)sundayBookkeeping=null;
  const sunUsed=recovered+(sundayBookkeeping?20:0);
  const uncovered=lostMinutes-availableUsed-bufferUsed-recovered;
  return {sundayBookkeeping,remaining:Object.fromEntries(lost.map(b=>[b.subject,b.minutes])),slots,lost:lostMinutes,availableUsed,bufferUsed,sunUsed,uncovered};
}
function weekIntervals(date) {
  return weekly(date).slots.sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start);
}
const reviewCycle=[[1,15],[3,20],[7,25],[14,30]];
const farPhases=[
  ['2026-12-14','講義・MCQのみ。TBSの新規演習と復習は1月15日まで保留'],
  ['2027-01-01','1月14日まで講義・MCQを優先'],
  ['2027-01-15','MCQとTBSを並行。TBSの復習も開始'],
  ['2027-02-01','全範囲のMCQを一巡し、誤答を再テスト'],
  ['2027-03-01','主要TBSを解き、後半は弱点を再演習'],
  ['2027-04-01','模試・総合演習と誤答の最終確認']
];
function mockDays(){
  const exam=state.settings.farExam;
  const saturdayBefore=d=>shift(d,-((dow(d)+1)%7));
  return [14,7].map(days=>saturdayBefore(shift(exam,-days)));
}
function roadmap(){
  const dates=mockDays();
  return `<details class="card"><summary>12月からFAR受験までの計画</summary>
    ${farPhases.map(([d,title])=>`<p><button class="secondary" onclick="selected='${d}';go('week')">${Number(d.slice(5,7))}月${Number(d.slice(8))}日の週</button>　${title}</p>`).join('')}
    <p>模試予定：${dates.join('・')}（各240分、学習枠に分割）。</p>
    <p>講義は復習なし。初回の演習を終えた翌日から、復習を1回ずつ組みます。FARは順に15・20・25・30分。各回を終えてから次まで2・4・7日空けます。遅れたら残り時間を繰り越し、後の回もその分ずれます。</p></details>`;
}
function legacyPlanSlots(date) {
  const endWeek=weekStart(date),out=[];
  if(endWeek<weekStart(PLAN_START))return out;
  const entries=subject=>orderedPlanTasks(subject).map(task=>({task,left:Math.max(0,Number(task.minutes)||0)})).filter(e=>e.left);
  const queues={FAR:entries('FAR'),国徴:entries('国徴')};
  const reviews={FAR:[],国徴:[]},seen=new Set(),firstLog=new Map();
  for(const log of state.logs){
    if(log.autoKey)continue;
    if(log.date>=PLAN_START && (!firstLog.has(log.taskId)||log.date<firstLog.get(log.taskId)))firstLog.set(log.taskId,log.date);
  }
  function enroll(task,day){
    if(seen.has(task.id)||(!needsTaskReview(task)&&day>=LECTURE_REVIEW_END))return;
    seen.add(task.id);
    const base=firstLog.get(task.id)||day;
    const cycle=task.subject==='国徴'&&task.kind==='problem'?[[1,5],[3,10],[7,10],[14,15]]:reviewCycle;
    for(const [gap,left] of cycle)reviews[task.subject].push({task,left,due:shift(base,gap),label:gap+'日後復習'});
    reviews[task.subject].sort((a,b)=>a.due.localeCompare(b.due));
  }
  for(const t of state.tasks)if(!t.materialImport&&firstLog.has(t.id)&&reviews[t.subject])enroll(t,firstLog.get(t.id));
  const drills=state.tasks.filter(t=>t.subject==='FAR'&&!t.materialImport&&['mcq','tbs'].includes(t.kind));
  const mock=mockDays().map((due,i)=>({due,left:240,label:'模試'+(i+1)+'｜時間を計って総合演習'}));
  const papers=taxPapers();
  const rotations=new Map();
  function drill(day,subject){
    let kind='mcq',label='章別MCQ・誤答の解き直し';
    if(day>='2027-02-01'){label='全範囲MCQ・初見と誤答の再テスト';}
    if(day>='2027-03-01'){kind='tbs';label='主要TBS・解答手順の再現';}
    if(day>='2027-03-15'){kind=(dow(day)%2?'mcq':'tbs');label='弱点再演習';}
    if(day>='2027-04-01'){kind=(dow(day)%2?'mcq':'tbs');label='総合演習・誤答の最終確認';}
    let pool=subject==='FAR'?drills.filter(t=>t.kind===kind):state.tasks.filter(t=>t.subject===subject&&!t.materialImport&&t.kind==='theory');
    if(subject==='FAR' && day>='2027-03-15'){
      const scores=new Map();
      for(const log of state.logs)if(log.date<day && log.accuracy!=null){
        const old=scores.get(log.taskId);
        if(!old||log.date>=old.date)scores.set(log.taskId,log);
      }
      const weak=pool.filter(t=>scores.has(t.id)&&Number(scores.get(t.id).accuracy)<80);
      if(weak.length)pool=weak;
    }
    if(subject==='国徴'){
      const kind=dow(day)%2?'problem':'theory';
      pool=state.tasks.filter(t=>t.subject===subject&&!t.materialImport&&t.kind===kind);
      const weak=pool.filter(t=>state.logs.some(l=>l.taskId===t.id&&l.date<day&&l.accuracy!=null&&l.accuracy<80));
      if(weak.length)pool=weak;
      label=kind==='theory'?'理論を白紙から再現':'テーマ問題・誤答再演習';
    }
    const key=subject+label+kind,index=rotations.get(key)||0;
    rotations.set(key,index+1);
    return {task:pool[index%pool.length],label,left:60};
  }
  for(let week=weekStart(PLAN_START);week<=endWeek;week=shift(week,7)){
    const intervals=weekIntervals(week);
    for(const slot of intervals){
      if(slot.subject==='FAR'&&slot.date>=state.settings.farExam||slot.subject==='国徴'&&slot.date>=taxEnd())continue;
      const queue=queues[slot.subject],due=reviews[slot.subject];
      let cursor=slot.start;
      while(cursor<slot.end){
        const simulation=(slot.subject==='FAR'?mock:papers).find(m=>m.due<=slot.date&&m.left&&(slot.subject!=='FAR'||slot.date<FAR_TBS_POLICY_FROM||slot.date>=FAR_TBS_START));
        // Replay historical slots unchanged; from the policy date, discard all pending lecture repeats.
        if(slot.date>=LECTURE_REVIEW_END){for(let i=due.length-1;i>=0;i--)if(!needsTaskReview(due[i].task))due.splice(i,1);}
        const review=due.find(e=>e.due<=slot.date&&materialAllowedOn(e.task,slot.date))||null;
        const next=queue.find(e=>materialAllowedOn(e.task,slot.date));
        // Keep the historical opening lecture on Monday morning unchanged.
        const defer=slot.date==='2026-11-23'&&slot.start<720&&slot.subject==='FAR';
        const entry=simulation||(!defer&&review)||next||drill(slot.date,slot.subject);
        const task=entry.task;
        const minutes=Math.min(entry.left,slot.end-cursor);
        const title=entry.label?(task?entry.label+'｜'+task.name:entry.label):task.name;
        if(week===endWeek)out.push({...slot,start:hh(cursor),end:hh(cursor+minutes),title,id:task?.id||(simulation?'mock-'+simulation.due:null),repeat:!!entry.label,due:entry.due});
        entry.left-=minutes;cursor+=minutes;
        if(entry===next){
          enroll(task,slot.date);
          if(!entry.left)queue.splice(queue.indexOf(entry),1);
        }else if(entry===review&&!entry.left)due.splice(due.indexOf(entry),1);
      }
    }
  }
  return out.concat(materialApprovedSlots(date)).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
}

// v68: past allocations are not consumption. Rebuild the queue from evidence,
// forecast future dates provisionally, and freeze today's displayed schedule.
function rolloverEvidence(day){
 const map=new Map(),all=[];
 function add(l,manual){
  if(!l||!l.taskId||l.date>day||!Number.isFinite(Number(l.minutes))||Number(l.minutes)<=0)return;
  if(!l.planStart){all.push({...l,minutes:Number(l.minutes)});return}
  // A custom time-block name used to be prepended to the title of partial records.
  const slot=state.rolloverPlans?.[l.date]?.rows?.find?.(r=>r?.id===l.taskId&&r.start===l.planStart);
  if(slot?.title&&l.title?.endsWith?.('｜'+slot.title))l={...l,title:slot.title};
  const key=JSON.stringify([l.date,l.planStart,l.taskId]),old=map.get(key);
  if(manual){if(old?.manual){old.minutes+=Number(l.minutes);if(!old.title&&l.title)old.title=l.title}else map.set(key,{...l,minutes:Number(l.minutes),manual:true});}
  else if(!old)map.set(key,{...l,minutes:Number(l.minutes),manual:false});
  else if(old.manual&&l.supplement)old.minutes+=Number(l.minutes);
 }
 for(const l of state.logs||[])if(!l.autoKey)add(l,true);
 for(const l of state.logs||[])if(l.autoKey)add(l,false);
 for(const [key,record] of Object.entries(state.lessonRecords||{}))if(state.scheduleStatus?.[key]==='実施済')add(record,false);
 for(const e of Object.values(state.agendaEdits||{}))if(!e.deleted&&e.status==='実施済'&&e.materialTaskId)add({date:e.date,planStart:e.start,taskId:e.materialTaskId,title:e.name,minutes:e.actual??(mins(e.end)-mins(e.start))},false);
 return all.concat([...map.values()]);
}
function rolloverReviewKey(title){return /^(\d+)日後復習(?:｜|$)/.exec(title||'')?.[1]||''}
function rolloverOther(title){return /^(?:章別MCQ・誤答の解き直し|全範囲MCQ・初見と誤答の再テスト|主要TBS・解答手順の再現|弱点再演習|総合演習・誤答の最終確認|理論を白紙から再現|テーマ問題・誤答再演習|過去問・時間を計って答案作成|採点・不足した根拠と語句を書き直す|模試\d+｜)/.test(title||'')}
function rolloverInitial(title){return !rolloverReviewKey(title)&&!rolloverOther(title)}
function rolloverSignature(day){
 return JSON.stringify(['v87-recovery',weekIntervals(day).filter(s=>s.date===day).map(s=>[s.start,s.end,s.subject,s.kind]),dayItems(day).map(e=>[e.id,e.start,e.end,e.category,e.materialTaskId||'']),state.settings.farExam,state.settings.taxExam,state.settings.examDates?.REG,state.settings.examDates?.TCP]);
}
function rolloverStored(day){
 const v=state.rolloverPlans?.[day];
 if(!v||!Array.isArray(v.rows)||v.rows.length>300||v.rows.some(r=>!r||r.date!==day||typeof r.start!=='string'||typeof r.end!=='string'||typeof r.title!=='string'||typeof r.subject!=='string'||!(mins(r.end)>mins(r.start))))return null;
 return v;
}
function rolloverMinutes(rows,pred){return rows.filter(pred).reduce((n,l)=>n+Math.max(0,Number(l.minutes)||0),0)}
function rolloverMatched(evidence,row){return rolloverMinutes(evidence,l=>l.date===row.date&&l.taskId===row.id&&l.planStart===row.start)}
// A reservation never opens a review. Only dated evidence or a deliberate
// material-level completion can unlock it. Keep the original stage names as
// stable log keys, even when the actual completion runs late.
function hasStudyCycle(task){
 return task&&!task.materialImport&&['FAR','国徴'].includes(task.subject)&&needsTaskReview(task)&&task.kind!=='past';
}
function studyCycleProgress(task,records,now){
 const rows=records.filter(l=>l.date<=now).sort((a,b)=>a.date.localeCompare(b.date));
 const initial=rows.filter(l=>rolloverInitial(l.title));
 const target=Math.max(1,Number(task.minutes)||0);
 let minutes=0,completed='';
 for(const l of initial){
  minutes+=Number(l.minutes);
  if(!completed&&minutes>=target)completed=l.date;
 }
 // Old manually completed tasks may have no dated evidence. Keep them finished,
 // without inventing a start date from a projected slot or an old due field.
 const explicit=task.initialCompletedOn;
 if(explicit&&explicit<=now&&validStrategyDate(explicit)&&(!completed||explicit<completed))completed=explicit;
 if(!completed&&task.status==='done'&&initial.length)completed=initial.at(-1).date;
 const result={minutes,left:completed||task.status==='done'?0:Math.max(0,target-minutes),completed};
 if(!hasStudyCycle(task)||!completed&&task.status==='done')return result;
 const cycle=task.subject==='国徴'&&task.kind==='problem'?[[1,5],[3,10],[7,10],[14,15]]:reviewCycle;
 let last=completed,previous=0,shorten=false;
 result.stages=[];
 for(const [gap,budget] of cycle){
  const interval=shorten?Math.ceil((gap-previous)/2):gap-previous;
  const due=last?shift(last,interval):'';
  let left=budget,done='',graded;
  if(due)for(const l of rows){
   if(l.date<due||rolloverReviewKey(l.title)!==String(gap))continue;
   if(Number.isFinite(l.accuracy))graded=l;
   left=Math.max(0,left-Number(l.minutes));
   if(!left){done=l.date;break}
  }
  const stage={left,due,interval,shorten,label:gap+'日後復習',budget,done};
  result.stages.push(stage);
  if(due&&left)result.next={task,...stage};
  shorten=!!graded?.adaptive&&graded.accuracy<80;
  last=done;previous=gap;
 }
 return result;
}
function studyProgressMap(now,evidence=rolloverEvidence(now)){
 const byId=new Map(),steps=new Map();
 for(const l of evidence){
  if(!byId.has(l.taskId))byId.set(l.taskId,[]);
  byId.get(l.taskId).push(l);
 }
 for(const t of state.tasks)if(!t.materialImport&&['FAR','国徴'].includes(t.subject)){
  steps.set(t.id,studyCycleProgress(t,byId.get(t.id)||[],now));
 }
 return steps;
}
// A hand-picked exercise can be much further down the normal syllabus.
// Move only its unworked slice to the front. Repeated attempts at the same
// slice on later days must not multiply the remaining workload.
function prioritizePicks(queues,now,evidence,clock){
 const pending=new Map();
 for(const day of Object.keys(state.rolloverPlans||{}).filter(d=>d<=now).sort()){
  const amounts=new Map();
  for(const r of rolloverStored(day)?.rows||[]){
   if(!r.pickId||r.repeat||r.sourceKey||r.carryover||!queues[r.subject])continue;
   if(day===now&&r.end>clock&&materialPlanStatus(day,r)!=='未実施')continue;
   const left=mins(r.end)-mins(r.start)-rolloverMatched(evidence,r);
   if(left>0)amounts.set(r.id,(amounts.get(r.id)||0)+left);
  }
  for(const [id,n] of amounts){
   const later=rolloverMinutes(evidence,l=>l.taskId===id&&l.date>day&&rolloverInitial(l.title));
   if(n>later)pending.set(id,Math.max(pending.get(id)||0,n-later));
  }
 }
 if(!pending.size)return;
 for(const [subject,q] of Object.entries(queues)){
  const first=[];
  for(const [id,n] of pending){
   const task=q.find(x=>x.task.id===id)?.task;
   if(!task)continue;
   const left=Math.min(n,q.reduce((sum,x)=>sum+(x.task.id===id?x.left:0),0));
   if(left>0){rolloverTake(q,id,left);first.push({task,left})}
  }
  queues[subject]=first.concat(q.filter(x=>x.left>0));
 }
}
function rolloverState(now,evidence,includeHeld=false){
 const queues={},reviews={FAR:[],国徴:[]},steps=studyProgressMap(now,evidence);
 const tasks=new Map(state.tasks.map(t=>[t.id,t]));
 for(const subject of ['FAR','国徴']){
  const credit=new Map();
  for(const t of state.tasks.filter(x=>x.subject===subject&&!x.materialImport)){
   const progress=steps.get(t.id);
   credit.set(t.id,progress.left?progress.minutes:Infinity);
   if(progress.next)reviews[subject].push({...progress.next});
  }
  reviews[subject].sort((a,b)=>a.due.localeCompare(b.due));
  queues[subject]=orderedPlanTasks(subject).flatMap(task=>{
   const total=Math.max(0,Number(task.minutes)||0),done=Math.min(total,credit.get(task.id)||0);
   credit.set(task.id,(credit.get(task.id)||0)-done);
   return total>done?[{task,left:total-done}]:[];
  });
 }
 const mock=mockDays().map((due,i)=>({due,left:Math.max(0,240-rolloverMinutes(evidence,l=>l.taskId==='mock-'+due)),label:'模試'+(i+1)+'｜時間を計って総合演習',id:'mock-'+due}));
 const papers=taxPapers().map(x=>({...x,left:Math.max(0,x.left-rolloverMinutes(evidence,l=>l.taskId===x.task.id&&(l.title||'').startsWith(x.label)))}));
 const generic=[];
 // Only carry already-approved additional study, never auto-schedule an unapproved library.
 const approved=Object.values(state.agendaEdits||{}).filter(e=>!e.deleted&&e.materialTaskId&&e.category==='教材学習');
 const time=new Date(),clock=hh(time.getHours()*60+time.getMinutes());
 prioritizePicks(queues,now,evidence,clock);
 const passed=e=>e.date<now||e.date===now&&(e.end<=clock||e.status==='未実施');
 for(const id of new Set(approved.filter(passed).map(e=>e.materialTaskId))){
  const task=tasks.get(id);if(!task||task.status==='done')continue;
  const prior=approved.filter(e=>e.materialTaskId===id&&passed(e));
  const missed=prior.reduce((n,e)=>n+Math.max(0,mins(e.end)-mins(e.start)-(e.status==='実施済'?mins(e.end)-mins(e.start):rolloverMinutes(evidence,l=>l.date===e.date&&l.taskId===id&&l.planStart===e.start))),0);
  const carried=rolloverMinutes(evidence,l=>l.taskId===id&&(l.title||'').startsWith('繰越｜'));
  const future=approved.filter(e=>e.materialTaskId===id&&!passed(e)&&e.status!=='実施済').reduce((n,e)=>n+Math.max(0,mins(e.end)-mins(e.start)-rolloverMatched(evidence,{date:e.date,id,start:e.start})),0);
  const remaining=Math.max(0,(Number(task.minutes)||0)-rolloverMinutes(evidence,l=>l.taskId===id)-future);
  const left=Math.min(Math.max(0,missed-carried),remaining);
  if(left)generic.push({task,left});
 }
 const result={queues,reviews,steps,mock,papers,generic,tasks};
 if(!includeHeld)Recovery.filterQueues(result);
 return result;
}
function rolloverTake(entries,id,amount,accept=()=>true){
 for(const e of entries){if(amount<=0)break;if((e.task?.id||e.id)!==id||!accept(e))continue;const n=Math.min(amount,e.left);e.left-=n;amount-=n}
}
function rolloverForecast(model,row,evidence,clock){
 // Completed and elapsed rows are already reflected in the evidence; only project
 // the still-available, not-yet-recorded portion of today's plan.
 if(mins(row.end)<=clock||state.scheduleStatus?.[lessonStatusKey(row.date,row)]==='未実施')return;
 const n=Math.max(0,mins(row.end)-mins(row.start)-rolloverMatched(evidence,row));
 if(!n)return;
 const {queues,reviews,mock,papers,generic}=model;
 if((row.title||'').startsWith('繰越｜')){rolloverTake(generic,row.id,n);return}
 const gap=rolloverReviewKey(row.title);
 if(gap){rolloverTake(reviews[row.subject]||[],row.id,n,e=>e.label===gap+'日後復習');return}
 if(row.id?.startsWith('mock-')){rolloverTake(mock,row.id,n);return}
 if(row.subject==='国徴'&&rolloverOther(row.title)){rolloverTake(papers,row.id,n,e=>(row.title||'').startsWith(e.label));return}
 if(!rolloverInitial(row.title))return;
 if(queues[row.subject])rolloverTake(queues[row.subject],row.id,n);
}
function rolloverDrill(day,subject,model,rotations){
 let kind=day>='2027-03-01'?'tbs':'mcq',label=day>='2027-02-01'?'全範囲MCQ・初見と誤答の再テスト':'章別MCQ・誤答の解き直し';
 if(day>='2027-03-01')label='主要TBS・解答手順の再現';
 if(day>='2027-03-15'){kind=dow(day)%2?'mcq':'tbs';label=day>='2027-04-01'?'総合演習・誤答の最終確認':'弱点再演習'}
 if(subject==='国徴'){kind=dow(day)%2?'problem':'theory';label=kind==='theory'?'理論を白紙から再現':'テーマ問題・誤答再演習'}
 let pool=state.tasks.filter(t=>t.subject===subject&&!t.materialImport&&t.kind===kind&&materialAllowedOn(t,day)&&!model.steps.get(t.id)?.left&&!model.steps.get(t.id)?.next);
 if(subject==='FAR'&&day>='2027-03-15'){
  const scores=new Map();for(const l of state.logs)if(l.date<day&&l.accuracy!=null){const old=scores.get(l.taskId);if(!old||l.date>=old.date)scores.set(l.taskId,l)}
  const weak=pool.filter(t=>scores.has(t.id)&&Number(scores.get(t.id).accuracy)<80);if(weak.length)pool=weak;
 }
 if(!pool.length)return null;
 const key=subject+label+kind,i=rotations.get(key)||0;rotations.set(key,i+1);
 return {task:pool[i%pool.length],label,left:60,drill:true};
}
function rolloverAllocateDay(day,intervals,model,locked,clock,rotations){
 const out=locked.slice();
 const occupied=locked.map(r=>[mins(r.start),mins(r.end)]).concat(fixedParts(day));
 for(const slot of intervals){
  if(slot.subject==='FAR'&&day>=state.settings.farExam||slot.subject==='国徴'&&day>=taxEnd())continue;
  const q=model.queues[slot.subject],r=model.reviews[slot.subject];if(!q||!r)continue;
  for(const [a,b] of gaps(occupied,Math.max(slot.start,clock),slot.end)){
   let cursor=a;
   while(cursor<b){
    const sim=(slot.subject==='FAR'?model.mock:model.papers).find(x=>x.left>0&&x.due<=day&&(slot.subject!=='FAR'||day>=FAR_TBS_START));
    const review=r.find(x=>x.left>0&&x.due<=day&&materialAllowedOn(x.task,day)),next=q.find(x=>x.left>0&&materialAllowedOn(x.task,day));
    const entry=sim||review||next||rolloverDrill(day,slot.subject,model,rotations);
    if(!entry)break;
    const n=Math.min(entry.left,b-cursor),task=entry.task;if(!(n>0))break;
    const title=entry.label?(task?entry.label+'｜'+task.name:entry.label):task.name;
    out.push({...slot,date:day,start:hh(cursor),end:hh(cursor+n),title,id:task?.id||entry.id,repeat:!!entry.label,due:entry.due});
    occupied.push([cursor,cursor+n]);entry.left-=n;cursor+=n;
   }
  }
 }
 // Additional subject carryover is fitted only in genuine free time; preserve life,
 // sleep, existing approved items and the existing fixed FAR/Tax time budget.
 if(model.generic.some(x=>x.left>0)&&typeOf(day)!=='off'&&!(dow(day)===0&&state.settings.sundayProtected)){
  const used=dayItems(day).map(e=>[mins(e.start),mins(e.end)]).concat(out.map(e=>[mins(e.start),mins(e.end)]));
  for(const [a,b] of gaps(used,Math.max(360,clock),1380)){
   let t=a+10,end=b-10;
   while(end-t>=10){
    const x=model.generic.find(x=>x.left>0&&materialAllowedOn(x.task,day));if(!x)break;
    const n=Math.min(50,x.left,end-t);
    out.push({date:day,start:hh(t),end:hh(t+n),subject:x.task.subject,title:'繰越｜'+x.task.name,id:x.task.id,kind:'material',repeat:false,carryover:true});
    x.left-=n;t+=n+10;
   }
  }
 }
 return out.sort((a,b)=>a.start.localeCompare(b.start));
}
function rolloverValidRows(day,rows){
 const occupied=fixedParts(day).slice();
 for(const r of rows){
  const a=mins(r.start),b=mins(r.end);
  if(!(b>a)||occupied.some(([x,y])=>x<b&&y>a))return false;
  occupied.push([a,b]);
 }
 return true;
}
function winterSlots(day,locked=[],model=null){
 const items=storedDayItems(day),rows=locked.slice();
 for(const slot of capacity(day).slots){
  const block=items.find(e=>e.category==='FAR'&&e.start===slot.start&&e.end===slot.end);
  if(!block)continue;
  const busy=rows.map(r=>[mins(r.start),mins(r.end)]);
  for(const [x,y] of slot.parts)for(const [a,b] of gaps(busy,x,y)){
   let cursor=a;
   while(cursor<b){
    const kind=block.name.includes('講義')?'lecture':'mcq';
    const review=kind==='mcq'&&model?.reviews.FAR.find(r=>r.left>0&&r.due<=day&&materialAllowedOn(r.task,day));
    const entry=review||model?.queues.FAR.find(x=>x.left>0&&x.task.kind===kind);
    const task=entry?.task;
    // One continuous piece per topic, even if the regular syllabus interleaves it.
    const pool=task&&!review?model.queues.FAR.filter(x=>x.task.id===task.id):[];
    const n=Math.min(b-cursor,review?review.left:task?pool.reduce((s,e)=>s+e.left,0):b-cursor);
    if(n<=0)break;
    if(review)entry.left-=n;else if(task)rolloverTake(pool,task.id,n);
    rows.push({date:day,start:hh(cursor),end:hh(cursor+n),subject:'FAR',kind:'required',winter:block.name,
     title:task?(review?entry.label+'｜':'')+task.name:block.name,id:task?.id||'winter-'+day+'-'+slot.start,
     repeat:!!review,due:entry?.due});
    cursor+=n;
   }
  }
 }
 return rows.sort((a,b)=>a.start.localeCompare(b.start));
}
function currentLessonValid(row,model,evidence,day){
 if(rolloverMatched(evidence,row)>0)return true;
 if(row.carryover)return model.generic.some(x=>x.task.id===row.id&&x.left>0);
 const progress=model.steps.get(row.id);
 const gap=rolloverReviewKey(row.title);
 if(gap)return progress?.next?.label===gap+'日後復習'&&progress.next.due<=day;
 if(!progress)return true;
 if(rolloverInitial(row.title))return progress.left>0;
 return row.id?.startsWith('mock-')||model.tasks.get(row.id)?.kind==='past'||!progress.left&&!progress.next;
}
function planSlots(date){
 // Cached only during a synchronous UI paint. Every mutation gets a fresh model.
 if(!viewCache)return computeSlots(date);
 const k=weekStart(date);
 if(!viewCache.has(k))viewCache.set(k,computeSlots(date));
 return viewCache.get(k).slice();
}
function computeSlots(date){
 const now=today(),end=weekStart(date),first=weekStart(now),out=[];
 // Legacy projections are only for dates without a saved plan in the past.
 // In particular, never seed a new morning with unearned legacy reviews.
 const past=weekDays(date).filter(d=>d<now);
 const legacy=past.some(d=>!winterBreak(d)&&!rolloverStored(d))?legacyPlanSlots(date):[];
 for(const day of past){
  const saved=rolloverStored(day);
  const rows=saved?saved.rows:winterBreak(day)?winterSlots(day):legacy.filter(r=>r.date===day&&!r.materialItem);
  out.push(...rows);
 }
 const approved=materialApprovedSlots(date);
 const sort=(a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start);
 if(end<first)return out.concat(approved).sort(sort);
 const evidence=rolloverEvidence(now),model=rolloverState(now,evidence,true),rotations=new Map();
 const clockDate=new Date(),clock=clockDate.getHours()*60+clockDate.getMinutes();
 const oldToday=rolloverStored(now),signature=rolloverSignature(now);
 let planned=Recovery.reservations(now,end,model,evidence,oldToday);

 const prior=(oldToday?.rows||[]).filter(r=>!r.hybridPlan);
 const recordedToday=(oldToday?.rows||[]).filter(r=>r.hybridPlan&&rolloverMatched(evidence,r)>0&&rolloverValidRows(now,[r]));
 const validToday=weekIntervals(now).filter(s=>s.date===now),fixed=fixedParts(now),locked=recordedToday.slice();
 const valid=r=>materialAllowedOn(model.tasks.get(r.id),now)&&currentLessonValid(r,model,evidence,now);
 const reuse=oldToday?.signature===signature&&rolloverValidRows(now,prior.concat(recordedToday))&&prior.every(valid);
 if(!reuse)for(const r of prior.slice().sort((a,b)=>a.start.localeCompare(b.start))){
  const start=mins(r.start),end=mins(r.end);
  if(!(end>start)||!valid(r))continue;
  if(fixed.some(([a,b])=>a<end&&b>start)||locked.some(x=>mins(x.start)<end&&mins(x.end)>start))continue;
  const recorded=rolloverMatched(evidence,r)>0||state.scheduleStatus?.[lessonStatusKey(now,r)]==='実施済';
  const fits=r.carryover?typeOf(now)!=='off':validToday.some(s=>s.subject===r.subject&&s.start<=start&&s.end>=end);
  const keepPick=(r.pickId||r.pickTail||r.recast)&&(!winterRest(now)&&(typeOf(now)!=='off'||winterBreak(now)))&&
   !dayItems(now).some(e=>(e.manual||e.custom)&&e.start<r.end&&e.end>r.start);
  if(recorded||keepPick||fits&&start<clock||r.winter&&start<clock&&r.id.startsWith('winter-'))locked.push(r);
 }
 for(let week=first;week<=end;week=shift(week,7)){
  const intervals=weekIntervals(week);
  for(const day of weekDays(week).filter(d=>d>=now)){
   const slots=intervals.filter(x=>x.date===day);
   let rows;
   if(day===now){
    // Build today's view with an independent queue. Only the unelapsed,
    // unrecorded part of that view reserves minutes in the future forecast.
    if(reuse)rows=prior.concat(recordedToday);
    else{
     const fresh=rolloverState(now,evidence,true);
     for(const x of planned.get(day)||[])if(rolloverValidRows(day,locked.concat(x)))locked.push(x);
     for(const row of locked)rolloverForecast(fresh,row,evidence,clock);
     Recovery.reserveAhead(planned,fresh,now,evidence);
     Recovery.filterQueues(fresh);
     rows=winterBreak(day)?winterSlots(day,locked,fresh):rolloverAllocateDay(day,slots,fresh,locked,oldToday||evidence.some(l=>l.date===day)?clock:0,new Map());
     rows=Recovery.retainMode(day,rows,locked);
    }
    for(const row of rows)rolloverForecast(model,row,evidence,clock);
    planned=Recovery.reserveAhead(planned,model,now,evidence);
    Recovery.filterQueues(model);
   }else{
    const reserved=planned.get(day)||[];
    rows=winterBreak(day)?winterSlots(day,reserved,model):rolloverAllocateDay(day,slots,model,reserved,0,rotations);
   }
   if(week===end)out.push(...rows);
  }
 }
 return out.concat(approved,hybridSlotsForWeek(end,out,approved,now,clock).filter(r=>r.date!==now||!Recovery.limited(now))).sort(sort);
}
function captureRolloverPlan(day,rows){
 if(day!==today())return false;
 const record={signature:rolloverSignature(day),rows:rows.filter(r=>!r.materialItem).map(r=>({...r}))};
 if(JSON.stringify(state.rolloverPlans?.[day])===JSON.stringify(record))return false;
 state.rolloverPlans??={};state.rolloverPlans[day]=record;
 return true;
}

function refreshApp(){
  const url=new URL(location.href);
  url.searchParams.set('update',Date.now());
  location.replace(url.href);
}

function manualTasks(slots){
  const planned=slots.filter(s=>s.id).map(s=>({id:s.id,value:'slot-'+s.start,name:s.start+' '+s.title,title:s.title,planStart:s.start,subject:s.subject}));
  const dated=dayItems(selected).filter(e=>accountingSubjects.includes(e.category)).map(e=>({
    id:e.category==='簿記論'?'studying-boki':'studying-zai',value:'agenda-'+e.id,name:e.start+' '+e.name,title:e.name,planStart:e.start,subject:e.category
  }));
  return planned.concat(dated,state.tasks,selected>=accountingStart?[{id:'studying-boki',subject:'簿記論',name:'スタディング｜簿記論 個別問題'},{id:'studying-zai',subject:'財務諸表論',name:'スタディング｜財務諸表論 理論暗記ツール'}]:[]);
}

function taxOnlyDay(date){return date>state.settings.farExam;}
function taxEnd(){return state.settings.taxExam||'2027-09-01';}
function taxMinutes(date,type){
  if(date>=taxEnd()||type==='off'||type==='sunday')return 0;
  const phase=date<'2027-06-07'?0:date<'2027-07-05'?1:2;
  const minutes={office:[30,90,120],remote:[75,135,180],saturday:[240,420,480],holiday:[240,420,480]};
  return minutes[type]?.[phase]||0;
}
function taxBlocks(date,type){
  let budget=taxMinutes(date,type);
  if(!budget)return [];
  const times=type==='office'?[['06:00',60],['20:00',60]]:type==='remote'?[['06:30',120],['19:45',90]]:[['07:30',120],['09:45',120],['12:45',120],['15:00',120]];
  const blocks=[];
  for(const [start,limit] of times){
    if(!budget)break;
    const n=Math.min(limit,budget);blocks.push([start,hh(mins(start)+n),'国徴','required']);budget-=n;
  }
  if(type==='remote')blocks.push(['21:45','22:15','予備','buffer']);
  if(type==='saturday'||type==='holiday')blocks.push(['18:30','20:30','予備','buffer']);
  return blocks;
}
function taxMaterials(tasks){
  const theory=tasks.filter(t=>t.kind==='theory'),problems=tasks.filter(t=>t.kind==='problem');
  const order=theory.slice(0,25);
  for(let i=0;i<Math.max(theory.length-25,problems.length);i++){
    if(theory[i+25])order.push(theory[i+25]);
    if(problems[i])order.push(problems[i]);
  }
  return order.concat(tasks.filter(t=>!['theory','problem','past'].includes(t.kind)));
}
function taxPapers(){
  const end=state.settings.taxExam||'2027-08-01';
  const last=shift(end,-1);
  const saturday=shift(last,-((dow(last)+1)%7));
  const papers=state.tasks.filter(t=>t.subject==='国徴'&&!t.materialImport&&t.kind==='past');
  return papers.flatMap((task,i)=>{
    const due=shift(saturday,-7*(papers.length-1-i));
    return [{task,due,left:Number(task.minutes)||120,label:'過去問・時間を計って答案作成'},
      {task,due,left:60,label:'採点・不足した根拠と語句を書き直す'}];
  });
}
function taxRoadmap(){
  return `<details class="card"><summary>国税徴収法｜8月までの独学計画</summary>
    <p>試験日：${state.settings.taxExam==='2027-08-05'?'2027年8月5日（仮）':esc(state.settings.taxExam||'2027年8月・日付未定')}。理論テキスト・テーマ問題・過去問を使います。</p>
    ${[[shift(state.settings.farExam,1),'FAR後〜6/6：週8時間'],['2027-06-07','6/7〜7/4：週16時間'],['2027-07-05','7/5以降：週20時間']].map(([date,label])=>`<p><button class="secondary" onclick="selected='${date}';go('week')">${label}</button></p>`).join('')}
    <p>理論は見出しと要件を白紙から再現し、テーマ問題で事例に適用。過去問は直近に登録した5年分を週1回、答案作成と採点に分けます。</p>
    <p>日程未定の間は7月末に過去問を終え、8月は復習を継続します。「設定」で試験日を入力すると過去問の日程と最終学習日が変わります。</p></details>`;
}
function weekly(date){
  const end=weekStart(date);
  if(weekCache.has(end))return weekCache.get(end);
  let carry={FAR:0,国徴:0};
  for(let w=end<weekStart(PLAN_START)?end:weekStart(PLAN_START);w<=end;w=shift(w,7)){
    if(!weekCache.has(w))weekCache.set(w,computeWeek(w,carry));
    carry=weekCache.get(w).remaining;
  }
  return weekCache.get(end);
}
