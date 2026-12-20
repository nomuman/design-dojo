import { pageMetadata } from "@/lib/metadata";
import { getAllExercises } from "@/lib/content";
import { ProgressOverview } from "@/components/ProgressOverview";

export const metadata = pageMetadata(
  "設計演習",
  "3つの題材から選んで、構成、技術選定、API、DBの案を書き、設計例と比較できます。",
  "/exercises",
);

export default function ExercisesPage() {
  const exercises = getAllExercises();
  return (
    <section className="course">
      <h1>設計演習</h1>
      <p>構成、技術選定、API、DBのどこからでも書き始められます。途中の回答はこのブラウザに残ります。</p>
      <ProgressOverview exercises={exercises} mode="exercises" />
    </section>
  );
}
