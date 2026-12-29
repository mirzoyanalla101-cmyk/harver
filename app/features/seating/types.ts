/** id, x, y, row, number, section index, zone index, accessible (0 or 1). Compact because arenas have thousands. */
export type SeatTuple = [number, number, number, string, number, number, number, 0 | 1];

export interface SeatMapData {
  width: number;
  height: number;
  stage: { x: number; y: number; width: number; height: number };
  sections: { name: string; outline: [number, number][] }[];
  zones: { code: string; name: string; price: number; color: string }[];
  seats: SeatTuple[];
}

export type SeatState = "free" | "held" | "sold";
export interface Seat {
  id: number;
  x: number;
  y: number;
  row: string;
  number: number;
  section: number;
  zone: number;
  accessible: boolean;
}

export const toSeat = (t: SeatTuple): Seat => ({ id: t[0], x: t[1], y: t[2], row: t[3], number: t[4], section: t[5], zone: t[6], accessible: t[7] === 1 });
