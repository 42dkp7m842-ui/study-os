// Transactional changes to the schedule. Project first and recheck before writing.
// Only explicit user choices and dated reservations are stored, never earned progress.
const Recovery=(()=>{
 const modes=['通常稼働','縮小稼働','最低稼働','復旧モード','休養'];
 const labels=['通常に戻す','縮小 · 25分','最低限','復旧 · 自動再編成','休養 · 翌日以降へ'];
 const held=k=>flag(k)==='hold';
 const flag=k=>state.recovery87?.flags?.[k]||'';
 const settings=()=>state.recovery87??={};
 const mode=d=>state.management?.days?.[d]?.mode||modes[0];
 const limited=d=>[1,2,4].includes(modes.indexOf(mode(d)))&&!!state.recovery87?.applied?.[d];
 const off=d=>winterRest(d)||!winterBreak(d)&&(typeOf(d)==='off'||dow(d)===0&&state.settings.sundayProtected&&!weekendLearning(d));
 const span=r=>mins(r.end)-mins(r.start);
 const total=a=>a.reduce((n,r)=>n+span(r),0);
 const key=r=>Replan.key(r);
 const range=r=>[mins(r.start),mins(r.end)];
 const overlaps=(a,b)=>a.start<b.end&&a.end>b.start;
 const autoItem=e=>studyCategory(e.category)&&!e.manual&&!e.custom&&!e.actual&&!e.legacy&&(!e.status||e.status==='予定');
 const eligible=x=>x.left&&!x.held&&x.group!=='other';
 function filterQueues(model){
  if(!state.recovery87?.flags)return;
  const sort=(rows,asRow)=>{
   const rank=x=>flag(key(asRow(x)))==='first'?0:1;
   return rows.filter(x=>!held(key(asRow(x)))).sort((x,y)=>rank(x)-rank(y));
  };
  for(const s of ['FAR','国徴']){
   model.queues[s]=sort(model.queues[s],x=>({id:x.task.id,title:x.task.name}));
   model.reviews[s]=sort(model.reviews[s],x=>({id:x.task.id,title:x.label}));
  }
  model.generic=sort(model.generic,x=>({id:x.task.id,title:'繰越｜'+x.task.name}));
  for(const r of [...model.mock,...model.papers])if(held(key({id:r.id||r.task.id,title:r.label+(r.task?'｜'+r.task.name:'')})))r.left=0;
 }
 function retainMode(day,rows,locked){
  if(!limited(day))return rows;
  const keep=dayItems(day).filter(e=>studyCategory(e.category)&&!autoItem(e));
  return rows.filter(r=>locked.includes(r)||keep.some(e=>overlaps(e,r)));
 }
 function upcoming(){
  return (state.recovery87?.reservations||[]).filter(r=>r.date>today()).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
 }
 function reservations(now,end,model,evidence,old){
  const out=new Map();
  for(const r of state.recovery87?.reservations||[]){
   if(r.date<now||r.date===now&&old||off(r.date))continue;
   if(!materialAllowedOn(model.tasks.get(r.id),r.date)||!currentLessonValid(r,model,evidence,r.date))continue;
   if(dayItems(r.date).some(e=>!autoItem(e)&&overlaps(r,e)))continue;
   const rows=out.get(r.date)||[];
   if(!rows.some(x=>overlaps(x,r))){rows.push(r);out.set(r.date,rows)}
  }
  return out;
 }
 // Reserve outstanding minutes at most once across calendar pages. A changed or
 // completed task shrinks or invalidates a reservation without deleting any logs.
 function reserveAhead(plan,model,now,evidence){
  const result=new Map();
  for(const [date,rows] of [...plan].sort(([a],[b])=>a.localeCompare(b))){
   if(date<=now)continue;
   const reserved=[];
   for(const r of rows.slice().sort((a,b)=>a.start.localeCompare(b.start))){
    const gap=rolloverReviewKey(r.title);
    const pool=r.sourceKey?null:r.carryover?model.generic:gap?(model.reviews[r.subject]||[]).filter(e=>e.label===gap+'日後復習'):
     r.id.startsWith('mock-')?model.mock:r.subject==='国徴'&&rolloverOther(r.title)?model.papers.filter(e=>r.title.startsWith(e.label)):model.queues[r.subject];
    const n=pool?Math.min(span(r),pool.filter(e=>(e.task?.id||e.id)===r.id).reduce((s,e)=>s+e.left,0)):span(r);
    if(n<=0)continue;
    const piece={...r,end:hh(mins(r.start)+n)};
    reserved.push(piece);rolloverForecast(model,piece,evidence,0);
   }
   result.set(date,reserved)
  }
  return result;
 }
 function bookingStatus(){
  const weeks=new Map();
  return upcoming().map(r=>{
   const w=weekStart(r.date);
   if(!weeks.has(w))weeks.set(w,planSlots(w));
   const live=weeks.get(w).find(e=>e.date===r.date&&e.pickId===r.pickId);
   return live||{...r,unavailable:true};
  });
 }
 function current(d,clock=Study.now()){
  const rows=planSlots(d).filter(r=>r.date===d),items=dayItems(d),logs=rolloverEvidence(today());
  return {rows,items,logs,day:d,clock:d===today()?clock:360};
 }
 function fixed(data,r){
  return !!(r.materialItem||r.hybridPlan||r.carryover||r.pickId||r.pickTail||r.id?.startsWith('mock-')||
   r.repeat&&!rolloverReviewKey(r.title)||rolloverMatched(data.logs,r)||['未実施','実施済','一部実施'].includes(materialPlanStatus(r.date,r))||
   data.items.some(e=>!autoItem(e)&&overlaps(e,r))||
   state.timer?.date===r.date&&state.timer?.planStart===r.start);
 }
 function part(x,d,a,n){
  return {id:x.id,subject:x.subject,title:x.title,date:d,start:hh(a),end:hh(a+n),kind:'available',
   ...(x.sourceKey?{sourceKey:x.sourceKey}:{}),...(x.due?{due:x.due}:{}),...(x.repeat?{repeat:true}:{}),...(x.carryover?{carryover:true}:{})};
 }
 function openTimes(data,frozen=[],allowExisting=false){
  const blocked=data.items.filter(e=>!autoItem(e)).map(range).concat(frozen.map(range));
  const work=data.rows.filter(r=>!frozen.includes(r)).map(range);
  if(!allowExisting)blocked.push(...work);
  for(const l of data.logs)if(l.date===data.day&&l.planStart)
   blocked.push([mins(l.planStart),mins(l.planStart)+Number(l.minutes)]);
  return gaps(blocked,Math.max(360,data.clock),1380);
 }
 // Rebuilding keeps fixed appointments, measured rows, hand picks, pre-approved items,
 // explicit breaks and the original unmodified snapshot. Future automated study is flexible.
 function propose(index=3,limit=5,data=Replan.snapshot()){
  const d=data.day,clock=data.clock,original=state.dailyPlans?.[d]?.original?.tasks||[];
  const amount=loggedMinutes(state.logs.filter(l=>l.date===d)),baseline=total(original);
  const roomFor=(a,b)=>{let n=b-a;return Math.floor(n/60)*50+Math.min(50,n%60)};
  const empty={day:d,index,limit,clock,amount,baseline,rows:data.rows,parked:[],placed:[],missed:0,carry:0,room:0};
  if(state.timer||off(d))return {...empty,error:state.timer?'先に計測を終了してください。':'今日は学習を入れない日です。日程タイプと休養設定を維持します。'};
  const prev=state.recovery87?.applied?.[d],originalRows=prev?.original||data.rows;
  const rows=data.rows.filter(r=>mins(r.end)<=clock||fixed(data,r));
  const oldPark=state.recovery87?.parked?.[d]||[];
  const accounts=data.items.filter(e=>accountingSubjects.includes(e.category)).concat(oldPark.filter(p=>!data.items.some(e=>e.id===p.id)));
  const parked=[1,2,4].includes(index)?accounts.filter(e=>!e.manual&&!e.custom&&!e.legacy&&!e.actual&&!e.status&&mins(e.end)>clock&&
    !state.logs.some(l=>l.date===d&&l.planStart===e.start&&l.subject===e.category)):[];
  const items=data.items.filter(e=>!accountingSubjects.includes(e.category)).concat(accounts.filter(e=>!parked.includes(e)));
  const active=rows.filter(r=>mins(r.end)>clock);
  const lockedN=active.reduce((n,r)=>n+Study.available(r),0);
  const free=openTimes({...data,items},rows,true).map(([a,b])=>{
   const study=items.filter(e=>accountingSubjects.includes(e.category)).concat(rows);
   if(study.some(r=>mins(r.end)===a))a+=10;
   if(study.some(r=>mins(r.start)===b))b-=10;
   return [a,b]
  }).filter(([a,b])=>b-a>=5);
  const room=free.reduce((s,[a,b])=>s+roomFor(a,b),0);
  const remain=originalRows.filter(r=>mins(r.end)>clock&&!fixed(data,r)&&!held(key(r))&&!active.some(x=>x.start===r.start&&x.id===r.id));
  const pool=[],seen=new Map(),progress=studyProgressMap(d,data.logs);
  const model={steps:progress,tasks:new Map(state.tasks.map(t=>[t.id,t])),generic:[]};
  const pending=new Map(data.list.map(x=>[x.key,x]));
  function offer(x,n,rank){
   if(!n||n<1||!x.id||held(key(x)))return;
   const k=key(x),entry=seen.get(k);
   if(flag(k)==='first')rank=-1;
   if(pending.has(k))n=Math.min(n,pending.get(k).total-pending.get(k).future-active.filter(r=>key(r)===k).reduce((v,r)=>v+Study.progress(r).left,0));
   if(n<1)return;
   if(entry){entry.n=Math.max(entry.n,n);entry.rank=Math.min(entry.rank,rank);return}
   const e={x,n,rank};pool.push(e);seen.set(k,e);
  }
  const remaining=new Map();
  for(const r of remain){
   if(!currentLessonValid(r,model,data.logs,d))continue;
   const k=key(r);remaining.set(k,(remaining.get(k)||0)+span(r));
   const step=progress.get(r.id),max=step?(rolloverReviewKey(r.title)?step.next?.left||0:step.left):Infinity;
   const locked=active.filter(v=>key(v)===k).reduce((n,v)=>n+Study.progress(v).left,0);
   offer(r,Math.min(remaining.get(k),max-locked),r.repeat?1:4);
  }
  const overdue=data.list.filter(x=>eligible(x)&&!x.event&&!parked.some(p=>p.name===x.title)&&!oldPark.some(p=>p.name===x.title));
  for(const x of overdue){
   const observed=data.rows.filter(r=>key(r)===x.key&&(mins(r.end)<=clock||materialPlanStatus(d,r)==='未実施'));
   const missing=observed.reduce((s,r)=>s+Math.max(0,span(r)-rolloverMatched(data.logs,r)),0);
   const n=Math.min(x.left,missing||x.requested);
   const rank=x.star?-1:x.group==='review'?0:x.group==='missed'?2:3;
   if(index!==0)offer(x,n+(remaining.get(x.key)||0),rank);
  }
  if(index!==0)pool.sort((a,b)=>a.rank-b.rank||(a.x.due||a.x.from||'').localeCompare(b.x.due||b.x.from||''));
  const scheduled=total(remain),missed=Math.max(0,baseline-amount-scheduled-lockedN-
   items.filter(e=>accountingSubjects.includes(e.category)&&mins(e.end)>clock).reduce((s,e)=>s+span(e),0));
  const want=index===0?scheduled:index===1?25:index===2?limit:index===4?0:scheduled+Math.max(missed,Math.min(50,overdue.reduce((s,x)=>s+x.left,0)));
  let budget=want;
  const placed=[];
  if(index===0){
   for(const r of remain){
    const e=seen.get(key(r)),a=Math.max(clock,mins(r.start)),n=Math.min(e?.n||0,mins(r.end)-a);
    if(n<=0)continue;
    const piece={...r,start:hh(a),end:hh(a+n),recast:true};
    if(items.some(x=>!autoItem(x)&&overlaps(x,piece))||rows.concat(placed).some(x=>overlaps(x,piece)))continue;
    placed.push(piece);e.n-=n;
   }
  }else for(const [a,b] of free){
   if(!budget)break;
   let cursor=a,streak=0;
   const end=b;
   while(cursor<end&&budget>0){
    const e=pool.find(x=>x.n>0);if(!e)break;
    const n=Math.min(end-cursor,50-streak,budget,e.n);
    if(n<Math.min(5,e.n,budget))break;
    const r=part(e.x,d,cursor,n);
    placed.push({...r,recast:true,kind:'required'});
    e.n-=n;cursor+=n;streak+=n;budget-=n;
    if(streak===50){cursor+=10;streak=0}
   }
  }
  const result=rows.concat(placed).sort((a,b)=>a.start.localeCompare(b.start));
  const openAccount=items.filter(e=>accountingSubjects.includes(e.category)&&mins(e.end)>clock&&e.status!=='実施済'&&e.status!=='未実施');
  const accountN=openAccount.reduce((s,e)=>s+Study.available({date:d,id:e.category==='簿記論'?'studying-boki':'studying-zai',account:e.id,start:e.start,end:e.end,status:e.status}),0);
  const planned=lockedN+total(placed)+accountN;
  return {...empty,rows:result,parked,placed,originalRows,missed,planned,lockedN,room:room+lockedN+accountN,carry:Math.max(0,baseline-amount-planned)};
 }
 function transaction(change){
  const prior=JSON.stringify(state);
  try{
   if(change()!==false&&save())return true;
  }catch(e){console.warn('Schedule change rejected',e)}
  state=JSON.parse(prior);weekCache.clear();return false;
 }
 function apply(p){
  if(p.error||p.day!==today()||p.clock!==Study.now()||state.timer||off(today()))return false;
  const d=p.day;
  return transaction(()=>{
   const store=settings();
   (store.parked??={})[d]=p.parked;
   (store.applied??={})[d]={original:p.originalRows,limit:p.limit};
   if(!p.index)delete store.applied[d];
   const mg=state.management??={};mg.weeks??={};
   ((mg.days??={})[d]??={}).mode=modes[p.index];
   weekCache.clear();
   if(p.rows.length>300||!rolloverValidRows(d,p.rows.filter(r=>!r.materialItem)))return false;
   captureRolloverPlan(d,p.rows);
  });
 }
 function start(at,limit){
  const r=Study.next(today());if(!r||r.start!==at){render();return}
  startTimer(r.id,r.subject,r.start,limit||50);
 }
 function skip(at){
  const r=Study.next(today());if(!r||r.start!==at){render();return}
  if(!confirm(r.title+' を今回はスキップしますか？ 入力済みの実績は残ります。'))return;
  const item=r.account||r.materialItem||'';
  saveTimetableStatus({dataset:{date:today(),key:item||lessonStatusKey(today(),r),item,task:r.id,subject:r.subject,title:r.title,start:r.start,end:r.end},value:'未実施'});
 }
 function quickTimes(index,limit){
  return '<div class="restart-options" role="group" aria-label="組み直す時間の目安">'+[5,10,15,25].map(n=>`<button type="button" data-minutes="${n}" aria-pressed="${index===2&&n===limit||index===1&&n===25}"><b>${n}</b>分</button>`).join('')+'</div>';
 }
 function home(){
  const {list}=Replan.snapshot(),todo=list.filter(eligible),n=todo.reduce((s,x)=>s+x.requested,0);
  const selectable=!off(today())&&!state.timer;
  return `<section class="restart-panel">
    <div class="restart-heading"><h3>今日の予定を立て直す</h3><button class="secondary" onclick="Recovery.manage()">未完了 ${todo.length}件 ›</button></div>
    ${selectable?`<p>今から学習に使える時間は？</p><div class="restart-options">${[5,10,15,25].map(t=>`<button aria-label="${t}分の案を見る" type="button" onclick="Recovery.shortPlan(${t})"><b>${t}</b>分</button>`).join('')}</div><small>時間を選ぶと変更案が開きます。適用するまで予定は変わりません。</small>`:`<p>${state.timer?'計測を終えると時間を選べます。':'休養日は予定を増やさず、未完了の内容を確認できます。'}</p>`}
    <button type="button" class="secondary restart-more" onclick="Recovery.open()"><span>${n?'未割当 '+fmt(n)+'　·　':''}調整方法をすべて見る</span><span aria-hidden="true">→</span></button>
   </section>`;
 }
 function shortPlan(n){
   if(![5,10,15,25].includes(n))return;
   open(n===25?1:2,n===25?5:n);
 }

 function sheet(title){
  const el=document.createElement('dialog');
  el.className='agenda-dialog exec-sheet replan recovery-sheet';el.setAttribute('aria-labelledby','rec-title');
  el.innerHTML=`<div class="exec-sheet-head"><small class="exec-kicker">TODAY　/　${today()}</small><button type="button" autofocus class="secondary exec-sheet-close">× 閉じる</button></div><h2 id="rec-title">${esc(title)}</h2><div class="rec-body"></div><p role="alert"></p>`;
  const root=el.querySelector('.rec-body'),saved=localStorage.getItem(KEY),d=today();
  const close=()=>{el.close();el.remove()};
  const warn=s=>el.querySelector('[role=alert]').textContent=s;
  const fresh=()=>{if(saved===localStorage.getItem(KEY)&&d===today()&&!state.timer&&(!saved||saved===JSON.stringify(state)))return true;warn('時刻・実績または計測状態が変わりました。閉じて最新の予定を確認してください。');return false};
  const finish=ok=>{if(!ok)return warn('保存できませんでした。予定の重複や空き時間を確認してください。');close();go('today')};
  el.querySelector('button').onclick=close;el.addEventListener('cancel',e=>{e.preventDefault();close()});
  document.body.append(el);el.showModal();
  return {el,root,close,fresh,warn,finish};
 }
 const lines=rows=>rows.map(r=>`<div><span>${esc(r.date.slice(5).replace('-','/'))}　${esc(r.start)}–${esc(r.end)}</span><b>${esc(r.title||r.name)}</b></div>`).join('');
 function open(index=3,initialLimit=5){
  if(selected!==today()||tab!=='today')go('today');
  const ui=sheet('今日の予定を立て直す'),root=ui.root;
  let limit=initialLimit;
  function paint(){
   const p=propose(index,limit);
   root.innerHTML=`<div class="restart-preview"><strong>変更案</strong><span>まだ適用されていません</span></div>
   ${p.error?'':quickTimes(index,limit)}
   <div class="study-grid compact">${[['当初の予定',p.baseline],['実績',p.amount],['当初目標の残り',Math.max(0,p.baseline-p.amount)],['変更後の残り',p.planned||0]].map(([k,n])=>'<div><small>'+k+'</small><b>'+n+'分</b></div>').join('')}</div>
   <label>今日の稼働モード<select id="rec-mode">${labels.map((k,i)=>'<option value="'+i+'" '+(i===index?'selected':'')+'>'+k+'</option>').join('')}</select></label>
   ${index===2?'<label>最低限の時間<select id="rec-limit">'+[5,10,15].map(n=>'<option '+(n===limit?'selected':'')+' value="'+n+'">'+n+'分</option>').join('')+'</select></label>':''}
   ${p.error?'<p>'+esc(p.error)+'</p>':`<p class="replan-preview">学習可能時間は最大 ${p.room}分<br>組み直す時間 ${total(p.placed)}分　／　繰り越し目安 ${p.carry}分</p>
   <div class="rec-lines">${lines(p.placed)||'<p>新しく入る学習枠はありません。</p>'}</div>${p.planned>total(p.placed)?'<p class="fine">固定の学習予定 '+(p.planned-total(p.placed))+'分はそのままです。</p>':''}<small>実績、手で割り当てた予定、承認済み教材、生活予定と休憩は維持します。繰越分は当初目標との差です。簿記論・財表は未完了一覧から選べます。</small>
   <button class="rec-apply">${[1,2].includes(index)?'この変更案を適用':labels[index]+'を適用'}</button>`}
   <div class="rec-links"><button class="secondary" data-list>未完了から選ぶ</button><button class="secondary" data-edit>時間を指定して振替</button></div>`;
   for(const btn of root.querySelectorAll('[data-minutes]'))btn.onclick=()=>{
    const n=Number(btn.dataset.minutes);index=n===25?1:2;limit=n===25?5:n;
    paint();root.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
   };
   root.querySelector('#rec-mode').onchange=e=>{index=+e.target.value;paint()};
   const n=root.querySelector('#rec-limit');if(n)n.onchange=e=>{limit=+e.target.value;paint()};
   root.querySelector('[data-list]').onclick=()=>{ui.close();manage()};
   root.querySelector('[data-edit]').onclick=()=>{ui.close();const e=document.querySelector('#daily-op-3 details');if(e){e.open=true;e.scrollIntoView({block:'start'})}};
   const applyBtn=root.querySelector('.rec-apply');
   if(applyBtn)applyBtn.onclick=()=>{
    if(!ui.fresh())return;
    const next=propose(index,limit);
    if(JSON.stringify(next.rows)!==JSON.stringify(p.rows)||JSON.stringify(next.parked)!==JSON.stringify(p.parked)||next.error){paint();ui.warn('最新の空き時間に合わせました。内容を確認してください。');return}
    const ok=apply(next);if(ok)window.DailyGuideLink?.reflectMode?.(index);ui.finish(ok)
   };
  }
  paint()
 }


 // First fit in a genuine gap, then in unstarted automatic lessons. Never displace
 // another selection, a manual event, a timed session or a scheduled rest.
 function batch(keys,when,data=Replan.snapshot(),amounts={}){
  const d=data.day,end=weekDays(d)[6],tomorrow=shift(d,1);
  const days=when==='today'?[d]:when==='tomorrow'?[tomorrow]:weekDays(d).filter(k=>k>=d&&k<=end);
  const queue=data.list.filter(x=>keys.includes(x.key)&&x.left&&!x.held).map(x=>{
   const value=Number(amounts[x.key]??x.requested);
   const n=x.event?x.left:Number.isInteger(value)&&value>0?Math.min(x.left,value):0;
   return {...x,n};
  });
  const changes=[],move=[],nowRows=data.rows.slice(),future=[],original=[];
  for(const k of days){
   if(!queue.some(x=>x.n))break;
   if(off(k))continue;
   const src=k===d?data:current(k);
   const keep=src.rows.filter(r=>fixed(src,r)||mins(r.start)<src.clock||keys.includes(key(r)));
   const gapsFree=openTimes(src,[],false);
   const options=gapsFree.map(([a,b])=>({a,b})).concat(src.rows.filter(r=>!keep.includes(r)).map(r=>({a:mins(r.start),b:mins(r.end),old:r})));
   for(const w of options){
    let a=w.a,b=w.b;
    if(!queue.some(x=>x.n))break;
    if(!w.old){
     const edge=src.rows.concat(src.items.filter(e=>accountingSubjects.includes(e.category)));
     if(edge.some(r=>mins(r.end)===a))a+=10;
     if(edge.some(r=>mins(r.start)===b))b-=10;
    }
    let consecutive=0;
    while(a<b){
     const x=queue.find(v=>v.n>0&&(!v.event||!w.old&&v.n<=b-a)&&Math.min(v.n,5)<=b-a);
     if(!x)break;
     const n=x.event?x.n:Math.min(x.n,50-consecutive,b-a,queue.filter(y=>y.n>0).length>1?25:50);
     if(n<=0)break;
     const row={...part(x,k,a,n),priorityPick:true};
     if(x.event)move.push({event:x.event,row});
     else if(k===d)nowRows.push(w.old?{...row,replaced:{...w.old,start:row.start,end:row.end}}:row);
     else future.push(row);
     changes.push({...row,replaces:w.old?.title});
     x.n-=n;a+=n;consecutive+=n;
     if(!x.event&&x.n>0)queue.push(queue.splice(queue.indexOf(x),1)[0]);
     if(consecutive>=50){a=Math.min(b,a+10);consecutive=0}
    }
    if(w.old&&a>w.a){
     original.push(w.old);
     if(k===d){
      nowRows.splice(nowRows.indexOf(w.old),1);
      if(a<b)nowRows.push({...w.old,start:hh(a),recast:true});
     }
    }
   }
  }
  changes.sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
  return {day:d,keys,when,amounts:{...amounts},nowRows,future,move,changes,original,unplaced:queue.reduce((n,x)=>n+x.n,0)};
 }
 function commitBatch(p){
  if(!p.changes.length||p.day!==today()||state.timer)return false;
  const next=batch(p.keys,p.when,Replan.snapshot(),p.amounts);
  if(JSON.stringify(next.changes)!==JSON.stringify(p.changes))return false;
  return transaction(()=>{
   const d=p.day,store=settings(),reservations=(store.reservations||[]).filter(x=>x.date>d);
   for(const {event,row} of p.move){
    (state.agendaEdits??={})[event.id]={...event,origin:event.origin||event.date,date:row.date,start:row.start,end:row.end,custom:true,status:'予定'};
   }
   store.reservations=reservations.concat(p.future.map(r=>({...r,pickId:uid()})));
   weekCache.clear();
   if(p.nowRows.length>300||!rolloverValidRows(d,p.nowRows.filter(r=>!r.materialItem)))return false;
   captureRolloverPlan(d,p.nowRows.map(r=>r.priorityPick&&!r.pickId?{...r,pickId:uid()}:r).sort((a,b)=>a.start.localeCompare(b.start)));
   const lookup=new Map();
   for(const day of new Set(p.future.map(r=>r.date))){
    const week=weekStart(day);
    if(!lookup.has(week))lookup.set(week,planSlots(day));
    const rows=lookup.get(week).filter(r=>r.date===day);
    if(!rolloverValidRows(day,rows.filter(r=>!r.materialItem)))return false;
    if(store.reservations.some(r=>r.date===day&&!rows.some(x=>x.pickId===r.pickId)))return false;
   }
   return true;
  });
 }
 function setFlag(keys,value){
  if(!['','first','hold'].includes(value))return false;
  return transaction(()=>{
   const flags=settings().flags??={};
   for(const k of keys){if(value)flags[k]=value;else delete flags[k]}
  });
 }
 function manage(){
  if(selected!==today()||tab!=='today')go('today');
  const ui=sheet('未完了の管理'),root=ui.root,data=Replan.snapshot();
  const list=data.list.filter(x=>x.left),selectedKeys=new Set(),booked=bookingStatus();
  const group=x=>x.held?'保留':x.group==='review'?(x.from<data.day?'期限超過の復習':'今日の復習'):x.group==='other'?'ほかの教材':
   x.group==='started'||data.logs.some(l=>l.taskId===x.id&&l.minutes>0&&!x.sourceKey)?'途中まで実施':
   x.group==='event'?'その他の予定':state.tasks.find(t=>t.id===x.id)?.kind==='lecture'?'未実施の講義':'未実施の演習';
  const groups=[...new Set(list.map(group))];
  const matches=(x,q)=>!q||(x.title+' '+x.subject).toLowerCase().includes(q);
  let query='',place='today';
  const amounts={};
  function draw(){
   root.innerHTML=`<p class="fine">実績と予約を引いた残り時間です。複数選んでまとめて調整できます。</p>
    <input type="search" aria-label="未完了の管理を検索" placeholder="科目・教材・予定を検索" value="${esc(query)}">
    <div class="rec-manage"></div><div class="rec-dock">
    <div class="rec-flags"><b id="rec-count"></b><button class="secondary" data-flag="first">優先</button><button class="secondary" data-flag="hold">保留</button><button class="secondary" data-flag="">通常に戻す</button></div>
    <div class="rec-links"><select aria-label="割り当てる日">${[['today','今日'],['tomorrow','明日'],['week','今週の残り']].map(([v,t])=>'<option value="'+v+'" '+(place===v?'selected':'')+'>'+t+'</option>').join('')}</select><button data-preview>割り当て案を見る</button></div></div>
    <p class="fine">優先・保留は今後の自動配分に適用。保留中は通常に戻してから選べます。確定した本日の予定と予約は維持します。</p>
    ${booked.length?'<h3>明日以降の予約</h3>'+booked.map((r,i)=>`<div class="rec-book"><span>${esc(r.date)} ${esc(r.start)}　${esc(r.title)}${r.unavailable?'（予定変更・完了などで割当なし）':''}</span><button class="secondary" data-cancel="${i}">取消</button></div>`).join(''):''}
    <button class="secondary rec-apply" data-single>1件ずつ時間を指定・今日の取消</button>`;
   function count(){
    root.querySelector('#rec-count').textContent=selectedKeys.size+'件';
    for(const b of root.querySelectorAll('[data-flag],[data-preview]'))b.disabled=!selectedKeys.size;
   }
   function paint(){
    const div=root.querySelector('.rec-manage');
    div.innerHTML=groups.map(g=>{
     const rows=list.filter(x=>group(x)===g&&matches(x,query.toLowerCase().trim()));
     if(!rows.length)return '';
     const sum=rows.reduce((n,r)=>n+r.requested,0);
     return `<details ${query||!['ほかの教材','保留'].includes(g)?'open':''}><summary>${g}　${rows.length}件 · ${fmt(sum)}</summary>${rows.map(x=>{
      const days=x.from?Math.max(0,goalDelta(data.day,x.from)):0;
      return `<label class="rec-check"><input type="checkbox" data-index="${list.indexOf(x)}" ${selectedKeys.has(x.key)?'checked':''}><span>${x.star?'★ ':''}${esc(x.title)}<small>${esc(x.subject)}${x.from?'　'+esc(x.from.slice(5))+(days?' · '+days+'日経過':''):''}${x.requested<x.left?' · 教材の未割当 '+x.left+'分':''}</small></span><b>${x.requested}分</b></label>`
     }).join('')}</details>`
    }).join('')||'<p>未割当の項目はありません。</p>';
    for(const box of div.querySelectorAll('input'))box.onchange=()=>{const k=list[+box.dataset.index].key;if(box.checked)selectedKeys.add(k);else selectedKeys.delete(k);count()};
    count();
   }
   root.querySelector('input[type=search]').oninput=e=>{query=e.target.value;paint()};
   root.querySelector('[data-single]').onclick=()=>{ui.close();Replan.open()};
   for(const b of root.querySelectorAll('[data-flag]'))b.onclick=()=>{
    if(!ui.fresh())return;
    if(setFlag([...selectedKeys],b.dataset.flag)){ui.close();render();manage()}else ui.warn('変更を保存できませんでした。');
   };
   for(const b of root.querySelectorAll('[data-cancel]'))b.onclick=()=>{
    if(!ui.fresh())return;
    const id=booked[+b.dataset.cancel].pickId;
    ui.finish(transaction(()=>{settings().reservations=upcoming().filter(r=>r.pickId!==id)}));
   };
   root.querySelector('select').onchange=e=>place=e.target.value;
   root.querySelector('[data-preview]').onclick=()=>{
    if(!ui.fresh())return;
    if(list.some(x=>x.held&&selectedKeys.has(x.key)))return ui.warn('保留している項目を通常に戻してから選択してください。');
    preview();
   };
   paint()
  }
  function preview(){
   const previewData=Replan.snapshot();
   root.innerHTML=`<button class="secondary" data-back>‹ 選び直す</button>
    ${list.filter(x=>selectedKeys.has(x.key)&&!x.event).map(x=>`<label class="rec-amount"><span>${esc(x.title)}<small>上限 ${x.left}分</small></span><input data-amount="${list.indexOf(x)}" type="number" inputmode="numeric" min="1" max="${x.left}" step="1" value="${amounts[x.key]??x.requested}" required> 分</label>`).join('')}
    <div class="rec-result" aria-live="polite"></div>`;
   root.querySelector('[data-back]').onclick=draw;
   const fields=[...root.querySelectorAll('[data-amount]')],result=root.querySelector('.rec-result');
   for(const field of fields)field.oninput=()=>{
    if(fields.some(f=>!f.validity.valid)){result.textContent='1分以上、上限までの整数を入力してください。';return}
    for(const f of fields)amounts[list[+f.dataset.amount].key]=Number(f.value);
    calculate()
   };
   function calculate(){
    const p=batch([...selectedKeys],place,previewData,amounts);
    result.innerHTML=`<h3>${p.changes.length?'割り当て案':'使える枠がありません'}</h3>
    <div class="rec-lines">${lines(p.changes)}</div>
    ${p.original.length?'<details><summary>入れ替わる自動予定 '+p.original.length+'件</summary><div class="rec-lines">'+lines(p.original)+'</div></details>':''}
    <p class="replan-preview">割当 ${total(p.changes)}分　／　未割当 ${p.unplaced}分</p>
    <small>空き時間、次に未着手の自動枠を使います。収まらない分は未完了のまま残ります。休養日と固定予定は保護します。</small>
    ${p.changes.length?'<button class="rec-apply">この内容で確定</button>':''}`;
    const ok=result.querySelector('.rec-apply');
    if(ok)ok.onclick=()=>{if(!ui.fresh()||[...root.querySelectorAll('[data-amount]')].some(f=>!f.reportValidity()))return;
     const fresh=batch(p.keys,place,Replan.snapshot(),amounts);
     if(JSON.stringify(fresh.changes)!==JSON.stringify(p.changes)){preview();ui.warn('時間が経過したため候補を更新しました。');return}
     ui.finish(commitBatch(fresh))
    };
   }
   calculate();
   ui.el.scrollTop=0;
  }
  draw()
 }
 return {open,shortPlan,manage,home,mode,flag,filterQueues,reservations,reserveAhead,bookingStatus,upcoming,apply,propose,retainMode,limited,start,skip,setFlag,batch,commitBatch};
})();
