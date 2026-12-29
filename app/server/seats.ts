import { createHash, randomBytes } from "node:crypto";
import type { Locale } from "~/i18n";
import { HOLD_MINUTES, MAX_SEATS, quote, type Quote } from "~/lib/format";
import type { SeatMapData, SeatTuple } from "~/features/seating/types";
import { getDb } from "./db";

const COOKIE = "hraver_hold";

export function readToken(request: Request): string | undefined {
  return /(?:^|;\s*)hraver_hold=([\w-]{43})(?:;|$)/.exec(request.headers.get("cookie") ?? "")?.[1];
}
export const newToken = () => randomBytes(32).toString("base64url");
export function tokenCookie(token: string, request: Request) {
  const secure = new URL(request.url).protocol === "https:" || process.env.VERCEL ? "; Secure" : "";
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${secure}`;
}
const hash = (value: string) => createHash("sha256").update(value).digest("hex");

/** The fixed part of a seat map. It never changes for a date, so it can be cached. */
export async function getSeatMap(locale: Locale, dateId: number): Promise<SeatMapData | undefined> {
  const db = await getDb();
  const [map] = await db.query<{ id: number; width: number; height: number; stage: SeatMapData["stage"] }>(
    "select m.id, m.width, m.height, m.stage from event_dates d join seat_maps m on m.id = d.seat_map_id where d.id = $1",
    [dateId],
  );
  if (!map) return undefined;
  const [sections, zones, seats] = await Promise.all([
    db.query<{ id: number; name: string; outline: [number, number][] }>("select id, names ->> $1::text as name, outline from sections where seat_map_id = $2 order by position", [
      locale,
      map.id,
    ]),
    db.query<{ id: number; code: string; name: string; price: number; color: string }>(
      "select id, code, names ->> $1::text as name, price, color from price_zones where event_date_id = $2 order by code",
      [locale, dateId],
    ),
    db.query<{ id: number; x: number; y: number; row_label: string; number: number; section_id: number; zone: number; accessible: boolean }>(
      `select s.id, s.x::float8 as x, s.y::float8 as y, s.row_label, s.number, s.section_id, es.price_zone_id as zone, s.accessible
         from event_seats es join seats s on s.id = es.seat_id where es.event_date_id = $1
        order by s.section_id, s.row_order, s.number`,
      [dateId],
    ),
  ]);
  const sectionIndex = new Map(sections.map((s, i) => [s.id, i]));
  const zoneIndex = new Map(zones.map((z, i) => [z.id, i]));
  return {
    width: map.width,
    height: map.height,
    stage: map.stage,
    sections: sections.map(({ name, outline }) => ({ name, outline })),
    zones: zones.map(({ code, name, price, color }) => ({ code, name, price, color })),
    seats: seats.map((s): SeatTuple => [
      s.id,
      Math.round(s.x * 10) / 10,
      Math.round(s.y * 10) / 10,
      s.row_label,
      s.number,
      sectionIndex.get(s.section_id) ?? 0,
      zoneIndex.get(s.zone) ?? 0,
      s.accessible ? 1 : 0,
    ]),
  };
}

/** Seats nobody can pick right now. The same answer for every visitor. */
export async function getTaken(dateId: number) {
  const rows = await (
    await getDb()
  ).query<{ seat_id: number; held: boolean }>(
    `select seat_id, status = 'held' as held from event_seats
      where event_date_id = $1 and (status in ('sold', 'blocked') or (status = 'held' and held_until > now()))`,
    [dateId],
  );
  return { sold: rows.filter((r) => !r.held).map((r) => r.seat_id), held: rows.filter((r) => r.held).map((r) => r.seat_id) };
}

export interface HoldState {
  seats: number[];
  expiresAt: number;
  now: number;
  quote: Quote;
}

export async function getHold(dateId: number, token: string | undefined): Promise<HoldState | null> {
  if (!token) return null;
  const rows = await (
    await getDb()
  ).query<{ seat_id: number; price: number; expires: number }>(
    `select es.seat_id, z.price, (extract(epoch from es.held_until) * 1000)::float8 as expires
       from seat_holds h join event_seats es on es.hold_id = h.id join price_zones z on z.id = es.price_zone_id
      where h.event_date_id = $1 and h.token_hash = $2 and es.held_until > now() order by es.seat_id`,
    [dateId, hash(token)],
  );
  const first = rows[0];
  if (!first) return null;
  return { seats: rows.map((r) => r.seat_id), expiresAt: first.expires, now: Date.now(), quote: quote(rows.map((r) => r.price)) };
}

export type HoldFailure = { reason: "empty" | "too_many" | "not_on_sale" | "unknown_seat" | "taken"; seats?: number[] };

export async function holdSeats(dateId: number, seats: number[], token: string): Promise<HoldFailure | null> {
  const [row] = await (
    await getDb()
  ).query<{ r: { ok: boolean } & HoldFailure }>("select hold_seats($1::int, $2::text::int[], $3, $4::int, $5::int) as r", [
    dateId,
    `{${seats.join(",")}}`,
    hash(token),
    HOLD_MINUTES,
    MAX_SEATS,
  ]);
  if (!row) throw new Error("hold_seats returned nothing");
  return row.r.ok ? null : { reason: row.r.reason, seats: row.r.seats };
}

export async function releaseHold(dateId: number, token: string) {
  await (await getDb()).query("select release_hold($1::int, $2)", [dateId, hash(token)]);
}

export async function withinLimit(request: Request, action: string, perMinute: number) {
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  const [row] = await (await getDb()).query<{ ok: boolean }>("select allow_request($1, $2::int) as ok", [`${action}:${hash(ip)}`, perMinute]);
  return row?.ok ?? false;
}

/** About one request in fifty also tidies up, so no scheduled job is needed yet. */
export async function tidySometimes() {
  if (Math.random() < 0.02) await (await getDb()).query("select clean_expired_holds()").catch(() => undefined);
}
