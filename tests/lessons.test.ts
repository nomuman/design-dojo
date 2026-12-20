import test from "node:test";
import assert from "node:assert/strict";
import {
  getAllCases,
  getAllExercises,
  getCaseContent,
  getExerciseContent,
  getSolutionContent,
} from "../src/lib/content";
import { readingOrder, topic } from "../src/lib/topics";
import { sections } from "../src/lib/answers";

test("each exercise opens the matching reading and examples, with a prompt for every answer", () => {
  const all = getAllExercises();
  const cases = getAllCases();
  assert.ok(all.length >= 3);
  assert.deepEqual(
    cases.map((item) => item.slug),
    all.map((item) => item.slug),
  );
  for (const entry of all) {
    const page = getExerciseContent(entry.slug);
    assert.ok(page);
    const reader = getCaseContent(entry.slug);
    const solution = getSolutionContent(entry.slug);
    assert.ok(reader && solution);
    const info = topic(entry.slug, entry.title);
    assert.equal(page.meta.title, info.name);
    assert.equal(reader.meta.title, info.name);
    assert.deepEqual(
      reader.sections.map((s) => s.id),
      readingOrder,
    );
    assert.doesNotMatch(page.content, /<h1/);
    for (const section of sections) {
      assert.ok(info.questions[section.id]);
      const match = solution.sections.find((s) => s.id === section.reference);
      assert.ok(match?.content.trim());
    }
  }
});

test("an unknown lesson has no body, example or progress entry", () => {
  for (const slug of ["not-a-topic", "constructor"]) {
    assert.equal(getExerciseContent(slug), null);
    assert.equal(getCaseContent(slug), null);
    assert.equal(getSolutionContent(slug), null);
  }
});
