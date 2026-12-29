import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { connectLocal, connectPostgres, migrate, type Db } from "../../app/server/db";
import { seed } from "../../supabase/seed/seed";

// With TEST_DATABASE_URL these run on a real server with many connections (as in CI).
// Without it they run on the built-in database, where the crowd tests are skipped.
const url = process.env.TEST_DATABASE_URL;
let db: Db;
let date: number;
let seats: number[];

type Result = { ok: boolean; reason?: string; seats?: number[]; expiresAt?: number };
const hold = async (who: string, ids: number[], minutes = 10) =>
  (await db.query<{ r: Result }>("select hold_seats($1::int, $2::text::int[], $3, $4::int, 8) as r", [date, `{${ids.join(",")}}`, who, minutes]))[0]!.r;
const release = (who: string) => db.query("select release_hold($1::int, $2)", [date, who]);
const statusOf = async (id: number) =>
  (await db.query<{ status: string }>("select status::text from event_seats where event_date_id = $1 and seat_id = $2", [date, id]))[0]!.status;

beforeAll(async () => {
  db = url ? await connectPostgres(url, 60) : await connectLocal();
  if (url) await db.exec("drop schema public cascade; create schema public;");
  await migrate(db);
  await seed(db);
  date = (await db.query<{ id: number }>("select d.id from event_dates d join events e on e.id = d.event_id where e.slug = 'letters-to-a-lighthouse' order by 1 limit 1"))[0]!.id;
}, 60_000);
afterAll(() => db.close());
beforeEach(async () => {
  await db.query("update event_seats set status = 'free', hold_id = null, held_until = null where event_date_id = $1", [date]);
  await db.query("delete from seat_holds where event_date_id = $1", [date]);
  seats = (await db.query<{ seat_id: number }>("select seat_id from event_seats where event_date_id = $1 order by seat_id limit 40", [date])).map((r) => r.seat_id);
});

describe("hold_seats", () => {
  it("holds free seats and refuses them to anyone else", async () => {
    expect((await hold("ana", seats.slice(0, 2))).ok).toBe(true);
    expect(await hold("ben", seats.slice(1, 3))).toMatchObject({ ok: false, reason: "taken", seats: [seats[1]] });
    expect(await statusOf(seats[2]!)).toBe("free"); // all or nothing
  });

  it("replaces the selection and keeps the original deadline", async () => {
    const first = await hold("ana", seats.slice(0, 2));
    const second = await hold("ana", seats.slice(1, 4));
    expect(second.expiresAt).toBe(first.expiresAt);
    expect(await statusOf(seats[0]!)).toBe("free");
  });

  it("gives expired seats to the next buyer without any clean-up", async () => {
    await hold("ana", seats.slice(0, 2));
    await db.query("update event_seats set held_until = now() - interval '1 second' where status = 'held' and event_date_id = $1", [date]);
    expect((await hold("ben", seats.slice(0, 2))).ok).toBe(true);
  });

  it("starts a new deadline once the old one has passed", async () => {
    await hold("ana", [seats[0]!]);
    await db.query("update seat_holds set expires_at = now() - interval '1 second' where event_date_id = $1", [date]);
    expect((await hold("ana", [seats[0]!])).expiresAt).toBeGreaterThan(Date.now() + 9 * 60_000);
  });

  it("releases seats", async () => {
    await hold("ana", [seats[0]!]);
    await release("ana");
    expect(await statusOf(seats[0]!)).toBe("free");
  });

  it("refuses sold seats, unknown seats, too many seats and empty requests", async () => {
    await db.query("update event_seats set status = 'sold' where event_date_id = $1 and seat_id = $2", [date, seats[0]!]);
    expect((await hold("ana", [seats[0]!])).reason).toBe("taken");
    expect((await hold("ana", [99_999_999])).reason).toBe("unknown_seat");
    expect((await hold("ana", seats.slice(0, 9))).reason).toBe("too_many");
    expect((await hold("ana", [])).reason).toBe("empty");
  });

  it("does not sell a cancelled event", async () => {
    const [row] = await db.query<{ d: number; s: number }>(
      "select d.id as d, min(s.seat_id) as s from event_dates d join events e on e.id = d.event_id join event_seats s on s.event_date_id = d.id where e.status = 'cancelled' group by 1",
    );
    const [r] = await db.query<{ r: Result }>("select hold_seats($1::int, $2::text::int[], 'ana', 10, 8) as r", [row!.d, `{${row!.s}}`]);
    expect(r!.r.reason).toBe("not_on_sale");
  });

  it("clean-up frees expired seats only", async () => {
    await hold("ana", [seats[0]!]);
    await hold("ben", [seats[1]!]);
    await db.query("update event_seats set held_until = now() - interval '5 minutes' where event_date_id = $1 and seat_id = $2", [date, seats[0]!]);
    await db.query("update seat_holds set expires_at = now() - interval '5 minutes' where token_hash = 'ana'");
    await db.query("select clean_expired_holds()");
    expect([await statusOf(seats[0]!), await statusOf(seats[1]!)]).toEqual(["free", "held"]);
  });

  it("limits requests per minute", async () => {
    const answers: boolean[] = [];
    for (let i = 0; i < 4; i++) answers.push((await db.query<{ ok: boolean }>("select allow_request('k', 3) as ok"))[0]!.ok);
    expect(answers).toEqual([true, true, true, false]);
  });
});

describe.skipIf(!url)("under pressure", () => {
  it("lets exactly one of 400 buyers have the same seat", async () => {
    const results = await Promise.all(Array.from({ length: 400 }, (_, i) => hold(`crowd-${i}`, [seats[0]!])));
    expect(results.filter((r) => r.ok)).toHaveLength(1);
  }, 60_000);

  it("never overlaps or deadlocks when 600 buyers want random groups", async () => {
    const pick = () => [...seats].sort(() => Math.random() - 0.5).slice(0, 1 + Math.floor(Math.random() * 4));
    const results = await Promise.all(Array.from({ length: 600 }, (_, i) => hold(`g-${i}`, pick())));
    const given = results.filter((r) => r.ok).flatMap((r) => r.seats ?? []);
    expect(new Set(given).size).toBe(given.length);
    const [row] = await db.query<{ n: number }>("select count(*)::int n from event_seats where event_date_id = $1 and status = 'held'", [date]);
    expect(row!.n).toBe(given.length);
  }, 60_000);

  it("stays consistent while buyers change their minds, leave and clean-up runs", async () => {
    await Promise.all(
      Array.from({ length: 40 }, async (_, i) => {
        for (let k = 0; k < 15; k++) {
          const start = Math.floor(Math.random() * 36);
          await hold(`m-${i}`, seats.slice(start, start + 1 + (k % 4)));
          if (k % 5 === 4) await release(`m-${i}`);
          if (k % 7 === 0) await db.query("select clean_expired_holds()");
        }
      }),
    );
    const [bad] = await db.query<{ n: number }>(
      "select count(*)::int n from event_seats s left join seat_holds h on h.id = s.hold_id where s.event_date_id = $1 and s.status = 'held' and h.id is null",
      [date],
    );
    expect(bad!.n).toBe(0);
  }, 60_000);
});
