import { count, sql } from "drizzle-orm";
import { afterAll, expect, it } from "vitest";
import { db, pool } from "@/db";
import { places, subjectLevels, subjects } from "@/db/schema";
import { seed } from "@/db/seed";
import { subjectCatalogue } from "@/db/subjects";

afterAll(() => pool.end());

it("seeds a fresh database, and a second run changes nothing", async () => {
  // Other tests may have filled the lists already.
  await db.execute(
    sql`TRUNCATE subjects, subject_levels, languages, language_levels CASCADE`,
  );
  expect(await seed(db)).toBe(914);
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

it("lists the levels each subject is taught at", async () => {
  const { subjects: all, levelGroups } = await subjectCatalogue();
  const levels = (name: string) => {
    const codes = all.find((subject) => subject.name === name)?.groupCodes;
    return levelGroups
      .filter(({ code }) => codes?.includes(code))
      .map((group) => [group.name, group.levels.map((level) => level.name)]);
  };
  expect(levels("Maths")).toEqual([
    [
      "Academic",
      [
        "Primary (Key stage 1 & 2)",
        "Secondary (Key stage 3)",
        "GCSE/Nats 3-5",
        "A-Level/Highers",
        "IB",
        "Degree+",
      ],
    ],
  ]);
  expect(levels("Violin").map(([group]) => group)).toEqual([
    "Level",
    "Musical Grades",
  ]);
  const seeded = all.filter(({ id }) => id !== 9999);
  expect(seeded.every(({ groupCodes }) => groupCodes.length > 0)).toBe(true);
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
