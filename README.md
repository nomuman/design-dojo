# design-dojo

ソフトウェアの要件を読み、フォルダ構成・技術選定・API・DBの設計を自分の言葉で説明するための学習Webアプリです。設計事例を読む、演習に回答する、模範解答と比較する、という流れで学びます。

## 実装している機能

- 予約システム、Todoアプリ、ブログCMSの設計事例と演習
- MDXで管理する要件、アーキテクチャ、API、ER図の表示
- 4つの項目に分けた演習回答の入力・保存・削除
- 保存した回答と模範解答を見比べる画面
- 回答の入力状況に基づく進捗表示

回答はブラウザの `localStorage` に保存します。進捗は入力項目の充足率で、設計の正しさの採点ではありません。比較画面も回答を表示するもので、AIによる自動評価は実装していません。

## ローカルで起動する

Next.js 16、React 19、TypeScriptを使っています。リポジトリには `pnpm-lock.yaml` があるため、pnpmを使って依存関係をインストールします。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

ブラウザで `http://localhost:3000` を開きます。

## 確認とビルド

```sh
pnpm lint
node scripts/verify-content.mjs
```

コンテンツ検査はMDXの必須項目、日付形式、空の図などを調べます。教材の設計内容が正しいことを保証する検査ではありません。

`pnpm build` はコンテンツの生成後にOpenNextのCloudflare向けビルドを実行します。Cloudflareへの配備設定は [wrangler.jsonc](wrangler.jsonc) と [open-next.config.ts](open-next.config.ts) にあります。

今回のREADME更新ではコードとコマンド定義を照合しました。依存関係のインストール、アプリの起動、ビルド、Cloudflareへのデプロイは行っていません。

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
