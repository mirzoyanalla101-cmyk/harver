import type { Art } from "~/lib/art";
import type { Locale } from "~/i18n";
import { localTime } from "~/lib/format";
import { getDb, type Param } from "./db";

export type EventStatus = "on_sale" | "cancelled" | "rescheduled";

export interface EventDate {
  id: number;
  startsAt: number;
  doorsAt: number;
  day: string;
  time: string;
  doorsTime: string;
  seated: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  /** Seated dates only. */
  free: number;
  total: number;
}

export interface EventCardData {
  id: number;
  slug: string;
  title: string;
  summary: string;
  art: Art;
  status: EventStatus;
  minAge: number | null;
  featured: boolean;
  sample: boolean;
  category: { slug: string; name: string };
  venue: { slug: string; name: string; lat: number; lng: number };
  dates: EventDate[];
}

export interface Filters {
  q?: string;
  category?: string;
  venue?: string;
  artist?: string;
  slug?: string;
  from?: string;
  to?: string;
  maxPrice?: number;
  sort?: "date" | "price";
}

interface Row {
  id: number;
  slug: string;
  title: string;
  summary: string;
  art: Art;
  status: EventStatus;
  min_age: number | null;
  featured: boolean;
  is_sample: boolean;
  category_slug: string;
  category_name: string;
  venue_slug: string;
  venue_name: string;
  lat: number;
  lng: number;
  time_zone: string;
  date_id: number;
  starts: number;
  doors: number;
  seated: boolean;
  min_price: number | null;
  max_price: number | null;
  free: number;
  total: number;
}

/** Upcoming events, one entry per event, with only the dates that match the filters. */
export async function listEvents(locale: Locale, f: Filters = {}): Promise<EventCardData[]> {
  const params: Param[] = [locale];
  const where: string[] = ["e.status <> 'draft'"];
  const add = (value: Param, sql: (n: string) => string) => {
    params.push(value);
    where.push(sql(`$${params.length}`));
  };
  if (f.slug) add(f.slug, (n) => `e.slug = ${n}`);
  else where.push("d.starts_at > now()");
  if (f.category) add(f.category, (n) => `c.slug = ${n}`);
  if (f.venue) add(f.venue, (n) => `v.slug = ${n}`);
  if (f.artist) add(f.artist, (n) => `exists (select 1 from event_artists ea join artists a on a.id = ea.artist_id where ea.event_id = e.id and a.slug = ${n})`);
  if (f.from) add(f.from, (n) => `(d.starts_at at time zone v.time_zone)::date >= ${n}::text::date`);
  if (f.to) add(f.to, (n) => `(d.starts_at at time zone v.time_zone)::date <= ${n}::text::date`);
  if (f.maxPrice !== undefined) add(f.maxPrice, (n) => `p.min_price <= ${n}::int`);
  if (f.q) {
    const like = `%${f.q.replace(/[\\%_]/g, "\\$&")}%`;
    add(
      like,
      (n) => `(exists (select 1 from event_translations x where x.event_id = e.id and (x.title ilike ${n} or x.summary ilike ${n}))
      or exists (select 1 from jsonb_each_text(v.names) x where x.value ilike ${n})
      or exists (select 1 from event_artists ea join artists a on a.id = ea.artist_id, jsonb_each_text(a.names) x where ea.event_id = e.id and x.value ilike ${n}))`,
    );
  }
  const db = await getDb();
  const rows = await db.query<Row>(
    `select e.id, e.slug, t.title, t.summary, e.art, e.status::text, e.min_age, e.featured, e.is_sample,
            c.slug as category_slug, c.names ->> $1::text as category_name,
            v.slug as venue_slug, v.names ->> $1::text as venue_name, v.lat, v.lng, v.time_zone,
            d.id as date_id, (extract(epoch from d.starts_at) * 1000)::float8 as starts, (extract(epoch from d.doors_at) * 1000)::float8 as doors,
            d.seat_map_id is not null as seated, p.min_price, p.max_price, coalesce(s.free, 0) as free, coalesce(s.total, 0) as total
       from events e
       join event_dates d on d.event_id = e.id
       join categories c on c.id = e.category_id
       join venues v on v.id = e.venue_id
       join lateral (select title, summary from event_translations x where x.event_id = e.id
                      order by x.locale = $1::text::locale desc, x.locale = 'en' desc limit 1) t on true
       left join lateral (select min(price)::int as min_price, max(price)::int as max_price
                            from (select price from ticket_types where event_date_id = d.id
                                  union all select price from price_zones where event_date_id = d.id) y) p on true
       left join lateral (select count(*)::int as total,
                                 (count(*) filter (where status = 'free' or (status = 'held' and held_until <= now())))::int as free
                            from event_seats where event_date_id = d.id) s on d.seat_map_id is not null
      where ${where.join(" and ")}
      order by d.starts_at, e.id`,
    params,
  );
  const events = new Map<number, EventCardData>();
  for (const r of rows) {
    let event = events.get(r.id);
    if (!event) {
      event = {
        id: r.id,
        slug: r.slug,
        title: r.title,
        summary: r.summary,
        art: r.art,
        status: r.status,
        minAge: r.min_age,
        featured: r.featured,
        sample: r.is_sample,
        category: { slug: r.category_slug, name: r.category_name },
        venue: { slug: r.venue_slug, name: r.venue_name, lat: r.lat, lng: r.lng },
        dates: [],
      };
      events.set(r.id, event);
    }
    const start = localTime(r.starts, r.time_zone);
    event.dates.push({
      id: r.date_id,
      startsAt: r.starts,
      doorsAt: r.doors,
      day: start.day,
      time: start.time,
      doorsTime: localTime(r.doors, r.time_zone).time,
      seated: r.seated,
      minPrice: r.min_price,
      maxPrice: r.max_price,
      free: r.free,
      total: r.total,
    });
  }
  const list = [...events.values()];
  const cheapest = (e: EventCardData) => Math.min(...e.dates.map((d) => d.minPrice ?? Infinity));
  return f.sort === "price" ? list.sort((a, b) => cheapest(a) - cheapest(b)) : list;
}

export interface VenueData {
  slug: string;
  name: string;
  description: string;
  address: string;
  accessibility: string;
  city: string;
  lat: number;
  lng: number;
  capacity: number;
  art: Art;
}

const venueColumns = `v.slug, v.names ->> $1::text as name, v.descriptions ->> $1::text as description, v.addresses ->> $1::text as address,
  v.accessibility ->> $1::text as accessibility, c.names ->> $1::text as city, v.lat, v.lng, v.capacity, v.art`;

export async function listVenues(locale: Locale): Promise<VenueData[]> {
  return (await getDb()).query<VenueData>(`select ${venueColumns} from venues v join cities c on c.id = v.city_id order by v.id`, [locale]);
}

export async function getVenue(locale: Locale, slug: string): Promise<VenueData | undefined> {
  const rows = await (await getDb()).query<VenueData>(`select ${venueColumns} from venues v join cities c on c.id = v.city_id where v.slug = $2`, [locale, slug]);
  return rows[0];
}

export interface ArtistData {
  slug: string;
  name: string;
  bio: string;
  art: Art;
}

export async function getArtist(locale: Locale, slug: string): Promise<ArtistData | undefined> {
  const rows = await (await getDb()).query<ArtistData>("select slug, names ->> $1::text as name, bios ->> $1::text as bio, art from artists where slug = $2", [locale, slug]);
  return rows[0];
}

export interface EventDetail extends EventCardData {
  description: string;
  organizer: string;
  minutes: number | null;
  refundDays: number;
  venueDetail: VenueData;
  artists: { slug: string; name: string; role: string; art: Art }[];
  tickets: { dateId: number; name: string; price: number }[];
}

export async function getEvent(locale: Locale, slug: string): Promise<EventDetail | undefined> {
  const [card] = await listEvents(locale, { slug });
  if (!card) return undefined;
  const db = await getDb();
  const [detail, artists, tickets, venue] = await Promise.all([
    db.query<{ description: string; organizer: string; minutes: number | null; refund: number }>(
      `select t.description, o.name as organizer, e.duration_minutes as minutes, e.refund_days as refund
         from events e join organizers o on o.id = e.organizer_id join event_translations t on t.event_id = e.id
        where e.id = $2 order by t.locale = $1::text::locale desc, t.locale = 'en' desc limit 1`,
      [locale, card.id],
    ),
    db.query<EventDetail["artists"][number]>(
      `select a.slug, a.names ->> $1::text as name, ea.roles ->> $1::text as role, a.art
         from event_artists ea join artists a on a.id = ea.artist_id where ea.event_id = $2 order by ea.position`,
      [locale, card.id],
    ),
    db.query<{ dateId: number; name: string; price: number }>(
      `select tt.event_date_id as "dateId", tt.names ->> $1::text as name, tt.price
         from ticket_types tt join event_dates d on d.id = tt.event_date_id where d.event_id = $2 order by tt.position`,
      [locale, card.id],
    ),
    getVenue(locale, card.venue.slug),
  ]);
  const d = detail[0];
  if (!d || !venue) return undefined;
  return { ...card, description: d.description, organizer: d.organizer, minutes: d.minutes, refundDays: d.refund, artists, tickets, venueDetail: venue };
}

export async function sitemapSlugs() {
  return (await getDb()).query<{ path: string }>(
    `select 'events/' || slug as path from events where status <> 'draft'
     union all select 'venues/' || slug from venues union all select 'artists/' || slug from artists`,
  );
}
