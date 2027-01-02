import { randomUUID } from "node:crypto";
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
import { POST as favouritesRoute } from "@/app/api/favourites/route";
import { db, pool } from "@/db";
import {
  dbsCertificates,
  favourites,
  profileMedia,
  profiles,
  profileSubjects,
  profileVisits,
  user,
} from "@/db/schema";
import { seed } from "@/db/seed";
import { addDays, ukToday } from "@/lib/availability";
import {
  findFavourites,
  getSavedBy,
  getSavedTutors,
  setFavourite,
} from "@/lib/profile/favourites";
import { getVisits, recordVisit } from "@/lib/profile/visits";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

type Role = "tutor" | "parent" | "student" | "admin";
const tutor = { id: "tutor", role: "tutor" } as const;
const parent = { id: "parent", role: "parent" } as const;
const admin = { id: "admin", role: "admin" } as const;

async function addPerson(id: string, role: Role) {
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
    town: "Didsbury",
    county: "Secretshire",
    postcode: "M20 2RN",
    countryCode: "GB",
    safeguardingConfirmedAt: now,
    over18ConfirmedAt: now,
    onlyAccountConfirmedAt: now,
    termsConfirmedAt: now,
  });
}

beforeAll(() => seed(db));
beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  await addPerson("tutor", "tutor");
  await addPerson("rival", "tutor");
  await addPerson("parent", "parent");
  await addPerson("student", "student");
  await addPerson("admin", "admin");
});
afterAll(() => pool.end());

const ban = (id: string) =>
  db.update(user).set({ banned: true }).where(eq(user.id, id));
const names = (list: { items: { person: { id: string } }[] }) =>
  list.items.map(({ person }) => person.id);

describe("visits", () => {
  const visitedDaysAgo = (visitorId: string, tutorId: string, days: number) =>
    db.insert(profileVisits).values({
      visitorId,
      tutorId,
      visitedAt: new Date(Date.now() - days * 86_400_000),
    });

  it("keeps one row for each visitor, with the latest time", async () => {
    await visitedDaysAgo("parent", "tutor", 3);
    await recordVisit(parent, tutor);
    const rows = await db.select().from(profileVisits);
    expect(rows).toHaveLength(1);
    expect(Date.now() - rows[0].visitedAt.getTime()).toBeLessThan(60_000);
  });

  it("ignores visitors who are signed out, families' pages and your own", async () => {
    await recordVisit(null, tutor);
    await recordVisit(tutor, tutor);
    await recordVisit(tutor, parent);
    expect(await db.$count(profileVisits)).toBe(0);
  });

  it("shows a tutor who looked, but never an admin or a banned person", async () => {
    await visitedDaysAgo("parent", "tutor", 1);
    await visitedDaysAgo("rival", "tutor", 2);
    await visitedDaysAgo("student", "tutor", 10);
    await visitedDaysAgo("admin", "tutor", 1);
    const visits = await getVisits(tutor, {});
    expect(visits.view).toBe("viewed-you");
    expect(names(visits)).toEqual(["parent", "rival", "student"]);
    expect(visits.counts).toEqual({ viewedYou: 3, visited: 0, thisWeek: 2 });
    expect(JSON.stringify(visits)).not.toMatch(/secret|M20|@/i);

    await ban("parent");
    expect((await getVisits(tutor, {})).counts).toMatchObject({
      viewedYou: 2,
      thisWeek: 1,
    });
  });

  it("forgets visits after 30 days", async () => {
    await visitedDaysAgo("parent", "tutor", 31);
    await visitedDaysAgo("student", "tutor", 29);
    expect(names(await getVisits(tutor, {}))).toEqual(["student"]);
    expect((await getVisits(parent, {})).total).toBe(0);
  });

  it("never tells families who looked at whom", async () => {
    await visitedDaysAgo("parent", "tutor", 1);
    const visits = await getVisits(parent, { view: "viewed-you" });
    expect(visits.view).toBe("visited");
    expect(names(visits)).toEqual(["tutor"]);
    expect(visits.counts).toEqual({ viewedYou: 0, visited: 1, thisWeek: 0 });
  });

  it("gives tutors a second list once they have looked at another tutor", async () => {
    await visitedDaysAgo("parent", "tutor", 1);
    expect((await getVisits(tutor, { view: "visited" })).view).toBe(
      "viewed-you",
    );
    await visitedDaysAgo("tutor", "rival", 1);
    const visits = await getVisits(tutor, { view: "visited" });
    expect(visits.view).toBe("visited");
    expect(names(visits)).toEqual(["rival"]);
  });
});

describe("favourites", () => {
  const send = async (body: unknown) => {
    const request = new Request("http://localhost:3000/", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    return (await favouritesRoute(request)).status;
  };

  it("lets families and admins save tutors, and nobody else", async () => {
    const save = { tutorId: "tutor", isFavourite: true };
    signedIn.user = null;
    expect(await send(save)).toBe(401);
    signedIn.user = { id: "rival", role: "tutor" };
    expect(await send(save)).toBe(403);
    signedIn.user = parent;
    expect(await send({ tutorId: "tutor" })).toBe(400);
    expect(await send({ ...save, userId: "student" })).toBe(400);
    expect(await send(save)).toBe(200);
    // Twice makes no difference.
    expect(await send(save)).toBe(200);
    signedIn.user = admin;
    expect(await send(save)).toBe(200);
    expect(await db.$count(favourites)).toBe(2);
    expect(await findFavourites("parent", ["tutor", "rival"])).toEqual(
      new Set(["tutor"]),
    );
    signedIn.user = parent;
    expect(await send({ ...save, isFavourite: false })).toBe(200);
    expect(await findFavourites("parent", ["tutor"])).toEqual(new Set());
    expect(await db.$count(favourites)).toBe(1);
  });

  it("only saves tutors that people can see", async () => {
    signedIn.user = parent;
    await ban("rival");
    for (const tutorId of ["student", "admin", "nobody", "rival"]) {
      expect(await send({ tutorId, isFavourite: true })).toBe(409);
    }
    expect(await db.$count(favourites)).toBe(0);
  });

  it("shows a tutor the families who saved them, but not admins", async () => {
    for (const id of ["parent", "student", "admin"]) {
      await setFavourite(id, { tutorId: "tutor", isFavourite: true });
    }
    const saved = await getSavedBy("tutor", undefined);
    expect(saved.total).toBe(2);
    expect(names(saved).sort()).toEqual(["parent", "student"]);
    expect(JSON.stringify(saved)).not.toMatch(/secret|M20|@/i);
    await ban("student");
    expect(names(await getSavedBy("tutor", undefined))).toEqual(["parent"]);
  });

  it("sums up what each saved tutor offers", async () => {
    await setFavourite("parent", { tutorId: "tutor", isFavourite: true });
    await setFavourite("parent", { tutorId: "rival", isFavourite: true });
    const [{ id: subjectId }] = (
      await db.execute<{ id: number }>(
        sql`SELECT id FROM subjects WHERE name = 'Biology'`,
      )
    ).rows;
    await db.insert(profileSubjects).values(
      [
        { position: 4, inPersonPence: 4000, onlinePence: 3000 },
        { position: 3, inPersonPence: 3500, onlinePence: null },
      ].map((rates) => ({
        userId: "tutor",
        subjectId,
        groupCode: "ACADEMIC",
        ...rates,
      })),
    );
    const today = ukToday();
    await db.insert(dbsCertificates).values([
      {
        userId: "tutor",
        number: "001234567890",
        issuedOn: addDays(today, -30),
        approvedAt: new Date(),
      },
      // Out of date, so it does not count.
      {
        userId: "rival",
        number: "001234567891",
        issuedOn: addDays(today, -400),
        approvedAt: new Date(),
      },
    ]);
    const photoId = randomUUID();
    await db.insert(profileMedia).values([
      {
        id: photoId,
        userId: "tutor",
        kind: "photo",
        contentType: "image/jpeg",
        approvedAt: new Date(),
        isActive: true,
      },
      // Still waiting for an admin.
      {
        id: randomUUID(),
        userId: "rival",
        kind: "photo",
        contentType: "image/jpeg",
      },
    ]);
    const { items } = await getSavedTutors("parent", undefined);
    const find = (id: string) =>
      items.find(({ person }) => person.id === id)?.person;
    expect(find("tutor")).toMatchObject({
      teaching: {
        subjects: ["Biology"],
        levels: ["GCSE/Nats 3-5", "A-Level/Highers"],
        fromPence: 3000,
      },
      isDbsVerified: true,
      photoUrl: `/api/media/${photoId}`,
    });
    expect(find("rival")).toMatchObject({
      teaching: null,
      isDbsVerified: false,
      photoUrl: null,
    });
  });

  it("splits a long list into pages", async () => {
    for (let number = 1; number <= 12; number++) {
      const id = `tutor-${number}`;
      await addPerson(id, "tutor");
      await setFavourite("parent", { tutorId: id, isFavourite: true });
    }
    const first = await getSavedTutors("parent", undefined);
    expect(first).toMatchObject({ total: 12, page: 1, pages: 2 });
    expect(names(first)[0]).toBe("tutor-12");
    const second = await getSavedTutors("parent", "2");
    expect(names(second)).toEqual(["tutor-2", "tutor-1"]);
    for (const [wanted, page] of [
      ["99", 2],
      ["0", 1],
      ["-1", 1],
      ["x", 1],
      [["2"], 1],
    ] as const) {
      expect((await getSavedTutors("parent", wanted)).page).toBe(page);
    }
  });
});

it("goes when the account does", async () => {
  await recordVisit(parent, tutor);
  await setFavourite("parent", { tutorId: "tutor", isFavourite: true });
  await db.delete(user).where(eq(user.id, "tutor"));
  expect(await db.$count(profileVisits)).toBe(0);
  expect(await db.$count(favourites)).toBe(0);
});
