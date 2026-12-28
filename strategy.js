// Study OS only: exam dates and progress. Never reads other apps' storage.
const examWindows=[['FAR','2027年4月'],['REG','2027年6月'],['TCP','2027年7月'],['簿記論','2027年8月'],['財務諸表論','2027年8月'],['AUD','2027年11月'],['予備期間','2027年12月前半']];
function validStrategyDate(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00'))}
function migrateStrategy(data){
 if(!data.settings.examDates||typeof data.settings.examDates!=='object'||Array.isArray(data.settings.examDates)){
  let old={};try{old=JSON.parse(localStorage.getItem('life-os-roadmap-v1')||'{}')||{}}catch{}
  data.settings.examDates=Object.fromEntries(examWindows.slice(1).filter(([name])=>validStrategyDate(old[name])).map(([name])=>[name,old[name]]));
 }
 if(!data.settings.tcpJuly2027Migrated){
  const d=data.settings.examDates.TCP;
  const july=validStrategyDate(d)&&d.startsWith('2027-07')?d:'2027-07-31';
  data.settings.examDates.TCP=july;
  if(data.goalControl?.items?.TCP)data.goalControl.items.TCP.date=july;
  data.settings.tcpJuly2027Migrated=true;
 }
 if(!data.settings.hybridMarch2027Migrated){
  data.settings.examDates.REG='2027-06-27';
  data.settings.examDates.TCP='2027-07-25';
  for(const id of ['REG','TCP'])if(data.goalControl?.items?.[id])data.goalControl.items[id].date=data.settings.examDates[id];
  data.settings.hybridMarch2027Migrated=true;
 }
 return data;
}
function saveStrategyDates(){
 const dates={};for(let i=0;i<examWindows.length;i++){const value=$('strategyDate'+i).value;if(i===0&&!validStrategyDate(value))return alert('FAR受験日を入力してください');if(value&&!validStrategyDate(value))return alert('日付を確認してください');dates[examWindows[i][0]]=value}
 mutate(()=>{state.settings.farExam=dates.FAR;delete dates.FAR;state.settings.examDates=dates});
}
function strategyView(){
 const date=today(),tasks=Study.materials(date).filter(t=>t.subject==='FAR'),logs=state.logs.filter(l=>l.subject==='FAR'&&l.date<=date),week=logs.filter(l=>l.date>=weekStart(date)),month=logs.filter(l=>l.date.startsWith(date.slice(0,7)));
 const sum=rows=>rows.reduce((n,l)=>n+(Number.isFinite(l.minutes)?Math.max(0,l.minutes):0),0);
 const scores=rows=>rows.map(l=>l.accuracy).filter(n=>Number.isFinite(n)&&n>=0&&n<=100);
 const accuracy=rows=>{const s=scores(rows);return s.length?Math.round(s.reduce((n,v)=>n+v,0)/s.length)+'%（'+s.length+'件）':'未記録'};
 const steps=studyProgressMap(date);
 const done=tasks.filter(t=>t.status==='done'),reviews=tasks.filter(t=>hasStudyCycle(t)?steps.get(t.id)?.next:t.status==='review');
 const due=reviews.filter(t=>{const d=hasStudyCycle(t)?steps.get(t.id)?.next?.due:t.due;return d&&d<=date});
 const groups=new Map();for(const t of tasks){const k=t.path||t.source||t.kind||'未分類',v=groups.get(k)||[0,0];v[0]+=Number(t.status==='done');v[1]++;groups.set(k,v)}
 const tested=tasks.map(t=>logs.filter(l=>l.taskId===t.id&&Number.isFinite(l.accuracy)).sort((a,b)=>b.date.localeCompare(a.date)||(b.created||0)-(a.created||0))).filter(a=>new Set(a.map(l=>l.date)).size>=2);
 const target=planTargets(date).FAR, days=examDays(state.settings.farExam);
 return `<h2>合格戦略</h2><p class="muted">Study OSの学習記録のみで管理。合格確率ではなく、実績と残量の目安です。</p><section class="card"><h3>今週のFAR</h3>${progressRow('学習時間',sum(week),target)}<div class="grid"><div class="metric"><small>目標まで</small><strong>${fmt(Math.max(0,target-sum(week)))}</strong></div><div class="metric"><small>受験まで</small><strong>${days}日</strong></div></div><p>登録教材 ${done.length} / ${tasks.length} 完了</p>${paceDetail()}<div class="actions">${button('today','今日の行動')}${button('week','予定・復帰調整')}${button('tasks','教材を確認')}</div></section>
 <section class="card"><h3>受験ロードマップ</h3>${examWindows.map(([name,window],i)=>`<label for="strategyDate${i}">${esc(name)} · ${esc(window)}</label><input type="date" id="strategyDate${i}" value="${esc(i===0?state.settings.farExam:state.settings.examDates?.[name]||'')}">`).join('')}<div class="actions"><button onclick="saveStrategyDates()">受験日を保存</button></div><p class="fine">FARの日付は既存の学習計画と連動します。REGは6月27日、TCPは7月25日を仮受験日として設定。他科目は目標日として管理します。</p></section>${roadmap()}
 <section class="card"><h3>合格準備度</h3><div class="grid"><div class="metric"><small>記録済み正答率</small><strong>${accuracy(logs)}</strong></div><div class="metric"><small>模試正答率</small><strong>${accuracy(logs.filter(l=>/模試/.test(l.title||'')))}</strong></div><div class="metric"><small>別日再テストで80%以上</small><strong>${tested.length?tested.filter(a=>a[0].accuracy>=80).length+' / '+tested.length:'未記録'}</strong></div><div class="metric"><small>要復習 / 期限到来</small><strong>${reviews.length} / ${due.length}</strong></div></div><p>${reviews.length?'重点教材：'+reviews.slice().sort((a,b)=>(a.mastery||0)-(b.mastery||0)).slice(0,3).map(t=>esc(t.name)).join('、'):'要復習教材なし'}</p><details><summary>教材別の進捗</summary>${[...groups].map(([name,[n,total]])=>`<p>${esc(name)}：${n} / ${total}</p>`).join('')||'登録教材なし'}</details></section>
 <section class="card"><h3>週次・月次実績</h3><p>今週：${fmt(sum(week))} ／ 正答率 ${accuracy(week)}</p><p>今月：${fmt(sum(month))} ／ 正答率 ${accuracy(month)}</p>${button('review','詳細分析・レビュー')}</section>`;
}
