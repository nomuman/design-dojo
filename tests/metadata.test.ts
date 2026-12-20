import assert from "node:assert/strict";
import test from "node:test";
import { pageMetadata } from "../src/lib/metadata";

test("共有リンクと検索結果は一覧や解答のURLを保つ", () => {
  for (const path of ["/", "/cases", "/exercises", "/exercises/03-blog-cms/solution"]) {
    const meta = pageMetadata("記事を公開する", "承認した版だけを公開", path, "https://example.org/");
    assert.equal(meta.alternates?.canonical, "https://example.org" + path);
    assert.equal(meta.openGraph?.url, meta.alternates?.canonical);
    assert.equal(meta.twitter?.description, meta.description);
    assert.equal(meta.openGraph?.title, meta.twitter?.title);
  }
});

test("公開先が未設定なら個人のドメインやローカルURLを補わない", () => {
  const meta = pageMetadata("設計演習", "題材を選ぶ", "/exercises", "");
  assert.equal(meta.alternates?.canonical, undefined);
  assert.equal(meta.openGraph?.url, undefined);
  assert.equal(meta.openGraph?.images, undefined);
});
