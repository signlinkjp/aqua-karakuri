// 70問の検証結果を JSON と Markdown に書き出す
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const D = p => path.join(ROOT, 'dist', p);
const ctx = { console, Math, JSON }; ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['aqua-specs.js', 'aqua-board.js', 'aqua-verify.js', 'glossary.js']) vm.runInContext(fs.readFileSync(D(f), 'utf8'), ctx);
vm.runInContext('globalThis.AQUA_SPECS=AQUA_SPECS;globalThis.GLOSSARY_BY_ID=GLOSSARY_BY_ID;globalThis.GLOSSARY=GLOSSARY;', ctx);
const S = ctx.AQUA_SPECS, GL = ctx.GLOSSARY_BY_ID;
const questions = JSON.parse(fs.readFileSync(D('questions.json'), 'utf8')).modes.flatMap(m => m.questions);
const results = ctx.AQ_VERIFY.runAll(S, GL);
const byId = Object.fromEntries(results.map(r => [r.id, r]));
const out = { generatedAt: new Date().toISOString(), summary: { total: results.length, passed: results.filter(r => r.ok).length, view3D: results.filter(r => r.view === '3D').length, view2D: results.filter(r => r.view === '2D').length, totalSuccessPathsChecked: results.reduce((n, r) => n + (r.successValue ? 1 : 0), 0) }, questions: [] };
for (const q of questions) {
  const r = byId[q.id];
  const spec = S[q.id];
  out.questions.push({
    id: q.id, title: q.title, tier: q.difficulty, access: q.access, view: r.view, scene: r.scene, apparatus: spec.apparatus,
    controls: spec.controls.map(c => c.label), goal: spec.goal, hints: spec.hints.length, terms: spec.terms,
    combinationChecks: r.combos, successValue: r.successValue, failureMessage: r.failureMessage, issues: r.issues, passed: r.ok
  });
}
const OUT = '/workspace/downloads/aqua-karakuri';
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(OUT + '/no004-question-verification.json', JSON.stringify(out, null, 2));

let md = '# AQUA KARAKURI No.004 — 全70問 個別検証結果\n\n';
md += '- 生成: ' + out.generatedAt + '\n';
md += '- 合格: ' + out.summary.passed + '/' + out.summary.total + '（3D ' + out.summary.view3D + '問 / 2D ' + out.summary.view2D + '問）\n';
md += '- 方法: 各問の操作つまみを総当たりし、`read()` の数値・`ok()` の成功判定・`fail()` の失敗分析・`win()` の解説を実際に計算。成功する操作と失敗する操作の両方が存在することを確認。\n';
md += '- 注意: これは物理モデルと判定の自動検証であり、iPhone実機での受入試験ではない。\n\n';
md += '| ID | 問題 | 難易度 | 表示 | 装置 | 操作 | 検証した組合せ | 結果 |\n|---|---|---|---|---|---|---|---|\n';
for (const q of out.questions) {
  md += '| ' + q.id + ' | ' + q.title + ' | ' + q.tier + ' | ' + q.view + ' | ' + q.apparatus + ' | ' + q.controls.join(' / ').replace(/\|/g, '\\|') + ' | ' + q.combinationChecks + ' | ' + (q.passed ? '✅ 合格' : '⚠️ ' + q.issues.join(';')) + ' |\n';
}
md += '\n## 失敗分析の例（操作内容に応じて文が変わる）\n\n';
for (const q of out.questions.filter((_, i) => i % 7 === 0).slice(0, 12)) {
  md += '- **' + q.id + ' ' + q.title + '**: ' + String(q.failureMessage).replace(/\n/g, ' ') + '\n';
}
fs.writeFileSync(OUT + '/no004-question-verification.md', md);
console.log('wrote json/md', out.summary);
