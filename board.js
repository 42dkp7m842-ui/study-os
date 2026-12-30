// Weekly records use local ISO Mondays. Reading a dashboard never mutates a backup.
const Board=(()=>{
 const modes=['通常稼働','縮小稼働','最低稼働','復旧モード','休養'];
 const agenda=[['週次決算・予実確認',10],['差異分析・課題抽出',10],['経営改善・意思決定',10],['翌週業務計画の自主策定',20],['ChatGPTレビュー',5],['計画承認・議事録',5]];
 const defaults={sop:'教材を開く → 通知を切る → 計測開始 → 実績と次の一手を記録',rule:'日曜は原則休息。遅れは平日の予備枠から調整し、睡眠を守る。'};
 const data=()=>state.management||{},week=d=>data().weeks?.[weekStart(d)]||{},day=d=>data().days?.[d]||{};
 const noteKeys=['minutes','monthly','quarterly','annual'];
 let cursor='',period=0;
 const monday=()=>cursor||weekStart(today());
 const kinds=['週次','月次','四半期','年度'];
 function levels(sat){
  let m=+sat.slice(5,7);
  return shift(sat,7).slice(0,7)===sat.slice(0,7)?0:m===12?3:m%3===0?2:1;
 }
 function booking(date){
  if(winterRest(date))return [];
  if(date==='2027-01-04')return [{id:date+'/management',board:true,date,origin:date,start:'16:40',end:'17:10',category:'経営',fixed:true,name:'経営会議｜1/2振替・週間計画と進捗確認'}];
  if(date<'2026-12-12'||![5,6].includes(dow(date)))return [];
  const fri=dow(date)===5,start=fri?(date>=combinedEveningStart?'22:15':'22:30'):(saturdayAway(date)?'07:30':week(date).meetingTime||'06:00');
  return [{id:date+'/management',board:true,date,origin:date,start,end:hh(mins(start)+(fri?15:saturdayAway(date)?30:60)),category:'経営',fixed:true,name:fri?'週次仮締め・会議準備':kinds.slice(0,levels(date)+1).join('・')+'経営会議'}];
 }
 function stats(w){
  const r=week(w),balance=Study.week(w),{logs,actual}=balance;
  const initial=r.initial??balance.total,budget=r.revised??initial,remaining=balance.forecast-actual;
  return {actual,initial,budget,balance,forecast:actual+(r.remaining??remaining),days:new Set(logs.filter(l=>l.minutes>0).map(l=>l.date)).size,focus:logs.filter(l=>l.focus?.isolated).length};
 }
 function record(change,redraw=true){
  const before=state.management;
  const m=structuredClone(before||{});m.weeks??={};m.days??={};
  change(m);state.management=m;
  weekCache.clear();
  if(!save()){state.management=before;render();return false}
  if(redraw){const opened=new Set(Array.from(document.querySelectorAll('.mc details[open]'),el=>el.querySelector('summary').textContent));render();document.querySelectorAll('.mc details').forEach(el=>{if(opened.has(el.querySelector('summary').textContent))el.open=true})}
  return true;
 }
 function update(date,change,redraw=true){
  return record(m=>change(m.weeks[weekStart(date)]??={}),redraw);
 }
 function setDay(key,value){
  record(m=>(m.days[today()]??={})[key]=key==='mode'?modes[value]:value);
 }
 function operations(next){
  const d=today(),r=week(d),a=day(d),i=Math.max(0,modes.indexOf(a.mode)),s=stats(weekStart(d));
  const action=a.action||r.instruction||next?.title||'明日の教材を1つ準備する';
  const steps=['時間割の順に実行', '最優先の1件を25分', '教材を開き5分だけ着手','復習・未完了を優先して再開','生活予定を守り、残りは翌日以降へ'];
  const rest=dow(d)===0&&!weekendLearning(d)&&a.mode==null;
  return `<section class="mc card"><div class="mc-row"><strong>業務指示書</strong><select aria-label="本日の稼働" onchange="Recovery.open(+this.value);this.value='${i}'">${rest?'<option selected disabled>休息日</option>':''}${modes.map((x,j)=>`<option value="${j}" ${!rest&&i===j?'selected':''}>${x}</option>`).join('')}</select></div>
  <p>${rest?'プライベートを優先。緊急時だけ稼働を選択。':esc(action)+(next&&action!==next.title?'<br><small>集中対象　'+esc(next.title)+'</small>':'')+'<br><small>'+steps[i]+'</small>'}</p>
  <progress aria-label="週予算に対する実績" max="${s.budget||1}" value="${s.actual}"></progress>
  <div class="mc-row"><small>今週　${fmt(s.actual)} / ${fmt(s.budget)}</small>${next&&!rest?`<button onclick="Board.start()">${state.timer?'計測中':'集中へ'} →</button>`:''}</div>
  ${booking(d).map(b=>`<button class="secondary" onclick="Board.open('${d==='2027-01-04'?'2027-01-02':d}')">${b.start}　${b.name} →</button>`).join('')}
  <details><summary>指示の変更・手順・内部統制</summary><label>本日の具体的な行動<input id="mcAction" value="${esc(a.action)}"></label><button onclick="Board.setDay('action',$('mcAction').value)">指示を保存</button><p>${esc(data().policy?.sop||defaults.sop)}</p><p>${esc(data().policy?.rules||defaults.rule)}</p><p>${esc(data().policy?.control)}</p>${['教材・環境の準備','スマホを隔離・通知停止','終了後の実績照合'].map((x,j)=>`<label><input type="checkbox" ${a[j===1?'phone':'check'+j]?'checked':''} onchange="Board.setDay('${j===1?'phone':'check'+j}',this.checked)"> ${x}</label>`).join('')}</details></section>`;
 }
 function start(){
  if(state.timer)return go('focus');
  const r=Study.next(today());if(r)startTimer(r.id,r.subject,r.start,[25,25,5,15,5][Math.max(0,modes.indexOf(day(today()).mode))]);
 }
 function open(d=today()){cursor=weekStart(d);period=0;positions.board=0;go('board')}
 function range(w){
  const sat=shift(w,5),yr=sat.slice(0,4),m=+sat.slice(5,7);
  const from=period===0?w:yr+'-'+pad(period===1?m:period===2?Math.floor((m-1)/3)*3+1:1)+'-01';
  const end=period===0?shift(w,6):iso(new Date(+yr,period===1?m:period===2?Math.ceil(m/3)*3:12,0,12));
  const rows=state.logs.filter(l=>l.date>=from&&l.date<=end);
  return kinds[period]+' '+from+' 〜 '+end+'　実績 '+fmt(rows.reduce((s,l)=>s+l.minutes,0))+'（'+new Set(rows.map(l=>l.date)).size+'日）';
 }
 function report(w){
  const r=week(w),s=stats(w),n=week(shift(w,7));
  return [range(w),'週次経営報告書 '+w+' 〜 '+shift(w,6),'目標 '+(r.goal||'未設定'),'当初 '+fmt(s.initial)+(r.initial==null?'（仮）':'')+' / 修正後 '+fmt(s.budget)+' / 実績 '+fmt(s.actual)+' / 差異 '+(s.actual-s.budget)+'分 / 見込 '+fmt(s.forecast),
  ...(r.weeklyReport?['今週の振り返り '+r.weeklyReport.reflection,'保存時の現在地 '+r.weeklyReport.position,r.weeklyReport.comment,globalThis.HabitEngineUI?.archive(r.weeklyReport)||""]:[]),
  'KPI 稼働日 '+s.days+' / '+(r.activeTarget??6)+'日　先行指標 スマホ隔離セッション '+s.focus+' / '+(r.focusTarget??6)+'回',
  ...weekDays(w).map(d=>d+' '+(day(d).mode||(!dow(d)?'休息':modes[0]))+' '+fmt(state.logs.filter(l=>l.date===d).reduce((a,l)=>a+l.minutes,0))+' 統制 '+[0,1,2].filter(i=>day(d)[i===1?'phone':'check'+i]).length+'/3'),
  ...supplement.map(([k,l])=>l+' '+(r[k]??'未記入')),'差異要因 '+(r.reason||'未分析'),...(r.issues||[]).map(x=>(x.done?'完了':'対応中')+' '+x.issue+' → 根因 '+x.cause+' → '+x.fix+' 期限 '+x.due),
  ...(r.decisions||[]).map(x=>x.date+' 決定 '+x.text),'翌週案 '+(r.plan||'未策定')+' / '+(r.nextBudget??'—')+'分','承認済み翌週指示 '+(n.instruction||'なし'),'議事録 '+(r[noteKeys[period]]||'未記入')].join('\n');
 }
 const promptText=w=>'個人経営のレビューをお願いします。以下の記録から、予実差異の根因、先行指標の妥当性、翌週案の実現性を検討し、日曜休息を守る改善案を優先順に3件、具体的な初動とともに提示してください。未記録と未実施を区別してください。\n\n'+report(w);
 const field=(key,label,v='',type='text',extra='')=>`<label>${label}<input name="${key}" value="${esc(v)}" type="${type}" ${type==='number'?'min="0" max="'+(key==='activeTarget'?7:10080)+'"':''} ${extra}></label>`;
 const form=(key,html,label='保存')=>`<form onsubmit="event.preventDefault();Board.submit(this,'${key}')">${html}<button>${label}</button></form>`;
 function position(w,s){
  const r=week(w),end=shift(w,6),asOf=end<today()?end:today();
  const timeGoal=s.budget>0?fmt(s.actual)+' / '+fmt(s.budget)+'（'+Math.round(100*s.actual/s.budget)+'%）':fmt(s.actual)+'（目標時間未設定）';
  const rows=['今週の学習時間　'+timeGoal,'稼働日　'+s.days+' / '+(r.activeTarget??6)+'日'];
  const far=s.balance.far;
  if(far?.target)rows.push('FAR　'+fmt(far.done)+' / '+fmt(far.target)+'　見込み不足 '+fmt(far.short));
  rows.push('全科目の着地見込み　'+fmt(s.forecast)+'　／　科目別の不足合計 '+fmt(s.balance.short));
  if(r.goal)rows.unshift('今週の目標　'+r.goal);
  if(r.kpi)rows.push(r.kpi+' ／ 実績 '+(r.result||'未記入'));
  const goals=goalList().filter(g=>g.subject&&!g.done&&goalDateOK(g.date)&&g.date>=asOf).sort((a,b)=>a.date.localeCompare(b.date));
  if(goals.length){
   const g=goals[0],metric=goalCalculate(g,state.logs,asOf,w);
   let text=g.label+'　期限まで'+metric.days+'日';
   if(metric.baseline)text+=' ／ 基準日から '+fmt(metric.since)+'実施・残り'+fmt(metric.remaining);
   rows.push(text);
  }
  return rows.join('\n');
 }
 function weeklyPage(w,s,time){
  const r=week(w),saved=r.weeklyReport,history=Object.keys(data().weeks||{}).filter(k=>goalDateOK(k)).sort().reverse();
  const progress=position(w,s);
  const archive=history.map(k=>{
   const item=week(k),entry=item.weeklyReport;
   const content=entry?['今週の振り返り',entry.reflection||'未記入','目標に対する現在地',entry.position,entry.comment,globalThis.HabitEngineUI?.archive(entry),'来週の予定',entry.plan||'未記入'].filter(Boolean).join('\n'):item.snapshot||item.approvals?.at(-1)?.report||[item.minutes,item.plan,item.goal].filter(Boolean).join('\n');
   return '<details><summary>'+k+' の週'+(entry?' · 週報':' · 既存記録')+'</summary><pre>'+esc(content||'週間設定・計画あり')+'</pre><button class="secondary" onclick="Board.open(\''+k+'\')">この週を開く</button></details>';
  }).join('');
  return `<section class="mc-cover report-cover"><div class="report-eyebrow"><small>MANAGEMENT &amp; CO.</small><small>WEEKLY / ${(w==='2026-12-28'||saturdayAway(shift(w,5)))?30:60} MIN</small></div><h2>週報<span>Weekly Review</span></h2><div class="report-meta"><span>${w} 〜 ${shift(w,6)}</span><span>${w==='2026-12-28'?'1/4（月）振替':'土曜'} ${time}–${hh(mins(time)+((w==='2026-12-28'||saturdayAway(shift(w,5)))?30:60))}</span></div></section>
  <form class="card weekly-form" onsubmit="event.preventDefault();Board.submit(this,'weekly')">
  ${week(shift(w,-7)).plan?'<p><small>前週に決めた今週の予定</small><br>'+esc(week(shift(w,-7)).plan)+'</p>':''}
  <h3>今週の結果</h3><pre>${esc(progress)}</pre>
  ${globalThis.HabitEngineUI?.weekly(w)||""}
  <small class="report-step">01 / REFLECTION</small>
  ${managementField('reflection','今週はどうだったか',saved?.reflection??r.minutes,'memo')}
  <small class="report-step">02 / NEXT STEP</small>
  ${managementField('comment','進み具合について一言（任意）',saved?.comment,'memo')}
  <small class="report-step">03 / NEXT WEEK</small>
  ${managementField('plan','来週の予定',r.plan,'memo')}
  <label>来週の学習予算（分）<input type="number" min="0" max="10080" name="nextBudget" value="${r.nextBudget??stats(shift(w,7)).budget}"></label>
  <button>週報と来週案を保存</button>${saved?'<small role="status">保存済み · '+esc(saved.date)+'</small>':''}</form>
  <div class="actions"><button class="secondary" onclick="selected='${shift(w,7)}';go('week')">来週の時間割を開く</button>${r.plan&&r.nextBudget!=null?'<button class="secondary" onclick="Board.approve()">保存済みの案を来週に反映</button>':''}</div>
  <details class="card"><summary>過去の週報・週の切り替え</summary>
  <label>表示する週<input type="date" value="${w}" onchange="if(this.value)Board.open(this.value)"></label><button class="secondary" onclick="Board.open()">今週へ戻る</button>${archive||'<p>保存した週報がここに並びます。</p>'}</details>`;
 }
 function view(){
  const w=monday(),sat=shift(w,5),r=week(w),s=stats(w),n=week(shift(w,7)),moved=sat==='2027-01-02',b=booking(moved?'2027-01-04':sat)[0],time=b?.start||'06:00';
  const clash=(moved?['2027-01-04']:weekDays(w).slice(4,6)).flatMap(d=>booking(d).flatMap(t=>storedDayItems(d).filter(e=>!e.board&&e.start<t.end&&e.end>t.start).map(e=>d+' '+e.name)));
  const cards=[['当初予算'+(r.initial==null?'（仮）':''),s.initial],['修正後予算',s.budget],['実績',s.actual],['着地見込み',s.forecast]];
  const section=(title,html)=>`<details class="card"><summary>${title}</summary>${html}</details>`;
  let at=mins(time);
  return `<div class="mc">${weeklyPage(w,s,time)}<details class="card"><summary>詳細な経営管理・会議設定</summary>
  <section class="card"><h3>${esc(r.goal||'今週の経営目標を設定')}</h3><div class="mc-grid">${cards.map(([k,v])=>`<div><small>${k}</small><strong>${fmt(v)}</strong></div>`).join('')}</div>
  <progress max="${s.budget||1}" value="${s.actual}"></progress><p>予算差異　${s.actual-s.budget}分　／　着地差異　${s.forecast-s.budget}分</p>
  <p>KPI　稼働 ${s.days} / ${r.activeTarget??6}日<br>先行指標　スマホ隔離 ${s.focus} / ${r.focusTarget??6}回</p>
  <small>仮予算は全科目の週間目標合計。残り見込みの指定がなければ、実績に今から実施できる予定を加算します。</small></section>
  ${section('目標・指標・時間予算',form('target',field('goal','経営目標',r.goal)+field('activeTarget','稼働日目標',r.activeTarget??6,'number','required')+field('focusTarget','スマホ隔離セッション目標',r.focusTarget??6,'number','required')+(r.initial==null?field('initial','当初予算（分・保存後固定）',s.initial,'number','required'):'')+field('revised','修正予算（分・空欄で当初に戻す）',r.revised,'number')+field('instruction','今週の業務指示',r.instruction)))}
  <section class="card"><h3>経営会議　${moved?'2027-01-04':sat}</h3><p>${moved?'月':'金 22:15–22:30　週次仮締め・準備<br>土'} ${time}–${hh(mins(time)+((w==='2026-12-28'||saturdayAway(shift(w,5)))?30:60))}　${b?.name||'経営会議'}</p>
  ${clash.length?'<p role="alert">重複あり　'+esc(clash.join('、'))+'。予定または会議時刻を調整してください。</p>':''}
  ${moved?'<p>年始のため1月4日に振替</p>':weekendAway(sat)?'<p class="fine">外出学習日は移動直後の07:30〜08:00（30分）に固定します。自宅学習に戻すと従来の会議時刻に戻ります。</p>':form('time',field('meetingTime','この週の土曜開始時刻',time,'time','required max="23:00"'),'時刻を変更')}
  <button class="secondary" onclick="Board.closeWeek()">仮締めを記録</button>${r.snapshot?'<details><summary>仮締め時点の報告</summary><pre>'+esc(r.snapshot)+'</pre></details>':''}
  <label>会議の対象<select onchange="Board.period(+this.value)">${kinds.map((x,i)=>`<option value="${i}" ${i===period?'selected':''}>${x}</option>`).join('')}</select></label><p>${range(w)}</p>
  ${agenda.map(([name,standardLen],i)=>{const len=moved||saturdayAway(sat)?[5,5,5,10,2,3][i]:standardLen;let t=hh(at);at+=len;return `<label class="mc-step"><input type="checkbox" ${r['step'+period+i]?'checked':''} onchange="Board.tick(${i},this.checked)">${t}　${name}（${len}分）</label>`}).join('')}</section>
  ${section('任意指標・補足記録',form('extra',supplement.map(([k,l,t])=>managementField(k,l,r[k],t)).join('')))}
  ${section('02 ・ 03　差異分析と改善施策',form('reason',field('reason','予算との差が生じた理由',r.reason))+(r.issues||[]).map((x,i)=>`<label><input type="checkbox" ${x.done?'checked':''} onchange="Board.resolve(${i},this.checked)">${esc(x.issue)} ／ ${esc(x.due)}</label><p>根因　${esc(x.cause)}<br>施策　${esc(x.fix)}</p>`).join('')+form('issue',['課題','根本原因','改善施策','期限'].map((x,i)=>field(['issue','cause','fix','due'][i],x,'',i===3?'date':'text','required')).join(''),'課題を登録')+(r.decisions||[]).map(x=>'<p>'+esc(x.date+'　'+x.text)+'</p>').join('')+form('decision',field('text','決定事項と判断理由','','text','required'),'決定を記録'))}
  <p>翌週の行動と予算は、上の週報で編集できます。</p>
  ${section('05　週次経営報告書・ChatGPTレビュー','<pre>'+esc(report(w))+'</pre><textarea id="mcText" readonly rows="7">'+esc(promptText(w))+'</textarea><button onclick="Board.copy(this)">レビュー依頼文をコピー</button>')}
  ${section('06　計画承認・議事録',form('notes',managementField('notes',kinds[period]+'議事録・レビュー結果',r[noteKeys[period]],'memo'))+'<p>'+esc(r.plan||'翌週案を保存してください')+' ／ '+(r.nextBudget??'—')+'分</p><button onclick="Board.approve()">翌週へ承認反映</button><p>'+esc(r.approved||'未承認')+'</p>')}
  ${section('承認済み報告書', (r.approvals||[]).slice().reverse().map(a=>'<details><summary>'+esc(a.date)+'</summary><pre>'+esc(a.report)+'</pre></details>').join('')||'承認履歴なし')}
  ${section('標準業務手順（SOP）・経営規程',form('rules',field('sop','標準業務手順',data().policy?.sop||defaults.sop)+field('rules','経営規程',data().policy?.rules||defaults.rule)+field('control','内部統制・スマホ対策',data().policy?.control)))}
  </details></div>`;
 }
 function submit(f,key){
  const v=Object.fromEntries(new FormData(f));
  for(const k of ['initial','revised','activeTarget','focusTarget','nextBudget'])if(k in v)v[k]=v[k]===''?null:Number(v[k]);
  if(key==='weekly'){
   const w=monday(),summary={...week(w).weeklyReport,...globalThis.HabitEngineUI?.record(w,v),date:today(),reflection:v.reflection.trim(),comment:v.comment.trim(),plan:v.plan.trim(),position:position(w,stats(w))};
   return update(w,r=>{
    if(r.plan!==summary.plan||v.nextBudget!==r.nextBudget)delete r.approved;
    if('nextBudget' in v)r.nextBudget=v.nextBudget;
    r.plan=summary.plan;r.weeklyReport=summary;
   });
  }
  if(key==='plan'&&!v.plan.trim())return alert('翌週の行動を入力してください');
  if(key==='extra')v.remaining=v.remaining===''?null:Number(v.remaining);
  if(v.activeTarget>7)return alert('稼働日は7日以内です');
  if(key==='rules')return record(m=>Object.assign(m.policy??={},v));
  update(monday(),r=>{
   if(key==='decision')(r.decisions??=[]).push({...v,date:today()});
   else if(key==='issue')(r.issues??=[]).push({...v,done:false});
   else if(key==='notes')r[noteKeys[period]]=v.notes;
   else {Object.assign(r,v);if(key==='plan')delete r.approved}
  });
 }
 function approve(){
  const w=monday(),r=week(w),next=shift(w,7);
  if(!r.plan||r.nextBudget==null)return alert('翌週案を保存してください');
  if(!confirm(next+' の業務指示と予算を更新します。既存の当初予算は保持します。'))return;
  record(m=>{
   const n=m.weeks[next]??={};
   n.instruction=r.plan;n.initial??=r.nextBudget;n.revised=r.nextBudget;
   const a=m.weeks[w];(a.approvals??=[]).push({date:new Date().toLocaleString('ja-JP'),report:report(w)});a.approved=today()+' 承認済み';
   (a.decisions??=[]).push({date:today(),text:'翌週承認 '+r.plan+' '+r.nextBudget+'分'});
  });
 }
 function closeWeek(){
  const w=monday();
  if(week(w).snapshot&&!confirm('仮締めを更新しますか？'))return;
  const text=report(w),s=stats(w);
  update(w,r=>{r.initial??=s.initial;r.snapshot=today()+' 仮締め\n'+text});
 }
 async function copy(btn){
  const t=$('mcText');
  try{await navigator.clipboard.writeText(t.value);btn.textContent='コピーしました'}
  catch{t.focus();t.select();btn.textContent='選択した文をコピーしてください'}
 }
 function validate(m){
  if(m==null)return;
  const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const fail=()=>{throw Error('経営管理データの形式が不正です')};
  validateManagement(m);
  for(const [date,r] of [...Object.entries(m.weeks||{}),...Object.entries(m.days||{})]){
   if(!/^\d{4}-\d\d-\d\d$/.test(date)||!obj(r))fail();
   for(const key of ['initial','revised','nextBudget','activeTarget','focusTarget'])if(r[key]!=null&&(!Number.isInteger(r[key])||r[key]<0||r[key]>10080))fail();
   if(r.activeTarget>7||r.meetingTime!=null&&(!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.meetingTime)||mins(r.meetingTime)>1380))fail();
   if(r.weeklyReport!=null&&(!obj(r.weeklyReport)||!['date','reflection','comment','plan','position'].every(k=>typeof r.weeklyReport[k]==='string')))fail();
   for(const k of ['issues','decisions'])if(r[k]!=null&&(!Array.isArray(r[k])||!r[k].every(obj)))fail();
  }
 }
 return {operations,view,booking,validate,stats,report,setDay,start,open,submit,approve,copy,closeWeek,
 period:i=>{period=i;render()},tick:(i,v)=>update(monday(),r=>r['step'+period+i]=v,false),
 resolve:(i,v)=>update(monday(),r=>r.issues[i].done=v,false)};
})();
