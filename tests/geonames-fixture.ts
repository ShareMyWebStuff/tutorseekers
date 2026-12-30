import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { GeoFiles } from "@/lib/geonames/import";

/** Builds small files in the GeoNames layout. All the data is made up. */

type Place = {
  id: number;
  name: string;
  at?: [latitude: number | string, longitude: number | string];
  code?: string;
  featureClass?: string;
  admin?: string[];
  population?: number;
  modified?: string;
};

export function placeLine(p: Place): string {
  const [latitude, longitude] = p.at ?? [52, -1];
  const admin = [0, 1, 2, 3].map((i) => p.admin?.[i] ?? "");
  return [
    p.id,
    p.name,
    p.name,
    "",
    latitude,
    longitude,
    p.featureClass ?? "P",
    p.code ?? "PPL",
    "GB",
    "",
    ...admin,
    p.population ?? 0,
    "",
    "",
    "Europe/London",
    p.modified ?? "2024-01-01",
  ].join("\t");
}

export const regionLine = (id: number, name: string, admin: string[]) =>
  placeLine({ id, name, featureClass: "A", code: `ADM${admin.length}`, admin });

export function postcodeLine(
  code: string,
  name: string,
  latitude: number | string,
  longitude: number | string,
): string {
  return [
    "GB",
    code,
    name,
    "England",
    "ENG",
    "",
    "",
    "",
    "",
    latitude,
    longitude,
    6,
  ].join("\t");
}

export const regions = [
  regionLine(1, "England", ["ENG"]),
  regionLine(2, "Wales", ["WLS"]),
  regionLine(3, "Essex", ["ENG", "E4"]),
  regionLine(4, "Shropshire", ["ENG", "N6"]),
  regionLine(5, "City of Newport", ["WLS", "Z6"]),
  regionLine(6, "Uttlesford", ["ENG", "E4", "22UQ"]),
  regionLine(7, "Braintree", ["ENG", "E4", "22UC"]),
];

export function writeFiles(content: {
  places: string[];
  postcodes?: string[];
  districts?: string[];
}): GeoFiles {
  const directory = mkdtempSync(join(tmpdir(), "geonames-test-"));
  const write = (name: string, lines: string[] = []) => {
    const path = join(directory, `${name}.txt`);
    writeFileSync(path, lines.join("\n") + "\n");
    return path;
  };
  return {
    places: write("places", content.places),
    postcodes: write("postcodes", content.postcodes),
    districts: write("districts", content.districts),
  };
}
