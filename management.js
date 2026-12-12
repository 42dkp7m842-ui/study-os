// Management data travels inside the existing Study OS backup and sync envelope.
let managementWeek = '';
const meetingAgenda = [
  ['週次決算・予実確認',10], ['差異分析・課題抽出',10], ['経営改善・意思決定',10],
  ['翌週業務計画の自主策定',20], ['ChatGPTレビュー',5], ['計画承認・議事録',5]
];
const operationSteps = {
  '通常稼働':'時間割の最初の未完了業務を開く',
  '縮小稼働':'最優先の教材を1つ選んで15分取り組む',
  '最低稼働':'教材を開き、個別問題を1問解く',
  '復旧モード':'未達の原因を記録し、最初の5分を予定に入れる'
};
function meetingName(date) {
  if(shift(date,7).slice(0,7)===date.slice(0,7))return '週次経営会議';
  const month=Number(date.slice(5,7));
  return month===12?'年度経営会議':month%3===0?'四半期経営会議':'月次経営会議';
}
function meetingSlot(date) {
  if(date<'2026-12-12')return null;
  if(dow(date)===5)return ['22:30','22:45','週次仮締め・会議準備'];
  if(dow(date)!==6)return null;
  const start=state.management?.weeks?.[weekStart(date)]?.meetingTime || '10:00';
  return [start,hh(mins(start)+60),meetingName(date)];
}
function managementWrite(fn) {
  mutate(()=>{
    const book=state.management??={};
    book.weeks??={};book.days??={};
    fn(book);
  });
}
function operatingCard(date) {
  const day=state.management?.days?.[date]||{};
  const mode=day.mode||'通常稼働';
  const instruction=day.action || (dow(date)===0?'休息・プライベートの予定を優先する':operationSteps[mode]);
  return '<section class="card operations"><small>業務執行モード</small><h3>'+esc(instruction)+'</h3><details><summary>'+esc(mode)+' · 業務指示を編集</summary><form onsubmit="saveOperating(event)"><label>稼働モード<select name="mode">'+Object.keys(operationSteps).map(m=>'<option '+(m===mode?'selected':'')+'>'+m+'</option>').join('')+'</select></label>'+managementField('action','具体的な次の行動',day.action)+
    '<label><input type="checkbox" name="phone" '+(day.phone?'checked':'')+'> スマホを手の届かない場所に置いた</label><p>'+esc(state.management?.policy?.sop||'通知を止める → 教材を開く → 実行時間を記録する')+'</p><p>'+esc(state.management?.policy?.control||'開始前にスマホを離し、終了時に時間記録を照合する。')+'</p><button>業務指示を保存</button></form></details></section>';
}
function saveOperating(event) {
  event.preventDefault();
  const data=new FormData(event.target);
  managementWrite(b=>b.days[selected]={...b.days[selected],mode:data.get('mode'),action:data.get('action').trim(),phone:data.has('phone')});
}
function managementField(key,label,value,type='text',attrs='') {
  return '<label>'+label+(type==='memo'?'<textarea name="'+key+'" rows="2" maxlength="4000">'+esc(value)+'</textarea>':'<input type="'+type+'" name="'+key+'" value="'+esc(value)+'" '+(type==='number'?'min="0" max="10080" step="1"':'maxlength="400"')+' '+attrs+'>')+'</label>';
}
const weeklyFields=[
  ['goal','経営目標'],['kpi','成果KPI（指標名・目標値）'],['result','KPI実績'],['lead','先行指標（指標名・目標値）'],['leadResult','先行指標の実績'],
  ['initial','当初時間予算（分）','number'],['revised','修正時間予算（分）','number'],['remaining','今週残りの実行見込み（分）','number'],
  ['issue','経営課題'],['cause','差異の根本原因'],['measure','改善施策・担当・期限'],['decision','意思決定・判断理由'],['plan','翌週業務計画','memo'],['minutes','議事録・レビュー結果','memo']
];
function weekFigures(key,week) {
  const end=shift(key,6);
  const actual=state.logs.filter(l=>l.date>=key&&l.date<=end).reduce((n,l)=>n+l.minutes,0);
  const budget=week.revised??week.initial;
  return {actual,variance:budget==null?null:actual-budget,forecast:week.remaining==null?null:actual+week.remaining};
}
function weeklyReport(key,week) {
  const f=weekFigures(key,week);
  const minutes=n=>n==null?'未設定':n+'分';
  return ['週次経営報告書　'+key+' 〜 '+shift(key,6),
    ...weeklyFields.map(([k,label,type])=>label+'：'+(type==='number'?minutes(week[k]):week[k]||'未記入')),
    '学習記録による実績：'+minutes(f.actual),'時間差異（実績 − 有効予算）：'+minutes(f.variance),'着地見込み（実績 ＋ 残り見込み）：'+minutes(f.forecast),
    'スマホ対策実施：'+weekDays(key).filter(d=>state.management?.days?.[d]?.phone).length+'日'].join('\n');
}
function periodReview(key,week) {
  const sat=shift(key,5);
  if(meetingName(sat)==='週次経営会議')return '';
  const month=Number(sat.slice(5,7)),year=sat.slice(0,4);
  const periods=[['月次',sat.slice(0,7)+'-01','monthly']];
  if(month%3===0)periods.push(['四半期',year+'-'+pad(month-2)+'-01','quarterly']);
  if(month===12)periods.push(['年度',year+'-01-01','annual']);
  const end=year+'-'+pad(month)+'-'+pad(new Date(Number(year),month,0).getDate());
  return periods.map(([label,start,k])=>{
    const periodLogs=state.logs.filter(l=>l.date>=start&&l.date<=end);
    const total=periodLogs.reduce((sum,l)=>sum+l.minutes,0);
    return '<details class="card"><summary>'+label+'経営会議</summary><p>'+start+' 〜 '+end+' ／ 記録済み学習時間 '+total+'分</p><form data-period="'+k+'" onsubmit="savePeriodReview(event)">'+managementField('review','期間の評価・重点課題・決議',week[k],'memo')+'<button>会議記録を保存</button></form></details>';
  }).join('');
}
function savePeriodReview(event) {
  event.preventDefault();
  const key=managementWeek||weekStart(today());
  const kind=event.target.dataset.period;
  const value=new FormData(event.target).get('review').trim();
  managementWrite(book=>(book.weeks[key]??={})[kind]=value);
}
function managementView() {
  const key=managementWeek||weekStart(today()),sat=shift(key,5);
  const book=state.management||{},week=book.weeks?.[key]||{},policy=book.policy||{};
  const report=weeklyReport(key,week);
  const remaining=weekFigures(key,week);
  return '<section class="summit-hero"><div class="eyebrow">STRATEGY &amp; OPERATIONS</div><h2>経営者モード</h2><p>経営目標と今週の実績</p></section><button class="secondary" onclick="go(\'today\')">業務執行モードへ</button><section class="card"><label>対象週の日付<input type="date" value="'+key+'" onchange="if(this.value){managementWeek=weekStart(this.value);render()}"></label><h3>'+key+' 週</h3><p>実績 '+remaining.actual+'分　／　予算差異 '+(remaining.variance??'—')+'分　／　着地見込み '+(remaining.forecast??'—')+'分</p><p>金曜 22:30–22:45 仮締め · 土曜 '+esc(week.meetingTime||'10:00')+' '+meetingName(sat)+' · 日曜は原則休息</p><ol>'+meetingAgenda.map(([s,m])=>'<li>'+s+' · '+m+'分</li>').join('')+'</ol></section>'+
  '<form class="card management-form" onsubmit="saveManagementWeek(event)"><h3>週次計画・経営記録</h3>'+managementField('meetingTime','今週土曜日の会議開始（60分）',week.meetingTime||'10:00','time','required max="23:00"')+weeklyFields.map(([k,l,t])=>managementField(k,l,week[k],t,k==='initial'&&week.initial!=null?'readonly':'')).join('')+
  '<button name="save">週次記録を保存</button><button class="secondary" name="approve">計画を承認し報告書を確定</button></form>'+
  '<details class="card"><summary>週次経営報告書・ChatGPTレビュー</summary><pre class="report">'+esc(report)+'</pre><label>レビュー依頼文（選択してコピー）<textarea readonly onclick="this.select()" rows="7">'+esc('以下の経営報告を基に、予実差異の原因、先行指標の妥当性、翌週計画の改善案を3点以内でレビューしてください。\n\n'+report)+'</textarea></label>'+
  (week.approvals||[]).slice().reverse().map(a=>'<details><summary>承認済み '+esc(a.date)+'</summary><pre class="report">'+esc(a.report)+'</pre></details>').join('')+'</details>'+
  periodReview(key,week)+'<details class="card"><summary>経営規程・SOP・内部統制</summary><form onsubmit="savePolicy(event)">'+managementField('rules','経営規程',policy.rules??'日曜は原則休息。予算変更と承認理由は週次会議に記録する。','memo')+managementField('sop','標準業務手順',policy.sop??'通知を止める → 教材を開く → 実行時間を記録する','memo')+managementField('control','内部統制・スマホ対策',policy.control??'開始前にスマホを離し、終了時に時間記録を照合する。','memo')+'<button>規程を保存</button></form></details>';
}
function saveManagementWeek(event) {
  event.preventDefault();
  const key=managementWeek||weekStart(today()),data=new FormData(event.target),approve=event.submitter?.name==='approve';
  if(approve&&!data.get('plan').trim())return alert('承認する翌週業務計画を入力してください');
  managementWrite(book=>{
    const w=book.weeks[key]??={};
    w.meetingTime=data.get('meetingTime');
    for(const [k,,type] of weeklyFields){
      if(k==='initial'&&w.initial!=null)continue;
      const value=data.get(k).trim();
      if(!value)delete w[k];else w[k]=type==='number'?Number(value):value;
    }
    if(approve)(w.approvals??=[]).push({date:new Date().toLocaleString('ja-JP'),report:weeklyReport(key,w)});
  });
}
function savePolicy(event) {
  event.preventDefault();
  const data=new FormData(event.target);
  managementWrite(b=>b.policy={...b.policy,...Object.fromEntries(data)});
}
function validateManagement(book) {
  if(book==null)return;
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
  const check=(ok)=>{if(!ok)throw Error('経営記録の形式を確認してください')};
  check(object(book));
  for(const key of ['days','weeks','policy'])if(book[key]!=null)check(object(book[key]));
  for(const [date,w] of Object.entries(book.weeks||{})){
    check(goalDateOK(date)&&object(w));
    if(w.meetingTime!=null)check(/^(?:[01]\d|2[0-2]):[0-5]\d$|^23:00$/.test(w.meetingTime));
    for(const [k,,type] of weeklyFields)if(w[k]!=null)check(type==='number'?Number.isInteger(w[k])&&w[k]>=0&&w[k]<=10080:typeof w[k]==='string');
    if(w.approvals!=null)check(Array.isArray(w.approvals)&&w.approvals.every(a=>object(a)&&typeof a.report==='string'&&typeof a.date==='string'));
  }
  for(const [date,day] of Object.entries(book.days||{}))check(goalDateOK(date)&&object(day)&&(day.mode==null||Object.hasOwn(operationSteps,day.mode)));
}
