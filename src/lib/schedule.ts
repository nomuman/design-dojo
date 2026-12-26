type Booking = { room: string; start: number; end: number };
type Decision = { state: "free" | "invalid" } | { state: "overlap"; minutes: number };

function valid({ start, end }: Booking) {
  return Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end <= 1440 && start < end;
}

export function checkBooking(existing: Booking & { confirmed: boolean }, candidate: Booking): Decision {
  if (!valid(existing) || !valid(candidate)) return { state: "invalid" };
  if (!existing.confirmed || existing.room !== candidate.room) return { state: "free" };
  const minutes = Math.min(existing.end, candidate.end) - Math.max(existing.start, candidate.start);
  return minutes > 0 ? { state: "overlap", minutes } : { state: "free" };
}

export function formatTime(minutes: number) {
  const two = (n: number) => String(n).padStart(2, "0");
  return two(Math.floor(minutes / 60)) + ":" + two(minutes % 60);
}

// One initially free slot. Each person checks once, then tries to commit once.
export type Applicant = 1 | 2;
type Stage = "start" | "free" | "busy" | "booked" | "lost";

export function replayRace(turns: readonly Applicant[], atomic: boolean) {
  const state: Record<Applicant, Stage> = { 1: "start", 2: "start" };
  const trace: { person: Applicant; result: Stage }[] = [];
  let confirmed = 0;
  for (const person of turns) {
    if (state[person] === "start") {
      state[person] = confirmed ? "busy" : "free";
    } else if (state[person] === "free") {
      if (atomic && confirmed) state[person] = "lost";
      else {
        confirmed++;
        state[person] = "booked";
      }
    } else {
      continue;
    }
    trace.push({ person, result: state[person] });
  }
  return { state, trace, confirmed };
}

// Only show turns a learner can press. A busy check ends that person's turn.
export function raceOrders() {
  const orders: { turns: Applicant[]; split: number; atomic: number }[] = [];
  function explore(turns: Applicant[]) {
    const { state, confirmed } = replayRace(turns, false);
    const next = ([1, 2] as const).filter((id) => state[id] === "start" || state[id] === "free");
    if (!next.length) {
      orders.push({ turns, split: confirmed, atomic: replayRace(turns, true).confirmed });
    }
    for (const id of next) explore([...turns, id]);
  }
  explore([]);
  return orders;
}
