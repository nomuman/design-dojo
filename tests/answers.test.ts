import assert from "node:assert/strict";
import test from "node:test";
import { readAnswers, saveAnswers, clearAnswers, progress } from "../src/lib/answers";

test("answers stay with their exercise across reloads and storage failures", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  };
  Object.defineProperty(globalThis, "window", { configurable: true, value: { localStorage: storage } });
  try {
    assert.equal(saveAnswers("todo", { api: "GET /todos", db: "  " }), true);
    assert.deepEqual(readAnswers("reservation").answers, {});
    assert.equal(progress(readAnswers("todo").answers), 25);
    values.set("design-dojo-exercise-reservation", '{"db":2,"tech":"SQL","extra":"ignored"}');
    assert.deepEqual(readAnswers("reservation").answers, { tech: "SQL" });
    assert.ok(readAnswers("reservation").warning);
    values.set("design-dojo-exercise-reservation", "{");
    assert.ok(readAnswers("reservation").warning);
    assert.equal(clearAnswers("reservation"), true);
    assert.equal(readAnswers("todo").answers.api, "GET /todos");

    storage.setItem = () => { throw new DOMException("Full", "QuotaExceededError"); };
    assert.equal(saveAnswers("todo", { api: "POST /todos" }), false);
    assert.equal(readAnswers("todo").answers.api, "GET /todos");
    Object.defineProperty(window, "localStorage", { get() { throw new DOMException("Blocked", "SecurityError"); } });
    assert.ok(readAnswers("todo").warning);
    assert.equal(clearAnswers("todo"), false);
    assert.equal(saveAnswers("todo", { api: "POST /todos" }), false);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
  }
});
