import {
  forms,
  titles,
  axes,
  empty,
  valid,
  score,
  business,
  payroll,
} from "./model.js?v=12";

import {migrateTaxRoute,routeLabel} from "./tax-route.js?v=1";
const key = "career-os.data.v1",
  backupKey = key + "-before-tax-route-v1",
  draftKey = "career-os.edit.v1",
  themeKey = "career-os.theme",
  store = localStorage;
let raw = store.getItem(key),
  data,
  broken = false;
try {
  data = raw ? valid(JSON.parse(raw)) : empty();
} catch {
  data = empty();
  broken = true;
}
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  dialog = $("#editor"),
  esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    ),
  fmt = (v) =>
    v == null
      ? "未確認"
      : Number(v).toLocaleString("ja-JP", { maximumFractionDigits: 2 }),
  date = new Date(),
  today = new Date(date - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10),
  quarter = date.getFullYear() + "-Q" + (1 + Math.floor(date.getMonth() / 3)),
  study = "/study-os/",
  money = "/money-plan-lab/";
let filter = "",
  openEditor = null;
function theme(v) {
  document.documentElement.dataset.theme = v;
  $("#theme").textContent = v === "dark" ? "☀ ライト" : "◐ ダーク";
}
theme(
  store.getItem(themeKey) ||
    (matchMedia("(prefers-color-scheme:dark)").matches ? "dark" : "light"),
);
$("#theme").onclick = () => {
  const v =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  store.setItem(themeKey, v);
  theme(v);
};
const titlesEn = {
  home: "Executive Dashboard",
  road: "Career Roadmap",
  skills: "Skill Portfolio",
  market: "Career Market",
  more: "Management",
  qual: "Qualification Tracker",
  decision: "Decision Lab",
  income: "Income Forecast",
  prep: "Independence Plan",
  review: "Quarterly Review",
  monthly: "Monthly Review",
  settings: "Settings",
};
const nav = [
  ["home", "Home"],
  ["road", "Roadmap"],
  ["skills", "Skills"],
  ["market", "Market"],
  ["more", "More"],
];
const route = () =>
  Object.hasOwn(titlesEn, location.hash.slice(1))
    ? location.hash.slice(1)
    : "home";
const button = (a, label, attrs = "") =>
    '<button data-action="' + a + '" ' + attrs + ">" + esc(label) + "</button>",
  link = (href, label) =>
    '<a class="btn" href="' + esc(href) + '">' + esc(label) + "</a>",
  panel = (h, b) =>
    '<section class="panel"><h2>' + esc(h) + "</h2>" + b + "</section>",
  dl = (rows) =>
    "<dl>" +
    rows
      .map(
        ([k, v]) =>
          "<dt>" + esc(k) + "</dt><dd>" + esc(v ?? "未登録") + "</dd>",
      )
      .join("") +
    "</dl>",
  table = (heads, rows) =>
    '<div class="scroll"><table><thead><tr>' +
    heads.map((h) => "<th>" + esc(h) + "</th>").join("") +
    "</tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          "<tr>" +
          r.map((v) => "<td>" + esc(v ?? "—") + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table></div>";
const profile = () => data.profile[0] || {},
  phase = (id) => data.phases.find((p) => p.id === id)?.title || "未設定",
  next = () =>
    journeySort(journeyGroups()).find(r=>r.status!=="達成"&&r.status!=="延期"&&r.plan);
function gateStatus(r) {
  const v=[r.gate1,r.gate2,r.gate3,r.gate4];
  if(r.eligible==="不足"||v.includes("不足")) return "条件不足・保留";
  if(r.eligible!=="充足"||!v.every(x=>["充足","対象外"].includes(x))||!v.includes("充足")||!r.gateEvidence?.trim()) return "確認が必要";
  return "条件充足（最終判断は本人）";
}
function careerDays(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d||"")&&Number.isFinite(Date.parse(d))?Math.round((Date.parse(d)-Date.parse(today))/86400000):null;
}
function careerCountdown(p) {
  const rows=[...data.road.filter(x=>x.status!=="達成").map(x=>({title:x.title,date:x.plan})),...data.qual.filter(x=>!["取得済","合格","登録済","認定済","充足"].includes(x.status)).map(x=>({title:x.title,date:x.plan})),...(p.launch?[{title:"独立",date:p.launch}]:[])].filter(x=>careerDays(x.date)!==null);
  const unique=[...new Map(rows.map(x=>[x.title+"|"+x.date,x])).values()].sort((a,b)=>a.date.localeCompare(b.date));
  return panel("目標までの残り日数",unique.length?table(["目標","期限","残り"],unique.slice(0,8).map(x=>{const n=careerDays(x.date);return [x.title,x.date,n<0?"超過 "+(-n)+"日":n===0?"本日":n+"日"]}))+link("#road","全ロードマップ"): "<p>ロードマップ・資格の予定日を登録してください。</p>");
}
function careerFocus(p) {
 const n=careerDays(p.focusEnd),month=today.slice(0,7);
 const review=data.monthly.find(x=>x.title===month);
 return panel("STRATEGIC FOCUS · 90日",'<h3>'+esc(p.focus90||p.priority||"最重要目標を設定")+'</h3>'+dl([["期間",[p.focusStart,p.focusEnd].filter(Boolean).join(" 〜 ")||"未設定"],["残り日数",n===null?"未設定":n<0?"期限超過 "+(-n)+"日":n+"日"],["達成条件",p.focusMeasure],["今週の行動",p.focusAction],["NOT NOW",p.notNow]])+'<div class="actions">'+(p.id?button("edit","重点目標を編集",'data-kind="profile" data-id="'+esc(p.id)+'"'):link("#settings","プロフィール設定"))+button("focus","Study OS 用に書き出す")+link(study+"?view=strategy","学習ペース・残り日数 ↗")+'</div>')+
 panel("EXECUTIVE REVIEW",'<p>'+esc(month)+(review?" · 記録あり":" · 月次レビュー未登録")+'</p>'+link("#monthly","月次レビュー")+" "+link("#review","四半期レビュー"));
}
function taxSequence(d) {
 const taxes=d.qual.filter(x=>/国税徴収法|^税法(?:1|一)?科目(?:合格)?$/.test(x.title));
 const passes=d.road.filter(x=>milestoneName(x)==="tax:collection:pass");
 const tax=taxes[0],pass=passes[0];
 const exams=d.road.filter(x=>/大学院|筑波|青学|明治/.test(x.title)&&/受験|入試|面接/.test(x.title)&&!/準備|対策|研究計画/.test(x.title));
 const admissions=d.road.filter(x=>/大学院|筑波|青学|明治/.test(x.title)&&/入学/.test(x.title)&&!/準備|対策/.test(x.title));
 const ordered=rows=>rows.filter(x=>x.actual||x.plan).sort((a,b)=>(a.actual||a.plan).localeCompare(b.actual||b.plan));
 const exam=ordered(exams)[0],admission=ordered(admissions)[0],deadline=[exam,admission].filter(Boolean).sort((a,b)=>(a.actual||a.plan).localeCompare(b.actual||b.plan))[0],limit=deadline?.actual||deadline?.plan;
 const results=[...new Set([...taxes,...passes].filter(x=>x.actual).map(x=>x.actual))].sort();
 const estimates=[...new Set([...taxes,...passes].filter(x=>x.plan).map(x=>x.plan))].sort();
 const result=results[results.length-1],expected=estimates[estimates.length-1];
 const passed=taxes.some(x=>x.status==="合格")||passes.some(x=>x.status==="達成");
 let msg=!tax&&!pass?"国税徴収法の目標を追加してください。":!limit?"大学院受験日・入学日を登録してください。":results.length>1?"合格実績日に相違があります。元記録を確認してください。":passed&&result?(result<limit?(exam?"受験前の合格日を確認済み":"入学前の合格日を確認済み。受験日は未確認"):"合格日が大学院の期限より前ではありません"):expected&&expected>=limit?"日程衝突：合格発表予定が大学院より前ではありません":passed?"合格日を記録して前後関係を確認してください。":!expected?"合格発表予定日を登録してください。":!exam?"入学前の順序は適合。受験日を登録してください。":"未合格・受験前に合格確認が必要";
 return {tax,pass,taxes,passes,exam,exams,admission,deadline,limit,result,expected,passed,msg,estimates,results};
}
function adjustTaxPlan(){
 const t=taxSequence(data);
 if(!t.passes.length&&!t.taxes.length)return alert("国税徴収法の目標を追加してください。");
 if(t.passed||t.results.length)return alert("合格実績のある記録は一括変更しません。詳細から確認してください。");
 show('<form id="taxAdjust"><h2>税法合格を大学院より前に設定</h2><p>合格発表の仮日付を設定します。既存の予定日は変更履歴・バックアップに保存し、実績日は変更しません。</p><label>合格発表予定日<input type="date" name="plan" required value="2028-11-30"></label><p>大学院の最も早い登録期限：'+esc(t.limit||"未設定")+'</p><p>大学院の受験が合格発表より早い場合、受験日も別途見直してください。正式日程ではありません。</p><button>確認・保存</button> '+button("close","閉じる",'type="button"')+'</form>');
 $("#taxAdjust").onsubmit=e=>{e.preventDefault();try{
 const day=new FormData(e.target).get("plan");if(!day||!/^\d{4}-\d{2}-\d{2}$/.test(day))throw Error("日付を確認してください");
 if(t.limit&&day>=t.limit)throw Error("大学院の期限より前の日付にしてください。実現可能な合格発表日がない場合は大学院日程を見直してください。");
 if(!confirm("税法合格の予定を "+day+" に統一しますか？ 元の記録は変更前スナップショットに保存します。"))return;
 const n=structuredClone(data),ids=new Set(t.passes.map(r=>r.id)),qids=new Set(t.taxes.map(r=>r.id));
 n.milestonePlanHistory=Array.isArray(n.milestonePlanHistory)?n.milestonePlanHistory:[];n.milestonePlanHistory.push({date:today,reason:"税法合格を大学院前に調整",road:structuredClone(n.road),qual:structuredClone(n.qual)});
 for(const r of n.road)if(ids.has(r.id)){n.history.push(today+" "+r.title+"："+(r.plan||"未設定")+" → "+day);r.plan=day;r.fixed="固定";}
 for(const r of n.qual)if(qids.has(r.id)){n.history.push(today+" "+r.title+"："+(r.plan||"未設定")+" → "+day);r.plan=day;}
 valid(n);save(n);dialog.close()
 }catch(err){alert(err.message)}};
}
function taxSequencePanel(){
 const t=taxSequence(data);
 return '<section class="panel tax-sequence"><p class="kicker">DEPENDENCY / TAX LAW</p><h2>国税徴収法 → 大学院受験</h2><p>大学院受験前の科目合格を本人の必須条件とする（大学の出願資格を意味しません）。</p><div class="sequence-grid"><div><small>国税徴収法・合格発表</small><b>'+esc(t.result||t.expected||"未設定")+'</b></div><div class="sequence-arrow" aria-hidden="true">→</div><div><small>大学院の受験／入学期限</small><b>'+esc(t.limit||"未設定")+'</b></div></div><p class="alert">'+esc(t.msg)+'</p><small>2028年8月受験・11〜12月発表、2029年初頭の大学院受験を仮案とし、正式日程を確認。既存の予定は自動では上書きしません。</small><div class="actions">'+(!t.tax||!t.pass||!t.exams.length?button("taxPlan","不足する目標を追加"):"")+(t.pass?button("edit","税法合格の予定日を編集",'data-kind="road" data-id="'+esc(t.pass.id)+'"'):"")+(t.tax?button("edit","国税徴収法の資格情報",'data-kind="qual" data-id="'+esc(t.tax.id)+'"'):"")+(t.deadline?button("edit","大学院の日程を編集",'data-kind="road" data-id="'+esc(t.deadline.id)+'"'):"")+(!t.passed&&!t.results.length&&(t.passes.length||t.taxes.length)?button("adjustTax","合格予定日を大学院前に統一"):"")+link("#qual","資格一覧")+'</div></section>';
}
function addTaxPlan(){
 const n=structuredClone(data),t=taxSequence(n);let tax=t.tax,pass=t.pass;
 if(!confirm("不足する国税徴収法・大学院受験の目標だけを追加します。既存データは変更しません。仮日付：合格発表2028年11月30日、大学院受験2029年2月1日。正式日程ではありません。"))return;
 if(!n.road.some(x=>/国税徴収法/.test(x.title)&&/受験/.test(x.title)&&!/合格/.test(x.title)))n.road.push({id:crypto.randomUUID(),title:"国税徴収法 受験",plan:"2028-08-01",status:"未着手",fixed:"固定",period:"マイルストーン",notes:"2028年8月の仮日付。正式試験日を確認。"});
 if(!pass){pass={id:crypto.randomUUID(),title:"国税徴収法 合格",plan:tax?.plan||"2028-11-30",actual:tax?.actual||"",status:tax?.status==="合格"?"達成":"未着手",fixed:"固定",period:"マイルストーン",notes:"合格発表日を仮設定。大学院受験前に合格確認。"};n.road.push(pass)}
 if(!tax)n.qual.push({id:crypto.randomUUID(),title:"国税徴収法",type:"科目試験",status:pass.status==="達成"?"合格":"未着手",plan:pass.plan||"",actual:pass.actual||"",link:pass.id,notes:"大学院受験前に合格する本人の条件。予定日は合格発表の目安。"});
 if(!t.exams.length)n.road.push({id:crypto.randomUUID(),title:"大学院受験",plan:"2029-02-01",status:"未着手",parent:pass.id,months:2,fixed:"固定",period:"マイルストーン",notes:"仮日付。国税徴収法合格後に受験。2029年4月入学目標は維持。"});
 n.history.push(today+" 国税徴収法→大学院受験の不足目標を追加（仮日付）");save(n);
}
function milestoneName(r){
 const name=String(r.title||"").normalize("NFKC").toLowerCase().replace(/[\s・･／/：:（）()［］【】_-]/g,"");
 const cpa=name.match(/^(?:uscpa)?(far|reg|tcp|aud)(合格|科目合格|受験|試験)$/);
 if(cpa)return "uscpa:"+cpa[1]+":"+(cpa[2].includes("合格")?"pass":"exam");
 if(/^(?:米国公認会計士|uscpa)(?:全科目)?合格$/.test(name))return "uscpa:all:pass";
 if(/^(?:税理士試験)?(?:国税徴収法|税法(?:1|一)?科目)(?:合格|合格発表|合格確認)$/.test(name))return "tax:collection:pass";
 if(/^(?:税理士試験)?(簿記論|財務諸表論)(?:科目)?(?:合格|合格発表|合格確認)$/.test(name))return "tax:"+name.match(/簿記論|財務諸表論/)[0]+":pass";
 if(/^(?:税理士試験)?(国税徴収法|簿記論|財務諸表論)(?:受験|試験)$/.test(name))return "tax:"+name.match(/国税徴収法|簿記論|財務諸表論/)[0]+":exam";
 if(/^(?:税理士資格取得|税理士登録|税理士資格登録)$/.test(name))return "tax:register";
 if(/^(?:独立|独立開業|税理士独立開業)$/.test(name))return "career:launch";
 return name;
}
function milestoneGroups(rows,manual=[]){
 const roots=new Map(rows.map(r=>[r.id,r.id])),seen=new Map();
 function root(id){while(roots.get(id)!==id)id=roots.get(id);return id}
 function join(a,b){const x=root(a),y=root(b);if(x!==y)roots.set(y,x)}
 for(const r of rows){
  const recurring=["年間","四半期","月間"].includes(r.period),span=recurring?(r.period==="年間"?r.plan?.slice(0,4):r.period==="四半期"&&r.plan?r.plan.slice(0,4)+"Q"+Math.ceil(Number(r.plan.slice(5,7))/3):r.plan?.slice(0,7)):"";
  const name=milestoneName(r),attempt=/:exam$/.test(name)&&r.plan?":"+r.plan.slice(0,4):"",key=name+"|"+(recurring?(r.period+":"+(span||r.id)):"milestone"+attempt);
  if(name&&seen.has(key))join(seen.get(key),r.id);else seen.set(key,r.id);
 }
 for(const ids of Array.isArray(manual)?manual:[]){if(!Array.isArray(ids))continue;const live=ids.filter(id=>roots.has(id));for(const id of live.slice(1))join(live[0],id)}
 const groups=new Map();for(const r of rows){const k=root(r.id);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r)}
 const distinct=(items,key)=>[...new Set(items.map(r=>r[key]).filter(v=>v!==undefined&&v!==null&&v!==""))];
 return [...groups.values()].map(members=>{
  const rank=r=>(r.actual?8:0)+(r.status==="達成"?4:r.status==="進行中"?2:0)+(r.plan?1:0);
  const chosen=[...members].sort((a,b)=>rank(b)-rank(a))[0],dates=distinct(members,"plan").sort(),actuals=distinct(members,"actual").sort(),states=distinct(members,"status"),parents=distinct(members,"parent").filter(id=>!members.some(r=>r.id===id));
  const isTax=members.some(r=>milestoneName(r)==="tax:collection:pass"), conflict=dates.length>1||actuals.length>1||states.length>1||parents.length>1;
  return {...chosen,title:isTax?"国税徴収法（税法科目）合格":chosen.title,plan:dates[0]||"",actual:actuals.length===1?actuals[0]:"",status:states.length>1?(states.includes("進行中")?"進行中":"未着手"):states[0]||"未着手",members,dates,actuals,parents,conflict,isTax};
 });
}
function journeyGroups(){return milestoneGroups(data.road,data.milestoneGroups)}
function journeySort(rows){
 const sorted=[...rows].sort((a,b)=>(a.plan||"9999").localeCompare(b.plan||"9999"));
 const tax=sorted.find(r=>r.isTax),grad=sorted.find(r=>r.members.some(x=>/大学院|筑波|青学|明治/.test(x.title)&&/受験|入試|面接|入学/.test(x.title)&&!/準備|対策|研究計画/.test(x.title)));
 if(tax&&grad&&sorted.indexOf(tax)>sorted.indexOf(grad)){sorted.splice(sorted.indexOf(tax),1);sorted.splice(sorted.indexOf(grad),0,tax)}
 return sorted;
}
function milestoneDetail(r,compact){
 const info=r.members.map(m=>'<details class="journey-source"><summary>'+esc(m.title)+' · '+esc(m.plan||"日付未設定")+'</summary>'+dl(forms.road.filter(([f])=>f!=="title"&&m[f]!==""&&m[f]!=null).map(([f,l,t])=>[l,display(t,m[f])]))+'<div class="actions">'+button("edit","編集",'data-kind="road" data-id="'+esc(m.id)+'"')+button("child","関連目標へ展開",'data-id="'+esc(m.id)+'"')+'</div><details class="milestone-manage"><summary>記録の管理</summary>'+button("remove","削除",'data-kind="road" data-id="'+esc(m.id)+'"')+'</details></details>').join("");
 return '<details class="journey-detail"><summary>'+(r.members.length>1?'統合元 '+r.members.length+'件・詳細':'詳細・編集')+'</summary>'+(r.conflict?'<p class="alert">元の予定・実績・状態・依存先に差があります。各記録を確認してください。</p>':'')+info+(!compact?button("mergeRoad","別の同じ目標と統合",'data-id="'+esc(r.id)+'"'):"")+'</details>';
}
function mergeRoad(id){
 const g=journeyGroups().find(x=>x.members.some(m=>m.id===id));if(!g)return;
 const others=journeyGroups().filter(x=>x.id!==g.id);
 if(!others.length)return alert("他の目標がありません");
 show('<form id="mergeRoadForm"><h2>同じ目標をまとめる</h2><p>'+esc(g.title)+' と同一の目標を選択してください。元データは残ります。</p><label>統合先<select name="target" required><option value="">選択してください</option>'+others.map(x=>'<option value="'+esc(x.id)+'">'+esc(x.title+" · "+(x.plan||"未設定"))+'</option>').join("")+'</select></label><p>受験と合格、異なる年の目標などは統合しないでください。</p><button>統合する</button> '+button("close","閉じる",'type="button"')+'</form>');
 $("#mergeRoadForm").onsubmit=e=>{e.preventDefault();try{const target=others.find(x=>x.id===new FormData(e.target).get("target"));if(!target)return;const n=structuredClone(data);n.milestoneGroups=Array.isArray(n.milestoneGroups)?n.milestoneGroups:[];n.milestoneGroups.push([...g.members,...target.members].map(m=>m.id));n.history.push(today+" 表示統合："+g.title+" / "+target.title);save(n);dialog.close()}catch(err){alert(err.message)}};
}
function resetManualGroups(){if(!confirm("手動でまとめた表示だけを解除します。元の記録は変更しません。"))return;const n=structuredClone(data);n.milestoneGroups=[];save(n)}
function milestoneTimeline(rows,compact=false){
 const all=journeySort(journeyGroups()),ids=new Set(rows.map(r=>r.id)),sorted=all.filter(g=>g.members.some(m=>ids.has(m.id)));
 const dependency=taxSequence(data);
 const blockedGroup=r=>r.parents.some(id=>data.road.find(p=>p.id===id)?.status!=="達成")||(!(dependency.passed&&dependency.results.length===1&&dependency.limit&&dependency.result<dependency.limit)&&r.members.some(m=>dependency.exams.some(x=>x.id===m.id)||m.id===dependency.admission?.id));
 const current=all.find(r=>r.status==="進行中"&&!blockedGroup(r))||all.find(r=>r.status!=="達成"&&r.status!=="延期"&&!blockedGroup(r));
 const nextStep=all.find(r=>r.id!==current?.id&&r.status!=="達成"&&r.status!=="延期"&&r.plan&&(!current||all.indexOf(r)>all.indexOf(current)));
 const done=all.filter(r=>r.status==="達成").length,percent=all.length?Math.round(100*done/all.length):0;
 let shown=sorted;
 if(compact){const i=sorted.findIndex(r=>r.id===current?.id);shown=i<0?sorted.slice(0,5):sorted.slice(Math.max(0,i-1),Math.max(0,i-1)+5)}
 return '<section class="panel milestone-panel"><p class="kicker">CAREER JOURNEY</p><h2>キャリアロードマップ</h2><div class="journey-current"><small>YOU ARE HERE · 現在地</small><h3>'+esc(phase(profile().phase))+'</h3><p>'+esc(current?.title||(all.length&&done===all.length?"全目標達成":"進行中の目標を設定してください"))+'</p><small>次の目標：'+esc(nextStep?.title||"未設定")+'</small></div><div class="journey-progress"><span>達成済み '+done+' / '+all.length+' 件</span><b>'+percent+'%</b></div><progress value="'+done+'" max="'+Math.max(1,all.length)+'"></progress><ol class="journey-list">'+shown.map(r=>{const isNow=r.id===current?.id,completed=r.status==="達成",blocked=blockedGroup(r),days=careerDays(r.plan), overdue=!completed&&days!==null&&days<0;const tag=completed?"達成済み":isNow?"現在の重点":r.status==="延期"?"延期":blocked?"前提条件待ち":r.id===nextStep?.id?"次の目標":r.status==="進行中"?"進行中":"予定";return '<li class="'+(completed?"journey-done":isNow?"journey-now":"journey-future")+'"><span class="journey-dot" aria-hidden="true">'+(completed?"✓":isNow?"●":"")+'</span><div class="journey-entry"><div class="journey-meta"><span>'+esc(r.dates.length>1?"予定日相違："+r.dates.join(" / "):r.plan||"日付未設定")+'</span><span>'+esc(tag)+'</span></div><h3>'+esc(r.title)+'</h3><small>'+esc([ageAt(r.plan),completed?(r.actual?"達成日 "+r.actual:"達成日未登録"):r.dates.length>1?"期限要確認":days===null?"":overdue?"期限超過 "+(-days)+"日":"あと "+days+"日",blocked&&!completed?"前提条件未達":"",overdue&&isNow?"期限超過":"",r.phase?phase(r.phase):""].filter(Boolean).join(" · "))+'</small>'+(r.members.length>1?'<p class="sub">元の記録 '+r.members.length+'件を統合表示</p>':"")+milestoneDetail(r,compact)+'</div></li>'}).join("")+'</ol>'+(!shown.length?"<p>マイルストーンを登録してください。</p>":"")+(compact?link("#road","全ロードマップを見る"):'<div class="actions">'+button("new","＋ 目標追加",'data-kind="road"')+button("resetGroups","手動統合を解除")+'</div>')+'<small>現在の重点は達成状況・依存関係から抽出。同じ目標は1件として集計。元の記録は保持し、日程や状態に相違があれば詳細で確認できます。税法合格は大学院より前の順序で表示（実日付は変更しません）。</small></section>';
}
function disclosure(title,html){return '<details class="panel quiet-detail"><summary>'+esc(title)+'</summary>'+html+'</details>'}
function routeSummary() {
  const internal=data.road.find(x=>/異動.*税理士法人/.test(x.title) || x.id==="tax-internal");
  const external=data.road.find(x=>x.id==="tax-external");
  const date=(s,n)=>s?s.slice(0,n).replace("-","年")+(n===7?"月":"年"):"";
  return [
    [date(internal?.plan,7),"グループ内異動を検討","デロイト トーマツ税理士法人"],
    [date(external?.plan,4),"独立系税理士法人へ転職","税務顧問・営業・チーム運営"],
    [date(profile().launch,7),"独立","税務・外部CFO・M&A・国際業務"]
  ].map(([d,t,n])=>[d+" "+t,n]);
}
function routePanel(){
  if(broken)return "";
  if(!data.taxRouteVersion && store.getItem(draftKey))return '<p class="alert">入力中の下書きを保存してから開き直すと、ルートAを反映できます。</p>';
  if(!data.taxRouteVersion)return "";
  return panel("ルートA｜監査から税務へ",dl(routeSummary())+
    '<small>目標時期は仮設定です。異動条件や役職・待遇は面談で確認します。</small>');
}
function home() {
 const p=profile(),all=journeySort(journeyGroups()),t=taxSequence(data);
 const taxReady=t.passed&&t.results.length===1&&t.limit&&t.result<t.limit;
 const blocked=r=>r.parents.some(id=>data.road.find(x=>x.id===id)?.status!=="達成")||(!taxReady&&r.members.some(m=>t.exams.some(x=>x.id===m.id)||m.id===t.admission?.id));
 const actionable=all.filter(r=>r.status!=="達成"&&r.status!=="延期"&&!blocked(r));
 const current=actionable.find(r=>r.status==="進行中")||actionable[0],future=all.find(r=>r.status!=="達成"&&r.status!=="延期"&&(!current||all.indexOf(r)>all.indexOf(current)));
 const focus=p.focus90||p.focus||p.priority||current?.title||"最重要目標を設定";
 const due=p.focusEnd||((current?.dates.length===1)?current.plan:""),days=careerDays(due);
 const dueText=days===null?"期限未設定":days<0?"期限超過 "+(-days)+"日":days===0?"本日期限":"あと "+days+"日";
 const risks=[];
 if(days!==null&&days<0)risks.push("重点目標の期限を見直す");
 if(current?.conflict)risks.push("現在の目標の記録相違を確認");
 if(!t.tax&&!t.pass||!t.limit||!t.expected&&!t.result||t.results.length>1||t.expected&&t.limit&&t.expected>=t.limit&&!taxReady||t.passed&&!taxReady)risks.push("税法合格と大学院の順序・日付を確認");
 const launch=careerDays(p.launch),age=ageAt(today);
 const detail=dl([["年齢",age],["職位",p.title],["現在年収",p.salary!=null?p.salary+"万円":null],["次の目標年収",p.nextSalary],["重要課題",p.issue],["独立目標日",p.launch],["独立まで",launch===null?null:launch+"日"],["今月の優先事項",p.priority],["長期目標",p.mission]])+link("#settings","プロフィール・設定")+ " "+link(money,"Money Plan Lab ↗");
 const complete=all.filter(r=>r.status==="達成").length,percent=all.length?Math.round(100*complete/all.length):null;
 const launchText=launch===null?"未設定":launch<0?"期限超過 "+(-launch)+"日":launch===0?"本日":launch+"日";
 const editFocus=p.id?button("edit","重点目標を編集",'data-kind="profile" data-id="'+esc(p.id)+'"'):link("#settings","初期設定");
 return '<section class="hero focus-hero"><small>'+(data.profile.length?'現在の重点目標':'キャリア設計の初期設定')+'</small><h2>'+esc(data.profile.length?focus:'最初のキャリア計画をつくる')+'</h2><div class="focus-hero-meta"><span>'+esc(phase(p.phase))+'</span><strong>'+esc(dueText)+'</strong></div><div class="career-next"><small>次の行動</small><p>'+esc(!data.profile.length?'プロフィールと目標を登録して、マイルストーンを管理できます。':p.focusAction||"MANAGEMENT & CO.で今日の必須学習を実行する")+'</p></div><a class="btn focus-primary" href="'+esc(data.profile.length?study:"#settings")+'">'+(data.profile.length?"今日の行動を始める":"初期設定を開く")+' <span aria-hidden="true">↗</span></a><div class="focus-edit">'+editFocus+'</div></section>'+
 '<div class="road-shortcuts">'+link('#road','目標と期限')+link('#qual','資格の進捗')+link('#monthly','今月の振り返り')+'</div><section class="panel career-overview"><div class="bar"><div><h2>キャリアの現在地</h2></div><small>'+esc(age||"年齢未設定")+'</small></div><div class="career-kpis">'+[['目標達成',complete+' / '+all.length+'件'],['現在年収',p.salary==null||p.salary===""?"—":fmt(p.salary)+'万円'],['独立まで',launchText]].map(([label,value])=>'<div><small>'+label+'</small><strong>'+esc(value)+'</strong></div>').join("")+'</div><progress aria-label="マイルストーン達成率" value="'+complete+'" max="'+Math.max(1,all.length)+'"></progress><div class="bar career-progress-label"><small>登録マイルストーン達成率</small><b>'+ (percent===null?"—":percent+"%") +'</b></div><div class="career-position-line"><div><small>現在の目標</small><b>'+esc(current?.title||"現在地を設定")+'</b><small>'+esc(current?.plan&&!current.conflict?current.plan:"日程を確認")+'</small></div><div><small>次の到達地点</small><b>'+esc(future?.title||"未設定")+'</b></div></div><a class="btn career-wide" href="#road">ロードマップを見る <span aria-hidden="true">›</span></a></section>'+
 routePanel()+
 '<section class="panel career-check"><h2>'+esc(risks.length?"要確認事項":"学習ペースを確認")+'</h2><p>'+esc(risks[0]||"学習実績と残り時間を確認して計画を見直す")+'</p>'+(risks.length>1?'<details><summary>他の確認事項 '+(risks.length-1)+'件</summary>'+risks.slice(1).map(x=>'<p>'+esc(x)+'</p>').join("")+'</details>':"")+'<div class="actions">'+link(study+"?view=strategy","学習ペース・不足時間を確認")+(risks.some(x=>x.includes("税法")||x.includes("相違"))?link("#road","日程・記録を修正"):"")+'</div><small>学習実績はMANAGEMENT & CO.で確認します。合格確率は推定しません。</small></section>'+
 '<section class="panel career-steps"><h2>キャリア管理の運用手順</h2>'+[['road','現在地・目標期限を確認'],['qual','資格の進捗を更新'],['skills','経験・専門性を記録'],['monthly','月次で計画を振り返る'],['review','四半期の戦略を見直す']].map(([id,label],i)=>'<a href="#'+id+'"><span class="career-step-num">'+(i+1)+'</span><span>'+label+'</span><span aria-hidden="true">›</span></a>').join("")+'</section>'+
 disclosure("90日目標・達成条件・レビュー",careerFocus(p))+
 disclosure("資格・キャリア・資金の詳細",detail+link("#qual","資格一覧")+" "+link("#decision","意思決定"))+
 disclosure("目標までの残り日数",careerCountdown(p));

}
const display = (t, v) =>
  t === "phase"
    ? phase(v)
    : t === "parent"
      ? data.road.find((r) => r.id === v)?.title
      : v;
function collection(k, rows = data[k]) {
  return (
    '<section class="career-collection"><div class="bar collection-head"><h2>' +
    esc(titles[k]) +
    "</h2>" +
    button("new", "＋ 追加", 'data-kind="' + k + '"') +
    "</div>" +
    (!rows.length ? '<p class="sub">該当する登録はありません。</p>' : "") +
    rows
      .map((r) => {
        let sub =
          k === "road"
            ? [r.plan, ageAt(r.plan), r.status, r.period]
            : k === "skills"
              ? [
                  r.level ? "現在 Lv." + r.level[0] : "未評価",
                  r.goal ? "目標 Lv." + r.goal[0] : "",
                ]
              : k === "market"
                ? [
                    r.role,
                    r.eligible,
                    !r.checked ||
                    Date.parse(today) - Date.parse(r.checked) > 90 * 864e5
                      ? "掲載情報を再確認"
                      : "",
                  ]
                : k === "decision"
                  ? [
                      score(r, data.weights) === null
                        ? "未評価あり"
                        : fmt(score(r, data.weights)) + " / 5",
                      r.eligible === "不足" ? "必須条件に不足" : "",
                    ]
                  : k === "qual"
                    ? [r.type, r.status]
                    : [r.age, r.year, r.status, r.type, r.scenario].filter(
                        Boolean,
                      );
        return (
          '<details class="record"><summary><span class="record-main"><b>' +
          esc(r.title) +
          "</b><small>" +
          esc(sub.filter(Boolean).join(" · ")) +
          '</small></span><span class="record-arrow" aria-hidden="true">›</span></summary>' +
          dl(
            forms[k]
              .filter(([f]) => f !== "title" && r[f] !== "" && r[f] != null)
              .map(([f, l, t]) => [l, display(t, r[f])]),
          ) +
          (k === "market" && r.url ? link(r.url, "求人情報を開く") : "") +
          (k === "business" ? modelSummary(r) : "") +
          '<div class="actions">' +
          button(
            "edit",
            "編集",
            'data-kind="' + k + '" data-id="' + r.id + '"',
          ) +
          (k === "road"
            ? button("child", "関連目標へ展開", 'data-id="' + r.id + '"')
            : "") +
          button(
            "remove",
            "削除",
            'data-kind="' + k + '" data-id="' + r.id + '"',
          ) +
          "</div></details>"
        );
      })
      .join("") +
    "</section>"
  );
}
function modelSummary(r) {
  const b = business(r);
  return b
    ? dl([
        ["年間売上", fmt(b.sales) + "万円"],
        ["月平均売上", fmt(b.monthly) + "万円"],
        ["年間経費", fmt(b.cost) + "万円"],
        ["税引前事業利益", fmt(b.profit) + "万円"],
        ["損益分岐点売上", b.be == null ? "算定不能" : fmt(b.be) + "万円"],
        ["月間必要／可能時間", fmt(b.load) + " / " + fmt(b.cap)],
        [
          "稼働判定",
          b.load == null || b.cap == null
            ? "未確認"
            : b.load > b.cap
              ? "注意：稼働能力を超過"
              : "稼働範囲内",
        ],
      ])
    : "<p>売上・経費の条件を入力してください。</p>";
}
function forecast() {
  let rows = [...data.income].sort((a, b) => a.year - b.year);
  let sc = ["保守的", "標準", "積極的"];
  function amount(r) {
    if (r.type === "予測" && r.kind === "給与年収") {
      let periods = data.pay.filter(
        (p) => p.year == r.year && p.scenario === r.scenario,
      );
      if (periods.length)
        return periods.every((p) => payroll(p) !== null)
          ? periods.reduce((s, p) => s + payroll(p), 0)
          : null;
    }
    return r.gross !== "" && r.gross != null ? +r.gross : null;
  }
  return (
    panel(
      "年別比較（万円）",
      table(
        ["年", "区分", "種類", ...sc],
        Array.from(
          new Set(rows.map((r) => [r.year, r.type, r.kind].join("/"))),
        ).map((key) => {
          let set = rows.filter(
            (r) => [r.year, r.type, r.kind].join("/") === key,
          );
          return [
            ...key.split("/"),
            ...sc.map((s) => {
              let r = set.find((x) => x.scenario === s);
              return r ? fmt(amount(r)) : "—";
            }),
          ];
        }),
      ),
    ) +
    panel(
      "概算手取り・年間貯蓄可能額",
      table(
        ["対象", "額面・所得", "仮定負担率", "概算手取り", "貯蓄可能額"],
        rows.map((r) => {
          let g = amount(r),
            net =
              g == null || r.rate == null || r.rate === ""
                ? null
                : g * (1 - r.rate / 100);
          return [
            r.year + " " + r.title + " " + (r.scenario || ""),
            fmt(g),
            r.rate == null || r.rate === "" ? "未設定" : r.rate + "%",
            fmt(net),
            fmt(
              net == null || r.expense == null || r.expense === ""
                ? null
                : net - r.expense,
            ),
          ];
        }),
      ),
    ) +
    '<p class="sub">給与予測は登録した期間の月給・手当と按分賞与の合計。手取りは入力した一律負担率による概算です。支出に年間生活費を入力すると貯蓄可能額を表示します。</p>' +
    collection("income", rows) +
    collection("pay") +
    link(money, "Money Plan Lab ↗")
  );
}
function ageAt(day) {
  const b = profile().birth;
  if (!b || !day) return "";
  return (
    Number(day.slice(0, 4)) -
    Number(b.slice(0, 4)) -
    Number(day.slice(5) < b.slice(5)) +
    "歳"
  );
}
function roadmap() {
  let rows = [...data.road].sort((a, b) =>
    (a.plan || "9999").localeCompare(b.plan || "9999"),
  );
  let tags = [
    ...new Set(
      rows
        .flatMap((r) => [
          ageAt(r.plan),
          r.plan?.slice(0, 4),
          r.phase ? phase(r.phase) : "",
          r.period,
        ])
        .filter(Boolean),
    ),
  ];
  return (
    '<label>年齢・年・フェーズ・目標単位<select id="filter"><option value="">すべて</option>' +
    tags
      .map(
        (v) =>
          "<option " +
          (filter === v ? "selected" : "") +
          ">" +
          esc(v) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    milestoneTimeline(rows.filter(r=>!filter||[ageAt(r.plan),r.plan?.slice(0,4),phase(r.phase),r.period].includes(filter))) + disclosure("税法合格 → 大学院受験の条件・日程設定",taxSequencePanel()) +
    disclosure("フェーズ・長期計画",collection("phases")) +
    (data.milestonePlanHistory?.length?disclosure("税法日程の変更前記録",data.milestonePlanHistory.map(x=>'<details><summary>'+esc(x.date+" "+x.reason)+'</summary><pre class="archive-json">'+esc(JSON.stringify({road:x.road,qual:x.qual},null,2))+'</pre></details>').join("")):"") +
    disclosure(
      "計画変更履歴",
      data.history
        .slice()
        .reverse()
        .map((x) => "<p>" + esc(x) + "</p>")
        .join("") || "変更履歴はありません。",
    )
  );
}
function settings() {
  return (
    disclosure("使い方・仕様書 ／ v13 · 2026年12月22日",
      "<p>ルートAに対応。対象の旧計画は初回起動・取り込み時に一度だけ更新します。ロードマップで異動・転職の仮日付を編集できます。以前の求人や比較案、実績は保持します。</p><p>端末の移行前の控えは下のボタンで保存できます。古い計画を復元すると再びルートAを適用します。クラウド取り込み後に互換変換の案内が出たら、内容を確認して同期を再開してください。学習・家計の詳細は各連携JSONで手動更新します。金額未設定の資金項目は空欄で書き出します。</p>") +
    panel(
      "端末内データ",
      '<p>初期データ・バックアップはこの端末に取り込みます。復元は全体を置換します。ファイルには個人情報が含まれます。</p><div class="actions">' +
        button("import", "初期データ・復元") +
        button("backup", "バックアップ保存") +
        (store.getItem(backupKey)?button("previousRoute","移行前の控えを保存"):"") +
        "</div>",
    ) +
    panel(
      "アプリ間の手動連携",
      '<div class="actions">' +
        button("focus", "Study OS 用に書き出す") +
        button("finance", "Money Plan Lab 用に書き出す") +
        "</div>",
    ) +
    (data.profile.length
      ? collection("profile", data.profile).replace(
          button("new", "＋ 追加", 'data-kind="profile"'),
          "",
        )
      : collection("profile")) +
    collection("funds")
  );
}
function screen(r) {
  switch (r) {
    case "home":
      return home();
    case "road":
      return routePanel()+roadmap();
    case "more":
      return '<section class="panel career-menu"><p class="kicker">MANAGEMENT TOOLS</p>'+[
        ["qual","資格・登録要件","Qualification"],
        ["decision","キャリア選択の比較","Decision"],
        ["income","年収・所得の見通し","Income"],
        ["prep","独立準備・事業モデル","Independence"],
        ["monthly","月次レビュー","Monthly review"],
        ["review","四半期レビュー","Quarterly review"],
        ["settings","設定・バックアップ","Settings"]
      ].map(([id,label,en])=>'<a href="#'+id+'"><span><b>'+label+'</b><small>'+en+'</small></span><span aria-hidden="true">›</span></a>').join("")+'</section>';
    case "settings":
      return settings();
    case "skills":
      return (
        '<p class="sub">担当業務と成果は匿名で記録してください。クライアント名・監査調書・未公開情報は入力しないでください。</p>' +
        collection("skills")
      );
    case "market":
      return (
        (data.taxRouteVersion ? panel("ルートAの比較条件","<p>グループ内の税務部門と、独立前に経験を積む税理士法人を段階別に比較。年収、職位、繁忙期の残業、在宅勤務、顧客と直接話せる範囲を確認します。</p><small>求人未確認の候補を含みます。過去の調査結果は比較用です。</small>") : "") +
        '<div class="actions">' +
        button("marketPrompt", "求人調査プロンプト") +
        button("jobs", "調査JSONを取り込む") +
        "</div>" +
        disclosure(
          "求人比較（万円）",
          table(
            ["企業", "掲載年収", "想定", "内定", "応募条件", "不足"],
            data.market.map((r) => [
              r.title,
              fmt(r.m0) + "〜" + fmt(r.m1),
              fmt(r.m2),
              fmt(r.m3),
              r.eligible,
              r.gap,
            ]),
          ),
        ) +
        collection("market")
      );
    case "decision":
      return (
        routePanel()+
        panel(
          "評価の比較",
          table(
            ["シナリオ", "加重平均 / 5", "意思決定ゲート", "再検討日"],
            data.decision.map((r) => [
              r.title,
              fmt(score(r, data.weights)),
              gateStatus(r),
              r.gateDate || "未設定",
            ]),
          ),
        ) +
        button("weights", "評価ウェイトを変更") +
        collection("decision")
      );
    case "income":
      return forecast();
    case "prep":
      return (
        collection(
          "funds",
          data.funds.filter((r) => r.type === "開業資金"),
        ) +
        collection("business") +
        collection("prep")
      );
    case "monthly":
      return '<p class="sub">Study OSの実績・目標の見込みを確認し、優先事項を一つ決めてください。</p>' + link(study+"?view=strategy","Study OSの目標管理 ↗") + collection("monthly");
    case "review":
      return (
        button("reviewPrompt", "レビュー共有プロンプト") +
        disclosure(
          "四半期比較",
          table(
            ["項目", ...data.review.map((r) => r.title)],
            forms.review
              .slice(1)
              .map(([k, l]) => [l, ...data.review.map((r) => r[k])]),
          ),
        ) +
        collection("review")
      );
    default:
      return collection("qual") + disclosure("税法合格・大学院受験の条件",taxSequencePanel());
  }
}
const routeLabels={home:"ホーム",road:"ロードマップ",skills:"専門性",market:"転職・市場",more:"その他",qual:"資格・登録要件",decision:"意思決定",income:"年収・所得",prep:"独立準備",review:"四半期レビュー",monthly:"月次レビュー",settings:"設定・バックアップ"};
const navIcons={home:"M3 11l9-8 9 8 M5 10v11h5v-7h4v7h5V10",road:"M5 4v16 M5 6h13l-3 4 3 4H5 M5 18h10",skills:"M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",market:"M3 7h18v13H3z M8 7V4h8v3 M3 12h18 M10 12v2h4v-2",more:"M4 5h6v6H4z M14 5h6v6h-6z M4 15h6v6H4z M14 15h6v6h-6z"};
function render(){
 const r=route(),active=nav.some(([id])=>id===r)?r:"more";
 document.body.dataset.route=r;
 app.innerHTML='<div class="career-page-heading"><div><p class="kicker">PERSONAL STRATEGY OFFICE</p><h1>'+esc(routeLabels[r])+'</h1><small>'+esc(titlesEn[r])+'</small></div>'+(active==="more"&&r!=="more"?'<a class="btn career-back" href="#more">‹ その他</a>':"")+'</div>'+
 (broken?'<p class="alert">保存データを読み込めません。元データを書き出してから復元してください。</p>':"")+screen(r);
 $("#nav").innerHTML=nav.map(([id,t])=>'<a class="'+(active===id?"on":"")+'" '+(active===id?'aria-current="page"':"")+' href="#'+id+'"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+navIcons[id]+'"/></svg><span>'+esc(t)+'</span></a>').join("");
 if($("#filter"))$("#filter").onchange=e=>{filter=e.target.value;render()};
}

function upgradePlan(next) {
  if (!migrateTaxRoute(next)) return false;
  valid(next);
  return true;
}
function save(next, restore = false) {
  if (broken && !restore) throw Error("設定から復元してください");
  valid(next);
  if (store.getItem(key) !== raw)
    throw Error("別画面で変更されています。再読み込みしてください。");
  if (restore && !next.taxRouteVersion) {
    const previous=JSON.stringify(next);
    if (upgradePlan(next) && !store.getItem(backupKey)) store.setItem(backupKey,previous);
  }
  let json = JSON.stringify(next);
  store.setItem(key, json);
  data = next;
  raw = json;
  broken = false;
  render();
  window.dispatchEvent(new Event("personal-os-saved"));
}
function exportFile(name, value) {
  const url = URL.createObjectURL(
      new Blob(
        [typeof value === "string" ? value : JSON.stringify(value, null, 2)],
        { type: "application/json" },
      ),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
async function choose() {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json,application/json";
  return new Promise((res, rej) => {
    input.onchange = async () => {
      try {
        res(JSON.parse(await input.files[0].text()));
      } catch {
        rej(Error("JSONを読み込めません"));
      }
    };
    input.oncancel = () => res(null);
    input.click();
  });
}
function inputFor(k, r, [f, l, t]) {
  const v = r[f] ?? "",
    options =
      t === "phase"
        ? data.phases.map((p) => [p.id, p.title])
        : t === "parent"
          ? data.road
              .filter((p) => k !== "road" || p.id !== r.id)
              .map((p) => [p.id, p.title])
          : t?.includes("|")
            ? t.split("|").map((x) => [x, x])
            : null;
  let out;
  if (options)
    out =
      '<select name="' +
      f +
      '"><option value="">未設定</option>' +
      options
        .map(
          ([val, txt]) =>
            '<option value="' +
            esc(val) +
            '" ' +
            (val === String(v) ? "selected" : "") +
            ">" +
            esc(txt) +
            "</option>",
        )
        .join("") +
      "</select>";
  else if (t === "memo")
    out = '<textarea name="' + f + '">' + esc(v) + "</textarea>";
  else {
    let numeric = ["num", "int", "year", "month", "pct"].includes(t);
    out =
      '<input name="' +
      f +
      '" type="' +
      (numeric ? "number" : t || "text") +
      '" value="' +
      esc(v) +
      '" ' +
      (f === "title" ? "required" : "") +
      (numeric
        ? ' step="' + (["int", "month", "year"].includes(t) ? "1" : "any") + '"'
        : "") +
      ">";
  }
  return "<label>" + esc(l) + out + "</label>";
}
function show(html) {
  dialog.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function edit(k, id, parent) {
  let r = structuredClone(
    data[k].find((x) => x.id === id) || {
      id: crypto.randomUUID(),
      title: k === "review" ? quarter : k === "monthly" ? today.slice(0,7) : "",
      ...(parent
        ? {
            parent: parent.id,
            phase: parent.phase,
            period: { 年間: "四半期", 四半期: "月間" }[parent.period] || "年間",
            plan: parent.plan,
            fixed: "固定",
          }
        : {}),
    },
  );
  let draft;
  try {
    draft = JSON.parse(store.getItem(draftKey));
  } catch {}
  if (
    draft?.k === k &&
    draft.original === String(id || "") &&
    draft.base === raw &&
    confirm("自動保存した入力途中の内容を開きますか？")
  )
    r = draft.row;
  openEditor = { k, r, original: id };
  show(
    '<form id="entry"><h2>' +
      titles[k] +
      "の編集</h2>" +
      forms[k].map((f) => inputFor(k, r, f)).join("") +
      '<div class="actions"><button>変更を確認</button><button type="button" data-action="close">閉じる</button></div></form>',
  );
  const form = $("#entry"),
    read = () => ({ ...r, ...Object.fromEntries(new FormData(form)) });
  form.oninput = () => {
    try {
      store.setItem(
        draftKey,
        JSON.stringify({
          k,
          original: String(id || ""),
          base: raw,
          row: read(),
        }),
      );
    } catch {
      alert("下書きを保存できません");
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      const row = read(),
        n = structuredClone(data),
        idx = n[k].findIndex((x) => x.id === row.id);
      if (idx < 0) n[k].push(row);
      else n[k][idx] = row;
      if (k === "qual" && row.link) {
        const target = n.road.find((x) => x.id === row.link);
        if (row.actual !== r.actual || row.plan !== r.plan) {
          target.actual = row.actual;
          target.plan = row.plan || target.plan;
          if (row.actual) target.status = "達成";
          else if (r.actual) target.status = "進行中";
        }
      }
      valid(n);
      let changes = n.road.flatMap((x) => {
        const old = data.road.find((y) => y.id === x.id);
        return old && (old.plan !== x.plan || old.actual !== x.actual)
          ? [
              x.title +
                "：" +
                (old.plan || "—") +
                " → " +
                (x.plan || "—") +
                "（実績 " +
                (x.actual || "—") +
                "）",
            ]
          : [];
      });
      if (
        !confirm([row.title + " の変更を保存しますか？", ...changes].join("\n"))
      )
        return;
      if (k === "road" || k === "phases" || changes.length)
        n.history.push(
          today + " " + row.title + " " + (changes.join(" / ") || "計画を更新"),
        );
      save(n);
      store.removeItem(draftKey);
      dialog.close();
    } catch (err) {
      alert(err.message);
    }
  };
}
function promptView(txt) {
  show(
    '<h2>共有する内容を確認</h2><textarea id="promptText" rows="12">' +
      esc(txt) +
      '</textarea><div class="actions">' +
      button("copy", "コピー") +
      button("close", "閉じる") +
      "</div>",
  );
}
async function action(a, k, id) {
  switch (a) {
    case "adjustTax":
      adjustTaxPlan();
      break;
    case "mergeRoad":
      mergeRoad(id);
      break;
    case "resetGroups":
      resetManualGroups();
      break;
    case "taxPlan":
      addTaxPlan();
      break;
    case "close":
      dialog.close();
      break;
    case "child":
      edit(
        "road",
        undefined,
        data.road.find((r) => r.id === id),
      );
      break;
    case "new":
    case "edit":
      edit(k, id);
      break;
    case "remove": {
      let n = structuredClone(data),
        r = n[k].find((x) => x.id === id);
      if (!confirm(r.title + " を削除しますか？")) return;
      n[k] = n[k].filter((x) => x.id !== id);
      if (k === "road" || k === "phases")
        n.history.push(today + " " + r.title + " を削除");
      save(n);
      break;
    }
    case "previousRoute":
      exportFile("career-before-route-a",store.getItem(backupKey));
      break;
    case "backup":
      exportFile("career-os-backup-" + today, broken ? raw : data);
      break;
    case "import": {
      const n = await choose();
      if (!n) return;
      valid(n);
      if (
        confirm(
          "現在のCAREER OS全体を、目標" +
            n.road.length +
            "件・資格" +
            n.qual.length +
            "件を含むファイルで置き換えますか？",
        )
      )
        save(n, true);
      break;
    }
    case "jobs": {
      const f = await choose();
      if (!f) return;
      if (f.schema !== "career-market-v1" || !Array.isArray(f.jobs))
        throw Error("求人JSONの形式が異なります");
      const n = structuredClone(data);
      for (const j of f.jobs) {
        if (!j.url) throw Error("求人URLが必要です");
        if (!n.market.some((x) => x.url === j.url))
          n.market.push({ ...j, id: crypto.randomUUID() });
      }
      valid(n);
      if (confirm(n.market.length - data.market.length + "件を追加しますか？"))
        save(n);
      break;
    }
    case "marketPrompt":
      promptView(
        "公開中の求人を企業公式採用ページで確認し、出典URL・確認日を付けてください。対象：" +
          (data.taxRouteVersion ? "デロイト トーマツ税理士法人の法人税務・M&A税務・組織再編・国際税務、AGS税理士法人、税理士法人 山田＆パートナーズ、アタックス税理士法人の税務顧問・管理職候補。年収・職位・繁忙期の残業・在宅勤務・顧客対応も比較。社内異動の条件は外部求人から推測しない" : data.market.map((x) => x.title).join("、")) +
          '。未確認は空欄。金額は万円。応募条件は本人の適合を確認できなければ未確認。形式 {"schema":"career-market-v1","jobs":[...]}。各求人のキー：' +
          forms.market
            .map(
              ([f, l, t]) =>
                f + "=" + l + (t?.includes("|") ? "（" + t + "）" : ""),
            )
            .join("、"),
      );
      break;
    case "reviewPrompt":
      promptView(
        (data.taxRouteVersion ? routeLabel+"。法人税務・組織再編・顧客提案・マネジメントの経験と待遇、働き方を重視。\n":"")+
        "次の四半期レビューを比較し、独立目標に向けた優先事項と延期候補を根拠付きで検討してください。\n" +
          data.review
            .map((r) =>
              forms.review
                .map(([f, l]) => l + "：" + (r[f] || "未記入"))
                .join("\n"),
            )
            .join("\n\n"),
      );
      break;
    case "copy":
      await navigator.clipboard.writeText($("#promptText").value);
      break;
    case "weights":
      show(
        '<form id="weightForm"><h2>評価ウェイト（合計100%）</h2>' +
          axes
            .map((v, i) =>
              inputFor("", { w: data.weights[i] }, ["w", v, "pct"]),
            )
            .join("") +
          "<button>保存</button> " +
          button("close", "閉じる", 'type="button"') +
          "</form>",
      );
      $("#weightForm").onsubmit = (e) => {
        e.preventDefault();
        try {
          let n = structuredClone(data);
          n.weights = new FormData(e.target).getAll("w").map(Number);
          save(n);
          dialog.close();
        } catch (err) {
          alert(err.message);
        }
      };
      break;
    case "focus":
      exportFile("career-focus", {
        schema: "career-focus-v1",
        taxRoute: data.taxRouteVersion ? routeSummary() : undefined,
        phase: phase(profile().phase),
        qualification: profile().focus || "",
        milestone: next() ? [next().plan, next().title].join(" ") : "",
        updated: today,
        focus90: {title:profile().focus90||profile().priority||"",end:profile().focusEnd||""},
      });
      break;
    case "finance":
      exportFile("career-finance", {
        schema: "career-finance-v1",
        taxRoute: data.taxRouteVersion ? routeSummary() : undefined,
        updated: today,
        items: [
          ...data.funds.map((r) => [r.title, r.type || "資金計画", r.target ?? ""]),
          ...data.qual
            .filter((r) => r.cost !== "" && r.cost != null)
            .map((r) => [r.title, "資格費用", r.cost / 10000]),
          ...data.income
            .filter((r) => r.gross !== "" && r.gross != null)
            .map((r) => [
              r.year + " " + r.title,
              r.kind + " " + r.type,
              r.gross,
            ]),
          ...data.pay
            .filter((r) => payroll(r) !== null)
            .flatMap((r) => [
              [r.year + " " + r.title, "給与期間の額面", payroll(r)],
              [r.year + " " + r.title, "賞与予定", (r.bonus * r.share) / 100],
            ]),
        ],
      });
      break;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (b)
    action(b.dataset.action, b.dataset.kind, b.dataset.id).catch((err) =>
      alert(err.message),
    );
});
window.addEventListener("hashchange", () => {
  filter = "";
  render();
  window.scrollTo(0, 0);
});
window.addEventListener("storage", (e) => {
  if (e.key === key && !dialog.open) location.reload();
});
const beforeUpgrade=raw;
if(raw&&!broken){
 try{
  const prev=JSON.parse(raw);
  if((!prev.tcpJuly2027Migrated||!prev.hybridMarch2027Migrated)&&!store.getItem(draftKey)&&store.getItem(key)===raw){
   store.setItem(key+'-before-hybrid-march-2027',raw);
   const updated=JSON.stringify(data);store.setItem(key,updated);raw=updated;
  }
 }catch(e){console.warn("TCP date migration not persisted",e)}
}
let migrationWarning="";
if (raw && !broken && !data.taxRouteVersion && !store.getItem(draftKey)) {
  try {
    const next=structuredClone(data);
    if(upgradePlan(next)){
      if(store.getItem(key)!==raw) throw Error("更新競合");
      if(!store.getItem(backupKey))store.setItem(backupKey,beforeUpgrade);
      const json=JSON.stringify(next);
      store.setItem(key,json);
      data=next;
      raw=json;
    }
  } catch {
    migrationWarning="ルートAを保存できません。端末の空き容量と他の画面での編集を確認して開き直してください。";
  }
}
render();
if(migrationWarning){const p=document.createElement("p");p.className="alert";p.textContent=migrationWarning;app.before(p)}
import("../personal-cloud-sync.mjs?v=62").then(({mountPersonalSync})=>mountPersonalSync({
 scope:"career",
 read:()=>{if(broken||store.getItem(key)!==raw)throw Error("端末データを再読み込みしてください。");return structuredClone(data)},
 validate:v=>{valid(structuredClone(v));},
 empty:v=>!Object.keys(forms).some(k=>Array.isArray(v[k])&&v[k].length),
 safe:()=>!broken&&!dialog.open&&!store.getItem(draftKey)&&!document.activeElement?.closest("#app input,#app select,#app textarea,#app [contenteditable]"),
 autoPull:()=>route()==="home"&&!store.getItem(draftKey),
 openSettings:()=>{location.hash="#settings"},
 apply:v=>{if(store.getItem(draftKey))throw Error("入力途中の下書きがあります。保存してから取り込んでください。");save(v,true)},
 mount:root=>{app.after(root);const update=()=>{root.hidden=route()!=="settings"};window.addEventListener("hashchange",update);update()}
})).catch(e=>console.warn("Cloud sync unavailable; local data retained",e));
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then(reg=>{document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{})});navigator.serviceWorker.addEventListener("controllerchange",()=>{if(document.getElementById("careerUpdate"))return;const b=document.createElement("button");b.id="careerUpdate";b.textContent="更新版を開く";b.onclick=()=>location.reload();document.querySelector("header").append(b)})})
    .catch(() => {});
