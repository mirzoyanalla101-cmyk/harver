-- HRAVER, version 1: public catalogue, seat maps and timed seat holds.
-- Money is stored as whole units of its currency (AMD has no usable subunit).
-- Instants are timestamptz (UTC). The venue's time zone decides how they are shown.

create type locale as enum ('hy', 'en', 'ru');
create type event_status as enum ('draft', 'on_sale', 'cancelled', 'rescheduled');
create type seat_status as enum ('free', 'held', 'sold', 'blocked');

create table cities (
  id int generated always as identity primary key,
  slug text not null unique,
  names jsonb not null
);

create table categories (
  id int generated always as identity primary key,
  slug text not null unique,
  names jsonb not null,
  position int not null default 0
);

create table organizers (
  id int generated always as identity primary key,
  slug text not null unique,
  name text not null,
  verified_at timestamptz,
  is_sample boolean not null default false
);

create table venues (
  id int generated always as identity primary key,
  slug text not null unique,
  city_id int not null references cities(id),
  names jsonb not null,
  descriptions jsonb not null,
  addresses jsonb not null,
  accessibility jsonb not null,
  lat double precision not null,
  lng double precision not null,
  time_zone text not null default 'Asia/Yerevan',
  capacity int not null check (capacity > 0),
  art jsonb not null,
  is_sample boolean not null default false
);

create table artists (
  id int generated always as identity primary key,
  slug text not null unique,
  names jsonb not null,
  bios jsonb not null,
  art jsonb not null,
  is_sample boolean not null default false
);

-- A venue may have several maps (for example, with and without a standing floor).
create table seat_maps (
  id int generated always as identity primary key,
  venue_id int not null references venues(id),
  version int not null default 1,
  name text not null,
  width int not null,
  height int not null,
  stage jsonb not null,
  is_sample boolean not null default false,
  unique (venue_id, name, version)
);

create table sections (
  id int generated always as identity primary key,
  seat_map_id int not null references seat_maps(id) on delete cascade,
  code text not null,
  names jsonb not null,
  position int not null,
  outline jsonb not null,
  unique (seat_map_id, code)
);

create table seats (
  id int generated always as identity primary key,
  section_id int not null references sections(id) on delete cascade,
  row_label text not null,
  row_order int not null,
  number int not null,
  x real not null,
  y real not null,
  accessible boolean not null default false,
  unique (section_id, row_label, number)
);

create table events (
  id int generated always as identity primary key,
  slug text not null unique,
  organizer_id int not null references organizers(id),
  category_id int not null references categories(id),
  venue_id int not null references venues(id),
  status event_status not null default 'draft',
  min_age int check (min_age between 0 and 21),
  duration_minutes int check (duration_minutes > 0),
  refund_days int not null default 2,
  featured boolean not null default false,
  art jsonb not null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now()
);
create index events_listing on events (status, category_id, venue_id);

create table event_translations (
  event_id int not null references events(id) on delete cascade,
  locale locale not null,
  title text not null,
  summary text not null,
  description text not null,
  primary key (event_id, locale)
);

create table event_dates (
  id int generated always as identity primary key,
  event_id int not null references events(id) on delete cascade,
  starts_at timestamptz not null,
  doors_at timestamptz not null,
  sales_start_at timestamptz not null default now(),
  seat_map_id int references seat_maps(id),
  check (doors_at <= starts_at)
);
create index event_dates_by_start on event_dates (starts_at);
create index event_dates_by_event on event_dates (event_id);

create table event_artists (
  event_id int not null references events(id) on delete cascade,
  artist_id int not null references artists(id),
  position int not null default 0,
  roles jsonb not null,
  primary key (event_id, artist_id)
);

-- Prices. General admission dates use ticket_types; seated dates use price_zones.
create table ticket_types (
  id int generated always as identity primary key,
  event_date_id int not null references event_dates(id) on delete cascade,
  names jsonb not null,
  price int not null check (price >= 0),
  currency char(3) not null default 'AMD',
  quantity int not null check (quantity >= 0),
  position int not null default 0
);

create table price_zones (
  id int generated always as identity primary key,
  event_date_id int not null references event_dates(id) on delete cascade,
  code char(1) not null,
  names jsonb not null,
  price int not null check (price >= 0),
  currency char(3) not null default 'AMD',
  color text not null,
  unique (event_date_id, code)
);

-- One hold per browser and date. Only a hash of the browser's secret is stored.
create table seat_holds (
  id bigint generated always as identity primary key,
  event_date_id int not null references event_dates(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (event_date_id, token_hash)
);
create index seat_holds_expiry on seat_holds (expires_at);

-- THE table that prevents double selling: exactly one row per seat and date.
create table event_seats (
  event_date_id int not null references event_dates(id) on delete cascade,
  seat_id int not null references seats(id),
  price_zone_id int not null references price_zones(id),
  status seat_status not null default 'free',
  hold_id bigint references seat_holds(id) on delete restrict,
  held_until timestamptz,
  primary key (event_date_id, seat_id),
  constraint hold_is_complete check (
    (status = 'held') = (hold_id is not null and held_until is not null)
  )
);
create index event_seats_by_hold on event_seats (hold_id) where hold_id is not null;

create table rate_limits (
  key text not null,
  bucket timestamptz not null,
  hits int not null default 1,
  primary key (key, bucket)
);

------------------------------------------------------------------------------
-- Functions
------------------------------------------------------------------------------

-- Tells open seat maps what changed. Uses Supabase Realtime when it exists;
-- everywhere else the page's regular refresh does the job.
create function announce_seats(p_date int, p_seats int[], p_status text)
returns void language plpgsql set search_path = public, pg_temp as $$
begin
  if coalesce(cardinality(p_seats), 0) = 0 then return; end if;
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then return; end if;
  execute 'select realtime.send($1, $2, $3, false)'
    using jsonb_build_object('seats', p_seats, 'status', p_status), 'seats', 'seats:' || p_date;
exception when others then
  -- A failed announcement must never undo a hold.
  raise warning 'announce_seats: %', sqlerrm;
end $$;

-- Replaces this browser's selection for a date with p_seats: all of them or none.
--
-- Rows are locked in seat order, so two buyers wanting the same seats wait for each
-- other instead of deadlocking. The second one then sees the first one's hold.
-- Changing the selection keeps the original deadline, so a hold cannot be renewed forever.
create function hold_seats(p_date int, p_seats int[], p_token_hash text, p_minutes int, p_max int)
returns jsonb language plpgsql set search_path = public, pg_temp as $$
declare
  v_now timestamptz := clock_timestamp();
  v_seats int[];
  v_hold bigint;
  v_expires timestamptz;
  v_found int;
  v_taken int[];
  v_released int[];
begin
  select array_agg(distinct s order by s) into v_seats from unnest(p_seats) s;
  if coalesce(cardinality(v_seats), 0) = 0 then
    return jsonb_build_object('ok', false, 'reason', 'empty');
  end if;
  if cardinality(v_seats) > p_max then
    return jsonb_build_object('ok', false, 'reason', 'too_many');
  end if;

  perform 1 from event_dates d join events e on e.id = d.event_id
   where d.id = p_date and e.status in ('on_sale', 'rescheduled')
     and d.sales_start_at <= v_now and d.starts_at > v_now;
  if not found then
    return jsonb_build_object('ok', false, 'reason', 'not_on_sale');
  end if;

  -- Creates or locks this browser's hold, so its own parallel requests queue up.
  insert into seat_holds (event_date_id, token_hash, expires_at)
  values (p_date, p_token_hash, v_now + make_interval(mins => p_minutes))
  on conflict (event_date_id, token_hash) do update set token_hash = excluded.token_hash
  returning id, expires_at into v_hold, v_expires;

  perform 1 from event_seats
   where event_date_id = p_date and (seat_id = any (v_seats) or hold_id = v_hold)
   order by seat_id for update;

  -- Locks may have taken a while: read the clock again.
  v_now := clock_timestamp();
  if v_expires <= v_now then
    v_expires := v_now + make_interval(mins => p_minutes);
  end if;

  select count(*),
         array_agg(seat_id) filter (where not (
           status = 'free'
           or (status = 'held' and (hold_id = v_hold or held_until <= v_now))
         ))
    into v_found, v_taken
    from event_seats where event_date_id = p_date and seat_id = any (v_seats);

  if v_found <> cardinality(v_seats) then
    return jsonb_build_object('ok', false, 'reason', 'unknown_seat');
  end if;
  if v_taken is not null then
    return jsonb_build_object('ok', false, 'reason', 'taken', 'seats', to_jsonb(v_taken));
  end if;

  with r as (
    update event_seats set status = 'free', hold_id = null, held_until = null
     where event_date_id = p_date and hold_id = v_hold and not (seat_id = any (v_seats))
    returning seat_id
  ) select array_agg(seat_id) into v_released from r;

  update seat_holds set expires_at = v_expires where id = v_hold;
  update event_seats set status = 'held', hold_id = v_hold, held_until = v_expires
   where event_date_id = p_date and seat_id = any (v_seats);

  perform announce_seats(p_date, v_released, 'free');
  perform announce_seats(p_date, v_seats, 'held');

  return jsonb_build_object('ok', true, 'seats', to_jsonb(v_seats),
    'expiresAt', floor(extract(epoch from v_expires) * 1000));
end $$;

create function release_hold(p_date int, p_token_hash text)
returns int language plpgsql set search_path = public, pg_temp as $$
declare
  v_hold bigint;
  v_released int[];
begin
  select id into v_hold from seat_holds
   where event_date_id = p_date and token_hash = p_token_hash for update;
  if not found then return 0; end if;
  perform 1 from event_seats where event_date_id = p_date and hold_id = v_hold order by seat_id for update;
  with r as (
    update event_seats set status = 'free', hold_id = null, held_until = null
     where event_date_id = p_date and hold_id = v_hold returning seat_id
  ) select array_agg(seat_id) into v_released from r;
  delete from seat_holds where id = v_hold;
  perform announce_seats(p_date, v_released, 'free');
  return coalesce(cardinality(v_released), 0);
end $$;

-- Housekeeping only. An expired hold is already ignored by hold_seats, so seats
-- come back on time even if this never runs.
create function clean_expired_holds()
returns int language plpgsql set search_path = public, pg_temp as $$
declare
  v_count int;
begin
  with old as (
    select id from seat_holds where expires_at < now() - interval '1 minute'
    order by id limit 500 for update skip locked
  ), seats_locked as (
    select event_date_id, seat_id from event_seats
     where hold_id in (select id from old) order by event_date_id, seat_id for update skip locked
  ), freed as (
    update event_seats s set status = 'free', hold_id = null, held_until = null
      from seats_locked l where s.event_date_id = l.event_date_id and s.seat_id = l.seat_id
        and s.status = 'held' and s.held_until < now()
    returning 1
  ) select count(*) into v_count from freed;
  delete from seat_holds h where h.expires_at < now() - interval '1 minute'
    and not exists (select 1 from event_seats s where s.hold_id = h.id);
  delete from rate_limits where bucket < now() - interval '1 hour';
  return v_count;
end $$;

-- True while the caller is under p_limit calls in the current minute.
create function allow_request(p_key text, p_limit int)
returns boolean language sql set search_path = public, pg_temp as $$
  insert into rate_limits as r (key, bucket) values (p_key, date_trunc('minute', now()))
  on conflict (key, bucket) do update set hits = r.hits + 1
  returning hits <= p_limit;
$$;

------------------------------------------------------------------------------
-- Access. The browser never talks to these tables: only the server does.
-- With Row Level Security on and no policy, Supabase's public API returns nothing.
------------------------------------------------------------------------------
do $$
declare
  t record;
  r text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
  revoke execute on function announce_seats, hold_seats, release_hold, clean_expired_holds, allow_request from public;
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on all tables in schema public from %I', r);
      execute format('revoke execute on function announce_seats, hold_seats, release_hold, clean_expired_holds, allow_request from %I', r);
    end if;
  end loop;
end $$;
