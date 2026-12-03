import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as typeof globalThis & {
  questSql?: postgres.Sql;
};

// prepare: false is required by the Supabase transaction pooler.
export const client =
  globalForDb.questSql ?? postgres(url, { prepare: false, max: 10 });

if (process.env.NODE_ENV !== "production") globalForDb.questSql = client;

export const db = drizzle(client, { schema });
