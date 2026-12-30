import { Client } from "pg";
import { runMigrations } from "@/db/migrate";
import { testDatabaseUrl } from "./test-url";

export default async function setup() {
  const url = testDatabaseUrl();
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.href });
  try {
    await client.connect();
  } catch {
    throw new Error("No local database. Run: npm run db:up");
  }
  await client.query("DROP DATABASE IF EXISTS tutorseekers_test WITH (FORCE)");
  await client.query("CREATE DATABASE tutorseekers_test");
  await client.end();
  await runMigrations(url.href);
}
