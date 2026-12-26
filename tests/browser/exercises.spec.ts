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
  const fonts = await page.evaluate(async () => {
    const loaded = await Promise.all(
      [400, 700].map((weight) => document.fonts.load(weight + ' 16px "LINE Seed JP"', "日本語 ABC 123")),
    );
    const nodes = document.querySelectorAll("body, button, input, textarea, select, pre, code");
    return {
      weights: loaded.map((faces) => faces.some((face) => face.status === "loaded")),
      families: [...new Set(Array.from(nodes, (node) => getComputedStyle(node).fontFamily.replace(/["']/g, "")))],
    };
  });
  expect(fonts).toEqual({ weights: [true, true], families: ["LINE Seed JP"] });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
  ).toBeLessThan(2);
  await page.addScriptTag({ content: axe.source });
  const issues = await page.evaluate(async () => {
    const { violations } = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
      },
    });
    return violations.map(({ id, nodes }) => [id, nodes.map((node) => node.target)]);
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

test("準備中は予約時刻と部屋を固定し、最初の操作から判定を更新する", async ({ page }) => {
  const scripts = Promise.withResolvers<void>();
  await page.route("**/*", async (route) => {
    if (route.request().resourceType() === "script") await scripts.promise;
    await route.continue();
  });
  const start = page.getByRole("slider", { name: "希望時間" });
  const room = page.getByRole("button", { name: "会議室B" });
  try {
    await page.goto("/", { waitUntil: "commit" });
    await expect(start).toBeDisabled();
    await expect(room).toBeDisabled();
    await expect(page.getByRole("button", { name: "最初に戻す" })).toBeDisabled();
    await expect(page.getByText(/30分重なります/)).toBeVisible();
  } finally {
    scripts.resolve();
  }
  await expect(start).toBeEnabled();
  await start.press("ArrowRight");
  await expect(start).toHaveValue("645");
  await expect(start).toHaveAttribute("aria-valuetext", "10:45 – 11:45");
  await expect(page.locator("output")).toHaveText("10:45 – 11:45");
  await expect(page.getByText(/15分重なります/)).toBeVisible();
  await room.click();
  await expect(page.getByText(/別の部屋なので/)).toBeVisible();
});

test("予約の終了時刻と次の開始時刻が等しければ重ならない", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  const start = page.getByRole("slider", { name: "希望時間" });
  await checkLayout(page);
  await start.press("ArrowRight");
  await expect(page.getByText(/15分重なります/)).toBeVisible();
  await start.press("ArrowRight");
  await expect(page.getByText(/入れ替わる/)).toBeVisible();
  await page.getByRole("button", { name: "最初に戻す" }).click();
  await page.getByRole("button", { name: "会議室B" }).click();
  await expect(page.getByText(/別の部屋なので/)).toBeVisible();
});

test("選んでいない教材を読み込まず、キーボードで予約の演習を開く", async ({ page }) => {
  const requested = new Set<string>();
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (/^\/(cases|exercises)(\/|$)/.test(pathname)) requested.add(pathname);
  });
  await page.goto("/");
  const start = page.getByRole("slider", { name: "希望時間" });
  await expect(start).toBeEnabled();
  await start.press("ArrowRight");
  await expect(page.getByText(/15分重なります/)).toBeVisible();
  const link = page.getByRole("link", { name: "会議室の予約の演習" });
  await link.scrollIntoViewIfNeeded();
  await link.press("Enter");
  await expect(page.locator("#answer-folder")).toBeEnabled();
  await expect(page).toHaveURL(exercise);
  expect([...requested]).toEqual([exercise]);
});

test("ページの読み込みを待つ間だけ案内を出す", async ({ page }) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  await page.route(
    (url) => url.pathname === exercise,
    async (route) => {
      await promise;
      await route.continue();
    },
  );

  await page.goto("/");
  const notice = page.getByRole("status").filter({ hasText: "ページを開いています" });
  await expect(notice).toBeHidden();
  try {
    await page.getByRole("link", { name: "予約の設計を書く" }).click();
    await expect(notice).toBeVisible();
  } finally {
    resolve();
  }
  await expect(page.locator("#answer-folder")).toBeEnabled();
  await expect(notice).toBeHidden();
});

test("回答を再読み込みし、キーボードで設計例と図の定義を開く", async ({ page }) => {
  await page.goto(exercise + "#write-db");
  const field = page.locator("#answer-db");
  await field.fill("キャンセルした予約を除く");
  await expect(page.getByText("保存済み")).toBeVisible();
  await page.reload();
  await expect(field).toHaveValue("キャンセルした予約を除く");
  await page.getByRole("button", { name: "設計例と並べる" }).press("Enter");
  const graph = page.getByRole("region", { name: "テーブルの関係図" });
  await expect(graph.locator("svg")).toHaveAccessibleName("会議室と予約者と予約の関係");
  await expect(graph.locator("svg")).toBeVisible();
  const clipped = () => graph.evaluate((node) => node.scrollWidth > node.clientWidth + 1);
  await expect.poll(clipped).toBe(false);
  await page.getByRole("button", { name: "図を拡大" }).press("Enter");
  await expect.poll(clipped).toBe(true);
  await expect(graph).toHaveAttribute("tabindex", "0");
  await page.getByRole("button", { name: "図全体を表示" }).click();
  await expect.poll(clipped).toBe(false);
  await expect(graph).not.toHaveAttribute("tabindex");
  await checkLayout(page);
  await page.getByText("図の定義をテキストで読む").press("Enter");
  await expect(page.locator("details pre")).toContainText("RESERVATION");
  const example = page.locator(".editor .resource");
  expect(
    await example.evaluate((node) => node.scrollHeight - node.clientHeight),
  ).toBeLessThan(2);
  await page.getByRole("button", { name: "自分の回答に戻る" }).click();
  await expect(field).toBeFocused();
  await page.getByRole("link", { name: "設計例をまとめて読む" }).click();
  const tabs = page.getByRole("tablist", { name: "読む項目" });
  const db = tabs.getByRole("tab", { name: /DB設計/ });
  await expect(db).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(exercise + "/solution#read-db");
  await page.reload();
  await expect(db).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".mermaid svg")).toBeVisible();
  await expect(page.locator(".my-draft pre")).toHaveText("キャンセルした予約を除く");
  await checkLayout(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await checkLayout(page);
  await tabs.getByRole("tab", { name: "API設計" }).click();
  await page.getByRole("link", { name: "演習に戻る" }).click();
  await expect(page.locator("#answer-api")).toBeEnabled();
});

test("構成と技術が同じ設計例でも記入していた技術選定に戻る", async ({ page }) => {
  await page.goto(exercise + "#write-tech");
  await page.locator("#answer-tech").fill("期間の排他制約を使う");
  await expect(page.getByText("保存済み")).toBeVisible();
  await page.getByRole("link", { name: "設計例をまとめて読む" }).click();
  await expect(page.getByRole("tab", { name: "構成と技術" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("link", { name: "演習に戻る" })).toHaveAttribute(
    "href",
    exercise + "#write-tech",
  );
  await page.getByRole("link", { name: "演習に戻る" }).press("Enter");
  await expect(page.locator("#answer-tech")).toHaveValue("期間の排他制約を使う");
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
  const reload = other.getByRole("button", { name: "保存済みの回答を読み込む" });
  other.once("dialog", (dialog) => dialog.dismiss());
  await reload.click();
  await expect(other.locator("#answer-folder")).toHaveValue("まだ保存していない案");
  other.once("dialog", (dialog) => dialog.accept());
  await reload.click();
  await expect(other.locator("#answer-folder")).toHaveValue("先に保存した案");
  await expect(other.locator("#answer-folder")).toBeFocused();
  await expect(other.getByRole("alert").filter({ hasText: "別のタブ" })).toBeHidden();
  await checkLayout(other);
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

test("キーボードで次の入力欄に移り、クリアを一度だけ取り消せる", async ({ page }) => {
  await page.goto(exercise);
  await write(page, "予約と会議室を分ける");
  await page.getByRole("button", { name: "技術選定へ" }).press("Enter");
  const tech = page.locator("#answer-tech");
  await expect(tech).toBeFocused();
  await tech.fill("PostgreSQL");
  const clear = page.getByRole("button", { name: "クリア", exact: true });
  page.once("dialog", (dialog) => dialog.accept());
  await clear.click();
  await expect(tech).toHaveValue("");
  const undo = page.getByRole("button", { name: "元に戻す" });
  await undo.press("Enter");
  await expect(tech).toHaveValue("PostgreSQL");
  await expect(undo).toBeHidden();
  await expect(tech).toBeFocused();
  await page.reload();
  await expect(tech).toHaveValue("PostgreSQL");
  expect(await exportedText(page)).toContain("予約と会議室を分ける");
  page.once("dialog", (dialog) => dialog.accept());
  await clear.click();
  await tech.fill("書き直す");
  await expect(undo).toBeHidden();
});

test("15分ずつ時刻を動かし、重なる区間と両端を確かめられる", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const earlier = page.getByRole("button", { name: "15分早める" });
  const later = page.getByRole("button", { name: "15分遅らせる" });
  const decision = page.locator(".decision");
  const start = page.getByRole("slider", { name: "希望時間" });
  await expect(earlier).toBeEnabled({ timeout: 3000 });
  await expect(page.getByRole("heading", { name: "Aの先約 10:00〜11:00" })).toBeVisible();
  await expect(decision).toContainText("10:30〜11:00");
  await earlier.click();
  await expect(start).toHaveValue("615");
  await expect(decision).toContainText("10:15〜11:00");
  await expect(decision).toContainText("45分重なります");
  await later.press("Enter");
  await later.press("Enter");
  await expect(page.locator("output")).toHaveText("10:45 – 11:45");
  await expect(page.locator(".intro")).not.toContainText("10時半");
  await later.click();
  await expect(decision).toContainText("入れ替わる");
  await start.press("End");
  await expect(later).toBeDisabled();
  await expect(page.locator("output")).toHaveText("12:00 – 13:00");
  await start.press("Home");
  await expect(earlier).toBeDisabled();
  await expect(page.locator("output")).toHaveText("09:00 – 10:00");
  await expect(decision).toContainText("入れ替わる");
  await page.getByRole("button", { name: "会議室B" }).click();
  await expect(decision).toContainText("別の部屋");
  await checkLayout(page);
});

test("記入した回答だけを書き出せて、設計例から記入箇所に戻れる", async ({ page }) => {
  await page.goto(exercise + "#write-db");
  const field = page.locator("#answer-db");
  await expect(field).toBeEnabled();
  await expect(page.getByRole("button", { name: "クリア", exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "書き出す" })).toBeHidden();
  await field.fill("同じ部屋で時間帯が重なる場合は拒否する");
  await expect(page.getByRole("button", { name: "書き出す" })).toBeVisible();
  await expect(page.locator('#write a[href*="/solution"]')).toHaveCount(1);
  await page.getByRole("link", { name: "設計例をまとめて読む" }).click();
  await page.getByRole("link", { name: "演習に戻る" }).click();
  await expect(field).toBeFocused();
  await expect(field).toHaveValue("同じ部屋で時間帯が重なる場合は拒否する");
});

test("教材の参考資料は必要なときに開け、本文のリンクと重複しない", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(exercise);
  const topic = page.getByRole("link", { name: "PostgreSQLの範囲と排他制約" });
  const sources = page.getByText("参考資料", { exact: true });
  await expect(topic).toBeHidden();
  await page.getByText("問題の条件", { exact: true }).press("Enter");
  await expect(sources).toBeVisible();
  await sources.press("Enter");
  await expect(topic).toHaveAttribute("href", /rangetypes\.html#RANGETYPES-CONSTRAINT$/);
  await expect(topic).toHaveAttribute("rel", "noreferrer");
  await checkLayout(page);
  await sources.press("Space");
  await expect(topic).toBeHidden();

  await page.goto(exercise + "/solution#read-db");
  const active = page.getByRole("tabpanel");
  await expect(active.getByText("参考資料", { exact: true })).toBeVisible();
  await active.getByText("参考資料", { exact: true }).click();
  await expect(active.locator('a[href*="rangetypes.html"]')).toHaveCount(1);
  await expect(active.locator('a[href*="btree-gist.html"]')).toBeVisible();
});

test("解説のタブを再読み込みしても、同じ項目の回答欄に進める", async ({ page }) => {
  await page.goto("/cases/01-simple-reservation");
  const tab = page.getByRole("tab", { name: "DB設計・ER図" });
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await page.reload();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  const answer = page.getByRole("link", { name: "DB設計を書く" });
  await answer.click();
  await expect(page.locator("#answer-db")).toBeFocused();
  await page.goBack();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "要件" }).click();
  await expect(page.getByRole("link", { name: "この題材で設計を書く" })).toHaveAttribute(
    "href",
    exercise,
  );
});

test("問題の条件を開く前から入力でき、キーボードで確認しても回答が残る", async ({
  page,
}) => {
  for (const slug of ["01-simple-reservation", "02-todo-app", "03-blog-cms"]) {
    await page.goto("/exercises/" + slug);
    const field = page.locator("#answer-folder");
    const conditions = page.getByText("問題の条件", { exact: true });
    await expect(field).toBeEnabled();
    await expect(field).toBeInViewport({ ratio: 0.3 });
    await expect(page.locator(".brief")).toBeHidden();
    await field.fill("入力を残す");
    await conditions.press("Enter");
    await expect(page.locator(".brief")).toBeVisible();
    await checkLayout(page);
    await page.getByRole("link", { name: "回答欄へ移動" }).click();
    await expect(field).toBeInViewport();
    await conditions.press("Space");
    await expect(page.locator(".brief")).toBeHidden();
    await expect(field).toHaveValue("入力を残す");
    await page.reload();
    await expect(field).toHaveValue("入力を残す");
  }
});

test("同じ操作順で二重予約を再現し、確定方法を変えて防ぐ", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/");
  const controls = page.locator(".slot-race");
  await controls.locator(":scope > summary").click();
  await expect(controls.getByText(/まず、空いている/)).toBeVisible();
  await page.getByRole("button", { name: "会議室B", exact: true }).click();
  const press = (name: RegExp) => controls.getByRole("button", { name }).press("Enter");
  await press(/1人目.*見る/);
  await press(/2人目.*見る/);
  await press(/2人目.*確定する/);
  await press(/1人目.*確定する/);
  await expect(controls.getByText("確定 2件")).toBeVisible();
  await press(/空きの確認と確定/);
  await expect(controls.getByText("確定 1件")).toBeVisible();
  await expect(controls.locator("li").last()).toHaveText(/1人目.*確定時に満室/);
  await checkLayout(page);
  await press(/English/);
  await expect(controls.getByText("Bookings: 1")).toBeVisible();
  await press(/日本語/);
  await press(/元の方法/);
  await expect(controls.getByText("確定 2件")).toBeVisible();
  await controls.getByText("別の順番でも防げる？").click();
  await expect(controls.getByText(/全6通り/)).toContainText("分けると4通り、一つにすると0通り");
  await press(/1 · 1 · 2\s+1/);
  await expect(controls.locator("li").last()).toHaveText(/2人目.*確認時に満室/);
  await expect(controls.getByRole("status")).toContainText("2人目が確認した時点で満室");
  await expect(controls.getByRole("status")).toContainText("確認と確定を分ける");
  await press(/1 · 2 · 2 · 1/);
  await expect(controls.getByText("確定 2件")).toBeVisible();
  await press(/空きの確認と確定/);
  await press(/2 · 2 · 1\s+1/);
  await press(/English/);
  await expect(controls.getByRole("status")).toContainText("Atomic check and write");
  await expect(controls.getByRole("status")).toContainText("P1 saw a taken slot");
  await press(/1 · 1 · 2\s+1/);
  await expect(controls.getByRole("status")).toContainText("P2 saw a taken slot");
  await checkLayout(page);
  await page.getByRole("slider").press("ArrowRight");
  await expect(controls.locator("li")).toHaveCount(0);
});
