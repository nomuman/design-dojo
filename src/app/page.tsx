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
            会議室Aには<span className="time">10時から11時</span>まで先約があります。
            <span className="time">10時半</span>から1時間の申し込みが届きました。
          </p>
          <p>開始時刻や部屋を変えて試せます。</p>
        </div>
        <ReservationTrial />
        <PageLink className="action trial-action" href="/exercises/01-simple-reservation">
          予約の仕組みを設計する
          <ArrowRight size={19} aria-hidden />
        </PageLink>
      </section>
      <section className="course" aria-labelledby="topics">
        <h2 id="topics">設計の練習問題</h2>
        <p>構成、技術選定、API、データベースの案を書き、設計例と並べて見直せます。</p>
        <ProgressOverview exercises={exercises} />
      </section>
    </>
  );
}
