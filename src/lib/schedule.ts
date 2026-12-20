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
