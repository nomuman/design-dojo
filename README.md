# 設計道場

会議室Aの先約は10:00〜11:00。10:30から1時間の申し込みは、30分重なります。

**開始を15分ずつ遅らせると、何回目で予約できる？**

![予約が30分重なるケース。開始時刻や部屋を変えて結果を確かめられます](docs/booking.png)

<details>
<summary>10:45と11:00の判定を比べる</summary>

1回目の10:45は、まだ15分重なります。2回目の11:00なら、前の人と入れ替わりで予約できます。

会議室Bを選び、「同じ時間に2人が申し込んだら？」を開きます。1人ずつ確定まで進めたときと、先に2人とも空きを見たときで、確定件数を比べてください。二重予約が起きたら、操作順を保ったまま確定方法だけを変えて再生できます。「別の順番でも防げる？」で、実際に押せる全6通りを選んで再生できます。画面上の模型で、実際に予約はされません。

**Try a race.** Open “Race” below the timeline, select English and choose room B. Press the two buttons in order 1, 2, 2, 1. Replay the same steps with an atomic check and write. Which request loses the slot? Open “Does every order work?” to replay all six possible sequences. This simulation compares a stale availability check with a single atomic check and write.

では、2人が同時に「空き」を見て、重なる時間を選んだら、どこで二重予約を防ぎますか？

[2人の申し込みを追う](src/content/cases/01-simple-reservation/requirements.mdx) · [設計例を読む](src/content/solutions/01-simple-reservation/er-diagram.mdx)

</details>

[ローカルで起動する](#ローカルで起動する)と、「−」「＋」で時刻を動かせます。10:30のまま、会議室Bに替えてみてください。

## 3つの設計問題

| 題材 | 考えること | 設計例 |
| --- | --- | --- |
| [会議室の予約](src/content/exercises/01-simple-reservation.mdx) | 2人の申し込みが同時に届いたときに片方だけを確定する | [時間帯の排他制約](src/content/solutions/01-simple-reservation/er-diagram.mdx) |
| [タスクの共有と通知](src/content/exercises/02-todo-app.mdx) | 締切変更の直後に古い通知を送らない | [送信予定と再試行](src/content/solutions/02-todo-app/er-diagram.mdx) |
| [記事の編集と公開](src/content/exercises/03-blog-cms.mdx) | 承認待ちの本文や画像を読者に見せない | [版を指定した承認](src/content/solutions/03-blog-cms/er-diagram.mdx) |

演習を開くと、すぐに書き始められます。「問題の条件」で要件を確認し、「設計例と並べる」で自分の案と比較します。DB設計のER図は「図を拡大」で読めます。

![左の回答欄と右のテーブル設計を並べたDB設計の練習画面](docs/compare.png)

## 回答の保存と書き出し

入力はこのサイトを開いたブラウザの `localStorage` に自動保存されます。ホームから直近の演習の未記入項目に戻れます。同じブラウザを使う人も回答を読めます。実際の顧客情報や認証情報は書かないでください。

- **書き出す**　4項目の回答をテキストファイルとして手元に残します。ブラウザ内のデータを消す前に利用できます。
- **保存できないとき**　入力は画面に残ります。書き出すか、空き容量やブラウザ設定を確認して保存を再試行してください。
- **複数タブ**　別のタブでの変更を検出すると上書きを止めます。今の案を残すには、書き出してから「保存済みの回答を読み込む」を押します。
- **クリア**　確認後に、その演習の回答だけを消します。通常の保存済み回答は、同じ画面で書き直す前に「元に戻す」で取り消せます。別のタブで変更したりページを閉じたりすると取り消せません。

## 教材の出典

解説で「DB設計・ER図」を開くと、その章のURLを共有できます。「DB設計を書く」から同じ項目の回答欄に移れます。

問題、解説、設計例の末尾にある「参考資料」を開くと、その章で使った資料を読めます。本文から直接開ける資料は一覧から省いています。

教材を追加するときは、出典のURLを各MDXの `sources` に、一覧に出す名前を[資料名の対応表](scripts/source-titles.json)に記載します。確認済みにする前に、題材ごとの[確認例](.opencode/skills/content-review/SKILL.md)も参照してください。

## ローカルで起動する

Node.js 22.19以上とpnpm 10を使います。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

[localhost:3000](http://localhost:3000) を開きます。教材を編集したら `pnpm dev` を起動し直してMDXから画面用のデータを生成します。

## テストとビルド

```sh
node scripts/build-content.mjs
pnpm lint
pnpm exec tsc --noEmit
pnpm test
pnpm run build
```

- [回答と予約のテスト](tests/answers.test.ts)で保存・再開・書き出しと時間帯の判定を確認します。
- [教材の検査](scripts/verify-content.mjs)で必須項目、章の不足、JSON例、図の空欄を調べます。教材全体の検査だけを実行するには `node scripts/verify-content.mjs` を使います。
- [SQLのテスト](tests/examples.test.ts)はMDXに掲載したSQLを直接読み、PGliteの一時データベースで実行します。このテストで扱うのは、単一接続での処理です。複数の接続が書き込む場合には、[同時実行の確認手順](tests/concurrency.md)を使います。教材に記載した応答時間は設計上の目標です。

`pnpm run build` はOpenNextでCloudflare向けの成果物を生成します。公開するサイトのURLは `NEXT_PUBLIC_SITE_URL` で指定します。未設定のときは特定の配信先を正規URLとして埋め込みません。

### ブラウザで操作を確認する

```sh
pnpm exec playwright install chromium
pnpm run build:web
pnpm run test:browser
```

[操作テスト](tests/browser/exercises.spec.ts)では、キーボードでの予約時刻の変更、回答の復元、図のテキスト表示、別タブとの競合、保存できないときの書き出しを確認します。選ばなかった教材を読み込まないこと、読み込み中の案内、設計例と回答欄の行き来も検査します。画面の横幅と一部のアクセシビリティ項目も検査します。`pnpm start` で同じビルドを [localhost:3000](http://127.0.0.1:3000) に起動できます。

## 実装を読む

- [時刻のシミュレーション](src/components/ReservationTrial.tsx)と[重複判定](src/lib/schedule.ts)
- [演習の入力欄](src/components/ExerciseEditor.tsx)と[回答の保存・復元](src/lib/answers.ts)
- [回答と設計例の比較](src/components/DiffViewer.tsx)と[解説と設計例のタブ](src/components/StudyReader.tsx)
- [教材の本文](src/content)と[ページ移動中の表示](src/components/PageLink.tsx)
- [Cloudflareの設定](wrangler.jsonc)と[OpenNextの設定](open-next.config.ts)

見出しには [Gen Interface JP](https://github.com/yamatoiizuka/gen-interface-jp)（[SIL Open Font License 1.1](public/Gen-Interface-JP-OFL.txt)）を使用しています。本文は端末のフォントで表示します。

このリポジトリにはコード全体のライセンスを設定していません。依存ライブラリの利用条件は各ライブラリに従います。
