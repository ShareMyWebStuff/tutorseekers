import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { open, type Entry, type ZipFile } from "yauzl";

/** Streams the lines of a GeoNames file, unzipping it if needed. */
export async function* readLines(path: string): AsyncGenerator<string> {
  const stream = path.endsWith(".zip")
    ? await openZippedText(path)
    : createReadStream(path);
  // readline does not pass on stream errors, so a damaged file could otherwise
  // look like a short one.
  let failure: Error | undefined;
  stream.on("error", (error: Error) => {
    failure = error;
    lines.close();
  });
  const lines = createInterface({ input: stream, crlfDelay: Infinity });
  for await (const line of lines) if (line !== "") yield line;
  if (failure) throw failure;
}

function openZippedText(path: string): Promise<Readable> {
  return new Promise((resolve, reject) => {
    open(path, { lazyEntries: true }, (error, zip) => {
      if (error) return reject(error);
      zip.on("error", reject);
      zip.on("end", () => reject(new Error(`${path} holds no data file`)));
      zip.on("entry", (entry: Entry) => {
        // The country files come with a readme.
        if (
          /readme/i.test(entry.fileName) ||
          !/\.(txt|csv)$/i.test(entry.fileName)
        ) {
          zip.readEntry();
        } else openEntry(zip, entry, resolve, reject);
      });
      zip.readEntry();
    });
  });
}

function openEntry(
  zip: ZipFile,
  entry: Entry,
  resolve: (stream: Readable) => void,
  reject: (error: Error) => void,
) {
  zip.openReadStream(entry, (error, stream) => {
    if (error) reject(error);
    else resolve(stream);
  });
}

/** Turns the text into a position, or null if it is not a real one. */
export function parsePosition(
  latitudeText: string | undefined,
  longitudeText: string | undefined,
): { latitude: number; longitude: number } | null {
  if (!latitudeText?.trim() || !longitudeText?.trim()) return null;
  const latitude = Number(latitudeText);
  const longitude = Number(longitudeText);
  const valid =
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180 &&
    !(latitude === 0 && longitude === 0);
  return valid ? { latitude, longitude } : null;
}
