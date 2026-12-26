// The guide reads this tab's schedule on return. The study data itself stays in Study OS.
(()=>{
 'use strict';
 const params=new URLSearchParams(location.search),route=params.get('guide');
 const fromGuide=['today','week','night','board'].includes(route);
 const requested=params.get('date');
 const bounded=k=>goalDateOK(k)&&k>=shift(today(),-730)&&k<=shift(today(),35);
 const date=bounded(requested)?requested:today();
 const storageKey='daily-guide-agenda-2';
 function capture(){
  try{
   const now=today(),weeks={};
   const weekSet=new Set([weekStart(now),weekStart(date)]);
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
   sessionStorage.setItem(storageKey,JSON.stringify({day:now,weeks}))
  }catch{ /* Saved plans remain available if the tab has no session storage. */ }
 }
 // Do this before following the header or manual links, including on the first visit.
 let captured=false;
 document.addEventListener('click',e=>{
  if(e.target.closest('[data-daily-guide],a[href="./daily-guide.html"]')){capture();captured=true}
 },true);
 if(!fromGuide)return;
 window.addEventListener('pagehide',()=>{if(!captured)capture()});
 window.addEventListener('pageshow',()=>{captured=false});
 if(route==='week'){selected=date;go('week')}
 else if(route==='night')Nightly.open(today());
 else if(route==='board')Board.open(date);
})();
