import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as typeof globalThis & {
  questSql?: postgres.Sql;
};

// prepare: false is required by the Supabase transaction pooler. Connections are
// few and short-lived, because every server instance shares that pooler.
export const client =
  globalForDb.questSql ??
  postgres(url, {
    prepare: false,
    max: 4,
    // The pooler never answers queries sent ahead on a busy connection, so they
    // would hang. Extra queries wait for a free connection instead.
    max_pipeline: 1,
    idle_timeout: 10,
    max_lifetime: 5 * 60,
    connect_timeout: 10,
  });

if (process.env.NODE_ENV !== "production") globalForDb.questSql = client;

export const db = drizzle(client, { schema });
