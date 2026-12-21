import { glob } from "glob";
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

function verify(pattern?: string) {
  const args = ["scripts/verify-content.mjs"];
  if (pattern) args.push(pattern);
  const result = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.ifError(result.error);
  return { code: result.status, message: result.stdout + result.stderr };
}

test("checking the whole collection covers every exercise, reading and solution", async () => {
  const result = verify();
  assert.equal(result.code, 0, result.message);
  const count = (await glob("src/content/exercises/*.mdx")).length;
  assert.ok(count > 0);
  assert.ok(result.message.includes("教材 " + count * 8 + "件"));
});

test("a check with no matching files fails", () => {
  const result = verify("src/content/never-created/*.mdx");
  assert.notEqual(result.code, 0);
});

test("invalid metadata and empty diagrams do not pass the content check", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "dojo-example-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "item.mdx");
  const valid = `---
title: "API"
description: "確定時の応答"
difficulty: beginner
order: 1
tags: ["予約"]
verified: false
last_reviewed: null
sources: []
---

# API

## 入力

申し込みを受け付けます。
`;
  await writeFile(path, valid);
  assert.equal(verify(path).code, 0);
  for (const invalid of [
    valid.replace("verified: false", "verified: true").replace("null", '"2026-02-01"'),
    valid.replace("beginner", "unlisted"),
    valid.replace("order: 1", "order: 0"),
    valid.replace('title: "API"', 'title: ""'),
    valid.replace("null", '"2026-02-30"'),
    valid + "\n```mermaid\n  \n```\n",
  ]) {
    await writeFile(path, invalid);
    assert.notEqual(verify(path).code, 0);
  }
});
