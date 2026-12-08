// AQUA KARAKURI No.004 — 回帰テスト
// 全70問の仕様・物理・判定・失敗分析・ヒント・用語、配管盤の解答、
// iOS配布物（アイコン/PrivacyInfo/プロジェクト）までを検査する。
const fs = require('fs');
const vm = require('vm');
const assert = require('assert');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const D = p => path.join(ROOT, 'dist', p);
const ctx = { console, Math, JSON };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(D('aqua-specs.js'), 'utf8') + '\n;globalThis.AQUA_SPECS=AQUA_SPECS;', ctx);
vm.runInContext(fs.readFileSync(D('aqua-board.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(D('aqua-verify.js'), 'utf8'), ctx);
vm.runInContext(fs.readFileSync(D('glossary.js'), 'utf8') + '\n;globalThis.GLOSSARY_BY_ID=GLOSSARY_BY_ID; globalThis.GLOSSARY=GLOSSARY;', ctx);
vm.runInContext(fs.readFileSync(D('physics.js'), 'utf8') + '\n;globalThis.Physics=Physics;', ctx);

const S = ctx.AQUA_SPECS;
const GL = ctx.GLOSSARY_BY_ID;
const data = JSON.parse(fs.readFileSync(D('questions.json'), 'utf8'));
const questions = data.modes.flatMap(m => m.questions);

// 1. 70問が過不足なく仕様化されている
assert.strictEqual(questions.length, 70);
assert.strictEqual(Object.keys(S).length, 70);
for (const q of questions) {
  assert(S[q.id], '仕様がない: ' + q.id);
  assert.strictEqual(S[q.id].tier, q.difficulty, '難易度が一致しない: ' + q.id);
}

// 2. 各問の物理・判定・失敗分析・ヒント・用語
const views = { '3D': 0, '2D': 0 };
for (const [id, spec] of Object.entries(S)) {
  views[spec.view]++;
  assert(['3D', '2D'].includes(spec.view), id + ' の表示種別');
  assert(spec.apparatus && spec.apparatus.length > 2, id + ' の装置名');
  assert(spec.goal && spec.goal.length > 8, id + ' の目標文');
  assert(spec.hints.length === 3, id + ' の3段階ヒント');
  assert(spec.terms.length >= 1, id + ' の用語');
  spec.terms.forEach(t => assert(GL[t], id + ' の未登録用語 ' + t));
  assert(typeof spec.read === 'function' && typeof spec.ok === 'function' && typeof spec.fail === 'function', id + ' の関数');
  assert(spec.win && spec.win({ h: 1, d: 1, out: 1, l: 1, r: 1, a: 1, b: 1, ballast: 1, f: 1, open: 1, angle: 1, area: 1, box: 1, water: 1, rated: 1, side: 1, route: 1, hole: 1, tank: 1, dir: 1, vent: 1, t: 1, shape: 1, x: 1, v: 1, len: 1, head: 1, vol: 1, p: 1, g: 1, plan: 1, depth: 1, amount: 1, site: 1, fill: 1, seal: 1 }, { rows: [{ label: 'x', value: '1' }] }), id + ' の成功解説');
}
assert.strictEqual(views['3D'] + views['2D'], 70);

// 3. 総当たり検証（成功する操作・失敗する操作の両方が存在）
const results = ctx.AQ_VERIFY.runAll(S, GL);
const bad = results.filter(r => !r.ok);
assert.strictEqual(JSON.stringify(bad.map(r => r.id + ':' + r.issues.join(','))), '[]');

// 4. 配管盤（M06）は解答手順で完成し、空盤では完成しない
for (const id of ['M06-Q01', 'M06-Q02', 'M06-Q03', 'M06-Q04', 'M06-Q07', 'M06-Q10']) {
  const sol = ctx.AQ_BOARD.applySolution(S[id]);
  assert(sol.result.ok, id + ' の解答手順');
  assert(!ctx.AQ_BOARD.result(ctx.AQ_BOARD.create(S[id])).ok, id + ' が初期状態で完成');
}

// 5. 物理の代表値（教材近似の式と一致するか）
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);
const r0102 = S['M01-Q02'].read({ a: 0, h: 2 });
assert(near(Number(r0102.rows[1].value), 19.6, 0.15), '静水圧 2m ≒ 19.6kPa');
const r0104 = S['M01-Q04'].read({ f: 10 });
assert.strictEqual(Number(r0104.rows[1].value), 40, 'パスカル 10N×4 = 40N');
const r0506 = S['M05-Q06'].read({ shape: 1 });
assert(r0506.rows[2].value.indexOf('1.96') >= 0, '浮力 200g ≒ 1.96N');
const r0304 = S['M03-Q04'].read({ angle: 0 });
assert(near(Number(r0304.rows[1].value), 0.32, 0.01), '30°の最高点 0.32m');
const r0305 = S['M03-Q05'].read({ angle: 60 });
assert(near(Number(r0305.rows[1].value), 2.21, 0.02), '60°の飛距離 = 30°と同じ 2.21m');
const r0401 = S['M04-Q01'].read({ t: 10 });
assert.strictEqual(Number(r0401.rows[3].value), 100, '流入10-放流6 で 10秒後 +40L → 100L');
const r0204 = S['M02-Q04'].read({ d: 30 });
assert(near(Number(r0204.rows[2].value), 0.26, 0.02), 'ボイル 30m で約0.26L（水面1L）');
const r0709 = S['M07-Q09'].read({ v: -2 });
assert.strictEqual(Number(r0709.rows[2].value), 0, '海流+2と機体-2で0');

// 6. 失敗分析が操作内容に応じて変わる（汎用文の使い回しでない）
let failTexts = new Set();
for (const [id, spec] of Object.entries(S)) {
  if (spec.board) { failTexts.add(spec.fail({}, {})); continue; }
  const values = spec.controls.map(c => c.type === 'range' ? c.min : 0);
  const v0 = {}; spec.controls.forEach((c, i) => v0[c.k] = values[i]);
  failTexts.add(spec.fail(v0, { rows: [{ label: 'x', value: '1' }] }));
}
assert(failTexts.size >= 60, '失敗分析の文が70問で個別化されている（' + failTexts.size + '/70）');

// 7. 既存データの維持（70問・FREE21・PRO49・全問の解説）
assert.strictEqual(questions.filter(q => q.access === 'FREE').length, 21);
assert.strictEqual(questions.filter(q => q.access === 'PRO').length, 49);
questions.forEach(q => assert(q.explanation && q.answer && q.en && q.en.prompt));

// 8. ブランド・アセット
assert(fs.existsSync(D('icon.svg')), 'icon.svg');
const icon = fs.readFileSync(D('icon-1024.png'));
const w = icon.readUInt32BE(16), h = icon.readUInt32BE(20), colorType = icon[25];
assert.strictEqual(w, 1024); assert.strictEqual(h, 1024);
assert.strictEqual(colorType, 2, 'アイコンはRGB（透過なし）');
assert(fs.existsSync(D('manifest.webmanifest')));
assert(fs.existsSync(D('privacy.html')));

// 9. iOSプロジェクト（未署名・未アップロードの準備物）
const ios = p => path.join(ROOT, 'ios', p);
assert(fs.existsSync(ios('App/App.xcodeproj/project.pbxproj')), 'Xcodeプロジェクト');
const pbx = fs.readFileSync(ios('App/App.xcodeproj/project.pbxproj'), 'utf8');
assert(pbx.includes('PRODUCT_BUNDLE_IDENTIFIER = jp.signlink.AquaKarakuri;'), 'Bundle ID');
assert(pbx.includes('MARKETING_VERSION = 1.0.0;'), 'バージョン');
assert(pbx.includes('PrivacyInfo.xcprivacy'), 'PrivacyInfo の登録');
const info = fs.readFileSync(ios('App/App/Info.plist'), 'utf8');
assert(info.includes('AQUA KARAKURI'), 'アプリ表示名');
assert(info.includes('UILaunchStoryboardName'), '起動画面');
const priv = fs.readFileSync(ios('App/App/PrivacyInfo.xcprivacy'), 'utf8');
assert(priv.includes('NSPrivacyTracking') && priv.includes('CA92.1'), 'プライバシーマニフェスト');
assert(fs.existsSync(ios('App/App/AppDelegate.swift')), 'AppDelegate');
assert(fs.readFileSync(ios('App/App/AppDelegate.swift'), 'utf8').includes('AquaHapticsPlugin'), 'ネイティブ触覚');
assert(fs.existsSync(ios('App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')), 'アプリアイコン');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'capacitor.config.json'), 'utf8'));
assert.strictEqual(cfg.appId, 'jp.signlink.AquaKarakuri');
assert.strictEqual(cfg.webDir, 'www');

// 10. オフライン（外部URLを実行時に読みに行かない）
const html = fs.readFileSync(D('index.html'), 'utf8');
assert(!/src="https?:/.test(html), 'index.html が外部スクリプトを読み込む');
for (const f of ['app.js', 'aqua-3d.js', 'aqua-lab.js', 'brand.js']) {
  const src = fs.readFileSync(D(f), 'utf8');
  assert(!/fetch\(['"]https?:/.test(src), f + ' が外部へfetchする');
}
assert(fs.existsSync(D('vendor/three.min.js')), 'three.js を同梱');

// 11. 未完成6機能が計画として残っている（画面テキスト）
const appSrc = fs.readFileSync(D('app.js'), 'utf8');
for (const t of ['WATER X-RAY', 'TIME CONTROL', 'WATER WORLD', '装置制作の本格的な物理計算', '多言語全面対応', '追加問題パック']) {
  assert(appSrc.includes(t), '計画に残す: ' + t);
}

console.log('PASS: 70/70 questions verified (3D ' + views['3D'] + ' / 2D ' + views['2D'] + '), boards solvable, physics spot checks, brand assets, iOS scaffold, offline bundle, WIP plan kept.');
