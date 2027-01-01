// Study OS owns the schedule and the private sync connection. DAILY GUIDE owns habit records.
(()=>{
 'use strict';
 const M=window.DailyGuideModel;
 if(!M)return;
 const params=new URLSearchParams(location.search),route=params.get('guide');
 const bounded=k=>M.validDate(k)&&k>=shift(today(),-730)&&k<=shift(today(),35);
 const date=bounded(params.get('date'))?params.get('date'):today();
 const main=document.getElementById('app');
 let rhythm=null,requestId=0,scheduled,studyRaw;
 const ownStudy=()=>{try{return localStorage.getItem(KEY)}catch{return undefined}};
 studyRaw=ownStudy();
 function currentStudy(){
  const latest=ownStudy();
  // capturePlan also stores the current state directly when a schedule changes.
  if(studyRaw!==latest&&latest===JSON.stringify(state))studyRaw=latest;
  return latest!==undefined&&studyRaw===latest
 }

 // Do not let a second, older Study OS tab publish a stale timetable or sync snapshot.
 function capture(){
  if(!currentStudy())return;
  try{
   const now=today(),weeks={};
   const weekSet=new Set([weekStart(now),weekStart(shift(now,7)),weekStart(date)]);
   if(bounded(selected))weekSet.add(weekStart(selected));
   for(const w of weekSet){
    const rows=planSlots(w),days={};
    for(const k of weekDays(w)){
     const items=dayItems(k),slots=[];
     const add=(row,id,title,subject,choice)=>{
      slots.push({id,start:row.start,end:row.end,title:String(title||subject||'学習').slice(0,160),subject,
       done:studyProgress(k,row,id,choice).status==='実施済'})
     };
     for(const row of rows.filter(r=>r.date===k)){
      const choice=row.materialItem?row.materialStatus:state.scheduleStatus?.[lessonStatusKey(k,row)];
      add(row,row.id,row.title,row.subject,choice)
     }
     for(const item of items.filter(i=>accountingSubjects.includes(i.category))){
      const id=item.category==='簿記論'?'studying-boki':'studying-zai';
      add(item,id,item.name,item.category,item.missed?state.scheduleStatus?.[item.id]:item.status)
     }
     days[k]={slots:slots.sort((a,b)=>a.start.localeCompare(b.start)),board:items.find(i=>i.board)?.start,night:items.find(i=>i.nightly)?.start}
    }
    weeks[w]={days,budget:Board.stats(w).budget}
   }
   const data=JSON.stringify({day:now,weeks});
   try{sessionStorage.setItem(M.CACHE_KEY,data)}catch{}
   try{if(localStorage.getItem(M.CACHE_KEY)!==data)localStorage.setItem(M.CACHE_KEY,data)}
   catch{try{localStorage.removeItem(M.CACHE_KEY)}catch{}}
  }catch{ /* The guide can also use the saved daily plan. */ }
 }
 function scheduleCapture(){
  clearTimeout(scheduled);scheduled=setTimeout(capture,150)
 }
 function summary(g,k){
  const href='./daily-guide.html'+(tab==='week'||k!==today()?'#week='+k:'');
  if(!g)g=M.blank();
  const model=M.create({state:g,today:today(),study:state,rhythm});
  const w=M.week(k),s=model.summarize(w),c=s.list.find(d=>d.k===k);
  const low=c.result==='mini'||(c.mode==='minimum'&&!c.complete);
  const title=c.off&&!c.complete?'休養日':model.actionName(c.p,low,c.habit);
  const time=c.off?'':c.x.later||c.p.time;
  const notes=[
   ['始める合図',!c.off&&(c.p.cue||c.habit?.cue||model.doc(k).cue)],
   ['前日のメモ',model.entry(M.shift(k,-1)).note],
   ['明日へのメモ',c.x.note],
   ['先週決めたこと',g.reviews[M.shift(w,-7)]?.step],
   ['来週の一歩',g.reviews[w]?.step]
  ].filter(([,value])=>value);
  return `<a class="dg-top" href="${href}"><div><div class="dg-eyebrow">ガイド　${M.stamp(k)}　<span>${M.labels[c.status]}</span></div><strong>${esc((time?time+'　':'')+title)}</strong></div>
   <div class="dg-score">${w===weekStart(today())?'今週':'この週'}<b>${s.complete} / ${s.total}日</b></div><span aria-hidden="true">›</span></a>`+
   (k===today()&&tab==='today'?`<div class="guide-quick">
     ${!c.complete&&c.p.kind==='study'&&!c.off?`<button class="secondary" type="button" onclick="DailyGuideLink.small()">まず${c.p.low}分</button>`:''}
     ${c.x.result?'<button class="secondary" type="button" onclick="DailyGuideLink.mark(false)">手動チェックを戻す</button>':!c.complete&&!c.off?'<button class="secondary" type="button" onclick="DailyGuideLink.mark(true)">ガイドの達成を記録</button>':''}
    </div>`:'')+
   (notes.length?`<details><summary>きっかけ・メモ</summary>${notes.map(([title,text])=>`<small>${title}</small><p>${esc(text)}</p>`).join('')}</details>`:'')
 }
 function report(g){
  const form=main.querySelector('#night-form,form.weekly-form[onsubmit*="weekly"]');
  if(!form)return;
  const night=form.id==='night-form';
  const k=form.parentElement.querySelector('details input[type="date"]')?.value;
  if(!M.validDate(k))return;
  const field=form.elements[night?'next':'plan'];
  const text=(night?g?.days[k]?.note:g?.reviews[M.week(k)]?.step)?.trim();
  form.querySelector('.dg-note')?.remove();
  if(!field||!text||field.value.includes(text))return;
  const area=document.createElement('div');
  area.className='dg-note';
  area.innerHTML=`<small>ガイドの${night?'明日へのメモ':'来週の一歩'}</small><p>${esc(text)}</p><button class="secondary" type="button">入力欄に追加</button><small role="status"></small>`;
  field.closest('label').before(area);
  area.querySelector('button').onclick=()=>{
   if(!field.value.includes(text)){
    const combined=field.value+(field.value&&!field.value.endsWith('\n')?'\n':'')+text;
    if(field.maxLength>=0&&combined.length>field.maxLength){
     area.lastElementChild.textContent='文字数の上限を超えます。必要な部分をコピーしてください。';return
    }
    field.value=combined;
    field.dispatchEvent(new Event('input',{bubbles:true}));
    if(night)field.dispatchEvent(new Event('change',{bubbles:true}))
   }
   area.remove();field.focus()
  }
 }
 function display(){
  let g;
  try{g=M.readGuide()}catch{return}
  const anchor=main.querySelector('#exec-week-head .exec-week-datebar,.exec-overview .exec-week-mini');
  if(anchor&&bounded(selected)){
   let row=anchor.parentElement.querySelector('.dg-summary');
   if(!row){
    row=document.createElement('aside');row.className='dg-summary';
    row.setAttribute('aria-label','ガイドの実行状況');anchor.after(row)
   }
   const open=row.querySelector('details')?.open;
   const next=summary(g,selected);
   if(row._summary!==next){
    row.innerHTML=next;row._summary=next;
    if(open&&row.querySelector('details'))row.querySelector('details').open=true
   }
  }
  report(g)
 }
 async function refresh(){
  const id=++requestId;
  display();
  try{
   const g=M.readGuide();
   if(!g||!Object.values(g.plans).some(p=>p.kind==='rhythm'))return;
   const data=await M.readRhythm();
   if(id===requestId){rhythm=data;display()}
  }catch{}
 }

 // Keep the two native JSON formats separate. Only the Study OS sync adapter
 // carries the optional dailyGuide property. Old snapshots leave local habits intact.
 function withGuide(adapter){
  return {...adapter,
   safe:()=>currentStudy()&&adapter.safe(),
   autoPull:()=>adapter.autoPull()||tab==='week'||(tab==='settings'&&route==='sync'),
   read(){
    const v=adapter.read(),guide=M.forCloud(M.readGuide());
    delete v.dailyGuide;
    if(guide)v.dailyGuide=guide;
    return v
   },
   validate(v){
    adapter.validate(v);
    if(Object.hasOwn(v,'dailyGuide'))M.validateCloud(v.dailyGuide)
   },
   beforePush(local,remote){
    if(remote?.dailyGuide&&!local.dailyGuide)throw Error('ガイドの記録が端末にありません。クラウドの記録を保護するため送信を停止しました。')
   },
   apply(v){
    this.validate(v);
    const {dailyGuide,...studyOnly}=v;
    if(!dailyGuide)return adapter.apply(studyOnly);
    const before=localStorage.getItem(M.KEY);
    const next=M.fromCloud(dailyGuide,M.readGuide());
    localStorage.setItem(M.KEY,JSON.stringify(next));
    try{adapter.apply(studyOnly)}
    catch(e){
     if(before===null)localStorage.removeItem(M.KEY);else localStorage.setItem(M.KEY,before);
     studyRaw=ownStudy();throw e
    }
    studyRaw=ownStudy();refresh()
   },
   mount(root){
    adapter.mount(root);
    if(route==='sync'){
     root.open=true;
     requestAnimationFrame(()=>root.scrollIntoView({block:'start'}))
    }
   }
  }
 }
 function updateDay(change){
  if(!currentStudy())return;
  try{
   const g=M.readGuide()||M.blank(),k=today();
   const x=g.days[k]??={marks:{},note:''};
   if(change(x,M.create({state:g,today:k,study:state,rhythm}).context(k))===false)return;
   localStorage.setItem(M.KEY,JSON.stringify(M.normalize(g)));
   window.dispatchEvent(new Event('personal-guide-saved'));display()
  }catch{alert('ガイドを更新できませんでした。既存の記録を確認してください。')}
 }
 function reflectMode(i){
  updateDay((x,c)=>{
   if(c.p.kind!=='study')return false;
   x.mode=i===4?'rest':i===2?'minimum':'normal';
   if(i===4)delete x.later;
  });
 }
 function small(){
  const r=Study.next(today()),g=M.readGuide()||M.blank();
  if(!r)return Recovery.open(2);
  const n=M.create({state:g,today:today(),study:state,rhythm}).context(today()).p.low;
  startTimer(r.id,r.subject,r.start,n);
 }
 function mark(on){
  if(on&&!confirm('ガイドの習慣を達成として記録しますか？ 学習時間や教材の実績は変わりません。'))return;
  updateDay((x,c)=>{if(on)x.result=c.mode==='minimum'?'mini':'done';else{delete x.result;delete x.marks.focus}});
 }
 window.DailyGuideLink=Object.freeze({withGuide,small,reflectMode,mark});
 document.addEventListener('click',e=>{
  if(e.target.closest('a[href^="./daily-guide.html"]'))capture()
 },true);
 window.addEventListener('personal-os-saved',()=>{
  studyRaw=ownStudy();scheduleCapture()
 });
 window.addEventListener('storage',e=>{
  if(!e.key||e.key===M.KEY||e.key==='rhythm-life-fallback-v1'){
   refresh();
   if(e.key===M.KEY)window.dispatchEvent(new Event('personal-guide-saved'))
  }
 });
 new MutationObserver(()=>{refresh();scheduleCapture()}).observe(main,{childList:true});
 window.addEventListener('pagehide',()=>{clearTimeout(scheduled);capture()});
 window.addEventListener('pageshow',()=>{refresh();scheduleCapture()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){refresh();scheduleCapture()}});
 if(route==='day'&&bounded(params.get('date'))){selected=date;go('day')}
 else if(route==='week'){selected=date;go('week')}
 else if(route==='night')Nightly.open(date);
 else if(route==='board')Board.open(date);
 else if(route==='sync')go('settings');
 else if(route==='restart'){
  const choice=params.get('minutes');
  if(choice==='list')Recovery.manage();
  else if(['5','10','15','25'].includes(choice))Recovery.shortPlan(Number(choice));
 }
 refresh();scheduleCapture()
})();
