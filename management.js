// Management data travels inside the existing Study OS backup and sync envelope.
const operationSteps = {
  '休養':'残りは次の学習日へ',
  '通常稼働':'時間割の最初の未完了業務を開く',
  '縮小稼働':'最優先の教材を1つ選んで25分取り組む',
  '最低稼働':'教材を開き、個別問題を1問解く',
  '復旧モード':'未達の原因を記録し、最初の5分を予定に入れる'
};
function managementField(key,label,value,type='text',attrs='') {
  return '<label>'+label+(type==='memo'?'<textarea name="'+key+'" rows="2" maxlength="4000">'+esc(value)+'</textarea>':'<input type="'+type+'" name="'+key+'" value="'+esc(value)+'" '+(type==='number'?'min="0" max="10080" step="1"':'maxlength="400"')+' '+attrs+'>')+'</label>';
}
const weeklyFields=[
  ['goal','経営目標'],['kpi','成果KPI（指標名・目標値）'],['result','KPI実績'],['lead','先行指標（指標名・目標値）'],['leadResult','先行指標の実績'],
  ['initial','当初時間予算（分）','number'],['revised','修正時間予算（分）','number'],['remaining','今週残りの実行見込み（分）','number'],
  ['issue','経営課題'],['cause','差異の根本原因'],['measure','改善施策・担当・期限'],['decision','意思決定・判断理由'],['plan','翌週業務計画','memo'],['minutes','議事録・レビュー結果','memo']
];
const supplement=weeklyFields.filter(([k])=>['kpi','result','lead','leadResult','remaining','issue','cause','measure','decision'].includes(k));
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
