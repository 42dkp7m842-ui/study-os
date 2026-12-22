// Career template. Read dates from the saved plan, never from a public profile.
const internal = "デロイト トーマツ税理士法人";
const external = ["AGS税理士法人", "税理士法人 山田＆パートナーズ", "アタックス税理士法人"];
const work = "法人税務を軸に、M&A税務・組織再編・国際税務の経験を積む。";
const compare = "年収・職位、昇格基準、繁忙期の残業、在宅勤務、顧客対応とチーム運営の範囲を確認。";
export const routeLabel = "ルートA｜監査法人 → グループ内の税理士法人 → 独立系税理士法人 → 独立";
const byId = (list, ...ids) => list.find(x => ids.includes(x.id));
const pending = x => x && !x.actual && x.status !== "達成";
function add(list, row) {
  if (!list.some(x => x.id === row.id || x.title === row.title)) list.push(row);
}
function first(list, ids) {
  const order = x => ids.includes(x.id) ? ids.indexOf(x.id) : ids.length;
  list.sort((a,b) => order(a)-order(b));
}
function append(row, key, note) {
  if (row && !String(row[key] || "").includes(note)) row[key] = [row[key],note].filter(Boolean).join(" ");
}

export function migrateTaxRoute(s) {
  if (s.taxRouteVersion) return false;
  const check = byId(s.road,"career-check","road11");
  const pro = byId(s.phases,"professional","p2");
  const qual = byId(s.phases,"qualification","p3");
  const adv = byId(s.phases,"specialization","p4");
  const prep = byId(s.phases,"pre-independence","p5");
  const old = byId(s.decision,"decision-cfo","decision4");
  const profile = s.profile[0];
  // Only upgrade the two supported legacy templates. Do not seed empty sync clients.
  if (!((pro && adv && old && /CFO/.test(old.title)) ||
        (old && /CFO/.test(old.title) && /トーマツ/.test(profile?.title || "")) ||
        (check && /転職/.test(check.title) && /トーマツ/.test(profile?.title || "")))) return false;
  const year = Number(check?.plan?.slice(0,4) || pro?.start || 0);
  const launch = Number(profile?.launch?.slice(0,4) || prep?.end || 0);
  const move = year ? year + 4 : (launch ? launch - 4 : 0);
  const endOf = y => y >= 1000 && y <= 9999 ? y+"-12-31" : "";
  const mid = "グループ内異動を検討｜" + internal;
  const later = "独立系税理士法人への転職を目指す";
  const midNote = "監査スタッフ昇進後、異動・転籍の可否、給与・職位の扱い、配属と大学院の両立を確認。"+work;
  const laterNote = "管理職候補として税務顧問、経営者への提案、見積もり・育成を担当できるか比較。"+compare+" 年末は仮の確認期限。";
  const milestone = (id,title,plan,phase,notes) =>
    add(s.road,{id,title,plan,phase:phase?.id || "",notes,status:"未着手",fixed:"固定",period:"マイルストーン"});
  if (pending(check) && /転職|異動/.test(check.title)) {
    check.title = mid;
    check.notes = (check.notes || "").replace(/財務・CFOコンサル第一候補。?/g,"").replace(/\d+年\d+月以降かつスタッフ昇進状況・大学院との両立を確認。/g,"");
    append(check,"notes",midNote);
  } else if (!s.road.some(x=>/税理士法人.*異動|異動.*税理士法人/.test(x.title))) {
    milestone("tax-internal",mid,check?.plan || endOf(year),pro,midNote);
  }
  const review = byId(s.road,"road14");
  if (pending(review) && /CFO.*転職/.test(review.title)) {
    review.title = "法人税務の主担当・レビュー経験を棚卸し";
    append(review,"notes","税務顧問・税務DDの担当範囲を整理し、独立系税理士法人への転職に備える。");
    if (qual) review.phase = qual.id;
  }
  if (!s.road.some(x=>/独立系税理士法人.*転職/.test(x.title)))
    milestone("tax-external",later,endOf(move),adv,laterNote);
  const expert = byId(s.road,"expert");
  if (pending(expert) && /財務・CFO領域の高度専門性/.test(expert.title)) {
    expert.title = "税務顧問の主担当・提案・チーム運営を経験";
    expert.notes = (expert.notes || "").replace(/\d+〜\d+年目安。財務DD・企業価値評価・経営管理・財務戦略・顧客対応。/g,"");
    append(expert,"notes","顧問先への提案・報酬交渉・案件採算・後輩のレビューを経験。外部CFO支援にもつなげる。");
  }
  if (pro) {
    pro.title = "PROFESSIONAL｜監査から税務へ";
    pro.notes = (pro.notes||"").replace("転職市場調査","グループ内異動の相談").replace("好条件のオファーを検討。","");
    append(pro,"notes",midNote);
  }
  if (qual) {
    qual.title = "QUALIFICATION｜税務実務と税理士登録";
    append(qual,"notes",work+" 申告書の作成・レビューと顧客への説明を経験する。");
  }
  if (adv) {
    adv.title = "SPECIALIZATION｜独立系税理士法人";
    if (move && move <= +adv.end && +adv.start === move-1) {
      adv.start = move;
      if (adv.age === "30〜33歳") adv.age = "31〜33歳";
    }
    adv.notes = (adv.notes||"").replace(/財務・CFOコンサルを第一候補。FAS、財務DD、企業価値評価、顧客対応。転職時期は[0-9]+年[0-9]+月以降|CFO支援、財務DD、企業価値評価、資金調達、財務モデリング、事業計画、経営戦略、国際税務・会計、顧客対応を経験。/g,"");
    append(adv,"notes",laterNote);
  }
  append(prep,"notes","独立系税理士法人で顧客獲得・報酬交渉・採算管理・人材育成を経験する。");
  for (const row of s.decision) {
    if (row.id==="decision-stay" && row.reason==="基盤形成の現行ルート") row.reason="異動までの監査実務とスタッフ昇進を重視";
    if (row.id === "decision1" && row.title.startsWith("A｜")) row.title = "旧案｜"+row.title.slice(2);
    if (/^(decision-cfo|decision-fas|decision3|decision4)$/.test(row.id))
      row.reason = (row.reason||"").replace(/\d{4}年\d+月以降の第一候補|^有力候補$/g,"比較用（ルートAの経由先には含めない）");
  }
  const tax = byId(s.decision,"decision-tax","decision5");
  if (tax && /BIG4税理士法人/.test(tax.title) && !tax.result && !tax.s0) {
    tax.title = mid;
    if (tax.reason === "有力候補") tax.reason = "";
    append(tax,"reason",midNote);
  }
  add(s.decision,{id:"tax-internal",title:mid,reason:midNote,eligible:"未確認"});
  add(s.decision,{id:"tax-external",title:later,reason:laterNote,eligible:"未確認"});
  first(s.decision,[s.decision.find(x=>x.title===mid)?.id,"tax-external"]);
  const targets = [internal,...external];
  const ids = [];
  for (const [i,title] of targets.entries()) {
    const name = title.replace(/税理士法人|\s/g,"");
    const match = s.market.find(x=>!x.url && x.title.replace(/税理士法人|\s/g,"")===name);
    if (match) {
      ids.push(match.id);
      if(!match.role) match.role = i ? "マネージャー候補" : "グループ内異動候補";
      continue;
    }
    const id = "tax-candidate-"+i;
    add(s.market,{id,title,dept:i?"法人税務・経営支援":"法人税務・M&A税務",role:i?"マネージャー候補":"グループ内異動候補",open:"未確認",eligible:"未確認",notes:"希望条件。募集・採用・待遇は未確認。"+compare});
    ids.push(id);
  }
  first(s.market,ids);
  for (const [i,title,task] of [
    [1,"法人税務","申告・税務調査対応・顧問先への説明・レビュー"],
    [2,"M&A税務・組織再編","税務DD、再編の税務論点と取引条件を整理"],
    [3,"国際税務","海外取引の課税関係を調査し、英語で説明"],
    [4,"顧客開拓・案件管理","提案・報酬交渉・採算管理・チーム育成"]
  ]) {
    const skill=s.skills.find(x=>x.title===title);
    if (skill) { if (!skill.actual) append(skill,"work",task); }
    else add(s.skills,{id:"tax-skill-"+i,title,work:task});
  }
  for (const x of s.skills) if (!x.actual && /^(財務DD|バリュエーション|経営管理・CFO業務)$/.test(x.title))
    x.work=(x.work||"").replace(/^高。/,"独立後の補完スキル。");
  first(s.skills,s.skills.filter(x=>/法人税務|国内税務|M&A税務|国際税務|顧客開拓/.test(x.title)).map(x=>x.id));
  s.taxRouteVersion = 1;
  s.history.push("2026-12-22 "+routeLabel+"。求人と過去の比較案は参考用に保持。");
  return true;
}
