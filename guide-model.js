// Shared validation and read-only calculations for DAILY GUIDE and Study OS.
'use strict';
window.DailyGuideModel=(()=>{
const KEY='management-daily-guide-v1', CACHE_KEY='daily-guide-agenda-2';
const GROUPS=[
['学習・英語',[
['Study OS','今日の予定・実績','./'],
['USCPA Word Lab','英単語・復習','https://42dkp7m842-ui.github.io/uscpa-wordlab/'],
['USCPA Knowledge Lab','論点・弱点整理','https://42dkp7m842-ui.github.io/uscpa-knowledge-lab/'],
['簿記論演習ツール','問題演習・PDF','https://42dkp7m842-ui.github.io/bookkeeping-lab/'],
['財務諸表論 理論','理論暗記','https://42dkp7m842-ui.github.io/zaim-theory-lab/'],
['国税徴収法 Knowledge Lab','理論・演習','https://42dkp7m842-ui.github.io/kokucho-knowledge-lab/'],
['FLUENCY LAB','自然な英会話','https://42dkp7m842-ui.github.io/uscpa-wordlab/fluency/'],
['GRAMMAR LAB','英文法・会話・USCPA読解','https://42dkp7m842-ui.github.io/uscpa-wordlab/grammar/']
]],
['習慣・経営',[
['RHYTHM','習慣の実績','https://42dkp7m842-ui.github.io/the-code/rhythm/'],
['CAREER OS','長期計画','./career-os/'],
['Money Plan Lab','資金繰り・家計','https://42dkp7m842-ui.github.io/money-plan-lab/'],
['THINK DAY','思考・重要な決定','https://think-day-journal-yu.velvetysycamore257.chatgpt.site'],
['THE CODE','価値観・行動指針','https://42dkp7m842-ui.github.io/the-code/'],
['MIND CAPITAL','メンタル・実践知識','./thinking-lab/'],
['Knowledge OS','経済・企業知識','./knowledge-os/']
]],
['生活・体験',[
['Recipe Lab','料理・献立','https://42dkp7m842-ui.github.io/recipe-lab/'],
['LIFE PORTFOLIO','趣味・体験','https://42dkp7m842-ui.github.io/life-portfolio/'],
['BOOK CURATOR','本・選書・読書の美術館','https://book-curator-gallery.velvetysycamore257.chatgpt.site']
]]];
const pad=n=>String(n).padStart(2,'0'), key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),date=k=>new Date(k+'T12:00:00'),day=k=>date(k).getDay();
const shift=(k,n)=>{const d=date(k);d.setDate(d.getDate()+n);return key(d)};
const week=k=>shift(k,-((day(k)+6)%7)),days=w=>Array.from({length:7},(_,i)=>shift(w,i));
const short=k=>+k.slice(5,7)+'/'+ +k.slice(8), dow=k=>'日月火水木金土'[day(k)],stamp=k=>short(k)+'（'+dow(k)+'）';
const validDate=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k)&&key(date(k))===k;
const validTime=s=>typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s), clock=()=>{const d=new Date();return pad(d.getHours())+':'+pad(d.getMinutes())};
const mins=s=>validTime(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):0;
const hm=n=>pad(Math.floor(n/60))+':'+pad(n%60), dur=n=>n>=60?Math.floor(n/60)+'時間'+(n%60?Math.round(n%60)+'分':''):Math.round(n)+'分';
const obj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),arr=v=>Array.isArray(v)?v:[],str=(x,max=200)=>typeof x==='string'?x.slice(0,max):'';
const linkOK=t=>{try{if(typeof t!=='string')return false;const a=new URL(t);return a.protocol==='https:'&&!a.username&&!a.password}catch{return false}};
const fmtModes={normal:'通常',minimum:'最低限',rest:'休養'}, labels={done:'通常達成',mini:'最低限達成',skip:'見送り',off:'休養',blank:'記録なし',next:'予定',open:'未完了'};
const reasons={
 time:['時間が足りない','次の空き時間に最低限だけ取り組む。','minimum'],
 energy:['疲れている','作業を一つに絞り、最低限で切り上げる。','minimum'],
 phone:['スマホが気になる','通知を切り、使わない端末を手の届かない所に置く。','minimum'],
 vague:['始め方に迷う','最初の一手だけ決め、終わるまで他のことは後回しにする。','minimum'],
 change:['予定が変わった','今日の空き時間に開始時刻を移す。','later'],
 health:['体調・休息を優先','今日は休み、次の予定日に戻る。','rest']
};
const blank=()=>({version:2,since:key(new Date()),days:{},plans:{},reviews:{},custom:[]});
const defaultPlan=()=>({kind:'study',days:[1,2,3,4,5,6],target:25,low:5,cue:'最初の学習枠になったら、教材を開く',time:'',title:'',mini:'',url:'',habit:''});
const planTypes=['study','custom','rhythm'];
function normalize(raw){
 const need=c=>{if(!c)throw Error('ガイドのバックアップ形式を確認してください。')};
 need(obj(raw)&&[1,2].includes(raw.version)&&obj(raw.days)&&Array.isArray(raw.custom));
 const out=blank(),v2=raw.version===2;
 if(v2){need(validDate(raw.since)&&obj(raw.plans)&&obj(raw.reviews));out.since=raw.since}
 for(const a of raw.custom){need(obj(a)&&str(a.name).trim()&&linkOK(a.url));out.custom.push({name:str(a.name,80),url:new URL(a.url).href})}
 for(const [k,a] of Object.entries(raw.days)){
  need(validDate(k)&&obj(a)&&obj(a.marks)&&(a.mode==null||Object.hasOwn(fmtModes,a.mode)));
  const marks=Object.fromEntries(Object.entries(a.marks).filter(([id,b])=>['focus','plan','close','money','rest','weekly','rhythm'].includes(id)&&b===true));
  const x={marks,note:str(a.note,4000)};
  if(a.mode)x.mode=a.mode;
  if(v2){
   if(a.result){need(['done','mini','skip'].includes(a.result));x.result=a.result}
   if(validTime(a.later))x.later=a.later;
   if(Object.hasOwn(reasons,a.reason))x.reason=a.reason;
   if(a.timer&&Number.isFinite(a.timer.end)&&Number.isFinite(a.timer.left)&&a.timer.left>=0&&a.timer.left<=14400000)x.timer={end:a.timer.end,left:a.timer.left};
   if(a.legacy)x.legacy=true;
  }else{
   x.legacy=true;
   if(marks.focus&&a.mode!=='rest')x.result=a.mode==='minimum'?'mini':'done';
  }
  out.days[k]=x;
 }
 for(const [k,p] of Object.entries(v2?raw.plans:{})){
  need(validDate(k)&&obj(p)&&planTypes.includes(p.kind)&&Array.isArray(p.days)&&p.days.length&&p.days.every(d=>Number.isInteger(d)&&d>=0&&d<=6));
  need(Number.isInteger(p.target)&&p.target>=1&&p.target<=240&&Number.isInteger(p.low)&&p.low>=1&&p.low<=p.target);
  need((!p.time||validTime(p.time))&&(!p.url||linkOK(p.url)));
  if(p.kind==='custom')need(str(p.title).trim()&&str(p.mini).trim());
  if(p.kind==='rhythm')need(str(p.habit)&&str(p.title));
  out.plans[k]={kind:p.kind,days:[...new Set(p.days)],target:p.target,low:p.low,cue:str(p.cue),time:p.time||'',title:str(p.title),mini:str(p.mini),url:p.url||'',habit:str(p.habit)};
 }
 for(const [k,r] of Object.entries(v2?raw.reviews:{})){need(validDate(k)&&obj(r));out.reviews[k]={step:str(r.step,300),reason:Object.hasOwn(reasons,r.reason)?r.reason:'',saved:str(r.saved,30)}}
 return out;
}
// Only read the same browser's existing records. Never create a RHYTHM database.
async function readRhythm(){
 let fallback=null;
 try{fallback=JSON.parse(localStorage.getItem('rhythm-life-fallback-v1'))}catch{}
 try{
  if(!window.indexedDB)return fallback;
  if(indexedDB.databases&&!(await indexedDB.databases()).some(db=>db.name==='rhythm-life-db'))return fallback;
  const data=await new Promise(resolve=>{
   let settled=false;const finish=x=>{if(!settled){settled=true;clearTimeout(limit);resolve(x)}};
   const limit=setTimeout(()=>finish(null),2400),open=indexedDB.open('rhythm-life-db');
   open.onupgradeneeded=()=>{open.transaction.abort();finish(null)};
   open.onblocked=open.onerror=()=>finish(null);
   open.onsuccess=()=>{
    const db=open.result;
    try{
     if(settled||!db.objectStoreNames.contains('documents'))return finish(null);
     const tx=db.transaction('documents','readonly'),req=tx.objectStore('documents').get('primary');
     req.onsuccess=()=>finish(req.result);req.onerror=tx.onabort=()=>finish(null)
    }catch{finish(null)}finally{db.close()}
   }
  });return data||fallback
 }catch{return fallback}
}

function create(env){
const entry=k=>env.state.days[k]||{marks:{},note:''};
const plan=k=>env.state.plans[Object.keys(env.state.plans).filter(d=>d<=k).sort().at(-1)]||defaultPlan();
const doc=k=>env.rhythm?.settings?.kono?.days?.[k]||{};
const isHoliday=k=>k==='2027-01-01'||k==='2027-01-02';
const winter=k=>k>='2026-12-29'&&k<='2027-01-04';
const studyTotal=k=>arr(env.study?.logs).reduce((n,l)=>n+(l?.date===k&&Number.isFinite(l.minutes)&&l.minutes>0?l.minutes:0),0);
const weeklyBook=k=>env.study?.management?.weeks?.[week(k)]||{};
const boardDay=k=>(day(k)===6&&!isHoliday(k))||k==='2027-01-04';
const boardRef=k=>k==='2027-01-04'?'2027-01-02':k;
const linkedHabit=p=>arr(env.rhythm?.habits).find(h=>h?.id===p.habit);
const savedHabits=k=>arr(env.rhythm?.habitLogs).filter(l=>l?.date===k);
function activeAt(h,k){
 const breaks=arr(h.pausePeriods);
 return (!h.startDate||k>=h.startDate)&&(!h.endDate||k<=h.endDate)&&!(h.active===false&&!breaks.length)&&!breaks.some(p=>p?.start&&k>=p.start&&(!p.end||k<=p.end))
}
function habitDue(h,k){
 if(!activeAt(h,k))return false;
 switch(h.frequency){
 case 'weekly':{const from=week(k);return arr(env.rhythm?.habitLogs).filter(l=>l?.habitId===h.id&&l.date>=from&&l.date<k&&['done','minimum','partial'].includes(l.status)&&Number(l.amount)>0&&Number(l.amount)>=Number(h.minimumTarget??1)).length<Number(h.weeklyTarget??3)}
 case 'weekdays':return day(k)>=1&&day(k)<=5;
 case 'custom':return arr(h.days).map(Number).includes(day(k));
 case 'monthly':{const d=date(k);return d.getDate()===Math.min(Math.max(Number(h.monthDay)||1,1),new Date(d.getFullYear(),d.getMonth()+1,0).getDate())}
 default:return !h.frequency||h.frequency==='daily'
 }
}
function habitsFor(k){
 const logs=savedHabits(k);
 return arr(env.rhythm?.habits).filter(h=>h&&h.id&&str(h.title)&&(habitDue(h,k)||logs.some(l=>l.habitId===h.id))).map(h=>({h,status:logs.find(l=>l.habitId===h.id)?.status||''})).sort((a,b)=>(+b.h.priority||2)-(+a.h.priority||2))
}
function studyType(k){
 const s=env.study?.days?.[k]?.type||env.study?.dailyPlans?.[k]?.current?.type;
 if(winter(k))return isHoliday(k)?'off':'winter';
 return s||(day(k)===0?'sunday':day(k)===6?'saturday':!env.study?'':arr(env.study?.settings?.remoteDays).includes(day(k))?'remote':'office')
}
function context(k){
 const x=entry(k),p=plan(k),type=studyType(k),habit=p.kind==='rhythm'?linkedHabit(p):null;
 const act=studyTotal(k),log=habit&&savedHabits(k).find(l=>l.habitId===habit.id);
 let due=p.days.includes(day(k));
 if(p.kind==='study'&&!Object.keys(env.state.plans).some(d=>d<=k)&&['sundayStudy','weekendAway','winter','saturday'].includes(type))due=true;
 if(isHoliday(k)||p.kind==='study'&&type==='off'||habit&&(!habitDue(habit,k)||log?.status==='rest'))due=false;
 let mode=x.mode||(due?'normal':'rest'),auto='';
 if(k<=env.today&&k>=env.state.since&&(due||mode!=='rest')){
  if(p.kind==='study')auto=act>=p.target?'done':act>=p.low?'mini':'';
  if(habit)auto=log?.status==='done'?'done':log?.status==='minimum'?'mini':'';
 }
 const result=x.result==='done'||auto==='done'?'done':x.result==='mini'||auto==='mini'?'mini':x.result==='skip'?'skip':'';
 const off=mode==='rest',complete=result==='done'||result==='mini';
 const status=k<env.state.since&&!env.state.days[k]?'blank':result||(off?'off':k>env.today?'next':k===env.today?'open':env.state.days[k]?'open':'blank');
 return {p,x,k,due,mode,status,off,complete,auto,result,habit,act,type,planned:!off||complete||result==='skip',counted:k>=env.state.since||!!env.state.days[k]}
}
function summarize(w){
 const list=days(w).map(context),started=list.filter(c=>c.counted&&c.planned),past=started.filter(c=>c.k<=env.today);
 const total=started.length,complete=past.filter(c=>c.complete).length,mini=past.filter(c=>c.result==='mini').length;
 const minutes=list.filter(c=>c.k<=env.today).reduce((n,c)=>n+c.act,0),reasonsCount={};
 for(const c of list)if(c.x.reason)reasonsCount[c.x.reason]=(reasonsCount[c.x.reason]||0)+1;
 const obstacle=Object.keys(reasonsCount).sort((a,b)=>reasonsCount[b]-reasonsCount[a])[0];
 return {list,total,complete,mini,minutes,obstacle,reasonsCount,unknown:past.filter(c=>c.status==='blank').length,skip:past.filter(c=>c.result==='skip').length}
}

function nextStudy(slotsFor,at){
 // Study OS is authoritative for the times. Never infer a time from a habit target.
 for(let i=0;i<=14;i++){
  const k=shift(env.today,i),c=context(k);
  if(c.p.kind!=='study'||c.off||c.result==='skip')continue;
  const slots=arr(slotsFor(k)).filter(t=>!t?.done&&validTime(t?.start)&&validTime(t?.end)&&t.start<t.end&&(i>0||t.end>at)).sort((a,b)=>a.start.localeCompare(b.start));
  if(!slots.length)continue;
  const first=slots[0],live=i===0&&first.start<=at;
  return {k,slots,live,minutes:mins(first.end)-mins(live?at:first.start)};
 }
 return null
}
function actionName(p,low=false,h=linkedHabit(p)){
 if(p.kind==='study')return '学習を'+(low?p.low:p.target)+'分進める';
 if(p.kind==='rhythm'&&h){const amount=low?h.minimumTarget:h.normalTarget;return str(h.title)+(amount?'　'+amount+str(h.unit,12):'')}
 return low?p.mini:p.title
}

 return {nextStudy,entry,plan,doc,studyTotal,weeklyBook,boardDay,boardRef,linkedHabit,habitsFor,studyType,context,summarize,actionName,isHoliday,winter};
}

// Study OS transports the guide in its existing private snapshot. Device links and
// running timers are intentionally outside that snapshot, including JSON sync exports.
const defaults=new Set(GROUPS.flatMap(([,rows])=>rows.map(([, ,url])=>new URL(url,'https://42dkp7m842-ui.github.io/study-os/').href)));
function readGuide(){
 const s=localStorage.getItem(KEY);
 return s===null?null:normalize(JSON.parse(s))
}
function forCloud(value){
 if(!value)return null;
 const g=normalize(value);
 g.custom=[];
 for(const p of Object.values(g.plans))if(!defaults.has(p.url))p.url='';
 for(const [k,x] of Object.entries(g.days)){
  delete x.timer;
  if(!x.note&&!Object.keys(x.marks).length&&!x.mode&&!x.reason&&!x.later&&!x.result&&!x.legacy)delete g.days[k]
 }
 return [g.days,g.plans,g.reviews].some(data=>Object.keys(data).length)?g:null
}
function validateCloud(value){
 if(value?.version!==2||value.custom?.length!==0)throw Error('ガイドの同期形式を確認してください。');
 const g=forCloud(value);
 if(!g||Object.values(value.plans).some(p=>p.url&&!defaults.has(p.url))||Object.values(value.days).some(x=>x.timer))
  throw Error('ガイドの同期対象が不正です。');
 return g
}
function fromCloud(value,local){
 const g=validateCloud(value);
 if(!local)return g;
 g.custom=local.custom;
 for(const [k,p] of Object.entries(g.plans)){
  const was=local.plans[k];
  if(!p.url&&was?.url&&!defaults.has(was.url)&&was.kind===p.kind&&was.title===p.title)p.url=was.url
 }
 const before=create({state:local}),after=create({state:g});
 for(const [k,x] of Object.entries(local.days)){
  if(!x.timer||k!==key(new Date()))continue;
  const a=before.plan(k),b=after.plan(k);
  if(['kind','title','habit','target','low'].every(id=>a[id]===b[id])&&!g.days[k]?.result){
   (g.days[k]??={marks:{},note:''}).timer=x.timer
  }
 }
 return g
}
return Object.freeze({KEY,CACHE_KEY,GROUPS,pad,key,date,day,shift,week,days,short,dow,stamp,validDate,validTime,clock,mins,hm,dur,obj,arr,str,linkOK,fmtModes,labels,reasons,blank,defaultPlan,normalize,readRhythm,create,readGuide,forCloud,validateCloud,fromCloud});
})();
