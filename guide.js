'use strict';
(()=>{
const {KEY,CACHE_KEY,GROUPS,pad,key,date,day,shift,week,days,short,dow,stamp,validDate,validTime,clock,mins,hm,dur,obj,arr,str,linkOK,fmtModes,labels,reasons,blank,defaultPlan,normalize,readRhythm}=DailyGuideModel;
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 today:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
 week:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18M7 14h2m4 0h4M7 17h2',
 apps:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 settings:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h2m4 0h12M9 4h4v4H9zM15 10h4v4h-4zM5 16h4v4H5z',
 check:'m5 12 4 4L19 6',right:'M4 12h16m-7-7 7 7-7 7',arrow:'M5 19 19 5M6 5h13v13',prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',
 close:'M6 6l12 12M6 18 18 6',pause:'M8 5v14m8-14v14',play:'M7 4v16l13-8z',edit:'M4 16 16 4a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5ZM14 6l4 4',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
 habit:'M21 12a9 9 0 1 1-4-7.5M21 4l-9 10-3-3',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 plus:'M12 5v14M5 12h14',minus:'M5 12h14',more:'M4 12h1m6 0h1m6 0h1',
 leaf:'M20 3c-2 3-10 0-15 6-5 8 3 14 10 10 5-3 6-9 5-16ZM3 21l11-11',
 money:'M3 6h17v14H3zM3 6l13-3v3m5 5h-5v4h5z',
 bag:'M3 7h18v13H3zM8 7V4h8v3M3 12q9 4 18 0M11 13h2',
 notes:'M5 3h14v18H5zM9 8h6m-6 4h6m-6 4h3',
 renew:'M20 8a9 9 0 1 0 0 8M20 3v5h-5',star:'m12 3 3 6 6 .8-4.5 4.6 1 6.5-5.5-3.2-5.5 3.2 1-6.5L3 9.8 9 9Z',
 skip:'M6 5v14l10-7zM19 5v14',mini:'M12 20a8 8 0 1 1 0-16m0 16V4m0 16a8 8 0 0 0 0-16',
 bell:'M4 17h16l-2-3V9a6 6 0 0 0-12 0v5zM10 20q2 2 4 0'
};
const ico=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]||icons.book}"/></svg>`;
const apps=GROUPS.flatMap(a=>a[1]),defaultURL=name=>apps.find(a=>a[0]===name)[2],rhURL=defaultURL('RHYTHM');
const targets={today:'./?guide=today',week:'./?guide=week',night:'./?guide=night',board:'./?guide=board',rhythm:rhURL,money:defaultURL('Money Plan Lab'),rest:defaultURL('LIFE PORTFOLIO')};
let today=key(new Date()),view='today',shownWeek=week(today),picked=today,study=null,rhythm=null,agenda=null,readProblem=false,stale=false,savedRaw=null,storageOK=true,temporary=false;
let state=blank(),migrate=false;
try{savedRaw=localStorage.getItem(KEY);if(savedRaw!==null){const parsed=JSON.parse(savedRaw);state=normalize(parsed);migrate=parsed.version===1}}
catch(e){storageOK=false;readProblem=savedRaw!==null}
let toastId=0;
function toast(msg){const t=$('status');t.textContent=msg;clearTimeout(toastId);toastId=setTimeout(()=>t.textContent='',3200)}
function persist(){
 if(readProblem||stale)return false;
 try{
  if(localStorage.getItem(KEY)!==savedRaw){stale=true;return false}
  const data=JSON.stringify(state);localStorage.setItem(KEY,data);savedRaw=data;storageOK=true;temporary=false;return true;
 }catch{storageOK=false;temporary=true;return false}
}
function change(fn,msg=''){
 if(readProblem||stale){toast('記録を保護しています。再読み込みか復元を行ってください。');return}
 const before=state;state=JSON.parse(JSON.stringify(state));fn();
 const ok=persist();if(stale)state=before;
 if($('sheet').open)$('sheet').close();
 render();if(!ok)toast(stale?'他の画面で更新されています。再読み込みしてください。':'端末に保存できません。JSONを保存してください。');else if(msg)toast(msg)
}
const editDay=(k=today)=>state.days[k]??={marks:{},note:''};
const update=(fn,msg)=>change(()=>fn(editDay()),msg);
const {nextStudy,entry,plan,doc,studyTotal,weeklyBook,boardDay,boardRef,linkedHabit,habitsFor,studyType,context,summarize,actionName,isHoliday,winter}=DailyGuideModel.create({
 get state(){return state},get today(){return today},get study(){return study},get rhythm(){return rhythm}
});

function readStudy(){
 try{const x=JSON.parse(localStorage.getItem('study-os-local-v1'));study=Array.isArray(x?.logs)&&Array.isArray(x?.tasks)?x:null}catch{study=null}
 agenda=null;
 for(const store of ['localStorage','sessionStorage']){
  try{
   const x=JSON.parse(window[store].getItem(CACHE_KEY));
   if(study&&x?.day===today&&obj(x.weeks)){agenda=x;break}
  }catch{}
 }
}
function slotsFor(k){
 const cached=agenda?.weeks?.[week(k)]?.days?.[k];
 if(cached&&Array.isArray(cached.slots))return cached.slots.filter(t=>validTime(t?.start)&&validTime(t.end));
 const rows=arr(study?.rolloverPlans?.[k]?.rows);
 const plan=arr(study?.dailyPlans?.[k]?.current?.tasks).map(t=>{
  const row=rows.find(r=>r?.start===t?.start&&r.id===t?.id);
  return {...t,title:row?.title||arr(study?.tasks).find(v=>v?.id===t?.id)?.name||t?.subject}
 });
 return (plan.length?plan:rows).filter(t=>validTime(t?.start)&&validTime(t.end)).sort((a,b)=>a.start.localeCompare(b.start))
}
function clockText(k){
 const c=context(k),list=slotsFor(k),first=list.find(t=>!t.done&&(k!==today||t.end>clock()));
 return c.x.later||c.p.time||(c.p.kind==='study'&&first?.start)||''
}
function routine(k){
 const c=context(k),a=agenda?.weeks?.[week(k)]?.days?.[k],board=boardDay(k),r=habitsFor(k),all=r.length>0&&r.every(e=>['done','minimum','rest'].includes(e.status));
 const lines=[];
 if(!c.off){
  if(c.p.kind==='study'||study)lines.push(['plan','今日の予定を確認','今日の時間割を開く',targets.today,false,'朝','week']);
  if(board)lines.push(['weekly','週次経営会議','週報と来週の予定',targets.board+'&date='+boardRef(k),!!weeklyBook(boardRef(k)).weeklyReport,a?.board||(k==='2027-01-04'?'16:40':c.type==='weekendAway'?'07:30':weeklyBook(k).meetingTime||'06:00'),'notes']);
  if(!r.length)lines.push(['rhythm','習慣を確認','RHYTHMを開く',targets.rhythm,false,'日中','habit']);
  else if(all||c.x.marks.rhythm)lines.push(['rhythm','習慣を確認','RHYTHMの記録',targets.rhythm,all,'日中','habit']);
  lines.push(['close','明日の一歩を決める','Study OS の日報',targets.night,!!study?.dayNotes?.[k]?.dailyReport,a?.night||'夜','moon'])
 }else lines.push(['rest','休む時間をとる','LIFE PORTFOLIO を開く',targets.rest,false,'自由','leaf']);
 if(day(k)===0&&!isHoliday(k))lines.push(['money','家計の週次確認','任意 · Money Plan Lab',targets.money,false,'20:00','money']);
 return lines
}
const scheduleLabel={office:'出社',remote:'在宅勤務',saturday:'自宅学習',sunday:'日曜',weekendAway:'外出学習',sundayStudy:'自宅学習',winter:'年末年始',off:'休養日',holiday:'祝日'};
function firstUrl(p){return p.kind==='study'?targets.today:p.kind==='rhythm'?targets.rhythm:p.url}
function appLabel(url){return url===targets.today?'Study OS':(allApps().find(a=>appURL(a[2])===appURL(url))?.[0]||'アプリ')}
const btn=(label,action,cls='btn',extra='')=>`<button type="button" class="${cls}" data-do="${action}" ${extra}>${label}</button>`;
const goto=(url,label,cls='btn')=>`<a class="${cls}" href="${esc(url)}">${label}</a>`;
const pill=(label,style='')=>`<span class="tag ${style}">${esc(label)}</span>`;
const box=(label,text)=>`<div class="callout">${label?'<small>'+esc(label)+'</small>':''}<span class="pre">${esc(text)}</span></div>`;
const dot=s=>`<i class="dot ${s}" aria-hidden="true">${s==='done'?ico('check'):s==='mini'?ico('mini'):s==='skip'?ico('skip'):s==='off'?ico('moon'):s==='blank'?'–':s==='open'?'·':''}</i>`;
function strip(summary,select=false){
 return `<div class="week">${summary.list.map(c=>btn(`<span>${dow(c.k)}</span><b>${+c.k.slice(8)}</b>${dot(c.status)}`,'day','day',`data-day="${c.k}" aria-label="${stamp(c.k)}　${labels[c.status]}" ${c.k===today?'aria-current="date"':''} ${select?'aria-pressed="'+(c.k===picked)+'"':''}`)).join('')}</div>
 <div class="legend">${['done','mini','off','skip','blank'].map(s=>`<span>${dot(s)}${{done:'通常',mini:'最低限',off:'休養',skip:'見送り',blank:'未記録'}[s]}</span>`).join('')}</div>`
}
function scoreLine(s){
 return `<div class="between"><div><div class="figure">${s.complete}<small> / ${s.total}日</small></div><small>通常 ${s.complete-s.mini}日　最低限 ${s.mini}日</small></div><div><small>学習時間</small><p>${study?'<b>'+dur(s.minutes)+'</b>':btn('未連携 '+ico('next'),'settings','text-btn compact')}</p></div></div>`
}
function weekCard(){
 const w=week(today),s=summarize(w),p=plan(today);
 return `<section class="panel summary"><div class="between"><h2>今週の実行</h2>${btn('週間を見る '+ico('next'),'week','text-btn')}</div>
 <div class="minor">${short(w)} – ${short(shift(w,6))}　·　${esc(actionName(p))}</div>
 <div class="padtop">${scoreLine(s)}</div>${strip(s)}
 <div class="between padtop lined"><small>${week(state.since)===w&&state.since>w&&!s.list.some(c=>c.k<state.since&&c.counted)?short(state.since)+'の利用開始から集計':'最優先の習慣を1日1回集計'}</small>${btn(ico('edit')+' 習慣を変更','edit-plan','text-btn','data-day="'+today+'"')}</div></section>`
}
function reminder(){
 const previous=shift(today,-1),prior=entry(previous);
 const weekly=state.reviews[shift(week(today),-7)]?.step;
 const note=prior.note||study?.dayNotes?.[previous]?.next||doc(previous).adjustment||weekly;
 if(note)return box(prior.note||study?.dayNotes?.[previous]?.next||doc(previous).adjustment?'昨日決めたこと':'先週の振り返りから',note);
 return ''
}
function returnHint(c){
 if(c.off||c.complete||c.mode!=='normal'||c.x.reason||c.x.later||c.x.timer||c.result)return '';
 for(let i=1;i<=14;i++){
  const k=shift(today,-i),last=context(k);
  if(!last.counted)continue;
  if(last.off&&!last.x.reason)continue;
  if(last.complete||last.x.legacy&&!last.result)return '';
  const why=last.off?'休養':last.result==='skip'?'見送り':'実行の記録なし';
  return `<div class="callout"><small>${stamp(k)}は${why}</small>前回の分は上乗せせず、今日は小さく再開できます。${btn('最低限から始める '+ico('right'),'minimum','btn soft full padtop')}</div>`
 }
 return ''
}
function timerLine(x){
 if(!x.timer)return '';
 const ended=x.timer.end>0&&Date.now()>=x.timer.end;
 return `<div class="between timerrow"><span class="timer" id="timer">${timerText(x.timer)}</span><div class="row">${ended?'':btn(x.timer.end?'一時停止':'再開','pause','text-btn')}${btn('終了','stop','text-btn')}</div></div><small>ガイド専用の目安です。終了後は自分で記録します。</small>`
}
const timerText=t=>{const left=Math.ceil((t.end?Math.max(0,t.end-Date.now()):t.left)/1000);return left?pad(Math.floor(left/60))+':'+pad(left%60):'時間です'};
function hero(){
 const c=context(today),{p,x,mode,act,result,off,habit}=c,low=mode==='minimum',url=firstUrl(p),skipped=result==='skip';
 const reached=c.complete&&(result==='done'||x.result==='mini'||low||off||habit&&c.auto==='mini');
 const left=p.kind==='study'?Math.max(0,(low?p.low:p.target)-act):0;
 const start=clockText(today),deferred=x.later&&clock()<x.later;
 const slot=slotsFor(today).find(t=>!t.done&&t.end>(start>clock()?start:clock())),target=low?p.low:p.target;
 let eyebrow='',name='',desc='',actions='',under='',extra='';
 const retry=btn(ico('renew')+' 再開する','reset','btn secondary');
 const edit=btn(ico('edit')+' 変更','edit-plan','text-btn','data-day="'+today+'"');
 if(reached){
  eyebrow=result==='mini'?'最低限を達成':'今日の習慣を達成';
  name=result==='mini'?'今日はここまでで大丈夫です。':'今日の目標を達成しました。';
  desc=actionName(p,result==='mini',habit)+'　·　'+(x.result&&x.result===result?'ガイドで記録':p.kind==='study'?'Study OS の学習実績から':'RHYTHM の記録から');
  const next=habitsFor(today).find(a=>!['done','minimum','rest'].includes(a.status)&&a.h.id!==p.habit);
  if(next&&!off){extra=`<p class="stamp">${ico('habit')}次の習慣　${esc(next.h.title)}</p>`;actions=goto(targets.rhythm,'RHYTHMを開く '+ico('arrow'))}
  else if(!off&&slot&&clock()<'22:30'){extra=`<p class="stamp">${ico('clock')}${esc(slot.start)}　${esc(slot.title||slot.subject)}</p>`;actions=goto(targets.today,'時間割を見る '+ico('arrow'))}
  else actions=btn('明日の準備 '+ico('right'),'note');
  under=x.result?btn('手動記録を取り消す','undo','text-btn'):`<small>実績の変更は元アプリから</small>`;
  if(result==='mini'&&x.result!=='done'&&!off)under+=btn('通常分もできた','done','text-btn');
 }else if(off||skipped){
  eyebrow=skipped?'今日は見送り':'今日は休養日';
  name=skipped?'次の予定日から再開しましょう。':'休む時間を大切に。';
  const next=Array.from({length:35},(_,i)=>shift(today,i+1)).find(k=>!context(k).off);
  desc=next?'次は'+stamp(next)+'。'+actionName(plan(next))+'。':'次の実行日は週間で確認できます。';
  actions=btn('次の予定を見る '+ico('right'),'next-day','btn',`data-day="${next||shift(today,1)}"`)+(skipped?retry:'');
  under=skipped?'':btn('今日だけ取り組む','normal','text-btn');
  if(skipped)under=btn('見送りを取り消す','undo','text-btn');
 }else{
  eyebrow=(deferred?'再開予定':x.later?'ここから再開':low?'今日の最低限':'今日の一歩')+(start?'　'+start:'');
  name=actionName(p,low,habit);
  const cue=p.cue||habit?.cue||doc(today).cue;
  const task=p.kind==='study'&&slot?str(slot.title||slot.subject,110):'';
  desc=deferred?'予定を変更しました。時間になったらここから再開できます。':low&&habit?.fallback?habit.fallback:cue||'今、最初の一手を決めて取りかかる。';
  if(task)extra+=`<div class="stamp">${ico('book')}<span>${esc(slot.start)}–${esc(slot.end)}　${esc(task)}</span></div>`;
  else if(p.kind==='study'&&(doc(today).outcome||study?.management?.days?.[today]?.action))extra+=`<p class="stamp">${ico('book')}${esc(doc(today).outcome||study.management.days[today].action)}</p>`;
  if(p.kind==='study'&&study){
   extra+=`<div class="padtop"><div class="between"><small>Study OS　${dur(act)} / ${target}分</small><small>${result==='mini'?'最低限は達成済み':'あと'+left+'分'}</small></div><div class="track"><i style="width:${Math.min(100,act/target*100)}%"></i></div></div>`
  }
  if(p.kind==='rhythm'&&!habit)extra+='<p class="stamp">この端末で習慣を参照できません。手動で記録できます。</p>';
  actions=(url?goto(url,esc(appLabel(url))+'を開く '+ico('arrow')):x.timer?btn('タイマーを終了','stop'):btn(ico('play')+' '+(low?5:25)+'分タイマー','start'))+btn(ico('check')+' できた',low?'mini':'done','btn secondary');
  under=btn('今は難しい '+ico('next'),'rescue','text-btn');
  if(!x.timer&&url)under+=btn(ico('clock')+' '+(p.kind==='study'?left:5)+'分タイマー','start','text-btn');
  if(!low&&result==='mini')under+=btn('最低限で終える','mini','text-btn');
  extra+=timerLine(x);
 }
 return `<section class="hero" aria-label="今日の一歩"><div class="between"><div class="eyeline">${ico(reached?'check':off?'moon':'star')}${esc(eyebrow)}</div>${edit}</div><h2>${esc(name)}</h2><p class="desc">${esc(desc)}</p>${extra}<div class="actions">${actions}</div>${under?'<div class="under">'+under+'</div>':''}</section>`
}
function ritualsCard(){
 const x=entry(today);
 return `<section class="panel rituals"><div class="between"><h2>今日の流れ</h2><small>補助チェック</small></div>${routine(today).map(([id,title,desc,url,auto,time])=>{
 const done=auto||x.marks[id];
 return `<div class="entry"><span class="time">${esc(time)}</span><div class="grow"><a href="${esc(url)}">${esc(title)} ${ico('arrow')}</a><small>${esc(auto?'元アプリで記録済み':desc)}</small></div>${btn('<span>'+(done?ico('check'):'')+'</span>','mark','check'+(done?' checked':''),`data-id="${id}" aria-pressed="${!!done}" aria-label="${esc(title)}　${done?'完了':'未完了'}" ${auto?'disabled':''}`)}</div>`
 }).join('')}</section>`
}
function habitCard(){
 const rows=habitsFor(today),list=rows.filter(v=>v.status!=='rest'),done=list.filter(v=>['done','minimum'].includes(v.status)).length;
 const title=`<div class="between"><h2>今日の習慣</h2>${goto(targets.rhythm,'RHYTHM '+ico('arrow'),'text-btn')}</div>`;
 const line=({h,status})=>`<div class="entry">${dot(({done:'done',minimum:'mini',rest:'off',skipped:'skip'})[status]||'open')}<div class="grow"><b>${esc(h.title)}</b><small>${esc([h.cue,h.minimumTarget?'最低 '+h.minimumTarget+(h.unit||''):''].filter(Boolean).join(' · '))}</small></div><small>${esc(({done:'達成',minimum:'最低限',rest:'休養',partial:'一部',skipped:'見送り'})[status]||'未記録')}</small></div>`;
 if(!rows.length&&!rhythm)return '';
 const pending=rows.filter(t=>!['done','minimum','rest'].includes(t.status)),others=rows.filter(t=>!pending.includes(t));
 const visible=context(today).off?[]:pending.slice(0,3),more=[...pending.slice(visible.length),...others];
 return `<section class="panel habits">${title}<p class="minor">${rows.length?'休養を除く '+done+' / '+list.length+'件　·　記録はRHYTHMで':'今日の対象はありません。'}</p>${visible.map(line).join('')}${more.length?'<details class="padtop"><summary>ほかの習慣 '+more.length+'件</summary>'+more.map(line).join('')+'</details>':''}</section>`
}
function upcomingSession(c){
 if(c.p.kind!=='study'||study?.timer)return '';
 const upcoming=nextStudy(slotsFor,clock());
 if(!upcoming){
  const date=Array.from({length:14},(_,i)=>shift(today,i+1)).find(k=>!context(k).off&&plan(k).kind==='study');
  if(!date)return '';
  return `<section class="session-next session-plain"><small>次の学習日　${stamp(date)}</small><h2>${esc(actionName(plan(date)))}</h2><p>時間割を開くと、学習枠を確認できます。</p>${goto('./?guide=day&date='+date,'Study OS で時間割を開く '+ico('arrow'),'session-go')}</section>`;
 }
 const {k,slots,live,minutes}=upcoming,t=slots[0];
 const line=row=>`<div class="session-row"><time>${esc(row.start)}–${esc(row.end)}</time><span>${esc(row.title||row.subject||'学習')}</span></div>`;
 return `<section class="session-next" aria-label="学習の再開">
 <div class="between"><small>${live?'進行中の学習枠':'次の学習枠'}</small><strong>${k===today?'今日':stamp(k)}</strong></div>
 <div class="session-when"><time>${esc(t.start)}–${esc(t.end)}</time><span>${live?'残り約':''}${minutes}分</span></div>
 <h2>${esc(t.title||t.subject||'学習')}</h2>
 ${slots.length>1?`<details><summary>この日の続き　${slots.length-1}件</summary>${slots.slice(1).map(line).join('')}</details>`:''}
 ${goto('./?guide=day&date='+k,'この日の時間割を開く '+ico('arrow'),'session-go')}</section>`
}
function restartGuide(c){
 if(c.p.kind!=='study')return '';
 return `<details class="guide-restart"><summary>${ico('renew')}<span>${c.off?'未完了の予定を確認':'予定が崩れたとき'}<small>Study OS で予定を調整</small></span></summary>
 ${c.off?'<p>休養の設定を保ったまま、残っている予定を確認できます。</p>':`<p>今から使える時間を選ぶと、変更案が開きます。内容を見てから適用できます。</p><div>${[5,10,15,25].map(n=>goto('./?guide=restart&minutes='+n,n+'分','restart-link')).join('')}</div>`}
 ${goto('./?guide=restart&minutes=list','未完了から選ぶ '+ico('arrow'),'restart-all')}</details>`
}
function todayView(){
 const d=date(today),c=context(today),hint=returnHint(c)+reminder();
 const reason=c.x.reason?reasons[c.x.reason]:null;
 const next=str(study?.dayNotes?.[today]?.next,4000);
 return `<div class="between title"><h1>今日の行動ガイド<span>${d.getMonth()+1}月${d.getDate()}日 · ${dow(today)}曜日</span></h1><div class="switch" role="group" aria-label="今日の過ごし方">${Object.entries(fmtModes).map(([k,v])=>btn(v,k,'',`aria-pressed="${c.mode===k}"`)).join('')}</div></div>
 <div class="columns today"><div class="stack">${hero()}${upcomingSession(c)}${restartGuide(c)}${hint||reason?'<div class="stack">'+hint+(reason?box('つまずき · '+reason[0],reason[1]):'')+'</div>':''}${ritualsCard()}</div>
 <div class="stack">${habitCard()}${weekCard()}<section class="panel footer-card"><div class="between"><h2>明日へのメモ</h2>${btn(ico('edit')+' '+(c.x.note?'編集':'一言残す'),'note','text-btn')}</div><p class="minor pre">${esc(c.x.note||'明日の最初の一歩を決めておくと、ここに残せます。')}</p>${next&&next!==c.x.note?box('日報で決めた一歩',next):''}</section></div></div>`
}


const nextWeek=()=>shift(week(today),7);
const span=w=>short(w)+' – '+short(shift(w,6));
const dayNames=a=>[1,2,3,4,5,6,0].filter(d=>a.includes(d)).map(d=>'日月火水木金土'[d]).join('・');
const historyNames={plan:'予定',weekly:'会議',rhythm:'習慣',money:'家計',rest:'休養',close:'日報',focus:'学習'};
function recent(){
 return `<details class="panel"><summary>直近7日の記録</summary>${Array.from({length:7},(_,i)=>{
  const k=shift(today,-i),{status,x}=context(k);
  const checks=Object.keys(x.marks).filter(id=>x.marks[id]).map(id=>historyNames[id]).join('・');
  return `<div class="entry">${dot(status)}<div class="grow"><b>${stamp(k)}　${labels[status]}</b>${checks?'<small>チェック済み　'+checks+'</small>':''}${x.note?'<small class="pre">'+esc(x.note)+'</small>':''}</div>${btn(ico('next'),'day','icon-btn',`data-day="${k}" aria-label="${stamp(k)}を見る"`)}</div>`
 }).join('')}</details>`
}
function detailDay(k){
 const c=context(k),{p,x,status,act,mode,off}=c,slots=slotsFor(k);
 const title=off&&!c.complete?'休養日':actionName(p,status==='mini'||mode==='minimum'&&!c.complete);
 const cue=p.cue||c.habit?.cue||doc(k).cue;
 const records=[scheduleLabel[c.type],k<=today&&study?'学習 '+dur(act):'',x.legacy?'旧版の記録':''].filter(Boolean).join('　·　');
 const line=t=>`<div class="entry"><span class="time">${esc(t.start)}<br>${esc(t.end)}</span><div class="grow"><b>${esc(t.title||t.subject||'学習')}</b>${t.title&&t.subject?'<small>'+esc(t.subject)+'</small>':''}</div>${t.done?dot('done'):''}</div>`;
 return `<section class="panel" id="day-detail"><div class="between"><h2>${stamp(k)}の予定</h2>${pill(labels[status],c.complete?'good':'')}</div>
 <p class="minor">${esc(records)}</p>
 <div class="padtop">${box(!off&&clockText(k)?clockText(k)+' から':'最優先の習慣',title)}</div>
 ${!off&&cue?'<p class="minor padtop">'+esc(cue)+'</p>':''}
 ${x.reason?'<p class="minor padtop">つまずき　'+esc(reasons[x.reason][0])+'</p>':''}
 ${x.note?'<div class="padtop">'+box('翌日へのメモ',x.note)+'</div>':''}
 ${k>=today?'<div class="actions padtop">'+(k===today?goto('#today','今日に戻る','btn soft'):btn('この日だけ調整','adjust','btn soft',`data-day="${k}"`))+'</div>':''}
 <div class="divider"></div><div class="between"><h3>Study OS の学習枠</h3>${goto('./?guide=day&date='+k,'この日を開く '+ico('arrow'),'text-btn')}</div>
 ${slots.length?slots.slice(0,3).map(line).join('')+(slots.length>3?'<details><summary>残り '+(slots.length-3)+'件</summary>'+slots.slice(3).map(line).join('')+'</details>':''):'<p class="minor">参照できる学習枠はありません。週間アプリでこの日の予定を開いてください。</p>'}</section>`
}
function weekView(){
 const w=shownWeek,s=summarize(w),thisWeek=week(today),future=w>thisWeek,current=w===thisWeek;
 const book=weeklyBook(w),goal=book.goal||book.instruction||rhythm?.settings?.kono?.weeks?.[w]?.theme;
 const budget=book.revised??book.initial??agenda?.weeks?.[w]?.budget;
 const r=state.reviews[w],problem=s.obstacle,prior=state.reviews[shift(w,-7)]?.step;
 const next=str(book.weeklyReport?.plan||book.plan,4000);
 const intro=current?'今週':w===nextWeek()?'来週':w===shift(thisWeek,-7)?'先週':w.slice(0,4)+'年';
 const focusDay=current?today:w,p=plan(focusDay),planDay=future?w:nextWeek();
 return `<div class="between title"><h1>${intro}<span>${span(w)}</span></h1><div class="row tight">
 ${btn(ico('prev'),'prev-week','icon-btn','aria-label="前の週"')+btn('今週へ','week','text-btn')+btn(ico('next'),'next-week','icon-btn','aria-label="次の週" '+(future?'disabled':''))}</div></div>
 <div class="columns"><div class="stack">
 <section class="panel summary"><div class="between"><h2>習慣の実行</h2>${current||future?btn('曜日・目標を変更 '+ico('edit'),'edit-plan','text-btn',`data-day="${focusDay}"`):''}</div>
 <p class="minor">${esc(actionName(p))}　·　${dayNames(p.days)}</p>
 <div class="padtop">${scoreLine(s)}</div><p class="week-guide-hint">日付を選んで行動計画を確認</p>${strip(s,true)}
 <p class="note">日付を押すと、その日の予定が開きます。通常・最低限ともに1日分。休養日と利用開始前の未記録日は対象外です。</p>
 ${s.unknown||s.skip?`<p class="minor">未記録 ${s.unknown}日　·　見送り ${s.skip}日</p>`:''}
 ${prior?'<div class="padtop">'+box('先週決めた一歩',prior)+'</div>':''}</section>
 ${detailDay(picked)}
 </div><div class="stack"><section class="panel">
 <div class="between"><h2>週間計画</h2>${goto(targets.week+'&date='+picked,'Study OS '+ico('arrow'),'text-btn')}</div>
 ${goal?box('週の目標',goal):'<p class="minor">曜日と開始のきっかけを決めておくと、毎週の予定に反映されます。</p>'}
 ${Number.isFinite(budget)?`<div class="between padtop"><small>学習予算${book.revised==null&&book.initial==null?'（仮）':''}</small><b>${dur(budget)}</b></div>`:''}
 <div class="padtop"><small>${future?'この週':'来週'}の習慣</small><h3>${esc(actionName(plan(planDay)))}</h3><p class="minor">${dayNames(plan(planDay).days)}　${esc(plan(planDay).time)}</p></div>
 ${btn((future?'この週':'来週')+'の習慣を設定','edit-plan','btn soft full padtop',`data-day="${planDay}"`)}</section>
 ${future?'':`<section class="panel"><div class="between"><h2>週の振り返り</h2>${r?pill('保存済み','good'):''}</div>
 <p class="minor">${problem?esc('多かったつまずき　'+reasons[problem][0]+'（'+s.reasonsCount[problem]+'日）'):'続けられた工夫や、次に変えたいことを一つだけ決めます。'}</p>
 ${r?'<div class="padtop">'+box('次の週に試すこと',r.step)+'</div>':''}
 ${next&&next!==r?.step?'<div class="padtop">'+box('週報の来週の予定',next)+'</div>':''}
 ${btn(r?'振り返りを編集':'次の一歩を決める','review','btn full padtop')}
 ${goto(targets.board+'&date='+w,'週次経営会議を開く '+ico('arrow'),'text-btn full padtop')}</section>`}
 ${recent()}</div></div>`
}
const appURL=url=>new URL(url,'https://42dkp7m842-ui.github.io/study-os/').href;
const allApps=()=>[...apps,...state.custom.map(c=>[c.name,'追加リンク',c.url])];
let appQuery='',appGroup=-1;

const pinKey='daily-guide.app-pins.v1';
function readPins(){
 try{
  const v=JSON.parse(localStorage.getItem(pinKey));
  return Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))].slice(0,6):[]
 }catch{return []}
}
let pins=readPins();
const identityMarks=new Map(Object.entries({
 "Study OS": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#14392c\"/><path transform=\"translate(8 8)\" d=\"M4 20V5l8 9 8-9v15M8 20v-5m8 5v-5\" stroke=\"#ebddad\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "USCPA Word Lab": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#203c67\"/><path transform=\"translate(8 8)\" d=\"M3 5h13v12H3zM7 20h13V9M6 9l2 5 2-4 2 4 1-5\" stroke=\"#c7e5ff\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "USCPA Knowledge Lab": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#164e4b\"/><path transform=\"translate(8 8)\" d=\"M12 3 2 8l10 5 10-5zM3 12l9 5 9-5M3 16l9 5 9-5\" stroke=\"#a6f1d4\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "簿記論演習ツール": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#214769\"/><path transform=\"translate(8 8)\" d=\"M4 3h16v18H4zM4 9h16M12 9v12M7 6h5m-5 7h2m6 0h2m-10 4h2m6 0h2\" stroke=\"#ffda96\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "財務諸表論 理論": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#1b3d57\"/><path transform=\"translate(8 8)\" d=\"M5 3h11l3 3v15H5zM9 8h4m-4 4h6m-6 4h3m4-13v4h3\" stroke=\"#cbe7f6\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "国税徴収法 Knowledge Lab": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#183952\"/><path transform=\"translate(8 8)\" d=\"M12 3v17M4 6h16M7 21h10M5 6l-3 8q3 4 6 0L5 6m14 0-3 8q3 4 6 0z\" stroke=\"#ffe6ad\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "FLUENCY LAB": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#25488a\"/><path transform=\"translate(8 8)\" d=\"M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4\" stroke=\"#bfeafa\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "GRAMMAR LAB": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#235349\"/><path transform=\"translate(8 8)\" d=\"M7 4H4v16h3M17 4h3v16h-3M8 12h8m-4-4 4 4-4 4\" stroke=\"#d9edaa\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "RHYTHM": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#22493f\"/><path transform=\"translate(8 8)\" d=\"M2 13h4l3-9 5 16 3-10 2 3h3\" stroke=\"#bceec9\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "CAREER OS": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#203951\"/><path transform=\"translate(8 8)\" d=\"M3 20h18M5 17v-4h5V9h5V5h5M15 3h5v5\" stroke=\"#f4d7a9\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "Money Plan Lab": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#103c46\"/><path transform=\"translate(8 8)\" d=\"M3 20h18M5 16v-4m6 4V9m6 7V6M3 9l6-5 5 1 6-3\" stroke=\"#b0ead8\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "THINK DAY": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#2e503f\"/><path transform=\"translate(8 8)\" d=\"M2 16h20M5 20h14M6 16a6 6 0 0 1 12 0M12 3v3M4 6l2 2m14-2-2 2\" stroke=\"#ffe2a5\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "THE CODE": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#433933\"/><path transform=\"translate(8 8)\" d=\"M10 6H5v6h5v5l-3 2M20 6h-5v6h5v5l-3 2\" stroke=\"#f4dfba\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "MIND CAPITAL": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#313b68\"/><path transform=\"translate(8 8)\" d=\"M12 20C3 17 3 12 3 8c6 1 9 5 9 12Zm0 0c9-3 9-8 9-12-6 1-9 5-9 12Zm-4-10 4-7 4 7\" stroke=\"#e3d6fc\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "Knowledge OS": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#293f5f\"/><path transform=\"translate(8 8)\" d=\"M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M9 7l6 2M7 9l1 6m4 1 4-4\" stroke=\"#bdddfa\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "Recipe Lab": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#71432b\"/><path transform=\"translate(8 8)\" d=\"M3 11h18q-1 9-9 9t-9-9M8 21h8M8 7q-2-2 0-4m5 4q-2-2 0-4m5 4q-2-2 0-4\" stroke=\"#ffdfab\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "LIFE PORTFOLIO": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#59456d\"/><path transform=\"translate(8 8)\" d=\"M3 18 10 6l4 7 3-4 5 9H3M16 5a2 2 0 1 0 .01 0\" stroke=\"#f9dbc6\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
 "BOOK CURATOR": "<svg class=\"signature\" viewBox=\"0 0 40 40\" aria-hidden=\"true\" width=\"40\" height=\"40\"><rect width=\"40\" height=\"40\" rx=\"12\" fill=\"#46362c\"/><path transform=\"translate(8 8)\" d=\"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14\" stroke=\"#edd7af\" stroke-width=\"1.8\" fill=\"none\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"
}));
function brandIcon(name,url){
 return apps.some(([n,,u])=>n===name&&u===url)&&identityMarks.get(name)||ico('apps')
}
function pinShelf(){
 const pinned=pins.map(url=>allApps().find(a=>a[2]===url)).filter(Boolean);
 return pinned.length?`<section class="pinned"><h2>よく使うアプリ</h2><div>${pinned.map(([name,,url])=>goto(url,brandIcon(name,url)+`<span>${esc(name)}</span>`,'pinned-link')).join('')}</div></section>`:''
}
function appRow(name,desc,url){
 return `<div class="app-row">${goto(url,`<span class="ico">${brandIcon(name,url)}</span><div class="grow"><b>${esc(name)}</b><small>${esc(desc)}</small></div>`,'app')}<button type="button" data-pin="${esc(url)}" aria-label="${esc(name)} を固定" aria-pressed="${pins.includes(url)}">${ico('star')}</button></div>`
}
function appsView(){
 const groups=[...GROUPS,...(state.custom.length?[['追加したアプリ',allApps().slice(apps.length)]]:[])];
 if(appGroup>=groups.length)appGroup=-1;
 return `<div class="between title"><h1>アプリを開く</h1>${btn(ico('plus')+' 追加','add-app','btn soft')}</div>
 <div id="pin-shelf">${pinShelf()}</div><div class="pin-help" role="status" id="pin-status">星を押すと、このブラウザで上部に6件まで固定できます。</div>
 <div class="app-finder"><label>${ico('search')}<input type="search" id="app-query" placeholder="名前・目的で検索" aria-label="アプリを検索" value="${esc(appQuery)}"></label>
 <div class="app-filters" role="group" aria-label="目的で絞り込み">${['すべて',...groups.map(g=>g[0])].map((name,i)=>`<button data-group-index="${i-1}" aria-pressed="${appGroup===i-1}">${name}</button>`).join('')}</div><small role="status" id="app-count"></small></div>
 <div class="app-directory">${groups.map(([name,items],i)=>`<section data-group="${i}"><div class="between"><h2>${name}</h2>${i===GROUPS.length?btn('リンクを整理','manage-apps','text-btn'):''}</div>
 <div class="app-list">${items.map(([name,desc,url])=>appRow(name,desc,url)).join('')}</div></section>`).join('')}</div>`
}
function filterApps(){
 const normalize=t=>t.normalize('NFKC').toLowerCase().replace(/\s+/g,'');
 $('pin-shelf').hidden=appGroup>=0||!!appQuery.trim();
 let count=0;
 for(const group of document.querySelectorAll('.app-directory section')){
 let seen=0;
 for(const el of group.querySelectorAll('a.app')){
 const show=(appGroup<0||appGroup===Number(group.dataset.group))&&normalize(el.textContent).includes(normalize(appQuery));
 el.hidden=!show;el.parentElement.hidden=!show;if(show)seen++;
 }
 group.hidden=!seen;count+=seen;
 }
 $('app-count').textContent=count?count+'件のアプリ':'該当なし。検索語や分類を変更してください。';
}
function bindFinder(){
 const field=$('app-query');if(!field)return;
 for(const button of document.querySelectorAll('.app-row button[data-pin]'))button.onclick=()=>{
  const url=button.dataset.pin;
  const next=pins.filter(x=>x!==url&&allApps().some(a=>a[2]===x));
  const adding=!pins.includes(url);
  if(adding&&next.length>=6){$('pin-status').textContent='6件を固定中です。星をもう一度押すと解除できます。';return}
  if(adding)next.unshift(url);
  const y=button.getBoundingClientRect().top;
  pins=next;
  let status=adding?'上部に固定しました。':'固定を解除しました。';
  try{localStorage.setItem(pinKey,JSON.stringify(pins))}catch{status+=' この画面の間のみ有効です。'}
  for(const b of document.querySelectorAll('.app-row button[data-pin]'))b.setAttribute('aria-pressed',String(pins.includes(b.dataset.pin)));
  $('pin-shelf').innerHTML=pinShelf();$('pin-status').textContent=status;
  window.scrollBy({top:button.getBoundingClientRect().top-y,behavior:'instant'})
 };
 field.oninput=()=>{appQuery=field.value;filterApps()};
 const tabs=document.querySelectorAll('[data-group-index]');
 for(const t of tabs)t.onclick=()=>{appGroup=Number(t.dataset.groupIndex);for(const el of tabs)el.setAttribute('aria-pressed',String(el===t));filterApps()};
 filterApps();
}
const sheet=$('sheet');
function openSheet(title,body){
 sheet.innerHTML=`<div class="between sheet-top"><h2 id="sheet-title">${esc(title)}</h2>${btn(ico('close'),'close-sheet','icon-btn','aria-label="閉じる"')}</div><div class="sheet-body stack">${body}<p id="error" class="warn minor" role="alert" hidden></p></div>`;
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0
}
function error(message){const el=$('error');el.hidden=false;el.textContent=message;el.scrollIntoView({block:'nearest'})}
const submit=label=>`<button type="submit" class="btn full">${esc(label)}</button>`;
const option=(k,label,v)=>`<option value="${esc(k)}" ${v===k?'selected':''}>${esc(label)}</option>`;
function planForm(requested){
 const c=context(today),k=requested===today&&(c.x.result||c.complete)?shift(today,1):requested;
 const p=plan(k),rh=arr(rhythm?.habits).filter(h=>h?.id&&h.title&&h.active!==false);
 const choices=allApps().map(([name,,url])=>[name,appURL(url)]);
 const next=Object.keys(state.plans).filter(d=>d>k).sort()[0];
 openSheet('最優先の習慣',`<form id="plan-form" class="stack" data-day="${k}">
 <p class="minor">${requested!==k?'今日の実績を残し、明日から変更します。':''}${stamp(k)}から${next?stamp(shift(next,-1))+'まで。':'毎週繰り返します。'}ガイドだけに反映されます。</p>
 <label>取り組むこと<select name="kind">${option('study','学習時間 · Study OS',p.kind)+option('custom','自分で決める',p.kind)+(rh.length||p.kind==='rhythm'?option('rhythm','登録した習慣 · RHYTHM',p.kind):'')}</select></label>
 <div class="stack" data-kind="study"><div class="pair"><label>通常（分）<input type="number" name="target" min="1" max="240" required inputmode="numeric" value="${p.target}"></label><label>最低限（分）<input type="number" name="low" min="1" max="240" required inputmode="numeric" value="${p.low}"></label></div><small>Study OS に記録した1日の学習時間の合計で判定します。</small></div>
 <div class="stack" data-kind="custom"><label>通常の行動<input name="title" required maxlength="100" placeholder="USCPAの単語を20語復習する" value="${p.kind==='custom'?esc(p.title):''}"></label><label>忙しい日の最低限<input name="mini" required maxlength="100" placeholder="単語を3語だけ復習する" value="${p.kind==='custom'?esc(p.mini):''}"></label>
 <label>使うアプリ<select name="url">${option('','リンクなし',p.url)+choices.map(([name,url])=>option(url,name,p.url)).join('')+(p.url&&!choices.some(a=>a[1]===p.url)?option(p.url,'設定済みのリンク',p.url):'')}</select></label></div>
 <div class="stack" data-kind="rhythm"><label>RHYTHMの習慣<select name="habit" required>${rh.map(h=>option(h.id,h.title,p.habit)).join('')+(p.kind==='rhythm'&&!rh.some(h=>h.id===p.habit)?option(p.habit,p.title+'（保存済み）',p.habit):'')}</select></label><small>RHYTHM側で対象になっている日に、達成と最低限の記録を参照します。</small></div>
 <fieldset><legend>取り組む曜日</legend><div class="weekedit">${[1,2,3,4,5,6,0].map(d=>`<label><input type="checkbox" name="days" value="${d}" ${p.days.includes(d)?'checked':''}><span>${'日月火水木金土'[d]}</span></label>`).join('')}</div></fieldset>
 <label>開始のきっかけ<input name="cue" maxlength="150" placeholder="例　朝のコーヒーをいれたら" value="${esc(p.cue)}"></label>
 <label>開始時刻 <small>任意・通知なし</small><input type="time" name="time" value="${esc(p.time)}"></label>
 <small>日別の調整を優先します。2027年1月1日・2日は休養が初期値です。</small>
 ${submit('この習慣で続ける')}</form>`);
 toggleKind(true)
}
function toggleKind(initial=false){
 const form=$('plan-form'),kind=form.elements.kind.value;
 for(const div of form.querySelectorAll('[data-kind]')){
  div.hidden=kind!==div.dataset.kind;
  for(const el of div.querySelectorAll('input,select'))el.disabled=div.hidden
 }
 const cue=form.elements.cue;
 if(!initial){if(kind!=='study'&&cue.value===defaultPlan().cue)cue.value='';if(kind==='study'&&!cue.value)cue.value=defaultPlan().cue}
}
function savePlan(f,data){
 const k=f.dataset.day,p=plan(k),kind=data.get('kind'),d=data.getAll('days').map(Number);
 if(!d.length)return error('曜日を1日以上選んでください。');
 const next={...defaultPlan(),kind,days:d,cue:data.get('cue').trim(),time:data.get('time')};
 if(kind==='study'){
  next.target=Number(data.get('target'));next.low=Number(data.get('low'));
  if(next.low>next.target)return error('最低限は通常の時間以下にしてください。')
 }else if(kind==='custom'){
  next.title=data.get('title').trim();next.mini=data.get('mini').trim();next.url=data.get('url');
  if(!next.title||!next.mini)return error('通常と最低限の行動を入力してください。')
 }else{
  next.habit=data.get('habit');const h=linkedHabit(next);if(!h&&next.habit!==p.habit)return error('習慣を選び直してください。');
  next.title=h?actionName(next,false,h):p.title;next.mini=h?actionName(next,true,h):p.mini
 }
 if(k<today)return error('日付が変わりました。画面を開き直してください。');
 change(()=>{
  state.plans[k]=next;
  if(k===today&&state.days[k]){const x=entry(k);delete x.timer;if(!x.reason&&!x.later)delete x.mode}
 },stamp(k)+'からの習慣を保存しました')
}


function adjustDay(k){
 const {x,p}=context(k);
 openSheet(stamp(k)+'だけ調整',`<form id="adjust-form" class="stack" data-day="${k}">
 <p class="minor">この日の行動と開始時刻を、毎週の設定とは別に決められます。</p>
 <label>取り組む量<select name="mode">${option('','いつもの設定に戻す',x.mode||'')+option('normal','通常　'+actionName(p),x.mode)+option('minimum','最低限　'+actionName(p,true),x.mode)+option('rest','休養にする',x.mode)}</select></label>
 <label>この日だけの開始時刻<input type="time" name="time" value="${x.later||''}"></label><small>空欄でいつもの時刻を使います。休養日は時刻を指定しても実行の対象外です。</small>
 ${submit('この日を保存')}</form>`)
}
function rescue(){
 openSheet('今は難しいとき',`<p class="minor">一番近い理由を選ぶと、今日できる対処を提案します。</p>
 <div class="pair">${Object.entries(reasons).map(([key,[title]])=>btn(esc(title),'reason','chip',`data-reason="${key}" aria-pressed="false"`)).join('')}</div>
 <div id="remedy" class="stack" aria-live="polite"></div>`);
 suggest(entry(today).reason||'time')
}
function suggest(reason){
 const [label,tip,action]=reasons[reason],p=plan(today),start=mins(clock())+30;
 for(const b of sheet.querySelectorAll('[data-reason]'))b.setAttribute('aria-pressed',b.dataset.reason===reason);
 const low=actionName(p,true);
 const options={minimum:'最低限にする',later:'時刻を決める',rest:'今日は休む'};
 $('remedy').innerHTML=`<form id="rescue-form" class="stack" data-reason="${reason}">${box(label,tip)}
 <label>短くするなら</label><p class="minor">${esc(low)}</p>
 <div class="actions">${['minimum','rest'].map(k=>btn(options[k],'recover','btn '+(action===k?'':'secondary'),`data-mode="${k}"`)).join('')}</div>
 <div class="divider"></div>
 <label>今日の再開時刻<input type="time" name="time" required value="${start<1440?hm(start):''}"></label>
 <small>ガイド上に表示します。通知は届きません。</small>
 <button type="submit" class="btn full ${action==='later'?'':'secondary'}">この時刻に変更</button>
 ${context(today).complete?'':btn('今日は見送る（未達として残す）','recover','text-btn','data-mode="skip"')}</form>`;
 $('error').hidden=true
}
function recordRecovery(mode,reason,time){
 update(x=>{
  x.reason=reason;delete x.timer;delete x.later;
  if(mode==='skip'){x.result='skip';return}
  if(mode==='later')x.later=time;
  else x.mode=mode
 },mode==='later'?time+' に変更しました':mode==='rest'?'今日は休養にしました':mode==='skip'?'見送りを記録しました':'最低限に切り替えました')
}
function review(){
 const w=shownWeek,s=summarize(w),saved=state.reviews[w],key=saved?.reason??s.obstacle??'';
 const alt=weeklyBook(w).weeklyReport?.plan;
 openSheet('週の振り返り',`<form id="review-form" class="stack" data-week="${w}">
 ${box(span(w),'実行 '+s.complete+' / '+s.total+'日　うち最低限 '+s.mini+'日')}
 <label>つまずいた理由<select name="reason">${option('','特になし・続けたいこと',key)+Object.entries(reasons).map(([k,[title]])=>option(k,title+(s.reasonsCount[k]?'（'+s.reasonsCount[k]+'日）':''),key)).join('')}</select></label>
 <div id="advice" class="stack"></div>
 <label>次の週に試すことを一つ<textarea required rows="3" name="step" maxlength="300" placeholder="例　通勤電車に乗ったら、単語帳を開く">${esc(saved?.step??str(alt,300))}</textarea></label>
 <small>次の週の「週間」に表示します。前日のメモがなければ「今日」にも表示します。</small>
 ${submit('振り返りを保存')}</form>`);
 advice(key)
}
const tipFor=k=>reasons[k]?.[1]||'一番うまくいった時間帯に、同じ行動を繰り返す。';
function advice(k){$('advice').innerHTML=box('提案',tipFor(k))+btn('この提案を使う','use-tip','btn soft')}
function noteForm(){
 const k=shift(today,1),tomorrow=context(k),slot=tomorrow.p.kind==='study'&&!tomorrow.off?slotsFor(k).find(t=>!t.done):null;
 const suggestion=slot?slot.start+'に「'+(slot.title||slot.subject||'学習')+'」から始める。':'';
 openSheet('明日へのメモ',`<form id="note-form" class="stack"><label>明日、何をしたら何を始める？<textarea rows="4" maxlength="4000" name="note" placeholder="例　朝食後にFARの前回間違えた1問を解く。">${esc(entry(today).note)}</textarea></label>${suggestion?btn('明日の最初の予定を追記','insert-session','btn soft','data-suggestion="'+esc(suggestion)+'"'):''}<p class="minor">明日の「今日」に表示します。空欄で保存するとメモを消せます。</p>${submit('メモを保存')}</form>`)
}
function settings(){
 let pref={};
 try{pref=JSON.parse(localStorage.getItem('personal-os-sync-v1:study'))||{}}catch{}
 const syncStatus=pref.enabled?'自動同期の設定はオンです。':'自動同期の設定はオフです。';
 const last=str(pref.lastSync,60);
 openSheet('連携・使い方・保存',`<div>
 <div class="between"><h3>このブラウザの記録</h3>${btn(ico('renew')+' 再読込','refresh','text-btn')}</div>
 <div class="entry"><div class="grow">${goto(targets.today,'Study OS '+ico('arrow'),'big-link')}<small>学習時間・日報・週報・学習枠</small></div>${pill(study?'参照中':'未連携',study?'good':'')}</div>
 <div class="entry"><div class="grow">${goto(targets.rhythm,'RHYTHM '+ico('arrow'),'big-link')}<small>習慣・開始のきっかけ・達成記録</small></div>${pill(rhythm?'参照中':'未連携',rhythm?'good':'')}</div></div>
 <p class="minor">週間アプリとこのガイドは同じブラウザの保存領域で連携します。ホーム画面版とSafariで記録が異なる場合は、週間アプリの「ガイド」から開いてください。RHYTHMはこの端末の記録を参照します。</p>
 <section class="stack"><div><h3>端末間のクラウド同期</h3>
 <p class="minor">${syncStatus}${last?' 週間アプリの最終同期　'+esc(last):''}</p>
 <p class="minor">両端末の週間アプリで同じアカウントを使います。ガイドの目標、達成、翌日へのメモ、週の振り返りも一緒に同期します。ガイドだけを開いている間は端末に保存し、週間アプリを開いている間に同期します。</p></div>
 ${goto('./?guide=sync','週間アプリで同期を確認 '+ico('arrow'),'btn full')}</section>
 <div><details><summary>朝・日中・夜の使い方</summary>
 <p class="minor">朝は「今日」の一番上を確認。変更から習慣、曜日、時刻を選べます。最初は月〜土の学習25分、最低限は5分です。日曜は休養が基本です。</p>
 <p class="minor">予定が崩れたら「今は難しい」を押し、量や時刻を変えます。休養は集計対象外、見送りは未達として残ります。タイマーと再開時刻は画面上の目安です。通知や自動記録はありません。</p>
 <p class="minor">夜は明日へのメモを一つ。週末は「週間」で実行日を確認し、来週の工夫を一つ保存します。「アプリ」の「学習・英語」にある GRAMMAR LAB は英文法の練習用です。ガイドの習慣にリンクを設定できます。文法の学習記録は別保存です。自分のリンクも追加できます。</p></details>
 <details><summary>達成の数え方</summary><p class="minor">利用開始からの対象日と旧版の記録日を月〜日ごとに集計します。最低限の達成も1日です。補助チェックは別に扱います。</p><p class="minor">学習はStudy OSの実績合計、RHYTHMは選択した習慣の達成・最低限を反映します。参照値は元の記録に合わせて変わります。手動の達成は週間アプリにも表示します。学習時間やRHYTHMの実績は増えません。</p><p class="minor">週間アプリから学習枠と実績を読み込みます。日報と週報には、ガイドに保存したメモや次の一歩を追加できます。</p></details></div>
 <section class="stack"><div><h3>ガイドのバックアップ</h3><p class="minor">追加リンクとタイマーは端末ごとに保存します。ガイド専用JSONは追加リンクも含む控えです。復元後は同期する内容も変わります。</p></div>
 ${btn(readProblem?'読み込めなかったデータを書き出す':'JSONを書き出す','export','btn secondary full')}
 <label>ガイドのJSONを復元<input id="import" type="file" accept=".json,application/json"></label></section><small>DAILY GUIDE　2.1</small>`)
}
function exportJSON(){
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([readProblem?savedRaw:JSON.stringify(state,null,2)],{type:'application/json'}));
 link.download='daily-guide-'+today+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function restore(input){
 const file=input.files?.[0];if(!file)return;
 try{
  const backup=normalize(JSON.parse(await file.text()));
  if(!sheet.open||!input.isConnected)return;
  if(stale||localStorage.getItem(KEY)!==savedRaw)return error('他の画面で記録が変わりました。読み込み直してください。');
  if(!confirm('ガイドの設定・記録・追加リンクをこのバックアップで置き換えますか？'))return;
  const data=JSON.stringify(backup);localStorage.setItem(KEY,data);savedRaw=data;state=backup;readProblem=temporary=false;storageOK=true;
  sheet.close();render();toast('ガイドを復元しました')
 }catch{if(input.isConnected)error('復元できませんでした。ガイドのJSON形式と空き容量を確認してください。')}
 finally{input.value=''}
}
function addApp(){
 openSheet('アプリを追加',`<form id="add-app" class="stack"><label>アプリ名<input required name="name" maxlength="80" placeholder="例　読書ノート"></label><label>URL<input type="url" required name="url" inputmode="url" autocomplete="off" placeholder="https://"></label><small>https で始まるURLを登録できます。ログイン情報を含むリンクは避けてください。</small>${submit('追加する')}</form>`)
}
function manageApps(){
 openSheet('追加リンクの整理',state.custom.map(({name,url},i)=>`<div class="between"><div class="grow"><b>${esc(name)}</b><p class="minor">${esc(new URL(url).hostname)}</p></div>${btn('削除','remove','btn danger',`data-index="${i}"`)}</div>`).join(''))
}


function render(){
 const tabs={today:'今日',week:'週間',apps:'アプリ'};
 view=Object.hasOwn(tabs,location.hash.slice(1))?location.hash.slice(1):'today';
 $('settings').innerHTML=ico('settings');
 $('nav').innerHTML=Object.entries(tabs).map(([k,title])=>`<a href="#${k}" ${view===k?'aria-current="page"':''}>${ico(k)}${title}</a>`).join('');
 const warning=stale?'別の画面で記録が変わりました。今の内容をJSONに保存してから再読み込みしてください。':readProblem?'記録を読み込めなかったため、上書きを停止しています。設定で書き出しと復元ができます。':!storageOK?'このブラウザに保存できません。閉じる前にJSONを書き出してください。':'';
 const main=$('main'),opened=[...main.querySelectorAll('details[open]')].map(d=>d.querySelector('summary')?.textContent);
 main.innerHTML=(warning?`<div class="callout warn side-title">${warning} ${btn('設定','settings','text-btn')} ${stale?btn('再読み込み','reload','text-btn'):''}</div>`:'')+({today:todayView,week:weekView,apps:appsView})[view]();if(view==="apps")bindFinder();
 for(const d of main.querySelectorAll('details'))if(opened.includes(d.querySelector('summary')?.textContent))d.open=true
}
function showWeek(k){
 picked=k;shownWeek=week(k);
 if(location.hash!=='#week')location.hash='week';
 else{render();window.scrollTo(0,0)}
}
function setMode(mode){
 const c=context(today);if(c.mode===mode&&c.result!=='skip')return;
 update(x=>{
  x.mode=mode;delete x.timer;
  if(mode==='rest')delete x.later;
  if(x.result==='skip')delete x.result
 },mode==='rest'&&c.complete?'今日の達成記録は残ります':fmtModes[mode]+'に切り替えました')
}
function markResult(result){
 update(x=>{x.result=result;delete x.timer;delete x.later},result==='mini'?'最低限を達成しました':'今日の習慣を記録しました')
}
function timerAction(action){
 update(x=>{
  if(action==='stop'){delete x.timer;return}
  if(action==='pause'){
   if(!x.timer)return;
   if(x.timer.end){x.timer.left=Math.max(0,x.timer.end-Date.now());x.timer.end=0}
   else x.timer.end=Date.now()+x.timer.left;
   return
  }
  const {p,mode,act}=context(today),low=mode==='minimum';
  const n=p.kind==='study'?Math.max(1,(low?p.low:p.target)-act):low||firstUrl(p)?5:25;
  x.timer={end:Date.now()+n*60000,left:n*60000};delete x.later
 })
}
document.addEventListener('submit',e=>{
 const f=e.target;e.preventDefault();
 if(checkDate())return;
 if(stale||readProblem)return error('記録の保護中です。設定で内容を確認してください。');
 const data=new FormData(f),val=k=>str(data.get(k),10000).trim();
 if(f.id==='plan-form')return savePlan(f,data);
 if(f.id==='adjust-form'){
  const k=f.dataset.day;
  return change(()=>{const x=editDay(k);delete x.mode;delete x.later;if(val('mode'))x.mode=val('mode');if(validTime(val('time'))&&x.mode!=='rest')x.later=val('time')},stamp(k)+'の予定を保存しました')
 }
 if(f.id==='note-form')return update(x=>x.note=val('note'),'メモを保存しました');
 if(f.id==='review-form'){
  if(!val('step'))return error('来週に試すことを入力してください。');
  return change(()=>{state.reviews[f.dataset.week]={step:val('step'),reason:val('reason'),saved:today}},'次の一歩を保存しました')
 }
 if(f.id==='rescue-form'){
  if(!validTime(val('time'))||val('time')<=clock())return error('今日のこれからの時刻を選んでください。');
  return recordRecovery('later',f.dataset.reason,val('time'))
 }
 if(f.id==='add-app'){
  if(!val('name')||!linkOK(val('url')))return error('名前と有効なhttpsのURLを入力してください。');
  const url=new URL(val('url')).href;
  if(allApps().some(a=>appURL(a[2])===url))return error('このURLは登録済みです。');
  return change(()=>state.custom.push({name:val('name'),url}),'アプリを追加しました')
 }
});
document.addEventListener('change',e=>{
 const t=e.target;
 if(t.name==='kind')toggleKind();
 if(t.name==='reason')advice(t.value);
 if(t.id==='import')restore(t)
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-do]');if(!b||b.disabled||checkDate())return;
 const {do:action,day:k,id,reason,index}=b.dataset;
 switch(action){
  case 'day':case 'next-day':showWeek(k);break;
  case 'week':showWeek(today);break;
  case 'prev-week':showWeek(shift(picked,-7));break;
  case 'next-week':if(shownWeek<nextWeek())showWeek(shift(picked,7));break;
  case 'edit-plan':planForm(k);break;
  case 'adjust':adjustDay(k);break;
  case 'normal':case 'minimum':case 'rest':setMode(action);break;
  case 'mark':update(x=>{if(x.marks[id])delete x.marks[id];else x.marks[id]=true});break;
  case 'done':case 'mini':markResult(action);break;
  case 'undo':case 'reset':update(x=>{delete x.result;delete x.marks.focus;if(action==='reset')x.mode='minimum'},action==='reset'?'最低限から再開します':'手動記録を取り消しました');break;
  case 'start':case 'stop':case 'pause':timerAction(action);break;
  case 'rescue':rescue();break;
  case 'reason':suggest(reason);break;
  case 'recover':recordRecovery(b.dataset.mode,$('rescue-form').dataset.reason);break;
  case 'insert-session':{
   const area=$('note-form').elements.namedItem('note'),text=$('note-form').querySelector('[data-suggestion]').dataset.suggestion;
   const value=area.value+(area.value?'\n':'')+text;
   if(value.length>area.maxLength)return error('文字数を減らしてから予定を追記してください。');
   if(!area.value.includes(text))area.value=value;
   area.focus();break;
  }
  case 'note':noteForm();break;
  case 'review':review();break;
  case 'use-tip':{const f=$('review-form');f.elements.step.value=tipFor(f.elements.reason.value);f.elements.step.focus();break}
  case 'settings':settings();break;
  case 'close-sheet':sheet.close();break;
  case 'add-app':addApp();break;
  case 'manage-apps':manageApps();break;
  case 'remove':if(confirm('「'+state.custom[Number(index)].name+'」を一覧から削除しますか？ 設定済みの習慣のリンクは残ります。'))change(()=>state.custom.splice(Number(index),1),'一覧から削除しました');break;
  case 'export':exportJSON();break;
  case 'reload':location.reload();break;
  case 'refresh':sheet.close();refresh().then(()=>toast('記録を読み直しました'));break
 }
});
let lastMinute=clock(),refreshId=0;
function checkDate(){
 const now=key(new Date());if(today===now)return false;
 if(sheet.open)sheet.close();
 today=now;picked=today;shownWeek=week(today);refresh();toast('日付が変わりました。今日の予定を更新しました。');return true
}
function reloadState(){
 let raw;
 try{raw=localStorage.getItem(KEY)}catch{storageOK=false;return}
 try{
  if(savedRaw===raw)return;
  if(sheet.open||temporary||!raw){stale=true;return}
  const next=normalize(JSON.parse(raw));state=next;savedRaw=raw;stale=readProblem=false;storageOK=true
 }catch{stale=true}
}
async function refresh(){
 const id=++refreshId;reloadState();readStudy();render();
 const data=await readRhythm();if(id!==refreshId)return;
 const before=rhythm;rhythm=Array.isArray(data?.habits)&&Array.isArray(data?.habitLogs)?data:null;
 if(before||rhythm)render()
}
window.addEventListener('hashchange',()=>{if(sheet.open)sheet.close();render();window.scrollTo(0,0);$('main').focus({preventScroll:true})});
window.addEventListener('storage',e=>{if(!e.key||[KEY,CACHE_KEY,'study-os-local-v1','rhythm-life-fallback-v1'].includes(e.key))refresh()});
window.addEventListener('pageshow',e=>{if(e.persisted&&!checkDate())refresh()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!checkDate())refresh()});
setInterval(()=>{
 if(document.hidden||checkDate())return;
 const timer=entry(today).timer,node=$('timer');
 if(timer?.end&&node){
  const label=timerText(timer);
  if(label==='時間です'&&node.textContent!==label)render();
  else node.textContent=label
 }
 if(lastMinute!==clock()){lastMinute=clock();if(view==='today'&&!sheet.open&&(entry(today).later||slotsFor(today).length))render()}
},1000);
if(location.hash.startsWith('#week=')){
 const target=location.hash.slice(6);
 if(validDate(target)&&target>=shift(today,-730)&&target<=shift(today,35)){
  picked=target;shownWeek=week(target)
 }
 history.replaceState(null,'','#week')
}
if((migrate||savedRaw===null)&&storageOK)persist();
refresh();
if(location.protocol==='https:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
