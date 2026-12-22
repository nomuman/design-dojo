import { PageLink } from "@/components/PageLink";
import { ArrowRight } from "lucide-react";
import { ProgressOverview } from "@/components/ProgressOverview";
import { ReservationTrial } from "@/components/ReservationTrial";
import { getAllExercises } from "@/lib/content";

export default function Home() {
  const exercises = getAllExercises();
  return (
    <>
      <section className="intro">
        <h1>
          空いている
          <br />
          1時間は？
        </h1>
        <ReservationTrial />
        <PageLink className="action trial-action" href="/exercises/01-simple-reservation">
          予約の設計を書く
          <ArrowRight size={19} aria-hidden />
        </PageLink>
      </section>
      <section className="course" aria-labelledby="topics">
        <h2 id="topics">練習問題</h2>
        <ProgressOverview exercises={exercises} />
      </section>
    </>
  );
}
