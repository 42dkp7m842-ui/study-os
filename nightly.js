// Daily notes share the existing date and the previous-night memo.
const Nightly=(()=>{
 let date='';
 function schedule(d,items){
  if(d<'2026-12-12')return items;
  const bed=items.find(e=>e.category==='睡眠'&&mins(e.start)>=1080);
  const end=bed?mins(bed.start):1380;
  // Keep appointments, custom lessons, completed work and the weekly close intact.
  const movable=e=>studyCategory(e.category)&&!e.custom&&!e.manual&&!e.legacy&&!e.actual&&(!e.status||e.status==='予定')&&!state.agendaEdits?.[e.id];
  const busy=items.filter(e=>!movable(e)||e.category!=='学習予備');
  const latest=rows=>gaps(rows.map(e=>[mins(e.start),mins(e.end)]),1080,end).filter(([a,b])=>b-a>=30).at(-1);
  const gap=latest(busy)||latest(items.filter(e=>!movable(e)));
  if(!gap)return items;
  const finish=gap[1];
  items.push({id:d+'/nightly',date:d,origin:d,start:hh(finish-30),end:hh(finish),name:'寝る前の振り返り',category:'日報',nightly:true,fixed:true});
  return items.sort((a,b)=>a.start.localeCompare(b.start));
 }
 const note=d=>state.dayNotes?.[d]||{};
 const slot=d=>storedDayItems(d).find(e=>e.nightly);
 const time=d=>{const s=slot(d);return s?s.start+'–'+s.end:'夜に空きなし・予定を調整'};
 function link(d){
  const n=note(d);
  return `<button class="secondary night-link" onclick="Nightly.open('${d}')"><span>寝る前の振り返り<small>${time(d)}　30分</small></span><span>${n.dailyReport?'保存済み':n.nightDraft?'続きから':'日報を開く'}　›</span></button>`;
 }
 function open(d){
  if(!goalDateOK(d))return;
  date=d;positions.night=0;go('night');
 }
 function progress(d){
  const logs=state.logs.filter(l=>l.date===d),actual=loggedMinutes(logs);
  const lessons=planSlots(d).filter(s=>s.date===d);
  const target=lessons.concat(dayItems(d).filter(e=>accountingSubjects.includes(e.category))).reduce((a,s)=>a+mins(s.end)-mins(s.start),0);
  const weekly=Board.stats(weekStart(d));
  return ['学習実績　'+fmt(actual)+(target?' ／ 予定 '+fmt(target)+'（'+Math.round(actual*100/target)+'%）':' ／ 予定なし'),
  ...[...new Set(logs.map(l=>l.subject))].map(k=>(k||'その他')+'　'+fmt(loggedMinutes(logs.filter(l=>l.subject===k)))),
  '週の累計　'+fmt(weekly.actual)+' ／ 予算 '+fmt(weekly.budget)].join('\n');
 }
 function view(){
  const d=date||today(),n=note(d),entry=n.dailyReport,draft=n.nightDraft,tm=shift(d,1);
  const first=[...planSlots(tm).filter(s=>s.date===tm),...dayItems(tm).filter(e=>accountingSubjects.includes(e.category))].sort((a,b)=>a.start.localeCompare(b.start))[0];
  const items=dayItems(tm),lessons=planSlots(tm).filter(r=>r.date===tm);
  const confirmed=state.days[tm]?.nightPlan===nightPlanKey(tm,items,lessons);
  const prompt=first?first.start+'　'+(first.title||first.name):'学習予定なし。休息やプライベートを優先';
  const history=Object.keys(state.dayNotes||{}).filter(k=>goalDateOK(k)&&note(k).dailyReport).sort().reverse();
  return `<div class="mc"><section class="mc-cover report-cover"><div class="report-eyebrow"><small>MANAGEMENT &amp; CO.</small><small>DAILY / 30 MIN</small></div><h2>日報<span>Daily Review</span></h2><div class="report-meta"><span>${d}（${names[dow(d)]}）</span><span>${time(d)}</span></div></section>
  <form id="night-form" class="card weekly-form" onchange="Nightly.write(this,false)" onsubmit="event.preventDefault();Nightly.write(this,true)">
  ${note(shift(d,-1)).next?'<small>前夜に決めたこと</small><p>'+esc(note(shift(d,-1)).next)+'</p>':''}
  <small>01　／　10分</small>
  ${managementField('reflection','今日はどうだったか',draft?.reflection??entry?.reflection,'memo')}
  <small>02　／　10分</small><h3>目標に対する現在地</h3><pre>${esc(progress(d))}</pre>
  ${globalThis.HabitEngineUI?.night(d,n)||""}
  <details><summary>進み具合・未達の理由を一言（任意）</summary>${managementField('reason','気づき・理由',draft?.reason??n.reason,'memo')}</details>
  <small>03　／　10分</small><h3>明日の準備</h3><p>${esc(prompt)}</p>
  ${managementField('next','明日の最初の一歩',draft?.next??n.next,'memo')}
  <details class="night-preview"><summary>明日の時間割を確認</summary>
  ${scheduleRows(tm,lessons,items).filter(r=>r.category).map(r=>`<p>${esc(r.start)}　${esc(r.name)}</p>`).join('')||'予定なし'}</details>
  <label><input type="checkbox" name="approved" value="yes" ${confirmed?'checked disabled':''}> ${confirmed?'明日の計画は確認済み':'日報と一緒に明日の計画も確認済みにする'}</label>
  <details><summary>スマホ・疲労など（任意）</summary>
  ${[['first','朝の最初の行動'],['phone','スマホ使用時間（分）'],['fatigue','疲労度（1〜5）']].map(([key,label])=>managementField(key,label,draft?.[key]??n[key])).join('')}</details>
  <button>日報を保存</button><small id="night-status" role="status">${draft?'下書き保存済み':entry?'保存済み · '+esc(entry.saved):'入力欄を離れると下書きを保存します'}</small></form>
  <details class="card"><summary>過去の日報・日付の切り替え</summary><label>日付<input type="date" value="${d}" onchange="Nightly.open(this.value)"></label>
  ${history.map(k=>{const x=note(k).dailyReport;return `<details><summary>${k}　日報</summary><pre>${esc(['今日の振り返り',x.reflection||'未記入',x.progress,globalThis.HabitEngineUI?.causeLabel(x.barrier),x.reason,'明日の最初の一歩',x.next||'未記入'].filter(Boolean).join('\n'))}</pre><button class="secondary" onclick="Nightly.open('${k}')">この日を開く</button></details>`}).join('')||'<p>保存した日報がここに並びます。</p>'}</details>
  <button class="secondary" onclick="selected='${tm}';go('day')">明日の予定を編集</button>
  <div class="actions"><button class="secondary" onclick="go('today')">今日に戻る</button><button class="secondary" onclick="Board.open('${d}')">この週の週報</button></div></div>`;
 }
 function write(form,final){
  const d=date||today(),fields=Object.fromEntries(new FormData(form)),prior=state.dayNotes?.[d],next={...prior};
  const tomorrow=shift(d,1),was=state.days[tomorrow];
  if(final&&fields.approved==='yes'){
   state.days[tomorrow]={...was,nightPlan:nightPlanKey(tomorrow,dayItems(tomorrow),planSlots(tomorrow).filter(s=>s.date===tomorrow))};
  }
  delete fields.approved;
  if(final){
   for(const k of ['first','phone','fatigue','reason','next'])next[k]=fields[k]??next[k]??'';
   next.dailyReport={...fields,progress:progress(d),saved:new Date().toLocaleString('ja-JP')};
   delete next.nightDraft;
  }else next.nightDraft=fields;
  (state.dayNotes??={})[d]=next;
  if(!save()){
   if(was)state.days[tomorrow]=was;else delete state.days[tomorrow];
   if(prior)state.dayNotes[d]=prior;else delete state.dayNotes[d];
   $('night-status').textContent='保存できませんでした。入力内容を控えてください';return;
  }
  if(final)render();
  else $('night-status').textContent='下書き保存済み';
 }
 return {schedule,link,open,view,write};
})();
