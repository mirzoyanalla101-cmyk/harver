/** Deletes every sample event, venue, artist and organizer. Real data is not touched. */
import { connectPostgres, databaseUrl } from "../app/server/db";

const url = databaseUrl();
if (!url) throw new Error("Set POSTGRES_URL first.");
if (!process.argv.includes("--yes")) {
  console.log("This permanently deletes all rows marked as sample. To go ahead: npm run db:remove-sample -- --yes");
  process.exit(1);
}
const db = await connectPostgres(url, 1);
await db.transaction(async (tx) => {
  const [real] = await tx.query("select 1 from events e join venues v on v.id = e.venue_id where not e.is_sample and v.is_sample limit 1");
  if (real) throw new Error("A real event uses a sample venue. Move it to a real venue first.");
  await tx.exec(`
    delete from event_seats where event_date_id in (select d.id from event_dates d join events e on e.id = d.event_id where e.is_sample);
    delete from events where is_sample;
    delete from seat_maps where is_sample;
    delete from venues where is_sample;
    delete from artists a where is_sample and not exists (select 1 from event_artists x where x.artist_id = a.id);
    delete from organizers o where is_sample and not exists (select 1 from events e where e.organizer_id = o.id);
  `);
});
await db.close();
console.log("Sample data removed.");
