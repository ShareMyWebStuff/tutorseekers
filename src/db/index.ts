import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { requireEnv } from "@/lib/env";
import * as schema from "./schema";

const globals = globalThis as unknown as { pool?: Pool };

/** One pool per process, kept when Next.js reloads code in development. */
export const pool = (globals.pool ??= createPool());

function createPool(): Pool {
  const pool = new Pool({
    connectionString: requireEnv("DATABASE_URL"),
    max: 10,
    connectionTimeoutMillis: 10_000,
  });
  // Without this, a dropped idle connection would crash the server.
  pool.on("error", (error) => console.error("Database:", error.message));
  return pool;
}

export const db = drizzle(pool, { schema });
export type Database = typeof db;
