(() => {
  const key = "career-focus-v1.reference",
    schema = "career-focus-v1",
    box = document.getElementById("career-bridge"),
    output = box.querySelector("output");
  function check(v) {
    if (v?.schema !== schema)
      throw Error("対応するCAREER OS連携ファイルを選んでください");
    if (
      !["phase", "qualification", "milestone", "updated"].every(
        (k) => typeof v[k] === "string",
      )
    )
      throw Error("形式が不正です");
    return v;
  }
  function draw(v) {
    output.replaceChildren();
    const policy = "ルートA｜監査法人 → デロイト トーマツ税理士法人（グループ内異動） → 独立系税理士法人 → 独立";
    if (!v) {
      output.textContent = policy + "（詳細の連携データは未登録です）";
      return;
    }
    const summary = document.createElement("p");
    summary.textContent = policy;
    output.append(summary);
    if (Array.isArray(v?.taxRoute)) {
      for (const entry of v.taxRoute) {
        if(!Array.isArray(entry) || entry.length!==2 || !entry.every(x=>typeof x==="string"))continue;
        const stage=document.createElement("p");
        stage.textContent=entry.join(" · ");
        output.append(stage);
      }
    }
    const current = (value) => {
      if(v.taxRoute || typeof value!=="string")return value;
      if (/財務・CFO領域の高度専門性獲得/.test(value))return "税務顧問の主担当・提案・チーム運営を経験";
      if (/転職オファー・実務経験の見直し|残留・転職の意思決定|財務・CFOアドバイザリーへの転職検討|(?:FAS|CFO).*(?:転職|異動|第一候補)/.test(value))
        return "税理士法人への異動・転職（最新の日程はCAREER OSで確認）";
      return value;
    };
    for (const line of [
      "フェーズ · " + current(v.phase),
      "資格 · " + v.qualification,
      "次の目標 · " + current(v.milestone),
    ]) {
      let p = document.createElement("p");
      p.textContent = line;
      output.append(p);
    }
  }
  try {
    draw(JSON.parse(localStorage.getItem(key)));
  } catch {
    draw(null);
  }
  box.querySelector("input").onchange = async (e) => {
    try {
      const f = e.target.files[0];
      if (!f) return;
      let v = check(JSON.parse(await f.text()));
      if (
        confirm(
          "CAREER OSから " + v.updated + " 時点の参考情報を取り込みますか？",
        )
      ) {
        localStorage.setItem(key, JSON.stringify(v));
        draw(v);
      }
    } catch (err) {
      alert(err.message);
    } finally {
      e.target.value = "";
    }
  };
})();
