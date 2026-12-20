import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import axe from "axe-core";

declare global {
  interface Window {
    axe: typeof axe;
  }
}

const exercise = "/exercises/01-simple-reservation";

async function checkLayout(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThan(2);
  await page.addScriptTag({ content: axe.source });
  const issues = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
      },
    });
    return violations.map(({ id, nodes }) => [
      id,
      nodes.map((node) => node.target),
    ]);
  });
  expect(issues).toEqual([]);
}

async function write(page: Page, text: string) {
  const field = page.locator("#answer-folder");
  await expect(field).toBeEnabled();
  await field.fill(text);
}

async function exportedText(page: Page) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "書き出す" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("01-simple-reservation.txt");
  return readFile(await file.path(), "utf8");
}

test("予約の終了時刻と次の開始時刻が等しければ重ならない", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  const start = page.getByRole("slider", { name: "予約したい時間" });
  await checkLayout(page);
  await start.press("ArrowRight");
  await expect(page.getByText(/15分重なります/)).toBeVisible();
  await start.press("ArrowRight");
  await expect(page.getByText(/入れ替わる/)).toBeVisible();
  await page.getByRole("button", { name: "最初に戻す" }).click();
  await page.getByRole("button", { name: "会議室B" }).click();
  await expect(page.getByText(/別の部屋なので/)).toBeVisible();
});

test("回答を再読み込みし、キーボードで設計例と図の定義を開く", async ({
  page,
}) => {
  await page.goto(exercise + "#write-db");
  const field = page.locator("#answer-db");
  await field.fill("キャンセルした予約を除く");
  await expect(page.getByText("保存済み")).toBeVisible();
  await page.reload();
  await expect(field).toHaveValue("キャンセルした予約を除く");
  await page.getByRole("button", { name: "設計例と並べる" }).press("Enter");
  const graph = page.getByRole("region", { name: "テーブルの関係図" });
  await expect(graph.locator("svg")).toBeVisible();
  await checkLayout(page);
  await page.getByText("図の定義をテキストで読む").press("Enter");
  await expect(page.locator("details pre")).toContainText("RESERVATION");
  await page.getByRole("link", { name: "設計例をまとめて読む" }).click();
  await page.getByRole("tab", { name: /DB設計/ }).click();
  await expect(page.locator(".mermaid svg")).toBeVisible();
  await expect(page.locator(".my-draft pre")).toHaveText(
    "キャンセルした予約を除く",
  );
  await checkLayout(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await checkLayout(page);
});

test("別のタブで保存された回答を上書きせず、入力途中の案を書き出せる", async ({
  page,
  context,
}) => {
  const other = await context.newPage();
  await page.goto(exercise);
  await other.goto(exercise);
  await expect(other.locator("#answer-folder")).toBeEnabled();
  await write(page, "先に保存した案");
  await expect(other.getByText(/別のタブで回答が変わりました/)).toBeVisible();
  await write(other, "まだ保存していない案");
  await expect(other.getByRole("button", { name: "クリア" })).toBeDisabled();
  expect(await exportedText(other)).toContain("まだ保存していない案");
  await page.reload();
  await expect(page.locator("#answer-folder")).toHaveValue("先に保存した案");
});

test("ブラウザの保存が無効でも回答を手元に残せる", async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("disabled", "SecurityError");
      },
    }),
  );
  await page.goto(exercise);
  await write(page, "会議室ごとに制約を付ける");
  await expect(page.getByText(/保存領域を使えません/)).toBeVisible();
  expect(await exportedText(page)).toContain("会議室ごとに制約を付ける");
});
