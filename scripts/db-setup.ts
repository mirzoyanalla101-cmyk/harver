/**
 * Creates the tables and loads the sample data. Safe to run as often as you like.
 * With --deploy (Vercel) it only touches the database when publishing to production.
 */
import { connectPostgres, databaseUrl, migrate } from "../app/server/db";
import { seed } from "../supabase/seed/seed";

const deploying = process.argv.includes("--deploy");
const url = databaseUrl();

if (!url) {
  console.log("No database connected yet (POSTGRES_URL is empty). Skipping database setup.");
} else if (deploying && process.env.VERCEL_ENV !== "production") {
  console.log("Preview deployment: the database is left as it is.");
} else {
  // The pooled address works from Vercel; the direct one may be IPv6-only.
  const db = await connectPostgres(url, 1);
  try {
    const applied = await migrate(db);
    console.log(applied.length ? `Applied: ${applied.join(", ")}` : "Tables are up to date.");
    if (process.env.SAMPLE_DATA !== "off") console.log((await seed(db)) ? "Sample data loaded." : "Data already present, sample data not loaded.");
  } finally {
    await db.close();
  }
}
