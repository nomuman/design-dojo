import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

async function sql(slug: string) {
  const path = "src/content/solutions/" + slug + "/er-diagram.mdx";
  const source = await readFile(path, "utf8");
  const blocks = Array.from(source.matchAll(/```sql\n([\s\S]*?)```/g), (match) => match[1]);
  assert.ok(blocks.length, "No SQL blocks in " + path);
  return blocks;
}

const id = (value: number) => "00000000-0000-4000-8000-" + value.toString().padStart(12, "0");

test("the booking example rejects overlap on create and change, and releases cancelled time", async (t) => {
  const [rules] = await sql("01-simple-reservation");
  const db = new PGlite({ extensions: { btree_gist } });
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE reservation (
      id int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      facility_id uuid NOT NULL,
      start_time timestamptz NOT NULL,
      end_time timestamptz NOT NULL,
      status text NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed','cancelled'))
    );
    ${rules}
  `);
  const book = (room: number, start: string, end: string) =>
    db.query("INSERT INTO reservation (facility_id, start_time, end_time) VALUES ($1,$2,$3)", [
      id(room),
      "2026-05-18 " + start + "+09",
      "2026-05-18 " + end + "+09",
    ]);
  await book(1, "10:00", "11:00");
  await assert.rejects(book(1, "10:30", "11:30"), { code: "23P01" });
  await book(1, "11:00", "12:00");
  await book(2, "10:30", "11:30");
  await assert.rejects(book(1, "12:00", "12:00"), { code: "23514" });
  await book(1, "13:00", "14:00");
  await assert.rejects(
    db.exec("UPDATE reservation SET start_time='2026-05-18 10:30+09' WHERE start_time='2026-05-18 13:00+09'"),
    { code: "23P01" },
  );
  assert.equal(
    (await db.query("SELECT id FROM reservation WHERE start_time='2026-05-18 13:00+09'")).rows.length,
    1,
  );
  await db.exec("UPDATE reservation SET status='cancelled' WHERE id=1");
  await book(1, "10:00", "11:00");
});

test("the notification example only delivers a due, current reminder once", async (t) => {
  const [deliver, index] = await sql("02-todo-app");
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE task (
      id uuid PRIMARY KEY,
      owner_id uuid NOT NULL,
      status text NOT NULL,
      due_at timestamptz,
      reminder_version int NOT NULL
    );
    CREATE TABLE reminder (
      id uuid PRIMARY KEY,
      task_id uuid NOT NULL REFERENCES task,
      version int NOT NULL,
      kind text NOT NULL,
      run_at timestamptz NOT NULL,
      state text NOT NULL,
      UNIQUE(task_id,version,kind)
    );
    CREATE TABLE notification (
      reminder_id uuid PRIMARY KEY REFERENCES reminder,
      recipient_id uuid NOT NULL,
      created_at timestamptz NOT NULL
    );
    ${index}
  `);
  await db.query("INSERT INTO task VALUES ($1,$2,'todo',now()+interval '12 hours',2)", [id(1), id(2)]);
  const add = (n: number, version: number, kind: string, delay: number) =>
    db.query("INSERT INTO reminder VALUES ($1,$2,$3,$4,now()+$5::int * interval '1 hour','pending')", [
      id(n),
      id(1),
      version,
      kind,
      delay,
    ]);
  await add(3, 1, "before", -1);
  await add(4, 2, "before", -1);
  await add(5, 2, "overdue", 12);
  const count = async (n: number) => (await db.query(deliver, [id(n)])).rows.length;
  assert.equal(await count(3), 0);
  assert.equal(await count(5), 0);
  await db.exec("UPDATE task SET status='done'");
  assert.equal(await count(4), 0);
  await db.exec("UPDATE task SET status='in_progress'");
  assert.equal(await count(4), 1);
  assert.equal(await count(4), 0);
  await db.exec("UPDATE task SET due_at=now()-interval '5 minutes',reminder_version=3");
  await add(6, 3, "before", -25);
  await add(7, 3, "overdue", -1);
  assert.equal(await count(6), 0);
  assert.equal(await count(7), 1);
  assert.deepEqual((await db.query("SELECT DISTINCT recipient_id FROM notification")).rows, [
    { recipient_id: id(2) },
  ]);
});

test("an approval only publishes the article revision the reviewer read", async (t) => {
  const [approve, read] = await sql("03-blog-cms");
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE article (
      id uuid PRIMARY KEY,
      current_revision int NOT NULL,
      pending_revision int,
      published_revision int,
      approved_by uuid,
      published_at timestamptz
    );
    CREATE TABLE article_revision (
      article_id uuid REFERENCES article,
      revision int NOT NULL,
      title text NOT NULL,
      body text NOT NULL,
      PRIMARY KEY (article_id,revision)
    );
  `);
  await db.query("INSERT INTO article (id,current_revision,pending_revision) VALUES ($1,2,2)", [id(1)]);
  await db.query("INSERT INTO article_revision VALUES ($1,1,'v1','a'),($1,2,'v2','b'),($1,3,'v3','c')", [
    id(1),
  ]);
  const publish = async (version: number) => (await db.query(approve, [id(1), version, id(9)])).rows.length;
  const titles = async () => (await db.query<{ title: string }>(read, [id(1)])).rows.map((row) => row.title);
  assert.deepEqual(await titles(), []);
  assert.equal(await publish(1), 0);
  assert.equal(await publish(2), 1);
  assert.equal(await publish(2), 0);
  assert.deepEqual(await titles(), ["v2"]);
  await db.exec("UPDATE article SET current_revision=3,pending_revision=3");
  assert.deepEqual(await titles(), ["v2"]);
  assert.equal(await publish(2), 0);
  assert.equal(await publish(3), 1);
  assert.deepEqual(await titles(), ["v3"]);
  await db.exec("UPDATE article SET published_revision=NULL");
  assert.deepEqual(await titles(), []);
});
