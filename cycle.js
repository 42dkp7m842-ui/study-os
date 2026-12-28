const sections={today:'今日',week:'予定',tasks:'教材',review:'分析',more:'その他'};
const tabIcons={
 today:'M3 11l9-8 9 8 M5 10v11h5v-7h4v7h5V10',
 week:'M4 6h16v15H4z M4 10h16 M8 3v5 M16 3v5 M8 14h2 M14 14h2',
 tasks:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 review:'M3 3v18h18 M7 17v-4 M12 17V9 M17 17V5',
 more:'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'
};
const parentTab={night:'today',day:'week',calendar:'week',focus:'today',settings:'more',habits:'more',music:'more',strategy:'more'};
const positions={};
const openPanels=new Map();
function nav(){const active=parentTab[tab]||tab;$('tabs').innerHTML=Object.entries(sections).map(([id,name])=>`<button aria-current="${active===id?'page':'false'}" onclick="go('${id}')"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${tabIcons[id]}"/></svg>${name}</button>`).join('')}
function go(id){positions[tab]=window.scrollY;
 const panels=()=>Array.from(document.querySelectorAll?.('#app details')||[]);
 const panelName=d=>d.querySelector('summary')?.textContent;
 openPanels.set(tab+'/'+selected,new Set(panels().filter(d=>d.open).map(panelName)));
 if(id==='today')selected=today();tab=id;render();const opened=openPanels.get(tab+'/'+selected);if(opened)for(const d of panels())d.open=opened.has(panelName(d));scrollTo(0,positions[id]||0)}
function button(id,label){return `<button class="secondary" onclick="go('${id}')">${label}</button>`}
function elapsed(t,now=Date.now()){return Math.max(0,(t.pausedAt||now)-t.started-(t.pausedMs||0))}
function startTimer(id,subject,planStart){if(!state.timer){state.focusDraft={date:selected,taskId:id,subject,planStart,title:planSlots(selected).find(s=>s.date===selected&&s.start===planStart&&s.id===id)?.title};save()}go('focus')}
function beginFocus(){const n=Number($('duration').value);if(!state.focusDraft||state.timer||!Number.isInteger(n)||n<1||n>300)return alert('1〜300分を指定してください');mutate(()=>{state.timer={...state.focusDraft,started:Date.now(),target:n,ready:$('ready').checked,isolated:$('phone').checked};delete state.focusDraft})}
function pauseFocus(){const t=state.timer;if(!t)return;if(t.pausedAt){t.pausedMs=(t.pausedMs||0)+Date.now()-t.pausedAt;delete t.pausedAt}else{const reason=prompt('中断理由（任意）');if(reason===null)return;t.pausedAt=Date.now();(t.interruptions??=[]).push(reason)}save();render()}
function stopTimer(){const t=state.timer;if(!t)return;const ms=elapsed(t),n=Math.round(ms/MIN);if(!n&&!confirm('30秒未満のため0分で終了しますか？'))return;const old=state.logs.slice();state.timer=null;state.logs.push({id:uid(),date:t.date||today(),taskId:t.taskId,subject:t.subject,planStart:t.planStart,title:t.title,minutes:n,created:Date.now(),accuracy:null,reason:'',focus:{...t,elapsed:ms,interrupted:Date.now()-t.started-ms}});if(!save()){state.logs=old;state.timer=t}render()}
function clock(ms){const s=Math.floor(Math.max(0,ms)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function focusClock(){const t=state.timer;return t?clock(elapsed(t))+' 経過'+(t.target?' ／ 残り '+clock(t.target*MIN-elapsed(t)):''):clock((state.breakUntil||0)-Date.now())}
function focusView(){const t=state.timer;return `<h2>Focus</h2><section class="card"><h3>${esc(t?.title||state.focusDraft?.title||'集中セッション')}</h3>${t?`<strong id="focusClock">${focusClock()}</strong><p>${t.pausedAt?'一時停止中':'計測中'}</p><label>メモ<textarea onchange="state.timer.note=this.value;save()">${esc(t.note||'')}</textarea></label><div class="actions"><button onclick="pauseFocus()">${t.pausedAt?'再開':'一時停止'}</button><button onclick="stopTimer()">終了して記録</button></div>`:state.focusDraft?`<div class="actions">${[5,25,50,90].map(n=>`<button onclick="$('duration').value=${n}">${n}分</button>`).join('')}</div><label>集中時間（分）<input id="duration" type="number" value="${Math.min(50,Math.max(1,(()=>{const f=state.focusDraft,s=planSlots(f.date||selected).find(x=>x.date===(f.date||selected)&&x.start===f.planStart&&x.id===f.taskId);return s?mins(s.end)-mins(s.start):25})()))}"></label><label><input type="checkbox" id="ready">教材を準備した</label><label><input type="checkbox" id="phone">AppBlockの制限を確認し、スマホを手元から離した</label><button onclick="beginFocus()">計測開始</button>`:`${button('today','今日の教材へ')}<button onclick="mutate(()=>state.breakUntil=Date.now()+5*MIN)">5分休憩</button><strong id="focusClock">${focusClock()}</strong>`}</section>${button('music','音楽')}`}
function moreView(){return `<h2 class="exec-page-title">その他</h2><div class="card exec-menu">${[['strategy','合格戦略・受験ロードマップ'],['music','集中用BGM'],['habits','習慣・ルール'],['settings','設定・バックアップ']].map(([id,l])=>`<button class="secondary" onclick="go('${id}')">${l}<span aria-hidden="true">›</span></button>`).join('')}</div><details class="card"><summary>明日の準備</summary>${tomorrowPrep()}</details>`}
const defaults=['予定時刻に起床','スマホ使用制限','必須学習完了','筋トレ','有酸素運動','翌日の予定確認','7時間の睡眠','学習環境の準備'].map((name,i)=>({id:'h'+i,name,days:i===3?'256':i===4?'13':'0123456',type:''}));
function habitList(){return state.habits||defaults}
function editHabit(i){const h=habitList()[i],name=prompt('習慣名',h?.name||'');if(!name)return;const days=prompt('曜日（日0〜土6）',h?.days||'0123456');if(!/^[0-6]+$/.test(days||''))return;const type=prompt('日程タイプ office / remote など（全日程は空欄）',h?.type||'');if(type===null)return;mutate(()=>{state.habits=habitList().slice();state.habits[i]={id:h?.id||uid(),name,days,type}})}
function habitsView(){return `<h2>習慣・ルール</h2><section class="card">${habitList().map((h,i)=>`<p>${esc(h.name)} <button onclick="editHabit(${i})">編集</button> <button class="secondary" onclick="if(confirm('一覧から削除しますか？'))mutate(()=>state.habits=habitList().filter((_,n)=>n!==${i}))">削除</button></p>`).join('')}<button onclick="editHabit(habitList().length)">追加</button></section><label>If–Thenルール<textarea onchange="state.rules=this.value;save()">${esc(state.rules||'')}</textarea></label>`}
function habitChecks(){return `<details class="card"><summary>習慣チェック</summary>${habitList().map((h,i)=>{const sport=h.id==='h3'?'筋トレ':h.id==='h4'?'有酸素運動':null,events=sport?dayItems(selected).filter(e=>e.category===sport):[];const applicable=(!h.type||h.type===typeOf(selected))&&(sport?events.length:h.days.includes(String(dow(selected))));if(!applicable)return `<p>${esc(h.name)} · 対象外</p>`;const status=state.habitMarks?.[selected]?.[h.id]||((h.id==='h2'&&requiredDone(selected))||events.some(e=>e.status==='実施済')?'達成':'未記録');return `<label>${esc(h.name)}<select onchange="state.habitMarks??={};(state.habitMarks[selected]??={})[habitList()[${i}].id]=this.value;save()">${['未記録','達成','未達成','対象外'].map(v=>`<option ${status===v?'selected':''}>${v}</option>`).join('')}</select></label>`}).join('')}</details>`}
function dailyReview(){return `<details class="card"><summary>朝・夜のレビュー</summary>${[['first','朝 · 最初の行動'],['phone','スマホ使用時間（分）'],['fatigue','疲労度（1〜5）'],['reason','未達の理由'],['next','明日の教材・予想される障害']].map(([k,label])=>`<label>${label}<input value="${esc(state.dayNotes?.[selected]?.[k]||'')}" onchange="state.dayNotes??={};(state.dayNotes[selected]??={})['${k}']=this.value;save()"></label>`).join('')}</details>`}
function plannerSwitch(){return `<div class="exec-planner"><div class="exec-segments">${[['day','日'],['week','週'],['calendar','月']].map(([id,label])=>`<button class="secondary" aria-pressed="${tab===id}" onclick="go('${id}')">${label}</button>`).join('')}</div><button onclick="editItem(selected,null)">＋ 予定</button></div>`}
let period='week';
function reportRange(){const start=period==='day'?selected:period==='week'?weekStart(selected):selected.slice(0,period==='month'?7:4)+(period==='month'?'-01':'-01-01');const end=period==='day'?start:period==='week'?shift(start,6):period==='year'?start.slice(0,4)+'-12-31':iso(new Date(+start.slice(0,4),+start.slice(5,7),0));return {start,end,logs:state.logs.filter(l=>l.date>=start&&l.date<=end),periodReview:state.periodReviews?.[period+'/'+start]||{},aiHistory:(state.periodAI||[]).filter(e=>e.key===period+'/'+start),notes:Object.fromEntries(Object.entries(state.dayNotes||{}).filter(([d])=>d>=start&&d<=end)),experiments:state.experiments||[]}}
let insightsSection='week';
const insightsSections={week:'週次レビュー',trends:'学習の傾向',improve:'振り返り・改善'};
function insightsView(){
 const buttons=Object.entries(insightsSections).map(([key,label])=>`<button class="secondary" aria-pressed="${key===insightsSection}" onclick="insightsSection='${key}';render()">${label}</button>`).join('');
 let content;
 if(insightsSection==='week')content=reviewView();
 else{
   const r=reportRange();
   const controls=`<div class="card"><label for="insightsPeriod">期間</label><select id="insightsPeriod" onchange="period=this.value;render()">${Object.entries({day:'日',week:'週',month:'月',year:'年'}).map(([k,v])=>`<option value="${k}" ${period===k?'selected':''}>${v}</option>`).join('')}</select><p>${r.start} 〜 ${r.end}</p></div>`;
   content=controls+(insightsSection==='trends'
     ?metricsPanel()+planRates()+detailMetrics()+analysisSupplement()+allocationStats()
     :reviewPeriod()+experimentView());
 }
 return `<h2>分析</h2><div role="group" aria-label="分析の表示" class="insight-switch">${buttons}</div>${content}`;
}
function savePrepNote(date,input){
 const notes=(state.dayNotes??={}),previous=notes[date];
 notes[date]={...previous,next:input.value};
 if(!save()){
   if(previous)notes[date]=previous;else delete notes[date];
   input.value=previous?.next||'';
 }
}
function tomorrowPrep(){
 const date=shift(today(),1),type=typeOf(date),items=dayItems(date);
 const lessons=planSlots(date).filter(s=>s.date===date);
 const study=lessons.map(s=>({start:s.start,name:s.title}))
   .concat(items.filter(e=>accountingSubjects.includes(e.category))).sort((a,b)=>a.start.localeCompare(b.start));
 const sport=items.filter(e=>exercise(e.category));
 const confirmed=state.days[date]?.nightPlan;
 const reviewed=confirmed===nightPlanKey(date,items,lessons);
 return `<section class="card"><h3>明日の準備</h3><p>${date}（${names[dow(date)]}） · ${esc(winterBreak(date)?winterLabel(date):dayLabels[type]||type)}</p>
 <p><b>最初の学習</b><br>${study.length?esc(study[0].start+'　'+study[0].name):'学習予定なし'}</p>
 <p><b>運動</b><br>${sport.length?sport.map(e=>esc(e.start+'　'+e.name)).join('<br>'):'運動予定なし'}</p>
 <label>明日の教材・予想される障害<input value="${esc(state.dayNotes?.[today()]?.next||'')}" onchange="savePrepNote('${today()}',this)"></label>
 <label>明日の日程タイプ<select onchange="changeDayType(this.value,'${date}')">${dayTypeChoices(date).map(([key,label])=>`<option value="${key}" ${key===type?'selected':''}>${label}</option>`).join('')}</select></label>
 <h3>明日の予定を編集</h3>${nightRows(date,items,lessons)}
 <div class="actions"><button class="secondary" onclick="editItem('${date}')">明日に予定を追加</button>${state.agendaUndo!=null?'<button class="secondary" onclick="agendaUndo()">直前の予定編集を取消</button>':''}</div>
 <p role="status">${reviewed?'明日の計画を確認済み':confirmed?'予定が変わりました。もう一度確認してください。':'明日の計画は未確認です'}</p>
 <button ${reviewed?'disabled':''} onclick="confirmNightPlan('${date}')">明日の計画を確認した</button>
 <button class="secondary" onclick="selected='${date}';go('day')">明日の時間割を開く</button></section>`;
}
function nightRows(date,items,lessons){
 const rows=items.map((item,i)=>({start:item.start,end:item.end,title:item.name,tone:weekBlockKind(item),autoRest:item.autoRest?item:null,action:`editItem('${date}',${i})`,lessons:[]}));
 for(const slot of lessons){
   const index=items.findIndex(e=>slot.materialItem?e.id===slot.materialItem:studyCategory(e.category)&&e.start<=slot.start&&slot.end<=e.end);
   if(index>=0){if(!slot.materialItem)rows[index].lessons.push(slot);}
   else rows.push({start:slot.start,end:slot.end,title:slot.title,tone:weekBlockKind(slot),action:`editRecovery('${date}','${slot.start}','${slot.end}','${slot.subject}')`,lessons:[]});
 }
 return rows.sort((a,b)=>a.start.localeCompare(b.start)).map(r=>r.autoRest?autoRestRow(r.autoRest):`<button class="agenda-row secondary" data-tone="${r.tone}" onclick="${esc(r.action)}"><b>${esc(r.start)}–${esc(r.end)}</b>　${esc(r.title)}${r.lessons.map(s=>`<small>${esc(s.start)}　${esc(s.title)}</small>`).join('')}</button>`).join('');
}
function nightPlanKey(date,items,lessons){
 return JSON.stringify([typeOf(date),items.map(e=>[e.id,e.start,e.end,e.name,e.category,e.memo,e.fixed]),lessons.map(s=>[s.start,s.end,s.title])]);
}
function confirmNightPlan(date){
 if(date!==shift(today(),1)){render();return}
 const key=nightPlanKey(date,dayItems(date),planSlots(date).filter(s=>s.date===date));
 mutate(()=>{(state.days[date]??={}).nightPlan=key;});
}
function nightNote(date){
 const note=state.dayNotes?.[shift(date,-1)]?.next;
 return note?`<p><b>前夜のメモ</b><br>${esc(note)}</p>`:'';
}
function metricsPanel(){const r=reportRange(),subjects={},days={},delays=[],sessions=r.logs.filter(l=>l.focus);
 for(const l of r.logs){subjects[l.subject]=(subjects[l.subject]||0)+l.minutes;days[l.date]=(days[l.date]||0)+l.minutes}
 for(const l of sessions){const planned=new Date(l.date+'T'+l.planStart).getTime();if(Number.isFinite(planned))delays.push(Math.max(0,(l.focus.started-planned)/MIN))}
 const dates=[];if(period==='year')for(let d=r.start;d<=r.end;d=shift(d,1))dates.push(d);
 return `<section class="card"><h3>科目別の学習時間</h3>${Object.entries(subjects).map(([s,m])=>`<label>${esc(s)} · ${fmt(m)}<progress max="${Math.max(...Object.values(subjects),1)}" value="${m}"></progress></label>`).join('')||'学習記録なし'}<p>平均開始遅延 ${delays.length?Math.round(delays.reduce((a,b)=>a+b,0)/delays.length)+'分':'データ不足'} ／ 中断時間 ${sessions.length?Math.round(sessions.reduce((n,l)=>n+l.focus.interrupted,0)/MIN)+'分':'データ不足'}</p><div style="display:grid;grid-template-columns:repeat(26,1fr);gap:2px">${dates.map(d=>`<span title="${d} ${days[d]??'未記録'}" style="aspect-ratio:1;background:#378568;opacity:${days[d]==null?.12:Math.min(1,.4+days[d]/240)}"></span>`).join('')}</div><button onclick="navigator.clipboard.writeText(JSON.stringify(reportRange())).then(()=>alert('コピーしました'),()=>alert('コピーできませんでした'))">期間JSONをコピー</button></section>`
}
function experimentView(){return `<details class="card"><summary>改善実験</summary>${(state.experiments||[]).map((e,i)=>`<p><b>${esc(e.action)}</b> · ${esc(e.result||'実施中')} <button onclick="finishExperiment(${i})">評価</button></p>`).join('')}<button onclick="addExperiment()">改善策を追加</button></details>`}
function addExperiment(){if((state.experiments||[]).filter(e=>!e.result).length>=2)return alert('実施中は2件までです');const e={date:today()};for(const [key,label] of Object.entries({target:'改善対象',problem:'問題点',cause:'原因の仮説',action:'具体策',period:'検証期間',measure:'検証指標',before:'改善前の実績'})){const v=prompt(label);if(v===null)return;e[key]=v}if(e.action)mutate(()=>(state.experiments??=[]).push(e))}
function finishExperiment(i){const result=prompt('改善後の実績と検証結果');if(!result)return;const decision=prompt('判断：継続・修正・中止');if(!['継続','修正','中止'].includes(decision))return;const rule=decision==='継続'&&confirm('If–Thenルールに追加しますか？');mutate(()=>{const e=state.experiments[i];Object.assign(e,{result,decision});if(rule)state.rules=[state.rules,e.action].filter(Boolean).join('\n')})}
function pacePanel(){const logs=state.logs.filter(l=>l.subject==='FAR'&&l.date>=shift(today(),-27)&&l.date<=today());const pace=loggedMinutes(logs)/4,remaining=state.tasks.filter(t=>t.subject==='FAR'&&t.status!=='done').reduce((n,t)=>n+t.minutes,0);return `<section class="card"><h3>FAR 教材の進捗予測</h3>${paceDetail()}<p>残教材 ${fmt(remaining)} ／ 直近4週間の記録 ${pace?fmt(Math.round(pace))+'／週':'データ不足'}</p>${pace?`<p>同じペースでの完了見込み ${shift(today(),Math.ceil(remaining*7/pace))}</p>`:''}</section>`}
function undoRecovery(){const u=state.recoveryUndo;if(!u)return;if(JSON.stringify(state.agendaEdits)!==u.after)return alert('振替後に予定が編集されています。個別編集で調整してください');if(confirm('直前の振替を取り消しますか？'))mutate(()=>{state.agendaEdits=u.before;if(u.previousRecord)state.missedTimes[u.index]=u.previousRecord;else state.missedTimes.pop();delete state.recoveryUndo})}
function requiredDone(date){const slots=planSlots(date).filter(s=>s.date===date&&['required','material'].includes(s.kind));const results=slots.map(s=>studyProgress(date,s,s.id,state.scheduleStatus?.[lessonStatusKey(date,s)]).status==='実施済');for(const e of dayItems(date).filter(e=>accountingSubjects.includes(e.category)))results.push(studyProgress(date,e,e.category==='簿記論'?'studying-boki':'studying-zai',e.status).status==='実施済');return results.length?results.every(Boolean):null}
function phonePanel(){return '<div class="card"><a class="app-launch" href="shortcuts://run-shortcut?name=StudyOS-AppBlock">AppBlockを開く</a></div>'}
function reviewPeriod(){const key=period+'/'+reportRange().start;return `<details class="card"><summary>期間レビュー</summary>${['計画と実績','未達原因','前回の改善策の結果','次の改善策'].map((s,i)=>`<label>${s}<textarea onchange="state.periodReviews??={};(state.periodReviews['${key}']??={})[${i}]=this.value;save()">${esc(state.periodReviews?.[key]?.[i]||'')}</textarea></label>`).join('')}<label>ChatGPT分析結果<textarea id="analysisJSON"></textarea></label><button onclick="importAnalysis()">分析を保存</button>${(state.periodAI||[]).filter(e=>e.key===key).map(e=>`<details><summary>${esc(e.analysis.summary)}</summary>${Object.values(e.analysis).map(v=>`<p>${esc(v)}</p>`).join('')}<button onclick="useAnalysis('${e.id}')">改善実験へ</button></details>`).join('')}</details>`}
function importAnalysis(){try{const json=JSON.parse($('analysisJSON').value.trim().replace(/^```(?:json)?\s*|\s*```$/g,''));const analysis={};for(const k of ['summary','cause','action','measure']){if(typeof json[k]!=='string'||!json[k].trim())throw Error();analysis[k]=json[k]}mutate(()=>(state.periodAI??=[]).push({id:uid(),key:period+'/'+reportRange().start,analysis}))}catch{alert('summary・cause・action・measure を含むJSONを指定してください')}}
function useAnalysis(id){if((state.experiments||[]).filter(e=>!e.result).length>=2)return alert('実施中は2件までです');const a=state.periodAI?.find(e=>e.id===id)?.analysis;if(a)mutate(()=>(state.experiments??=[]).push({date:today(),action:a.action,measure:a.measure,cause:a.cause,before:a.summary}))}
function taskMeta(t){return `<label>教材 / 章 / 論点 / 問題範囲<input id="path-${t.id}" value="${esc(t.path||'')}"></label><label>マイルストーン<input type="date" id="mile-${t.id}" value="${esc(t.milestone||'')}"></label><label>優先度<select id="rank-${t.id}">${['普通','高','低'].map(v=>`<option ${t.priority===v?'selected':''}>${v}</option>`).join('')}</select></label>`}
function splitTask(id){const t=state.tasks.find(t=>t.id===id);const name=prompt('切り出す問題・ページ範囲');if(!name)return;const minutes=Number(prompt('元教材から移す見積時間（分）'));if(!Number.isInteger(minutes)||minutes<=0||minutes>=t.minutes)return alert('元教材の所要時間未満で入力してください');mutate(()=>{t.minutes-=minutes;state.tasks.splice(state.tasks.indexOf(t)+1,0,{...t,id:uid(),parentId:id,path:t.path||t.name,name,minutes,status:'todo',mastery:0})})}
function historyPanel(){
 const records=Object.entries(state.habitMarks||{});
 return `<section class="card"><h3>習慣の記録</h3>${habitList().map(h=>{const data=new Map(records.map(([d,marks])=>[d,marks[h.id]]));if(h.id==='h3'||h.id==='h4'){const category=h.id==='h3'?'筋トレ':'有酸素運動';for(const e of Object.values(state.agendaEdits||{}))if(!e.deleted&&!data.get(e.date)&&e.category===category&&['実施済','未実施'].includes(e.status))data.set(e.date,e.status==='実施済'?'達成':'未達成')}
 const valid=[...data].filter(([date,v])=>date<=selected&&['達成','未達成'].includes(v));
 const rates=[7,30,365].map(n=>{const sample=valid.filter(([date])=>date>=shift(selected,1-n));return sample.length?Math.round(100*sample.filter(x=>x[1]==='達成').length/sample.length)+'%':'—'});
 let streak=0;for(let i=0;i<365;i++){const d=shift(selected,-i),v=data.get(d);if(v==='対象外'||(!v&&(!h.days.includes(String(dow(d)))||(h.type&&h.type!==typeOf(d)))))continue;if(v==='達成')streak++;else if(i||v==='未達成')break}
 return `<p>${esc(h.name)}　${streak}回連続<small>　7日／30日／365日：${rates.join(' ／ ')}</small></p>`}).join('')}<small>達成・未達成の記録を分母に使用</small></section>`
}
function detailMetrics(){const r=reportRange(),groups=[{}, {}, {}],focus=r.logs.filter(l=>l.focus?.target),late=[];
 for(const l of r.logs){for(const [i,key] of [names[dow(l.date)],typeOf(l.date),l.planStart?.slice(0,2)].entries())if(key)groups[i][key]=(groups[i][key]||0)+l.minutes;
 const planned=new Date(l.date+'T'+l.planStart).getTime();if(Number.isFinite(planned)&&l.focus?.started)late.push(l.focus.started<=planned+59999)}
 const chart=(data,i)=>`<details><summary>${['曜日別','日程タイプ別','時間帯別'][i]}の学習時間</summary>${Object.entries(data).map(([k,v])=>`<label>${esc(i===1?(dayLabels[k]||k):i===2?k+'時台':k)} · ${v}分<progress value="${v}" max="${Math.max(1,...Object.values(data))}"></progress></label>`).join('')||'データ不足'}</details>`;
 const correct=r.logs.map(l=>l.accuracy).filter(Number.isFinite),avg=a=>a.length?Math.round(a.reduce((x,y)=>x+Number(y),0)/a.length*100)+'%':'データ不足';
 return `<section class="card"><h3>期間の傾向</h3>${groups.map(chart).join('')}<p>定刻開始 ${avg(late)} ／ 集中目標まで継続 ${avg(focus.map(l=>l.focus.elapsed>=l.focus.target*MIN))}</p><p>記録された正答率の平均 ${correct.length?Math.round(correct.reduce((a,b)=>a+b,0)/correct.length)+'%':'データ不足'}</p><details><summary>スマホ・疲労と同日の学習記録</summary>${Object.entries(r.notes).map(([d,v])=>{const logs=r.logs.filter(l=>l.date===d);return `<p>${esc(d)} · スマホ ${esc(v.phone??'未記録')} ／ 疲労 ${esc(v.fatigue??'未記録')} ／ 学習 ${logs.length?loggedMinutes(logs)+'分':'未記録'}</p>`}).join('')||'データ不足'}</details></section>`
}
function latePanel(slots){if(selected!==today()||state.timer)return '';const now=new Date(),clock=hh(now.getHours()*60+now.getMinutes());
 const late=slots.find(s=>s.kind!=='material'&&s.id&&s.start<clock&&studyProgress(selected,s,s.id,state.scheduleStatus?.[lessonStatusKey(selected,s)]).status==='予定');if(!late)return '';
 return `<div class="notice">開始記録のない予定　${late.start}〜${late.end} <button onclick="showRecovery('${late.start}','${late.end<clock?late.end:clock}')">復帰案を確認</button></div>`}
function showRecovery(start,end){const f=$('missStart');for(let n=f;n;n=n.parentElement)if(n.tagName==='DETAILS')n.open=true;f.value=start;$('missEnd').value=end;f.scrollIntoView({block:'center'})}
function checkBackup(data){
 Board.validate(data?.management);
 const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 if(!object(data)||!object(data.settings)||!object(data.days))throw Error('設定・日付情報が不正です');
 for(const key of ['tasks','logs','reviews','events','missedTimes','habits','experiments','periodAI'])if(data[key]!=null&&(!Array.isArray(data[key])||!data[key].every(object)))throw Error(key+' の形式を確認してください');
 for(const key of ['agendaEdits','scheduleStatus','habitMarks','dayNotes','phoneLimits','periodReviews','rolloverPlans'])if(data[key]!=null&&!object(data[key]))throw Error(key+' の形式を確認してください');
 if(data.settings.officeDays&&!Array.isArray(data.settings.officeDays))throw Error('出社曜日が不正です');
 for(const h of data.habits||[])if(typeof h.days!=='string'||typeof h.name!=='string')throw Error('習慣の形式が不正です');
 if(data.timer!=null&&(!object(data.timer)||!Number.isFinite(data.timer.started)))throw Error('タイマーの形式が不正です');
}
function analysisSupplement(){
 const r=reportRange(),weeks=[];for(let i=3;i>=0;i--){const end=shift(r.end,-7*i),start=shift(end,-6),rows=state.logs.filter(l=>l.date>=start&&l.date<=end);weeks.push(rows.length?loggedMinutes(rows):null)}
 const valid=weeks.filter(n=>n!==null);const recoveries=(state.missedTimes||[]).filter(x=>x.date>=r.start&&x.date<=r.end);
 return `<details class="card"><summary>4週間の記録・計画復帰</summary><p>${weeks.map(n=>n===null?'未記録':fmt(n)).join(' ／ ')}</p><p>4週間移動平均：${valid.length===4?fmt(Math.round(valid.reduce((a,b)=>a+b,0)/4)):'データ不足'}</p>${recoveries.map(x=>`<p>${esc(x.date)} · ${esc(x.summary||'振替記録')}</p>`).join('')||'振替記録なし'}</details>`
}

function allocationStats(){const r=reportRange(),snapshots=(state.missedTimes||[]).filter(x=>x.date>=r.start&&x.date<=r.end&&Number.isFinite(x.uncoveredAfter));const lost=snapshots.reduce((n,x)=>n+x.study,0),recovered=snapshots.reduce((n,x)=>n+Math.max(0,x.study-Math.max(0,x.uncoveredAfter-x.uncoveredBefore)),0);
 return `<section class="card"><h3>復帰案の再配分率</h3><p>${lost?Math.round(100*recovered/lost)+'%（'+recovered+'／'+lost+'分）':'振替前後を比較できる学習記録なし'}</p><small>振替確定時に週間内で割り当てられた割合</small></section>`}
function milestonePanel(){const active=state.tasks.filter(t=>t.status!=='done'&&t.milestone).sort((a,b)=>a.milestone.localeCompare(b.milestone));return `<details class="card"><summary>教材マイルストーン</summary>${active.map(t=>`<p>${esc(t.milestone)} · ${esc(t.subject)} ／ ${esc(t.path||t.name)} · ${esc(t.priority||'普通')}</p>`).join('')||'教材の編集画面から日付を設定できます。'}</details>`}
function paceDetail(){const date=today(),tasks=state.tasks.filter(t=>t.subject==='FAR'),logs=state.logs.filter(l=>l.subject==='FAR'&&l.date<=date&&!l.autoKey);
 const completed=tasks.filter(t=>t.status==='done'&&t.minutes>0).map(t=>({plan:t.minutes,actual:logs.filter(l=>l.taskId===t.id).reduce((n,l)=>n+l.minutes,0)})).filter(t=>t.actual>0);
 const ratio=completed.length?completed.reduce((n,t)=>n+t.actual,0)/completed.reduce((n,t)=>n+t.plan,0):1;
 const remaining=tasks.filter(t=>t.status!=='done').reduce((n,t)=>n+Math.max(0,t.minutes*ratio-logs.filter(l=>l.taskId===t.id).reduce((s,l)=>s+l.minutes,0)),0);
 const days=examDays(state.settings.farExam);
 return `<p>残り必要時間の推定 ${fmt(Math.round(remaining))} ／ 必要な週間ペース ${days?Math.ceil(remaining*7/days/60*10)/10+'時間':'期限を確認'}</p><small>${completed.length?'実測のある完了教材 '+completed.length+'件の実測／見積比で補正':'実測のある完了教材が不足。登録済みの見積もりを使用'}</small>`}
function capturePlan(date){
 if(date!==today())return;
 const slots=planSlots(date).filter(s=>s.date===date),oldRollover=state.rolloverPlans?.[date],rollChanged=captureRolloverPlan(date,slots);
 const byTask=slots.filter(s=>s.pickId||['required','material'].includes(s.kind)).map(s=>({id:s.id,subject:s.subject,start:s.start,end:s.end,sourceKey:s.sourceKey}));
 for(const e of dayItems(date).filter(e=>accountingSubjects.includes(e.category)))byTask.push({id:e.category==='簿記論'?'studying-boki':'studying-zai',subject:e.category,start:e.start,end:e.end,title:e.name});
 const record={type:typeOf(date),tasks:byTask};const previous=state.dailyPlans?.[date];
 if(!rollChanged&&previous&&JSON.stringify(previous.current)===JSON.stringify(record))return;
 state.dailyPlans??={};state.dailyPlans[date]={original:previous?.original||record,current:record};
 try{localStorage.setItem(KEY,JSON.stringify(state))}catch{if(previous)state.dailyPlans[date]=previous;else delete state.dailyPlans[date];if(rollChanged){if(oldRollover)state.rolloverPlans[date]=oldRollover;else delete state.rolloverPlans[date]}}
}
function planRates(){
 const r=reportRange(),groups=[{}, {}, {}];let total=0,actual=0;
 const bump=(map,k,plan,done)=>{map[k]??=[0,0];map[k][0]+=plan;map[k][1]+=done};
 for(const [date,p] of Object.entries(state.dailyPlans||{})){
 if(date<r.start||date>r.end)continue;
 for(const t of p.original.tasks){const plan=mins(t.end)-mins(t.start);
 const measured=r.logs.filter(l=>l.date===date&&l.taskId===t.id&&l.planStart===t.start).reduce((n,l)=>n+l.minutes,0);
 const done=Math.min(plan,measured);total+=plan;actual+=done;
 [names[dow(date)],p.original.type,t.start.slice(0,2)+'時台'].forEach((key,i)=>bump(groups[i],key,plan,done))}
 }
 return `<details class="card"><summary>当初の必須枠に対する達成率</summary><p>${total?Math.round(100*actual/total)+'%':'計画履歴が不足しています'}</p><small>当日の画面を開いた時点で保存した必須枠と、その枠に結び付く学習実績を比較します。</small>${groups.map((g,i)=>`<h3>${['曜日別','日程タイプ別','時間帯別'][i]}</h3>${Object.entries(g).map(([k,[p,a]])=>`<p>${esc(i===1?(dayLabels[k]||k):k)}　${Math.round(a*100/p)}%（${a}／${p}分）</p>`).join('')}`).join('')}</details>`
}
const themeOptions=[['system','端末に合わせる'],['light','ライトモード'],['dark','ダークモード']];
const systemTheme=window.matchMedia?.('(prefers-color-scheme: dark)');
function applyTheme(){
  const choice=state.settings.theme;
  const theme=['light','dark'].includes(choice)?choice:systemTheme?.matches?'dark':'light';
  document.documentElement.dataset.theme=theme;
  document.querySelector('meta[name="theme-color"]').content='#25292A';
}
function setTheme(value){
  if(themeOptions.some(([key])=>key===value))mutate(()=>state.settings.theme=value);
}
systemTheme?.addEventListener('change',applyTheme);
