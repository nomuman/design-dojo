# 2つの接続で設計例を試す

空の検証用データベースに、同じロールで2つの `psql` を接続します。以下では接続をA、Bと呼びます。テーブルは接続間で共有するため、この検証だけに使う新しいデータベースを用意してください。

## 重なる予約を同時に申し込む

Aで表を作ります。

```sql
CREATE TABLE reservation (
  id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  facility_id uuid NOT NULL,
  start_time timestamptz NOT NULL,
  end_time timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'confirmed'
    CHECK (status IN ('confirmed', 'cancelled'))
);
```

続けて[予約の設計例](../src/content/solutions/01-simple-reservation/er-diagram.mdx)のSQLを実行します。`btree_gist` が導入可能な環境が必要です。

Aで10時から11時までの予約を書き、まだ確定しません。

```sql
BEGIN;
INSERT INTO reservation (facility_id, start_time, end_time)
VALUES ('00000000-0000-4000-8000-000000000001',
        '2026-05-18 10:00+09', '2026-05-18 11:00+09');
```

Bで同じ部屋に、10時半からの予約を書きます。

```sql
INSERT INTO reservation (facility_id, start_time, end_time)
VALUES ('00000000-0000-4000-8000-000000000001',
        '2026-05-18 10:30+09', '2026-05-18 11:30+09');
```

BはAの確定か取り消しを待ちます。Aで `COMMIT;` を実行すると、Bは排他制約により失敗します。Bで `\echo :SQLSTATE` を実行し `23P01` を確認します。`SELECT count(*) FROM reservation;` の結果は1件です。

施設IDと開始時刻の組を一意にするだけでは、この例の10時と10時半は両方とも通ります。事前に空き時間を検索しても、Aが確定する前はBの通常の検索結果にAの予約は現れません。[時間帯の排他制約](https://www.postgresql.org/docs/current/rangetypes.html#RANGETYPES-CONSTRAINT)は、同じ部屋で重なる範囲を書き込む段階で競合を検出します。

### 追加の条件

各行で別の施設IDを使い、同じ初期状態から始めます。

| Aが行う処理 | Aの確定前にBが行う処理 | 期待する結果 |
| --- | --- | --- |
| 10時の予約を挿入し、最後に `ROLLBACK` | 10時半の予約を作成 | Bが成功する |
| 10時の予約を挿入 | 既存の13時の予約を10時半に変更 | Bが失敗し13時の予約は残る |
| 既存の10時の予約を `cancelled` に変更 | 同じ時間を予約 | Aが確定した後にBが成功する |

## 通知を二重に作らない

[タスクの設計例](../src/content/solutions/02-todo-app/er-diagram.mdx)と[テストの表定義](examples.test.ts)を使います。予定のIDに対応するタスクを先に、次に予定を `SELECT … FOR UPDATE` で取得し、同じトランザクション内で通知のSQLを実行します。

1. Aで期限と `reminder_version` を更新しておき、Bで古い予定を処理します。Aの確定後、Bは通知を作りません。
2. 最新版の予定でA、Bの順に通知を作ります。Aが確定するとBも進み、同じ予定の通知は1件だけ残ります。

## 審査中に記事を修正する

[記事の設計例](../src/content/solutions/03-blog-cms/er-diagram.mdx)で、第1版を公開中、第2版を申請中にします。Aで現在の版を3に進め、申請中の版を空にします。Bで第2版の承認を実行してからAを確定します。

Bの更新件数は0件です。公開用の取得SQLからは、引き続き第1版のタイトルと本文が返ります。

これらの例はPostgreSQLの既定の分離レベル `Read Committed` を想定しています。[行ロック](https://www.postgresql.org/docs/current/explicit-locking.html#LOCKING-ROWS)と[トランザクションの分離レベル](https://www.postgresql.org/docs/current/transaction-iso.html)も参照してください。
