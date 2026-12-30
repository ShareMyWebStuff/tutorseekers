import { customType } from "drizzle-orm/pg-core";

export type Point = { latitude: number; longitude: number };

/** PostGIS geography(Point, 4326): distances are in metres. */
export const geographyPoint = customType<{ data: Point; driverData: string }>({
  dataType: () => "geography(Point, 4326)",
  toDriver: ({ latitude, longitude }) =>
    `SRID=4326;POINT(${longitude} ${latitude})`,
  fromDriver: parsePoint,
});

/** Reads the hex EWKB that PostGIS returns for a point. */
export function parsePoint(hex: string): Point {
  const bytes = Buffer.from(hex, "hex");
  const little = bytes.readUInt8(0) === 1;
  const type = little ? bytes.readUInt32LE(1) : bytes.readUInt32BE(1);
  const offset = type & 0x20000000 ? 9 : 5; // skip the SRID if there is one
  const read = (at: number) =>
    little ? bytes.readDoubleLE(at) : bytes.readDoubleBE(at);
  return { longitude: read(offset), latitude: read(offset + 8) };
}
