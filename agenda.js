const spotifyLibrary = [
  [
    "Study Beats",
    "playlist",
    "6gnq97QhPUugDsQntm4FOl"
  ],
  [
    "Workout Motivation",
    "playlist",
    "2237sMNMlXS4wWLgdQ1UuV"
  ],
  [
    "Deep Focus",
    "playlist",
    "37i9dQZF1DWZeKCadgRdKQ"
  ],
  [
    "50/10 ブラウンノイズ（2時間）",
    "episode",
    "3NXe0IEWeuEu1P5YXTXXjY"
  ],
  [
    "25/5 ピンクノイズ",
    "episode",
    "3G3fRIxBJEVUNFObgqPoPK"
  ],
  [
    "25/5 ブラウンノイズ",
    "episode",
    "0PtEdzfCo9gJJD5wKq8hbH"
  ],
  [
    "Jazz for Study",
    "playlist",
    "37i9dQZF1DX3SiCzCxMDOH"
  ],
  [
    "Coffee Shop Jazz",
    "playlist",
    "49GS2dBGzIthhpnUQidmye"
  ]
];
function spotifyUrl(value) {
  try {
    const url = new URL(value);
    if (url.origin === 'https://open.spotify.com' && /^\/(playlist|episode)\/[a-zA-Z0-9]{22}\/?$/.test(url.pathname)) return url.origin + url.pathname;
  } catch {}
  return '';
}
function bgmUrl(id) {
  const [,type,key] = spotifyLibrary[id];
  return spotifyUrl(state.settings.bgm?.[key]) || 'https://open.spotify.com/'+type+'/'+key;
}
function bgmLink(id) {
  return '<a style="display:inline-flex;align-items:center;min-height:44px;padding:0 8px" target="_blank" rel="noopener noreferrer" href="'+bgmUrl(id)+'">'+spotifyLibrary[id][0]+'</a>';
}
function bgmPanel(settings=false) {
  return '<details class="card"><summary>Spotify BGM'+(settings?'設定':'一覧')+'</summary>'+spotifyLibrary.map(([label,,key],id)=>settings?
    '<label>'+label+'<input type="url" value="'+bgmUrl(id)+'" onchange="changeBgm('+id+',this)"></label>':bgmLink(id)).join('')+'</details>';
}
function changeBgm(id,input) {
  const value = spotifyUrl(input.value.trim());
  if (!value) { input.value=bgmUrl(id); alert('Spotifyのプレイリストまたはエピソードの共有リンクを入力してください'); return; }
  mutate(()=>{state.settings.bgm??={}; state.settings.bgm[spotifyLibrary[id][2]]=value;});
}
// A template occurrence keeps its source identity even after a move.
const accountingStart='2026-11-28';
const categories=['筋トレ','有酸素運動','FAR','簿記論','財務諸表論','学習予備','教材学習','仕事','移動','睡眠','デート','外出','食事','入浴','休憩','その他'];
const exerciseCategory=d=>['','有酸素運動','筋トレ','有酸素運動','','筋トレ','筋トレ'][dow(d)];
const studyCategory=c=>['FAR','国徴','学習予備'].includes(c);
const exercise=c=>c==='筋トレ'||c==='有酸素運動';
const cardioShortenStart='2026-11-30';
const strengthHourStart='2026-12-14';
function standardSportMinutes(sport,date){return sport==='有酸素運動'&&date>=cardioShortenStart?30:sport==='筋トレ'&&date>=strengthHourStart?60:90}
const combinedEveningStart='2026-12-14';
function cardioBeforeRoutine(date){return date>=combinedEveningStart&&exerciseCategory(date)==='有酸素運動'}
function standardEveningStart(date){return (weekendAway(date)?1200:typeOf(date)==='office'?1140:1080)+(cardioBeforeRoutine(date)?30:0)}
function winterBreak(d){return d>='2026-12-29'&&d<='2027-01-04'}
function winterRest(d){return d==='2027-01-01'||d==='2027-01-02'}
function winterLabel(d){return winterRest(d)?'完全休養':'年末年始学習'}
function winterDay(date){
 const list=[];
 function add(start,end,category,name=category){
  list.push({id:date+'/winter-'+start,date,origin:date,start,end,category,name,fixed:true});
 }
 add('00:00','07:00','睡眠');
 if(winterRest(date)){
  add('07:00','23:00','その他',date==='2027-01-01'?'正月親戚との集まり｜完全休養':'家族でお出かけ（仮）｜完全休養');
  add('23:00','24:00','睡眠');
  return list;
 }
 const last=date==='2027-01-04',short=date==='2026-12-31'||date==='2027-01-03';
 add('07:00','08:00','食事','朝食・準備');
 add('08:00','09:00','FAR',short?(date==='2027-01-03'?'FAR MC｜休み前の復習':'FAR MC問題'):'FAR 講義');
 add('09:00','09:10','休憩');
 add('09:10','10:10','FAR',short?(date==='2027-01-03'?'FAR MC問題':'FAR MC｜年内の誤答復習'):'FAR 講義');
 add('10:10','10:30','休憩');
 if(!short){
  add('10:30','11:30','FAR','FAR MC問題演習');
  add('11:30','13:00','食事','昼食・自由時間');
  add('13:00','14:00','FAR',last?'FAR MC｜弱点論点の復習':'FAR MC問題・誤答復習');
  add('14:00','14:15','休憩');
 }
 add(short?'10:30':'14:15',short?'11:00':'15:15','簿記論','スタディング｜簿記論の個別問題 2問');
 add(short?'11:00':'15:15',short?'11:10':'15:30','休憩');
 if(last){
  add('15:30','16:00','簿記論','簿記論｜誤答復習');
  add('16:00','16:10','休憩');
 }
 add(short?'11:10':last?'16:10':'15:30',short?'11:40':last?'16:40':'16:00','財務諸表論','財務諸表論｜理論暗記・確認');
 return list;
}
function baseDay(date){
  if(winterRest(date))return winterDay(date);
  if(winterBreak(date)){
    const keep=['sport','bed','evening-routine'];
    return winterDay(date).concat(routineDay(date).filter(e=>keep.includes(e.id.split('/')[1])));
  }
  return routineDay(date);
}
function routineDay(date){
  const type=typeOf(date),office=type==='office',sport=exerciseCategory(date);
  const list=[];
  function add(key,start,end,category,name=category){list.push({id:date+'/'+key,date,origin:date,start,end,name,category,fixed:true});}
  if(sport){
    const start=cardioBeforeRoutine(date)?hh(standardEveningStart(date)-30):weekendAway(date)?'21:00':office?'21:00':'20:00';
    add('sport',start,hh(mins(start)+standardSportMinutes(sport,date)),sport);
  }
  if(date<combinedEveningStart)add('bath',office&&sport?'22:30':'22:00',office&&sport?'23:00':'22:30','入浴','お風呂');
  add('wake','00:00','06:00','睡眠'); add('bed','23:00','24:00','睡眠');
  if(weekendAway(date)){
    add('weekend-prep-travel','06:00','07:30','移動','外出準備・移動');
    add('weekend-return','19:00','20:00','移動','帰宅・移動');
  }
  if(weekendLearning(date)){
    const shiftMinutes=saturdayAway(date)?30:0;
    const time=s=>hh(mins(s)+shiftMinutes);
    add('weekend-lunch',time('11:45'),time('12:30'),'食事','昼食・休憩');
    add('weekend-break-am',time('09:30'),time('09:45'),'休憩','休憩');
    add('weekend-break-pm',time('14:45'),time('15:00'),'休憩','休憩');
  }
  if(office||type==='remote')add('work','09:00','18:00','仕事');
  if(office&&date>='2026-11-30'){
    if(date>='2026-12-28')add('commute-out','08:00','09:00','移動','出勤・移動');
    add('commute-home','18:00','19:00','移動','帰宅・移動');
    if(date<combinedEveningStart)add('evening-routine','19:00','20:00','食事','夕食・家事');
  }
  if(date>=combinedEveningStart){
    const start=hh(standardEveningStart(date));
    add('evening-routine',start,hh(mins(start)+60),'食事','入浴 → 夕食・家事');
  }
  if(date>=accountingStart&&type!=='off'&&(dow(date)!==0||weekendLearning(date))){
    const start=saturdayAway(date)?'17:30':weekendAway(date)?'17:00':type==='remote'?'08:30':'07:00';
    add('bookkeeping',start,hh(mins(start)+20),'簿記論','スタディング｜簿記論の個別問題 2問');
  }
  const counts={};
  for(const [start,end,subject,kind] of templateBlocks(date)){
    const group=subject+kind;
    counts[group]=(counts[group]||0)+1;
    const key='study-'+group+counts[group];
    const legacy=[start,end,subject,kind].join('|');
    if(!(state.blockMoves||[]).some(m=>m.origin===date&&m.key===legacy))add(key,start,end,kind==='buffer'?'学習予備':subject);
  }
  return list;
}

const automaticRestStart='2026-12-14';
function plannedRestRanges(flexible, protectedStudy, blocked) {
  // 0: non-study, 1: flexible study, 2: protected study.
  const minute=new Uint8Array(1440);
  const paint=(ranges,value)=>{for(const [a,b] of ranges)if(Number.isFinite(a)&&Number.isFinite(b))minute.fill(value,Math.max(0,Math.min(1440,a)),Math.max(0,Math.min(1440,b)));};
  paint(flexible,1);paint(protectedStudy,2);paint(blocked,0);
  let streak=0,cycles=0,gap=1440;
  const rests=[];
  for(let t=0;t<1440;){
    if(!minute[t]){gap++;t++;continue;}
    if(gap>=15){streak=0;cycles=0;}
    else if(gap>=10){if(streak>=50)cycles++;streak=0;}
    if(minute[t]===1&&streak>=50){
      const goal=cycles>=1?15:10,need=Math.max(0,goal-gap);
      let flexEnd=t,studyEnd=t;
      while(flexEnd<1440&&minute[flexEnd]===1)flexEnd++;
      while(studyEnd<1440&&minute[studyEnd])studyEnd++;
      // Reserve the break even at the end of a 60-minute block. A shorter
      // final break is allowed when the next fixed activity starts sooner.
      const duration=Math.min(need,flexEnd-t);
      if(need>0&&duration>=5){
        rests.push([t,t+duration]);t+=duration;gap=0;streak=0;
        cycles=goal===15?0:cycles+1;continue;
      }
    }
    gap=0;streak++;t++;
  }
  return rests;
}
function scheduleAutomaticRests(date,items){
  // Fixed rollout date preserves previously recorded plan keys across day changes.
  if(date<automaticRestStart||typeOf(date)==='off')return items;
  const span=e=>[mins(e.start),mins(e.end)];
  const cognitive=e=>studyCategory(e.category)||accountingSubjects.includes(e.category);
  const protectedStudy=items.filter(e=>cognitive(e)&&(!studyCategory(e.category)||e.custom||e.manual||e.legacy||e.actual||e.status&&e.status!=='予定')).map(span);
  const flexible=items.filter(e=>studyCategory(e.category)&&!e.custom&&!e.manual&&!e.legacy&&!e.actual&&(!e.status||e.status==='予定')).map(span);
  const potential=[...(state.days[date]?.availableTimes||[]),...releasedTimes(date)].map(span);
  if(dow(date)===0&&!state.settings.sundayProtected)potential.push([480,660]);
  const blocked=items.filter(e=>!cognitive(e)).map(span);
  const generated=plannedRestRanges([...flexible,...potential],protectedStudy,blocked).map(([a,b])=>({
    id:date+'/auto-rest/'+hh(a),date,origin:date,start:hh(a),end:hh(b),
    name:'休憩',category:'休憩',fixed:true,autoRest:true,
    restPotential:!items.some(e=>studyCategory(e.category)&&e.category!=='学習予備'&&mins(e.start)<b&&mins(e.end)>a)
  }));
  return [...items,...generated].sort((a,b)=>a.start.localeCompare(b.start));
}
function autoRestRow(item){
  return '<div class="auto-rest-row" data-tone="rest"><span><b>'+esc(item.start)+'–'+esc(item.end)+'</b>　休憩'+(item.restPotential?'（予備枠）':'')+'</span><small>'+ (mins(item.end)-mins(item.start))+'分 · スマホを見ずに離席・水分補給</small></div>';
}

function repairBookkeepingOverlap(date,items){
  if(date<combinedEveningStart||date<today())return items;
  const result=items.slice();
  for(let i=0;i<result.length;i++){
    const e=result[i];
    if(e.category!=='簿記論'||e.deleted||e.missed||e.actual||['実施済','一部実施'].includes(e.status))continue;
    if((state.logs||[]).some(l=>l.date===date&&l.subject==='簿記論'&&l.planStart===e.start&&Number(l.minutes)>0))continue;
    const occupied=result.filter((x,j)=>j!==i&&!x.missed&&!x.deleted);
    const start=mins(e.start),end=mins(e.end),duration=end-start;
    if(!(duration>0)||!occupied.some(x=>!studyCategory(x.category)&&mins(x.start)<end&&mins(x.end)>start))continue;
    // Prefer a genuinely empty window nearest the old occurrence. Avoid exercise,
    // meals, study templates, work, sleep and the pre-bed review.
    const ranges=occupied.map(x=>[mins(x.start),mins(x.end)]).concat([[1350,1380]]);
    const now=new Date(),floor=date===today()?Math.max(360,Math.ceil((now.getHours()*60+now.getMinutes())/5)*5):360;
    let candidates=gaps(ranges,floor,1350).filter(([a,b])=>b-a>=duration).map(([a,b])=>Math.max(a,Math.min(start,b-duration)));
    // If all free time is filled, use an ordinary study window and let its
    // existing capacity calculation reallocate FAR, never sacrifice sleep.
    if(!candidates.length)candidates=gaps(occupied.filter(x=>!studyCategory(x.category)||x.custom||x.manual||x.actual).map(x=>[mins(x.start),mins(x.end)]).concat([[1350,1380]]),floor,1350).filter(([a,b])=>b-a>=duration).map(([a,b])=>Math.max(a,Math.min(start,b-duration)));
    candidates.sort((a,b)=>Math.abs(a-start)-Math.abs(b-start)||a-b);
    if(candidates.length){const t=candidates[0];result[i]={...e,start:hh(t),end:hh(t+duration),autoAdjusted:true};}
  }
  return result.sort((a,b)=>a.start.localeCompare(b.start));
}
function storedDayItems(date){
  const edits=winterBreak(date)?Object.fromEntries(Object.entries(state.agendaEdits||{}).filter(([id,e])=>
    e.date!==date||!id.startsWith(date+'/')||e.custom||e.manual||e.actual||e.deleted||e.legacy||e.materialTaskId||e.status&&e.status!=='予定'||baseDay(date).some(x=>x.id===id)
  )):state.agendaEdits||{};
  const events=state.events.filter(e=>e.date===date).map(e=>({...e,id:'event/'+e.id,category:e.category||'その他',fixed:true,manual:true}));
  const moves=(state.blockMoves||[]).filter(m=>m.date===date).map(m=>({...m,id:m.origin+'/legacy/'+m.key,name:m.subject,category:m.kind==='buffer'?'学習予備':m.subject,fixed:true,legacy:true}));
  const missed=(state.missedTimes||[]).filter(r=>r.date===date).map(r=>({
    id:'missed/'+date+'/'+r.start,date,origin:date,start:r.start,end:r.end,
    category:'振替元',name:r.name||r.reason||'未実行時間',fixed:true,missed:true
  }));
  const items=[...Board.booking(date),...baseDay(date),...events,...moves,...missed].filter(e=>!edits[e.id]).concat(Object.values(edits).filter(e=>!e.deleted&&e.date===date&&!(date>=weekendPatternStart&&date>=today()&&e.origin===date&&e.id.startsWith(date+'/weekend-')&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定')&&!baseDay(date).some(x=>x.id===e.id))&&!(date>=combinedEveningStart&&date>=today()&&e.id.startsWith(date+'/study-')&&e.origin===date&&!e.custom&&!e.manual&&!e.legacy&&!e.actual&&(!e.status||e.status==='予定')&&!baseDay(date).some(x=>x.id===e.id))&&!(date>=combinedEveningStart&&date>=today()&&e.id===date+'/bath'&&e.origin===date&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定'))).map(e=>{
    if(date>=combinedEveningStart&&date>=today()&&e.id===date+'/evening-routine'&&e.origin===date&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定')){
      const standard=baseDay(date).find(x=>x.id===e.id);
      if(standard)return {...e,start:standard.start,end:standard.end,name:standard.name};
    }
    if(cardioBeforeRoutine(date)&&date>=today()&&e.category==='有酸素運動'&&e.id===date+'/sport'&&e.origin===date&&!e.custom&&!e.manual&&!e.legacy&&!e.actual&&(!e.status||e.status==='予定')){
      const standard=baseDay(date).find(x=>x.id===e.id);
      return {...e,start:standard.start,end:standard.end};
    }
    if(date>=combinedEveningStart&&date>=today()&&e.id.startsWith(date+'/study-')&&e.origin===date&&!e.custom&&!e.manual&&!e.legacy&&!e.actual&&(!e.status||e.status==='予定')){
      const standard=baseDay(date).find(x=>x.id===e.id);
      if(standard)return {...e,start:standard.start,end:standard.end,name:standard.name,category:standard.category};
    }
    if(weekendLearning(date)&&date>=today()&&[date+'/sport',date+'/bookkeeping',date+'/weekend-prep-travel',date+'/weekend-return',date+'/weekend-lunch',date+'/weekend-break-am',date+'/weekend-break-pm'].includes(e.id)&&e.origin===date&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定')){
      const standard=baseDay(date).find(x=>x.id===e.id);
      if(standard)return {...e,start:standard.start,end:standard.end,name:standard.name};
    }
    // A status-only copy of the old default must not freeze its old duration.
    // Keep past, completed, manually modified and moved occurrences intact.
    if(date>=cardioShortenStart&&date>=today()&&e.category==='有酸素運動'&&e.id===date+'/sport'&&e.origin===date&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定')){
      const office=typeOf(date)==='office';
      if(e.start===(office?'21:00':'20:00')&&(office?['22:00','22:30']:['21:00','21:30']).includes(e.end))return {...e,end:office?'21:30':'20:30'};
    }
    if(date>=strengthHourStart&&date>=today()&&e.category==='筋トレ'&&e.id===date+'/sport'&&e.origin===date&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定')){
      const office=typeOf(date)==='office';
      if(e.start===(office?'21:00':'20:00')&&mins(e.end)-mins(e.start)===90)return {...e,end:hh(mins(e.start)+60)};
    }
    return e;
  })).filter(e=>date<accountingStart||e.category!=='国徴').sort((a,b)=>a.start.localeCompare(b.start));
  // If the user has deliberately edited a separate bath, do not duplicate it.
  if(date>=combinedEveningStart&&date>=today()&&items.some(e=>e.category==='入浴'&&(e.custom||e.manual||e.actual||e.status==='実施済'))){
    const routine=items.find(e=>e.id===date+'/evening-routine'&&!e.custom&&!e.manual&&!e.actual&&(!e.status||e.status==='予定'));
    if(routine)routine.name='夕食・家事';
  }
  const parked=state.recovery87?.parked?.[date];
  if(parked)for(let i=items.length-1;i>=0;i--)if(parked.some(p=>p.id===items[i].id)&&!items[i].manual&&!items[i].custom&&!items[i].status)items.splice(i,1);
  if(winterBreak(date))return winterRest(date)?items:Nightly.schedule(date,items);
  return scheduleAutomaticRests(date,Nightly.schedule(date,repairBookkeepingOverlap(date,items)));
}
function dayItems(date){
  const items=storedDayItems(date);
  if(winterBreak(date)||date<accountingStart||dow(date)!==0||weekendLearning(date))return items;
  const booking=weekly(date).sundayBookkeeping;
  if(booking)items.push(booking);
  return items.sort((a,b)=>a.start.localeCompare(b.start));
}
function studyBlocks(date){
  return storedDayItems(date).filter(e=>studyCategory(e.category)).map(e=>[e.start,e.end,e.category==='学習予備'?'予備':e.category,e.category==='学習予備'?'buffer':'required']);
}
function usableStudyParts(date,start,end,subject,kind){
  const entries=storedDayItems(date).filter(e=>studyCategory(e.category));
  const chosen=entries.find(e=>e.start===start&&e.end===end&&(kind==='buffer'?e.category==='学習予備':e.category===subject));
  const priority=e=>(e.custom||e.legacy?0:2)+(e.category==='学習予備'?1:0);
  const earlier=entries.filter(e=>chosen&&e.id!==chosen.id&&(priority(e)<priority(chosen)||priority(e)===priority(chosen)&&e.id<chosen.id));
  return freeParts(date,mins(start),mins(end),earlier.map(e=>[mins(e.start),mins(e.end)]));
}
function fixedParts(date){
  return storedDayItems(date).filter(e=>!studyCategory(e.category)).map(e=>[mins(e.start),mins(e.end)]);
}
function gaps(items,start=0,end=1440){
  let cursor=start;const out=[];
  for(const [a,b] of items.slice().sort((x,y)=>x[0]-y[0])){
    if(b<=cursor||a>=end)continue;
    if(a>cursor)out.push([cursor,a]);
    cursor=Math.max(cursor,b);
  }
  if(cursor<end)out.push([cursor,end]);
  return out;
}
function freeDay(date,except){
  return gaps(dayItems(date).filter(e=>e.id!==except).map(e=>[mins(e.start),mins(e.end)]));
}
function releasedTimes(date){
  const released=baseDay(date).filter(e=>exercise(e.category)&&state.agendaEdits?.[e.id]).map(({start,end})=>({start,end}));
  if(date>=cardioShortenStart&&date>=today()&&exerciseCategory(date)==='有酸素運動'){
    const office=typeOf(date)==='office';
    released.push({start:cardioBeforeRoutine(date)?(office?'21:00':'20:00'):(office?'21:30':'20:30'),end:office?'22:30':'21:30'});
  }
  if(date>=strengthHourStart&&date>=today()&&exerciseCategory(date)==='筋トレ'){
    const office=typeOf(date)==='office';
    released.push({start:office?'22:00':'21:00',end:office?'22:30':'21:30'});
  }
  if(date>=combinedEveningStart&&date>=today()){
    const office=typeOf(date)==='office',sport=exerciseCategory(date);
    released.push({start:office&&sport?'22:30':'22:00',end:office&&sport?'23:00':'22:30'});
  }
  return released;
}
function combinedRanges(ranges){
  const merged=[];
  for(const {start,end} of ranges.slice().sort((a,b)=>a.start.localeCompare(b.start))){
    const last=merged.at(-1);
    if(last&&last.end>=start){if(end>last.end)last.end=end;}else merged.push({start,end});
  }
  return merged;
}
function agendaWrite(fn){
  const before=JSON.stringify(state.agendaEdits||{});
  state.agendaEdits??={};fn();
  const old=state.agendaUndo;
  state.agendaUndo=before;
  if(!save()){state.agendaEdits=JSON.parse(before);state.agendaUndo=old;syncStudyLogs();return false;}
  return true;
}
function agendaUndo(){
  if(state.agendaUndo==null)return;
  const previous=state.agendaUndo,edits=state.agendaEdits;
  state.agendaEdits=JSON.parse(previous);delete state.agendaUndo;
  if(!save()){state.agendaEdits=edits;state.agendaUndo=previous;}
  render();
}
function standard(date){
  if(!confirm(date+' の個別編集・手動追加・実施情報を解除します。この日に関係する振替も元に戻しますか？'))return;
  agendaWrite(()=>{for(const [id,e] of Object.entries(state.agendaEdits))if(e.date===date||e.origin===date)delete state.agendaEdits[id];});render();
}
function conflictsFor(item){
  return dayItems(item.date).filter(other=>!other.autoRest&&other.id!==item.id&&other.start<item.end&&other.end>item.start&&
    (!studyCategory(other.category)||studyCategory(item.category)||item.materialTaskId||other.custom||other.legacy));
}
function restoreItem(id){
  const old=state.agendaEdits?.[id];
  if(!old)return false;
  const manual=id.startsWith('manual/');
  const original=manual?(old.deleted?{...old,deleted:false}:old.initial):null;
  // Preview the standard occurrence against current commitments before saving.
  const originalEdits=state.agendaEdits;
  state.agendaEdits={...originalEdits};
  delete state.agendaEdits[id];
  let target,conflicts;
  try{
    target=original||dayItems(old.origin).find(e=>e.id===id);
    conflicts=target?conflictsFor(target):[];
  }finally{state.agendaEdits=originalEdits;}
  if(conflicts.length){
    alert('復元先で重複：'+conflicts.map(e=>e.start+'〜'+e.end+' '+e.name).join('、')+'。先に重なる予定を編集してください。');return false;
  }
  if(manual&&!original)return false;
  const ok=agendaWrite(()=>{
    if(manual)state.agendaEdits[id]={...original,initial:old.initial,custom:true};
    else delete state.agendaEdits[id];
  });
  if(ok)render();
  return ok;
}
function dayEditor(date){
  const items=dayItems(date),exceptions=Object.values(state.agendaEdits||{}).filter(e=>e.origin===date&&(e.deleted||e.date!==date));
  const parts=freeDay(date);
  const sleep=dayItems(shift(date,1)).filter(e=>e.category==='睡眠'&&e.start==='00:00').reduce((a,e)=>Math.max(a,mins(e.end)),0)+items.filter(e=>e.category==='睡眠'&&e.end==='24:00').reduce((a,e)=>Math.max(a,1440-mins(e.start)),0);
  const warnings=[];
  for(const [i,e] of items.entries())for(const other of items.slice(i+1)){
    if(e.end>other.start&&e.start<other.end&&(!studyCategory(e.category)||e.custom)&&(!studyCategory(other.category)||other.custom))warnings.push(esc(e.name)+'・'+esc(other.name)+' '+other.start+'〜'+(other.end<e.end?other.end:e.end));
  }
  const rows=items.map((e,i)=>e.autoRest?autoRestRow(e):'<button type="button" class="agenda-row secondary" data-tone="'+weekBlockKind(e)+'" data-category="'+esc(e.category)+'" onclick="editItem(\''+date+'\','+i+')"><b>'+esc(e.start)+'–'+esc(e.end)+'</b> '+esc(e.name)+'<small>'+esc(e.category)+' · '+(e.deleted?'解除':e.fixed?'固定':'固定解除')+' · ' +esc(e.status||'予定')+'</small></button>').join('');
  return '<section class="card"><details><summary>'+date+'（'+names[dow(date)]+'）の予定編集・空き時間</summary>'+rows+'<p class="fine">空き '+parts.map(([a,b])=>hh(a)+'–'+hh(b)).join('、')+'</p><p>翌朝までの睡眠 '+fmt(sleep)+'</p>'+(sleep<420?'<p class="notice">7時間に不足します。就寝を'+fmt(420-sleep)+'早めるか、翌朝の起床を遅らせ、重なる運動・入浴の時間を編集してください。</p>':'')+warnings.map(w=>'<p class="notice">重複 '+w+'。予定をタップして調整してください。</p>').join('')+'<div class="actions"><button onclick="editItem(\''+date+'\')">予定を追加</button><button class="secondary" onclick="standard(\''+date+'\')">標準に戻す</button>'+(state.agendaUndo!=null?'<button class="secondary" onclick="agendaUndo()">直前の編集を取消</button>':'')+'</div>'+exceptions.map((e,i)=>'<p>'+esc(e.name)+' · '+(e.deleted?'今回解除':'振替先 '+e.date)+' <button onclick="restoreException(\''+date+'\','+i+')">復元</button></p>') .join('')+'</details></section>';
}
function restoreException(date,i){
  const e=Object.values(state.agendaEdits||{}).filter(e=>e.origin===date&&(e.deleted||e.date!==date))[i];if(!e)return;
  restoreItem(e.id);
}
function agendaTimePicker(name,title,allow24){
  const options=(count,unit)=>'<option value="">選択</option>'+Array.from({length:count},(_,n)=>'<option value="'+String(n).padStart(2,'0')+'">'+String(n).padStart(2,'0')+unit+'</option>').join('');
  return '<div><span style="display:block;margin-bottom:4px">'+title+'</span><input type="hidden" name="'+name+'"><div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px"><select required data-time-hour="'+name+'" aria-label="'+title+'の時">'+options(allow24?25:24,'時')+'</select><select required data-time-minute="'+name+'" aria-label="'+title+'の分">'+options(60,'分')+'</select></div></div>';
}
function bindAgendaTimePicker(form,name,allow24){
  const field=form.elements[name],hour=form.querySelector('[data-time-hour="'+name+'"]'),minute=form.querySelector('[data-time-minute="'+name+'"]');
  function sync(){
    minute.disabled=allow24&&hour.value==='24';
    if(minute.disabled)minute.value='00';
    field.value=hour.value!==''&&minute.value!==''?hour.value+':'+minute.value:'';
  }
  function set(value){
    const valid=/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/.test(value)||(allow24&&value==='24:00');
    hour.value=valid?value.slice(0,2):'';
    minute.value=valid?value.slice(3):'';
    sync();
  }
  function changed(){
    if(hour.value!==''&&minute.value==='')minute.value='00';
    sync();
    if(field.value&&typeof field.onchange==='function')field.onchange();
  }
  hour.addEventListener('change',changed);minute.addEventListener('change',changed);
  return set;
}
function editItem(date,i,generated){
  const e=generated||(i==null?{id:'manual/'+uid(),origin:date,date,name:'',category:'その他',start:'18:00',end:'19:00',fixed:true,manual:true}:dayItems(date)[i]);
  if(!e)return;
  if(e.autoRest)return alert('自動休憩は前後の予定を編集すると再計算されます。');
  if(e.nightly)return Nightly.open(date);
  if(e.board)return Board.open(date==='2027-01-04'?'2027-01-02':date);
  if(e.missed){
    const record=state.missedTimes.find(r=>r.date===date&&r.start===e.start);
    const name=prompt('この時間に入っていた予定名',e.name);
    if(name!==null)mutate(()=>{record.name=name.trim()||record.reason||'未実行時間';});
    return;
  }
  const dialog=document.createElement('dialog');
  dialog.className='agenda-dialog';
  const form=document.createElement('form');dialog.append(form);
  form.innerHTML='<h3>予定の編集</h3><label>日付<input name="date" required type="date"></label><label>カテゴリー<select name="category">'+categories.map(c=>'<option>'+c+'</option>').join('')+'</select></label><label>予定名<input name="name" maxlength="240"></label><div class="grid">'+agendaTimePicker('start','開始',false)+agendaTimePicker('end','終了（24:00可）',true)+'</div><label>所要時間（分）<input name="duration" type="number" min="1" max="1440"></label><label>メモ<textarea name="memo"></textarea></label><label><input type="checkbox" name="fixed"> 固定</label><label>実施状況<select name="status"><option>予定</option><option>実施済</option><option>未実施</option></select></label><label>実際の時間（分）<input name="actual" type="number" min="0" max="1440"></label><label>未実施の理由<input name="reason"></label><p class="fine" id="agendaFree"></p><p role="alert" id="agendaWarning"></p><div class="actions"><button>保存</button><button type="button" class="secondary" data-action="close">閉じる</button></div>';
  const f=form.elements;
  for(const k of ['date','name','start','end','category','status','actual','reason','memo'])f[k].value=e[k]??(k==='status'?'予定':'');
  const setStart=bindAgendaTimePicker(form,'start',false),setEnd=bindAgendaTimePicker(form,'end',true);
  setStart(e.start);setEnd(e.end);
  if(e.status==='一部実施'){
    f.status.add(new Option('一部実施','一部実施'));f.status.value='一部実施';
  }
  if(e.materialTaskId){f.category.disabled=true;f.fixed.disabled=true;}
  f.fixed.checked=e.fixed;f.duration.value=mins(e.end)-mins(e.start);
  function hints(){
    const area=form.querySelector('#agendaFree');
    area.replaceChildren();
    if(!f.date.value)return;
    const duration=Number(f.duration.value);
    if(!Number.isInteger(duration)||duration<1)return;
    const choices=freeDay(f.date.value,e.id).filter(([a,b])=>b-a>=duration);
    area.textContent=choices.length?'空き時間に移動（所要 '+duration+'分）':'この長さで入る空き時間はありません';
    for(const [a,b] of choices){
      const pick=document.createElement('button');
      pick.type='button';pick.className='secondary';pick.textContent=hh(a)+'〜'+hh(b);
      pick.onclick=()=>{setStart(hh(a));setEnd(hh(a+duration));};
      area.append(' ',pick);
    }
  }
  function adjustEnd(){
    const duration=Number(f.duration.value),end=mins(f.start.value)+duration;
    setEnd(f.start.value&&Number.isInteger(duration)&&duration>0&&end<=1440?hh(end):'');
    hints();
  }
  f.date.onchange=hints;f.start.onchange=adjustEnd;f.duration.onchange=adjustEnd;
  f.end.onchange=()=>{if(f.start.value&&f.end.value&&f.end.validity.valid)f.duration.value=mins(f.end.value)-mins(f.start.value);hints();};
  function finish(){dialog.close();dialog.remove();render();}
  form.querySelector('[data-action="close"]').onclick=finish;
  function action(label,fn){const b=document.createElement('button');b.type='button';b.className='secondary';b.textContent=label;b.onclick=fn;form.append(b);}
  if(i!=null||generated){
    action('今回のみ削除',()=>{if(agendaWrite(()=>state.agendaEdits[e.id]={...e,deleted:true}))finish();});
    if(state.agendaEdits?.[e.id]&&!e.id.startsWith('manual/'))action('標準予定に復元',()=>{if(restoreItem(e.id))finish();});
  }
  form.onsubmit=ev=>{
    ev.preventDefault();
    const data={...e,date:f.date.value,start:f.start.value,end:f.end.value,category:f.category.value,name:f.name.value.trim()||f.category.value,memo:f.memo.value,status:f.status.value,reason:f.reason.value,fixed:f.fixed.checked};
    if(i==null&&!generated)data.origin=data.date;
    const n=mins(data.end)-mins(data.start);
    if(!data.start||!data.end||!Number.isFinite(n)||n<=0||n!==Number(f.duration.value)){ $('agendaWarning').textContent='開始・終了・所要時間を確認してください。';return;}
    data.actual=f.actual.value===''?null:Number(f.actual.value);
    if(exercise(data.category)&&data.status==='実施済'&&data.actual==null){$('agendaWarning').textContent='移動・着替えを除く実際の運動時間を入力してください。';return;}
    const changed=i==null||['start','end','date','category'].some(k=>data[k]!==e[k]);
    if(e.materialTaskId&&changed&&(e.status==='実施済'||state.logs.some(l=>l.taskId===e.materialTaskId&&l.date===e.date&&l.planStart===e.start))){$('agendaWarning').textContent='実績のある教材予定は移動できません。';return;}
    const conflicts=conflictsFor(data);
    if(changed&&conflicts.length){$('agendaWarning').textContent='重複 '+conflicts.map(x=>x.start+'〜'+x.end+' '+x.name).join('、');return;}
    if(data.id.startsWith('manual/')&&!data.initial)data.initial={...data};
    if(agendaWrite(()=>state.agendaEdits[e.id]={...data,custom:true}))finish();
  };
  dialog.oncancel=()=>dialog.remove();document.body.append(dialog);dialog.showModal();hints();
}
function exerciseStats(dates){
  const rows=dates.flatMap(dayItems).filter(e=>exercise(e.category));
  const changes=Object.values(state.agendaEdits||{}).filter(e=>exercise(e.category));
  return {planned:rows.length,done:rows.filter(e=>e.status==='実施済').length,minutes:rows.reduce((n,e)=>n+(e.status==='実施済'?Number(e.actual)||0:0),0),types:Object.fromEntries(['筋トレ','有酸素運動'].map(c=>[c,rows.filter(e=>e.category===c&&e.status==='実施済').length])),cancelled:changes.filter(e=>e.deleted&&dates.includes(e.origin)).length,moved:changes.filter(e=>!e.deleted&&e.origin!==e.date&&dates.includes(e.date)).length,added:rows.filter(e=>e.id.startsWith('manual/')).length,missed:rows.filter(e=>e.status==='未実施').map(e=>({date:e.date,name:e.name,reason:e.reason}))};
}
function exerciseReview(date){
  const month=[];for(let d=date.slice(0,7)+'-01';d.startsWith(date.slice(0,7));d=shift(d,1))month.push(d);
  return [weekDays(date),month].map((dates,i)=>{
    const s=exerciseStats(dates);
    return '<div class="card"><h3>'+(i?'月間':'週間')+'運動実績</h3>'+['筋トレ','有酸素運動'].map(c=>{
      const goal=dates.filter(d=>exerciseCategory(d)===c).length;
      return '<p>'+c+' '+s.types[c]+' / '+goal+'回 · 目標達成率 '+Math.round(s.types[c]*100/goal)+'%</p>';
    }).join('')+'<p>変更後の予定 '+s.done+' / '+s.planned+'回（'+(s.planned?Math.round(s.done*100/s.planned)+'%':'予定なし')+'） · 運動 '+s.minutes+'分</p><small>解除 '+s.cancelled+'回 · 振替 '+s.moved+'回 · 追加 '+s.added+'回 · 未実施 '+s.missed.length+'回</small></div>';
  }).join('');
}
function lessonStatusKey(date,slot){
  return JSON.stringify([date,slot.start,slot.subject,slot.id,slot.title]);
}
function studyProgress(date,row,taskId,choice){
  const planned=mins(row.end)-mins(row.start);
  const actual=state.logs.filter(l=>(!l.autoKey||l.supplement)&&l.date===date&&l.planStart===row.start&&l.taskId===taskId)
    .reduce((sum,l)=>sum+Number(l.minutes),0);
  const status=choice==='実施済'?'実施済':actual>=planned?'実施済':actual>0?'一部実施':choice==='一部実施'?'予定':choice||'予定';
  return {planned,actual,status};
}
function tacLectureLink(taskId,subject,title=''){
  const task=state.tasks.find(t=>t.id===taskId);
  const code=String(task?.subject||subject||'').trim().toUpperCase();
  if(!['FAR','REG','TCP','AUD','BAR','ISC'].includes(code))return '';
  if(task ? task.kind!=='lecture' : !(/講義|\blecture\b/i.test(title)&&! /MCQ|TBS|復習|演習/i.test(title)))return '';
  return '<a class="tac-lecture-link" href="https://ws.tac-school.co.jp/user_session/new" target="_blank" rel="noopener noreferrer" aria-label="TAC WEB SCHOOLを開く（別画面）"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/></svg><span>TAC WEB SCHOOL</span><svg aria-hidden="true" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M7 7h10v10"/></svg></a>';
}
function timetableEntry(date,row,item){
  if(item?.autoRest)return autoRestRow(item);
  if(item?.nightly)return execSpecialRow(date,row,`Nightly.open('${date}')`,!!state.dayNotes?.[date]?.dailyReport);
  if(item?.board)return execSpecialRow(date,row,`Board.open('${date==='2027-01-04'?'2027-01-02':date}')`,false);
  const lesson=row.subject!==undefined;
  const separate=lesson&&!row.materialItem||item?.missed;
  const key=lesson&&!row.materialItem?lessonStatusKey(date,row):item.id;
  const choice=separate?state.scheduleStatus?.[key]:item.status;
  const study=lesson||accountingSubjects.includes(row.category);
  const taskId=lesson?row.id:row.category==='簿記論'?'studying-boki':'studying-zai';
  const progress=study?studyProgress(date,row,taskId,choice):null;
  const rawStatus=progress?.status||choice||'予定';
  const elapsedSlot=date<today()||date===today()&&row.end<=hh(new Date().getHours()*60+new Date().getMinutes());
  const status=study&&elapsedSlot&&rawStatus==='予定'?'未実施':rawStatus;
  const marks=study?{'予定':'○','一部実施':'◐','実施済':'✓','未実施':'−'}:{'予定':'○','実施済':'✓','未実施':'−'};
  const badge=row.pickId?' · 今日に割当':'';
  const detail=progress?.actual?` · 実績 ${progress.actual}分 / 予定 ${progress.planned}分${status==='一部実施'?' · 残り '+(progress.planned-progress.actual)+'分':''}`:'';
  const options=Object.entries(marks).map(([value,mark])=>
    `<option value="${value}" ${status===value?'selected':''}>${mark} ${value}</option>`
  ).join('');
  const edit=row.index>=0
    ? `editItem('${date}',${row.index})`
    : `editRecovery('${date}','${row.start}','${row.end}','${row.subject}')`;
  return `<div class="timetable-entry" data-tone="${weekBlockKind(row)}" data-status="${esc(status)}">
    <button data-index="${row.index}" data-study="${study?'1':'0'}" data-pick="${esc(row.pickId||'')}" data-material="${row.materialItem?'1':'0'}" draggable="${row.index>=0&&!lesson&&!item?.missed}" ondragstart="event.dataTransfer.setData('application/x-agenda',JSON.stringify(['${date}',${row.index}]))" oncontextmenu="event.preventDefault();this.click()" class="agenda-row secondary" data-category="${esc(row.category)}" onclick="openExecutiveDetail(this)">
      <b class="entry-time">${row.start}<small>${row.end}</small></b><span class="exec-entry-body"><span class="entry-title">${esc(row.name)}</span><small>${mins(row.end)-mins(row.start)}分 · ${esc(row.category)}${badge}${detail}</small></span>
    </button>
    <div class="exec-status-control"><span aria-hidden="true">${marks[status]||"○"}</span><select class="quick-status" aria-label="${esc(row.name)}の実施状況" data-date="${date}" data-item="${separate?'':esc(item.id)}" data-key="${esc(key)}" data-start="${row.start}" data-end="${row.end}" data-task="${esc(taskId)}" data-subject="${esc(row.category)}" data-title="${esc(row.title||row.name)}" onchange="saveTimetableStatus(this)">${options}</select></div>
    ${lesson?tacLectureLink(taskId,row.subject,row.title):''}
    ${!row.materialItem&&row.category==='簿記論'&&date===today()?`<div class="bookkeeping-bridge" data-bookkeeping-date="${date}"><a href="https://42dkp7m842-ui.github.io/bookkeeping-lab/#dailySteps">今日の簿記論演習へ →</a><small data-bookkeeping-progress>進捗未確認（演習履歴を同期してください）</small></div>`:''}
  </div>`;
}
function saveTimetableStatus(field){
  const {date,item,key}=field.dataset;
  const value=field.value;
  if(!['予定','一部実施','実施済','未実施'].includes(value))return;
  const priorLogs=state.logs.slice();
  if(value==='一部実施'){
    const {start,end,task,subject,title}=field.dataset;
    const progress=studyProgress(date,{start,end},task);
    if(!progress.actual){
      const input=prompt('実際に勉強した時間（分）を入力してください。');
      const minutes=Number(input);
      if(input===null||!Number.isInteger(minutes)||minutes<=0||minutes>=progress.planned){
        if(input!==null)alert('1分以上、予定時間未満で入力してください。');
        render();return;
      }
      state.logs.push({id:uid(),date,taskId:task,planStart:start,subject,title,minutes,accuracy:null,reason:'',created:Date.now()});
    }
  }
  if(item){
    const entry=dayItems(date).find(e=>e.id===item);
    if(!entry)return;
    if(!agendaWrite(()=>{state.agendaEdits[item]={...entry,status:value,fillRemaining:value==='実施済'&&(entry.status==='一部実施'||studyProgress(date,entry,field.dataset.task).actual>0)};}))state.logs=priorLogs;
  }else{
    state.scheduleStatus??={};
    const previous=state.scheduleStatus[key];
    if(value==='実施済'&&key.startsWith('[')){
      const slot=planSlots(date).find(s=>s.date===date&&lessonStatusKey(date,s)===key);
      if(slot){state.lessonRecords??={};state.lessonRecords[key]=lessonRecord(date,slot);
       if(studyProgress(date,slot,slot.id).actual>0)state.lessonRecords[key].fillRemaining=true;}
    }
    state.scheduleStatus[key]=value;
    if(!save()){
      state.logs=priorLogs;
      if(previous===undefined)delete state.scheduleStatus[key];else state.scheduleStatus[key]=previous;
      syncStudyLogs();
    }
  }
  const open=[...document.querySelectorAll('#app details')].map(d=>d.open);
  const y=window.scrollY;
  render();
  document.querySelectorAll('#app details').forEach((d,i)=>{if(i<open.length)d.open=open[i];});
  window.scrollTo(0,y);
}
function scheduleRows(date,slots,items=dayItems(date)) {
  const rows=items.flatMap((e,i)=>{
    if(e.missed||e.materialTaskId||(studyCategory(e.category)&&e.category!=='学習予備'))return [];
    const parts=e.category==='学習予備'?gaps([...fixedParts(date),...slots.filter(s=>s.date===date).map(s=>[mins(s.start),mins(s.end)])],mins(e.start),mins(e.end)):[[mins(e.start),mins(e.end)]];
    return parts.map(([a,b])=>({start:hh(a),end:hh(b),name:e.name,category:e.category,label:e.fixed?'固定':'固定解除',index:i}));
  });
  for(const slot of slots.filter(s=>s.date===date)){
    const index=items.findIndex(e=>slot.materialItem?e.id===slot.materialItem:studyCategory(e.category)&&e.start<=slot.start&&e.end>=slot.end);
    const block=items[index];
    rows.push({...slot,name:slot.materialItem?slot.title:block?.custom&&block.category!=='学習予備'?block.name+'｜'+slot.title:slot.title,category:slot.subject,label:({required:'学習枠',buffer:'通常予備',emergency:'日曜緊急予備',available:'振替',material:'教材計画'})[slot.kind],index});
  }
  for(const [a,b] of gaps(rows.map(r=>[mins(r.start),mins(r.end)]).concat(items.filter(e=>e.missed).map(e=>[mins(e.start),mins(e.end)]))))rows.push({start:hh(a),end:hh(b),name:'空き時間'});
  return rows.sort((a,b)=>a.start.localeCompare(b.start));
}
function timetable(date,slots){
  const items=dayItems(date),rows=scheduleRows(date,slots,items);
  const active=[],done=[],elapsedRows=[],now=new Date(),clock=hh(now.getHours()*60+now.getMinutes());let marked=false,highlighted=false;
  for(const row of rows.sort((a,b)=>a.start.localeCompare(b.start))){
    if(date===today()&&!marked&&row.end>clock){active.push('<p class="now-line">現在 '+clock+'</p>');marked=true}
    let html=row.category?timetableEntry(date,row,items[row.index]):`<div class="exec-gap" ondragover="event.preventDefault()" ondrop="dropAgenda(event,'${date}','${row.start}')"><span>${row.start}–${row.end}</span><small>空き時間 · ${mins(row.end)-mins(row.start)}分</small></div>`;
    const finished=html.includes('data-status="実施済"');
    if(!highlighted&&date===today()&&row.end>clock&&!finished&&row.category&&!['睡眠','休憩'].includes(row.category)){html=html.replace('class="timetable-entry"','class="timetable-entry exec-current"');highlighted=true;}
    (finished?done:date===today()&&row.end<=clock?elapsedRows:active).push(html);
  }
  return '<div class="exec-timeline">'+recoveryNotice(date)+(elapsedRows.length?'<details class="exec-completed"><summary>過ぎた時間・未記録 '+elapsedRows.length+'件</summary>'+elapsedRows.join('')+'</details>':'')+(done.length?'<details class="exec-completed"><summary>✓ 完了済み '+done.length+'件</summary>'+done.join('')+'</details>':'')+active.join('')+'</div>';
}

function execSpecialRow(date,row,action,done){
 return `<div class="timetable-entry exec-special" data-tone="${weekBlockKind(row)}" data-status="${done?'実施済':'予定'}"><button class="secondary agenda-row" onclick="${esc(action)}"><b class="entry-time">${row.start}<small>${row.end}</small></b><span class="exec-entry-body"><span class="entry-title">${esc(row.name)}</span><small>${mins(row.end)-mins(row.start)}分 · ${esc(row.category)}</small></span><span class="exec-special-arrow" aria-hidden="true">${done?'✓':'›'}</span></button></div>`;
}
function openExecutiveDetail(button){
 const field=button.closest('.timetable-entry')?.querySelector('.quick-status');
 if(!field)return;
 const data={...field.dataset}, study=button.dataset.study==='1';
 const d=document.createElement('dialog');d.className='agenda-dialog exec-sheet';
 const title=button.querySelector('.entry-title')?.textContent||data.title;
 d.setAttribute('aria-labelledby','exec-sheet-title');
 d.innerHTML='<div class="exec-sheet-head"><small class="exec-kicker">SCHEDULE DETAIL</small><button type="button" class="secondary exec-sheet-close" aria-label="予定詳細を閉じる" autofocus><span aria-hidden="true">×</span><span>閉じる</span></button></div><h2 id="exec-sheet-title"></h2><p class="fine"></p><div class="exec-sheet-actions"></div>';
 d.querySelector('h2').textContent=title;d.querySelector('p').textContent=data.start+' – '+data.end+' · '+(mins(data.end)-mins(data.start))+'分';
 const target=d.querySelector('.exec-sheet-actions');
 if(study)target.insertAdjacentHTML('beforebegin',tacLectureLink(data.task,data.subject,data.title));
 const close=()=>{if(d.open)d.close();d.remove();if(button.isConnected)button.focus({preventScroll:true})};
 d.querySelector('.exec-sheet-close').onclick=close;
 function add(label,fn,primary=false){const el=document.createElement('button');el.type='button';el.className=primary?'':'secondary';el.textContent=label;el.onclick=()=>{close();fn()};target.append(el)}
 if(study&&data.task&&data.task!=='null'&&data.task!=='undefined'){
   add(state.timer?'計測中の画面へ':'学習を開始',()=>{
     if(state.timer)return go('focus');
     selected=data.date;
     startTimer(data.task,data.subject,data.start);
   },true);
 }
 for(const [value,label] of [['実施済','✓ 実施済みにする'],['一部実施','◐ 一部実施・実績入力'],['予定','○ 予定に戻す'],['未実施','− 未実施として記録']]){
   if(!Array.from(field.options).some(o=>o.value===value)||field.value===value)continue;
   add(label,()=>saveTimetableStatus({dataset:data,value}));
 }
 if(button.dataset.pick&&data.date===today())add('今日の割り当てを確認',()=>Replan.open());
 else add('予定を編集',()=>{
   const index=Number(button.dataset.index);
   if(Number.isInteger(index)&&index>=0)editItem(data.date,index);
   else editRecovery(data.date,data.start,data.end,data.subject);
 });
 if(study&&!button.dataset.pick&&button.dataset.material!=='1')add('振替を確認',()=>{selected=data.date;go('day');showRecovery(data.start,data.end)});
 d.addEventListener('cancel',e=>{e.preventDefault();close()});document.body.append(d);d.showModal();
}
function weekBlockKind(row){
 const subject=row.subject||row.materialSubject||row.category;
 if(subject==='休憩')return 'rest';
 if(subject==='学習予備'||subject==='予備')return 'reserve';
 if(['FAR','REG','AUD','TCP','BAR','ISC'].includes(subject))return 'study';
 if(['簿記論','財務諸表論','国徴','国税徴収法','所得税法','法人税法','相続税法','消費税法','酒税法','住民税','事業税','固定資産税'].includes(subject))return 'tax';
 if(row.subject!==undefined)return 'study';
 if(['仕事','移動'].includes(subject))return 'work';
 if(['経営','日報'].includes(subject))return 'management';
 if(exercise(subject))return 'exercise';
 if(subject==='睡眠')return 'sleep';
 return 'life';
}

let execWeekDays=0,execWeekZoom='normal',execWeekCompact=false,execWeekDetail=false;
function execWeekCount(){return execWeekDays||((typeof innerWidth==='number'&&innerWidth>=760)?7:3)}
function execWeekWindow(dates,date,count){
 const i=Math.max(0,dates.indexOf(date)),from=Math.max(0,Math.min(i,dates.length-count));
 return dates.slice(from,from+count);
}
function execWeekLayout(rows,first,end){
 const list=rows.map((r,i)=>({r,i,a:Math.max(first,mins(r.start)),z:Math.min(end,mins(r.end))})).filter(x=>x.r.category&&x.z>x.a).sort((a,b)=>a.a-b.a||b.z-a.z);
 let cluster=[],edge=-1,out=[];
 function finish(){const lanes=[];for(const x of cluster){let lane=lanes.findIndex(v=>v<=x.a);if(lane<0)lane=lanes.length;lanes[lane]=x.z;x.lane=lane}for(const x of cluster)out.push({...x,width:100/Math.max(1,lanes.length)});cluster=[];edge=-1}
 for(const x of list){if(cluster.length&&x.a>=edge)finish();cluster.push(x);edge=Math.max(edge,x.z)}
 if(cluster.length)finish();return out;
}
function execWeekAxis(groups,first,end,scale,compact){
 const points=[0];let y=0;
 for(let t=first;t<end;t++){
  const normal=!compact||groups.some(g=>g.rows.some(r=>r.category&&!['work','sleep'].includes(weekBlockKind(r))&&mins(r.start)<=t&&mins(r.end)>t));
  y+=scale*(normal?1:.23);points.push(y);
 }
 const pos=t=>points[Math.max(0,Math.min(end-first,t-first))];
 return {pos,height:pos(end)};
}
function execWeekChange(kind,value){
 if(kind==='days')execWeekDays=[1,3,7].includes(Number(value))?Number(value):3;
 if(kind==='zoom')execWeekZoom=value==='large'?'large':'normal';
 if(kind==='compact')execWeekCompact=!execWeekCompact;
 if(kind==='detail')execWeekDetail=!execWeekDetail;
 if(kind==='date')selected=value;
 if(kind==='move')selected=shift(selected,Number(value));
 const top=document.getElementById('exec-week-head')?.getBoundingClientRect().top;
 render();
 if(typeof top==='number'){const next=document.getElementById('exec-week-head');if(next)window.scrollBy(0,next.getBoundingClientRect().top-top)}
}
let execWeekTouch=null;
function execWeekTouchStart(e){if(e.touches.length!==1){execWeekTouch=null;return}execWeekTouch={x:e.touches[0].clientX,y:e.touches[0].clientY}}
function execWeekTouchEnd(e){
 const p=execWeekTouch;execWeekTouch=null;if(!p||execWeekCount()===7||e.currentTarget.scrollWidth>e.currentTarget.clientWidth+3)return;
 const t=e.changedTouches[0];if(!t)return;const dx=t.clientX-p.x,dy=t.clientY-p.y;
 if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.7)execWeekChange('move',dx<0?execWeekCount():-execWeekCount());
}
function executiveWeek(w,slots){
 const dates=w.dates,groups=dates.map(d=>({date:d,items:dayItems(d)})).map(g=>({...g,rows:scheduleRows(g.date,slots,g.items)}));
 const count=execWeekCount(),shownDates=execWeekWindow(dates,selected,count),shown=groups.filter(g=>shownDates.includes(g.date)),current=groups.find(g=>g.date===selected)||groups[0];
 const daily=groups.map(g=>({date:g.date,planned:slots.filter(s=>s.date===g.date).reduce((n,s)=>n+mins(s.end)-mins(s.start),0)+g.items.filter(e=>accountingSubjects.includes(e.category)).reduce((n,e)=>n+mins(e.end)-mins(e.start),0),actual:state.logs.filter(l=>l.date===g.date).reduce((n,l)=>n+Number(l.minutes||0),0)}));
 const total=daily.reduce((n,d)=>n+d.planned,0),rest=groups.flatMap(g=>g.items).filter(e=>e.category==='休憩').reduce((n,e)=>n+mins(e.end)-mins(e.start),0);
 const target=Object.values(planTargets(selected)).reduce((n,v)=>n+Number(v||0),0),pct=total?Math.round(w.actual*100/total):null,peak=Math.max(1,...daily.map(d=>Math.max(d.planned,d.actual)));
 const first=Math.floor(Math.min(360,...shown.flatMap(g=>g.rows.filter(r=>r.category&&r.category!=='睡眠').map(r=>mins(r.start))))/60)*60,end=1440,scale=execWeekZoom==='large'?1.65:1.1;
 const axis=execWeekAxis(shown,first,end,scale,execWeekCompact),height=axis.height,pos=axis.pos;
 let last=-100;const times=[];for(let t=first;t<end;t+=60){if(pos(t)-last>=25){times.push(t);last=pos(t)}}
 const cols=shown.map(g=>{
  const blocks=execWeekLayout(g.rows,first,end);
  return '<div class="exec-week-col" style="height:'+height+'px">'+times.map(t=>'<i class="exec-grid-line" style="top:'+pos(t)+'px"></i>').join('')+blocks.map(({r,i,a,z,lane,width})=>{
   const kind=weekBlockKind(r),label=r.start+'–'+r.end+' '+r.name,bh=pos(z)-pos(a),title=count===7?(kind==='study'||kind==='tax'?r.category:r.name):r.name;
   return '<button type="button" class="exec-week-block '+kind+(bh<20?' tiny':'')+'" aria-label="'+esc(g.date+' '+label)+'" title="'+esc(label)+'" style="top:'+pos(a)+'px;height:'+bh+'px;left:'+(lane*width)+'%;width:'+width+'%" onclick="openExecutiveWeekRow(\''+g.date+'\','+i+')">'+(bh>=16?'<b>'+esc(title)+'</b>':'')+(bh>=37?'<small>'+esc(r.start+'–'+r.end)+'</small>':'')+'</button>';
  }).join('')+'</div>';
 }).join('');
 const daybar=daily.map(d=>'<button type="button" class="secondary exec-week-date-pick'+(shownDates.includes(d.date)?' in-range':'')+'" aria-pressed="'+(d.date===selected)+'" '+(d.date===today()?'aria-current="date"':'')+' aria-label="'+esc(d.date+' 学習予定 '+fmt(d.planned)+' 実績 '+fmt(d.actual))+'" onclick="execWeekChange(\'date\',\''+d.date+'\')"><small>'+esc(names[dow(d.date)])+'</small><b>'+Number(d.date.slice(8))+'</b><span class="exec-week-mini-track"><i style="height:'+Math.min(100,d.planned/peak*100)+'%"></i><em style="height:'+Math.min(100,d.actual/peak*100)+'%"></em></span><small class="exec-week-mini-time">'+esc(fmt(d.planned))+'</small></button>').join('');
 const metrics=[['学習予定',fmt(total)],['学習実績',fmt(w.actual)],['実績 / 予定',pct===null?'—':pct+'%']];
 const detail=execWeekDetail?'<section class="exec-week-day-detail"><div class="exec-date"><div><small class="exec-kicker">DAILY DETAIL</small><h3>'+esc(current.date.slice(5)+'（'+names[dow(current.date)]+'）')+'</h3></div><button class="secondary" onclick="go(\'day\')">日次編集 ›</button></div>'+timetable(current.date,slots)+'</section>':'';
 return '<section class="card exec-week" id="exec-week-head"><small class="exec-kicker">WEEKLY OPERATIONS</small>'+(dates.some(winterBreak)?'<p class="fine">年末年始 12/29〜1/4　目標23時間（FAR 16時間・簿記論 4時間30分・財表 2時間30分）<br>1/1・2 完全休養　経営会議 1/4 16:40〜17:10</p>':'')+'<div class="exec-date"><button class="secondary" aria-label="前週" onclick="execWeekChange(\'move\',-7)">‹</button><h3>'+esc(dates[0].slice(5)+' — '+dates[6].slice(5))+'</h3><button class="secondary" aria-label="翌週" onclick="execWeekChange(\'move\',7)">›</button></div><div class="exec-metrics">'+metrics.map(([l,v])=>'<div><small>'+l+'</small><strong>'+esc(v)+'</strong></div>').join('')+'</div><div class="exec-week-budget"><span>必須目標（FAR等） <b>'+esc(fmt(target))+'</b></span><span>計画休憩 <b>'+esc(fmt(rest))+'</b></span></div><div class="exec-week-datebar">'+daybar+'</div>'+weekendTypePanel(current.date)+'<div class="exec-week-bar-legend"><span><i></i>予定</span><span><i></i>実績</span><span>日付を選択</span></div><div class="exec-week-control"><div class="exec-week-segment" aria-label="表示日数">'+[1,3,7].map(n=>'<button type="button" class="secondary" aria-pressed="'+(count===n)+'" onclick="execWeekChange(\'days\','+n+')">'+n+'日</button>').join('')+'</div><div class="exec-week-segment" aria-label="時間軸">'+[['normal','標準'],['large','拡大']].map(([k,l])=>'<button type="button" class="secondary" aria-pressed="'+(execWeekZoom===k)+'" onclick="execWeekChange(\'zoom\',\''+k+'\')">'+l+'</button>').join('')+'</div></div><div class="exec-week-control exec-week-extra"><button class="secondary" aria-pressed="'+execWeekCompact+'" onclick="execWeekChange(\'compact\')">固定枠を圧縮</button><button class="secondary" aria-expanded="'+execWeekDetail+'" onclick="execWeekChange(\'detail\')">日別詳細 '+(execWeekDetail?'▴':'▾')+'</button></div>'+detail+'<div class="exec-week-range"><button class="secondary" aria-label="前の表示日" onclick="execWeekChange(\'move\',-'+count+')">‹</button><b>'+esc(shownDates[0].slice(5)+(shownDates.length>1?' — '+shownDates.at(-1).slice(5):''))+'</b><button class="secondary" aria-label="次の表示日" onclick="execWeekChange(\'move\','+count+')">›</button></div>'+(execWeekCompact?'<p class="fine">圧縮表示：全表示日に学習・生活などの予定がない時間帯を短縮。時刻と予定時間は変更しません。</p>':'')+'<div class="exec-week-scroll" tabindex="0" aria-label="時間割" ontouchstart="execWeekTouchStart(event)" ontouchend="execWeekTouchEnd(event)" ontouchcancel="execWeekTouch=null"><div class="exec-week-grid" data-days="'+count+'" style="--week-days:'+count+'"><div></div>'+shown.map(g=>'<button class="secondary exec-week-day" aria-pressed="'+(g.date===selected)+'" '+(g.date===today()?'aria-current="date"':'')+' onclick="execWeekChange(\'date\',\''+g.date+'\')">'+esc(names[dow(g.date)])+' <b>'+Number(g.date.slice(8))+'</b><small>'+esc(winterBreak(g.date)?winterLabel(g.date):dayLabels[typeOf(g.date)]||'')+'</small></button>').join('')+'<div class="exec-week-axis" style="height:'+height+'px">'+times.map(t=>'<span style="top:'+pos(t)+'px">'+hh(t)+'</span>').join('')+'</div>'+cols+'</div></div><div class="exec-week-legend">'+[["study","USCPA"],["tax","税理士"],["work","仕事・移動"],["management","日報・会議"],["exercise","運動"],["life","生活・私用"],["rest","休憩"],["sleep","睡眠"],["reserve","学習予備"]].map(([k,l])=>'<span><i class="'+k+'"></i>'+l+'</span>').join('')+'</div><small>予定をタップして編集・記録。短い予定は日別詳細で確認。'+(count<7?'左右スワイプで表示日を移動。':'横スクロールで全日を確認。')+'通常は朝6時以前の睡眠を省略。</small></section>';
}
function openExecutiveWeekRow(date,i){
 const items=dayItems(date),rows=scheduleRows(date,planSlots(date),items),r=rows[i];
 if(!r?.category)return;
 const item=items[r.index];
 if(item?.autoRest){alert(r.start+' – '+r.end+'　休憩 '+(mins(r.end)-mins(r.start))+'分');return;}
 if(item?.nightly)return Nightly.open(date);
 if(item?.board)return Board.open(date==='2027-01-04'?'2027-01-02':date);
 const tmp=document.createElement('div');tmp.innerHTML=timetableEntry(date,r,item);
 const btn=tmp.querySelector('.agenda-row');if(btn)openExecutiveDetail(btn);
}

function editRecovery(date,start,end,subject){
  editItem(date,null,{id:[date,'recovery',start,end,subject].join('/'),date,origin:date,start,end,name:subject,category:subject,fixed:true,recovery:{date,start,end}});
}

// Timetable marks and actual measurements share the existing dated study log.
const accountingSubjects=['簿記論','財務諸表論'];
function lessonRecord(date,slot){
  return {date,planStart:slot.start,minutes:mins(slot.end)-mins(slot.start),subject:slot.subject,taskId:slot.id,title:slot.title};
}
function syncStudyLogs(){
  const wanted=new Map(),weeks=new Map();
  function lessons(date){
    const week=weekStart(date);
    if(!weeks.has(week))weeks.set(week,planSlots(date));
    return weeks.get(week).filter(s=>s.date===date);
  }
  state.lessonRecords??={};
  for(const [key,status] of Object.entries(state.scheduleStatus||{})){
    if(status!=='実施済'||!key.startsWith('['))continue;
    let record=state.lessonRecords[key];
    if(!record){
      let parts;try{parts=JSON.parse(key);}catch{continue;}
      if(!Array.isArray(parts)||parts.length!==5||!/^\d{4}-\d{2}-\d{2}$/.test(parts[0]))continue;
      const slot=lessons(parts[0]).find(s=>lessonStatusKey(parts[0],s)===key)||legacyPlanSlots(parts[0]).find(s=>s.date===parts[0]&&lessonStatusKey(parts[0],s)===key);
      if(slot)record=state.lessonRecords[key]=lessonRecord(parts[0],slot);
      else {const old=state.logs.find(l=>l.autoKey===key);if(old)record=state.lessonRecords[key]={date:old.date,planStart:old.planStart,minutes:old.minutes,subject:old.subject,taskId:old.taskId,title:old.title};}
    }
    if(record)wanted.set(key,record);
  }
  for(const e of Object.values(state.agendaEdits||{})){
    if(e.deleted||e.status!=='実施済')continue;
    if(e.materialTaskId){
      wanted.set(e.id,{date:e.date,planStart:e.start,minutes:e.actual??(mins(e.end)-mins(e.start)),subject:e.materialSubject,taskId:e.materialTaskId,title:e.name,fillRemaining:e.fillRemaining});
    }else if(accountingSubjects.includes(e.category)){
      const taskId=e.category==='簿記論'?'studying-boki':'studying-zai';
      wanted.set(e.id,{date:e.date,planStart:e.start,minutes:e.actual??(mins(e.end)-mins(e.start)),subject:e.category,taskId,title:e.name,fillRemaining:e.fillRemaining});
    }else if(['FAR','国徴'].includes(e.category)){
      for(const s of lessons(e.date).filter(s=>s.subject===e.category&&s.start>=e.start&&s.end<=e.end)){
        const key=lessonStatusKey(e.date,s);
        if(!state.scheduleStatus?.[key])wanted.set(key,lessonRecord(e.date,s));
      }
    }
  }
  const manual=state.logs.filter(l=>!l.autoKey),old=new Map(state.logs.filter(l=>l.autoKey).map(l=>[l.autoKey,l]));
  const automatic=[];
  for(const [key,record] of wanted){
    const measured=manual.filter(l=>l.date===record.date&&l.taskId===record.taskId&&l.planStart===record.planStart);
    // Completing a previously partial slot must not erase its timed entries
    // or charge the entire duration a second time. Old logs keep their meaning.
    const used=measured.reduce((sum,l)=>sum+Number(l.minutes),0);
    if(measured.length&&(!record.fillRemaining||used>=record.minutes))continue;
    const credit=measured.length?{...record,minutes:record.minutes-used,supplement:true}:record;
    automatic.push({...credit,id:old.get(key)?.id||uid(),autoKey:key,accuracy:null,reason:'',created:old.get(key)?.created||Date.now()});
  }
  state.logs=manual.concat(automatic);
  weekCache.clear();
}

function dropAgenda(event,date,start){
 event.preventDefault();let data;
 try{data=JSON.parse(event.dataTransfer.getData('application/x-agenda'))}catch{return}
 if(!Array.isArray(data)||!/^\d{4}-\d{2}-\d{2}$/.test(data[0])||!Number.isInteger(data[1]))return;
 const item=dayItems(data[0])[data[1]];if(!item||item.missed||item.board||item.nightly)return;
 const end=mins(start)+mins(item.end)-mins(item.start);if(end>1440)return alert('この日には収まりません');
 editItem(data[0],data[1]);const f=document.querySelector('dialog[open] form').elements;
 f.date.value=date;f.start.value=start;f.end.value=hh(end);f.date.onchange();
}
