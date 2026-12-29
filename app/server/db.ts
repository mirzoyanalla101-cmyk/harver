import { createHash } from "node:crypto";
import { mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";

export type Param = string | number | boolean | null;

export interface Db {
  query<T>(text: string, params?: Param[]): Promise<T[]>;
  /** Runs several statements, without parameters. For migrations only. */
  exec(text: string): Promise<void>;
  /** Runs `work` in one transaction. */
  transaction<T>(work: (tx: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export class DatabaseNotConfigured extends Error {}

export function databaseUrl(): string | undefined {
  return process.env.POSTGRES_URL || process.env.DATABASE_URL || undefined;
}

export async function connectPostgres(url: string, max = 5): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const clean = new URL(url);
  const local = ["localhost", "127.0.0.1"].includes(clean.hostname);
  // Supabase adds options that only its own tools understand.
  for (const key of ["supa", "pgbouncer", "sslmode"]) clean.searchParams.delete(key);
  const sql = postgres(clean.toString(), {
    max,
    prepare: false, // required by Supabase's transaction pooler
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: local ? false : "require",
    onnotice: () => {},
  });
  type Runner = Pick<typeof sql, "unsafe">;
  const wrap = (runner: Runner): Db => ({
    query: async <T>(text: string, params: Param[] = []) => [...(await runner.unsafe(text, params))] as T[],
    exec: async (text) => void (await runner.unsafe(text).simple()),
    transaction: (work) => sql.begin((tx) => work(wrap(tx))) as ReturnType<typeof work>,
    close: () => sql.end({ timeout: 5 }),
  });
  return wrap(sql);
}

/** A complete PostgreSQL inside Node, so the project runs before any account exists. */
export async function connectLocal(dir?: string): Promise<Db> {
  const name = "@electric-sql/pglite"; // kept out of the production bundle
  const { PGlite } = (await import(/* @vite-ignore */ name)) as typeof import("@electric-sql/pglite");
  const lite = await PGlite.create(dir);
  type Runner = Pick<typeof lite, "query" | "exec">;
  const wrap = (runner: Runner): Db => ({
    query: async <T>(text: string, params: Param[] = []) => (await runner.query<T>(text, params)).rows,
    exec: async (text) => void (await runner.exec(text)),
    transaction: <T>(work: (tx: Db) => Promise<T>) => lite.transaction((tx) => work(wrap(tx))) as Promise<T>,
    close: () => lite.close(),
  });
  return wrap(lite);
}

export async function migrate(db: Db, dir = path.resolve("supabase/migrations")) {
  await db.exec(
    `create table if not exists app_migrations (name text primary key, checksum text not null, applied_at timestamptz not null default now());
     alter table app_migrations enable row level security;`,
  );
  const applied: string[] = [];
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();
  for (const name of files) {
    const text = await readFile(path.join(dir, name), "utf8");
    const checksum = createHash("sha256").update(text).digest("hex");
    const [done] = await db.query<{ checksum: string }>("select checksum from app_migrations where name = $1", [name]);
    if (done) {
      if (done.checksum !== checksum) throw new Error(`${name} changed after it was applied. Add a new migration instead.`);
      continue;
    }
    await db.transaction(async (tx) => {
      await tx.exec(text);
      await tx.query("insert into app_migrations (name, checksum) values ($1, $2)", [name, checksum]);
    });
    applied.push(name);
  }
  return applied;
}

// One connection pool per server instance, also across hot reloads in development.
const store = globalThis as typeof globalThis & { __hraverDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  store.__hraverDb ??= open().catch((error: unknown) => {
    store.__hraverDb = undefined;
    throw error;
  });
  return store.__hraverDb;
}

async function open(): Promise<Db> {
  const url = databaseUrl();
  if (url) return connectPostgres(url);
  if (process.env.VERCEL) throw new DatabaseNotConfigured();
  await mkdir(".data", { recursive: true });
  const db = await connectLocal(path.resolve(".data/pglite"));
  await migrate(db);
  const { seed } = await import("../../supabase/seed/seed");
  await seed(db);
  return db;
}
