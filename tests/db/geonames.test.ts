import { asc, eq, sql } from "drizzle-orm";
import { Client } from "pg";
import { afterAll, beforeAll, beforeEach, expect, it } from "vitest";
import { db, pool } from "@/db";
import {
  geoImports,
  places,
  postcodeDistricts,
  postcodes,
  profiles,
  user,
} from "@/db/schema";
import { importCountry } from "@/lib/geonames/import";
import {
  placeLine,
  postcodeLine,
  regions,
  writeFiles,
} from "../geonames-fixture";

const client = new Client({ connectionString: process.env.DATABASE_URL });
const none = { added: 0, updated: 0, removed: 0 };

const towns = Array.from({ length: 20 }, (_, i) =>
  placeLine({ id: 100 + i, name: `Town ${i}`, at: [52 + i / 10, -1] }),
);
const codes = Array.from({ length: 20 }, (_, i) =>
  postcodeLine(`M20 2${"ABCDEFGHJKLMNPQRSTUV"[i]}A`, "Didsbury", 53.4, -2.2),
);
const base = {
  places: [...regions, ...towns],
  postcodes: codes,
  districts: [postcodeLine("M20", "Didsbury", 53.4, -2.2)],
};

const load = (content: Partial<typeof base>, force = false) =>
  importCountry(client, "GB", async () => writeFiles({ ...base, ...content }), {
    force,
  });

beforeAll(() => client.connect());
afterAll(async () => {
  await client.end();
  await pool.end();
});
beforeEach(() =>
  db.execute(
    sql`TRUNCATE places, postcodes, postcode_districts, geo_imports, "user" CASCADE`,
  ),
);

it("loads everything, and a second run changes nothing", async () => {
  const first = await load({});
  expect(first.places).toEqual({ ...none, total: 20, added: 20 });
  expect(first.postcodes).toEqual({ ...none, total: 20, added: 20 });
  expect(first.districts).toEqual({ ...none, total: 1, added: 1 });

  const second = await load({});
  expect(second.places).toEqual({ ...none, total: 20 });
  expect(second.postcodes).toEqual({ ...none, total: 20 });
  expect(second.districts).toEqual({ ...none, total: 1 });
});

it("stores repeated codes once, at their average position", async () => {
  await load({
    postcodes: [
      postcodeLine("M20 2RN", "Didsbury", 53.1, -2.1),
      postcodeLine("m202rn", "Didsbury", 53.3, -2.3),
      postcodeLine("M20 2RN", "Withington", 53.2, -2.2),
    ],
  });
  const rows = await db.select().from(postcodes);
  expect(rows).toEqual([
    {
      countryCode: "GB",
      code: "M202RN",
      displayCode: "M20 2RN",
      placeName: "Didsbury",
      location: { latitude: 53.2, longitude: -2.2 },
    },
  ]);
});

it("updates, removes and deactivates", async () => {
  await load({});
  const summary = await load({
    places: [
      ...regions,
      ...towns.slice(2),
      placeLine({ id: 101, name: "Renamed", at: [52.1, -1] }),
    ],
    postcodes: [...codes.slice(1), postcodeLine("M20 9ZZ", "New", 53, -2)],
    districts: [postcodeLine("M20", "Didsbury", 53.5, -2.2)],
  });
  expect(summary.places).toEqual({
    total: 19,
    added: 0,
    updated: 1,
    removed: 1,
  });
  expect(summary.postcodes).toEqual({
    total: 20,
    added: 1,
    updated: 0,
    removed: 1,
  });
  expect(summary.districts).toEqual({ ...none, total: 1, updated: 1 });

  const [gone] = await db
    .select()
    .from(places)
    .where(eq(places.geonameId, 100));
  expect(gone.active).toBe(false);

  // A place that comes back keeps its number.
  expect((await load({})).places).toEqual({
    total: 20,
    added: 0,
    updated: 2,
    removed: 0,
  });
});

it("keeps a user's place through a reload that drops it", async () => {
  await load({});
  await db
    .insert(user)
    .values({ id: "u1", name: "Sam", email: "sam@example.com" });
  const now = new Date();
  await db.insert(profiles).values({
    userId: "u1",
    preferredName: "Sam",
    town: "Town 0",
    postcode: "M20 2AA",
    countryCode: "GB",
    placeId: 100,
    safeguardingConfirmedAt: now,
    over18ConfirmedAt: now,
    onlyAccountConfirmedAt: now,
    termsConfirmedAt: now,
  });
  await load({ places: [...regions, ...towns.slice(1)] });
  const [row] = await db
    .select({
      placeId: profiles.placeId,
      name: places.name,
      active: places.active,
    })
    .from(profiles)
    .innerJoin(places, eq(places.geonameId, profiles.placeId));
  expect(row).toEqual({ placeId: 100, name: "Town 0", active: false });
});

it.each([
  ["places", { places: [...regions, ...towns.slice(3)] }],
  ["postcodes", { postcodes: codes.slice(3) }],
  ["districts", { districts: [] }],
])("stops when %s fall by over 10%%, unless forced", async (kind, content) => {
  await load({});
  await expect(load(content)).rejects.toThrow(kind);
  expect(await db.$count(places, eq(places.active, true))).toBe(20);
  expect(await db.$count(postcodes)).toBe(20);
  expect(await db.$count(postcodeDistricts)).toBe(1);

  await expect(load(content, true)).resolves.toBeDefined();
  const history = await db
    .select()
    .from(geoImports)
    .orderBy(asc(geoImports.id));
  expect(history.map((row) => row.status)).toEqual([
    "succeeded",
    "failed",
    "succeeded",
  ]);
  expect(history[1].error).toContain("over 10% fewer");
});

it("allows a fall of exactly 10%", async () => {
  await load({});
  await expect(load({ postcodes: codes.slice(2) })).resolves.toBeDefined();
});

it("refuses to start while another import is running", async () => {
  const other = new Client({ connectionString: process.env.DATABASE_URL });
  await other.connect();
  await other.query("SELECT pg_advisory_lock(hashtext('geonames-import'))");
  await expect(load({})).rejects.toThrow("already running");
  await other.end();
  expect(await db.$count(geoImports)).toBe(0);
});

it("changes nothing when a file is damaged", async () => {
  await load({});
  await expect(
    importCountry(client, "GB", async () => ({ places: "/no/such/file.zip" })),
  ).rejects.toThrow();
  expect(await db.$count(places, eq(places.active, true))).toBe(20);
});
