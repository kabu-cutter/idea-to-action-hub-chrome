# 🌱 Idea Hub Chrome

Markdownでアイデアを育て、タスク・ノート・画像・ゴール・作業ログをひとつにまとめる、ChromebookでLinuxなしに動くChrome拡張の試作版（0.0.22）です。

## 機能

- TASKS.md：編集、見出しジャンプ（日付見出しは「📅 日付一覧」1ボタンに集約し、新しい順に選択）、完了のON/OFF、チェック項目の自動継続、保存時の完了ログ。
- LOG.md：日時と作業ログの表示・原文編集。
- GOALS.md：年・月・ISO週の目標を閲覧・編集。月をまたぐ週は同一の目標。
- ノート（TXT/MD）と画像の一覧、作成・検索・関連付け。
- Google Driveの専用テスト領域とオフライン作業コピー（明示的な同期）。
- Ctrl+Sで保存、ゴール画面はShift+Enterで表示／編集切替。TASKSのShift+Enterは通常の改行。

## インストール（サンプルモード）

1. リポジトリをダウンロードし解凍します。
2. Chromeの拡張機能管理画面 `chrome://extensions` でデベロッパーモードを有効にします。
3. 「パッケージ化されていない拡張機能を読み込む」で `extension/` フォルダを選びます。
4. 拡張アイコンからIdea Hubを開きます。初期状態は端末内のサンプルです。LinuxやNode.jsは使用時には不要です。

## ローカルフォルダで使う（Drive不要）

Chromeの「ローカルフォルダを開く」をクリックし、専用フォルダを選択して読み書きの許可を与えます。既存のTASKS.md、LOG.md、GOALS.mdをそのまま使用します。不足ファイルは確認後に新規作成します。notes/ と img/ はメモや画像を追加した際に作られます。既存のデータを自動的に消去・置換しません。完了ログの再試行のために専用の管理ファイル（.idea-hub-completion-journal.json）が選択フォルダ内に作成される場合があります。

インターネットやGoogleアカウントは不要です。ブラウザがフォルダ選択に対応している必要があります。起動後は使うフォルダを再度選択してください。大切なデータはバックアップしてから試してください。

## Drive連携（開発者向け・任意）

この配布ソースには個人のGoogle OAuthクライアントID、固定拡張ID、アカウント、Driveファイル、認証情報は含めていません。ご自身のGoogle CloudプロジェクトでDrive APIを有効にし、OAuth同意画面とテストユーザーを設定してください。拡張のIDを拡張機能管理画面で確認してChrome拡張機能用OAuthクライアントを登録し、ローカルの `extension/manifest.json` にオブジェクトを設定します。

```json
"oauth2": {
  "client_id": "YOUR_CLIENT_ID.apps.googleusercontent.com",
  "scopes": ["https://www.googleapis.com/auth/drive.file"]
}
```

固定拡張IDが必要な場合はご自身の公開鍵による `key` 設定を利用してください。クライアントシークレットや認証トークンをソースへ入れないでください。拡張を再読み込みし、照合するご自身のGoogleアカウントのメールアドレスを非表示欄へ入力してDriveテスト接続を選びます。パスワードではありません。認証が必要な場合はGoogle公式の画面で操作してください。Googleのテストモードには認証有効期間等の制限があります。

参考：
- [Chrome Identity API](https://developer.chrome.com/docs/extensions/reference/api/identity)
- [Drive API OAuth scopes](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)

### AIに設定を手伝ってもらう

以下の依頼文を、お使いのAIにコピーして渡せます。

> Idea Hub Chromeを私のGoogleドライブにつなげたいです。このREADMEに沿って、私のGoogleアカウントでDrive APIとOAuthを設定する手順を手伝ってください。権限はdrive.fileだけ。ログインや承認は私が行います。課金や公開はしないでください。

パスワード・認証コード・トークンはAIに送らず、Google公式画面でご自身で入力してください。

## データと安全性

Driveは `drive.file` スコープを利用し、本人所有・非共有の専用フォルダに限定します。メールアドレスは照合用ハッシュとして端末に保存され、ファイル内容はGoogle Driveとの通信以外の外部サービスへ送信しません。オフライン作業コピーはIndexedDBに保存されます。同期時は既存の変更を検査しますが、複数ファイルの更新は完全な原子性を保証しません。重要なファイルは別途バックアップし、未同期の編集がある場合は拡張の削除や初期化をしないでください。

## 開発・テスト

Node.jsがある開発環境で `node --test tests/*.test.mjs` を実行してください。Drive APIと画面のテストは模擬環境を使用しています。ChromeOSでの実機テストとは区別します。Linux上の動作は今後確認します。

## ライセンス

MIT License（LICENSE）。元のVS Code版（Idea to Action Hub）由来のMarkdown処理を含みます。改良・再配布を歓迎します。
