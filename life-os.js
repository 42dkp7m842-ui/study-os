(() => {
 const subjects={FAR:'2027年4月',REG:'2027年5月末〜6月上旬',簿記論:'2027年8月',財務諸表論:'2027年8月',TCP:'2027年10月',AUD:'2027年11月',予備期間:'2027年12月前半'};
 const key='life-os-roadmap-v1', state=read('study-os-local-v1'), logs=(state?.logs||[]).filter(x=>x.subject==='FAR'&&x.date<=today), tasks=(state?.tasks||[]).filter(x=>x.subject==='FAR');
 const start=new Date(today+'T12:00');start.setDate(start.getDate()-(start.getDay()+6)%7);
 const monday=day(start), sum=rows=>rows.reduce((n,x)=>n+(Number(x.minutes)||0),0);
 function accuracy(rows){const scores=rows.map(x=>x.accuracy).filter(Number.isFinite);return scores.length?Math.round(scores.reduce((n,v)=>n+v,0)/scores.length)+'%（'+scores.length+'件の平均）':'未取得'}
 const remaining=tasks.filter(x=>x.status!=='done');
 let agenda;try{agenda=JSON.parse(sessionStorage.getItem('study-os-today-summary'))}catch{}
 const live=agenda?.date===today, lessons=live?agenda.lessons:[], schedule=live?agenda.schedule:[];
 put('schedule',live?schedule.map(x=>x.join('　')).join('\n')||'予定なし':'未取得。Study OSのホームからLIFE OSを開いてください。');
 put('priority',live?(lessons.map(x=>x.join('　')).join('\n')||'今日は予定された学習枠がありません。'):'今日の教材はStudy OSの予定で確認できます。');
 function report(){
 const exam=state?.settings?.farExam, days=Math.ceil((new Date(exam+'T12:00')-new Date(today+'T12:00'))/86400000);
 const weekLogs=logs.filter(x=>x.date>=monday);
 const target=Number($('hours').value),hours=sum(weekLogs)/60;
 const actualByTask=new Map();
 for(const log of logs)actualByTask.set(log.taskId,(actualByTask.get(log.taskId)||0)+log.minutes);
 const measured=tasks.filter(t=>t.status==='done'&&t.minutes>0&&actualByTask.has(t.id));
 const factor=measured.length?measured.reduce((n,t)=>n+actualByTask.get(t.id),0)/sum(measured):null;
 const adjusted=remaining.reduce((n,t)=>n+Math.max(0,t.minutes*(factor??1)-(actualByTask.get(t.id)||0)),0);
 const byMaterial=new Map();
 for(const t of tasks){const group=t.path||t.source||t.kind||'未分類',count=byMaterial.get(group)||[0,0];count[0]+=Number(t.status==='done');count[1]++;byMaterial.set(group,count)}
 const revisited=tasks.filter(t=>new Set(logs.filter(l=>l.taskId===t.id&&Number.isFinite(l.accuracy)).map(l=>l.date)).size>=2);
 const retained=revisited.filter(t=>logs.filter(l=>l.taskId===t.id&&Number.isFinite(l.accuracy)).sort((a,b)=>b.date.localeCompare(a.date))[0].accuracy>=80);
 const mock=logs.filter(x=>/模試/.test(x.title||''));
 const due=remaining.filter(x=>x.status==='review').sort((a,b)=>(a.mastery||0)-(b.mastery||0));
 put('readiness',state?['登録教材　完了 '+(tasks.length-remaining.length)+' / '+tasks.length,'記録済み正答率　'+accuracy(logs),'再テストで80%以上　'+(revisited.length?retained.length+' / '+revisited.length+'論点':'別日の再テスト記録は未取得'),'模試の正答率　'+accuracy(mock),...[...byMaterial].map(([name,[done,total]])=>name+'　'+done+' / '+total),'要復習　'+due.length+'件'+(due.length?'\n重点教材　'+due.slice(0,3).map(x=>x.name).join('、'):''),'未完了教材の予定量　'+(sum(remaining)/60).toFixed(1)+'時間',factor===null?'実績補正は完了教材の所要時間を記録後に表示':'実績補正後の残り '+(adjusted/60).toFixed(1)+'時間（完了教材 '+measured.length+'件の実績比）',days>0?'試験まで週平均 '+(adjusted/60*7/days).toFixed(1)+'時間が目安':'試験までの必要量は未算出',target>0&&target<=80?'今週の目標まで '+Math.max(0,target-hours).toFixed(1)+'時間。予定変更はStudy OSの再調整で反映できます。':'週目標を確認してください。'].join('\n'):'学習記録未取得');
 put('period',state?[['今週',weekLogs],['今月',logs.filter(x=>x.date.startsWith(today.slice(0,7)))]].map(([name,rows])=>name+'　'+(sum(rows)/60).toFixed(1)+'時間 ／ 正答率 '+accuracy(rows)).join('\n'):'未取得');
 }
 $('refresh').addEventListener('click',report);report();
 for(const [subject,windowLabel] of Object.entries(subjects)){
 const label=document.createElement('label');label.textContent=subject+'　'+windowLabel+'　';
 if(subject==='FAR'){label.append(state?.settings?.farExam||'未設定','（Study OSの設定から変更）')}else{
 const input=document.createElement('input');input.type='date';input.value=read(key)?.[subject]||'';
 input.onchange=()=>{const config=read(key)||{};config[subject]=input.value;localStorage.setItem(key,JSON.stringify(config))};label.append(input)}
 $('dates').append(label);
 }
 $('inspect').click();
 const summaryKey='life-os-imported-summaries-v1';
 function summaries(){put('imported',Object.values(read(summaryKey)||{}).map(x=>x.app+'　'+x.date+'時点\n'+x.lines.join('\n')).join('\n\n')||'未取得')}
 $('summary-file').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;if(f.size>30000)throw Error();const x=JSON.parse(await f.text());
 if(x.format!=='life-os-summary-v1'||!['英語3アプリ','Money Plan Lab','財表理論','Knowledge Lab'].includes(x.app)||!/^\d{4}-\d{2}-\d{2}$/.test(x.date)||!Array.isArray(x.lines)||x.lines.length>50||!x.lines.every(v=>typeof v==='string'&&v.length<=300))throw Error();
 localStorage.setItem(summaryKey,JSON.stringify({...read(summaryKey),[x.app]:{app:x.app,date:x.date,lines:x.lines}}));summaries()}catch{put('imported','集計JSONを読み込めませんでした。')}};
 summaries();
})();
