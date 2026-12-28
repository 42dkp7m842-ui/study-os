// REG/TCP study strategy. Allocations are provisional, never counted as completed.
const HYBRID_START='2027-03-01';
function hybridRegDate(){return state.settings.examDates?.REG||'2027-06-27'}
function hybridTcpDate(){return state.settings.examDates?.TCP||'2027-07-25'}
function hybridFinalFarWeek(){return shift(state.settings.farExam,-6)}
function hybridPhase(d){
 if(d<HYBRID_START||d>=hybridTcpDate()||d===state.settings.farExam||d===hybridRegDate())return '';
 if(d<state.settings.farExam)return d<hybridFinalFarWeek()?'preview':'';
 return d<hybridRegDate()?'reg':'tcp';
}
function hybridFarGate(week,now=today()){
 const cutoff=week<now?week:now;
 const logs=state.logs.filter(l=>l.subject==='FAR'&&l.date<cutoff);
 const tasks=state.tasks.filter(t=>t.subject==='FAR');
 const initial=t=>t.status==='done'||(t.initialCompletedOn&&t.initialCompletedOn<cutoff)||logs.filter(l=>l.taskId===t.id&&rolloverInitial(l.title)).reduce((n,l)=>n+(Number(l.minutes)||0),0)>=Math.max(1,Number(t.minutes)||0);
 const ratio=k=>{const all=tasks.filter(t=>t.kind===k);return all.length?all.filter(initial).length/all.length:null};
 const lecture=ratio('lecture'),mcq=ratio('mcq'),tbs=ratio('tbs');
 const scores=logs.filter(l=>Number.isFinite(l.accuracy)&&/ランダム|random|全範囲MCQ/i.test(l.title||'')).sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0)).slice(0,5);
 const accuracy=scores.length?scores.reduce((n,l)=>n+l.accuracy,0)/scores.length:null;
 const prev=shift(week,-7),minutes=logs.filter(l=>l.date>=prev&&l.date<week).reduce((n,l)=>n+(Number(l.minutes)||0),0);
 return {lecture,mcq,tbs,accuracy,minutes,ok:lecture===1&&mcq===1&&tbs!==null&&tbs>=.5&&accuracy!==null&&accuracy>=75&&minutes>=1260};
}
function hybridSlotsForWeek(week,farRows,approved,now=today(),clock=0){
 const start=weekStart(week),days=weekDays(start).filter(d=>d>=now&&hybridPhase(d)&&typeOf(d)!=='off'&&dow(d)!==0);
 if(!days.length)return [];
 const pre=days.some(d=>hybridPhase(d)==='preview');
 const logs=state.logs.filter(l=>l.date>=start&&l.date<=now&&l.date<=shift(start,6));
 const farActual=logs.filter(l=>l.subject==='FAR').reduce((n,l)=>n+(Number(l.minutes)||0),0);
 const farFuture=farRows.filter(r=>r.subject==='FAR'&&(r.date>now||r.date===now&&mins(r.end)>clock)).reduce((n,r)=>n+Math.max(0,mins(r.end)-Math.max(mins(r.start),r.date===now?clock:0)-(r.date===now?rolloverMatched(rolloverEvidence(now),r):0)),0);
 // Do not schedule an actual preview week until its eligibility can be observed.
 if(pre&&(start>weekStart(now)||!hybridFarGate(start,now).ok||farActual+farFuture<1260))return [];
 const phases=['preview','reg','tcp'],out=[];
 const weekUsed=logs.filter(l=>['REG','TCP'].includes(l.subject)).reduce((n,l)=>n+(Number(l.minutes)||0),0);
 const weekBooked=approved.filter(r=>r.date>=now&&weekStart(r.date)===start&&['REG','TCP'].includes(r.subject)).reduce((n,r)=>n+mins(r.end)-mins(r.start),0);
 const weekCap=pre?180:days[0]>='2027-07-01'?1080:1260;
 for(const phase of phases){
  const dates=days.filter(d=>hybridPhase(d)===phase);if(!dates.length)continue;
  const subject=phase==='tcp'?'TCP':'REG';
  const cap=phase==='preview'?180:(dates[0]>='2027-07-01'?1080:1260);
  const used=logs.filter(l=>phase==='preview'?l.subject==='REG'||l.subject==='TCP':l.subject===subject).reduce((n,l)=>n+(Number(l.minutes)||0),0);
  const booked=approved.filter(r=>dates.includes(r.date)&&(r.subject==='REG'||r.subject==='TCP')).reduce((n,r)=>n+mins(r.end)-mins(r.start),0);
  let remaining=Math.max(0,Math.min(cap-used-booked,weekCap-weekUsed-weekBooked-out.reduce((n,r)=>n+mins(r.end)-mins(r.start),0)));
  const isBasic=phase==='preview'||phase==='reg'&&dates[0]<'2027-05-24';
  const registeredLectures=state.tasks.filter(t=>['REG','TCP'].includes(t.subject)&&t.kind==='lecture'&&(phase!=='tcp'||t.subject==='TCP'));
  const lectures=registeredLectures.filter(t=>t.status!=='done');
  const exercise=state.tasks.filter(t=>t.subject===subject&&['mcq','tbs','problem'].includes(t.kind)&&t.status!=='done'&&(phase!=='preview'||t.kind==='mcq'));
  const actual=state.logs.filter(l=>l.date<=now);
  const remainingFor=t=>Math.max(0,(Number(t.minutes)||0)-actual.filter(l=>l.taskId===t.id&&rolloverInitial(l.title)).reduce((n,l)=>n+(Number(l.minutes)||0),0)-approved.filter(r=>r.id===t.id&&r.date>=now).reduce((n,r)=>n+mins(r.end)-mins(r.start),0));
  const lq=lectures.map(t=>({task:t,left:remainingFor(t)})).filter(x=>x.left>0),eq=exercise.map(t=>({task:t,left:remainingFor(t)})).filter(x=>x.left>0);
  let lectureBudget=isBasic?Math.max(0,(phase==='preview'?150:300)-logs.filter(l=>l.subject===subject&&(/Hybrid.*講義/.test(l.title||'')||lectures.some(t=>t.id===l.taskId))).reduce((n,l)=>n+(Number(l.minutes)||0),0)):0;
  if(!registeredLectures.length)lectureBudget=Math.min(lectureBudget,Math.max(0,2250-actual.filter(l=>l.taskId==='hybrid-lecture').reduce((n,l)=>n+(Number(l.minutes)||0),0)));
  let mcqBudget=phase==='preview'?Math.max(0,30-logs.filter(l=>l.subject==='REG'&&!/講義/.test(l.title||'')&&!lectures.some(t=>t.id===l.taskId)).reduce((n,l)=>n+(Number(l.minutes)||0),0)):Infinity;
  // Reserve only existing buffer/released study windows, excluding all fixed
  // appointments, actual FAR allocations, explicit breaks and approved material.
  for(const day of dates){
   if(remaining<=0)break;
   const items=dayItems(day),floor=day===now?Math.max(360,Math.ceil(clock/5)*5):360;
   const windows=combinedRanges(items.filter(e=>e.category==='学習予備').map(e=>({start:e.start,end:e.end})).concat(releasedTimes(day),state.days[day]?.availableTimes||[]));
   const occupied=items.filter(e=>e.category!=='学習予備').map(e=>[mins(e.start),mins(e.end)]).concat(farRows.concat(approved,out).filter(r=>r.date===day).map(r=>[mins(r.start),mins(r.end)]));
   for(const {start,end} of windows){
    for(const [a,b] of gaps(occupied,Math.max(floor,mins(start)),Math.min(1350,mins(end)))){
     let t=a;
     while(t<b&&remaining>0){
      const lecture=lectureBudget>0&&(lq.some(e=>e.left>0)||!registeredLectures.length);
      if(!lecture&&mcqBudget<=0)break;
      const entry=(lecture?lq:eq).find(e=>e.left>0),task=entry?.task;
      const n=Math.min(50,b-t,remaining,lecture?lectureBudget:mcqBudget,entry?.left??Infinity);
      if(n<5)break;
      const title=task?task.name:lecture?'Hybrid講義｜教材順（仮枠）':phase==='preview'?'Hybrid確認MCQ｜学習済み論点（仮枠）':subject+'演習・弱点復習（教材未登録時の仮枠）';
      const id=task?.id||(lecture?'hybrid-lecture':phase==='preview'?'hybrid-check-mcq':'hybrid-'+subject.toLowerCase()+'-practice');
      out.push({date:day,start:hh(t),end:hh(t+n),subject:task?.subject||subject,title,id,kind:'material',hybridPlan:true,repeat:false});
      occupied.push([t,t+n]);remaining-=n;if(lecture)lectureBudget-=n;else mcqBudget-=n;if(entry)entry.left-=n;
      // The window has already had scheduled rests removed. Avoid adding a
      // further long block without a break when a free range is unbroken.
      t+=n+(n===50?10:0);
     }
    }
   }
  }
 }
 return out;
}
function hybridPanel(){
 const gate=hybridFarGate(weekStart(today()));
 const pct=v=>v===null?'未記録':Math.round(v*100)+'%';
 const score=gate.accuracy===null?'未記録':Math.round(gate.accuracy)+'%';
 return '<section class="card"><small class="exec-kicker">REG / TCP STRATEGY</small><h3>3月からの条件付き先行受講</h3><p>3/1〜FAR直前6日間の前まで：週最大3時間（講義150分＋確認MCQ30分）。FARを週21時間確保し、遅れがある週は予備枠をFARに戻します。</p><p>4/26〜5/23：Hybrid残り講義・演習。5/24〜REG受験：REG直前演習。REG受験翌日〜TCP受験：TCP演習・模試。登録済み教材を優先し、未登録時は仮枠を表示。</p><p>REG '+esc(hybridRegDate())+' ／ TCP '+esc(hybridTcpDate())+'（仮受験日）</p><details><summary>先行開始の判定基準・現在地</summary><p>FAR講義 '+pct(gate.lecture)+' / 100%<br>MCQ初回 '+pct(gate.mcq)+' / 100%<br>TBS初回 '+pct(gate.tbs)+' / 50%（主要論点の暫定代理指標）<br>ランダム・全範囲MCQ '+score+' / 75%<br>前週FAR '+fmt(gate.minutes)+' / 21時間</p><p>'+ (gate.ok?'現在の記録は判定基準を満たしています。':'基準未達または記録不足：FAR優先。')+' 未来の週は実績が確定してから割当します。学習時間による消化判定は実際の問題消化率とは異なります。</p></details><p class="fine">予備枠不足時は先行受講を減らします。税理士試験の詳細な時間配分・演習復習の追加枠は別途教材に合わせて調整してください。</p></section>';
}
