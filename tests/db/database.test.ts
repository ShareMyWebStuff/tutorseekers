import { count, sql } from "drizzle-orm";
import { afterAll, expect, it } from "vitest";
import { db, pool } from "@/db";
import { places, subjectLevels, subjects } from "@/db/schema";
import { seed } from "@/db/seed";

afterAll(() => pool.end());

it("seeds a fresh database, and a second run changes nothing", async () => {
  expect(await seed(db)).toBe(424);
  expect(await seed(db)).toBe(0);
  const [{ n }] = await db.select({ n: count() }).from(subjects);
  expect(n).toBe(384);
});

it("repairs an edited row without deleting extra ones", async () => {
  await db
    .update(subjects)
    .set({ name: "Wrong" })
    .where(sql`id = 1`);
  await db.insert(subjects).values({ id: 9999, name: "Added by hand" });
  expect(await seed(db)).toBe(1);
  const [{ n }] = await db.select({ n: count() }).from(subjects);
  expect(n).toBe(385);
  const [{ levels }] = await db.select({ levels: count() }).from(subjectLevels);
  expect(levels).toBe(40);
});

it("stores points and measures distances in metres", async () => {
  const location = { latitude: 53.4168, longitude: -2.2305 };
  await db.insert(places).values({
    geonameId: 1,
    name: "Didsbury",
    label: "Didsbury",
    asciiName: "Didsbury",
    countryCode: "GB",
    featureCode: "PPL",
    location,
  });
  const [row] = await db
    .select({
      location: places.location,
      metres: sql<number>`ST_Distance(${places.location}, 'SRID=4326;POINT(-2.2305 53.4268)'::geography)`,
    })
    .from(places)
    .where(sql`geoname_id = 1`);
  expect(row.location).toEqual(location);
  expect(row.metres).toBeCloseTo(1113, -1);
});
