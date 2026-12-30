import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { Client } from "pg";
import { from as copyFrom } from "pg-copy-streams";
import {
  labelPlaces,
  readPlacesFile,
  removeDuplicates,
  type LabelledPlace,
} from "./places";
import { cleanPostcodes } from "./postcodes";
import { readLines } from "./read";
import { Report } from "./report";

/** Local paths of the downloaded files. Only `places` is always there. */
export type GeoFiles = {
  places: string;
  postcodes?: string;
  districts?: string;
};

type Changes = {
  total: number;
  added: number;
  updated: number;
  removed: number;
};
export type ImportSummary = {
  places: Changes;
  postcodes: Changes;
  districts: Changes;
  report: Report;
};

const LOCK =
  "SELECT pg_try_advisory_lock(hashtext('geonames-import')) AS locked";
const UNLOCK = "SELECT pg_advisory_unlock(hashtext('geonames-import'))";
const MAX_DROP = 0.1;

/**
 * Loads one country. Live tables change in a single transaction at the end, or
 * not at all. `getFiles` runs once we hold the lock, so two imports never
 * download at the same time.
 */
export async function importCountry(
  client: Client,
  countryCode: string,
  getFiles: () => Promise<GeoFiles>,
  { force = false } = {},
): Promise<ImportSummary> {
  if (!/^[A-Z]{2}$/.test(countryCode)) {
    throw new Error(`"${countryCode}" is not a two-letter country code`);
  }
  const { rows } = await client.query<{ locked: boolean }>(LOCK);
  if (!rows[0].locked) throw new Error("Another import is already running");

  try {
    // Holding the lock means any run still marked as running has crashed.
    await client.query(
      `UPDATE geo_imports SET status = 'failed', finished_at = now(),
         error = 'Stopped before it finished' WHERE status = 'running'`,
    );
    const run = await client.query<{ id: number }>(
      `INSERT INTO geo_imports (country_code, status) VALUES ($1, 'running') RETURNING id`,
      [countryCode],
    );
    try {
      const summary = await load(
        client,
        countryCode,
        await getFiles(),
        force,
        run.rows[0].id,
      );
      return summary;
    } catch (error) {
      await client.query("ROLLBACK");
      await client.query(
        `UPDATE geo_imports SET status = 'failed', finished_at = now(), error = $2 WHERE id = $1`,
        [
          run.rows[0].id,
          error instanceof Error ? error.message : String(error),
        ],
      );
      throw error;
    }
  } finally {
    await client.query(UNLOCK);
  }
}

async function load(
  client: Client,
  country: string,
  files: GeoFiles,
  force: boolean,
  importId: number,
): Promise<ImportSummary> {
  const report = new Report();
  await createStaging(client);
  await stagePlaces(client, country, files.places, report);
  await stageCodes(client, country, "postcodes", files.postcodes, report);
  await stageCodes(client, country, "districts", files.districts, report);

  const counts = await stagedCounts(client);
  if (counts.places === 0) throw new Error("The places file holds no places");
  if (!force) await checkForDrops(client, country, counts);

  await client.query("BEGIN");
  const places = await updatePlaces(client, country);
  const postcodes = await updateCodes(client, country, "postcodes");
  const districts = await updateCodes(client, country, "districts");
  await client.query(
    `UPDATE geo_imports SET status = 'succeeded', finished_at = now(),
       places_count = $2, postcodes_count = $3, districts_count = $4 WHERE id = $1`,
    [importId, counts.places, counts.postcodes, counts.districts],
  );
  await client.query("COMMIT");
  await client.query("ANALYZE places, postcodes, postcode_districts");

  return {
    places: { total: counts.places, ...places },
    postcodes: { total: counts.postcodes, ...postcodes },
    districts: { total: counts.districts, ...districts },
    report,
  };
}

async function createStaging(client: Client): Promise<void> {
  await client.query(`
    DROP TABLE IF EXISTS new_places, new_postcodes, new_districts, raw_codes;
    CREATE TEMP TABLE new_places (
      geoname_id integer PRIMARY KEY, name text NOT NULL, label text NOT NULL,
      ascii_name text NOT NULL, admin1_name text, admin2_name text,
      feature_code text NOT NULL, population integer NOT NULL,
      latitude float8 NOT NULL, longitude float8 NOT NULL,
      location geography(Point, 4326) GENERATED ALWAYS AS
        (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED
    );
  `);
}

async function stagePlaces(
  client: Client,
  country: string,
  path: string,
  report: Report,
): Promise<void> {
  const { places, regions } = await readPlacesFile(
    readLines(path),
    country,
    report,
  );
  const known = await client.query<{ geoname_id: number; active: boolean }>(
    "SELECT geoname_id, active FROM places WHERE country_code = $1",
    [country],
  );
  const kept = removeDuplicates(
    places,
    new Map(known.rows.map((row) => [row.geoname_id, row])),
    report,
  );
  await copyRows(
    client,
    `new_places (geoname_id, name, label, ascii_name, admin1_name, admin2_name,
       feature_code, population, latitude, longitude)`,
    placeRows(labelPlaces(kept, regions, report)),
  );
}

function* placeRows(places: LabelledPlace[]) {
  for (const p of places) {
    yield [
      p.geonameId,
      p.name,
      p.label,
      p.asciiName,
      p.admin1Name,
      p.admin2Name,
      p.featureCode,
      p.population,
      p.latitude,
      p.longitude,
    ];
  }
}

async function stageCodes(
  client: Client,
  country: string,
  kind: "postcodes" | "districts",
  path: string | undefined,
  report: Report,
): Promise<void> {
  await client.query(`
    DROP TABLE IF EXISTS raw_codes;
    CREATE TEMP TABLE raw_codes (
      code text, display_code text, place_name text, latitude numeric, longitude numeric
    );
  `);
  if (path) {
    await copyRows(
      client,
      "raw_codes",
      cleanPostcodes(readLines(path), country, kind, report),
    );
  }
  // One row for each code, at the average position. Exact decimals and rounding
  // give the same answer every time, whatever order the rows are read in.
  await client.query(`
    CREATE TEMP TABLE new_${kind} AS
      SELECT code, min(display_code) AS display_code,
        mode() WITHIN GROUP (ORDER BY place_name) AS place_name,
        ST_SetSRID(ST_MakePoint(round(avg(longitude), 6)::float8,
          round(avg(latitude), 6)::float8), 4326)::geography AS location
      FROM raw_codes GROUP BY code;
    ALTER TABLE new_${kind} ADD PRIMARY KEY (code);
    ANALYZE new_${kind};
    DROP TABLE raw_codes;
  `);
}

type Counts = { places: number; postcodes: number; districts: number };

async function stagedCounts(client: Client): Promise<Counts> {
  const { rows } = await client.query<Counts>(`
    SELECT (SELECT count(*)::int FROM new_places) AS places,
      (SELECT count(*)::int FROM new_postcodes) AS postcodes,
      (SELECT count(*)::int FROM new_districts) AS districts`);
  return rows[0];
}

async function checkForDrops(
  client: Client,
  country: string,
  now: Counts,
): Promise<void> {
  const { rows } = await client.query<Counts>(
    `SELECT places_count AS places, postcodes_count AS postcodes, districts_count AS districts
       FROM geo_imports WHERE country_code = $1 AND status = 'succeeded'
       ORDER BY id DESC LIMIT 1`,
    [country],
  );
  if (!rows[0]) return;
  for (const kind of ["places", "postcodes", "districts"] as const) {
    const before = rows[0][kind];
    if (now[kind] < before * (1 - MAX_DROP)) {
      throw new Error(
        `The new file has ${now[kind]} ${kind}, over 10% fewer than the ${before} loaded last time. ` +
          "Nothing was changed. Use --force if this is right",
      );
    }
  }
}

/** Exact comparison: "=" on geography only compares rough bounding boxes. */
const moved = "ST_AsBinary(live.location) <> ST_AsBinary(new.location)";

async function updatePlaces(client: Client, country: string) {
  // Never delete a place: users' profiles point to it.
  const removed = await client.query(
    `UPDATE places live SET active = false, updated_at = now()
       WHERE country_code = $1 AND active
         AND NOT EXISTS (SELECT 1 FROM new_places new WHERE new.geoname_id = live.geoname_id)`,
    [country],
  );
  const updated = await client.query(
    `UPDATE places live SET name = new.name, label = new.label, ascii_name = new.ascii_name,
         country_code = $1, admin1_name = new.admin1_name, admin2_name = new.admin2_name,
         feature_code = new.feature_code, population = new.population,
         location = new.location, active = true, updated_at = now()
       FROM new_places new
       WHERE new.geoname_id = live.geoname_id AND (NOT live.active OR ${moved}
         OR (live.name, live.label, live.ascii_name, live.country_code, live.admin1_name,
             live.admin2_name, live.feature_code, live.population)
           IS DISTINCT FROM (new.name, new.label, new.ascii_name, $1::char(2), new.admin1_name,
             new.admin2_name, new.feature_code, new.population))`,
    [country],
  );
  const added = await client.query(
    `INSERT INTO places (geoname_id, name, label, ascii_name, country_code, admin1_name,
         admin2_name, feature_code, population, location)
       SELECT geoname_id, name, label, ascii_name, $1, admin1_name, admin2_name,
         feature_code, population, location FROM new_places
       ON CONFLICT (geoname_id) DO NOTHING`,
    [country],
  );
  return changes(added, updated, removed);
}

async function updateCodes(
  client: Client,
  country: string,
  kind: "postcodes" | "districts",
) {
  const table = kind === "postcodes" ? "postcodes" : "postcode_districts";
  // Only full postcodes keep the way people write them.
  const display = kind === "postcodes" ? "display_code, " : "";
  const removed = await client.query(
    `DELETE FROM ${table} live WHERE country_code = $1
       AND NOT EXISTS (SELECT 1 FROM new_${kind} new WHERE new.code = live.code)`,
    [country],
  );
  const updated = await client.query(
    `UPDATE ${table} live SET place_name = new.place_name, location = new.location
         ${display && ", display_code = new.display_code"}
       FROM new_${kind} new
       WHERE live.country_code = $1 AND live.code = new.code
         AND (live.place_name IS DISTINCT FROM new.place_name OR ${moved}
           ${display && "OR live.display_code <> new.display_code"})`,
    [country],
  );
  const added = await client.query(
    `INSERT INTO ${table} (country_code, code, ${display} place_name, location)
       SELECT $1, code, ${display} place_name, location FROM new_${kind}
       ON CONFLICT DO NOTHING`,
    [country],
  );
  return changes(added, updated, removed);
}

type Result = { rowCount: number | null };
const changes = (added: Result, updated: Result, removed: Result) => ({
  added: added.rowCount ?? 0,
  updated: updated.rowCount ?? 0,
  removed: removed.rowCount ?? 0,
});

type Cell = string | number | null;

async function copyRows(
  client: Client,
  target: string,
  rows: Iterable<Cell[]> | AsyncIterable<Cell[]>,
): Promise<void> {
  await pipeline(
    Readable.from(copyText(rows)),
    client.query(copyFrom(`COPY ${target} FROM STDIN`)),
  );
}

/** PostgreSQL's COPY text format, in chunks of about 64 KB. */
async function* copyText(rows: Iterable<Cell[]> | AsyncIterable<Cell[]>) {
  let chunk = "";
  for await (const row of rows) {
    chunk += row.map(copyCell).join("\t") + "\n";
    if (chunk.length > 65_536) {
      yield chunk;
      chunk = "";
    }
  }
  if (chunk) yield chunk;
}

const escapes: Record<string, string> = {
  "\\": "\\\\",
  "\t": "\\t",
  "\n": "\\n",
  "\r": "\\r",
};

function copyCell(cell: Cell): string {
  if (cell === null) return "\\N";
  return String(cell).replace(/[\\\t\n\r]/g, (c) => escapes[c]);
}
