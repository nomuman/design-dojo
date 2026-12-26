"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Clock3, Minus, Plus, RotateCcw } from "lucide-react";
import { checkBooking, formatTime, raceOrders, replayRace, type Applicant } from "@/lib/schedule";

const open = 540;
const close = 780;
const length = 60;
const step = 15;
const initial = 630;
const existing = { start: 600, end: 660, room: "A", confirmed: true };
const ticks = [540, 600, 660, 720, 780];
const point = (minutes: number) => ((minutes - open) / (close - open)) * 100 + "%";

export function ReservationTrial() {
  const [english, setEnglish] = useState(false);
  const [ready, setReady] = useState(false);
  const [start, setStart] = useState(initial);
  const [room, setRoom] = useState(existing.room);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const end = start + length;
  const overlapStart = Math.max(existing.start, start);
  const result = checkBooking(existing, { room, start, end });
  const conflict = result.state === "overlap";
  const label = formatTime(start) + " – " + formatTime(end);
  return (
    <section className="trial" aria-label="予約時刻のシミュレーション" aria-busy={!ready}>
      <div className="trial-bar">
        <h2>
          {existing.room}の先約{" "}
          <span>
            {formatTime(existing.start)}〜{formatTime(existing.end)}
          </span>
        </h2>
        <button
          type="button"
          className="text-button"
          title="最初に戻す"
          aria-label="最初に戻す"
          disabled={!ready || (start === initial && room === existing.room)}
          onClick={() => {
            setStart(initial);
            setRoom(existing.room);
          }}
        >
          <RotateCcw size={15} aria-hidden />
          <span>最初に戻す</span>
        </button>
      </div>
      <div className="timetable" aria-hidden>
        <div className="ticks">
          {ticks.map((minute) => (
            <span key={minute} style={{ left: point(minute) }}>
              {formatTime(minute)}
            </span>
          ))}
        </div>
        <div className="track">
          <div className="placed" style={{ left: point(existing.start) }}>
            {existing.room} 先約
          </div>
          <div className="request" data-conflict={conflict} style={{ left: point(start) }}>
            {room} 申込
          </div>
          {conflict && (
            <div
              className="collision"
              style={{
                left: point(overlapStart),
                width: (result.minutes / (close - open)) * 100 + "%",
              }}
            />
          )}
        </div>
      </div>
      <div className="trial-label">
        <label htmlFor="trial-start">希望時間</label>
        <output htmlFor="trial-start">{label}</output>
      </div>
      <div className="trial-control">
        <button
          type="button"
          aria-label="15分早める"
          disabled={!ready || start <= open}
          onClick={() => setStart(start - step)}
        >
          <Minus size={18} aria-hidden />
        </button>
        <input
          id="trial-start"
          type="range"
          disabled={!ready}
          aria-valuetext={label}
          value={start}
          min={open}
          max={close - length}
          step={step}
          onChange={(e) => setStart(Number(e.target.value))}
        />
        <button
          type="button"
          aria-label="15分遅らせる"
          disabled={!ready || end >= close}
          onClick={() => setStart(start + step)}
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>
      <div className="trial-room" role="group" aria-label="申し込む部屋">
        {["A", "B"].map((id) => (
          <button
            className="room-switch"
            disabled={!ready}
            key={id}
            type="button"
            aria-pressed={room === id}
            onClick={() => setRoom(id)}
          >
            会議室{id}
          </button>
        ))}
      </div>
      <p className="decision" data-conflict={conflict} role="status" aria-atomic="true">
        {conflict ? <Clock3 size={20} aria-hidden /> : <CircleCheck size={20} aria-hidden />}
        {conflict ? (
          <span>
            <span className="sr-only">
              {formatTime(overlapStart)}〜{formatTime(overlapStart + result.minutes)}、
            </span>
            {result.minutes}分重なります
          </span>
        ) : room !== existing.room ? (
          "別の部屋なので予約できます"
        ) : end === existing.start || start === existing.end ? (
          "入れ替わる時刻も予約できます"
        ) : (
          "予約できます"
        )}
      </p>
      <details className="slot-race">
        <summary>同じ時間に2人が申し込んだら？ <span lang="en">Race</span></summary>
        <button type="button" className="text-button" onClick={() => setEnglish(!english)}>
          {english ? "日本語" : "English"}
        </button>
        {conflict ? (
          english ? (
            <p lang="en">This slot is taken. Select room B (会議室B) above or move the slider to 11:00.</p>
          ) : (
            <p>まず、空いている時間か部屋に変えてください。会議室Bでも試せます。</p>
          )
        ) : (
          <BookingRace key={room + start} english={english} room={room} label={label} />
        )}
      </details>
    </section>
  );
}

const orders = raceOrders();
const splitFailures = orders.filter((order) => order.split > 1).length;
const atomicFailures = orders.filter((order) => order.atomic > 1).length;

const stageText = {
  start: "空きを見る",
  free: "空き → 確定する",
  busy: "確認時に満室",
  booked: "予約確定",
  lost: "確定時に満室",
};
const englishText = {
  start: "Check slot",
  free: "Free → Book",
  busy: "Already taken",
  booked: "Booked",
  lost: "Lost at commit",
};

function BookingRace({ room, label, english }: { room: string; label: string; english: boolean }) {
  const actions = english ? englishText : stageText;
  const names = english ? { 1: "P1", 2: "P2" } : { 1: "1人目", 2: "2人目" };
  const logText = { ...actions, free: english ? "Saw a free slot" : "確認時に空き" };
  const [turns, setTurns] = useState<Applicant[]>([]);
  const [atomic, setAtomic] = useState(false);
  const { state, trace, confirmed } = replayRace(turns, atomic);
  const finished = (person: Applicant) => state[person] !== "start" && state[person] !== "free";
  const done = finished(1) && finished(2);
  const stale = state[1] === "lost" || state[2] === "lost";
  const lateReader = names[state[1] === "busy" ? 1 : 2];
  const method = english
    ? atomic ? "Atomic check and write" : "Separate check and write"
    : atomic ? "確認と確定を一つに" : "確認と確定を分ける";
  return (
    <div lang={english ? "en" : "ja"}>
      <p>{english ? "Room " : "会議室"}{room}　{label}</p>
      <p>{english ? "Play both people. Can you book the same slot twice?" : "2人の操作を一手ずつ進めて、二重予約を起こしてみよう。"}</p>
      <div className="race-controls">
        {([1, 2] as const).map((person) => (
          <button
            className="room-switch"
            key={person}
            type="button"
            disabled={finished(person)}
            onClick={() => setTurns((previous) => [...previous, person])}
          >
            {names[person]}　{actions[state[person]]}
          </button>
        ))}
      </div>
      <div role="status" aria-atomic="true">
        <ol>
          {trace.map(({ person, result }, i) => (
            <li key={i}>{i + 1}.　{names[person]}　{logText[result]}</li>
          ))}
        </ol>
        {done && (
          <p>
            <strong>{english ? `Bookings: ${confirmed}` : `確定 ${confirmed}件`}</strong>
            {" · "}<span>{method}</span>
          </p>
        )}
        {done && (
          <p>
            {english ? (
              confirmed === 2
                ? "Both people saw a free slot. The last writer used an outdated result."
                : stale
                  ? "Same order, one booking. Checking and writing in a single atomic step blocks the second attempt."
                  : `${lateReader} saw a taken slot. Try checking twice before either person books.`
            ) : confirmed === 2
              ? "2人とも「空き」を見てから確定しました。後の人は古い情報を使っています。"
              : stale
                ? "同じ順番でも、空きの確認と書き込みを分割できない一操作にすると、後の確定だけを止められます。"
                : `${lateReader}が確認した時点で満室でした。今度は、2人とも空きを見てから確定してみてください。`}
          </p>
        )}
      </div>
      {done && (confirmed === 2 || stale) && (
        <button type="button" className="text-button" onClick={() => setAtomic(!atomic)}>
          {english
            ? atomic ? "Replay with stale reads" : "Replay with atomic check and write"
            : atomic ? "元の方法に戻して再生" : "空きの確認と確定を一つの操作にして再生"}
        </button>
      )}
      {done && (
        <details>
          <summary>{english ? "Does every order work?" : "別の順番でも防げる？"}</summary>
          <p>
            {english
              ? `Double bookings in ${orders.length} possible orders. Separate steps: ${splitFailures}. Atomic: ${atomicFailures}. These are counts, not probabilities.`
              : `全${orders.length}通りのうち二重予約は、確認と確定を分けると${splitFailures}通り、一つにすると${atomicFailures}通り。実際の発生確率はわかりません。`}
          </p>
          <p>
            {english
              ? "Choose an order to replay above. Each number is a person. The counts show bookings before → after the fix."
              : "数字は操作する人です。順番を選ぶと上の記録が切り替わります。件数は対策前 → 対策後。"}
          </p>
          <div className="race-controls">
            {orders.map((order) => (
              <button
                key={order.turns.join("")}
                type="button"
                className="room-switch"
                aria-pressed={order.turns.join("") === turns.join("")}
                onClick={() => setTurns(order.turns)}
              >
                {order.turns.join(" · ")}　{order.split} → {order.atomic}{english ? "" : "件"}
              </button>
            ))}
          </div>
        </details>
      )}
      {turns.length > 0 && (
        <button
          type="button"
          className="text-button"
          onClick={() => {
            setTurns([]);
            setAtomic(false);
          }}
        >
          {english ? "Try a different order" : "順番を変えて試す"}
        </button>
      )}
    </div>
  );
}
