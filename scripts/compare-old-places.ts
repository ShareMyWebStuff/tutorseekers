/**
 * npm run geonames:compare -- path/to/geo_locations.csv
 *
 * Compares our active places with the old site's list, which has the GeoNames
 * ID in its last column. Reports totals and 20 places the new list lacks.
 */
import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { db, pool } from "@/db";
import { places } from "@/db/schema";

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error("Give the path to geo_locations.csv");
  const old = (await readFile(path, "utf8"))
    .split(/\r?\n/)
    .filter(Boolean)
    .map((line) => line.replace(/^"|"$/g, "").split('";"'))
    .map((cells) => ({ label: cells[2], geonameId: Number(cells.at(-1)) }));
  const current = await db
    .select({ id: places.geonameId, name: places.name })
    .from(places)
    .where(eq(places.active, true));
  const ids = new Set(current.map((row) => row.id));
  const names = new Set(current.map((row) => row.name));
  const missing = old.filter((row) => !ids.has(row.geonameId));
  const plainName = (label: string) => label.replace(/ \( .*$/, "");
  const nameGone = missing.filter((row) => !names.has(plainName(row.label)));

  console.log(`Old list: ${old.length} places`);
  console.log(`New list: ${current.length} active places`);
  console.log(`In the old list but not the new one: ${missing.length}`);
  console.log(`Of those, no place with that name is left: ${nameGone.length}`);
  // Spread the examples through the alphabet instead of taking the first 20.
  const step = Math.max(1, Math.floor(missing.length / 20));
  console.table(missing.filter((_, i) => i % step === 0).slice(0, 20));
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
