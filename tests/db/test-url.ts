import { existsSync } from "node:fs";

/** The same server as development, but always a separate test database. */
export function testDatabaseUrl(): URL {
  if (!process.env.DATABASE_URL && existsSync(".env")) process.loadEnvFile();
  const url = new URL(
    process.env.DATABASE_URL ??
      "postgres://tutorseekers:tutorseekers@localhost:5433/tutorseekers",
  );
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) {
    throw new Error("Tests only run against a local database.");
  }
  url.pathname = "/tutorseekers_test";
  return url;
}
