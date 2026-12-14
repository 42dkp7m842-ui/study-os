
// v65 — AI material import and opt-in subject planning. No API, no source file storage.
const AI_MATERIAL_SCHEMA='study-os-materials-v1';
const AI_MATERIAL_LIMIT=400;
const AI_STATUS={todo:'未着手',active:'進行中',review:'復習待ち',done:'完了'};
function aiText(v,label,max,required=false){
 if(v===undefined||v===null)v='';
 if(typeof v!=='string'||v.length>max||(required&&!v.trim()))throw Error(label+'を確認してください（最大'+max+'文字）');
 return v.trim();
}
function aiNumber(v,label,min,max,optional=false,integer=true){
 if(optional&&(v===null||v===undefined||v===''))return null;
 if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||integer&&!Number.isInteger(v))throw Error(label+'の数値が不正です');
 return v;
}
function aiNorm(s){return String(s??'').normalize('NFKC').toLowerCase().replace(/[\s　｜|・:：‐‑–—\-_]+/g,'')}
function aiKey(t){return [materialKey(t.subject),t.kind,aiNorm(t.name)].join('|')}
function aiDecode(text,subject,existing){
 if(typeof text!=='string'||text.length>1000000)throw Error('JSONは100万文字以内に分けてください');
 const cleaned=text.trim().replace(/^\uFEFF/,'').replace(/^\x60\x60\x60(?:json)?\s*([\s\S]*?)\s*\x60\x60\x60$/i,'$1');
 let v;try{v=JSON.parse(cleaned)}catch{throw Error('JSONとして読み取れません。ChatGPTの回答をJSONだけコピーしてください。')}
 if(!v||v.schema!==AI_MATERIAL_SCHEMA||materialKey(v.subject)!==subject||!Array.isArray(v.materials)||!v.materials.length||v.materials.length>AI_MATERIAL_LIMIT)throw Error('スキーマ・選択科目・登録件数（1〜400件）を確認してください');
 const known=new Set(existing.map(aiKey)),batch=new Set(),rows=[],issues=[];
 for(let i=0;i<v.materials.length;i++){
  try{
   const x=v.materials[i];if(!x||typeof x!=='object'||Array.isArray(x))throw Error('教材オブジェクトが必要です');
   if(x.subject!=null&&materialKey(x.subject)!==subject)throw Error('異なる科目は登録できません');
   const name=aiText(x.name,'教材名',200,true),kind=x.kind;
   if(!Object.hasOwn(materialKinds,kind))throw Error('教材種別が不正です');
   const rawStatus=x.status??'todo';if(!Object.hasOwn(AI_STATUS,rawStatus))throw Error('実施状況が不正です');
   const status=kind==='lecture'&&rawStatus==='review'?'done':rawStatus;
   const raw=aiNumber(x.lectureMinutes,'元の講義時間',1,6000,true),speed=aiNumber(x.playbackSpeed,'再生速度',.5,3,true,false),problems=aiNumber(x.problemCount,'問題数',1,100000,true);
   if((raw!==null||speed!==null)&&kind!=='lecture')throw Error('講義時間・再生速度は講義だけに設定してください');
   if(speed!==null&&raw===null)throw Error('再生速度には元の講義時間が必要です');
   const minutes=raw!==null?Math.ceil(raw/(speed??1)):aiNumber(x.minutes,'見積時間',1,12000);
   const row={subject,kind,name,minutes,status,mastery:0,due:'',source:aiText(x.source,'出典',300)||'AI教材登録',path:aiText(x.path,'章・範囲',180),milestone:x.milestone&&/^\d{4}-\d{2}-\d{2}$/.test(x.milestone)?aiText(x.milestone,'マイルストーン日',10):'',priority:'普通',materialImport:{version:1,estimated:x.estimated!==false,problemCount:problems,lectureMinutes:raw,playbackSpeed:raw===null?null:speed??1}};
   const key=aiKey(row),duplicate=known.has(key)?'登録済み':batch.has(key)?'今回の重複':'';
   batch.add(key);rows.push({row,duplicate,index:i});
  }catch(e){issues.push((i+1)+'件目：'+e.message)}
 }
 if(issues.length)throw Error(issues.slice(0,8).join('\n')+(issues.length>8?'\nほか'+(issues.length-8)+'件':''));
 return rows;
}
function aiPrompt(subject){
 const title=materialTitle(subject),group=materialGroupOf(subject),speed=subject==='FAR'?2:1;
 return [
 '添付した目次・講義一覧・問題集などから、MANAGEMENT & CO.の教材一括登録用JSONを作成してください。',
 '資格：'+group+'、科目：'+title+'（subjectは必ず '+subject+'）。',
 '資料に記載されている教材名・講義回数・章・問題番号を正確に抽出し、講義ごとまたは無理なく分割できる演習単位で1件ずつ登録してください。読めない箇所や資料にない問題数・名称は捏造しないでください。',
 '時間は分単位。講義は元の時間と希望再生速度を指定（既定の例 '+speed+'倍、本人の指示を優先）。元の時間不明なら見積minutesを入力。演習時間は問題数と難易度で推定し、推定ならestimated:true。問題数不明はnull。実際の学習済み状況は私が明示した場合のみ反映し、それ以外はtodo。講義は視聴済みならdone、復習待ちreviewにはしない。演習の復習は従来どおり。正答率や学習履歴は作らないでください。',
 'kindは '+Object.keys(materialKinds).join(', ')+' のいずれか、statusはtodo/active/review/done。milestoneはYYYY-MM-DDまたは空文字。最大400件。教材本文やPDF画像は出力せず、管理用メタデータだけ。既存教材を削除・置換しないでください。',
 'JSONコードブロック1個だけ返してください。形式例（内容は架空例なので資料に置き換える）：',
 JSON.stringify({schema:AI_MATERIAL_SCHEMA,subject,materials:[{name:'第1回 講義',kind:'lecture',path:'第1章',source:'教材名・版・ページ',minutes:75,lectureMinutes:150,playbackSpeed:speed,problemCount:null,estimated:true,status:'todo',milestone:''}]},null,2)
 ].join('\n');
}
function materialDialog(title,subtitle){
 const d=document.createElement('dialog');d.className='agenda-dialog material-ai-dialog';
 d.innerHTML='<div class="material-ai-head"><div><small class="exec-kicker">MATERIALS / '+esc(subtitle)+'</small><h2>'+esc(title)+'</h2></div><button type="button" class="secondary" data-close>× 閉じる</button></div><div data-body></div>';
 const close=()=>{if(d.open)d.close();d.remove()};
 d.querySelector('[data-close]').onclick=close;d.addEventListener('cancel',e=>{e.preventDefault();close()});
 document.body.append(d);d.showModal();return {d,close,body:d.querySelector('[data-body]')};
}
async function aiCopy(field,status){
 try{await navigator.clipboard.writeText(field.value);status.textContent='コピーしました。ChatGPTへ貼り付けてください。'}
 catch{field.focus();field.select();status.textContent='選択した指示文を手動でコピーしてください。'}
}
function openMaterialAI(){
 const subject=materialSubject,{d,body,close}=materialDialog('AI教材一括登録',materialTitle(subject));
 body.innerHTML='<p class="fine">目次・PDF・写真はChatGPTへ添付し、このアプリには教材情報だけを登録します。外部API・追加料金なし。</p><div class="material-ai-step"><b>01　指示文をコピー</b><textarea data-prompt rows="4" readonly></textarea><div class="actions"><button type="button" data-copy>指示文をコピー</button><a class="secondary material-ai-link" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPTを開く ↗</a></div><p data-copy-status role="status" class="fine"></p></div><div class="material-ai-step"><b>02　生成JSONを貼り付け</b><textarea data-json rows="6" placeholder="ChatGPTが作成したJSONを貼り付け"></textarea><label class="fine">またはJSONファイルを選択<input data-file type="file" accept=".json,application/json,text/plain"></label><button type="button" data-preview>登録内容を確認</button></div><div data-result aria-live="polite"></div>';
 const q=s=>body.querySelector(s),input=q('[data-json]'),result=q('[data-result]');q('[data-prompt]').value=aiPrompt(subject);
 q('[data-copy]').onclick=()=>aiCopy(q('[data-prompt]'),q('[data-copy-status]'));
 input.oninput=()=>{result.replaceChildren()};
 q('[data-file]').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{if(f.size>1000000)throw Error('ファイルが大きすぎます');input.value=await f.text();result.replaceChildren()}catch(err){result.textContent=err.message}finally{e.target.value=''}};
 q('[data-preview]').onclick=()=>{
  try{
   const rows=aiDecode(input.value,subject,state.tasks),fresh=rows.filter(x=>!x.duplicate),total=fresh.reduce((n,x)=>n+x.row.minutes,0);
   result.innerHTML='<div class="material-ai-step"><b>03　登録前プレビュー</b><div class="exec-metrics"><div><small>新規</small><strong>'+fresh.length+'件</strong></div><div><small>重複除外</small><strong>'+(rows.length-fresh.length)+'件</strong></div><div><small>見積合計</small><strong>'+esc(fmt(total))+'</strong></div></div><p class="fine">完了済みの教材も表示します。既存教材・ID・進捗・履歴は上書きしません。見積時間と進捗を確認してください。</p><div class="material-ai-preview">'+rows.map(x=>'<div class="material-ai-row"><div><b>'+esc(x.row.name)+'</b><small>'+esc(materialKinds[x.row.kind])+' · '+esc(AI_STATUS[x.row.status])+(x.row.materialImport.problemCount?' · '+x.row.materialImport.problemCount+'問':'')+(x.row.materialImport.estimated?' · 推定':'')+'</small></div>'+(x.duplicate?'<span class="tag">'+esc(x.duplicate)+'</span>':'<label class="material-ai-minutes"><input aria-label="'+esc(x.row.name)+'の見積時間（分）" data-minutes="'+x.index+'" type="number" min="1" max="12000" step="1" value="'+x.row.minutes+'">分</label>')+'</div>').join('')+'</div><button type="button" data-commit '+(fresh.length?'':'disabled')+'>新規 '+fresh.length+'件を登録</button><p data-error class="fine" role="status"></p></div>';
   result.querySelector('[data-commit]').onclick=()=>{
    try{
     const checked=aiDecode(input.value,subject,state.tasks).filter(x=>!x.duplicate);
     if(checked.length!==fresh.length||checked.some((x,i)=>x.index!==fresh[i].index||aiKey(x.row)!==aiKey(fresh[i].row)))throw Error('教材が更新されました。プレビューをやり直してください');
     for(const x of checked){const el=result.querySelector('[data-minutes="'+x.index+'"]'),n=Number(el.value);aiNumber(n,'見積時間',1,12000);if(n!==x.row.minutes){x.row.minutes=n;x.row.materialImport.estimated=true}}
     if(!checked.length)return;
     if(!confirm(subject+'の新規教材 '+checked.length+'件を追加しますか？ 既存データは変更しません。'))return;
     const previous=state.tasks;state.tasks=previous.concat(checked.map(({row})=>({...row,id:uid(),due:row.status==='review'?shift(today(),3):''})));
     if(!save()){state.tasks=previous;weekCache.clear();throw Error('登録に失敗しました。既存教材を保持しました。')}
     materialStatus='all';materialKind='all';taskQuery='';close();render();alert(checked.length+'件を登録しました。学習計画は教材画面の「計画を作成」から確認・承認できます。');
    }catch(e){result.querySelector('[data-error]').textContent=e.message}
   };
  }catch(e){result.textContent=e.message;result.className='material-ai-error'}
 };
}
function materialApprovedSlots(date){
 const days=weekDays(date);
 return Object.values(state.agendaEdits||{}).filter(e=>!e.deleted&&e.materialTaskId&&e.category==='教材学習'&&days.includes(e.date)).map(e=>({date:e.date,start:e.start,end:e.end,subject:e.materialSubject,title:e.name,id:e.materialTaskId,kind:'material',materialItem:e.id,materialStatus:e.status||'予定'})).sort((a,b)=>a.date.localeCompare(b.date)||a.start.localeCompare(b.start));
}
function materialPlanStatus(date,s){return s.materialItem?s.materialStatus:state.scheduleStatus?.[lessonStatusKey(date,s)]}
function materialPlanRemaining(subject,start,calibrate=false){
 const all=state.tasks.filter(t=>materialKey(t.subject)===subject&&(subject!=='FAR'||t.materialImport)),logs=state.logs||[],approved=Object.values(state.agendaEdits||{}).filter(e=>!e.deleted&&e.materialTaskId&&e.date>=today()&&e.status!=='実施済'&&e.status!=='未実施');
 const ratios=all.filter(t=>t.status==='done'&&t.minutes>0).map(t=>{
  const actual=logs.filter(l=>l.taskId===t.id&&Number(l.minutes)>0).reduce((n,l)=>n+Number(l.minutes),0);
  return {kind:t.kind,ratio:actual/t.minutes};
 }).filter(x=>x.ratio>=.25&&x.ratio<=4);
 const ratioFor=kind=>{const r=ratios.filter(x=>x.kind===kind).map(x=>x.ratio).sort((a,b)=>a-b);return calibrate&&r.length>=3?r[Math.floor(r.length/2)]:1};
 return all.filter(t=>t.status!=='done').map(t=>{
  const ratio=ratioFor(t.kind),actual=logs.filter(l=>l.taskId===t.id&&Number(l.minutes)>0).reduce((n,l)=>n+Number(l.minutes),0);
  const reserved=approved.filter(e=>e.materialTaskId===t.id).reduce((n,e)=>{const worked=logs.filter(l=>!l.autoKey&&l.taskId===t.id&&l.date===e.date&&l.planStart===e.start).reduce((v,l)=>v+Number(l.minutes||0),0);return n+Math.max(0,mins(e.end)-mins(e.start)-worked)},0);
  return {task:t,remaining:Math.max(0,Math.ceil(t.minutes*ratio)-actual),reserved,ratio};
 }).filter(x=>x.remaining>0);
}
function materialPlanDate(subject){
 if(subject==='FAR')return state.settings.farExam||'';
 if(subject==='国徴')return state.settings.examDates?.[subject]||state.settings.taxExam||'';
 return state.settings.examDates?.[subject]||state.goalControl?.items?.[subject]?.date||'';
}
// Pure allocation: never takes occupied time or protected Sunday, keeps sessions <=50m.
function allocateMaterialWeek(queue,days,limit){
 const q=queue.map(x=>({...x,left:Math.max(0,x.remaining-x.reserved)})),rows=[];
 let used=0;
 for(const day of days){
  for(const [a,b] of day.free){
   let t=a,cycle=0;
   while(t<b&&used<limit){
    const x=q.find(x=>x.left>0&&materialAllowedOn(x.task,day.date));if(!x)break;
    const n=Math.min(50-cycle,x.left,limit-used,b-t);if(n<1)break;
    rows.push({date:day.date,start:hh(t),end:hh(t+n),taskId:x.task.id,subject:x.task.subject,name:x.task.name,minutes:n});
    t+=n;used+=n;x.left-=n;cycle+=n;
    // Short tasks can share a session, but a continuous study run never exceeds 50m.
    if(cycle>=50||q.some(z=>z.left>0&&materialAllowedOn(z.task,day.date))&&b-t>=5&&cycle>=45){
     const gap=10;
     if(q.some(z=>z.left>0&&materialAllowedOn(z.task,day.date))&&used<limit&&b-t>gap+4){rows.push({date:day.date,start:hh(t),end:hh(t+gap),rest:true,minutes:gap});t+=gap;cycle=0}
     else break;
    }
   }
  }
 }
 return {rows,used,left:q.reduce((n,x)=>n+x.left,0)};
}
function buildMaterialPlan(subject,start,deadline,hours,calibrate){
 if(!goalDateOK(start)||!goalDateOK(deadline)||start<today()||deadline<=start||deadline>shift(start,730)||!Number.isFinite(hours)||hours<=0||hours>100)throw Error('開始日・受験日・週の追加時間（0より大きく100時間以内）を確認してください');
 const remaining=materialPlanRemaining(subject,start,calibrate),total=remaining.reduce((n,x)=>n+x.remaining,0),reserved=remaining.reduce((n,x)=>n+Math.min(x.remaining,x.reserved),0),unplanned=Math.max(0,total-reserved);
 const days=[];const planCache=new Map();
 for(let d=start;d<deadline&&d<shift(start,7);d=shift(d,1)){
  if(typeOf(d)==='off'||dow(d)===0&&state.settings.sundayProtected)continue;
  const week=weekStart(d);if(!planCache.has(week))planCache.set(week,planSlots(d));
  const slots=planCache.get(week).filter(s=>s.date===d);
  const items=dayItems(d);
  const occupied=items.map(e=>[mins(e.start),mins(e.end)]).concat(slots.map(e=>[mins(e.start),mins(e.end)]));
  // Only fill genuine free windows; reserve a transition margin near other learning.
  const now=d===today()?Math.ceil((new Date().getHours()*60+new Date().getMinutes())/5)*5:360;
  const free=gaps(occupied,Math.max(360,now),1380).map(([a,b])=>[a+10,b-10]).filter(([a,b])=>b-a>=10);
  days.push({date:d,free});
 }
 const delta=Math.round((Date.parse(deadline+'T12:00:00')-Date.parse(start+'T12:00:00'))/86400000),pace=Math.ceil(unplanned*7/Math.max(1,delta));
 const allocation=allocateMaterialWeek(remaining,days,Math.min(Math.round(hours*60),pace||0));
 return {...allocation,subject,start,deadline,hours,calibrate,total,reserved,unplanned,pace,days:delta,calibrated:remaining.filter(x=>x.ratio!==1).length};
}
function materialPlanSignature(p){return JSON.stringify([p.subject,p.start,p.deadline,p.hours,p.calibrate,p.total,p.reserved,p.rows])}
function openMaterialPlan(){
 const subject=materialSubject,{body,close}=materialDialog('科目別学習計画',materialTitle(subject));
 body.innerHTML='<p class="fine">登録教材の残り見積時間から必要ペースを算出。既存予定・睡眠・日曜保護・学習なしの日を守り、空き時間に次の7日間だけ追加します。現在のFAR自動計画は置き換えません。FARはAI追加教材のみを追加計画の対象にします。FARのTBSは2027年1月15日以降に割り当てます。</p><div class="material-ai-step"><label>開始日<input data-start type="date" min="'+today()+'" value="'+shift(today(),1)+'"></label><label>受験日・学習期限<input data-deadline type="date" value="'+esc(materialPlanDate(subject))+'"></label><label>追加で使える週間学習時間（時間）<input data-hours type="number" min=".25" max="100" step=".25" value="3"></label><label><input data-calibrate type="checkbox"> 同種別の完了教材3件以上の実績から見積を補正</label><button data-preview type="button">学習計画を試算</button></div><div data-result aria-live="polite"></div>';
 const q=s=>body.querySelector(s),result=q('[data-result]');
 const read=()=>buildMaterialPlan(subject,q('[data-start]').value,q('[data-deadline]').value,+q('[data-hours]').value,q('[data-calibrate]').checked);
 for(const el of body.querySelectorAll('input'))el.onchange=()=>result.replaceChildren();
 q('[data-preview]').onclick=()=>{
  try{
   const p=read(),signature=materialPlanSignature(p);
   result.innerHTML='<div class="material-ai-step"><b>計画プレビュー</b><div class="exec-metrics"><div><small>未配分残量</small><strong>'+esc(fmt(p.unplanned))+'</strong></div><div><small>必要ペース/週</small><strong>'+esc(fmt(p.pace))+'</strong></div><div><small>今回の学習</small><strong>'+esc(fmt(p.used))+'</strong></div></div><p class="fine">残り'+p.days+'日 · 既に予約済み '+esc(fmt(p.reserved))+' · 実績補正 '+p.calibrated+'件。'+(p.used<p.pace?'今回の割当だけでは必要ペースに届きません。時間配分や期限を見直してください。':'')+' 学習量は見積で、合格を保証しません。</p><div class="material-ai-preview">'+(p.rows.length?p.rows.map(r=>'<div class="material-ai-row"><div><b>'+esc(r.date.slice(5)+' '+r.start+'–'+r.end)+'</b><small>'+esc(r.rest?'休憩':r.name)+'</small></div><small>'+r.minutes+'分</small></div>').join(''):'<p>追加できる教材・空き時間がありません。</p>')+'</div><button type="button" data-approve '+(p.used?'':'disabled')+'>承認して予定に追加</button><p data-error role="status" class="fine"></p></div>';
   result.querySelector('[data-approve]').onclick=()=>{
    try{
     const fresh=read();if(materialPlanSignature(fresh)!==signature)throw Error('予定が変更されました。もう一度試算してください');
     if(!fresh.used)return;
     if(!confirm('新しい学習予定 '+fmt(fresh.used)+' を追加しますか？ 既存予定は変更しません。'))return;
     if(!agendaWrite(()=>{for(const r of fresh.rows){const id='manual/'+uid(),entry={id,date:r.date,origin:r.date,start:r.start,end:r.end,name:r.rest?'教材学習の休憩':r.name,category:r.rest?'休憩':'教材学習',fixed:true,manual:true,custom:true,status:'予定',...(r.rest?{}:{materialTaskId:r.taskId,materialSubject:subject})};state.agendaEdits[id]={...entry,initial:{...entry}}}}))throw Error('保存に失敗しました');
     close();selected=fresh.start;go('week');
    }catch(e){result.querySelector('[data-error]').textContent=e.message}
   };
  }catch(e){result.textContent=e.message}
 };
}
function materialImportMeta(t){
 const x=t.materialImport;if(!x)return '';
 return '<p class="fine">'+(x.problemCount?x.problemCount+'問 · ':'')+(x.lectureMinutes?x.lectureMinutes+'分の講義 / '+x.playbackSpeed+'倍速 · ':'')+(x.estimated?'見積時間':'資料記載時間')+'</p>';
}
