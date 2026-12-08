// AQUA KARAKURI No.005 — 独立監査の指摘に対応した回帰テスト
// 1) 全70問: 初期状態で合格しない / 操作なしで合格ゲートを通らない
// 2) 全70問: 比較・観察を終えないと合格しない（ゲートの実測）
// 3) 全70問: 失敗分析が正解を直接明かさない
// 4) 理論総数と実測検証数の区別
// 5) ライセンス文書・ワークフロー・ブランド・iOS設定・軽量化
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const D = p => path.join(ROOT, 'dist', p);
const ctx = { console, Math, JSON };
ctx.globalThis = ctx;
vm.createContext(ctx);
const load = (f, tail) => vm.runInContext(fs.readFileSync(D(f), 'utf8') + (tail || ''), ctx);
load('aqua-specs.js', '\n;globalThis.AQUA_SPECS=AQUA_SPECS;');
load('aqua-board.js');
load('aqua-gate.js');
load('aqua-verify.js');
load('glossary.js', '\n;globalThis.GLOSSARY_BY_ID=GLOSSARY_BY_ID;');

const S = ctx.AQUA_SPECS;
const GL = ctx.GLOSSARY_BY_ID;
const GATE = ctx.AQ_GATE;
const data = JSON.parse(fs.readFileSync(D('questions.json'), 'utf8'));
const questions = data.modes.flatMap(m => m.questions);
const byId = {};
questions.forEach(q => byId[q.id] = q);

assert.strictEqual(questions.length, 70);
assert.strictEqual(Object.keys(S).length, 70);

// ---- 1. 総当たり検証（理論総数と実測数を区別して集計）----
const results = ctx.AQ_VERIFY.runAll(S, GL);
const bad = results.filter(r => !r.ok);
assert.strictEqual(JSON.stringify(bad.map(r => r.id + ':' + r.issues.join(','))), '[]', '検証に失敗した問題がある');
const sumTheoretical = results.reduce((n, r) => n + r.theoretical, 0);
const sumTested = results.reduce((n, r) => n + r.tested, 0);
const sumSuccess = results.reduce((n, r) => n + (r.successCount || 0), 0);
assert(sumTested > 0, '実測数が0');

// ---- 2. 初期状態では合格しない / 操作なしではゲートを通らない ----
const initialOkIds = [];
const gatePassNoTouch = [];
for (const [id, spec] of Object.entries(S)) {
  if (spec.board) continue;
  const init = GATE.initialValues(spec);
  const r0 = spec.read(init);
  if (spec.ok(init, r0)) initialOkIds.push(id);
  const obs = {};
  spec.controls.forEach(c => { obs[c.k] = new Set([String(init[c.k])]); });
  const g0 = GATE.gate(spec, { v: init, obs, maxDiff: 0, touched: false });
  if (g0.pass) gatePassNoTouch.push(id);
}
assert.deepStrictEqual(initialOkIds, [], '初期状態で合格してしまう問題: ' + initialOkIds.join(','));
assert.deepStrictEqual(gatePassNoTouch, [], '操作なしで合格ゲートを通る問題: ' + gatePassNoTouch.join(','));

// ---- 3. 比較・観察を完了しないと合格できない（全70問でゲートを実測）----
function obsFor(spec, success) {
  const obs = {};
  spec.controls.forEach(c => {
    const set = new Set([String(c.value)]);
    if (success[c.k] !== undefined) set.add(String(success[c.k]));
    obs[c.k] = set;
  });
  if (spec.compare) {
    const c = spec.controls.find(x => x.k === spec.compare.k);
    const need = spec.compare.min || 2;
    if (c && c.type === 'range') {
      for (let v = c.min; v <= c.max && obs[c.k].size < need; v += (c.step || 1)) obs[c.k].add(String(Number(v.toFixed(4))));
    } else if (c) {
      for (let i = 0; i < c.options.length && obs[c.k].size < need; i++) obs[c.k].add(String(i));
    }
  }
  return obs;
}
const gateFailIds = [];
for (const [id, spec] of Object.entries(S)) {
  if (spec.board) continue;
  const vr = results.find(r => r.id === id);
  if (!vr.successValue) { gateFailIds.push(id + '(no success)'); continue; }
  const v = vr.successValue;
  const full = obsFor(spec, v);
  const maxDiff = spec.requireUnequal ? spec.requireUnequal.gap : 0;
  const g = GATE.gate(spec, { v, obs: full, maxDiff, touched: true });
  if (!g.pass) gateFailIds.push(id + '(full obs)');
  // 比較を1つしか見ていない状態では通らないこと（compare.min >= 2 の問題）
  if (spec.compare && (spec.compare.min || 2) >= 2) {
    const partial = {};
    spec.controls.forEach(c => { partial[c.k] = new Set([String(c.value)]); if (v[c.k] !== undefined) partial[c.k].add(String(v[c.k])); });
    partial[spec.compare.k] = new Set([String(spec.controls.find(c => c.k === spec.compare.k).value)]);
    const gp = GATE.gate(spec, { v, obs: partial, maxDiff, touched: true });
    if (gp.pass) gateFailIds.push(id + '(one observation)');
  }
  if (spec.requireUnequal && spec.requireUnequal.gap > 0) {
    const gp = GATE.gate(spec, { v, obs: full, maxDiff: 0, touched: true });
    if (gp.pass) gateFailIds.push(id + '(no unequal)');
  }
}
assert.deepStrictEqual(gateFailIds, [], 'ゲートの実測に失敗: ' + gateFailIds.join(','));

// ---- 4. 失敗分析が正解を直接明かさない ----
const leaks = [];
for (const [id, spec] of Object.entries(S)) {
  const answer = byId[id] && byId[id].answer;
  if (!answer) continue;
  if ((spec.goal || '').indexOf(answer) >= 0) continue; // 問題文が目標として明示している値は「隠す答え」ではない
  const vals = spec.controls.map(c => c.type === 'range'
    ? Array.from({ length: Math.round((c.max - c.min) / (c.step || 0.1)) + 1 }, (_, i) => +(c.min + i * (c.step || 0.1)).toFixed(4))
    : c.options.map((_, i) => i));
  const check = (v) => {
    let r;
    try { r = spec.board ? ctx.AQ_BOARD.result(ctx.AQ_BOARD.create(spec)) : spec.read(v); } catch (e) { return; }
    if (!spec.board && spec.ok(v, r)) return; // 合格時の文は対象外
    let msg = '';
    try { msg = spec.fail(v, r) || ''; } catch (e) { msg = ''; }
    if (msg.indexOf(answer) >= 0) leaks.push(id + ' -> ' + msg.slice(0, 60));
  };
  if (spec.board) check({});
  else {
    const walk = (i, cur) => { if (i === vals.length) return check(cur); vals[i].forEach(x => { cur[spec.controls[i].k] = x; walk(i + 1, cur); }); };
    walk(0, {});
  }
}
assert.deepStrictEqual(leaks.slice(0, 5), [], '失敗分析が正解を明かしている: ' + leaks.slice(0, 5).join(' | '));

// 常に true の判定がない
for (const [id, spec] of Object.entries(S)) {
  if (!spec.board) assert(!/=>\s*true\s*$/.test(String(spec.ok).trim()), id + ' の ok が常に true');
}

// ヒント3段階・用語・解説は維持
for (const q of questions) {
  assert.strictEqual(S[q.id].hints.length, 3, q.id + ' のヒント');
  assert(S[q.id].terms.length >= 1, q.id + ' の用語');
  S[q.id].terms.forEach(t => assert(GL[t], q.id + ' の未登録用語 ' + t));
}

// ---- 5. ライセンス ----
const lic = fs.readFileSync(D('THIRD-PARTY-LICENSES.txt'), 'utf8');
assert(lic.includes('three.js') && lic.includes('Capacitor') && lic.includes('MIT License'), 'ライセンス文書の内容');
assert(fs.existsSync(path.join(ROOT, 'ios/App/App/THIRD-PARTY-LICENSES.txt')), 'iOSバンドルにライセンス文書がない');
assert(fs.existsSync(path.join(ROOT, 'NOTICE')), 'NOTICE がない');
const pbx = fs.readFileSync(path.join(ROOT, 'ios/App/App.xcodeproj/project.pbxproj'), 'utf8');
assert(pbx.includes('THIRD-PARTY-LICENSES.txt'), 'Xcodeプロジェクトのリソースにライセンス文書がない');

// three.js のライセンス表示
const three = fs.readFileSync(D('vendor/three.min.js'), 'utf8');
assert(three.includes('SPDX-License-Identifier: MIT'), 'three.js のSPDX表記');

// ---- 6. ワークフロー（署名なしビルドと署名/アップロードの分離）----
const wf = fs.readFileSync(path.join(ROOT, '.github/workflows/ios-testflight.yml'), 'utf8');
assert(wf.includes('build-unsigned'), '署名なしビルド工程がない');
assert(wf.includes('CODE_SIGNING_ALLOWED=NO'), '署名なしビルドの設定がない');
assert(wf.includes('mode:'), '実行モードの入力がない');
assert(/default:\s*build/.test(wf), '実行モードの初期値が build でない');
assert(/build_number:[\s\S]{0,200}default:\s*['"]?1['"]?/.test(wf), 'Build番号の初期値が1でない');
assert(wf.includes('if: ${{ inputs.mode == \'upload\' }}'), 'アップロード工程が mode==upload に限定されていない');
// run: の中に secrets を直接埋め込まない（env 経由）
const runBlocks = [...wf.matchAll(/run:\s*\|([\s\S]*?)(?=\n      - name:|\n      - uses:|\n  [a-z-]+:|$)/g)].map(m => m[1]);
const injected = runBlocks.filter(b => /\$\{\{\s*secrets\./.test(b));
assert.deepStrictEqual(injected, [], 'run: に secrets を直接埋め込んでいる工程がある');
assert(!/^\s*- name: Upload to TestFlight/m.test(wf) || wf.indexOf("inputs.mode == 'upload'") < wf.indexOf('Upload to TestFlight'), 'アップロード工程の条件');

// ---- 7. ブランド（🩵）----
const indexHtml = fs.readFileSync(D('index.html'), 'utf8');
assert(indexHtml.includes('AQUA KARAKURI 🩵'), 'ヘッダーの🩵');
assert(indexHtml.includes('No.005'), 'フッターの版数');
const appJs = fs.readFileSync(D('app.js'), 'utf8');
assert(appJs.includes('アクアからくり 🩵'), 'ホーム画面の🩵');
const brandJs = fs.readFileSync(D('brand.js'), 'utf8');
assert(brandJs.includes('<span class="op-name">AQUA KARAKURI</span> <span class="op-hb">🩵</span>'), 'オープニングの🩵');
assert(brandJs.includes('No.005'), 'オープニングの版数');

// ---- 8. iOS 設定 ----
const info = fs.readFileSync(path.join(ROOT, 'ios/App/App/Info.plist'), 'utf8');
assert(info.includes('<string>AQUA KARAKURI</string>'), 'CFBundleDisplayName');
assert(!/🩵/.test(info), 'Info.plist に絵文字を入れない');
assert(pbx.includes('MARKETING_VERSION = 1.0.0;'), 'MARKETING_VERSION');
assert(pbx.includes('CURRENT_PROJECT_VERSION = 1;'), 'CURRENT_PROJECT_VERSION');

// ---- 9. 外部通信・トラッキング・権限なし ----
const jsFiles = fs.readdirSync(path.join(ROOT, 'dist')).filter(f => f.endsWith('.js'));
for (const f of jsFiles) {
  const src = fs.readFileSync(D(f), 'utf8');
  assert(!/fetch\(\s*['"]https?:/.test(src), f + ' が外部へfetchする');
  assert(!/XMLHttpRequest/.test(src), f + ' がXHRを使う');
}
assert(!/NSAppTransportSecurity/.test(info), 'ATS例外の設定');
assert(!/NSUserTrackingUsageDescription|NSLocation|NSCamera|NSMicrophone|NSPhotoLibrary/.test(info), '不要な権限の記述');
const priv = fs.readFileSync(path.join(ROOT, 'ios/App/App/PrivacyInfo.xcprivacy'), 'utf8');
assert(/<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(priv), 'トラッキングなしの宣言');
assert(/<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/.test(priv), '収集データなしの宣言');
assert(/<key>NSPrivacyTrackingDomains<\/key>\s*<array\/>/.test(priv), 'トラッキングドメインなしの宣言');

// ---- 10. 軽量化（未使用ファイルを同梱しない）----
for (const f of ['v020-reference.html', 'test-pack.json', 'icon-120.png', 'icon-180.png']) {
  assert(!fs.existsSync(D(f)), '未使用ファイルが同梱されている: ' + f);
}
const sw = fs.readFileSync(D('sw.js'), 'utf8');
assert(sw.includes('aqua-gate.js') && sw.includes('THIRD-PARTY-LICENSES.txt'), 'Service Worker の同梱リスト');

// ---- 11. 未完成6機能の維持 ----
for (const t of ['WATER X-RAY', 'TIME CONTROL', 'WATER WORLD', '装置制作の本格的な物理計算', '多言語全面対応', '追加問題パック']) {
  assert(appJs.includes(t), '計画に残す: ' + t);
}

// レポート用の集計を書き出す
const stats = {
  generatedAt: new Date().toISOString(),
  questions: 70,
  views: { '3D': results.filter(r => r.view === '3D').length, '2D': results.filter(r => r.view === '2D').length },
  boards: results.filter(r => r.board).length,
  theoreticalCombinations: sumTheoretical,
  testedCombinations: sumTested,
  successCombinations: sumSuccess,
  initialOk: initialOkIds.length,
  gatePassWithoutTouch: gatePassNoTouch.length,
  answerLeaks: leaks.length
};
fs.writeFileSync(path.join(ROOT, 'tests/no005-stats.json'), JSON.stringify(stats, null, 1));
console.log('PASS No.005: 70/70 verified; initialOk=' + initialOkIds.length + '; gate(no touch)=' + gatePassNoTouch.length + '; theoretical=' + sumTheoretical + '; tested=' + sumTested + '; success=' + sumSuccess + '; answer leaks=' + leaks.length + '; licenses/workflow/brand/iOS/lightening checks passed.');
