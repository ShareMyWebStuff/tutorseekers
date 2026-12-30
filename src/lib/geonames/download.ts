import { createWriteStream, existsSync } from "node:fs";
import { join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream } from "node:stream/web";
import type { GeoFiles } from "./import";

const SITE = "https://download.geonames.org/export";

/**
 * Countries where {CC}.zip only has districts and the full postcodes are in a
 * second file. Elsewhere {CC}.zip already holds the postcodes.
 */
const FULL_POSTCODES: Record<string, string> = {
  CA: "CA_full.csv.zip",
  GB: "GB_full.csv.zip",
  NL: "NL_full.csv.zip",
};

type Fetch = (url: string, name: string) => Promise<string | undefined>;

async function collect(country: string, get: Fetch): Promise<GeoFiles> {
  const places = await get(
    `${SITE}/dump/${country}.zip`,
    `places-${country}.zip`,
  );
  if (!places) throw new Error(`GeoNames has no places file for ${country}`);
  const short = await get(
    `${SITE}/zip/${country}.zip`,
    `postcodes-${country}.zip`,
  );
  const full = FULL_POSTCODES[country];
  if (!full) return { places, postcodes: short };

  const postcodes = await get(`${SITE}/zip/${full}`, full);
  if (!short || !postcodes)
    throw new Error(`A postcode file for ${country} is missing`);
  return { places, postcodes, districts: short };
}

export function downloadFiles(
  country: string,
  directory: string,
): Promise<GeoFiles> {
  return collect(country, async (url, name) => {
    console.log(`Downloading ${url}`);
    const response = await fetch(url, {
      signal: AbortSignal.timeout(15 * 60_000),
    });
    if (response.status === 404) return undefined;
    if (!response.ok || !response.body) {
      throw new Error(`${url} answered ${response.status}`);
    }
    const path = join(directory, name);
    await pipeline(
      Readable.fromWeb(response.body as ReadableStream),
      createWriteStream(path),
    );
    return path;
  });
}

/** Uses files you have already downloaded, saved under the names we expect. */
export function localFiles(
  country: string,
  directory: string,
): Promise<GeoFiles> {
  return collect(country, async (_, name) => {
    const path = join(directory, name);
    return existsSync(path) ? path : undefined;
  });
}
