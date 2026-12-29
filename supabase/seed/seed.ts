import type { Db, Param } from "../../app/server/db";
import * as c from "./content";
import { arenaPlan, buildSections, hallPlan, theatrePlan } from "./seat-maps";

const plans = { hall: hallPlan, theatre: theatrePlan, arena: arenaPlan };
const json = (value: unknown) => JSON.stringify(value);

/** Small repeatable random generator, so every install shows the same sample seats. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Loads the sample data once. Safe to call again: it does nothing the second time. */
export async function seed(db: Db): Promise<boolean> {
  return db.transaction(async (tx) => {
    // Two deployments at once must not load it twice.
    await tx.query("select pg_advisory_xact_lock(727001)");
    const [any] = await tx.query("select 1 from venues limit 1");
    if (any) return false;

    const insert = async (text: string, params: Param[]) => {
      const [row] = await tx.query<{ id: number }>(`${text} returning id`, params);
      if (!row) throw new Error("Insert returned nothing");
      return row.id;
    };
    const ids = new Map<string, number>();
    const id = (key: string) => {
      const found = ids.get(key);
      if (found === undefined) throw new Error(`Sample data mentions unknown ${key}`);
      return found;
    };

    for (const x of c.cities) ids.set(`city:${x.slug}`, await insert("insert into cities (slug, names) values ($1, $2::text::jsonb)", [x.slug, json(x.names)]));
    for (const [i, x] of c.categories.entries())
      ids.set(`category:${x.slug}`, await insert("insert into categories (slug, names, position) values ($1, $2::text::jsonb, $3)", [x.slug, json(x.names), i]));
    for (const x of c.organizers)
      ids.set(`organizer:${x.slug}`, await insert("insert into organizers (slug, name, verified_at, is_sample) values ($1, $2, now(), true)", [x.slug, x.name]));
    for (const x of c.artists)
      ids.set(
        `artist:${x.slug}`,
        await insert("insert into artists (slug, names, bios, art, is_sample) values ($1, $2::text::jsonb, $3::text::jsonb, $4::text::jsonb, true)", [
          x.slug,
          json(x.names),
          json(x.bios),
          json(x.art),
        ]),
      );

    const venueMap = new Map<string, "hall" | "theatre" | "arena">();
    for (const v of c.venues) {
      const plan = v.map ? plans[v.map] : undefined;
      const sections = plan ? buildSections(plan) : [];
      const capacity = v.capacity ?? sections.reduce((sum, s) => sum + s.seats.length, 0);
      const venueId = await insert(
        `insert into venues (slug, city_id, names, descriptions, addresses, accessibility, lat, lng, capacity, art, is_sample)
         values ($1, $2, $3::text::jsonb, $4::text::jsonb, $5::text::jsonb, $6::text::jsonb, $7, $8, $9, $10::text::jsonb, true)`,
        [v.slug, id("city:yerevan"), json(v.names), json(v.descriptions), json(v.addresses), json(v.accessibility), v.lat, v.lng, capacity, json(v.art)],
      );
      ids.set(`venue:${v.slug}`, venueId);
      if (!plan || !v.map) continue;
      venueMap.set(v.slug, v.map);
      const mapId = await insert("insert into seat_maps (venue_id, name, width, height, stage, is_sample) values ($1, 'Main', $2, $3, $4::text::jsonb, true)", [
        venueId,
        plan.width,
        plan.height,
        json(plan.stage),
      ]);
      ids.set(`map:${v.slug}`, mapId);
      for (const s of sections) {
        const sectionId = await insert("insert into sections (seat_map_id, code, names, position, outline) values ($1, $2, $3::text::jsonb, $4, $5::text::jsonb)", [
          mapId,
          s.code,
          json(s.names),
          s.position,
          json(s.outline),
        ]);
        await tx.query(
          `insert into seats (section_id, row_label, row_order, number, x, y, accessible)
           select $1, s."row", s."rowOrder", s.number, s.x, s.y, s.accessible
             from jsonb_to_recordset($2::text::jsonb) as s("row" text, "rowOrder" int, number int, x real, y real, accessible boolean)`,
          [sectionId, json(s.seats)],
        );
      }
    }

    for (const [index, e] of c.events.entries()) {
      const eventId = await insert(
        `insert into events (slug, organizer_id, category_id, venue_id, status, min_age, duration_minutes, featured, art, is_sample)
         values ($1, $2, $3, $4, $5::text::event_status, $6, $7, $8, $9::text::jsonb, true)`,
        [
          e.slug,
          id(`organizer:${e.organizer}`),
          id(`category:${e.category}`),
          id(`venue:${e.venue}`),
          e.status ?? "on_sale",
          e.minAge ?? null,
          e.minutes,
          e.featured ?? false,
          json(e.art),
        ],
      );
      for (const locale of ["hy", "en", "ru"] as const)
        await tx.query("insert into event_translations values ($1, $2::text::locale, $3, $4, $5)", [eventId, locale, e.title[locale], e.summary[locale], e.description[locale]]);
      for (const [i, a] of e.artists.entries())
        await tx.query("insert into event_artists values ($1, $2, $3, $4::text::jsonb)", [eventId, id(`artist:${a.slug}`), i, json(a.roles)]);

      const map = venueMap.get(e.venue);
      for (const [dateIndex, d] of e.dates.entries()) {
        const dateId = await insert(
          `insert into event_dates (event_id, starts_at, doors_at, seat_map_id)
           select $1, s, s - interval '45 minutes', $4
             from (select (((now() at time zone 'Asia/Yerevan')::date + $2::int) + $3::text::time) at time zone 'Asia/Yerevan' as s) x`,
          [eventId, d.day, d.time, map && e.zones ? id(`map:${e.venue}`) : null],
        );
        for (const [i, tt] of (e.tickets ?? []).entries())
          await tx.query("insert into ticket_types (event_date_id, names, price, quantity, position) values ($1, $2::text::jsonb, $3, $4, $5)", [
            dateId,
            json(tt.names),
            tt.price,
            tt.quantity,
            i,
          ]);
        if (!map || !e.zones) continue;

        const zoneIds: Record<string, number> = {};
        for (const [code, price] of Object.entries(e.zones) as ["A" | "B" | "C" | "D", number][])
          zoneIds[code] = await insert("insert into price_zones (event_date_id, code, names, price, color) values ($1, $2, $3::text::jsonb, $4, $5)", [
            dateId,
            code,
            json(c.zoneNames[code]),
            price,
            c.zoneColors[code],
          ]);

        const seats = await tx.query<{ id: number; code: string; row_order: number }>(
          `select s.id, x.code, s.row_order from seats s join sections x on x.id = s.section_id
            where x.seat_map_id = $1 order by x.position, s.row_order, s.number`,
          [id(`map:${e.venue}`)],
        );
        // Sold seats come in small groups, as they do in real life.
        const next = random(index * 100 + dateIndex + 7);
        let group = 0;
        let sold = false;
        const rows = seats.map((s) => {
          if (group === 0) {
            group = 1 + Math.floor(next() * 4);
            sold = next() < (d.sold ?? 0);
          }
          group--;
          return { s: s.id, z: zoneIds[c.zoneFor(map, s.code, s.row_order)], t: sold ? "sold" : "free" };
        });
        await tx.query(
          `insert into event_seats (event_date_id, seat_id, price_zone_id, status)
           select $1, r.s, r.z, r.t::seat_status from jsonb_to_recordset($2::text::jsonb) as r(s int, z int, t text)`,
          [dateId, json(rows)],
        );
      }
    }
    return true;
  });
}
