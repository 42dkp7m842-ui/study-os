
/* MIND CAPITAL v6.3 — per-tab view state and practical reading layout */
(() => {
'use strict';
const extraActions = [["相手が話し終えるまで、助言や自分の体験を挟まず聞く。","「それは大変だったね。悔しかった？」と、疑問形で確かめる。","「聞いてほしい？一緒に解決策を考える？」と選んでもらう。"],["「今週は仕事と勉強が重なって余裕が少ない」と自分の状況を伝える。","予定調整・店選びなど、各自が無理なくできることを出す。","例えば土曜は各自の用事、日曜は会うなど具体的に決める。"],["事実は「まだ返信がない」。解釈は「気持ちが冷めたかも」と分ける。","今の不安を認め、追いLINEで安心を得ようとしていないか確認する。","必要なら落ち着いた時に「忙しい時の連絡の取り方を相談したい」と伝える。"],["「店を探してくれた」など、相手が実際にした行動を一つ選ぶ。","「おかげで当日楽しみにできた」と自分がどう助かったか伝える。","返事や同程度のお礼を求めず、自然に受け取る。"],["過去の不満を広げず、例えば次回の集合時間だけを話題にする。","「遅めがいい理由は何かある？」と事情を聞く。","「私は早めだと助かる。11時ならどう？」と調整し、合意できない時は保留する。"],["「怒っている」と断定せず「いつもより返事が短い」と観察に戻る。","疲れている、急いでいる、別の心配があるなど二つ考える。","「今日は疲れてる？話したくなったら聞くよ」と尋ね、本人の答えを尊重する。"],["本当に助けてほしいことを一つ決める。例えば昼のお店の候補選び。","「次のお店、候補を二つ選んでもらえる？」と範囲を限定する。","「忙しかったら私も探すよ」と断れる余地を残し、引き受けてくれたら感謝する。"],["誘いに即答せず、勉強・休息・会いたい時間を自分でも確認する。","「土曜午前は勉強する予定なんだ」と主語を自分にして伝える。","「午後から会うのはどう？」と提案する。難しい時は別日を相談する。"],["「今日は急な依頼が重なったんだね」と聞いた内容を短く言い直す。","「そういう理解で合ってる？」と確認し、違えば訂正してもらう。","「今は話を聞く方がいい？何か手伝える？」と尋ねる。"],["例：同僚の返信が遅く困った。自分は期限を守りたい、と書く。","相手は別案件に追われている、優先度を知らない、の二つを仮説にする。","「いつ頃対応できそうですか？」と聞き、事情を確認してから期限を相談する。"],["資料の確認や予定調整など、受け取った助けを具体的に認める。","「確認してくれたおかげで進められました。ありがとう」と伝える。","次に相手が困っていて余裕がある時は協力する。借りを返す義務にはしない。"],["今日使える時間と、自分の優先タスクを確認する。","「今日中は2件まで可能です。残りは明日になります」と伝える。","相手の期限を確認し、優先順や分担を調整する。無理な約束はしない。"],["監査資料の整合性に疑問があれば、未確認のうちに共有する。","「資料AとBの金額が違います。対象範囲が同じか未確認です」と説明する。","「まず対象範囲を確認する方向でよいですか？」と上位者に判断を仰ぐ。"],["提出前に「何を確認できれば完成と考えますか？」と基準を聞く。","提出後に「次回、一つ改善するならどこですか？」と具体化する。","次回のチェックリストに反映し、同種の指摘が減ったか見る。"],["作業が何の判断や成果物につながるか上司に確認する。","既存のルール内で確認順やメモの形式を改善できるか考える。","不明なら「この順で進めてよいですか？」と相談し、裁量の範囲を守る。"],["今日理解した処理や用語を一つ、自分の言葉でメモする。","時間・資料・知識・相談先のどれが足りないか特定する。","「この論点の参考資料を教えていただけますか？」と具体的に頼む。"],["提案前に「何が改善されれば成功といえますか？」と聞く。","予算・期限・決裁者・既存運用の制約を確認する。","「つまりAを優先しBが条件ですね」と確認し、適合する案だけを提示する。"],["「昨日の一覧で2件の根拠リンクが未記載でした」と事実を述べる。","「確認に時間がかかりました」と業務上の影響を伝える。","「次回は提出前にリンク欄を確認する方法でどうですか？」と合意する。"],["学習直後に教材を閉じ、白紙やメモを用意する。","定義・仕訳の根拠・MCの論点を3つ、見ずに説明する。","答えを照合し、誤りを訂正して再度閉じた状態で答える。"],["今日学んだ内容の復習日を、例として明日と7日後に設定する。","復習日は読む前に1〜3問を自力で解く。","難しければ間隔を短く、容易なら延ばす。固定日数を万能とは考えない。"],["最初は各論点の基本手順を理解する。","似た仕訳や問題形式を混ぜ、問題名を隠して数問解く。","答えだけでなく、どの条件からその解法を選んだか説明する。"],["「なぜこの仕訳・定義になるのか？」を一つ質問にする。","既知の会計原則や前に解いた問題と関係付けて説明する。","教材で説明の正誤を確認し、誤った理由を修正する。"],["概念を一つ選び、例えば契約の登場人物や金額を簡単に設定する。","どの条件が定義・認識要件に対応するか線を引く。","条件を一つ変えた別例でも同じ判断ができるか試す。"],["学んだ関係をまず一文で説明する。","資本関係、時系列、因果などを箱と矢印で描く。","図を隠して説明し、逆に文章を見て図を再現する。"],["解答の各行について「なぜここでこの処理？」と説明する。","説明できなかった箇所に印を付ける。","解説と照合し、同じ問題を見ずに解き直して根拠も述べる。"],["講義や解説を開く前に、直近の論点を3問思い出す。","自力で正解できた数と間違えた理由を残す。","誤答部分を重点的に読み、再び閉じて解く。"],["毎日起きる合図を一つ選ぶ。例：夕食の食器を片付けたら。","合図の直後にFARのMCを1問開く、など小さく具体化する。","「食器を片付けたらMCを1問」と一度言い、教材を準備する。"],["合格したい、合格すると次の科目に進める、など願いと結果を書く。","最も起こりやすい自分側の障害を一つ選ぶ。例：疲れてスマホを見る。","「疲れてスマホを開きたくなったら、先に問題を1問だけ開く」と決める。"],["電車に乗ったら、机に座ったら、など同じ合図を使う。","財表理論1問など忙しい日でも可能な最小行動を決める。","できなかった日を責めず、次の合図で再開する。"],["学習なら自力正答率、仕事なら手戻り数など目的に合う指標を選ぶ。","例：10問中6問正解、誤答4問の原因を記録する。","翌週は原因の多い論点を先に練習し、同じ指標で確認する。"],["試験合格などの結果目標と、現在できることを整理する。","今日の達成条件を「簿記論個別2問と誤答確認」に落とす。","確保できる時間と疲労を見て調整し、終えたら結果を確認する。"],["難しさ、疲れ、不安、退屈など何を避けているか言葉にする。","スマホを手の届かない場所へ置き、問題と筆記具だけを準備する。","最初の1問に着手する。疲労が強い場合は休息も選択肢にする。"],["「この売上計上は妥当」という仮説と、その根拠を分けて書く。","仮説と矛盾する取引・期末前後の証拠など、必要な検証を考える。","反対証拠も踏まえ、規程と上位者の指示に沿って結論を見直す。"],["最初の判断「返信が遅いから怒っている」などを書き出す。","忙しい、見落とした、返信を考えているなど代替説明を作る。","追加情報を待つか必要なら本人に尋ね、判断を更新する。"],["前年値や最初の見積額と別に、当期の取引量など独立した情報を集める。","自分で合理的な範囲や確認すべき差異を考える。","初期値と比較し、差の理由を検証する。監査上の判断基準は別途守る。"],["答えと、その根拠になった条件を別々に書く。","自信を高・中・低などで仮記録する。","正答・検証結果と照合し、高い自信での誤りを優先して復習する。"],["自分は今どうしたいかを、相手の希望とは別に書く。","相手の希望を本人に聞き、配慮したい点も整理する。","例：土曜午前は勉強、午後か日曜に会う。自分で選んだ案として相談する。"],["「資料の根拠欄を一つ見落とした」と人格ではなく行動を記述する。","友人に言うなら「次は確認欄を増やそう」と声をかけるように自分にも伝える。","再発防止を一つ実行し、必要な報告や訂正は省略しない。"],["才能と決めつけず、例えば英文の修飾関係が読めないと具体化する。","文構造の分析を毎日数問試すなど、練習方法を変更する。","同程度の問題で結果を比較し、改善がなければ方法や支援を再検討する。"],["「今週は勉強時間を確保したい」「会いたい」を両方書く。","相手の予定は想像せず、都合や会いたい時間を聞く。","守りたい条件と柔軟な条件を示し、両方に無理のない案を選ぶ。"],["「上司から根拠の追加を求められた」と観察できる事実に戻す。","人格否定ではなく、資料を改善する指摘という見方も検討する。","具体的な修正点を聞き、必要な対応を行う。不当な言動は別途対処する。"],["「今、不安がある」「怒りがある」と言葉にする。","肩や胸の緊張に気づき、急いで感情を消そうとしない。","すぐ返信するか、少し時間を置くか、自分の目的に沿って選ぶ。"],["繰り返し疲れる刺激を一つ特定する。例：深夜に続く議論。","今変えられる要素を選ぶ。例：休憩を取る、場所を変える。","「明日の夕方に続きを話そう」と戻る時刻を共有し、回避で終えない。"],["一日の中で実際に助かったことや嬉しかったことを一つ思い出す。","誰の何が、なぜ自分にとってありがたかったかを書く。","思い浮かばない日は無理に書かない。困り事は困り事として扱う。"]];
PSY.entries.forEach((e,i)=>{e.actions=e.actions.map((a,j)=>a+'：'+extraActions[i][j]);});
const nav=document.querySelector('#nav');
const roots=['today','scenes','library','psychology','tools','words','review'];
const tabFor=(p,from)=>p.startsWith('psy')?'psychology':p==='detail'?(from==='scenes'?'scenes':'library'):p==='scene'?'scenes':['book','log'].includes(p)?'review':['practice','choosePlan','tryPlans','cases','case','simulation','daily','weekly','mood'].includes(p)?'tools':roots.includes(p)?p:'today';
const views=new Map();
let tab=tabFor(page,detailFrom), restoring=0;
function controls(){
 const counts=new Map();
 return Array.from(app.querySelectorAll('input:not([type="file"]):not([type="hidden"]),textarea,select')).map(el=>{
 const base=el.id?'id:'+el.id:(el.closest('form')?.id||'page')+':'+el.tagName+':'+(el.name||el.dataset.check||el.dataset.quickCheck||el.type);
 const n=counts.get(base)||0;counts.set(base,n+1);return [base+':'+n,el];
 });
}
function folds(){
 const counts=new Map();
 return Array.from(app.querySelectorAll('details')).map(el=>{
 const base=el.querySelector('summary')?.textContent.trim()||'details',n=counts.get(base)||0;
 counts.set(base,n+1);return [base+':'+n,el];
 });
}
function remember(){
 if(!roots.includes(tab))return;
 views.set(tab,{
 page,current,detailFrom,sceneId,sceneQuery,sceneGroup,quickMode,query,cat,only,filter,caseIndex,editId,dailyDate,weeklyDate,
 editor:editor?{...editor}:null,psyId,psyQuery,psyCategory,psyGrade,psyMode,psyLogId,psyRecallAnswer,psyRevealed,psyWeek,
 y:window.scrollY,x:window.scrollX,
 fields:controls().map(([key,el])=>[key,el.value,el.checked]),
 folds:folds().map(([key,el])=>[key,el.open]),
 caseOpen:page==='case'&&!$('#solution')?.hidden
 });
}
function restore(root){
 if(root===tab)return;
 remember();
 const v=views.get(root);
 if(!v){go(root);return;}
 ({page,current,detailFrom,sceneId,sceneQuery,sceneGroup,quickMode,query,cat,only,filter,caseIndex,editId,dailyDate,weeklyDate,editor,psyId,psyQuery,psyCategory,psyGrade,psyMode,psyLogId,psyRecallAnswer,psyRevealed,psyWeek}=v);
 if(page==='log'&&!S.logs.some(l=>l.id===editId)){go('review');return;}
 if(page==='psyPractice'&&(psyLogId?!psyState().logs.some(l=>l.id===psyLogId):!psyState().draft)){go('psyLogs');return;}
 if(page==='practice'&&!S.practiceV3.draft){go('tools');return;}
 render();
 const fields=new Map(v.fields.map(([key,value,checked])=>[key,{value,checked}]));
 for(const [key,el] of controls()){
 const saved=fields.get(key);if(!saved)continue;
 if(el.type==='checkbox'||el.type==='radio')el.checked=saved.checked;
 else el.value=saved.value;
 }
 if(page==='today'&&$('#homeQ'))$('#homeQ').dispatchEvent(new Event('input'));
 const open=new Map(v.folds);
 for(const [key,el] of folds())if(open.has(key))el.open=open.get(key);
 if(page==='case'&&$('#solution'))$('#solution').hidden=!v.caseOpen;
 const token=++restoring;
 window.scrollTo({left:v.x,top:v.y,behavior:'instant'});
 requestAnimationFrame(()=>{if(token===restoring&&tab===root)window.scrollTo({left:v.x,top:v.y,behavior:'instant'});});
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');
 if(!b)return;
 if(nav.contains(b)&&roots.includes(b.dataset.page)){
 ev.preventDefault();ev.stopImmediatePropagation();restore(b.dataset.page);return;
 }
 if(b.dataset.resetAll||b.id==='import')views.clear();
 else if(app.contains(b)||b.dataset.routine)remember();
},true);
document.addEventListener('submit',()=>remember(),true);
document.addEventListener('change',ev=>{if(ev.target.id==='import')views.clear();},true);
const originalGo=go;
go=function(p,id){restoring++;originalGo(p,id);};
const originalRender=render;
render=function(){
 originalRender();
 tab=tabFor(page,detailFrom);
 nav.querySelectorAll('button').forEach(b=>{
 const active=b.dataset.page===tab;
 b.classList.toggle('active',active);
 if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 app.classList.toggle('reading-page',['detail','psyDetail','scene'].includes(page));
 app.dataset.screen=page;
 if(page==='words')bindCapitalWords();
};
const section=(n,title,body)=>'<section class="reading-section"><h3><span class="section-index">'+n+'</span>'+esc(title)+'</h3>'+body+'</section>';
const para=(s,cls='')=>'<p'+(cls?' class="'+cls+'"':'')+'>'+esc(s)+'</p>';
const label=(title,body)=>'<div class="reading-label"><b>'+esc(title)+'</b>'+para(body)+'</div>';
const numbered=steps=>'<ol class="reading-steps">'+steps.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>';
const sourceLink=s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer">'+esc(s.title)+'</a>';
card=function(x){return '<button class="entry" data-detail="'+x.id+'"><span>'+esc(x.rel?.section||x.category)+' · '+esc(names[level(x.id)])+(S.favorites.includes(x.id)?' ★':'')+'</span><strong>'+esc(x.name)+'</strong><span>'+esc(x.execution.trigger)+'</span></button>';};
psyCard=function(e){return '<button class="entry" data-psy="'+e.id+'"><span>'+esc(PSY.categories[e.category])+' · 根拠 '+esc(e.evidenceGrade)+'</span><strong>'+esc(e.scene)+'</strong><span>'+esc(e.title)+'</span></button>';};
detail=function(id){
 const x=E(id);if(!x)return library();const e=x.execution,r=x.rel;
 const s=(x.sceneIds||[]).map(getScene).find(c=>c?.parent&&Array.isArray(c.steps));
 const back='<div class="row between"><button data-go="'+(detailFrom==='scenes'?'scene':'library')+'">← '+(detailFrom==='scenes'?'場面':'一覧')+'へ</button><button data-toggle="favorites" data-id="'+id+'">'+(S.favorites.includes(id)?'★ 保存済':'☆ 保存')+'</button></div>';
 const examples=(x.business?label('仕事・ビジネス',x.business):'')+(x.life?label('私生活・人間関係',x.life):'')+(x.script?label('会話例',x.script):'');
 const scenario=s?'<div class="reading-example"><b>'+esc(s.title)+'</b>'+numbered(s.steps)+label('発言例',s.phrase)+(s.branches||[]).map(b=>label(b.condition,b.response)).join('')+'<button data-scene="'+s.id+'">この場面の実践カード →</button></div>':'';
 return '<article class="panel reading-article">'+back+'<p class="eyebrow">'+esc(x.rel?.section||x.category)+' · '+esc(names[level(id)])+'</p><h2 class="reading-title">'+esc(x.name)+'</h2>'+para(x.definition,'reading-lead')+
 section('01','どんな場面で使う？',label('使うきっかけ',e.trigger)+(r?label('気づくための兆候',r.trigger):''))+
 section('02','具体的にどう動く？',label('最初の行動',e.action)+numbered(x.steps)+(r&&r.action!==e.action?label('対人関係での実践',r.action):''))+
 section('03','実際の発言・活用例',label('そのまま使える例',e.example)+examples+scenario)+
 section('04','判断基準と注意点',label('成功の基準',e.success)+label('避けたい行動',x.caution)+(r?label('対人関係での注意',r.avoid):'')+label('練習ミッション',x.prompt))+
 section('05','実践に移す','<div class="row"><button class="primary" data-one-plan="'+id+'">実践計画に登録</button><button data-practice="'+id+'">調整して計画</button><button data-toggle="learned" data-id="'+id+'">'+(S.learned.includes(id)?'✓ 理解済（解除）':'理解した')+'</button></div>')+
 '<details><summary>さらに深掘り・関連教材・出典</summary>'+lessonExtras(x)+psyRelated([id])+(x.source?para(x.source.type)+sourceLink(x.source):'')+'<p class="subtle">実践例は独自教材です。業務上の規程・守秘義務を優先してください。</p></details></article>';
};
psyDetail=function(){
 const e=psyById[psyId],state=psyState();if(!e)return psychology();
 const actions='<ol class="reading-steps psycho-steps">'+e.actions.map((a,i)=>'<li>'+esc(a)+'<button data-psy-action="'+i+'">この行動を試す →</button></li>').join('')+'</ol>';
 return '<article class="panel reading-article"><div class="row between"><button data-go="psychology">← 心理学一覧</button><button data-psy-fav="'+e.id+'" aria-pressed="'+state.favorites.includes(e.id)+'">'+(state.favorites.includes(e.id)?'★ 保存済み':'☆ 保存する')+'</button></div><p class="eyebrow">'+esc(PSY.categories[e.category])+'</p><h2 class="reading-title">'+esc(e.title)+'</h2>'+para(e.principle,'reading-lead')+
 section('01','使う場面',para(e.scene))+
 section('02','どう行動する？',actions)+
 section('03','具体的な発言・行動例',label('例',e.example))+
 section('04','注意点と振り返り',label('注意',e.caution)+label('振り返る観点',e.review)+label('研究の根拠：'+e.evidenceGrade,PSY.evidenceScale[e.evidenceGrade])+para('手順・例文は研究知見を参考にした独自の応用例で、効果を保証するものではありません。','subtle'))+
 section('05','覚えて使えるようにする','<button data-psy-recall="'+e.id+'">この場面を想起練習する →</button>')+
 '<details><summary>研究の種類・出典（'+e.sourceIds.length+'件）</summary>'+e.sourceIds.map(id=>{const s=PSY.sources[id];return para(s.type)+sourceLink(s);}).join('')+para('既存の書誌情報・公開概要を引き継いでいます。一部は全文未精査です。相関から因果は断定できません。','subtle')+'</details><details><summary>関連するMIND CAPITALの教材</summary><div class="row">'+e.related.map(linkLesson).join('')+'</div></details></article>';
};
const style=document.createElement('style');
style.textContent='#nav{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;overflow:visible;padding:8px 0;background:var(--bg)}#nav button{min-width:0;white-space:normal;line-height:1.2;min-height:44px;padding:7px 4px;font-size:13px;border-radius:7px}#nav button.active{background:var(--soft);border-color:var(--accent);box-shadow:inset 0 -2px var(--accent)}header{padding-top:16px;padding-bottom:16px}header p{font-size:12px}h1{font-size:23px}main{padding-top:8px}.grid{grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px}.grid .entry{min-height:88px!important;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:3px;border-radius:8px;line-height:1.5}.entry strong{font-size:16px;color:var(--ink)}.entry span{font-size:13px;color:var(--muted)}.reading-page .stepbar{margin:4px 0 10px}.reading-article{max-width:780px;margin:0 auto 16px}.reading-title{font-size:clamp(24px,4vw,32px);line-height:1.4;margin:8px 0}.reading-lead{font-size:16px;line-height:1.85;color:var(--ink);margin:8px 0 22px}.reading-section{padding:18px 0;border-top:1px solid var(--line)}.reading-section h3{display:flex;align-items:center;gap:10px;font-size:18px;line-height:1.4;margin:0 0 12px}.section-index{font:700 13px/1.4 ui-monospace,monospace;color:var(--accent);border:1px solid var(--line);border-radius:5px;padding:4px 6px}.reading-label{margin:12px 0}.reading-label b,.reading-example>b{display:block;color:var(--accent);font-size:13px;margin-bottom:4px}.reading-label p{margin:0;white-space:pre-wrap;line-height:1.8}.reading-steps{padding:0 0 0 24px;margin:12px 0}.reading-steps li{padding:6px 0 10px;line-height:1.8}.reading-steps li::marker{font-weight:700;color:var(--accent)}.psycho-steps li button{display:block;margin:8px 0 0;min-height:44px;font-size:13px}.reading-example{border-left:3px solid var(--accent);background:var(--soft);padding:12px 15px;margin-top:16px;border-radius:5px}.reading-article details{border-top:1px solid var(--line);padding-top:8px}.reading-article summary{font-weight:600;color:var(--accent)}.reading-article .row button{flex:0 1 auto}.top{bottom:max(12px,env(safe-area-inset-bottom));right:12px;min-height:44px}#routine,#psy-routine{scroll-margin-top:110px}@media(max-width:620px){#nav{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}#nav button{font-size:12px;min-height:44px}.grid{grid-template-columns:1fr}.grid .entry{min-height:72px!important}.reading-article{padding:16px}.reading-title{font-size:25px}.reading-section{padding:15px 0}.reading-section h3{font-size:17px}.stepbar button{min-height:44px}.reading-lead{font-size:16px}.reading-article .row button{max-width:100%}}';
document.head.append(style);

/* MIND CAPITAL v6.6 — professional dashboard, library and business dictionary. */
const labels={today:['HOME','ホーム','⌂'],scenes:['QUICK','場面','↗'],library:['LIBRARY','知識庫','▤'],psychology:['PSYCHOLOGY','心理学','◉'],tools:['PRACTICE','実践','✓'],words:['WORDS','用語集','Aa'],review:['PLAYBOOK','記録','▣']};
nav.querySelectorAll('button[data-page]').forEach(b=>{const t=labels[b.dataset.page];if(t){b.innerHTML='<span class="nav-symbol" aria-hidden="true">'+t[2]+'</span><span class="nav-en">'+t[0]+'</span><span class="nav-ja">'+t[1]+'</span>';b.setAttribute('aria-label',t[1]+' '+t[0]);}});
const capitalCategories=[...new Set(CAPITAL_LESSONS.map(x=>x.category))];
const wordCategories=[...new Set(CAPITAL_WORDS.map(x=>x.category))];
let wordQuery='',wordCat='',wordMode='new',wordLimit=30;
function wordState(){const p=S.capitalWords;if(!p||!Array.isArray(p.known)||!Array.isArray(p.saved))return {known:[],saved:[]};return p;}
function wordMatches(){const tokens=qclean(wordQuery).split(' ').filter(Boolean),p=wordState();
 return CAPITAL_WORDS.filter(w=>(!wordCat||w.category===wordCat)&&(wordMode==='all'||wordMode==='saved'&&p.saved.includes(w.id)&&!p.known.includes(w.id)||wordMode==='known'&&p.known.includes(w.id)||wordMode==='new'&&!p.known.includes(w.id))&&tokens.every(t=>qclean([w.term,w.english,w.meaning,w.example,w.category].join(' ')).includes(t)));
}
function wordOptions(){const p=wordState(),left=CAPITAL_WORDS.length-p.known.length;return '<div class="capital-chips">'+[['new','未理解 '+left],['known','アーカイブ '+p.known.length],['saved','★ 保存（未理解）'],['all','全用語']].map(([k,t])=>'<button type="button" data-word-mode="'+k+'" aria-pressed="'+(wordMode===k)+'">'+t+'</button>').join('')+'</div>';}
window.capitalWordsPage=function(){
 return '<section class="capital-heading"><p class="eyebrow">BUSINESS VOCABULARY</p><h2>ビジネス用語集</h2><p>理解した用語は自動でアーカイブへ。未理解の言葉に集中する。</p></section><section class="panel capital-search"><label for="wordQ">用語・略語・日本語から探す</label><input type="search" id="wordQ" value="'+esc(wordQuery)+'" placeholder="例：ROIC、監査、キャッシュフロー"><label for="wordCategory">分野</label><select id="wordCategory"><option value="">全分野</option>'+wordCategories.map(c=>'<option value="'+esc(c)+'" '+(wordCat===c?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select><div id="wordModes">'+wordOptions()+'</div><p id="wordProgress" class="muted"></p></section><p id="wordCount" role="status" class="capital-count"></p><div id="wordResults" class="word-results"></div><details class="panel"><summary>用語集の参考資料・注意事項</summary><p>定義と数値例は独自の入門解説です。略語や指標の定義は企業・業界によって異なる場合があります。税制・会計基準の適用判断は対象国・年度・個別条件を確認してください。各分野の参考先であり、全用語を個別に原典と照合したものではありません。</p>'+Object.values(CAPITAL_SOURCES).map(([t,u])=>'<p><a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a></p>').join('')+'</details>';
};
function renderCapitalWords(){
 if(page!=='words'||!$('#wordResults'))return;
 const p=wordState(),list=wordMatches();
 $('#wordProgress').textContent='理解済み '+p.known.length+' / '+CAPITAL_WORDS.length+'語 · 保存 '+p.saved.length+'語';
 $('#wordCount').textContent=({'new':'未理解','known':'理解済みアーカイブ','saved':'保存した未理解用語','all':'全用語'}[wordMode]||'用語')+' · '+list.length+'語 / '+CAPITAL_WORDS.length+'語';
 $('#wordModes').innerHTML=wordOptions();
 $('#wordResults').innerHTML=list.slice(0,wordLimit).map(w=>{
  const known=p.known.includes(w.id),saved=p.saved.includes(w.id),src=CAPITAL_SOURCES[w.source];
  return '<article class="panel word-card"><div class="word-top"><span class="eyebrow">'+esc(w.category)+'</span><button class="word-star" data-word-save="'+w.id+'" aria-pressed="'+saved+'" aria-label="'+(saved?'保存を解除':'保存する')+'：'+esc(w.term)+'">'+(saved?'★':'☆')+'</button></div><h3>'+esc(w.term)+'</h3><p class="word-english">'+esc(w.english)+'</p><p class="word-meaning">'+esc(w.meaning)+'</p><p class="word-example"><b>例</b> '+esc(w.example)+'</p><div class="row between"><button data-word-known="'+w.id+'" aria-pressed="'+known+'">'+(known?'未理解に戻す':'理解した →')+'</button><a class="subtle" href="'+esc(src[1])+'" target="_blank" rel="noopener noreferrer">分野の参考資料 ↗</a></div></article>';
 }).join('')+(list.length>wordLimit?'<button class="capital-more" data-word-more="1">さらに表示（残り '+(list.length-wordLimit)+'語）</button>':'')||'<div class="panel"><p>'+(wordQuery||wordCat?'該当する用語はありません。全用語も検索できます。':wordMode==='new'?'未理解の用語はありません。アーカイブで復習できます。':wordMode==='known'?'まだアーカイブされた用語はありません。「理解した」を押すとここに移動します。':'該当する用語はありません。')+'</p><div class="row"><button data-word-mode="all">全用語を見る</button><button data-word-mode="known">アーカイブを見る</button></div></div>';
}
function bindCapitalWords(){
 const q=$('#wordQ'),c=$('#wordCategory');if(!q||!c)return;
 q.oninput=()=>{wordQuery=q.value;wordLimit=30;renderCapitalWords();};
 c.onchange=()=>{wordCat=c.value;wordLimit=30;renderCapitalWords();};
 renderCapitalWords();
}
function toggleWord(id,k){
 if(!CAPITAL_WORDS.some(x=>x.id===id))return;
 const old=S.capitalWords,p=wordState(),a=p[k].includes(id)?p[k].filter(x=>x!==id):[...p[k],id];
 S.capitalWords={known:[...p.known],saved:[...p.saved],[k]:a};
 if(!save('',true)){if(old===undefined)delete S.capitalWords;else S.capitalWords=old;return;}
 renderCapitalWords();
 if(k==='known'){const t=$('#toast');if(t)t.textContent=a.includes(id)?'理解済みアーカイブへ移動しました。':'未理解の一覧へ戻しました。';}
}
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.wordMode){wordMode=d.wordMode;wordLimit=30;renderCapitalWords();}
 if(d.wordSave)toggleWord(d.wordSave,'saved');
 if(d.wordKnown)toggleWord(d.wordKnown,'known');
 if(d.wordMore){wordLimit+=30;renderCapitalWords();}
 if(d.capitalDomain){cat=d.capitalDomain==='all'?'':d.capitalDomain;query='';filter='';only=false;go('library');}
},true);
const capIntro=(en,title,desc)=>'<section class="capital-heading"><p class="eyebrow">'+esc(en)+'</p><h2>'+esc(title)+'</h2><p>'+esc(desc)+'</p></section>';
const capTile=(attr,en,jp,desc)=>'<button class="capital-tile" '+attr+'><span class="eyebrow">'+en+'</span><strong>'+esc(jp)+'</strong><span>'+esc(desc)+'</span><span class="tile-arrow" aria-hidden="true">↗</span></button>';
const domainButtons=()=>capitalCategories.map((c,i)=>'<button class="capital-domain" data-capital-domain="'+esc(c)+'"><span class="domain-number">'+String(i+1).padStart(2,'0')+'</span><span>'+esc(c)+'</span><small>'+CAPITAL_LESSONS.filter(x=>x.category===c).length+'教材</small></button>').join('');
today=function(){
 const pending=S.logs.filter(l=>l.status!=='done'&&l.status!=='skipped'),revisits=DATA.filter(x=>due(x.id)&&due(x.id)<=day()),x=revisits[0]||E(priority.find(i=>level(i)===0))||DATA[0],p=wordState();
 const hero='<section class="capital-hero"><div class="hero-overline">MENTAL WELLNESS &amp; BUSINESS INTELLIGENCE</div><h2>心と知性を、<br>自分の資産に。</h2><p>内面を整え、専門性を磨き、日々の行動に変える。</p><div class="hero-index"><span>'+DATA.length+' <small>実践知識</small></span><span>'+PSY.entries.length+' <small>心理学</small></span><span>'+CAPITAL_WORDS.length+' <small>ビジネス用語</small></span></div></section>';
 const focus='<section class="panel"><p class="eyebrow">CHOOSE YOUR FOCUS</p><h2>今日の目的</h2><div class="capital-tiles">'+capTile('data-go="psychology"','01 / MENTAL','心・感情を整える','心理学・習慣・自己理解')+capTile('data-capital-domain="CFO・経営管理"','02 / BUSINESS','専門実務を学ぶ','税理士・USCPA・CFO')+capTile('data-detail="237"','03 / RELATIONSHIP','人間関係を深める','信頼・対話・自分軸')+capTile('data-capital-domain="営業力・顧客開拓"','04 / SALES','営業力を磨く','顧客理解・提案・報酬交渉')+capTile('data-capital-domain="コミュニケーション・対話力"','05 / DIALOGUE','対話力を磨く','説明・質問・交渉・報連相')+capTile('data-capital-domain="人間力・リーダーシップ"','06 / LEADERSHIP','人間力・リーダーシップ','信頼・自分軸・育成')+capTile('data-go="words"','07 / WORDS','用語を理解する',CAPITAL_WORDS.length+'語のビジネス辞書')+'</div></section>';
 const domains='<section class="panel"><p class="eyebrow">PROFESSIONAL KNOWLEDGE</p><h2>専門知識・対人スキル '+capitalCategories.length+'分野</h2><div class="capital-domains">'+domainButtons()+'</div></section>';
 const progress='<section class="panel"><p class="eyebrow">YOUR CAPITAL</p><h2>知識の蓄積</h2>'+stats()+'<p>ビジネス用語の理解 '+p.known.length+' / '+CAPITAL_WORDS.length+'語</p><div class="bar" aria-label="用語の理解進捗"><span style="width:'+100*p.known.length/CAPITAL_WORDS.length+'%"></span></div></section>';
 const next='<section class="panel"><p class="eyebrow">'+(revisits.length?'REVIEW DUE':'NEXT ACTION')+'</p><h2>'+esc(x.name)+'</h2><p>'+esc(x.execution.trigger)+'</p><div class="actionbox"><b>まず行うこと</b><p>'+esc(x.execution.action)+'</p></div><div class="row"><button data-detail="'+x.id+'">教材を見る</button><button class="primary" data-practice="'+x.id+'">今日試す</button></div></section>';
 return hero+guide()+focus+'<section class="panel"><p class="eyebrow">QUICK ACCESS</p><h2>今、どんな場面？</h2>'+homeSearch()+'</section>'+domains+homePersonal()+next+'<section class="panel"><p class="eyebrow">ACTION TRACKER</p><h2>実践待ち '+pending.length+'件</h2>'+(pending.slice(0,4).map(l=>'<p><button data-log="'+esc(l.id)+'">'+esc(E(l.method).name)+' · '+esc(l.when)+'</button></p>').join('')||'<p class="muted">まだ計画はありません。</p>')+'<div class="row"><button data-go="tryPlans">試す行動</button><button data-go="review">記録を見る</button><button data-go="cases">ケース練習</button></div></section>'+progress;
};
const baseLibrary=library;
library=function(){return capIntro('KNOWLEDGE LIBRARY','知識を、実務に変える。','専門実務・営業・対話・人間力を、使う場面から学ぶ。')+'<section class="panel"><div class="row between"><h3>専門知識・対人スキルの分野</h3><button data-capital-domain="all">全教材</button></div><div class="capital-domains">'+domainButtons()+'</div></section>'+baseLibrary();};
const baseCard=card;
card=function(x){if(x.id<1001)return baseCard(x);return '<button class="entry capital-knowledge" data-detail="'+x.id+'"><span class="eyebrow">'+esc(x.category)+'</span><strong>'+esc(x.name)+'</strong><span>'+esc(x.definition)+'</span><span class="capital-lesson-state">'+esc(names[level(x.id)])+(S.favorites.includes(x.id)?' · ★ 保存':'')+'</span></button>';};
const baseScenes=scenes;scenes=function(){return capIntro('QUICK ACCESS','今、何に困っている？','10〜30秒で使える発言例と行動手順。')+baseScenes();};
const basePsych=psychology;psychology=function(){return capIntro('PSYCHOLOGY','心を理解し、整える。','研究の知見を、日常・学習・人間関係で使える行動へ。')+basePsych();};
const basePractice=practiceHub;practiceHub=function(){return capIntro('PRACTICE STUDIO','知識を実際の行動に。','計画・ケース・日次振り返りを一つの場所から。')+basePractice();};
const baseReview=review;review=function(){const p=wordState();return capIntro('PERSONAL PLAYBOOK','自分の知的資産。','学んだこと、試したこと、自分の行動原則を蓄積する。')+'<section class="panel"><div class="row between"><div><p class="eyebrow">VOCABULARY</p><h3>理解済み '+p.known.length+' / '+CAPITAL_WORDS.length+'語</h3></div><button data-go="words">用語集へ →</button></div></section>'+baseReview();};
const capitalStyle=document.createElement('style');
capitalStyle.textContent=':root{--bg:#f5f3ee;--panel:#fffefa;--ink:#223431;--muted:#596b65;--line:#d8ded6;--accent:#246052;--soft:#eaf0e9;--hero:#142c2a;--gold:#a47d42;--primary:#214c43}html.dark{--bg:#101d1b;--panel:#1a2b28;--ink:#edf2e9;--muted:#b7c7bd;--line:#3b5049;--accent:#a8d6bd;--soft:#243b34;--hero:#142c2a;--gold:#d8bc85;--primary:#a8d6bd}body{font-size:15px;line-height:1.8;letter-spacing:.01em}header{border-bottom:1px solid #8e805f;padding:18px max(18px,calc((100vw - 1080px)/2));background:var(--hero)}header h1{display:flex;align-items:center;gap:9px;letter-spacing:.12em;font-size:clamp(17px,3vw,25px);font-weight:600;line-height:1.3}header h1 img{border:1px solid #547066;border-radius:8px;flex:none}header p{color:#d1ded5;margin:8px 0 0;letter-spacing:.03em}#theme{border:1px solid #61796e;background:transparent;color:#f1eee5;font-size:12px}main{max-width:1080px;padding:12px 20px 112px}#nav{grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;background:var(--bg);padding:8px 0;box-shadow:0 8px 16px -12px #0004}#nav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:68px;border:1px solid transparent;border-radius:8px;background:transparent;color:var(--muted);font-weight:500}#nav button.active{background:var(--primary);color:#f1eee5;border-color:var(--primary);box-shadow:none}html.dark #nav button.active{color:#142c2a}.nav-symbol{font-size:18px;font-weight:600;line-height:1.2}.nav-en{font-size:9px;letter-spacing:.07em}.nav-ja{font-size:12px}.panel{padding:clamp(17px,3vw,28px);border-radius:13px;box-shadow:0 3px 9px #152c2a06;margin-bottom:16px}.panel h2{font-size:clamp(19px,3vw,23px);font-weight:650;letter-spacing:-.015em}.panel h3{font-weight:650}.eyebrow{font-size:10px;letter-spacing:.13em;color:var(--accent);font-weight:700;margin-bottom:5px}.capital-heading{padding:16px 4px 20px}.capital-heading h2{font-size:clamp(24px,4vw,34px);margin:0 0 5px;line-height:1.35;font-weight:650}.capital-heading p{margin:0;color:var(--muted)}.capital-heading .eyebrow{color:var(--accent)}.capital-hero{background:var(--hero);color:#f1eee5;padding:clamp(22px,5vw,44px);border-radius:16px;margin:6px 0 18px;position:relative;border:1px solid #3a5148}.hero-overline{color:#d1b783;letter-spacing:.14em;font-size:11px;font-weight:650;line-height:1.5}.capital-hero h2{font-weight:550;letter-spacing:.035em;font-size:clamp(28px,5vw,42px);line-height:1.45;margin:16px 0 10px}.capital-hero p{color:#c3d2c9;font-size:14px}.hero-index{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid #6a7d70;margin-top:20px;padding-top:15px;gap:10px}.hero-index>span{font-size:25px;line-height:1.4;font-variant-numeric:tabular-nums}.hero-index small{display:block;font-size:11px;color:#c3d2c9}.guide{border-top:1px solid var(--line)}.guide h2:before{content:"DAILY ROUTINE";display:block;color:var(--accent);font-size:10px;letter-spacing:.14em;margin-bottom:4px}.steps button{background:var(--soft);border:1px solid var(--line);border-radius:9px;min-height:100px}.stepnum,.stepbar span{color:var(--gold)}.steps strong{font-size:15px}.steps .stepdesc{font-size:12px}.stepbar button{border-radius:7px}.stepbar [aria-current]{border-color:var(--accent);background:var(--soft)}button{border-radius:8px;border-color:var(--line);padding:10px 14px;line-height:1.5}button.primary{background:var(--primary);color:#fff;border-color:var(--primary)}html.dark button.primary{color:#142c2a}button[aria-pressed=true],button.active{border-color:var(--accent);background:var(--soft);color:var(--accent)}input,select,textarea{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:11px 12px}input:focus,textarea:focus,select:focus{border-color:var(--accent)}label{font-size:13px;color:var(--ink);font-weight:650}textarea{min-height:108px}.grid .entry{background:var(--panel);border-radius:10px;border-color:var(--line);min-height:104px!important;padding:15px!important;gap:6px;transition:background .15s}.grid .entry:hover,.capital-tile:hover,.capital-domain:hover{background:var(--soft)}.entry strong{font-size:16px;line-height:1.5}.entry span{font-size:13px;line-height:1.55}.capital-tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.capital-tile{text-align:left;display:flex;flex-direction:column;align-items:flex-start;gap:5px;padding:18px;min-height:135px;position:relative;border:1px solid var(--line);background:var(--panel)}.capital-tile strong{font-size:17px}.capital-tile>span:not(.eyebrow):not(.tile-arrow){font-size:12px;color:var(--muted)}.tile-arrow{position:absolute;top:13px;right:13px;color:var(--gold)}.capital-domains{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.capital-domain{display:flex;align-items:center;gap:9px;text-align:left;padding:12px 10px;min-width:0}.capital-domain span:nth-child(2){flex:1;min-width:0;overflow-wrap:anywhere;font-weight:600}.domain-number{font:600 11px ui-monospace,monospace;color:var(--gold)}.capital-domain small{white-space:nowrap;font-size:11px}.capital-knowledge .capital-lesson-state{color:var(--accent);font-size:11px;margin-top:4px}.reading-article{padding:clamp(18px,4vw,34px);border-radius:13px}.reading-title{font-size:clamp(24px,4vw,32px);font-weight:650}.reading-section{padding:23px 0}.reading-section h3{font-size:18px}.section-index{color:var(--gold);border:none;padding:3px 4px 3px 0;font-size:14px}.reading-label b,.reading-example>b{color:var(--accent);letter-spacing:.035em}.reading-example,.actionbox{background:var(--soft);border-color:var(--line);border-radius:9px}.reading-steps li{padding-bottom:11px}.reading-steps li::marker{color:var(--accent)}.stat{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:13px;font-size:12px}.stat strong{color:var(--accent);font-size:23px;font-variant-numeric:tabular-nums}.capital-search{padding:18px}.capital-search label:first-child{margin-top:0}.capital-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.capital-chips button{font-size:12px;padding:6px 12px}.capital-count{color:var(--muted);font-size:13px;margin:8px 4px}.word-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.word-card{margin:0;min-width:0;padding:18px;display:flex;flex-direction:column;gap:7px}.word-top{display:flex;align-items:center;justify-content:space-between;gap:6px}.word-top .eyebrow{margin:0}.word-star{padding:0;min-width:44px;min-height:44px;border-radius:50%;font-size:21px;line-height:1;color:var(--gold)}.word-card h3{margin:0;font-size:24px;line-height:1.35;overflow-wrap:anywhere;letter-spacing:-.01em}.word-english{color:var(--muted);font-size:12px;margin:0;overflow-wrap:anywhere}.word-meaning{font-size:15px;line-height:1.8;margin:4px 0}.word-example{font-size:13px;line-height:1.7;border-top:1px solid var(--line);padding-top:10px;margin:5px 0 10px}.word-example b{color:var(--accent);margin-right:6px}.word-card .row{margin-top:auto}.word-card button[data-word-known]{font-size:12px}.word-card a{font-size:11px}.capital-more{grid-column:1/-1;min-height:48px;margin:6px 0 18px}.top{background:var(--panel);border-color:var(--accent);color:var(--accent);font-weight:600;box-shadow:0 4px 12px #0002}#routine,#psy-routine{scroll-margin-top:155px}#toast:empty{display:none}#toast:not(:empty){padding:8px 0}.panel details summary{padding:9px 0}.word-results+details{margin-top:18px}@media(max-width:700px){main{padding:8px 12px 100px}#nav{grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}#nav button{min-height:46px;padding:4px 1px;gap:1px}.nav-symbol{display:none}.nav-en{font-size:8px}.nav-ja{font-size:12px}.capital-tile{min-height:110px;padding:12px}.capital-tile strong{font-size:15px}.tile-arrow{top:9px;right:9px}.capital-domains,.word-results{grid-template-columns:1fr}.capital-domain{padding:10px 12px}.word-card h3{font-size:22px}.reading-section{padding:17px 0}.grid .entry{min-height:82px!important}.panel{padding:17px}header{padding:14px 12px}header h1 img{width:35px;height:35px}header p{font-size:11px}.hero-index>span{font-size:21px}.hero-index small{font-size:10px}.steps button{min-height:90px}.stepbar button{min-height:42px}.stat strong{font-size:19px}.stat{padding:8px}.capital-hero{margin-top:2px}}';
document.head.append(capitalStyle);

render();
})();
