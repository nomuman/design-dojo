"use client";

import { useEffect, useState } from "react";
import { CircleCheck, Clock3, Minus, Plus, RotateCcw } from "lucide-react";
import { checkBooking, formatTime } from "@/lib/schedule";

const open = 540;
const close = 780;
const length = 60;
const step = 15;
const initial = 630;
const existing = { start: 600, end: 660, room: "A", confirmed: true };
const ticks = [540, 600, 660, 720, 780];
const point = (minutes: number) => ((minutes - open) / (close - open)) * 100 + "%";

export function ReservationTrial() {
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
    </section>
  );
}
