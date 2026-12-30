import { sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as placesRoute } from "@/app/api/places/route";
import { POST as signUpPlacesRoute } from "@/app/api/sign-up/places/route";
import { db, pool } from "@/db";
import type { Point } from "@/db/geography";
import { places, postcodeDistricts, postcodes } from "@/db/schema";
import { findNearbyPlaces, findPostcode } from "@/lib/geography/nearby";

const signedIn = vi.hoisted(() => ({ user: null as { id: string } | null }));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const at = (latitude: number, longitude = -2): Point => ({
  latitude,
  longitude,
});

const addPostcodes = (list: Record<string, Point>) =>
  db.insert(postcodes).values(
    Object.entries(list).map(([displayCode, location]) => ({
      countryCode: "GB",
      code: displayCode.replace(" ", ""),
      displayCode,
      placeName: "Test",
      location,
    })),
  );

const addDistricts = (list: Record<string, Point>) =>
  db.insert(postcodeDistricts).values(
    Object.entries(list).map(([code, location]) => ({
      countryCode: "GB",
      code,
      placeName: "Test",
      location,
    })),
  );

const addPlace = (geonameId: number, location: Point, active = true) =>
  db.insert(places).values({
    geonameId,
    name: `Town ${geonameId}`,
    label: `Town ${geonameId}`,
    asciiName: `Town ${geonameId}`,
    countryCode: "GB",
    admin2Name: "Testshire",
    featureCode: "PPL",
    population: 0,
    location,
    active,
  });

beforeEach(async () => {
  signedIn.user = null;
  await db.execute(
    sql`TRUNCATE places, postcodes, postcode_districts, request_limits CASCADE`,
  );
});
afterAll(() => pool.end());

describe("finding a postcode", () => {
  beforeEach(async () => {
    await addPostcodes({
      "M20 2RN": at(53.1),
      "M20 2RP": at(53.3),
      "M20 2AA": at(53.8),
      "M20 3AA": at(59),
      "M2 1AA": at(54),
      "M21 0AA": at(58),
    });
    await addDistricts({
      M2: at(54.5),
      M20: at(53.5),
      M21: at(58.5),
      SW1A: at(51.1),
      SW1E: at(51.3),
      SW10: at(57),
      SW11: at(57),
    });
  });

  it.each([
    ["M20 2RN", "M20 2RN", 53.1, false],
    ["m202rn", "M20 2RN", 53.1, false],
    // Not in the list, so its district is used.
    ["M20 9ZZ", "M20", 53.5, true],
    ["M20", "M20", 53.5, false],
    ["M20 2", "M20 2", 53.4, false],
    ["M20 2R", "M20 2R", 53.2, false],
    // Without a space, this is M20 2 and not M2 02.
    ["M202", "M20 2", 53.4, false],
    ["M20 9", "M20", 53.5, true],
    // The district M2, not everything that starts with M2.
    ["M2", "M2", 54.5, false],
    ["M21", "M21", 58.5, false],
    ["M2 1", "M2 1", 54, false],
    // The average of SW1A and SW1E, without SW10 or SW11.
    ["SW1", "SW1", 51.2, false],
  ])("%s is found as %s", async (input, matched, latitude, approximate) => {
    const result = await findPostcode(input);
    expect(result).toMatchObject({ status: "found", matched, approximate });
    if (result.status !== "found") return;
    expect(result.location.latitude).toBeCloseTo(latitude, 6);
    expect(result.location.longitude).toBeCloseTo(-2, 6);
  });

  it.each([
    ["M", "too-short"],
    ["12345", "invalid"],
    ["", "invalid"],
    ["ZZ9 9ZZ", "not-found"],
    ["ZZ9", "not-found"],
  ])("%j is %s", async (input, status) => {
    expect(await findPostcode(input)).toEqual({ status });
  });
});

describe("nearby places", () => {
  const centre = at(53);

  it("includes places up to 15 miles away, closest first", async () => {
    // PostGIS itself places each town at an exact distance.
    const metres = [24_139, 24_141, 1609.344, 8046.72];
    for (const [i, distance] of metres.entries()) {
      await addPlace(i + 1, centre);
      await db.execute(sql`UPDATE places SET location =
        ST_Project(location, ${distance}::float, radians(90)) WHERE geoname_id = ${i + 1}`);
    }
    expect(await findNearbyPlaces(centre)).toEqual([
      { geonameId: 3, label: "Town 3", county: "Testshire", miles: 1 },
      { geonameId: 4, label: "Town 4", county: "Testshire", miles: 5 },
      { geonameId: 1, label: "Town 1", county: "Testshire", miles: 15 },
    ]);
  });

  it("hides places that are no longer active", async () => {
    await addPlace(1, centre, false);
    expect(await findNearbyPlaces(centre)).toEqual([]);
  });

  it("returns the 50 closest at most", async () => {
    for (let i = 60; i > 0; i--) await addPlace(i, at(53 + i / 1000));
    const found = await findNearbyPlaces(centre);
    expect(found.map((place) => place.geonameId)).toEqual(
      Array.from({ length: 50 }, (_, i) => i + 1),
    );
  });
});

describe("the search endpoint", () => {
  const search = (body: unknown) =>
    placesRoute(
      new Request("http://localhost:3000/api/places", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    );

  it("refuses signed-out visitors", async () => {
    expect((await search({ postcode: "M20" })).status).toBe(401);
  });

  it("answers signed-in people, without giving away the position", async () => {
    signedIn.user = { id: "one" };
    await addDistricts({ M20: at(53) });
    await addPlace(1, at(53));
    const response = await search({ postcode: "M20" });
    expect(await response.json()).toEqual({
      status: "found",
      matched: "M20",
      approximate: false,
      places: [
        { geonameId: 1, label: "Town 1", county: "Testshire", miles: 0 },
      ],
    });
  });

  it("refuses requests it does not understand", async () => {
    signedIn.user = { id: "one" };
    expect((await search({ postcode: 20 })).status).toBe(400);
    expect((await search({ postcode: "M".repeat(30) })).status).toBe(400);
  });

  it("allows each person 30 searches a minute", async () => {
    signedIn.user = { id: "one" };
    for (let i = 0; i < 30; i++) {
      expect((await search({ postcode: "M" })).status).toBe(200);
    }
    expect((await search({ postcode: "M" })).status).toBe(429);
    signedIn.user = { id: "two" };
    expect((await search({ postcode: "M" })).status).toBe(200);
  });

  it("limits the sign-up lookup by address", async () => {
    const lookUp = (address: string) =>
      signUpPlacesRoute(
        new Request("http://localhost:3000/api/sign-up/places", {
          method: "POST",
          headers: { "content-type": "application/json", "x-real-ip": address },
          body: JSON.stringify({ postcode: "M" }),
        }),
      );
    for (let i = 0; i < 30; i++) await lookUp("10.0.0.1");
    expect((await lookUp("10.0.0.1")).status).toBe(429);
    expect((await lookUp("10.0.0.2")).status).toBe(200);
  });
});
