// Read-only projections. A day in the calendar is never itself evidence of work.
const Study=(()=>{
 const now=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
 const duration=r=>mins(r.end)-mins(r.start);
 const sum=rows=>rows.reduce((n,x)=>n+x,0);
 const accounting=d=>dayItems(d).filter(e=>accountingSubjects.includes(e.category)).map(e=>({
  date:d,start:e.start,end:e.end,title:e.name,subject:e.category,kind:'required',account:e.id,status:e.status,
  id:e.category==='簿記論'?'studying-boki':'studying-zai'
 }));
 function progress(r){
  const choice=r.account?r.status:materialPlanStatus(r.date,r);
  const p=studyProgress(r.date,r,r.id,choice);
  return {...p,choice,left:choice==='未実施'||p.status==='実施済'?0:Math.max(0,p.planned-p.actual)};
 }
 function available(r,d=today(),clock=now()){
  if(r.date<d||r.date===d&&mins(r.end)<=clock)return 0;
  return Math.max(0,Math.min(progress(r).left,mins(r.end)-(r.date===d?Math.max(clock,mins(r.start)):mins(r.start))));
 }
 function lessons(d,slots=planSlots(d)){
  return slots.filter(x=>x.date===d).concat(accounting(d)).sort((a,b)=>a.start.localeCompare(b.start));
 }
 function next(d,slots){
  const r=lessons(d,slots).find(x=>x.id&&available(x)>0);
  if(!r)return null;
  return {...r,left:progress(r).left};
 }
 function remainingText(left,end){
  const room=Math.max(0,mins(end)-now());
  return room<left?'未実施 '+left+'分 · 枠内であと'+room+'分':'残り'+left+'分';
 }
 function week(d,slots=planSlots(d)){
  const dates=weekDays(d),logs=state.logs.filter(l=>dates.includes(l.date)&&l.date<=today());
  const entries=dates.flatMap(k=>lessons(k,slots)),base=planTargets(d),targets={...base};
  for(const k of dates){
   const booked=entries.filter(r=>r.date===k);
   const parked=state.recovery87?.parked?.[k]||[];
   for(const e of parked)if(!booked.some(r=>r.account===e.id))
    targets[e.category]=(targets[e.category]||0)+duration(e);
   for(const r of booked){
    if(r.subject in base)continue;
    if(r.sourceKey&&accountingSubjects.includes(r.subject)){
     let source;try{source=JSON.parse(r.sourceKey)[0]}catch{}
     if(dates.includes(source))continue;
    }
    targets[r.subject]=(targets[r.subject]||0)+duration(r);
   }
  }
  const total=sum(Object.values(targets)),actual=loggedMinutes(logs);
  const segments=Object.entries(targets).map(([subject,target])=>{
   const done=loggedMinutes(logs.filter(l=>l.subject===subject));
   const booked=sum(entries.filter(r=>r.subject===subject).map(r=>available(r)));
   return {subject,target,done,booked,short:Math.max(0,target-done-booked)};
  });
  return {targets,total,actual,logs,segments,far:segments.find(x=>x.subject==='FAR'),
   forecast:actual+sum(segments.map(x=>x.booked)),short:sum(segments.map(x=>x.short))};
 }
 function materials(at=today()){
  const records=rolloverEvidence(at),steps=studyProgressMap(at,records);
  const byId=new Map();
  for(const l of records){if(!byId.has(l.taskId))byId.set(l.taskId,[]);byId.get(l.taskId).push(l)}
  return state.tasks.map(t=>{
   const list=byId.get(t.id)||[],s=steps.get(t.id);
   const auto=!!s&&t.kind!=='past';
   const used=auto?s.minutes:loggedMinutes(list);
   const first=auto?s.left:t.status==='done'?0:Math.max(0,(+t.minutes||0)-used);
   const next=s?.next,stages=s?.stages||[];
   const pending=sum(stages.map(x=>x.left));
   const status=next?'review':!auto&&t.status==='review'?'review':!first?'done':used||t.status==='active'?'active':'todo';
   const scores=list.filter(l=>Number.isFinite(l.accuracy)).sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0));
   return {...t,status,first,used,stages,pending,remaining:first+pending,initial:s?.completed,
    due:auto?next?.due||'':t.due,latest:list.map(l=>l.date).sort().at(-1),accuracy:scores[0]?.accuracy};
  });
 }
 function trail(t){
  if(!t.stages?.length)return '';
  const initial=t.first?'残り '+t.first+'分':(t.initial||'')+' 完了';
  const line=(key,value)=>'<div><span>'+esc(key)+'</span><strong>'+esc(value)+'</strong></div>';
  return '<section class="study-trail">'+line('初回',initial)+t.stages.map((x,i)=>line('復習 '+(i+1),
   x.done?x.done+' 完了':x.due?(x.shorten?'短縮 · ':'')+(x.due<today()?'期限超過 · ':'')+x.due+' ／ 残り '+x.left+'分':(i?'復習 '+i:'初回')+' 完了後に決定')).join('')+
   '<small>前回の実施 '+esc(t.latest||'未記録')+'　直近の正答率 '+(t.accuracy==null?'未記録':t.accuracy+'%')+'</small></section>';
 }
 function pace(){
  const all=materials().filter(t=>t.subject==='FAR'),remaining=sum(all.map(t=>t.remaining));
  const stages=all.flatMap(t=>t.stages);
  const series=['lecture','mcq','tbs'].map(k=>{const a=all.filter(t=>t.kind===k);return [a.filter(t=>!t.first).length,a.length]});
  series.push([stages.filter(s=>s.done).length,stages.length]);
  const done=all.filter(t=>t.status==='done').length;
  const since=shift(today(),-27),logs=state.logs.filter(l=>l.subject==='FAR'&&l.date>=since&&l.date<=today());
  const average=loggedMinutes(logs)/4,days=examDays(state.settings.farExam);
  const need=days?Math.ceil(remaining*7/days):null;
  const estimate=!remaining?today():average>0?shift(today(),Math.ceil(remaining*7/average)):'';
  const extra=need==null?null:Math.max(0,Math.ceil(need-average));
  return {all,done,series,remaining,average,need,estimate,extra};
 }
 function paceView(compact=false){
  const p=pace(),titles=['講義','MCQ 初回','TBS 初回','復習'];
  return '<div class="study-pace">'+(compact?'':'<h3>FAR 教材の進捗予測</h3><div class="study-grid">'+p.series.map(([n,m],i)=>
   '<div><small>'+titles[i]+'</small><b>'+(m?Math.round(n/m*100)+'%':'—')+'</b><small>'+n+' / '+m+(i===3?' 回':' 件')+'</small></div>').join('')+'</div>')+
   '<p>残り '+fmt(p.remaining)+'　／　必要 '+(p.need==null?'期限を確認':fmt(p.need)+' / 週')+'</p>'+
   '<p>直近28日の週平均 '+fmt(Math.round(p.average))+'<br>時間換算の終了予測 '+(p.estimate||'実績不足')+'</p>'+
   (p.extra?'<p class="study-alert">週間の追加目安は '+fmt(p.extra)+' です。</p>':'')+
   '<small>登録済みのFAR教材と全復習の残りを集計。未記録日は0分。日付は復習の間隔・解禁日・休養日を考慮しない時間換算の目安です。</small></div>';
 }
 return {now,duration,accounting,lessons,progress,available,next,remainingText,week,materials,trail,pace,paceView};
})();
