# design-dojo

同じ施設に二人が同時に予約を入れたら、どこで重複を防ぎますか。まず[予約システムの要件](src/content/exercises/01-simple-reservation.mdx)を読み、APIとテーブルを設計します。書き終えたら[設計事例](src/content/cases/01-simple-reservation)と比べてください。

## 実装している機能

- 予約システム、Todoアプリ、ブログCMSの設計事例と演習
- MDXで管理する要件、アーキテクチャ、API、ER図の表示
- 4つの項目に分けた演習回答の入力・保存・削除
- 保存した回答と模範解答を見比べる画面
- 回答の入力状況に基づく進捗表示

回答は「保存」を押したときに、このブラウザの `localStorage` へ保存します。保存できない場合は入力を残して通知します。ページを閉じる前に回答をコピーしてください。

進捗は入力項目の充足率で、設計の正しさの採点ではありません。比較画面も回答を表示するもので、AIによる自動評価は実装していません。

## ローカルで起動する

Node.js 22.19以上とpnpm 10を使います。フレームワークはNext.js 16、画面はReact 19とTypeScriptで実装しています。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

ブラウザで `http://localhost:3000` を開きます。

## 確認とビルド

```sh
pnpm lint
pnpm test
node scripts/verify-content.mjs
```

コンテンツ検査はMDXの必須項目、日付形式、空の図などを調べます。教材の設計内容が正しいことを保証する検査ではありません。

`pnpm build` はコンテンツの生成後にOpenNextのCloudflare向けビルドを実行します。Cloudflareへの配備設定は [wrangler.jsonc](wrangler.jsonc) と [open-next.config.ts](open-next.config.ts) にあります。

公開する場合は `NEXT_PUBLIC_SITE_URL` に自分のサイトのURLを指定します。未設定のときは、特定の配信先を正規URLとして出力しません。

## コードと教材

| 場所 | 内容 |
|---|---|
| [src/app](src/app) | 事例・演習・解答の画面 |
| [ExerciseEditor.tsx](src/components/ExerciseEditor.tsx) | 回答の入力とブラウザ内保存 |
| [DiffViewer.tsx](src/components/DiffViewer.tsx) | 保存済み回答の比較用表示 |
| [src/content](src/content) | 事例、演習、模範解答のMDX |
| [scripts/verify-content.mjs](scripts/verify-content.mjs) | 教材ファイルの検査 |

## ライセンス

このリポジトリにはコード全体のライセンスを設定していません。依存ライブラリの利用条件は各ライブラリに従います。
