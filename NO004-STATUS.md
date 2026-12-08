# AQUA KARAKURI 🩵 No.004 開発版の状態

作業日: 2026-12-08 / 基点: `AQUA-KARAKURI-No003-dev-source.zip`（復元用バックアップは `downloads/aqua-karakuri/`）

## できたこと

- **全70問の装置化**：1問ごとに固有の装置名・操作・物理計算・成功判定・失敗分析・3段階ヒント・成功解説・科学用語を実装（`dist/aqua-specs.js`）。初級は1操作、中級は比較、上級は複数条件の同時成立という難易度差。
- **70/70の自動検証**：操作の総当たりで成功する操作と失敗する操作の両方を確認（`dist/aqua-verify.js`, `tests/no004.test.cjs`）。
- **3D 31問 / 2D 39問**：three.js の3D（水車、潜水艇、噴水、ダム、船、ウミガメ等）と、SVGの断面図・水流アニメーション。水の波・噴流・気泡・水位を毎フレーム計算。
- **正式オープニング**：ハート型の水滴が落ち、ハート型の波紋が広がり、水滴＋歯車のアイコンと `AQUA KARAKURI` が現れる（`dist/brand.js` + `lab.css`）。スキップ可、動きを抑える設定に対応。
- **ブランド**：`icon.svg`（青い水滴＋金色の歯車）から 1024/512/192/180 のPNGを生成。1024はRGB・透過なし。
- **iOS（TestFlight Build 1 準備）**：Capacitor 8（SPM）のXcodeプロジェクト、Bundle ID `jp.signlink.AquaKarakuri`、Version 1.0.0 / Build 1、起動画面、PrivacyInfo.xcprivacy、ネイティブ触覚 `AquaHaptics`、AVAudioSession、TestFlightワークフロー雛形（手動・upload初期値no）。
- **音**：BGM（静かな水のパッド）と効果音（水滴・成功・失敗・ヒント）をWebAudioで合成。外部素材・有料サービスなし。
- **保存・復元・オフライン**：localStorage のスキーマ4、Service Worker キャッシュ。実ブラウザでリロード復元とオフライン起動を確認。
- **開発用テスト画面**：全70問の合否・3D/2D・難易度を一覧。設定から「開発用PRO試遊」ONで全70問を試験可能（開発版の既定はON）。
- **WIP 6機能**：画面上の「開発計画（WIP）」ページと `docs/no004-wip-plan.md` に維持。

## 検証（開発環境）

| 対象 | 結果 |
|---|---|
| `node test.js` / `no003-test.js` / `builder-test.js` | 合格（既存の70問・実験・図鑑・配管判定を維持） |
| `node tests/no004.test.cjs` | 合格（70/70、盤面解答、物理代表値、iOS成果物、オフライン同梱、WIP維持） |
| 実ブラウザ（Chromium モバイル相当） | 起動・ホーム・3D/2D問題・成功/失敗・ヒント・解説・配管盤・開発用テスト・計画・設定を操作確認。JSエラー0 |
| オフライン再読み込み | 起動成功（Service Worker） |
| 進捗の保存・復元 | リロード後も保持 |
| 性能 | 起動 0.3秒台、3D 30〜39fps、2D 60fps、入力 33ms、ヒープ10MB（SwiftShaderのソフトウェアGL。**iPhone実機ではない**） |

## 未完成・未検証

- **iPhone実機での操作・表示・音・バイブ・FPS**は未検証（この環境にiPhone/Xcodeがない）。
- **Xcodeでのビルド・署名・IPA作成・TestFlightアップロード**は未実施。プロジェクトと設定のみ用意。
- 3Dはプリミティブで組んだデザイン（外部3D素材なし）。美術品質は今後の課題。
- オープニングと効果音の聞こえ方、バイブの強さは実機で未確認。
- WATER X-RAY / TIME CONTROL / WATER WORLD / 装置制作の本格物理 / 多言語全面 / 追加パックは未実装（計画に維持）。
- 科学監修・英語全文翻訳は未実施。
- Safari検証用の公開HTTPS URLは、既存の開発用公開先が無いため未発行（手順はレポート参照）。
- 追加費用0円。Appleへの送信・有料サービス利用なし。
