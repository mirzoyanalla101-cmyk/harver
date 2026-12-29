import type { Seat } from "./types";

interface Options {
  seats: Seat[];
  isFree: (id: number) => boolean;
  count: number;
  /** Zone index, or undefined for any zone. */
  zone?: number;
  /** What to be close to: the front middle for "best", the lost seats for "nearby". */
  target: { x: number; y: number };
  includeAccessible?: boolean;
}

/** The closest group of `count` free seats side by side in one row, or null. */
export function bestSeats({ seats, isFree, count, zone, target, includeAccessible = false }: Options): Seat[] | null {
  let best: Seat[] | null = null;
  let bestScore = Infinity;
  let run: Seat[] = [];
  for (const seat of seats) {
    const usable = isFree(seat.id) && (zone === undefined || seat.zone === zone) && (includeAccessible || !seat.accessible);
    const last = run[run.length - 1];
    if (!usable) {
      run = [];
      continue;
    }
    if (last && (last.section !== seat.section || last.row !== seat.row || last.number + 1 !== seat.number)) run = [];
    run.push(seat);
    if (run.length > count) run.shift();
    if (run.length < count) continue;
    const x = run.reduce((s, r) => s + r.x, 0) / count;
    const y = run.reduce((s, r) => s + r.y, 0) / count;
    const score = Math.hypot(x - target.x, y - target.y);
    if (score < bestScore) {
      bestScore = score;
      best = [...run];
    }
  }
  return best;
}
