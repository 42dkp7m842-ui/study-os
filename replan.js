// The picker's unit of work is a task and a review stage, not a copy of each
// missed row. Dated bookkeeping, holiday and user events have their own keys.
const Replan=(()=>{
 'use strict';
 const span=r=>mins(r.end)-mins(r.start);
 const range=r=>[mins(r.start),mins(r.end)];
 const key=r=>r.sourceKey||JSON.stringify([r.id,rolloverReviewKey(r.title)|| (rolloverOther(r.title)?r.title:'')]);
 const missed=r=>materialPlanStatus(r.date,r)==='未実施';
 const activeTimer=r=>state.timer?.date===r.date&&state.timer?.planStart===r.start;
 const recorded=(r,logs)=>rolloverMatched(logs,r)||materialPlanStatus(r.date,r)==='実施済';
 const timeNow=()=>{const t=new Date();return t.getHours()*60+t.getMinutes()};
 function snapshot(){
  const day=today(),clock=timeNow(),logs=rolloverEvidence(day),model=rolloverState(day,logs,true);
  const rows=planSlots(day).filter(r=>r.date===day),items=dayItems(day);
  const candidates=new Map(),marks=new Map(),reserved=new Map(),credit=new Map(),ahead=new Map(),missedByDay=new Map();
  const add=(r,n,group,from='')=>{
   if(!(n>0)||!r.id||!materialAllowedOn(model.tasks.get(r.id),day))return;
   const k=key(r);
   if(!candidates.has(k))candidates.set(k,{...r,key:k,total:0,group,from});
   candidates.get(k).total+=n;
  };
  const mark=(r,d)=>{
   const k=key(r);
   if(!marks.has(k)||d<marks.get(k))marks.set(k,d);
  };
  function occurrence(r,sourceKey,done){
   const used=credit.get(sourceKey)||0;
   const left=span(r)-done-used;
   if(left<=0)return;
   add({id:r.id,subject:r.subject,title:r.title,sourceKey},left,'missed',r.date);
  }
  const count=(map,k,n)=>map.set(k,(map.get(k)||0)+Math.max(0,n));
  for(const r of rows){
   // Approved imports already reserve their later slots in rolloverState.
   if(r.materialItem&&model.generic.some(x=>x.task.id===r.id))continue;
   if((mins(r.end)>clock&&!missed(r))||activeTimer(r))count(reserved,key(r),span(r)-rolloverMatched(logs,r));
  }
  const past=Object.keys(state.rolloverPlans||{}).filter(d=>d<day).flatMap(d=>rolloverStored(d)?.rows||[]);
  for(const r of past.concat(rows))if(r.sourceKey)count(credit,r.sourceKey,rolloverMatched(logs,r));
  const elapsed=r=>r.date<day||r.date===day&&(mins(r.end)<=clock||r.status==='未実施'||missed(r));
  for(const r of past.concat(rows)){
   if(!elapsed(r)||r.sourceKey||activeTimer(r))continue;
   const done=rolloverMatched(logs,r);
   if(done>=span(r)||materialPlanStatus(r.date,r)==='実施済')continue;
   if(r.id?.startsWith('winter-'))occurrence(r,lessonStatusKey(r.date,r),done);
   else{
    mark(r,r.date);
    if(rolloverInitial(r.title)){
     if(!missedByDay.has(key(r)))missedByDay.set(key(r),new Map());
     count(missedByDay.get(key(r)),r.date,span(r)-done);
    }
   }
  }
  // Replacing a slot removes exactly the selected portion, even when a tail
  // survives. Undo removes the replacement and therefore the missed marker.
  for(const r of past.concat(rows)){
   const prior=r.replaced;
   if(!prior||!rolloverInitial(prior.title)||prior.sourceKey||prior.carryover)continue;
   mark(prior,r.date);
   if(!missedByDay.has(key(prior)))missedByDay.set(key(prior),new Map());
   count(missedByDay.get(key(prior)),r.date,span(r));
  }
  // Retain an unstarted slice removed by a reduced day. Its task can still
  // be booked below, and must never be duplicated in the remaining workload.
  for(const [d,mode] of Object.entries(state.recovery87?.applied||{})){
   if(d>day)continue;
   const counts=new Map();
   for(const r of mode.original||[]){
    if(r.sourceKey||r.materialItem||r.hybridPlan||r.repeat||r.carryover||!rolloverInitial(r.title))continue;
    mark(r,d);
    count(counts,key(r),span(r)-rolloverMatched(logs,r));
   }
   for(const [k,n] of counts){
    if(!missedByDay.has(k))missedByDay.set(k,new Map());
    const days=missedByDay.get(k);
    days.set(d,Math.max(n,days.get(d)||0));
   }
  }
  for(const [d,parked] of Object.entries(state.recovery87?.parked||{}))if(d<=day)for(const a of parked){
   if(dayItems(d).some(e=>e.id===a.id))continue;
   const id=a.category==='簿記論'?'studying-boki':'studying-zai';
   const r={date:d,id,start:a.start,end:a.end,subject:a.category,title:a.name};
   occurrence(r,JSON.stringify([d,id,a.start]),rolloverMatched(logs,r));
  }
  // Accounting blocks are daily occurrences, not one perpetual task. Only
  // revisit days actually captured by this app, never synthetic past weeks.
  const dates=new Set([day,...Object.keys(state.dailyPlans||{}).filter(d=>d<day)]);
  const edits=Object.values(state.agendaEdits||{}).filter(e=>!e.deleted&&e.date<=day);
  for(const e of edits){
   if(accountingSubjects.includes(e.category))dates.add(e.date);
   if(e.materialTaskId&&elapsed(e)&&e.status!=='実施済')mark({id:e.materialTaskId},e.date);
  }
  for(const d of dates){
   const dated=edits.filter(e=>e.date===d&&accountingSubjects.includes(e.category));
   const saved=(state.dailyPlans?.[d]?.current?.tasks||[]).filter(r=>accountingSubjects.includes(r.subject)&&!r.sourceKey);
   const list=d===day?items:dated.concat(saved.filter(r=>!dated.some(e=>e.category===r.subject&&e.start===r.start)));
   for(const a of list){
    const subject=a.category||a.subject;
    if(!accountingSubjects.includes(subject))continue;
    const id=subject==='簿記論'?'studying-boki':'studying-zai';
    const r={date:d,id,start:a.start,end:a.end,subject,title:a.name||a.title||subject};
    if(!a.category&&!dayItems(d).some(e=>e.category===subject&&e.start===r.start))continue;
    if((!elapsed(r)&&a.status!=='未実施')||activeTimer(r)||a.status==='実施済')continue;
    const origin=JSON.stringify([d,id,r.start]);
    occurrence(r,origin,rolloverMatched(logs,r));
   }
  }
  for(const subject of ['FAR','国徴']){
   for(const x of model.reviews[subject])if(x.due<=day)
    add({id:x.task.id,subject,title:x.label+'｜'+x.task.name,due:x.due,repeat:true},x.left,'review',x.due);
   for(const x of model.queues[subject]){
    const t=model.tasks.get(x.task.id),r={id:t.id,subject,title:t.name};
    const from=marks.get(key(r)),started=model.steps.get(t.id).minutes>0||t.status==='active';
    if(!from&&!started&&subject==='国徴'&&day>=accountingStart)continue;
    add(r,x.left,from?'missed':started?'started':'other',from);
   }
  }
  for(const {task:t,left} of model.generic)
   add({id:t.id,subject:t.subject,title:'繰越｜'+t.name,carryover:true},left,'missed',marks.get(key({id:t.id})));
  for(const x of [...model.mock,...model.papers])if(x.due<=day)
   add({id:x.task?.id||x.id,subject:x.task?.subject||'FAR',title:x.label+(x.task?'｜'+x.task.name:''),repeat:true,due:x.due},x.left,'missed',x.due);
  // Self-created errands and missed exercise can be moved intact via the
  // agenda editor. Never turn work, sleep or fixed life events into a backlog.
  const events=new Map([...state.events.filter(e=>e.date<=day).map(e=>({...e,id:'event/'+e.id,manual:true})),
   ...Object.values(state.agendaEdits||{}),...items].map(e=>[e.id,e]));
  for(const e of events.values()){
   if(!e.id||e.deleted||e.actual||e.materialTaskId||!elapsed(e)||e.status==='実施済'||e.status==='一部実施')continue;
   if(!(e.manual&&e.category==='その他'||exercise(e.category)&&(e.status==='未実施'||e.date===day)))continue;
   add({id:e.id,subject:e.category,title:e.name,event:e},span(e),'event',e.date);
  }
  const order=['review','missed','started','event','other'];
  for(const r of Recovery.bookingStatus())if(!r.unavailable)count(ahead,key(r),span(r));
  const list=[...candidates.values()].map(x=>{
    const todayBooked=reserved.get(x.key)||0,future=ahead.get(x.key)||0,booked=todayBooked+future,flag=Recovery.flag(x.key);
    const left=Math.max(0,x.total-booked);
    const initial=logs.filter(l=>l.taskId===x.id&&rolloverInitial(l.title));
    const from=x.from||initial.map(l=>l.date).sort()[0]||'';
    const held=flag==='hold',star=flag==='first';
    let late=0;
    for(const [date,n] of missedByDay.get(x.key)||[]){
     const signed=initial.filter(l=>l.date>date).reduce((s,l)=>s+l.minutes,0);
     late=Math.max(late,n-signed);
    }
    const requested=late?Math.min(left,late):left;
    return {...x,from,held,star,booked,future,todayBooked,left,requested};
   }).sort((a,b)=>Number(!a.left)-Number(!b.left)||Number(a.held)-Number(b.held)||Number(b.star)-Number(a.star)||order.indexOf(a.group)-order.indexOf(b.group)||a.from.localeCompare(b.from));
  return {day,clock,rows,items,logs,list};
 }
 function windows(data,x){
  const {day,clock,rows,items,logs}=data;
  if(!x.left||winterRest(day)||!x.event&&!winterBreak(day)&&(typeOf(day)==='off'||dow(day)===0&&state.settings.sundayProtected&&!weekendLearning(day)))return [];
  const busy=items.filter(e=>!studyCategory(e.category)||e.manual||e.custom||e.legacy||e.actual||(e.status&&e.status!=='予定')||x.event).map(range).concat(rows.map(range));
  for(const l of logs)if(l.date===day&&l.planStart)busy.push([mins(l.planStart),mins(l.planStart)+Number(l.minutes)]);
  const choices=[];
  for(const [a,b] of gaps(busy,Math.max(360,clock),1380)){
   if(b-a<(x.event?x.left:Math.min(5,x.left)))continue;
   choices.push({a,b,type:'free',max:Math.min(b-a,x.left,x.event?x.left:50)});
  }
  if(!x.event)for(const r of rows){
   if(mins(r.start)<clock||r.recast&&r.sourceKey||r.pickId||r.pickTail||r.materialItem||r.hybridPlan||r.carryover||key(r)===x.key)continue;
   if(recorded(r,logs)||activeTimer(r)||missed(r)||r.id?.startsWith('mock-'))continue;
   if(items.some(e=>e.start<r.end&&e.end>r.start&&(e.manual||e.custom||e.legacy||e.actual||e.status&&e.status!=='予定')))continue;
   if(logs.some(l=>l.date===day&&l.planStart&&l.planStart<r.end&&mins(l.planStart)+l.minutes>mins(r.start)))continue;
   choices.push({a:mins(r.start),b:mins(r.end),type:'swap',row:r,max:Math.min(span(r),x.left)});
  }
  return choices.sort((a,b)=>Number(a.type==='swap')-Number(b.type==='swap')||a.a-b.a);
 }
 const identity=r=>r?JSON.stringify([r.date,r.start,r.end,r.id,r.title||r.name,r.kind||r.category]):'';
 function storeRows(day,rows){
  const prior=JSON.stringify(state);
  if(!rolloverValidRows(day,rows.filter(r=>!r.materialItem))||rows.length>300)return false;
  captureRolloverPlan(day,rows.slice().sort((a,b)=>a.start.localeCompare(b.start)));
  if(save())return true;
  state=JSON.parse(prior);weekCache.clear();return false;
 }
 function assign(day,choice,w,start,n){
  const data=snapshot(),x=data.list.find(r=>r.key===choice.key);
  if(day!==data.day||!x?.left||!Number.isInteger(n)||n<1||!Number.isInteger(start)||!w)return false;
  if(w.type==='free'&&start>=w.a&&start<data.clock&&data.clock+n<=w.b)start=data.clock;
  const fit=windows(data,x).find(v=>v.type===w.type&&identity(v.row)===identity(w.row)&&start>=v.a&&start+n<=v.b&&n<=v.max&&(v.type==='free'||start===v.a));
  if(!fit||x.held)return false;
  const period={date:day,start:hh(start),end:hh(start+n)};
  if(x.event){
   if(n!==x.left||identity(x.event)!==identity(choice.event))return false;
   return agendaWrite(()=>{state.agendaEdits[x.id]={...x.event,...period,origin:x.event.origin||x.event.date,custom:true,status:'予定'}});
  }
  const old=fit.row,pickId=uid();
  const picked={...period,id:x.id,title:x.title,subject:x.subject,kind:old?.kind||'available',pickId,repeat:!!x.repeat,
   due:x.due,sourceKey:x.sourceKey,carryover:x.carryover,replaced:old};
  const rows=data.rows.filter(r=>r!==old);
  if(old&&picked.end<old.end)rows.push({...old,start:picked.end,pickTail:pickId});
  rows.push(picked);
  return storeRows(day,rows);
 }
 function canUndo(r,data){
  if(!r.pickId||data.day!==r.date||recorded(r,data.logs)||activeTimer(r))return false;
  if(!r.replaced||r.replaced.end===r.end)return true;
  const tail=data.rows.find(t=>t.pickTail===r.pickId);
  return !!tail&&!recorded(tail,data.logs)&&!activeTimer(tail)&&tail.start===r.end&&tail.end===r.replaced.end;
 }
 function undo(id){
  const data=snapshot(),r=data.rows.find(r=>r.pickId===id);
  if(!r||!canUndo(r,data))return false;
  const rows=data.rows.filter(t=>t!==r&&t.pickTail!==id);
  if(r.replaced)rows.push(r.replaced);
  return storeRows(data.day,rows);
 }
 function button(){
  return '<button type="button" class="secondary replan-open" onclick="Replan.open()" aria-haspopup="dialog"><span>未完了から今日に割り当て</span><span aria-hidden="true">›</span></button>';
 }
 function open(){
  if(selected!==today())go('today');
  const saved=localStorage.getItem(KEY),data=snapshot(),dialog=document.createElement('dialog');
  const unchanged=()=>saved===localStorage.getItem(KEY)&&data.day===today();
  dialog.className='agenda-dialog exec-sheet replan';
  dialog.setAttribute('aria-labelledby','replan-heading');
  dialog.innerHTML=`<div class="exec-sheet-head"><small class="exec-kicker">${esc(data.day.slice(5).replace('-',' / '))}　今日の予定</small><button type="button" class="secondary exec-sheet-close" autofocus><span aria-hidden="true">×</span>閉じる</button></div>
   <h2 id="replan-heading">未完了から選ぶ</h2><div class="replan-content"></div>`;
  const root=dialog.querySelector('.replan-content');
  const close=()=>{dialog.close();dialog.remove()};
  dialog.querySelector('.exec-sheet-close').onclick=close;
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  const finish=(success,message,start)=>{
   if(!success){root.querySelector('[role=alert]').textContent='時刻や予定が変わったか、保存できませんでした。再読み込みして予定を確認してください。';return}
   close();render();
   const area=document.querySelector('.replan-open');
   if(area){
    const note=document.createElement('p');note.className='replan-note';note.setAttribute('role','status');note.textContent=message;
    area.after(note);
    const field=Array.from(document.querySelectorAll('.quick-status')).find(f=>f.dataset.start===start&&f.dataset.date===today());
    (field?.closest('.timetable-entry')||area).scrollIntoView({block:'center'});
   }
  };
  const labels={review:'復習',missed:'未実施・一部実施',started:'進行中',event:'その他の予定',other:'ほかの未完了教材'};
  let filter='',query='';
  function choose(){
   const picks=data.rows.filter(r=>r.pickId&&canUndo(r,data));
   const pending=data.list.filter(x=>x.left&&!x.held),booked=data.list.filter(x=>!x.left&&x.booked&&x.group!=='other'&&!picks.some(p=>key(p)===x.key));
   const groups=[...new Set(pending.map(x=>x.group))];
   root.innerHTML=`<p class="fine">今日の予定と先の予約を引いた、追加できる時間です。</p><button class="secondary" type="button" data-manage>複数選択・明日以降・優先度と保留</button><p class="fine">保留中の項目は管理画面から再開できます。</p>
    ${picks.length?`<section class="replan-picks"><h3>今日に割り当てた予定</h3>${picks.map((r,i)=>`<div><span><small>${esc(r.start)}–${esc(r.end)}</small>${esc(r.title)}</span><button type="button" class="secondary" data-undo="${i}">取消</button></div>`).join('')}</section>`:''}
    <p role="alert"></p>${pending.length?`<div class="replan-controls"><input type="search" aria-label="未完了を検索" placeholder="教材・予定を検索"><select aria-label="表示する未完了"><option value="">すべて</option>${groups.map(g=>`<option value="${g}">${labels[g]}</option>`).join('')}</select></div>`:''}
    <div class="replan-list"></div>
    ${booked.length?`<details><summary>割当済み（${booked.length}）</summary>${booked.map(x=>`<p>${esc(x.title)} · ${x.booked}分</p>`).join('')}</details>`:''}`;
   root.querySelector('[data-manage]').onclick=()=>{close();Recovery.manage()};
   root.querySelectorAll('[data-undo]').forEach(el=>el.onclick=()=>{
    const r=picks[Number(el.dataset.undo)];finish(unchanged()&&undo(r.pickId),'割り当てを取り消しました。',r.start);
   });
   const list=root.querySelector('.replan-list');
   const show=()=>{
    const matches=pending.filter(x=>(!filter||x.group===filter)&&(x.subject+' '+x.title).toLowerCase().includes(query.trim().toLowerCase()));
    list.innerHTML=groups.map(g=>{
     const group=matches.filter(x=>x.group===g);
     if(!group.length)return '';
     const content=group.map(x=>`<button type="button" class="secondary replan-item" data-candidate="${pending.indexOf(x)}">
      <span><small>${esc(x.subject)}${x.from?' · '+esc(x.from.slice(5).replace('-','/'))+(g==='review'?' 期限':' の予定'):''}${x.todayBooked?' · 今日 '+x.todayBooked+'分予定':''}${x.future?' · 明日以降 '+x.future+'分予約':''}</small>
      <b>${x.star?'★ ':''}${esc(x.title)}</b></span><strong>${x.left}分 <span aria-hidden="true">›</span></strong></button>`).join('');
     return g==='other'&&!filter&&!query&&matches.length>group.length?`<details><summary>${labels[g]}（${group.length}）</summary>${content}</details>`:`<h3>${labels[g]} <small>${group.length}件</small></h3>${content}`;
    }).join('')||`<p class="fine">${pending.length?'条件に合う予定がありません。':'追加できる未完了の予定はありません。'}</p>`;
    list.querySelectorAll('[data-candidate]').forEach(el=>el.onclick=()=>edit(pending[Number(el.dataset.candidate)]));
   };
   const input=root.querySelector('input'),select=root.querySelector('select');
   if(input){input.value=query;input.oninput=()=>{query=input.value;show()};select.value=filter;select.onchange=()=>{filter=select.value;show()}}
   show();dialog.scrollTop=0;
  }
  function edit(x){
   const choices=windows(data,x);
   const isOff=winterRest(data.day)||!winterBreak(data.day)&&!x.event&&(typeOf(data.day)==='off'||dow(data.day)===0&&state.settings.sundayProtected&&!weekendLearning(data.day));
   root.innerHTML=`<button type="button" class="secondary replan-back">‹ 一覧に戻る</button>
    <h3>${esc(x.title)}</h3><p class="fine">${esc(x.subject)} · 残り${x.total}分${x.booked?'（予約済み '+x.booked+'分）':''}</p>
    ${choices.length?`<form><label>割り当て先<select name="place">${choices.map((v,i)=>`<option value="${i}">${hh(v.a)}–${hh(v.b)}　${v.row?'入れ替え · '+esc(v.row.title):'空き時間'}</option>`).join('')}</select></label>
    <div class="replan-time"><label>開始<input type="time" name="start" required></label><label>時間（分）<input type="number" name="minutes" min="1" step="1" inputmode="numeric" required></label></div>
    <p class="replan-preview" aria-live="polite"></p><p class="fine replan-info"></p>
    <button type="submit" class="replan-apply">今日に割り当てる</button></form>`:
    `<p class="replan-preview">${isOff?'今日は学習を入れない設定です。休養の予定を維持します。':'今日の残り時間に使える枠がありません。予定を調整してから、もう一度お試しください。'}</p>`}
    <p role="alert"></p>`;
   dialog.scrollTop=0;
   const back=root.querySelector('.replan-back');back.onclick=choose;back.focus({preventScroll:true});
   if(!choices.length)return;
   const form=root.querySelector('form'),{place,start,minutes}=form.elements;
   const choice=()=>choices[Number(place.value)];
   function update(){
    const w=choice(),a=mins(start.value),n=Number(minutes.value),max=Math.min(w.max,w.b-a);
    const ok=Number.isInteger(n)&&a>=w.a&&n>=1&&n<=max;
    if(Number.isFinite(max))minutes.max=Math.max(1,max);
    root.querySelector('.replan-preview').textContent=ok?hh(a)+'–'+hh(a+n)+' に '+n+'分'+(x.left>n?'　未割当 '+(x.left-n)+'分':''):'選択した枠に収まるように指定してください。';
    root.querySelector('.replan-info').textContent=w.row?'「'+w.row.title+'」の先頭'+(ok?n:'')+'分と入れ替えます。'+(w.row.id.startsWith('winter-')?'年末年始の学習枠の内容だけを変更します。':'元の教材の未実施分は、次の学習枠から再配分します。'):x.event?'元の予定をこの時間に移動します。直前の移動は「予定の調整・振替」から取り消せます。':'既存の予定はそのままです。空き時間への追加は1枠50分までです。';
    form.querySelector('[type=submit]').disabled=!ok;
   }
   place.onchange=()=>{
    const w=choice();start.value=hh(w.a);start.min=start.value;start.max=hh(w.b-(x.event?x.left:1));
    start.disabled=!!w.row;minutes.value=w.max;minutes.disabled=!!x.event;update();
   };
   start.oninput=minutes.oninput=update;
   place.onchange();
   form.onsubmit=e=>{
    e.preventDefault();const a=mins(start.value),n=Number(minutes.value);
    const w=choice(),at=w.type==='free'?Math.max(a,timeNow()):a;
    if(!unchanged()){root.querySelector('[role=alert]').textContent='予定が更新されました。閉じて最新の予定を確認してください。';return}
    if(at+n>w.b||w.type==='swap'&&timeNow()>w.a){
     Object.assign(data,snapshot());edit(x);
     root.querySelector('[role=alert]').textContent='時間が経過したため候補を更新しました。新しい時間帯を確認してください。';return;
    }
    finish(assign(data.day,x,w,at,n),hh(at)+'–'+hh(at+n)+' に割り当てました。',hh(at));
   };
  }
  document.body.append(dialog);choose();dialog.showModal();
 }
 return {button,open,snapshot,windows,assign,undo,key};
})();
