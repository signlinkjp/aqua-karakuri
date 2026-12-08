/* AQUA KARAKURI No.005 — 70問の個別検証（ブラウザ / Node 共通）
 * 各問題の操作範囲を総当たりし、成功条件に届く操作と、届かない操作の両方を
 * 実際に作って確かめる。表示用の飾りではなく、物理モデルと判定の検査。
 *
 * No.005 で強化した点:
 *  - 総当たりを最後まで実行し、「理論総数（離散化した全組み合わせ）」と
 *    「実際に read/ok を評価した数」を別々に数える（早期打ち切りをしない）。
 *  - 初期状態のまま合格する問題を不具合として検出する。
 *  - 比較・観察の条件（compare / requireUnequal）がない問題を不具合として検出する。
 *  - 初期状態では合格ゲート（AQ_GATE）を通らないことを確かめる。
 */
(function (root) {
  function values(spec) {
    const out = [];
    spec.controls.forEach(c => {
      if (c.type === 'range') {
        const arr = [];
        const step = Math.abs(c.step) || (c.max - c.min) / 10 || 1;
        for (let v = c.min; v <= c.max + step / 2; v += step) arr.push(Number(v.toFixed(4)));
        if (!arr.includes(Number(c.value))) arr.push(Number(c.value));
        out.push(arr);
      } else {
        out.push(c.options.map((_, i) => i));
      }
    });
    return out;
  }
  function combos(spec) {
    const vs = values(spec), res = [];
    const walk = (i, cur) => {
      if (i === vs.length) { res.push(Object.assign({}, cur)); return; }
      const key = spec.controls[i].k;
      vs[i].forEach(val => { cur[key] = val; walk(i + 1, cur); });
    };
    walk(0, {});
    return res;
  }
  function theoretical(spec) {
    if (!spec.controls || !spec.controls.length) return 0;
    return values(spec).reduce((n, arr) => n * arr.length, 1);
  }
  function finiteRows(r) {
    if (!r || !Array.isArray(r.rows) || !r.rows.length) return false;
    return r.rows.every(row => row && typeof row.label === 'string' && row.value !== undefined && String(row.value).indexOf('NaN') < 0 && String(row.value).indexOf('Infinity') < 0);
  }
  function initialOf(spec) {
    const initial = {};
    spec.controls.forEach(c => initial[c.k] = c.type === 'range' ? Number(c.value) : c.value);
    return initial;
  }
  function run(id, specs, glossary) {
    const spec = specs[id];
    if (!spec) return { id, ok: false, error: 'no spec' };
    const issues = [];
    const initial = initialOf(spec);
    if (!['3D', '2D'].includes(spec.view)) issues.push('viewが3D/2Dでない');
    if (!Array.isArray(spec.hints) || spec.hints.length < 3) issues.push('3段階ヒントが3件未満');
    if (!Array.isArray(spec.terms) || !spec.terms.length) issues.push('科学用語の指定がない');
    else if (glossary) spec.terms.forEach(t => { if (!glossary[t]) issues.push('未登録の用語:' + t); });
    if (typeof spec.read !== 'function' || typeof spec.ok !== 'function' || typeof spec.fail !== 'function') issues.push('read/ok/fail が未定義');
    if (!spec.board && !spec.compare && !spec.requireUnequal) issues.push('比較・観察の条件（compare / requireUnequal）がない');
    if (spec.board) {
      const sol = root.AQ_BOARD ? root.AQ_BOARD.applySolution(spec) : null;
      const empty = root.AQ_BOARD ? root.AQ_BOARD.create(spec) : null;
      const emptyRes = empty ? root.AQ_BOARD.result(empty) : { ok: true };
      const solOk = !!(sol && sol.result && sol.result.ok);
      if (!solOk) issues.push('盤面の解答手順で完成しない');
      if (emptyRes.ok) issues.push('何も置かずに完成してしまう');
      return { id, title: spec.apparatus, tier: spec.tier, view: spec.view, scene: spec.scene, board: true, controls: 0, hints: spec.hints.length, terms: spec.terms, initialOk: !!emptyRes.ok, successValue: spec.board.solution, failureValue: 'empty', failureMessage: spec.fail({}, emptyRes), combos: (spec.board.solution || []).length, theoretical: 1, tested: 1, issues, ok: issues.length === 0 };
    }
    const all = combos(spec);
    const total = theoretical(spec);
    let success = null, failure = null, initialOk = false, tested = 0, successCount = 0;
    const seenFailMsgs = new Set();
    try {
      const r0 = spec.read(initial);
      initialOk = !!spec.ok(initial, r0);
      const g0 = root.AQ_GATE ? root.AQ_GATE.gate(spec, { v: initial, obs: {}, maxDiff: 0, touched: false }) : { pass: false };
      if (initialOk) issues.push('初期状態のまま合格してしまう');
      if (g0.pass) issues.push('操作なしで合格ゲートを通ってしまう');
      for (const v of all) {
        const r = spec.read(v);
        tested++;
        if (!finiteRows(r)) { issues.push('測定値が不正: ' + JSON.stringify(v)); break; }
        if (!spec.ok(v, r)) {
          if (!failure) {
            const msg = spec.fail(v, r);
            if (!msg || msg.length < 8) issues.push('失敗分析が短すぎる: ' + JSON.stringify(v));
            failure = { v: JSON.parse(JSON.stringify(v)), msg: msg };
          }
        } else {
          successCount++;
          if (!success) {
            success = { v: JSON.parse(JSON.stringify(v)), read: r };
            const w = spec.win ? spec.win(v, r) : 'success';
            if (!w || w.length < 10) issues.push('成功解説が短すぎる');
            const msg = spec.fail(v, r);
            if (msg && msg.length > 8) seenFailMsgs.add(msg);
          }
        }
      }
    } catch (e) { issues.push('例外: ' + e.message); }
    if (!success) issues.push('成功条件に到達する操作が見つからない');
    if (!failure && !spec.observe) issues.push('失敗する操作が見つからない');
    if (tested !== total) issues.push('検証した組み合わせ数が理論総数と一致しない');
    return {
      id, title: spec.apparatus, tier: spec.tier, view: spec.view, scene: spec.scene, board: !!spec.board,
      controls: spec.controls.length, hints: spec.hints.length, terms: spec.terms,
      initialOk, successValue: success ? success.v : null, failureValue: failure ? failure.v : null,
      failureMessage: failure ? failure.msg : null, combos: all.length, theoretical: total, tested: tested, successCount: successCount,
      issues, ok: issues.length === 0
    };
  }
  function runAll(specs, glossary) {
    return Object.keys(specs).map(id => run(id, specs, glossary));
  }
  root.AQ_VERIFY = { run: run, runAll: runAll };
  if (typeof module !== 'undefined' && module.exports) module.exports = { run: run, runAll: runAll };
})(typeof window !== 'undefined' ? window : globalThis);
