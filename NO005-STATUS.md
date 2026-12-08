# AQUA KARAKURI 🩵 No.005 開発版の状態（2026-12-08）

No.004 の独立監査で指摘された事項にすべて対応し、TestFlight Build 1 を
「Build 番号 1 のまま」安全に作れる状態にした開発版です。
**Apple への送信・GitHub Actions の実行・リポジトリ作成・Pages 公開はまだ行っていません。**

## この版で直したこと

1. `package-lock.json` を追加し、`npm ci`（98 パッケージ）が実際に通ることを確認。
2. `.github/workflows/ios-testflight.yml` を再構成。
   - `mode=build`（初期値・Secrets 不要）で **署名なしビルドだけ** を検証。
   - `mode=sign` で archive / IPA、`mode=upload` で別ジョブから TestFlight 送信。
   - 入力値・Secrets はすべて環境変数経由（`run:` への直接埋め込みなし）。
   - Build 番号の初期値は `1`、MARKETING_VERSION は `1.0.0` で整合を検査。
3. three.js（MIT）と Capacitor（MIT）の `THIRD-PARTY-LICENSES.txt` を dist / www /
   iOS バンドルに同梱し、アプリ内（プライバシー画面）から開けるようにした。ルートに `NOTICE`。
4. 全70問の品質追補。
   - 初期状態のまま「確かめる」で合格する 12 問を修正（初期値を「まだ条件がそろわない側」に変更）。
   - 常に `true` だった観察型 2 問（M02-Q03 / M03-Q09）を、観察を終えないと合格しない判定に変更。
   - 「装置を動かしていない」「比較が1つだけ」では合格しない共通ゲート（`aqua-gate.js`）を追加。
   - 失敗分析が正解を直接言っていた 16 問を、「なぜ失敗したか・次に何を確かめるか」に書き換え。
   - 総当たり検証を最後まで実行し、**理論総数 3,887 通り = 実測 3,887 通り** を記録。
5. 正式ブランド `AQUA KARAKURI 🩵` / `アクアからくり 🩵` をオープニング・ホーム・
   ヘッダー・フッターに反映（青い水滴＋金色の歯車アイコンは維持）。
6. 見た目・機能を変えない軽量化。
   - 未使用の `v020-reference.html`（104KB）・`test-pack.json`・`icon-120`・`icon-180` を同梱から外した。
   - PNG を可逆再圧縮（画素は完全一致）。
   - dist 1,554,319 → 1,406,153 bytes（9.5%減）。
7. App Store Connect API を**読み取り専用**で照会。
   - `jp.signlink.AquaKarakuri` の Bundle ID・App レコードは**存在しない**（新規登録が必要）。
   - 同種の名前（AQUA KARAKURI / アクアからくり）の App は無し。
   - Distribution 証明書 1 件（Tomoaki Shimabukuro、2027-12-02 まで）と
     Development 証明書 11 件。AquaKarakuri 用プロファイルは無し（14 件は他アプリ）。

## まだやっていないこと（承認・実機が必要）

- GitHub リポジトリ作成と Pages 公開（Safari 検証用 HTTPS URL）。
- Apple Developer での App ID `jp.signlink.AquaKarakuri` 作成と App Store Connect 登録。
- GitHub Secrets の登録と Actions の実行（`mode=build` → `mode=sign` → `mode=upload`）。
- Xcode での実ビルド・署名・IPA 作成・TestFlight 送信（この環境に Xcode と実機が無い）。
- iPhone 実機での表示・音・バイブ・FPS・保存復元の確認。

## 未完成6機能（Build 2 以降の対象として維持）

WATER X-RAY / TIME CONTROL / WATER WORLD / 装置制作の本格的な物理計算 /
多言語全面対応 / 追加問題パック は、ホームと設定の「開発計画（WIP）」に残しています。
