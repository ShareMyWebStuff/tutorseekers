/**
 * npm run geonames:import -- GB [more countries] [--force] [--from DIRECTORY]
 *
 * --force  load even if the new file has over 10% fewer rows than last time
 * --from   use files already downloaded instead of fetching them
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Client } from "pg";
import { requireEnv } from "@/lib/env";
import { downloadFiles, localFiles } from "@/lib/geonames/download";
import { importCountry, type ImportSummary } from "@/lib/geonames/import";

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { force: { type: "boolean" }, from: { type: "string" } },
  });
  const countries = positionals.length ? positionals : ["GB"];

  const client = new Client({ connectionString: requireEnv("DATABASE_URL") });
  await client.connect();
  try {
    for (const country of countries.map((code) => code.toUpperCase())) {
      const directory = await mkdtemp(join(tmpdir(), "geonames-"));
      try {
        const started = Date.now();
        const summary = await importCountry(
          client,
          country,
          () =>
            values.from
              ? localFiles(country, values.from)
              : downloadFiles(country, directory),
          { force: values.force },
        );
        print(country, summary, Date.now() - started);
      } finally {
        await rm(directory, { recursive: true, force: true });
      }
    }
  } finally {
    await client.end();
  }
}

function print(country: string, summary: ImportSummary, ms: number) {
  console.log(`\n${country} finished in ${Math.round(ms / 1000)} seconds`);
  console.table({
    places: {
      ...summary.places,
      removed: 0,
      deactivated: summary.places.removed,
    },
    postcodes: { ...summary.postcodes, deactivated: 0 },
    districts: { ...summary.districts, deactivated: 0 },
  });
  for (const line of summary.report.lines()) console.log(`- ${line}`);
}

main().catch((error: unknown) => {
  console.error(
    "Import failed:",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
