import { sql } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { POST as languagesRoute } from "@/app/api/profile/languages/route";
import { POST as removeLanguageRoute } from "@/app/api/profile/languages/remove/route";
import { POST as subjectsRoute } from "@/app/api/profile/subjects/route";
import { POST as removeSubjectRoute } from "@/app/api/profile/subjects/remove/route";
import { db, pool } from "@/db";
import { profiles, profileSubjects, subjects, user } from "@/db/schema";
import { seed } from "@/db/seed";
import { getKnownLanguages, getTaughtSubjects } from "@/lib/profile/teaching";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const ids: Record<string, number> = {};
beforeAll(async () => {
  await seed(db);
  for (const { id, name } of await db.select().from(subjects)) ids[name] = id;
});
beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  const now = new Date();
  for (const id of ["ann", "bob"]) {
    await db
      .insert(user)
      .values({ id, name: "Sam", email: `${id}@example.com` });
    await db.insert(profiles).values({
      userId: id,
      preferredName: "Sam",
      town: "Didsbury",
      postcode: "M20 2RN",
      countryCode: "GB",
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
    });
  }
  signedIn.user = { id: "ann", role: "tutor" };
});
afterAll(() => pool.end());

type Route = (request: Request) => Promise<Response>;
const send = async (route: Route, body: unknown) => {
  const request = new Request("http://localhost:3000/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  return (await route(request)).status;
};

const maths = (changes = {}) => ({
  subjectId: ids.Maths,
  levels: ["ACADEMIC:3"],
  inPersonRate: "30",
  onlineRate: "",
  replaces: [],
  ...changes,
});
const rates = async (id = "ann") =>
  (await getTaughtSubjects(id)).map(({ name, levels }) => [
    name,
    ...levels.map((l) => [l.key, l.inPersonPence, l.onlinePence]),
  ]);
const french = {
  languageId: 11,
  isNative: true,
  spokenLevelId: 6,
  writtenLevelId: 4,
};

it("is only for tutors who are signed in", async () => {
  const requests: [Route, unknown][] = [
    [subjectsRoute, maths()],
    [removeSubjectRoute, { subjectId: ids.Maths, levels: ["ACADEMIC:3"] }],
    [languagesRoute, french],
    [removeLanguageRoute, { languageId: 11 }],
  ];
  for (const [route, body] of requests) {
    signedIn.user = null;
    expect(await send(route, body)).toBe(401);
    for (const role of ["parent", "student", "admin"]) {
      signedIn.user = { id: "ann", role };
      expect(await send(route, body)).toBe(403);
    }
  }
  expect(await rates()).toEqual([]);
});

describe("subjects", () => {
  it("adds levels in order, for that tutor alone", async () => {
    expect(
      await send(
        subjectsRoute,
        maths({ levels: ["ACADEMIC:4", "ACADEMIC:3"], onlineRate: "25.5" }),
      ),
    ).toBe(200);
    expect(await rates()).toEqual([
      ["Maths", ["ACADEMIC:3", 3000, 2550], ["ACADEMIC:4", 3000, 2550]],
    ]);
    expect(await rates("bob")).toEqual([]);
  });

  it("keeps different rates for different levels, and sorts by subject", async () => {
    await send(subjectsRoute, maths());
    await send(
      subjectsRoute,
      maths({ levels: ["ACADEMIC:6"], inPersonRate: "45" }),
    );
    await send(subjectsRoute, {
      ...maths(),
      subjectId: ids.Biology,
      levels: ["ACADEMIC:1"],
    });
    expect(await rates()).toEqual([
      ["Biology", ["ACADEMIC:1", 3000, null]],
      ["Maths", ["ACADEMIC:3", 3000, null], ["ACADEMIC:6", 4500, null]],
    ]);
  });

  it("changes the rate of a level added twice", async () => {
    await send(subjectsRoute, maths());
    await send(subjectsRoute, maths({ inPersonRate: "0", onlineRate: "20" }));
    expect(await rates()).toEqual([["Maths", ["ACADEMIC:3", null, 2000]]]);
  });

  it("removes levels unticked while editing, and no others", async () => {
    await send(subjectsRoute, maths({ levels: ["ACADEMIC:3", "ACADEMIC:4"] }));
    await send(
      subjectsRoute,
      maths({ levels: ["ACADEMIC:6"], inPersonRate: "45" }),
    );
    await send(
      subjectsRoute,
      maths({
        levels: ["ACADEMIC:4"],
        inPersonRate: "35",
        replaces: ["ACADEMIC:3", "ACADEMIC:4"],
      }),
    );
    expect(await rates()).toEqual([
      ["Maths", ["ACADEMIC:4", 3500, null], ["ACADEMIC:6", 4500, null]],
    ]);
  });

  it("deletes only what was asked, and only from your own profile", async () => {
    signedIn.user = { id: "bob", role: "tutor" };
    await send(subjectsRoute, maths());
    signedIn.user = { id: "ann", role: "tutor" };
    await send(subjectsRoute, maths({ levels: ["ACADEMIC:3", "ACADEMIC:4"] }));
    const removed = { subjectId: ids.Maths, levels: ["ACADEMIC:3"] };
    expect(await send(removeSubjectRoute, removed)).toBe(200);
    expect(await rates()).toEqual([["Maths", ["ACADEMIC:4", 3000, null]]]);
    expect(await rates("bob")).toHaveLength(1);
  });

  it("refuses levels and subjects we do not offer", async () => {
    for (const changes of [
      { levels: ["BEG_INT_ADV:1"] },
      { levels: ["ACADEMIC:3", "ACADEMIC:99"] },
      { subjectId: 99999 },
    ]) {
      expect(await send(subjectsRoute, maths(changes))).toBe(422);
    }
    expect(await db.$count(profileSubjects)).toBe(0);
  });

  it.each([
    { inPersonRate: "", onlineRate: "" },
    { inPersonRate: "0", onlineRate: "0.00" },
    { inPersonRate: "-5" },
    { inPersonRate: "30abc" },
    { inPersonRate: "30.555" },
    { inPersonRate: "1000" },
    { levels: [] },
    { subjectId: 0 },
    { userId: "bob" },
  ])("refuses %j", async (changes) => {
    expect(await send(subjectsRoute, maths(changes))).toBe(400);
  });
});

describe("languages", () => {
  it("adds, changes and deletes", async () => {
    expect(await send(languagesRoute, french)).toBe(200);
    expect(await send(languagesRoute, { ...french, languageId: 2 })).toBe(200);
    expect(await getKnownLanguages("ann")).toMatchObject([
      { name: "Arabic" },
      {
        name: "French",
        isNative: true,
        spokenLevel: "Master",
        writtenLevel: "Advanced",
      },
    ]);
    expect(await getKnownLanguages("bob")).toEqual([]);

    await send(languagesRoute, {
      ...french,
      isNative: false,
      spokenLevelId: 1,
    });
    await send(removeLanguageRoute, { languageId: 2 });
    expect(await getKnownLanguages("ann")).toMatchObject([
      { name: "French", isNative: false, spokenLevel: "Beginner" },
    ]);
  });

  it("refuses anything not in our lists", async () => {
    expect(await send(languagesRoute, { ...french, languageId: 999 })).toBe(
      422,
    );
    expect(await send(languagesRoute, { ...french, writtenLevelId: 7 })).toBe(
      422,
    );
    expect(await send(languagesRoute, { ...french, languageId: 0 })).toBe(400);
  });
});
