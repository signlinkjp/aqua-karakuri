/* AQUA KARAKURI No.005 — 合格ゲート（観察・比較・操作の完了を必須にする）
 * 「確かめる」を押したときに、装置を実際に動かし、指定された比較・観察を
 * 終えていなければ合格にしない。画面（aqua-lab.js）と検証（tests / devtest）で
 * 同じ判定を使うため、純粋な関数として切り出している。
 */
(function (root) {
  function initialValues(spec) {
    const v = {};
    (spec.controls || []).forEach(c => { v[c.k] = c.type === 'range' ? Number(c.value) : c.value; });
    return v;
  }
  function observedCount(obs, key) {
    const set = obs && obs[key];
    if (!set) return 0;
    if (typeof set.size === 'number') return set.size;
    return Object.keys(set).length;
  }
  // state: { v: 現在の操作値, obs: {キー: Set|配列|オブジェクト}, maxDiff, touched }
  function gate(spec, state) {
    state = state || {};
    const v = state.v || {};
    const init = initialValues(spec);
    const changed = Object.keys(init).some(k => String(v[k]) !== String(init[k]));
    const touched = !!spec.board || !!state.touched || changed;
    const need = spec.compare ? (spec.compare.min || 2) : 0;
    const count = spec.compare ? observedCount(state.obs, spec.compare.k) : 0;
    const compareOk = !spec.compare || count >= need;
    const unequalOk = !spec.requireUnequal || (state.maxDiff || 0) >= spec.requireUnequal.gap;
    return { touched: touched, compareOk: compareOk, unequalOk: unequalOk, count: count, need: need, pass: touched && compareOk && unequalOk };
  }
  root.AQ_GATE = { initialValues: initialValues, gate: gate };
  if (typeof module !== 'undefined' && module.exports) module.exports = { initialValues: initialValues, gate: gate };
})(typeof window !== 'undefined' ? window : globalThis);
