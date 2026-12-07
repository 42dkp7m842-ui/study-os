import {
  forms,
  titles,
  axes,
  empty,
  valid,
  score,
  business,
  payroll,
} from "./model.js";
const key = "career-os.data.v1",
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
    data.road
      .filter((r) => r.status !== "達成" && r.plan)
      .sort((a, b) => a.plan.localeCompare(b.plan))[0];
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
function home() {
  const p = profile(),
    n = next(),
    done = data.road.filter((x) => x.status === "達成").length,
    d = p.launch
      ? Math.max(
          0,
          Math.round((Date.parse(p.launch) - Date.parse(today)) / 86400000),
        )
      : null,
    age = p.birth
      ? date.getFullYear() -
        Number(p.birth.slice(0, 4)) -
        Number(today.slice(5) < p.birth.slice(5))
      : null;
  return (
    (!data.profile.length
      ? '<p class="alert">個人用初期データを取り込むと、ここに自分の計画が表示されます。 ' +
        link("#settings", "初期設定へ") +
        "</p>"
      : "") +
    '<section class="hero"><small>今月の戦略的優先事項</small><h2>' +
    esc(p.priority || "今月集中することを決める") +
    "</h2><small>" +
    esc(phase(p.phase)) +
    '</small></section>' + careerFocus(p) + careerCountdown(p) + '<div class="grid">' +
    panel(
      "次のマイルストーン",
      "<h3>" +
        esc(n?.title || "未登録") +
        "</h3><p>" +
        esc(n?.plan || "") +
        "</p>" +
        link("#road", "ロードマップ"),
    ) +
    panel(
      "独立まで",
      '<div class="number">' +
        (d === null ? "—" : fmt(d)) +
        " <small>日</small></div><p>" +
        esc(
          d === null
            ? "目標日を設定"
            : "約" + fmt(d / 365.2425) + "年 · " + p.launch,
        ) +
        "</p>",
    ) +
    panel(
      "キャリア概要",
      dl([
        ["年齢", age == null ? "未登録" : age + "歳"],
        ["職位", p.title],
        ["現在年収", p.salary != null ? p.salary + "万円" : "未登録"],
        ["次の目標年収", p.nextSalary],
        ["重要課題", p.issue],
      ]),
    ) +
    panel(
      "資格と進捗",
      dl([
        ["最優先", p.focus],
        [
          "資格・要件",
          data.qual.filter((r) =>
            ["取得済", "合格", "登録済", "認定済", "充足"].includes(r.status),
          ).length +
            " / " +
            data.qual.length +
            "件",
        ],
        ["達成マイルストーン", done + " / " + data.road.length + "件"],
      ]) +
        (data.road.length
          ? '<progress value="' +
            done +
            '" max="' +
            data.road.length +
            '"></progress>'
          : "") +
        link("#qual", "資格の詳細"),
    ) +
    "</div>" +
    (!data.review.some((r) => r.title === quarter)
      ? panel(
          "四半期レビュー",
          esc(quarter) +
            " の記録を作成できます。 " +
            link("#review", "振り返る"),
        )
      : "") +
    '<div class="actions">' +
    link(study, "Study OS ↗") +
    link(money, "Money Plan Lab ↗") +
    "</div>"
  );
}
const display = (t, v) =>
  t === "phase"
    ? phase(v)
    : t === "parent"
      ? data.road.find((r) => r.id === v)?.title
      : v;
function collection(k, rows = data[k]) {
  return (
    '<section><div class="bar"><h2>' +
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
          '<details class="record"><summary>' +
          esc(r.title) +
          " <small>" +
          esc(sub.filter(Boolean).join(" · ")) +
          "</small></summary>" +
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
    collection(
      "road",
      rows.filter(
        (r) =>
          !filter ||
          [
            ageAt(r.plan),
            r.plan?.slice(0, 4),
            phase(r.phase),
            r.period,
          ].includes(filter),
      ),
    ) +
    collection("phases") +
    panel(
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
    panel(
      "端末内データ",
      '<p>初期データ・バックアップはこの端末に取り込みます。復元は全体を置換します。ファイルには個人情報が含まれます。</p><div class="actions">' +
        button("import", "初期データ・復元") +
        button("backup", "バックアップ保存") +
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
      return roadmap();
    case "more":
      return (
        '<div class="grid">' +
        [
          ["qual", "資格・登録要件"],
          ["decision", "キャリア選択の比較"],
          ["income", "年収・所得の見通し"],
          ["prep", "独立準備・事業モデル"],
          ["review", "四半期レビュー"],
          ["monthly", "月次レビュー"],
          ["settings", "設定・バックアップ"],
        ]
          .map(([a, b]) => panel(b, link("#" + a, titlesEn[a])))
          .join("") +
        "</div>"
      );
    case "settings":
      return settings();
    case "skills":
      return (
        '<p class="sub">担当業務と成果は匿名で記録してください。クライアント名・監査調書・未公開情報は入力しないでください。</p>' +
        collection("skills")
      );
    case "market":
      return (
        '<div class="actions">' +
        button("marketPrompt", "求人調査プロンプト") +
        button("jobs", "調査JSONを取り込む") +
        "</div>" +
        panel(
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
        panel(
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
      return collection("qual");
  }
}
function render() {
  let r = route();
  app.innerHTML =
    '<p class="kicker">PERSONAL STRATEGY OFFICE</p><h1>' +
    titlesEn[r] +
    "</h1>" +
    (broken
      ? '<p class="alert">保存データを読み込めません。元データを書き出してから復元してください。</p>'
      : "") +
    screen(r);
  $("#nav").innerHTML = nav
    .map(
      ([id, t]) =>
        '<a class="' +
        ((nav.some(([a]) => a === r) ? r : "more") === id ? "on" : "") +
        '" href="#' +
        id +
        '">' +
        t +
        "</a>",
    )
    .join("");
  if ($("#filter"))
    $("#filter").onchange = (e) => {
      filter = e.target.value;
      render();
    };
}
function save(next, restore = false) {
  if (broken && !restore) throw Error("設定から復元してください");
  valid(next);
  if (store.getItem(key) !== raw)
    throw Error("別画面で変更されています。再読み込みしてください。");
  let json = JSON.stringify(next);
  store.setItem(key, json);
  data = next;
  raw = json;
  broken = false;
  render();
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
          data.market.map((x) => x.title).join("、") +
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
        updated: today,
        items: [
          ...data.funds.map((r) => [r.title, r.type, r.target]),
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
render();
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js", { updateViaCache: "none" })
    .then(reg=>{document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")reg.update().catch(()=>{})});navigator.serviceWorker.addEventListener("controllerchange",()=>{if(document.getElementById("careerUpdate"))return;const b=document.createElement("button");b.id="careerUpdate";b.textContent="更新版を開く";b.onclick=()=>location.reload();document.querySelector("header").append(b)})})
    .catch(() => {});
