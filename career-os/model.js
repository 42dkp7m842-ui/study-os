export const axes = [
  "独立後への貢献",
  "資格・大学院との両立",
  "専門性",
  "顧客対応",
  "年収・待遇",
  "生活の持続可能性",
  "ブランド・海外勤務",
];
export const defaultWeights = [30, 25, 15, 10, 10, 5, 5];
export const titles = {
  profile: "プロフィール",
  phases: "フェーズ",
  road: "マイルストーン",
  qual: "資格・要件",
  skills: "専門性",
  market: "求人候補",
  decision: "意思決定",
  income: "年収・所得",
  pay: "給与期間",
  prep: "独立準備",
  business: "事業モデル",
  review: "四半期レビュー",
  monthly: "月次レビュー",
  funds: "資金計画",
};
const states = "未着手|進行中|達成|延期";
const levels =
  "1 基礎知識|2 補助業務|3 指導下で遂行|4 単独で遂行|5 指導・レビュー";
export const forms = {
  profile: [
    ["title", "現在の職位"],
    ["birth", "生年月日", "date"],
    ["launch", "独立目標日", "date"],
    ["phase", "現在のフェーズ", "phase"],
    ["salary", "現在年収（万円）", "num"],
    ["nextSalary", "次の目標年収（万円）"],
    ["priority", "今月の優先事項", "memo"],
    ["issue", "重要課題", "memo"],
    ["focus", "最重要資格目標"],
    ["mission", "事業領域・長期目標", "memo"],
    ["focus90", "90日間の最重要目標"],
    ["focusStart", "重点期間の開始日", "date"],
    ["focusEnd", "重点目標の期限", "date"],
    ["focusMeasure", "達成条件・測定指標", "memo"],
    ["focusAction", "今週の具体的な行動", "memo"],
    ["notNow", "今はやらないこと", "memo"],
  ],
  phases: [
    ["title", "フェーズ名"],
    ["start", "開始年", "year"],
    ["end", "終了年", "year"],
    ["age", "年齢帯"],
    ["target", "所得目標・種類"],
    ["notes", "到達目標", "memo"],
  ],
  road: [
    ["title", "目標"],
    ["phase", "フェーズ", "phase"],
    ["plan", "予定日", "date"],
    ["actual", "実績日", "date"],
    ["status", "状態", states],
    ["parent", "依存する目標", "parent"],
    ["months", "基準からの月数", "int"],
    ["fixed", "日程", "連動|固定"],
    ["period", "目標単位", "マイルストーン|年間|四半期|月間"],
    ["notes", "根拠・予定の幅", "memo"],
  ],
  qual: [
    ["title", "資格・要件"],
    [
      "type",
      "区分",
      "科目試験|全科目合格|資格登録|実務経験|免除申請|免除認定|進学|学位|更新",
    ],
    ["status", "状態", "未着手|準備中|申請中|合格|充足|登録済|認定済|取得済"],
    ["plan", "予定日", "date"],
    ["actual", "確定日", "date"],
    ["link", "対応するマイルストーン", "parent"],
    ["cost", "受験・申請費用（円）", "num"],
    ["expiry", "更新期限", "date"],
    ["proof", "証明書", "未確認|未取得|申請中|取得済"],
    ["notes", "必要条件・確認先", "memo"],
  ],
  skills: [
    ["title", "分野"],
    ["level", "現在のレベル", levels],
    ["goal", "目標レベル", levels],
    ["work", "担当業務・次に必要な経験", "memo"],
    ["period", "経験期間"],
    ["training", "研修"],
    ["evidence", "成果・評価根拠", "memo"],
    ["actual", "習得日", "date"],
  ],
  market: [
    ["title", "企業"],
    ["dept", "部門"],
    ["role", "職種"],
    ["url", "求人URL", "url"],
    ["checked", "情報確認日", "date"],
    ["open", "募集状況", "未確認|募集中|終了"],
    ...[
      "掲載下限",
      "掲載上限",
      "想定内定年収",
      "実際の内定年収",
      "年間基本給",
      "年間賞与",
      "年間残業手当",
    ].map((x, i) => ["m" + i, x + "（万円）", "num"]),
    ["fixedHours", "固定残業（月時間）", "num"],
    ["required", "必須資格"],
    ["experience", "必須実務経験"],
    ["english", "英語力"],
    ["hours", "勤務・想定残業時間"],
    ["remote", "リモート"],
    ["balance", "大学院・資格との両立"],
    ["global", "海外勤務"],
    ["value", "独立後に活かせる経験"],
    ["eligible", "応募条件", "未確認|充足|不足"],
    ["gap", "不足資格・経験", "memo"],
    ["selection", "選考状況"],
    ["notes", "メモ", "memo"],
  ],
  decision: [
    ["title", "シナリオ"],
    ["eligible", "必須条件", "未確認|充足|不足"],
    ["gate1", "資格・実務経験などの前提条件", "未確認|充足|不足|対象外"],
    ["gate2", "費用・生活資金・収入の条件", "未確認|充足|不足|対象外"],
    ["gate3", "学習・健康・生活との両立", "未確認|充足|不足|対象外"],
    ["gate4", "求人・進学・独立の具体的な根拠", "未確認|充足|不足|対象外"],
    ["gateEvidence", "条件の根拠・不足時の次の行動", "memo"],
    ["gateDate", "再検討日", "date"],
    ...axes.flatMap((a, i) => [
      ["s" + i, a + " 評価", "1|2|3|4|5"],
      ["e" + i, a + " 根拠"],
    ]),
    ["pros", "メリット", "memo"],
    ["cons", "デメリット・リスク", "memo"],
    ["reason", "意思決定の理由", "memo"],
    ["result", "結果・振り返り", "memo"],
  ],
  income: [
    ["title", "名称"],
    ["year", "対象年", "year"],
    ["kind", "収入の種類", "給与年収|税引前事業所得"],
    ["type", "数値区分", "目標|実績|予測"],
    ["scenario", "シナリオ", "保守的|標準|積極的"],
    ["gross", "年間額（万円）", "num"],
    ["rate", "仮定の税・社保負担率（%）", "pct"],
    ["expense", "年間生活支出（万円）", "num"],
    ["notes", "算定前提", "memo"],
  ],
  pay: [
    ["title", "職位・転職先"],
    ["year", "対象年", "year"],
    ["scenario", "シナリオ", "保守的|標準|積極的"],
    ["start", "開始月", "month"],
    ["end", "終了月", "month"],
    ["base", "月額基本給（万円）", "num"],
    ["ot", "月額残業代（万円）", "num"],
    ["extra", "月額手当（万円）", "num"],
    ["bonus", "満額賞与（万円）", "num"],
    ["share", "賞与支給割合（%）", "pct"],
    ["notes", "賞与・昇給の仮定", "memo"],
  ],
  prep: [
    ["title", "準備項目"],
    ["status", "状態", states],
    ["plan", "目標日", "date"],
    ["notes", "必要条件・次の行動", "memo"],
  ],
  business: [
    ["title", "モデル名"],
    ...Object.entries({
      tax: "顧問社数",
      taxFee: "月額顧問料（万円）",
      cfo: "CFO社数",
      cfoFee: "月額CFO単価（万円）",
      deals: "年間案件数",
      fee: "案件単価（万円）",
      variable: "変動経費率（%）",
      fixed: "年間固定費（万円）",
      staff: "従業員数（本人除く）",
      capacity: "1人あたり月間稼働可能時間",
      taxH: "顧問1社の月間所要時間",
      cfoH: "CFO1社の月間所要時間",
      dealH: "案件1件の所要時間",
    }).map(([k, v]) => [k, v, k === "variable" ? "pct" : "num"]),
    ["notes", "モデルの前提", "memo"],
  ],
  review: [
    ["title", "対象四半期（YYYY-Q1〜Q4）"],
    ...[
      "資格取得",
      "実務経験",
      "年収・待遇",
      "専門性",
      "転職市場",
      "大学院準備",
      "独立準備",
      "生活・学習の持続性",
      "次の四半期の重点",
      "中止・延期する目標",
    ].map((v, i) => ["r" + i, v, "memo"]),
  ],
  monthly: [
    ["title", "対象月（YYYY-MM）"],
    ["result", "今月の成果・記録に基づく実績", "memo"],
    ["pace", "学習ペース・残り時間・達成見込み", "memo"],
    ["cause", "最も大きな障害", "memo"],
    ["action", "来月の最重要行動", "memo"],
    ["stop", "中止・延期・削減すること", "memo"],
  ],
  funds: [
    ["title", "項目"],
    [
      "type",
      "種類",
      "年収見込み|転職後給与|賞与予定|大学院費用|資格費用|開業資金",
    ],
    ["plan", "予定日", "date"],
    ["target", "目標額（万円）", "num"],
    ["actual", "現在額（万円）", "num"],
  ],
};
export const empty = () =>
  Object.assign(
    {
      schema: "career-os",
      version: 2,
      weights: [...defaultWeights],
      history: [],
    },
    Object.fromEntries(Object.keys(forms).map((k) => [k, []])),
  );
export function shift(date, offset) {
  const [y, m, d] = date.split("-").map(Number),
    t = new Date(Date.UTC(y, m - 1 + Number(offset || 0), 1));
  t.setUTCDate(
    Math.min(
      d,
      new Date(
        Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0),
      ).getUTCDate(),
    ),
  );
  return t.toISOString().slice(0, 10);
}
export function recalc(rows) {
  const seen = new Set(),
    active = new Set(),
    map = new Map(rows.map((r) => [r.id, r]));
  function visit(r) {
    if (active.has(r.id)) throw Error("依存関係が循環しています");
    if (seen.has(r.id)) return;
    active.add(r.id);
    if (r.parent) {
      const p = map.get(r.parent);
      if (!p) throw Error("依存先が見つかりません");
      visit(p);
      if (r.fixed !== "固定" && !r.actual)
        r.plan = p.actual || p.plan ? shift(p.actual || p.plan, r.months) : "";
    }
    active.delete(r.id);
    seen.add(r.id);
  }
  rows.forEach(visit);
}
export function score(r, w) {
  let sum = 0;
  for (let i = 0; i < w.length; i++) {
    if (!w[i]) continue;
    if (!r["s" + i] || !r["e" + i]?.trim()) return null;
    sum += w[i] * Number(r["s" + i]);
  }
  return sum / 100;
}
const has = (r, keys) => keys.every((k) => r[k] !== undefined && r[k] !== "");
export function payroll(r) {
  if (!has(r, ["start", "end", "base", "ot", "extra", "bonus", "share"]))
    return null;
  return (
    (r.end - r.start + 1) * (+r.base + +r.ot + +r.extra) +
    (r.bonus * r.share) / 100
  );
}
export function business(r) {
  if (
    !has(r, [
      "tax",
      "taxFee",
      "cfo",
      "cfoFee",
      "deals",
      "fee",
      "variable",
      "fixed",
    ])
  )
    return null;
  let sales = 12 * (r.tax * r.taxFee + r.cfo * r.cfoFee) + r.deals * r.fee,
    cost = (sales * r.variable) / 100 + +r.fixed;
  return {
    sales,
    cost,
    profit: sales - cost,
    monthly: sales / 12,
    be: r.variable < 100 ? r.fixed / (1 - r.variable / 100) : null,
    load: has(r, ["taxH", "cfoH", "dealH"])
      ? r.tax * r.taxH + r.cfo * r.cfoH + (r.deals * r.dealH) / 12
      : null,
    cap: has(r, ["staff", "capacity"]) ? (1 + +r.staff) * r.capacity : null,
  };
}
export function migrateTcpJuly(s){
 if(s.tcpJuly2027Migrated)return s;
 const rows=[...s.road,...s.qual].filter(r=>/\bTCP\b/i.test(r.title||'')&&!/\b(?:FAR|REG|AUD|BAR|ISC)\b/i.test(r.title||'')&&!/全科目|全４科目|全4科目/.test(r.title||''));
 const pending=rows.filter(r=>!r.actual&&!['達成','合格','充足','登録済','認定済','取得済'].includes(r.status));
 const july=pending.find(r=>typeof r.plan==='string'&&/^2027-07-\d{2}$/.test(r.plan))?.plan||'2027-07-31';
 let changed=false;
 for(const r of pending){
  if(r.plan!==july){r.plan=july;changed=true}
  if(s.road.includes(r)&&r.fixed!=='固定'){r.fixed='固定';changed=true}
  if(typeof r.notes==='string'){
   const note=r.notes.replace(/2027年10月/g,'2027年7月').replace(/2027-10-\d{2}/g,july).replace(/10月受験/g,'7月受験');
   if(note!==r.notes){r.notes=note;changed=true}
  }
 }
 if(changed)s.history.push('2026-12-14 TCP受験目標を2027年7月に変更（具体的な日付は仮の管理期限）');
 s.tcpJuly2027Migrated=true;
 return s;
}
export function valid(s) {
  const fail = (m) => {
    throw Error(m);
  };
  if (s?.schema === "career-os" && s.version === 1) {
    s.history ??= [];
    s.funds ??= [];
    s.version = 2;
  }
  if (s?.schema !== "career-os" || s.version !== 2)
    fail("対応していない形式・バージョンです");
  s.monthly ??= [];
  if (
    !Array.isArray(s.weights) ||
    s.weights.length !== 7 ||
    s.weights.some((x) => !Number.isFinite(x) || x < 0) ||
    Math.abs(s.weights.reduce((a, b) => a + b, 0) - 100) > 1e-7
  )
    fail("ウェイト合計を100%にしてください");
  if (!Array.isArray(s.history) || s.history.some((x) => typeof x !== "string"))
    fail("変更履歴が不正です");
  for (const [k, fields] of Object.entries(forms)) {
    const rows = s[k];
    if (
      !Array.isArray(rows) ||
      new Set(rows.map((r) => r?.id)).size !== rows.length
    )
      fail("不正な一覧・重複ID " + k);
    for (const r of rows) {
      if (
        !/^[\w-]{1,100}$/.test(r.id) ||
        typeof r.id !== "string" ||
        !r.title?.trim()
      )
        fail("名称またはIDが不正です");
      for (const [key, label, t] of fields) {
        const v = r[key];
        if (v == null || v === "") continue;
        if (typeof v !== "string" && typeof v !== "number") fail(label);
        if (
          ["num", "int", "pct", "year", "month"].includes(t) &&
          (!Number.isFinite(+v) ||
            (+v < 0 && t !== "int") ||
            (t === "pct" && v > 100) ||
            (t === "month" && (v < 1 || v > 12)) ||
            (["month", "year", "int"].includes(t) && !Number.isInteger(+v)))
        )
          fail(label + " の数値を確認してください");
        if (
          t === "date" &&
          (!/^\d{4}-\d\d-\d\d$/.test(v) ||
            new Date(v + "T00:00Z").toISOString().slice(0, 10) !== v)
        )
          fail(label);
        if (t === "url" && !/^https?:\/\//i.test(v)) fail(label);
        if (t?.includes("|") && !t.split("|").includes(String(v))) fail(label);
        if (
          (t === "parent" && !s.road.some((x) => x.id === v)) ||
          (t === "phase" && !s.phases.some((x) => x.id === v))
        )
          fail(label + " の参照先がありません");
      }
      if (k === "monthly" && !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.title)) fail("月次は YYYY-MM で指定してください");
      if (k === "profile" && r.focusStart && r.focusEnd && r.focusStart > r.focusEnd) fail("重点期間の終了日を確認してください");
      if (k === "review" && !/^\d{4}-Q[1-4]$/.test(r.title))
        fail("四半期は YYYY-Q1〜Q4 で指定してください");
      if ((k === "pay" || k === "phases") && +r.start > +r.end)
        fail("期間の順序を確認してください");
    }
  }
  if (s.profile.length > 1) fail("プロフィールは1件までです");
  if (new Set(s.review.map((r) => r.title)).size !== s.review.length)
    fail("この四半期は登録済みです");
  for (let i = 0; i < s.pay.length; i++) {
    let r = s.pay[i];
    if (
      s.pay
        .slice(i + 1)
        .some(
          (p) =>
            String(p.year) === String(r.year) &&
            p.scenario === r.scenario &&
            +p.start <= +r.end &&
            +r.start <= +p.end,
        )
    )
      fail("同一シナリオ内で給与期間が重複しています");
  }
  if (new Set(s.monthly.map(r=>r.title)).size !== s.monthly.length) fail("この月は登録済みです");
  migrateTcpJuly(s);
  if(!s.hybridMarch2027Migrated){
    for(const [subject,date] of [['REG','2027-06-27'],['TCP','2027-07-25']]){
      const match=new RegExp('\\b'+subject+'\\b','i');
      for(const r of [...s.road,...s.qual])if(match.test(r.title||'')&&!/\b(?:FAR|AUD|BAR|ISC)\b/i.test(r.title||'')&&!(/REG/i.test(r.title)&&/TCP/i.test(r.title))&&!/全科目|全４科目|全4科目/.test(r.title||'')&&!r.actual&&!['達成','合格','充足','登録済','認定済','取得済'].includes(r.status)){
        const previousPlan=r.plan;r.plan=date;if(s.road.includes(r))r.fixed='固定';
        if(typeof r.notes==='string'&&/^2027-\d{2}-\d{2}$/.test(previousPlan||''))r.notes=r.notes.split(previousPlan).join(date);
      }
    }
    if(s.road.length&&!s.road.some(r=>/REG.*TCP.*(?:先行|受講開始)/i.test(r.title))){
      s.road.push({id:'hybrid-march-2027',title:'REG・TCP Hybrid先行受講開始（条件付き）',plan:'2027-03-01',status:'未着手',fixed:'固定',period:'マイルストーン',notes:'FAR週21時間、講義完了、MCQ全範囲初回、ランダムMCQ75%以上、主要TBS演習を確認。週最大3時間。FAR直前週は中断。'});
    }
    s.hybridMarch2027Migrated=true;
    if(s.road.length||s.qual.length)s.history.push('2026-12-14 REG・TCP先行受講3月1日、REG6月27日、TCP7月25日（仮）');
  }
  recalc(s.road);
  return s;
}
