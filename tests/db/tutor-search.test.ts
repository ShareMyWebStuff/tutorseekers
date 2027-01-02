import { eq, sql } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { db, pool } from "@/db";
import type { Point } from "@/db/geography";
import {
  places,
  postcodes,
  profiles,
  profileSubjects,
  subjects,
  timeOff,
  tutorAvailability,
  user,
} from "@/db/schema";
import { seed } from "@/db/seed";
import { addDays, ukToday, weekdayOf } from "@/lib/availability";
import { anyTutor, type TutorSearch } from "@/lib/search/criteria";
import { searchTutors } from "@/lib/search/tutors";

vi.mock("@/lib/session", () => ({}));

const at = (latitude: number): Point => ({ latitude, longitude: -2 });
const NEAR = 1;
const FAR = 2;
const subjectIds = new Map<string, number>();

async function addTutor(
  id: string,
  {
    role = "tutor",
    subject = "Maths",
    level = 3,
    online = null as number | null,
    inPerson = null as number | null,
    ...profile
  }: Partial<typeof profiles.$inferInsert> & {
    role?: string;
    subject?: string;
    level?: number;
    online?: number | null;
    inPerson?: number | null;
  } = {},
) {
  const now = new Date();
  await db.insert(user).values({
    id,
    name: "Sam Secretname",
    email: `${id}@example.com`,
    emailVerified: true,
    role,
  });
  await db.insert(profiles).values({
    userId: id,
    preferredName: id,
    lastName: "Secretname",
    town: "Neartown",
    county: "Secretshire",
    postcode: "M20 2RN",
    countryCode: "GB",
    placeId: NEAR,
    safeguardingConfirmedAt: now,
    over18ConfirmedAt: now,
    onlyAccountConfirmedAt: now,
    termsConfirmedAt: now,
    ...profile,
  });
  if (online !== null || inPerson !== null) {
    await teach(id, { subject, level, online, inPerson });
  }
}

const teach = (
  userId: string,
  {
    subject = "Maths",
    level = 3,
    online = null as number | null,
    inPerson = null as number | null,
  },
) =>
  db.insert(profileSubjects).values({
    userId,
    subjectId: subjectIds.get(subject)!,
    groupCode: "ACADEMIC",
    position: level,
    onlinePence: online,
    inPersonPence: inPerson,
  });

const search = (wanted: Partial<TutorSearch> = {}) =>
  searchTutors({ ...anyTutor, ...wanted });
const found = async (wanted: Partial<TutorSearch> = {}) =>
  (await search(wanted)).items.map(({ id }) => id).sort();
const inOrder = async (wanted: Partial<TutorSearch>) =>
  (await search(wanted)).items.map(({ id }) => id);

beforeAll(async () => {
  await seed(db);
  await db.execute(sql`TRUNCATE places, postcodes, postcode_districts CASCADE`);
  for (const { id, name } of await db.select().from(subjects)) {
    subjectIds.set(name, id);
  }
  const town = (
    geonameId: number,
    name: string,
    location: Point,
    population = 0,
  ) => ({
    geonameId,
    name,
    label: name,
    asciiName: name,
    countryCode: "GB",
    featureCode: "PPL",
    population,
    location,
  });
  await db
    .insert(places)
    .values([
      town(NEAR, "Neartown", at(53)),
      town(FAR, "Fartown", at(56)),
      town(3, "Neartown Green", at(57), 9000),
    ]);
  await db.insert(postcodes).values({
    countryCode: "GB",
    code: "M202RN",
    displayCode: "M20 2RN",
    location: at(53.05),
  });
});
beforeEach(() => db.execute(sql`TRUNCATE "user" CASCADE`));
afterAll(() => pool.end());

describe("who is found", () => {
  it("is tutors who teach something and may be shown", async () => {
    await addTutor("ready", { online: 3000 });
    await addTutor("idle");
    await addTutor("parent", { role: "parent", online: 3000 });
    await addTutor("banned", { online: 3000 });
    await addTutor("unverified", { online: 3000 });
    await db.update(user).set({ banned: true }).where(eq(user.id, "banned"));
    await db
      .update(user)
      .set({ emailVerified: false })
      .where(eq(user.id, "unverified"));
    expect(await found()).toEqual(["ready"]);
  });

  it("never gives away private details", async () => {
    await addTutor("tutor", { online: 3000, location: at(53.1) });
    const { items } = await search({ location: "M20 2" });
    expect(items).toHaveLength(1);
    expect(JSON.stringify(items)).not.toMatch(/secret|M20|53\.1|@/i);
  });

  it("follows the subject and level, with the rates for those", async () => {
    await addTutor("both", { online: 2000, inPerson: 2500 });
    await teach("both", { level: 4, online: 4000 });
    await addTutor("physics", { subject: "Physics", online: 3000 });

    expect(await found({ subject: "maths" })).toEqual(["both"]);
    const { items, subject, levelName } = await search({
      subject: "maths",
      level: "ACADEMIC:4",
    });
    expect([subject?.name, levelName]).toEqual(["Maths", "A-Level/Highers"]);
    expect(items[0]).toMatchObject({
      inPersonFrom: null,
      onlineFrom: 4000,
      onlineTo: 4000,
    });
    expect(await found({ level: "ACADEMIC:3" })).toEqual(["both", "physics"]);
  });

  it("ignores a subject or level we do not have", async () => {
    await addTutor("tutor", { online: 3000 });
    const results = await search({ subject: "nonsense", level: "MUSIC:99" });
    expect(results.total).toBe(1);
    expect(results.search).toMatchObject({ subject: null, level: null });
  });

  it("follows gender, country and experience", async () => {
    await addTutor("ann", {
      online: 3000,
      gender: "Female",
      qualifiedTeacher: true,
      hasDegree: true,
    });
    await addTutor("bob", {
      online: 3000,
      gender: "Male",
      countryCode: "FR",
      qualifiedTeacher: true,
    });
    expect(await found({ gender: "female" })).toEqual(["ann"]);
    expect(await found({ gender: "male" })).toEqual(["bob"]);
    expect(await found({ base: "uk" })).toEqual(["ann"]);
    expect(await found({ base: "international" })).toEqual(["bob"]);
    expect(await found({ experience: ["teacher"] })).toEqual(["ann", "bob"]);
    expect(await found({ experience: ["teacher", "degree"] })).toEqual(["ann"]);
  });

  it("needs a rate inside the prices, not just either side of them", async () => {
    await addTutor("mixed", { inPerson: 2000 });
    await teach("mixed", { level: 4, inPerson: 10_000 });
    await addTutor("middle", { online: 5000 });
    await addTutor("dear", { inPerson: 20_000 });
    expect(await found({ minPrice: 40, maxPrice: 60 })).toEqual(["middle"]);
    expect(await found({ maxPrice: 20 })).toEqual(["mixed"]);
    // The highest price means that or more.
    expect(await found({ minPrice: 120 })).toEqual(["dear"]);
    expect(await found({ minPrice: 120, isOnline: true })).toEqual([]);
  });
});

describe("location", () => {
  beforeEach(async () => {
    await addTutor("near", { inPerson: 3000 });
    await addTutor("far", { inPerson: 3000, placeId: FAR });
    await addTutor("far-online", { online: 3000, placeId: FAR });
    await addTutor("nowhere-online", { online: 3000, placeId: null });
  });

  it("finds nearby tutors and anyone online, nearest first", async () => {
    for (const location of ["M20 2", "neartown"]) {
      expect(await inOrder({ location }), location).toEqual([
        "near",
        "far-online",
        "nowhere-online",
      ]);
    }
  });

  it("prefers the town with exactly that name, then the biggest", async () => {
    expect((await search({ location: "NEARTOWN" })).near?.label).toBe(
      "Neartown",
    );
    expect((await search({ location: "neart" })).near?.label).toBe(
      "Neartown Green",
    );
    expect((await search({ location: "ne%" })).near?.location).toBeNull();
  });

  it("measures from the tutor's town, never their postcode", async () => {
    await db
      .update(profiles)
      .set({ location: at(56) })
      .where(eq(profiles.userId, "near"));
    await db
      .update(profiles)
      .set({ location: at(53) })
      .where(eq(profiles.userId, "far"));
    const ids = await found({ location: "Neartown" });
    expect(ids).toContain("near");
    expect(ids).not.toContain("far");
  });

  it("only offers online tutors for an unknown place", async () => {
    const results = await search({ location: "Nowheresville" });
    expect(results.near?.location).toBeNull();
    expect(results.items.map(({ id }) => id).sort()).toEqual([
      "far-online",
      "nowhere-online",
    ]);
  });

  it("can leave out everyone who does not teach online", async () => {
    expect(await found({ isOnline: true })).toEqual([
      "far-online",
      "nowhere-online",
    ]);
  });
});

describe("availability", () => {
  const day = addDays(ukToday(), 3);
  const weekday = weekdayOf(day);

  beforeEach(async () => {
    await addTutor("free", { online: 3000 });
    await addTutor("silent", { online: 3000 });
    await db.insert(tutorAvailability).values({
      userId: "free",
      startDate: ukToday(),
      weekdays: [weekday],
      startTime: "12:00",
      endTime: "15:00",
      bookingMode: "direct",
    });
  });

  it("only matters once a day, time or date is chosen", async () => {
    expect(await found()).toEqual(["free", "silent"]);
    expect(await found({ starting: day })).toEqual(["free"]);
    expect(await found({ days: [weekday] })).toEqual(["free"]);
    expect(await found({ days: [(weekday + 1) % 7] })).toEqual([]);
    expect(await found({ times: ["12-4"] })).toEqual(["free"]);
    // It ends just as one begins, and begins just as the other ends.
    expect(await found({ times: ["before-12", "after-4"] })).toEqual([]);
  });

  it("leaves out tutors who are away", async () => {
    await db.insert(timeOff).values({
      userId: "free",
      startsAt: `${day} 00:00`,
      endsAt: `${day} 23:59`,
      note: "Flu",
    });
    expect(await found({ starting: day })).toEqual([]);
    expect(await found({ starting: addDays(day, 1) })).toEqual(["free"]);
  });
});

describe("order and pages", () => {
  it("sorts by price and by who was online last", async () => {
    const hoursAgo = (hours: number) =>
      new Date(Date.now() - hours * 3_600_000);
    await addTutor("cheap", { online: 1000, lastOnlineAt: hoursAgo(5) });
    await addTutor("dear", { inPerson: 9000, lastOnlineAt: hoursAgo(1) });
    await addTutor("middle", {
      online: 5000,
      inPerson: 6000,
      lastOnlineAt: hoursAgo(9),
    });
    expect(await inOrder({ sort: "price-low" })).toEqual([
      "cheap",
      "middle",
      "dear",
    ]);
    expect(await inOrder({ sort: "price-high" })).toEqual([
      "dear",
      "middle",
      "cheap",
    ]);
    expect(await inOrder({})).toEqual(["dear", "cheap", "middle"]);
  });

  it("shows 20 at a time, each tutor once, with or without a date", async () => {
    for (let number = 1; number <= 23; number++) {
      await addTutor(`tutor-${number}`, { online: 3000 });
      await db.insert(tutorAvailability).values({
        userId: `tutor-${number}`,
        startDate: ukToday(),
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        startTime: "09:00",
        endTime: "20:00",
        bookingMode: "direct",
      });
    }
    for (const starting of ["", addDays(ukToday(), 1)]) {
      const first = await search({ starting });
      const second = await search({ starting, page: 2 });
      expect(first).toMatchObject({ total: 23, pages: 2, page: 1 });
      expect([first.items.length, second.items.length]).toEqual([20, 3]);
      const ids = [...first.items, ...second.items].map(({ id }) => id);
      expect(new Set(ids).size).toBe(23);
      expect((await search({ starting, page: 99 })).search.page).toBe(2);
    }
  });
});
