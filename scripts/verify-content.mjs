import { readFile } from "node:fs/promises";
import { relative } from "node:path";
import { glob } from "glob";
import matter from "gray-matter";

const args = process.argv.slice(2);
const requested = args.filter((arg) => !arg.startsWith("--"));
const pattern = requested[0] ?? "src/content/**/*.mdx";
const errors = [];
const warnings = [];
const urls = new Set();

function isReviewDate(value) {
  if (value === null) return true;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

const nonEmpty = (value) => typeof value === "string" && value.trim().length > 0;
const check = {
  title: nonEmpty,
  description: nonEmpty,
  difficulty: (value) => ["beginner", "intermediate", "advanced"].includes(value),
  order: (value) => Number.isSafeInteger(value) && value > 0,
  tags: (value) => Array.isArray(value) && value.length > 0 && value.every(nonEmpty),
  verified: (value) => typeof value === "boolean",
  last_reviewed: isReviewDate,
  sources: (value) =>
    Array.isArray(value) &&
    value.every((raw) => nonEmpty(raw) && URL.canParse(raw) && new URL(raw).protocol === "https:"),
};

async function inspect(path) {
  const name = relative(process.cwd(), path);
  const raw = await readFile(path, "utf8");
  if (!/^---\r?\n/.test(raw)) {
    errors.push(name + " の冒頭にメタデータがありません。");
    return;
  }
  const { data, content } = matter(raw);
  for (const [key, valid] of Object.entries(check)) {
    if (!valid(data[key])) errors.push(name + " の " + key + " を確認してください。");
  }
  if (data.verified && !data.last_reviewed) errors.push(name + " に確認日がありません。");
  if (!/^# \S/m.test(content)) errors.push(name + " に題名がありません。");
  const diagrams = [...content.matchAll(/^```mermaid[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)];
  const starts = content.match(/^```mermaid\b/gm) ?? [];
  if (starts.length !== diagrams.length || diagrams.some(([, body]) => !body.trim()))
    errors.push(name + " の図が空か閉じていません。");
  if (name.endsWith("er-diagram.mdx") && !diagrams.some(([, body]) => body.trim().startsWith("erDiagram")))
    errors.push(name + " にER図がありません。");
  for (const snippet of content.matchAll(/^```json[ \t]*\r?\n([\s\S]*?)^```[ \t]*\r?$/gm)) {
    try {
      JSON.parse(snippet[1]);
    } catch {
      errors.push(name + " のJSON例を読み取れません。");
    }
  }
  const sources = check.sources(data.sources) ? data.sources : [];
  if (data.verified && !sources.length) errors.push(name + " に確認に使った資料がありません。");
  for (const url of sources) urls.add(url);
  for (const [, url] of content.matchAll(/\]\((https:\/\/[^\s)]+)\)/g)) {
    if (!sources.includes(url)) errors.push(name + " の参考リンクを sources に追加してください。");
  }
}

function checkChapters(files) {
  const names = new Set(files.map((file) => relative(process.cwd(), file).replaceAll("\\", "/")));
  const slugs = new Set();
  for (const name of names) {
    const slug = name.match(/^src\/content\/(?:exercises|solutions|cases)\/([^/]+?)(?:\/|\.mdx$)/)?.[1];
    if (slug) slugs.add(slug);
  }
  for (const slug of slugs) {
    const required = ["exercises/" + slug + ".mdx", "cases/" + slug + "/requirements.mdx"];
    for (const kind of ["cases", "solutions"])
      for (const section of ["architecture", "api-design", "er-diagram"]) {
        required.push(kind + "/" + slug + "/" + section + ".mdx");
      }
    for (const part of required) {
      if (!names.has("src/content/" + part)) errors.push(part + " が不足しています。");
    }
  }
}

async function checkLinks() {
  for (const url of urls) {
    try {
      const response = await fetch(url, {
        method: "HEAD",
        redirect: "manual",
        signal: AbortSignal.timeout(5000),
      });
      if (response.status === 404 || response.status === 410) errors.push("リンク先が見つかりません " + url);
      else if (!response.ok) warnings.push("応答 " + response.status + " を確認してください " + url);
    } catch {
      warnings.push("接続できませんでした " + url);
    }
  }
}

if (requested.length > 1 || args.some((value) => value.startsWith("--") && value !== "--check-links"))
  throw new Error("使い方 node scripts/verify-content.mjs [パターン] [--check-links]");
const files = (await glob(pattern, { absolute: true, nodir: true })).sort();
if (files.length === 0) errors.push("対象のファイルがありません。");
if (!requested.length) checkChapters(files);
for (const path of files) {
  try {
    await inspect(path);
  } catch (error) {
    errors.push(relative(process.cwd(), path) + " " + error.message);
  }
}
if (args.includes("--check-links")) await checkLinks();
for (const message of warnings) console.warn(message);
for (const message of errors) console.error(message);
console.log("教材 " + files.length + "件、エラー " + errors.length + "件、警告 " + warnings.length + "件");
if (errors.length) process.exitCode = 1;
