import { parsePosition } from "./read";
import type { Report } from "./report";

export type PostcodeRow = [
  code: string,
  displayCode: string,
  placeName: string | null,
  latitude: number,
  longitude: number,
];

/** Cleans a GeoNames postcode file one row at a time, so it is never held in memory. */
export async function* cleanPostcodes(
  lines: AsyncIterable<string>,
  countryCode: string,
  kind: "postcodes" | "districts",
  report: Report,
): AsyncGenerator<PostcodeRow> {
  for await (const line of lines) {
    const f = line.split("\t");
    const typed = (f[1] ?? "").trim().toUpperCase().replace(/\s+/g, " ");
    const code = typed.replaceAll(" ", "");
    // In the UK the last three characters always follow a space.
    const displayCode =
      countryCode === "GB" && kind === "postcodes"
        ? `${code.slice(0, -3)} ${code.slice(-3)}`
        : typed;
    if (f.length < 11 || !code || f[0] !== countryCode) {
      report.add(`incomplete rows skipped in ${kind}`, line.slice(0, 40));
      continue;
    }
    const position = parsePosition(f[9], f[10]);
    if (!position) {
      report.add(`${kind} skipped without a valid position`, displayCode);
      continue;
    }
    yield [
      code,
      displayCode,
      f[2].trim() || null,
      position.latitude,
      position.longitude,
    ];
  }
}
