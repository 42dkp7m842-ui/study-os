// Use the same completed logs, plan snapshots and date helpers as Study OS.
const HabitEngine=globalThis.HabitEngineUI=(()=>{
 const reasons=[
  ['phone','スマホ','机に着いたら、iPhoneを離れた場所に置いて最初の1問を開く。'],
  ['time','残業・急用','予定がずれたら「今日の予定を立て直す」で空き時間を確認する。'],
  ['fatigue','疲労','疲れを感じたら休憩し、必要なら休養に切り替える。'],
  ['load','計画過多','予定が収まらなければ、最優先の教材を一つ残して予備枠を使う。'],
  ['hard','理解不足','解き方が浮かばなければ例題を確認し、閉じて類題を解く。'],
  ['hesitate','着手の迷い','前夜に日報を開いたら、翌日の最初の問題を一つ決める。'],
  ['other','その他','日報の理由を読み返し、次に同じことが起きたときの行動を決める。']
 ];
 const outcomes=['未評価','続ける','変える','終了'];
 const week=w=>state.management?.weeks?.[w]?.weeklyReport||{};
 const rate=(n,d)=>d?Math.round(100*n/d)+'%':'—';
 const key=(d,id,t)=>JSON.stringify([d,id,t]);
 const avg=values=>values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length)+'%':'—';
 function metrics(w){
  const now=today(),end=shift(w,6),clock=Study.now();
  const logs=state.logs.filter(l=>l.date<=now&&l.minutes>0);
  const minutes=new Map(),active=new Set(),grades=[[],[]];
  let isolation=0,sessions=0;
  for(const l of logs){
   active.add(l.date);
   const k=key(l.date,l.taskId,l.planStart);
   minutes.set(k,(minutes.get(k)||0)+Number(l.minutes));
   if(l.date<w||l.date>end)continue;
   if(l.focus){sessions++;if(l.focus.isolated)isolation++}
   if(Number.isFinite(l.accuracy))grades[rolloverReviewKey(l.title)||/復習/.test(l.title||'')?1:0].push(l.accuracy);
  }
  const timer=state.timer,live=timer&&timer.date===now?key(now,timer.taskId,timer.planStart):null;
  const counts={},days=weekDays(w).map(d=>{
   let total=0,start=0,done=0;
   const reason=state.dayNotes?.[d]?.dailyReport?.barrier;
   if(d<=now&&reasons.some(([id])=>id===reason))counts[reason]=(counts[reason]||0)+1;
   const slots=state.dailyPlans?.[d]?.original?.tasks;
   if(d<=now&&Array.isArray(slots))for(const r of slots){
    if(!r?.id||typeof r.start!=='string'||typeof r.end!=='string'||!(mins(r.end)>mins(r.start)))continue;
    const k=key(d,r.id,r.start),n=minutes.get(k)||0;
    if(d===now&&mins(r.end)>clock&&!(n||k===live))continue;
    total++;
    if(n||k===live)start++;
    if(n>=mins(r.end)-mins(r.start))done++;
   }
   return {d,total,start,done};
  });
  const sum=f=>days.reduce((n,x)=>n+x[f],0);
  const total=sum('total'),start=sum('start'),done=sum('done');
  const causes=reasons.filter(([id])=>counts[id]).map(([id,label,tip])=>({label,tip,n:counts[id]})).sort((a,b)=>b.n-a.n);
  // Calendar days from the first missed study day to the next positive log.
  const gaps=[];
  let awaiting='',first='';
  const occasions=new Set(active);
  for(const [d,plan] of Object.entries(state.dailyPlans||{})){
   if(d>=now||d>end||!goalDateOK(d))continue;
   const tasks=plan?.original?.tasks;
   if(Array.isArray(tasks)&&tasks.some(r=>r?.id&&typeof r.start==='string'&&typeof r.end==='string'&&mins(r.end)>mins(r.start)))occasions.add(d);
  }
  for(const d of [...occasions].sort()){
   if(active.has(d)){
    if(first&&first>=w)gaps.push(Math.round((Date.parse(d)-Date.parse(first))/86400000));
    first='';
   }else if(!first)first=d;
  }
  if(first&&first>=w)awaiting=first;
  const recovery=gaps.length?(gaps.reduce((a,b)=>a+b,0)/gaps.length).toFixed(1).replace(/\.0$/,'')+'日':'—';
  return {days,total,start,done,rate:rate(start,total),complete:rate(done,total),recovery,awaiting,causes,
   accuracy:grades.map(avg),isolation,sessions,grades};
 }
 function summary(w){
  const m=metrics(w);
  return `当初の学習枠　着手 ${m.rate}（${m.start}/${m.total}）・予定分完了 ${m.complete}（${m.done}/${m.total}）・平均復帰 ${m.recovery}${m.awaiting?'／再開待ちあり':''}\n日報の障害　${m.causes.map(c=>c.label+' '+c.n+'日').join('、')||'記録なし'}\n正答率　復習 ${m.accuracy[1]} ／ その他 ${m.accuracy[0]}`;
 }
 function panel(w,m=metrics(w)){
  const prev=metrics(shift(w,-7));
  const delta=m.total&&prev.total?Math.round(100*(m.start/m.total-prev.start/prev.total)):null;
  const badge=delta==null?'前週比較なし':`前週比 ${delta>0?'+':''}${delta} pt`;
  const tip=m.causes[0]?.tip||(!m.total?'学習枠の計測や時間割の実績がここに反映されます。':m.start<m.total?'日報で、着手を妨げた原因を一つ選びましょう。':m.done<m.start?'一部実施の教材は「未完了」で残りを確認しましょう。':'次の学習では、答えを閉じて理由を説明してみましょう。');
  return `<div class="he">
    <div class="he-head"><strong>学習の振り返り</strong><small>${badge}</small></div>
    <div class="he-kpis">${[['着手率',m.rate,m.total?m.start+' / '+m.total+'枠':'対象なし'],['予定分完了',m.complete,m.total?m.done+' / '+m.total+'枠':'対象なし'],['平均復帰',m.recovery,m.awaiting?'再開待ちあり':'暦日']].map(([l,v,s])=>`<div><small>${l}</small><b>${v}</b><small>${s}</small></div>`).join('')}</div>
    <div class="he-days">${m.days.map((r,i)=>`<div class="${r.d===today()?'he-current':''}"><small>${'月火水木金土日'[i]}</small><span><i style="width:${r.total?100*r.start/r.total:0}%"></i></span><small>${r.total?r.start+'/'+r.total:'—'}</small></div>`).join('')}</div>
    <small>曜日別の着手数 ／ 対象の当初枠</small>
    ${m.causes.length?`<h4>学習を妨げた原因</h4>${m.causes.map(c=>`<div class="he-cause">${c.label}<span><i style="width:${c.n/7*100}%"></i></span>${c.n}日</div>`).join('')}`:''}
    <p class="he-tip">${tip}</p>
    <details><summary>学習の質と集計方法</summary>
    <p>平均正答率　復習 ${m.accuracy[1]}（${m.grades[1].length}件）／ その他 ${m.accuracy[0]}（${m.grades[0].length}件）</p>
    <p>スマホを離した集中記録　${m.isolation} / ${m.sessions}回</p>
    <small>正答率は手動記録などの入力済みの値を1記録ずつ平均。タイトルに「復習」を含む記録を分けます。スマホは計測開始時の自己申告です。</small>
    <p>当初の学習枠のうち、終了時刻を過ぎた枠と着手済みの枠を集計。同じ日・開始時刻・教材の実績が1分以上、または当日計測中なら着手。予定分数以上で完了です。</p>
    <small>当初予定の保存がない日は対象外。振替後の別枠は当初枠に含めません。「—」は対象なし。平均復帰はこの週に始まった学習実績ゼロの予定日から次の学習記録までの暦日数。連続した中断は1回とし、当日・再開待ちは平均から除きます。</small></details>
   </div>`;
 }
 function cue(next){
  const d=today(),prior=state.dayNotes?.[shift(d,-1)]?.next;
  const step=state.logs.some(l=>l.date===d&&l.minutes>0)?'':prior;
  const action=week(shift(weekStart(d),-7)).improve;
  const rule=String(state.rules||'').trim().split('\n')[0];
  const text=step||action||rule||(next?.repeat?'解答を閉じて、前回の解き方を思い出す。':'スマホを離し、最初の設問か講義を開く。');
  return `<p class="he-cue">${step?'前夜の一歩':action?'今週の改善':rule?'行動ルール':'始め方'}　${esc(text)}</p>`;
 }
 function home(){
  const w=weekStart(today()),m=metrics(w);
  return `<details class="he-home"><summary>今週の習慣 <span>着手 ${m.total?m.start+' / '+m.total+'枠':'集計前'}</span></summary>${panel(w,m)}
    <div class="actions"><button class="secondary" onclick="HabitEngine.open()">習慣・ルール</button><button class="secondary" onclick="Nightly.open(today())">日報で原因を記録</button><button class="secondary" onclick="Board.open()">週報で改善</button></div></details>`;
 }
 function night(d,n){
  const value=n.nightDraft?.barrier??n.dailyReport?.barrier;
  return `<label>学習を妨げた主な原因（任意）<select name="barrier"><option value="">なし・未記録</option>${reasons.map(([id,label])=>`<option value="${id}" ${value===id?'selected':''}>${label}</option>`).join('')}</select></label>`;
 }
 function weekly(w){
  const m=metrics(w),saved=week(w),prior=week(shift(w,-7)).improve;
  return `${panel(w,m)}
   ${prior?`<p>前週に決めた改善　${esc(prior)}</p><label>試した結果<select name="heResult">${outcomes.map(v=>`<option ${saved.outcome===v?'selected':''}>${v}</option>`).join('')}</select></label>`:''}
   <label>今週は自然に学習を始められた？<select name="heEase">${['未評価','声かけが必要','時々自然に開始','ほぼ自然に開始'].map(v=>`<option ${saved.ease===v?'selected':''}>${v}</option>`).join('')}</select></label>
   <label>来週試す改善を一つ<input name="heStep" maxlength="240" placeholder="どんなときに、何をする？" value="${esc(saved.improve)}"></label>
   ${m.causes.length?`<button class="secondary" type="button" onclick="HabitEngine.suggest(this,'${w}')">改善案を入力</button>`:''}`;
 }
 function suggest(btn,w){
  const field=btn.form.elements.heStep,tip=metrics(w).causes[0]?.tip;
  if(tip&&(!field.value.trim()||confirm('入力中の改善案を置き換えますか？'))){field.value=tip;field.focus()}
 }
 function archive(entry){
  return [entry?.habitSummary,entry?.ease?"着手の実感　"+entry.ease:"",entry?.outcome?'前週の改善結果　'+entry.outcome:'',entry?.improve?'来週試す改善　'+entry.improve:''].filter(Boolean).join('\n');
 }
 function record(w,v){
  return {habitSummary:summary(w),ease:v.heEase||"未評価",improve:String(v.heStep||'').trim(),outcome:v.heResult||''};
 }
 function open(){positions.habits=0;go('habits')}


 const sources={
 "1": [
  "Wood, W., & Rünger, D. (2016). Psychology of Habit. Annual Review of Psychology.",
  "https://doi.org/10.1146/annurev-psych-122414-033417"
 ],
 "2": [
  "Lally, P., van Jaarsveld, C., Potts, H., & Wardle, J. (2010). How are habits formed? European Journal of Social Psychology.",
  "https://doi.org/10.1002/ejsp.674"
 ],
 "3": [
  "Time to Form a Habit: A Systematic Review and Meta-Analysis of Health Behaviour Habit Formation and Its Determinants (2024). Healthcare.",
  "https://doi.org/10.3390/healthcare12232488"
 ],
 "4": [
  "Phillips, L. A., & Gardner, B. (2016). Habitual exercise instigation (vs. execution) predicts healthy adults' exercise frequency. Health Psychology.",
  "https://pubmed.ncbi.nlm.nih.gov/26148187/"
 ],
 "5": [
  "Gollwitzer, P. M., & Sheeran, P. (2006). Implementation Intentions and Goal Achievement: A Meta-analysis of Effects and Processes.",
  "https://doi.org/10.1016/S0065-2601(06)38002-1"
 ],
 "6": [
  "Sheeran, P., Listrom, O., & Gollwitzer, P. M. (2025). The when and how of planning: Meta-analysis of the scope and components of implementation intentions in 642 tests.",
  "https://doi.org/10.1080/10463283.2024.2334563"
 ],
 "7": [
  "West, R., & Michie, S. (2025). COM-B Model.",
  "https://doi.org/10.1002/9781118410868.wbehibs1140"
 ],
 "8": [
  "Duckworth, A. L., Gendler, T. S., & Gross, J. J. (2016). Situational Strategies for Self-Control.",
  "https://doi.org/10.1177/1745691615623247"
 ],
 "9": [
  "Verplanken, B., & Wood, W. (2006). Interventions to Break and Create Consumer Habits.",
  "https://doi.org/10.1509/jppm.25.1.90"
 ],
 "10": [
  "Wang, G., Wang, Y., & Gai, X. (2021). A Meta-Analysis of the Effects of Mental Contrasting With Implementation Intentions on Goal Attainment.",
  "https://doi.org/10.3389/fpsyg.2021.565202"
 ],
 "11": [
  "Howard, J. L. et al. (2021). Student Motivation and Associated Outcomes: A Meta-Analysis From Self-Determination Theory.",
  "https://doi.org/10.1177/1745691620966789"
 ],
 "12": [
  "Steel, P. (2007). The nature of procrastination: a meta-analytic and theoretical review of quintessential self-regulatory failure.",
  "https://doi.org/10.1037/0033-2909.133.1.65"
 ],
 "13": [
  "van Eerde, W., & Klingsieck, K. B. (2018). Overcoming procrastination? A meta-analysis of intervention studies.",
  "https://doi.org/10.1016/j.edurev.2018.09.002"
 ],
 "14": [
  "Chen, Q., Yan, Z., Moeyaert, M., & Bangert-Drowns, R. (2025). Mobile multitasking in learning: A meta-analysis of effects of mobilephone distraction on young adults' immediate recall.",
  "https://doi.org/10.1016/j.chb.2024.108432"
 ],
 "15": [
  "Castelo, N. et al. (2025). Blocking mobile internet on smartphones improves sustained attention, mental health, and subjective well-being.",
  "https://doi.org/10.1093/pnasnexus/pgaf017"
 ],
 "16": [
  "Rubinstein, J. S., Meyer, D. E., & Evans, J. E. (2001). Executive control of cognitive processes in task switching.",
  "https://pubmed.ncbi.nlm.nih.gov/11518143/"
 ],
 "17": [
  "Milkman, K. L. (研究プロジェクト). An Evaluation of Temptation Bundling. NBER.",
  "https://www.nber.org/roybal/6418-evaluation-temptation-bundling"
 ],
 "18": [
  "Dunlosky, J. et al. (2013). Improving Students' Learning With Effective Learning Techniques.",
  "https://doi.org/10.1177/1529100612453266"
 ],
 "19": [
  "Yang, C. et al. (2021). Testing (quizzing) boosts classroom learning: A systematic and meta-analytic review.",
  "https://pubmed.ncbi.nlm.nih.gov/33683913/"
 ],
 "20": [
  "Cepeda, N. J. et al. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis.",
  "https://doi.org/10.1037/0033-2909.132.3.354"
 ],
 "21": [
  "Brunmair, M., & Richter, T. (2019). Similarity matters: A meta-analysis of interleaved learning and its moderators.",
  "https://doi.org/10.1037/bul0000209"
 ],
 "22": [
  "A Meta-analysis of the Worked Examples Effect on Mathematics Performance (2023).",
  "https://www.danamillercotto.com/uploads/4/7/7/2/47725475/barbieri_et_al__2023__we_meta-analysis.pdf"
 ],
 "23": [
  "Wisniewski, B., Zierer, K., & Hattie, J. (2020). The Power of Feedback Revisited: A Meta-Analysis of Educational Feedback Research.",
  "https://doi.org/10.3389/fpsyg.2019.03087"
 ],
 "24": [
  "Albulescu, P. et al. (2022). Give me a break! A systematic review and meta-analysis on the efficacy of micro-breaks for increasing well-being and performance.",
  "https://doi.org/10.1371/journal.pone.0272460"
 ],
 "25": [
  "Rasch, B., & Born, J. (2013). About sleep's role in memory.",
  "https://doi.org/10.1152/physrev.00032.2012"
 ],
 "26": [
  "Locke, E. A., & Latham, G. P. (2006). New Directions in Goal-Setting Theory.",
  "https://www.nj.gov/highereducation/documents/pdf/internship_grant_program/NewAdvancesinGoalSettingTheory-LockeLatham2006.pdf"
 ],
 "27": [
  "Aeon, B., Faber, A., & Panaccio, A. (2021). Does time management work? A meta-analysis.",
  "https://doi.org/10.1371/journal.pone.0245066"
 ],
 "28": [
  "Buehler, R., Griffin, D., & Ross, M. (1994). Exploring the Planning Fallacy.",
  "https://web.mit.edu/curhan/www/docs/Articles/biases/67_J_Personality_and_Social_Psychology_366%2C_1994.pdf"
 ],
 "29": [
  "Harkin, B. et al. (2016). Does monitoring goal progress promote goal attainment? A meta-analysis of the experimental evidence.",
  "https://doi.org/10.1037/bul0000025"
 ],
 "30": [
  "Self-regulated learning training programs enhance university students' academic performance, self-regulated learning strategies, and motivation: A meta-analysis (2021).",
  "https://www.sciencedirect.com/science/article/pii/S0361476X21000357"
 ],
 "31": [
  "On or Off Track: How (Broken) Streaks Affect Consumer Decisions (2023).",
  "https://doi.org/10.1093/jcr/ucac029"
 ],
 "32": [
  "Breines, J. G., & Chen, S. (2012). Self-compassion increases self-improvement motivation.",
  "https://doi.org/10.1177/0146167212445599"
 ]
};
 function library(){
  const guides=[
   ['勉強を始められない','同じ状況で同じ初動を繰り返すと、始めるための判断が減ります。出社日と在宅日で合図が違っても構いません。','直前の用事が終わったら、前夜に決めた教材の1問目を開く。',[1,2,4]],
   ['予定だけで終わる','いつ、どこで、何をするかを決め、実行場面を一度思い描きます。起きそうな障害にも予備の行動を用意します。','「残業で遅れたら、立て直しで短縮案を確認する」とルールに書く。',[5,6,10]],
   ['スマホが気になる','通知やメッセージへの切り替えで学習中の注意が分散します。触りたくなる前に環境を変えます。','緊急連絡を確保してスマホを離す。休憩では立って水を飲み、再開する問題を決める。',[8,14,16]],
   ['計画がいつも遅れる','課題の難しさ、使える時間、意欲を分けて確認します。理想の所要時間と過去の実績が違えば、次週の見積もりを修正します。','計画過多なら直近の出社日に実際に進めた量を確認し、空き時間を残す。',[7,12,28]],
   ['読んだのに思い出せない','解答を閉じて取り出し、答え合わせをして、日を分けて再度試します。','FARなら選択肢を見る前に処理の根拠を言う。財表なら定義と要件を白紙に書く。',[18,19,20]],
   ['解き方を選べない','初学時は正しい例題を追い、慣れたら似た論点を混ぜて判断を練習します。','社債の割引発行とプレミアム発行を混ぜ、利息と帳簿価額の増減を説明する。',[21,22]],
   ['同じ問題で間違える','知識、適用条件、計算、英語、時間不足を区別し、誤りに合った再練習をします。','推測で正解した問題も、根拠を説明してから別の類題を解く。',[23,30]],
   ['疲れて進まない','短い休憩は疲労の軽減に役立ちます。集中時間には個人差があり、睡眠も記憶の保持に関わります。','集中枠を短くし、必要なら休養を選ぶ。未完了は次に使える枠で調整する。',[24,25]],
   ['数日空いてしまった','習慣形成の期間には個人差があります。健康行動の研究で示された日数を勉強の締切にはできません。','次の学習枠で1問から再開。連続記録が切れた原因を一つだけ日報に残す。',[2,3,31,32]],
   ['改善が続かない','自分にとって学ぶ意味を明らかにし、進捗を記録して週ごとに見直します。','週報で一つ対策を決め、来週は着手率と実感を確認して続けるか選ぶ。',[11,26,27,29]]
  ];
  const all=Object.values(sources).map(([title,url])=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${esc(title)} ↗</a>`).join('');
  return `<section class="card he he-library"><h3>習慣と学習のヒント</h3>${guides.map(([title,why,act,refs])=>`<details><summary>${title}</summary><p>${why}</p><p class="he-tip">${act}</p><small>参考研究（オンライン）</small>${refs.map(n=>`<a href="${sources[n][1]}" target="_blank" rel="noopener noreferrer">${esc(sources[n][0])} ↗</a>`).join('')}</details>`).join('')}<details><summary>参考文献一覧（32件）</summary>${all}</details></section>`;
 }
 function overview(){
  const w=weekStart(today());
  const history=Object.keys(state.management?.weeks||{}).filter(k=>goalDateOK(k)&&week(k).improve).sort().reverse();
  const trend=[-21,-14,-7,0].map(n=>{
   const date=shift(w,n),m=metrics(date);
   return `<div class="he-cause">${date.slice(5).replace('-','/')}〜<span><i style="width:${m.total?m.rate:'0%'}"></i></span>${m.rate}</div>${week(date).ease&&week(date).ease!=='未評価'?' <small>着手の実感　'+esc(week(date).ease)+'</small>':''}`;
  });
  const due=[...studyProgressMap(today()).values()].filter(x=>x.next&&x.next.due<=today()).length;
  return `<h2>習慣・ルール</h2><section class="card he"><small class="exec-kicker">HABIT ENGINE</small>${panel(w)}
    <h4>着手の安定度 ・ 4週間</h4>${trend.join('')}
    <small>週ごとの着手率。今週は途中経過です。自然に始められたかは週報で振り返ります。</small>
    <p>FAR・国徴の期限到来済み復習　${due}件</p>
    <div class="actions"><button onclick="Board.open()">週報を開く</button><button class="secondary" onclick="go('today');Recovery.manage()">未完了を確認</button></div>
    <details><summary>改善の履歴 ・ ${history.length}件</summary>${history.map(d=>`<p><small>${d} に始まる週の提案 → 翌週の評価　${esc(week(shift(d,7)).outcome||'未評価')}</small><br>${esc(week(d).improve)}</p>`).join('')||'<p>週報で「来週試す改善」を保存するとここに残ります。</p>'}</details>
   </section>
   <form class="card he" onsubmit="event.preventDefault();HabitEngine.saveRule(this)">
    <label>行動ルール（If–Then）<textarea name="rules" rows="3" placeholder="もし〇〇なら、△△する">${esc(state.rules)}</textarea></label>
    <small>今日の教材と集中前に先頭の1行を表示。前夜の一歩、今週の改善があればそちらを優先します。</small>
    <div class="actions"><button>ルールを保存</button><button type="button" class="secondary" onclick="HabitEngine.example(this.form)">記入例を追加</button></div>
    <small role="status"></small></form>${library()}<h3>登録した習慣</h3>`;
 }
 function saveRule(f){
  const old=state.rules;
  state.rules=f.elements.rules.value;
  if(!save()){state.rules=old;return}
  f.querySelector('[role=status]').textContent='保存しました';
 }
 function example(f){
  const el=f.elements.rules;
  el.value=[el.value.trim(),reasons[0][2]].filter(Boolean).join('\n');
  el.focus();
 }
 return {causeLabel:id=>reasons.find(r=>r[0]===id)?.[1]||"",metrics,home,open,night,weekly,archive,record,overview,suggest,cue,example,saveRule,summary};
})();
