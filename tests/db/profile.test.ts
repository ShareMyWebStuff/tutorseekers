import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as aboutRoute } from "@/app/api/profile/about/route";
import { POST as overviewRoute } from "@/app/api/profile/overview/route";
import { POST as personalInfoRoute } from "@/app/api/profile/personal-info/route";
import { db, pool } from "@/db";
import {
  account,
  places,
  postcodes,
  profileAbout,
  profileAboutChanges,
  profiles,
  profileTitleChanges,
  user,
} from "@/db/schema";
import { getOwnProfile } from "@/lib/profile/read";
import type { Role } from "@/lib/roles";
import { getSignInMethods } from "@/lib/sign-in-methods";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const didsbury = { longitude: -2.2333, latitude: 53.4167 };
const place = (geonameId: number, name: string, location = didsbury) => ({
  geonameId,
  name,
  label: name,
  asciiName: name,
  countryCode: "GB",
  featureCode: "PPL",
  location,
});

beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user", places, postcodes CASCADE`);
  await db
    .insert(places)
    .values([
      place(10, "Didsbury"),
      place(11, "Withington"),
      place(13, "Far Away", { longitude: -4, latitude: 57 }),
    ]);
  await db.insert(postcodes).values(
    ["M20 2RN", "M20 3AA"].map((displayCode) => ({
      countryCode: "GB",
      code: displayCode.replace(" ", ""),
      displayCode,
      location: didsbury,
    })),
  );
  const now = new Date();
  for (const id of ["ann", "bob"]) {
    await db
      .insert(user)
      .values({ id, name: "Sam", email: `${id}@example.com` });
    await db.insert(profiles).values({
      userId: id,
      preferredName: "Sam",
      town: "Didsbury",
      placeId: 10,
      postcode: "M20 2RN",
      countryCode: "GB",
      location: didsbury,
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
    });
  }
});
afterAll(() => pool.end());

const as = (role: Role | null, id = "ann") => {
  signedIn.user = role && { id, role };
};
const request = (body: unknown) =>
  new Request("http://localhost:3000/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const about = async (body: unknown) => (await aboutRoute(request(body))).status;
const overview = async (body: unknown) =>
  (await overviewRoute(request(body))).status;

const words = { aboutYou: "I teach maths", experience: "", methods: "Calmly" };
const tutorOverview = {
  profileTitle: "Friendly Maths Tutor",
  teachesAtHome: true,
  travelMiles: 5,
  teachesOnline: false,
  qualifiedTeacher: true,
  inEducation: false,
  hasDegree: true,
};
const plainOverview = {
  profileTitle: "Maths help wanted",
  preferredName: "Sammy",
  postcode: "M20 2RN",
  placeId: 10,
  town: "Didsbury",
  countryCode: "GB",
};

const personalInfo = async (body: unknown) =>
  (await personalInfoRoute(request(body))).status;
const personalDetails = {
  preferredName: "Sammy",
  title: "Dr",
  firstName: "Samira",
  lastName: "Example",
  phone: "",
  mobile: " 07700 900123 ",
  addressLine1: "1 Test Street",
  addressLine2: "",
  postcode: "m202rn",
  placeId: 10,
  town: "Didsbury",
  county: "Manchester",
  countryCode: "GB",
};

it("refuses signed-out visitors and anything unexpected", async () => {
  as(null);
  expect(await about(words)).toBe(401);
  expect(await overview(tutorOverview)).toBe(401);

  as("tutor");
  expect(await about({ ...words, userId: "bob" })).toBe(400);
  expect(await about({ ...words, aboutYou: "x".repeat(5001) })).toBe(400);
  expect(await overview({ ...tutorOverview, travelMiles: 4 })).toBe(400);
  expect(await overview(plainOverview)).toBe(400);
  as("parent");
  expect(await about(words)).toBe(400);
  expect(await overview(tutorOverview)).toBe(400);
  expect(
    await overview({ ...plainOverview, profileTitle: "x".repeat(81) }),
  ).toBe(400);
});

describe("about", () => {
  it.each(["parent", "student", "admin"] as const)(
    "publishes a %s's words at once, for them alone",
    async (role) => {
      as(role);
      expect(await about({ aboutYou: "  Looking for help \n" })).toBe(200);
      const found = await db.select().from(profileAbout);
      expect(found).toMatchObject([
        { userId: "ann", aboutYou: "Looking for help" },
      ]);
      expect(await db.$count(profileAboutChanges)).toBe(0);
      expect((await getOwnProfile("bob")).about.status).toBe("empty");
    },
  );

  it("accepts three full answers, however they are written", async () => {
    as("tutor");
    const full = '"'.repeat(5000);
    expect(
      await about({ aboutYou: full, experience: full, methods: full }),
    ).toBe(200);
  });

  it("holds a tutor's words until they are approved", async () => {
    as("tutor");
    await about(words);
    expect(await db.$count(profileAbout)).toBe(0);
    expect((await getOwnProfile("ann")).about).toMatchObject({
      text: words,
      status: "pending",
    });
  });

  it("shows why words were rejected, until new ones are sent", async () => {
    as("tutor");
    await about(words);
    await db
      .update(profileAboutChanges)
      .set({ methodsNote: "Say more about this" });
    expect((await getOwnProfile("ann")).about).toMatchObject({
      notes: { aboutYou: null, methods: "Say more about this" },
      status: "rejected",
    });
    await about({ ...words, methods: "Calmly, with examples" });
    expect((await getOwnProfile("ann")).about).toMatchObject({
      notes: { methods: null },
      status: "pending",
    });
  });

  it("needs no check to remove everything or undo a change", async () => {
    await db.insert(profileAbout).values({ userId: "ann", ...words });
    as("tutor");
    await about({ ...words, aboutYou: "Something new" });
    // The approved words stay up while the new ones wait.
    expect(await db.select().from(profileAbout)).toMatchObject([words]);
    await about(words);
    expect((await getOwnProfile("ann")).about).toMatchObject({
      text: words,
      status: "verified",
    });
    await about({ aboutYou: "", experience: "", methods: " " });
    expect((await getOwnProfile("ann")).about.status).toBe("empty");
    expect(await db.$count(profileAboutChanges)).toBe(0);
  });
});

describe("overview", () => {
  it("saves a tutor's preferences but holds their title", async () => {
    as("tutor");
    expect(await overview(tutorOverview)).toBe(200);
    const profile = await getOwnProfile("ann");
    expect(profile).toMatchObject({
      profileTitle: null,
      teachesAtHome: true,
      travelMiles: 5,
      hasDegree: true,
      title: { text: "Friendly Maths Tutor", status: "pending" },
    });
  });

  it("keeps the note on a title until the title changes", async () => {
    as("tutor");
    await overview(tutorOverview);
    await db.update(profileTitleChanges).set({ note: "Too long" });
    await overview({ ...tutorOverview, travelMiles: 10 });
    expect((await getOwnProfile("ann")).title.status).toBe("rejected");
    await overview({ ...tutorOverview, profileTitle: "Maths Tutor" });
    expect((await getOwnProfile("ann")).title).toEqual({
      text: "Maths Tutor",
      note: null,
      status: "pending",
    });
    await overview({ ...tutorOverview, profileTitle: "" });
    expect((await getOwnProfile("ann")).title.status).toBe("empty");
    expect(await db.$count(profileTitleChanges)).toBe(0);
  });

  it("publishes a parent's details and renames their login", async () => {
    as("parent");
    expect(
      await overview({
        ...plainOverview,
        postcode: "m203aa",
        placeId: 11,
        town: "Made up",
      }),
    ).toBe(200);
    expect(await getOwnProfile("ann")).toMatchObject({
      profileTitle: "Maths help wanted",
      preferredName: "Sammy",
      postcode: "M20 3AA",
      placeId: 11,
      town: "Withington",
    });
    const names = await db
      .select({ id: user.id, name: user.name })
      .from(user)
      .orderBy(user.id);
    expect(names).toEqual([
      { id: "ann", name: "Sammy" },
      { id: "bob", name: "Sam" },
    ]);
  });

  it("refuses a town that is not near the postcode, saving nothing", async () => {
    as("parent");
    expect(await overview({ ...plainOverview, placeId: 13 })).toBe(422);
    expect(await getOwnProfile("ann")).toMatchObject({
      preferredName: "Sam",
      profileTitle: null,
      placeId: 10,
    });
  });

  it("keeps a town that has since left our list", async () => {
    await db
      .update(places)
      .set({ active: false })
      .where(eq(places.geonameId, 10));
    as("student");
    expect(await overview(plainOverview)).toBe(200);
    expect(await getOwnProfile("ann")).toMatchObject({
      preferredName: "Sammy",
      placeId: 10,
      location: didsbury,
    });
  });
});

describe("personal info", () => {
  it("is for signed-in tutors, and only what the form asks for", async () => {
    as(null);
    expect(await personalInfo(personalDetails)).toBe(401);
    for (const role of ["parent", "student", "admin"] as const) {
      as(role);
      expect(await personalInfo(personalDetails)).toBe(403);
    }
    as("tutor");
    for (const wrong of [
      { userId: "bob" },
      { gender: "Male" },
      { title: "" },
      { firstName: " " },
      { county: "" },
      { addressLine1: "" },
      { mobile: "0".repeat(21) },
      { postcode: "M20" },
      { countryCode: "FR" },
    ]) {
      expect(await personalInfo({ ...personalDetails, ...wrong })).toBe(400);
    }
    expect((await getOwnProfile("ann")).firstName).toBeNull();
  });

  it("saves a tutor's own details, without touching their headline", async () => {
    await db.update(profiles).set({ profileTitle: "Maths tutor" });
    as("tutor");
    expect(await personalInfo(personalDetails)).toBe(200);
    expect(await getOwnProfile("ann")).toMatchObject({
      preferredName: "Sammy",
      honorific: "Dr",
      firstName: "Samira",
      lastName: "Example",
      phone: null,
      mobile: "07700 900123",
      addressLine1: "1 Test Street",
      addressLine2: null,
      postcode: "M20 2RN",
      county: "Manchester",
      title: { text: "Maths tutor", status: "verified" },
    });
    const names = await db.select({ id: user.id, name: user.name }).from(user);
    expect(names).toContainEqual({ id: "ann", name: "Sammy" });
    expect(names).toContainEqual({ id: "bob", name: "Sam" });
    expect((await getOwnProfile("bob")).firstName).toBeNull();
  });

  it("only accepts a town near the postcode", async () => {
    as("tutor");
    const far = { ...personalDetails, placeId: 13, town: "Far Away" };
    expect(await personalInfo(far)).toBe(422);
    expect((await getOwnProfile("ann")).preferredName).toBe("Sam");
    const moved = { ...personalDetails, postcode: "M20 3AA", placeId: 11 };
    expect(await personalInfo(moved)).toBe(200);
    expect(await getOwnProfile("ann")).toMatchObject({
      postcode: "M20 3AA",
      placeId: 11,
      town: "Withington",
    });
  });
});

describe("sign-in methods", () => {
  const add = (providerId: string, password: string | null, day: number) =>
    db.insert(account).values({
      id: `${providerId}-${day}`,
      accountId: "ann",
      userId: "ann",
      providerId,
      password,
      createdAt: new Date(2026, 0, day),
      updatedAt: new Date(),
    });

  it("tells a password account from one made with Google", async () => {
    await add("google", null, 2);
    expect(await getSignInMethods("ann")).toEqual({
      hasPassword: false,
      createdWithGoogle: true,
    });
    // The password came first, and Google was linked to it later.
    await add("credential", "hash", 1);
    expect(await getSignInMethods("ann")).toEqual({
      hasPassword: true,
      createdWithGoogle: false,
    });
  });
});
