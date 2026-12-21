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
        <div className="intro-text">
          <h1>
            この予約、
            <br />
            受け付ける？
          </h1>
          <p>
            会議室Aの先約は<span className="time">10:00〜11:00</span>。
            <br />
            空いている1時間を探してください。
          </p>
        </div>
        <ReservationTrial />
        <PageLink className="action trial-action" href="/exercises/01-simple-reservation">
          予約の仕組みを設計する
          <ArrowRight size={19} aria-hidden />
        </PageLink>
      </section>
      <section className="course" aria-labelledby="topics">
        <h2 id="topics">設計の練習問題</h2>
        <p>自分の案を書いてから、構成図やAPIの設計例と比べられます。</p>
        <ProgressOverview exercises={exercises} />
      </section>
    </>
  );
}
