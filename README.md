# AQUA KARAKURI 🩵

水で遊ぶ。水を学ぶ。水を操る。物理で解く水のパズル70問。

- 7モード × 10問（初級3・中級4・上級3）＝ 70問。FREE 21問 / PRO 49問（開発用PRO試遊で全問試験可能）
- 1問ごとに固有の装置・物理モデル・判定・失敗分析・3段階ヒント・成功解説
- 立体が向く31問は three.js の3D、残り39問は SVG の断面図・水流アニメーション
- 自由実験10種、水のふしぎ図鑑100項目、科学用語辞典、研究記録・称号、装置制作、追加パック基盤（No.001〜003から継承）
- iOS は Capacitor 8（SPM）の Xcode プロジェクトを同梱。Bundle ID `jp.signlink.AquaKarakuri`、Version 1.0.0（Build 1 準備）

## 構成

```
dist/            ブラウザで動く本体（そのまま配信できる）
  index.html     画面
  aqua-specs.js  70問の仕様（装置・物理・判定・失敗分析・ヒント・解説）
  aqua-2d.js     2D図解（SVG）
  aqua-3d.js     3Dシーン（three.js）
  aqua-lab.js    問題画面（操作→測定→確かめる→成功/失敗）
  aqua-board.js  配管盤の純粋ロジック
  aqua-verify.js 70問の個別検証
  brand.js       正式オープニング（ハートの水滴→波紋→アイコン→タイトル）
  aqua-audio.js  BGM・効果音・バイブ（WebAudio合成、外部素材なし）
  vendor/three.min.js
ios/             Capacitor の Xcode プロジェクト（TestFlight 用）
www/             dist を Capacitor 用にコピーしたもの（生成物）
tools/           ビルド・計測・スクリーンショット用スクリプト
tests/           No.004 / No.005 の回帰テスト
docs/            TestFlight ワークフロー、WIP計画
```

## 動かす

```bash
node tools/make-www.mjs      # www/ を作る
python3 -m http.server 8080 --directory www
# http://localhost:8080/
```

`file://` では動きません（fetch とモジュール解決のため）。HTTPS が必要な場合は
`python3 -m http.server` の代わりに任意の開発サーバー（例：`npx serve`）を使ってください。

## テスト

```bash
node test.js                 # 既存: 70問・実験・図鑑・物理境界
node no003-test.js           # 既存: 63問の装置定義
node builder-test.js         # 既存: 配管の接続・逆止弁
node tests/no004.test.cjs    # No.004: 70/70の総当たり検証、盤面、物理代表値、iOS成果物
node tests/no005.test.cjs    # No.005: 初期状態クリア不可・観察ゲート・答え漏れ・ライセンス・ワークフロー
```

## iOS（TestFlight Build 1 の準備）

- `capacitor.config.json` — appId `jp.signlink.AquaKarakuri`、appName `AQUA KARAKURI`、webDir `www`
- `ios/App/App.xcodeproj` — MARKETING_VERSION 1.0.0 / CURRENT_PROJECT_VERSION 1
- `ios/App/App/PrivacyInfo.xcprivacy` — トラッキングなし、UserDefaults（CA92.1）のみ
- `ios/App/App/AppDelegate.swift` — AVAudioSession（ambient）、ネイティブ触覚 `AquaHaptics`
- `.github/workflows/ios-testflight.yml` — 手動実行のみ。`mode` の初期値は `build`（署名なしビルド検証・Secrets不要）
- 第三者ライセンス — `THIRD-PARTY-LICENSES.txt`（three.js / Capacitor、MIT）を dist・www・iOS バンドルに同梱

実機・Xcode がこの開発環境に無いため、**未ビルド・未署名・未アップロード**です。
Apple への送信は行っていません。
