import { sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { parsePoint, type Point } from "@/db/geography";
import { places, postcodeDistricts, postcodes } from "@/db/schema";
import { parsePostcode } from "./postcode";

/**
 * The one place postcodes are looked up, for the places search, sign-up and
 * future tutor searches. It only uses our own database.
 */

export const SEARCH_MILES = 15;
/** 15 miles in whole metres. */
const SEARCH_METRES = 24_140;
const METRES_PER_MILE = 1609.344;
const MAX_PLACES = 50;
const COUNTRY = "GB";

export type PostcodeResult =
  | {
      status: "found";
      /** What the position is for, such as "M20 2RN" or "M20". */
      matched: string;
      location: Point;
      /** True when we had to use a wider area than the one asked for. */
      approximate: boolean;
    }
  | { status: "too-short" | "invalid" | "not-found" };

export async function findPostcode(input: string): Promise<PostcodeResult> {
  const query = parsePostcode(input);
  if (query.kind === "too-short" || query.kind === "invalid") {
    return { status: query.kind };
  }

  if (query.kind === "district") {
    const location =
      (await exactDistrict(query.code)) ??
      // SW1 means SW1A, SW1E and so on, not SW10. Only if there are none of
      // those do we use districts that carry on with a number.
      (await averageDistrict(`${query.code}[A-Z]`)) ??
      (await averageDistrict(`${query.code}[0-9]`));
    return location
      ? { status: "found", matched: query.code, location, approximate: false }
      : { status: "not-found" };
  }

  const inward = query.code.slice(query.district.length);
  const location =
    query.kind === "full"
      ? await exactPostcode(query.code)
      : await averagePostcode(query.code, query.district);
  if (location) {
    const matched = `${query.district} ${inward}`;
    return { status: "found", matched, location, approximate: false };
  }

  const wider = await exactDistrict(query.district);
  return wider
    ? {
        status: "found",
        matched: query.district,
        location: wider,
        approximate: true,
      }
    : { status: "not-found" };
}

const exactPostcode = (code: string) =>
  position(sql`SELECT ${postcodes.location} AS location FROM ${postcodes}
    WHERE ${postcodes.countryCode} = ${COUNTRY} AND ${postcodes.code} = ${code}`);

const exactDistrict = (code: string) =>
  position(sql`SELECT ${postcodeDistricts.location} AS location FROM ${postcodeDistricts}
    WHERE ${postcodeDistricts.countryCode} = ${COUNTRY} AND ${postcodeDistricts.code} = ${code}`);

/** The length keeps "M2 1" from also matching postcodes in M21. */
const averagePostcode = (start: string, district: string) =>
  position(sql`SELECT ${average(sql`${postcodes.location}`)} AS location FROM ${postcodes}
    WHERE ${postcodes.countryCode} = ${COUNTRY} AND ${postcodes.code} LIKE ${`${start}%`}
      AND length(${postcodes.code}) = ${district.length + 3}`);

const averageDistrict = (pattern: string) =>
  position(sql`SELECT ${average(sql`${postcodeDistricts.location}`)} AS location FROM ${postcodeDistricts}
    WHERE ${postcodeDistricts.countryCode} = ${COUNTRY} AND ${postcodeDistricts.code} ~ ${`^${pattern}$`}`);

const average = (location: SQL) =>
  sql`ST_SetSRID(ST_MakePoint(avg(ST_X(${location}::geometry)), avg(ST_Y(${location}::geometry))), 4326)::geography`;

async function position(query: SQL): Promise<Point | null> {
  const { rows } = await db.execute<{ location: string | null }>(query);
  return rows[0]?.location ? parsePoint(rows[0].location) : null;
}

const toGeography = ({ longitude, latitude }: Point) =>
  sql`ST_SetSRID(ST_MakePoint(${longitude}, ${latitude}), 4326)::geography`;

const isNear = (location: Point) =>
  sql`ST_DWithin(${places.location}, ${toGeography(location)}, ${SEARCH_METRES})`;

export type NearbyPlace = {
  geonameId: number;
  label: string;
  county: string | null;
  miles: number;
};

/** Active towns and villages within 15 miles, closest first. */
export async function findNearbyPlaces(
  location: Point,
): Promise<NearbyPlace[]> {
  const distance = sql<number>`ST_Distance(${places.location}, ${toGeography(location)})`;
  const rows = await db
    .select({
      geonameId: places.geonameId,
      label: places.label,
      county: places.admin2Name,
      metres: distance,
    })
    .from(places)
    .where(sql`${places.active} AND ${isNear(location)}`)
    .orderBy(distance, places.label, places.geonameId)
    .limit(MAX_PLACES);
  return rows.map(({ metres, ...place }) => ({
    ...place,
    miles: Math.round((metres / METRES_PER_MILE) * 10) / 10,
  }));
}

/** Checks a chosen place is one we could have offered for this position. */
export async function findOfferedPlace(geonameId: number, location: Point) {
  const [place] = await db
    .select({ geonameId: places.geonameId, name: places.name })
    .from(places)
    .where(
      sql`${places.geonameId} = ${geonameId} AND ${places.active} AND ${isNear(location)}`,
    );
  return place ?? null;
}

export type PlacesResponse =
  | {
      status: "found";
      matched: string;
      approximate: boolean;
      places: NearbyPlace[];
    }
  | { status: "too-short" | "invalid" | "not-found" };

/** The whole search. The position itself is never sent to the browser. */
export async function searchPlaces(input: string): Promise<PlacesResponse> {
  const result = await findPostcode(input);
  if (result.status !== "found") return { status: result.status };
  const { status, matched, approximate, location } = result;
  return {
    status,
    matched,
    approximate,
    places: await findNearbyPlaces(location),
  };
}
