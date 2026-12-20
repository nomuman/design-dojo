import { pageMetadata } from "@/lib/metadata";
import { getAllCases } from "@/lib/content";
import { ProgressOverview } from "@/components/ProgressOverview";

export const metadata = pageMetadata(
  "設計を読む",
  "会議室の予約、タスク共有、記事公開を例に、要件からテーブルの制約まで設計の理由をたどります。",
  "/cases",
);

export default function CasesPage() {
  const cases = getAllCases();
  return (
    <section className="course">
      <h1>設計を読む</h1>
      <p>要件からテーブルの制約まで、設計の理由を順にたどれます。</p>
      <ProgressOverview exercises={cases} mode="cases" />
    </section>
  );
}
