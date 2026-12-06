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
    if (!v) {
      output.textContent = "連携データは未登録です。";
      return;
    }
    for (const line of [
      "フェーズ · " + v.phase,
      "資格 · " + v.qualification,
      "次の目標 · " + v.milestone,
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
