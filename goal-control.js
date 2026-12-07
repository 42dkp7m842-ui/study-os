'use strict';
// Goal control: uses existing Study OS state and study logs. No remote storage.
function goalDateOK(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00Z'))&&new Date(v+'T00:00Z').toISOString().slice(0,10)===v}

function goalDelta(d,now){return goalDateOK(d)&&goalDateOK(now)?Math.round((Date.parse(d+'T00:00Z')-Date.parse(now+'T00:00Z'))/86400000):null}

function goalCalculate(g,logs,now,start){
 const days=goalDelta(g.date,now), clean=logs.filter(l=>l&&goalDateOK(l.date)&&l.date<=now&&Number.isFinite(l.minutes)&&l.minutes>=0), own=clean.filter(l=>g.aggregate?g.aggregate.includes(l.subject):l.subject===g.subject),sum=a=>a.reduce((n,l)=>n+l.minutes,0);
 const weeks=Array.from({length:4},(_,i)=>{const a=shift(start,-28+i*7),b=shift(a,6),all=clean.filter(l=>l.date>=a&&l.date<=b);return {start:a,minutes:all.length?sum(all.filter(l=>g.aggregate?g.aggregate.includes(l.subject):l.subject===g.subject)):null}});
 const measured=weeks.filter(w=>w.minutes!==null), average=measured.length?measured.reduce((n,w)=>n+w.minutes,0)/measured.length:null;
 const baseline=goalDateOK(g.base)&&g.base<=now&&g.hours!==''&&g.hours!=null&&Number.isFinite(+g.hours)&&+g.hours>=0;
 const since=baseline?sum(own.filter(l=>l.date>=g.base)):null, remaining=baseline?Math.max(0,+g.hours*60-since):g.reference??null;
 const need=remaining!==null&&days>0?remaining*7/days:null, projected=average!==null&&days>0?average*days/7:null;
 const accuracy=own.filter(l=>l.date>=shift(now,-27)&&Number.isFinite(l.accuracy)&&l.accuracy>=0&&l.accuracy<=100);
 let status=g.done?'達成':days===null?'日付未設定':days<0?'期限超過':!g.subject?'期限管理':remaining===null?'必要量未設定':remaining===0?'時間目標達成':days===0?'本日期限':measured.length<2?'実績不足':projected<remaining?'不足見込み':'時間上は到達圏';
 return {days,weeks,measured:measured.length,average,remaining,need,projected,since,week:sum(own.filter(l=>l.date>=start)),total:sum(own),status,accuracy:accuracy.length?Math.round(accuracy.reduce((n,l)=>n+l.accuracy,0)/accuracy.length):null,accuracyN:accuracy.length,baseline};
}

function goalConfig(){const c=state.goalControl;return c&&typeof c==='object'&&!Array.isArray(c)?c:{}}

function goalList(){
 const cfg=goalConfig(), items=cfg.items&&typeof cfg.items==='object'?cfg.items:{};
 const labels=[['FAR','FAR','FAR'],['REG','REG','REG'],['簿記論','簿記論','簿記論'],['財務諸表論','財務諸表論','財務諸表論'],['TCP','TCP','TCP'],['AUD','AUD','AUD'],['国徴','国税徴収法（受験）','国徴'],['taxPass','国税徴収法合格発表',null],['gradExam','大学院受験',null],['uscpa','USCPA 全科目合格',null],['tax','税理士登録',null],['toeic','TOEIC 800', 'TOEIC'],['grad','大学院入学',null],['launch','独立',null]];
 return labels.concat(Object.entries(items).filter(([id,v])=>/^custom-[\w-]+$/.test(id)&&v&&typeof v==='object'&&typeof v.label==='string').map(([id,v])=>[id,v.label,v.study?'goal:'+id:null])).map(([id,label,subject])=>{const v=items[id]&&typeof items[id]==='object'?items[id]:{},date=id==='FAR'?state.settings.farExam:examWindows.some(([s])=>s===id)?state.settings.examDates?.[id]||'':v.date||'';return {id,label,subject,aggregate:id==='uscpa'?['FAR','REG','TCP','AUD']:id==='tax'?['簿記論','財務諸表論','国徴']:null,date,hours:v.hours,base:v.base,done:v.done===true,reference:id==='FAR'&&Number(state.settings.farNeed)>0?Number(state.settings.farNeed)*60:null}});
}

function goalMinutes(n){return n===null||!Number.isFinite(n)?'未設定':fmt(Math.max(0,Math.round(n)))}

function goalMetric(l,v){return '<div class="metric"><small>'+esc(l)+'</small><strong style="font-size:1.08rem;overflow-wrap:anywhere">'+esc(v)+'</strong></div>'}

function goalWrite(fn){mutate(()=>{const c=state.goalControl=goalConfig();if(!c.items||typeof c.items!=='object'||Array.isArray(c.items))c.items={};fn(c)})}

function goalSave(id){
 const g=goalList().find(x=>x.id===id),el=document.getElementById('goal-'+id);if(!g||!el)return;
 const date=el.querySelector('[data-date]').value,h=el.querySelector('[data-hours]')?.value??'',base=el.querySelector('[data-base]')?.value??'',done=el.querySelector('[data-done]').checked;
 if((date&&!goalDateOK(date))||(id==='FAR'&&!date)||h!==''&&(!Number.isFinite(+h)||+h<0||+h>20000||!goalDateOK(base)||base>today()))return alert('日付・残り時間・基準日を確認してください。');
 if(id==='FAR'&&date!==g.date&&!confirm('FAR受験日を変更すると既存の学習計画にも影響します。保存しますか？'))return;
 goalWrite(c=>{c.items[id]={...c.items[id],date,hours:h===''?'':+h,base:h===''?'':base,done};if(id==='FAR')state.settings.farExam=date;else if(examWindows.some(([s])=>s===id)){state.settings.examDates??={};state.settings.examDates[id]=date}});const current=document.getElementById('goal-'+id);if(current)current.open=true;
}

function goalAdd(){const title=prompt('新しい目標名');if(!title?.trim())return;const study=confirm('学習時間で進捗を測る目標ですか？（いいえ：期限だけ管理）');goalWrite(c=>{c.items['custom-'+uid()]={label:title.trim().slice(0,80),study}})}

function goalBudget(){const x=document.getElementById('goalBudget').value;if(x!==''&&(!Number.isFinite(+x)||+x<0||+x>100))return alert('0〜100時間で入力してください');goalWrite(c=>c.budget=x===''?'':+x)}

function goalDashboard(){
 const now=today(),start=weekStart(now),goals=goalList(),calcs=goals.map(g=>({g,m:goalCalculate(g,state.logs,now,start)}));
 const budget=goalConfig().budget, b=budget!==''&&budget!=null&&Number.isFinite(+budget)?+budget*60:null;
 const active=calcs.filter(({g,m})=>g.subject&&!g.done&&m.days>0&&m.remaining!==null).sort((a,b)=>a.m.days-b.m.days);
 let demand=0,maxNeed=0,critical='';for(const {g,m} of active){demand+=m.remaining;const n=demand*7/m.days;if(n>maxNeed){maxNeed=n;critical=g.label}}
 const unknown=calcs.filter(({g,m})=>g.subject&&!g.done&&(m.days===null||m.days>=0&&m.remaining===null)).length;
 return '<section class="card goal-panel"><div class="row"><div><small class="goal-kicker">GOAL CONTROL / REALITY CHECK</small><h2>目標・受験日・達成見込み</h2></div><button class="secondary" onclick="goalAdd()">＋ 目標</button></div><p class="muted">実績は学習ログを使い、毎回の保存後に再計算。未設定は推測しません。学習時間の見込みであり合格確率ではありません。</p>'+
 '<label>全科目に使える週間時間（時間）<input id="goalBudget" type="number" min="0" max="100" step="0.5" value="'+esc(budget??'')+'" placeholder="例：26"></label><button class="secondary" onclick="goalBudget()">時間予算を保存</button>'+
 '<div class="grid">'+goalMetric('期限別の最大必要ペース',active.length?goalMinutes(maxNeed)+'/週':'算定対象なし')+goalMetric('週間予算',b===null?'未設定':goalMinutes(b)+'/週')+'</div><p>'+esc(active.length?'基準となる期限：'+critical+'。'+(b===null?'週間予算を設定してください。':maxNeed>b?'登録済み残量だけでも予算不足。優先順位・期限を見直してください。':'登録済み残量は時間予算内（配分・習熟度は別途確認）。'):'日付と必要量を設定してください。')+'</p><small>各期限までに必要な残量の累計を比較（科目を重複計上しない）。日付または必要量未設定の学習目標 '+unknown+'件。休息・仕事・試験順序は別途確認。</small></section>'+
 goalTaxDependency(goals)+calcs.map(({g,m})=>'<details class="card goal-record" id="goal-'+esc(g.id)+'"><summary><span>'+esc(g.label)+'</span><span class="goal-status">'+esc(g.done?'達成':m.days===null?'日付未設定':m.days<0?'超過 '+(-m.days)+'日':m.days===0?'本日':'あと '+m.days+'日')+'</span></summary><p class="muted">'+esc(m.status)+'</p>'+
 (g.subject?'<div class="grid">'+goalMetric('今週の記録',goalMinutes(m.week))+goalMetric('直近4終了週の平均',m.average===null?'未記録':goalMinutes(m.average))+goalMetric('残り必要時間',goalMinutes(m.remaining))+goalMetric('必要週間ペース',goalMinutes(m.need))+goalMetric('期限までの予測',goalMinutes(m.projected))+goalMetric('不足・余裕の見込み',m.measured<2||m.projected===null||m.remaining===null?'判定保留':(m.projected>=m.remaining?'余裕 ':'不足 ')+goalMinutes(Math.abs(m.projected-m.remaining)))+goalMetric('直近28日正答率',m.accuracy===null?'未記録':m.accuracy+'%（'+m.accuracyN+'件）')+'</div>'+(m.need!==null&&m.measured>=2&&m.average<m.need?'<p class="notice">必要な追加ペース：週 '+goalMinutes(m.need-m.average)+'。学習配分・学習方法・期限を見直してください。</p>':'')+'<p>終了週：'+m.weeks.map(w=>esc(w.start.slice(5)+' '+(w.minutes===null?'未記録':goalMinutes(w.minutes)))).join(' ／ ')+'</p><small>記録のある週 '+m.measured+'/4。別科目のみ記録された週の本目標は記録0分。2週未満は判定保留。未入力は実際の学習0を意味しません。'+(m.baseline?' 基準日以降の記録 '+goalMinutes(m.since)+' を差し引き済み。':g.reference!=null?' FAR設定値は参考残量です。基準日と残量を保存すると自動差し引きになります。':'')+'</small>':g.aggregate?'<div class="grid">'+goalMetric('関連科目の累計記録',goalMinutes(m.total))+goalMetric('関連科目の4週平均',m.average===null?'未記録':goalMinutes(m.average))+'</div><small>関連科目の参考集計。登録・免除等の条件や合格を保証しません。全科目の時間予算には二重計上しません。</small>':'')+
 '<label>目標日<input data-date type="date" value="'+esc(g.date||'')+'"></label>'+
 (g.subject?'<div class="grid"><div><label>基準日時点の残り時間（h）<input data-hours type="number" min="0" max="20000" step="0.5" value="'+esc(g.hours??'')+'" placeholder="未設定"></label></div><div><label>集計開始日（当日含む）<input data-base type="date" max="'+now+'" value="'+esc(g.base||now)+'"></label></div></div><small>基準日以降の全学習記録を残量から減算します。今日すでに学習した分を除いた残量なら翌日以降に設定するか、今日の学習分を残量に加えてください。</small>':'')+
 '<label><input data-done type="checkbox" '+(g.done?'checked':'')+'> 達成済み（本人確認）</label><button onclick="goalSave(\''+esc(g.id)+'\')">保存</button></details>').join('')+
 '<section class="card"><h3>運用方法</h3><p>受験日の設定 → 残時間を見積もる → 学習時間と正答率を記録 → 週次で計画を修正。試験までの時間が足りない場合は、睡眠を削るより優先順位・学習方法・受験時期を見直します。</p></section>';
}

function goalToday(){
 if(selected!==today())return '';
 const goals=goalList().filter(g=>!g.done&&goalDateOK(g.date)).map(g=>({g,m:goalCalculate(g,state.logs,today(),weekStart(today()))})).sort((a,b)=>a.m.days-b.m.days).slice(0,3);
 const day=state.goalControl?.days?.[selected]||{},mode=['normal','minimum','recovery'].includes(day.mode)?day.mode:'normal';
 let ref={};try{ref=JSON.parse(localStorage.getItem('career-focus-v1.reference')||'{}')||{}}catch{}
 const advice={'スマホ':'AppBlockを有効にしてスマホを手元から離す。','疲労・体調':'休養を優先し、復帰予定を確認する。','残業・仕事':'15分から再開し、必要なら振替を行う。','計画過多':'翌週の必須枠と実績を見直す。','予定外の用事':'空き時間を登録し、振替を確認する。','教材が難しい':'最小の1問を解き、誤答を復習する。','その他':'次の具体的な一手を決める。'};
 return '<section class="card goal-panel"><div class="row"><div><small class="goal-kicker">STRATEGIC FOCUS</small><h3>'+esc(ref.focus90?.title||ref.qualification||'目標までのカウントダウン')+'</h3></div><button class="secondary" onclick="go(\'strategy\')">全目標 ↗</button></div>'+
 (goals.length?'<div class="goal-counts">'+goals.map(({g,m})=>'<div><small>'+esc(g.label)+'</small><strong>'+esc(m.days<0?'超過 '+(-m.days):m.days===0?'本日':m.days+'日')+'</strong></div>').join('')+'</div>':'<p class="muted">目標日を設定すると残り日数が表示されます。</p>')+
 '<details><summary>実行モード・If–Then</summary><div class="goal-modes">'+[['normal','通常'],['minimum','最低限'],['recovery','休養・復帰']].map(([k,l])=>'<button class="secondary" aria-pressed="'+(mode===k)+'" onclick="goalDay(\'mode\',\''+k+'\')">'+l+'</button>').join('')+'</div><p>'+({normal:'通常の計画を実行。',minimum:'まず1問または15分。',recovery:'睡眠・体調を優先し、復帰日を決める。'}[mode])+'</p>'+
 (mode==='minimum'?'<button onclick="goalFocus()">15分の集中準備</button>':mode==='recovery'?'<button class="secondary" onclick="go(\'week\')">予定・復帰を確認</button>':'')+
 '<label>今日の主な障害<select onchange="goalDay(\'cause\',this.value)"><option value="">未記録</option>'+Object.keys(advice).map(c=>'<option '+(day.cause===c?'selected':'')+'>'+c+'</option>').join('')+'</select></label><p>'+esc(advice[day.cause]||'始めるのが面倒なら、まず教材を開く。')+'</p><a href="shortcuts://run-shortcut?name=StudyOS-AppBlock">AppBlockを開く ↗</a><label>次の具体的な一手<input maxlength="300" value="'+esc(day.next||'')+'" onchange="goalDay(\'next\',this.value)" placeholder="例：明日20時にMCQを1問"></label><small>モード選択で既存の予定や必須目標を勝手に変更しません。</small></details></section>';
}

function goalDay(k,v){if(!['mode','cause','next'].includes(k))return;goalWrite(c=>{if(!c.days||typeof c.days!=='object'||Array.isArray(c.days))c.days={};c.days[selected]={...c.days[selected],[k]:String(v).slice(0,300)}});const panel=document.querySelector('.goal-panel details');if(panel)panel.open=true}

function goalFocus(){if(state.timer)return go('focus');const s=planSlots(selected).filter(s=>s.date===selected&&s.id&&['予定','一部実施'].includes(studyProgress(selected,s,s.id,state.scheduleStatus?.[lessonStatusKey(selected,s)]).status)&&(s.repeat||state.tasks.find(t=>t.id===s.id)?.status!=='done')).sort((a,b)=>a.start.localeCompare(b.start))[0];if(!s)return alert('開始できる予定内教材がありません。手動記録または教材一覧を確認してください。');startTimer(s.id,s.subject,s.start);if($('duration'))$('duration').value=15}

function goalLogOptions(){return goalList().filter(g=>g.subject).map(g=>({id:'goal-log-'+g.id,subject:g.subject,name:g.label+'｜科目別の追加学習記録'}))}

function goalAnalysis(){
 const end=shift(weekStart(today()),-1),start=shift(end,-27),rows=state.logs.filter(l=>l.date>=start&&l.date<=end),days=Object.entries(goalConfig().days||{}).filter(([d])=>d>=start&&d<=end),causes={};
 for(const [,x] of days)if(x?.cause)causes[x.cause]=(causes[x.cause]||0)+1;
 const ranked=Object.entries(causes).sort((a,b)=>b[1]-a[1]),count=ranked.reduce((n,x)=>n+x[1],0), focus=rows.filter(l=>l.focus?.started&&/^\d\d:\d\d$/.test(l.planStart||'')), ontime=focus.filter(l=>l.focus.started<=Date.parse(l.date+'T'+l.planStart)+60000).length;
 let plan=0,done=0;const seen=new Set();for(const [date,p] of Object.entries(state.dailyPlans||{})){if(date<start||date>end||!Array.isArray(p?.original?.tasks))continue;for(const t of p.original.tasks){const key=[date,t.id,t.start].join('|');if(seen.has(key)||!t.start||!t.end)continue;seen.add(key);const n=mins(t.end)-mins(t.start);if(n<=0||!Number.isFinite(n))continue;plan+=n;done+=Math.min(n,rows.filter(l=>l.date===date&&l.taskId===t.id&&l.planStart===t.start).reduce((sum,l)=>sum+(Number.isFinite(l.minutes)?Math.max(0,l.minutes):0),0))}}
 const scores=rows.filter(l=>Number.isFinite(l.accuracy)&&l.accuracy>=0&&l.accuracy<=100), avg=scores.length?Math.round(scores.reduce((n,l)=>n+l.accuracy,0)/scores.length)+'%（'+scores.length+'件）':'未記録';
 const sleep=Object.entries(state.habitMarks||{}).filter(([date])=>date>=start&&date<=end).map(([,x])=>x.h6).filter(v=>['達成','未達成'].includes(v)), recovery=days.filter(([,x])=>['minimum','recovery'].includes(x?.mode)), resumed=recovery.filter(([date])=>rows.some(l=>l.date===shift(date,1)&&l.minutes>0)).length;
 const kinds={};for(const l of rows){const k=state.tasks.find(t=>t.id===l.taskId)?.kind||'未分類';kinds[k]=(kinds[k]||0)+(Number.isFinite(l.minutes)?Math.max(0,l.minutes):0)}
 const pct=(n,d)=>d?Math.round(n/d*100)+'%':'未記録';
 return '<section class="card goal-panel"><small class="goal-kicker">EXECUTION REVIEW</small><h3>4週間の実行力・阻害要因</h3><p class="muted">'+start+' 〜 '+end+' · 記録のある項目だけ集計</p><div class="grid">'+goalMetric('当初の必須枠達成率',pct(done,plan))+goalMetric('定時開始（タイマー）',pct(ontime,focus.length))+goalMetric('記録正答率',avg)+goalMetric('7時間睡眠の達成',pct(sleep.filter(v=>v==='達成').length,sleep.length))+goalMetric('翌日学習再開（最低限・休養）',pct(resumed,recovery.length))+goalMetric('障害記録日数',String(count)+'日')+'</div>'+
 '<details><summary>主な阻害要因・教材別の時間</summary>'+ (ranked.length?ranked.map(([k,n])=>'<p>'+esc(k)+'：'+n+'日（'+pct(n,count)+'）</p>').join('')+'<p>今週は「'+esc(ranked[0][0])+'」への対策を1つ試してください。</p>':'<p>今日の実行モードから障害を記録できます。</p>')+Object.entries(kinds).map(([k,n])=>'<p>'+esc(k)+'：'+goalMinutes(n)+'</p>').join('')+'<small>翌日の記録がない場合は再開未確認。正答率は問題数ではなく記録単位の平均です。</small></details><div class="actions">'+button('strategy','目標の見込みを確認')+button('more','明日の準備')+'</div></section>';
}

function goalTaxDependency(goals){const pass=goals.find(g=>g.id==='taxPass'),exam=goals.find(g=>g.id==='gradExam'),both=goalDateOK(pass?.date)&&goalDateOK(exam?.date),ordered=both&&pass.date<exam.date;return '<section class="card goal-panel"><small class="goal-kicker">TAX LAW / DEPENDENCY</small><h3>国税徴収法合格 → 大学院受験</h3><p>'+esc(!both?'合格発表日と大学院受験日を登録してください。':!ordered?'日程衝突：合格発表日を大学院受験日より前に設定してください。':pass.done?'合格確認済み（実際の合格日はCAREER OSで確認）':'日程順序は適合。大学院受験前に合格を確認してください。')+'</p><small>仮案：2028年8月受験、11〜12月合格発表、2029年初頭の大学院受験。正式日程は未確定です。受験日の設定は既存の時間割を自動変更しません。</small></section>'}
