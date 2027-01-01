/**
 * Prepares a fresh database with made-up places, then serves the built site.
 * Emails are printed by the site and saved, so the tests can open their links.
 */
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { pathToFileURL } from "node:url";
import { Client, Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { runMigrations } from "@/db/migrate";
import * as schema from "@/db/schema";
import { seed } from "@/db/seed";
import { importCountry } from "@/lib/geonames/import";
import { testDatabaseUrl } from "../db/test-url";
import {
  placeLine,
  postcodeLine,
  regionLine,
  writeFiles,
} from "../geonames-fixture";
import { serverLog } from "./server-log";

const manchester = ["ENG", "MAN"];
const files = {
  places: [
    regionLine(1, "England", ["ENG"]),
    regionLine(2, "Manchester", manchester),
    regionLine(3, "Stockport", ["ENG", "STK"]),
    placeLine({
      id: 10,
      name: "Didsbury",
      at: [53.4167, -2.2333],
      admin: manchester,
    }),
    placeLine({
      id: 11,
      name: "Withington",
      at: [53.4333, -2.2297],
      admin: manchester,
    }),
    placeLine({
      id: 12,
      name: "Stockport",
      at: [53.4098, -2.1576],
      admin: ["ENG", "STK"],
    }),
    placeLine({ id: 13, name: "Far Away", at: [57, -4], admin: ["ENG"] }),
  ],
  postcodes: [
    postcodeLine("M20 2RN", "Didsbury", 53.4168, -2.2305),
    postcodeLine("ZE1 0AA", "Lerwick", 60.15, -1.14),
  ],
  districts: [
    postcodeLine("M20", "Didsbury", 53.4255, -2.2325),
    postcodeLine("ZE1", "Lerwick", 60.15, -1.14),
  ],
};

async function main() {
  const port = process.argv[2];
  const url = testDatabaseUrl();
  url.pathname = "/postgres";
  const admin = new Client({ connectionString: url.href });
  await admin.connect();
  await admin.query("DROP DATABASE IF EXISTS tutorseekers_e2e WITH (FORCE)");
  await admin.query("CREATE DATABASE tutorseekers_e2e");
  await admin.end();

  url.pathname = "/tutorseekers_e2e";
  await runMigrations(url.href);
  const pool = new Pool({ connectionString: url.href });
  await seed(drizzle(pool, { schema }));
  await pool.end();
  const client = new Client({ connectionString: url.href });
  await client.connect();
  await importCountry(client, "GB", async () => writeFiles(files));
  await client.end();

  const server = spawn("node_modules/.bin/next", ["start", "-p", port], {
    env: {
      ...process.env,
      APP_ENV: "local",
      APP_URL: `http://localhost:${port}`,
      DATABASE_URL: url.href,
      BETTER_AUTH_SECRET: "only-for-tests-0123456789-0123456789",
      RESEND_API_KEY: "",
      SOKETI_APP_ID: "tutorseekers",
      SOKETI_APP_KEY: "local-key",
      SOKETI_APP_SECRET: "local-secret",
      SOKETI_URL: "http://localhost:6001",
      SOKETI_PUBLIC_URL: "http://localhost:6001",
      GOOGLE_CLIENT_ID: "test-client",
      GOOGLE_CLIENT_SECRET: "test-secret",
      NODE_OPTIONS: `--import ${pathToFileURL("tests/fake-google.mjs").href}`,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  server.stdout.pipe(createWriteStream(serverLog));
  process.on("SIGTERM", () => server.kill());
  server.on("exit", (code) => process.exit(code ?? 0));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
