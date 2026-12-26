import assert from "node:assert/strict";
import test from "node:test";
import {
  readAnswers,
  loadDraft,
  storeDraft,
  eraseDraft,
  storage as browserStorage,
  completedSections,
  type Answers,
} from "../src/lib/answers";

test("answers stay with their exercise across reloads and storage failures", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: storage } });
  try {
    const first = storeDraft(browserStorage(), loadDraft(browserStorage(), "todo"), {
      api: "GET /todos",
      db: "  ",
    });
    assert.equal(first.status, "ready");
    assert.deepEqual(readAnswers("reservation").answers, {});
    assert.equal(completedSections(readAnswers("todo").answers), 1);
    values.set("design-dojo-exercise-reservation", '{"db":2,"tech":"SQL","extra":"ignored"}');
    assert.deepEqual(readAnswers("reservation").answers, { tech: "SQL" });
    assert.ok(readAnswers("reservation").warning);
    values.set("design-dojo-exercise-reservation", "{");
    assert.ok(readAnswers("reservation").warning);
    assert.equal(eraseDraft(browserStorage(), loadDraft(browserStorage(), "reservation")).status, "ready");
    assert.equal(readAnswers("todo").answers.api, "GET /todos");

    storage.setItem = () => {
      throw new DOMException("Full", "QuotaExceededError");
    };
    assert.equal(storeDraft(browserStorage(), first, { api: "POST /todos" }).status, "unavailable");
    assert.equal(readAnswers("todo").answers.api, "GET /todos");
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
    assert.ok(readAnswers("todo").warning);
    assert.equal(eraseDraft(browserStorage(), first).status, "unavailable");
    assert.equal(storeDraft(browserStorage(), first, { api: "POST /todos" }).status, "unavailable");
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});

test("saving and clearing leave newer or malformed answers intact", async () => {
  const { loadDraft, storeDraft, eraseDraft } = await import("../src/lib/answers");
  const rows = new Map<string, string>();
  const storage = {
    getItem: (key: string) => rows.get(key) ?? null,
    setItem: (key: string, value: string) => rows.set(key, value),
    removeItem: (key: string) => rows.delete(key),
  };
  const slug = "01-simple-reservation";
  const early = loadDraft(storage, slug);
  const first = storeDraft(storage, early, { api: "POST /bookings" }, 100);
  assert.equal(first.status, "ready");
  assert.equal(loadDraft(storage, slug).updated, 100);
  const stale = storeDraft(storage, early, { api: "PUT /bookings" }, 101);
  assert.equal(stale.status, "conflict");
  assert.equal(stale.answers.api, "PUT /bookings");
  assert.equal(eraseDraft(storage, early).status, "conflict");
  assert.equal(loadDraft(storage, slug).answers.api, "POST /bookings");
  assert.equal(loadDraft(storage, "02-todo-app").answers.api, undefined);
  assert.equal(eraseDraft(storage, first).status, "ready");
  assert.deepEqual(loadDraft(storage, slug).answers, {});
  const key = "design-dojo-exercise-" + slug;
  rows.set(key, '{"folder":"src","db":false}');
  const broken = loadDraft(storage, slug);
  assert.equal(broken.status, "damaged");
  assert.equal(broken.answers.folder, "src");
  assert.equal(storeDraft(storage, broken, { db: "room_id" }).status, "damaged");
  assert.equal(rows.get(key), '{"folder":"src","db":false}');
  assert.equal(eraseDraft(storage, broken).status, "ready");
  assert.equal(rows.has(key), false);
  const denied = storeDraft(null, early, { db: "room_id" });
  assert.equal(denied.status, "unavailable");
  assert.equal(denied.answers.db, "room_id");
  const outOfSpace = {
    ...storage,
    setItem: () => {
      throw new Error("quota");
    },
  };
  const failed = storeDraft(outOfSpace, early, { db: "room_id" });
  assert.equal(failed.status, "unavailable");
  assert.equal(failed.answers.db, "room_id");
  assert.equal(storeDraft(storage, failed, failed.answers).status, "ready");
});

test("resume the latest unfinished topic, or compare the most recent finished one", async () => {
  const { nextLesson, answerText } = await import("../src/lib/answers");
  const make = (slug: string, answers: Answers, updated: number) => ({
    slug,
    answers,
    updated,
    status: "ready" as const,
    revision: null,
  });
  const first = make("booking", {}, 0);
  const todo = make("todo", { folder: "src", db: " " }, 30);
  const cms = make("cms", { api: "GET /posts", tech: "SQL" }, 50);
  const done = make("done", { folder: "src", api: "POST /", db: "id", tech: "TS" }, 80);
  assert.equal(nextLesson([]), undefined);
  assert.deepEqual(nextLesson([first, todo, cms, done]), { slug: "cms", section: "folder", review: false });
  assert.deepEqual(nextLesson([done, todo]), { slug: "todo", section: "tech", review: false });
  assert.deepEqual(nextLesson([first, done]), { slug: "booking", section: "folder", review: false });
  assert.deepEqual(nextLesson([done]), { slug: "done", section: "folder", review: true });
  const text = answerText("記事の公開", cms.answers);
  assert.ok(text.includes("記事の公開"));
  assert.match(text, /技術選定[\s\S]*SQL[\s\S]*API設計[\s\S]*GET \/posts/);
  assert.doesNotMatch(text, /revision|undefined|localStorage/);
});

test("the practice schedule allows back-to-back bookings and distinguishes rooms", async () => {
  const { checkBooking, formatTime } = await import("../src/lib/schedule");
  const existing = { room: "A", start: 600, end: 660, confirmed: true };
  const incoming = { room: "A", start: 630, end: 690 };
  assert.deepEqual(checkBooking(existing, incoming), { state: "overlap", minutes: 30 });
  assert.deepEqual(checkBooking(existing, { ...incoming, start: 645, end: 705 }), {
    state: "overlap",
    minutes: 15,
  });
  assert.deepEqual(checkBooking(existing, { ...incoming, start: 540, end: 600 }), { state: "free" });
  assert.deepEqual(checkBooking(existing, { ...incoming, start: 660, end: 720 }), { state: "free" });
  assert.deepEqual(checkBooking(existing, { ...incoming, start: 600, end: 660 }), {
    state: "overlap",
    minutes: 60,
  });
  assert.deepEqual(checkBooking(existing, { ...incoming, start: 540, end: 720 }), {
    state: "overlap",
    minutes: 60,
  });
  assert.equal(checkBooking(existing, { ...incoming, room: "B" }).state, "free");
  assert.equal(checkBooking({ ...existing, confirmed: false }, incoming).state, "free");
  for (const end of [630, 600, Infinity, NaN, 1500])
    assert.equal(checkBooking(existing, { ...incoming, end }).state, "invalid");
  assert.equal(formatTime(585), "09:45");
});

test("unreadable data stays protected when storage becomes available again", async () => {
  const { loadDraft, storeDraft, nextLesson } = await import("../src/lib/answers");
  const source = {
    getItem: () => '{"db":false,"folder":"src"}',
    setItem: () => assert.fail("unexpected write"),
    removeItem: () => assert.fail("unexpected clear"),
  };
  const broken = loadDraft(source, "booking");
  const typing = storeDraft(null, broken, { folder: "app" });
  assert.equal(typing.status, "damaged");
  assert.equal(typing.answers.folder, "app");
  assert.equal(storeDraft(source, typing, typing.answers).status, "damaged");
  assert.equal(nextLesson([broken, loadDraft(null, "todo")]), undefined);
  const available = loadDraft({ ...source, getItem: () => null }, "cms");
  assert.equal(nextLesson([broken, available])?.slug, "cms");
});

test("all six interleavings of two readers can be replayed with an atomic write", async () => {
  const { replayRace } = await import("../src/lib/schedule");
  const orders = ["1122", "1212", "1221", "2112", "2121", "2211"] as const;
  for (const order of orders) {
    const turns = Array.from(order, (v) => (v === "1" ? 1 : 2) as 1 | 2);
    const sequential = order[0] === order[1];
    const unsafe = replayRace(turns, false);
    const protectedRun = replayRace(turns, true);
    assert.equal(unsafe.confirmed, sequential ? 1 : 2, order);
    assert.equal(protectedRun.confirmed, 1, order);
    if (!sequential) {
      assert.equal(protectedRun.state[turns[2]], "booked");
      assert.equal(protectedRun.state[turns[3]], "lost");
    }
    assert.deepEqual(replayRace([...turns, 1, 2], true), protectedRun);
    assert.equal(replayRace(turns.slice(0, 1), false).confirmed, 0);
  }
});

test("enumerate only reachable turns, including both serial and racing orders", async () => {
  const { raceOrders, replayRace } = await import("../src/lib/schedule");
  const orders = raceOrders();
  assert.deepEqual(orders.map(({ turns }) => turns.join("")).sort(),
    ["112", "1212", "1221", "2112", "2121", "221"]);
  assert.equal(orders.filter(({ split }) => split > 1).length, 4);
  assert.equal(orders.filter(({ atomic }) => atomic === 1).length, orders.length);
  for (const { turns, split, atomic } of orders) {
    for (const mode of [true, false]) {
      const { trace, confirmed } = replayRace(turns, mode);
      assert.equal(confirmed, mode ? atomic : split);
      assert.equal(trace.length, turns.length);
      assert.equal(replayRace([...turns, 1, 2], mode).trace.length, turns.length);
    }
  }
});
