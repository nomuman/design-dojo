"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Clock3, RotateCcw } from "lucide-react";
import { checkBooking, formatTime } from "@/lib/schedule";

const open = 540;
const close = 780;
const length = 60;
const ticks = [540, 600, 660, 720, 780];
const point = (minutes: number) => ((minutes - open) / (close - open)) * 100 + "%";

export function ReservationTrial() {
  const [ready, setReady] = useState(false);
  const [start, setStart] = useState(630);
  const [room, setRoom] = useState("A");
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const end = start + length;
  const existing = { start: 600, end: 660, room: "A", confirmed: true };
  const result = checkBooking(existing, { room, start, end });
  const conflict = result.state === "overlap";
  const label = formatTime(start) + " – " + formatTime(end);
  return (
    <section className="trial" aria-label="予約時刻のシミュレーション" aria-busy={!ready}>
      <div className="trial-bar">
        <h2>会議室の予定</h2>
        <button
          type="button"
          className="text-button"
          disabled={!ready}
          onClick={() => {
            setStart(630);
            setRoom("A");
          }}
        >
          <RotateCcw size={15} aria-hidden />
          最初に戻す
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
            予約済み
          </div>
          <div className="request" data-conflict={conflict} style={{ left: point(start) }}>
            {room === "A" ? "申込" : "Bの申込"}
          </div>
          {conflict && (
            <div
              className="collision"
              style={{
                left: point(Math.max(start, existing.start)),
                width: (result.minutes / (close - open)) * 100 + "%",
              }}
            />
          )}
        </div>
      </div>
      <div className="trial-label">
        <label htmlFor="trial-start">予約したい時間</label>
        <output htmlFor="trial-start">{label}</output>
      </div>
      <input
        id="trial-start"
        type="range"
        disabled={!ready}
        aria-valuetext={label}
        value={start}
        min={open}
        max={close - length}
        step={15}
        onChange={(e) => setStart(Number(e.target.value))}
      />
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
        {conflict
          ? "予約済みの時間と" + result.minutes + "分重なります。"
          : room === "B"
            ? "別の部屋なので予約できます。"
            : end === 600 || start === 660
              ? "ちょうど入れ替わるので予約できます。"
              : "空き時間なので予約できます。"}
      </p>
    </section>
  );
}
