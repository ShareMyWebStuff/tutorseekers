import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, it } from "vitest";
import { db, pool } from "@/db";
import {
  profileAbout,
  profileAboutChanges,
  profileMedia,
  profiles,
  profileTitleChanges,
  qualifications,
  qualificationSubjects,
  timeOff,
  tutorAvailability,
  user,
} from "@/db/schema";
import { addDays, ukToday, weekStart } from "@/lib/availability";
import { recordOnline } from "@/lib/profile/last-online";
import {
  findVisibleMedia,
  getPublicProfile,
  getPublicTeaching,
  type Viewer,
} from "@/lib/profile/public";

const roles = ["tutor", "parent", "student", "admin"] as const;
const viewers: Viewer[] = [null, ...roles.map((role) => ({ id: "me", role }))];

beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  const now = new Date();
  for (const role of roles) {
    await db.insert(user).values({
      id: role,
      name: "Sam Secretname",
      email: `${role}@example.com`,
      emailVerified: true,
      role,
    });
    await db.insert(profiles).values({
      userId: role,
      preferredName: "Sam",
      firstName: "Secretfirst",
      lastName: "Secretname",
      addressLine1: "1 Secret Street",
      town: "Didsbury",
      county: "Secretshire",
      postcode: "M20 2RN",
      phone: "0161 496 0000",
      countryCode: "GB",
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
    });
  }
});
afterAll(() => pool.end());

/** Which viewers can see someone: signed out, tutor, parent, student, admin. */
const whoSees = async (id: string) => {
  const seen = [];
  for (const viewer of viewers) {
    if (await getPublicProfile(viewer, id)) seen.push(viewer?.role ?? "anyone");
  }
  return seen;
};

it("decides who can see whom", async () => {
  expect(await whoSees("tutor")).toEqual(["anyone", ...roles]);
  expect(await whoSees("parent")).toEqual(["tutor", "admin"]);
  expect(await whoSees("student")).toEqual(["tutor", "admin"]);
  expect(await whoSees("admin")).toEqual([]);
  expect(await whoSees("nobody")).toEqual([]);
  const own = { id: "parent", role: "parent" } as const;
  expect(await getPublicProfile(own, "parent")).toMatchObject({
    preferredName: "Sam",
    town: "Didsbury",
  });
});

it("hides banned people and unverified ones", async () => {
  await db.update(user).set({ banned: true }).where(eq(user.id, "tutor"));
  await db
    .update(user)
    .set({ emailVerified: false })
    .where(eq(user.id, "parent"));
  expect(await whoSees("tutor")).toEqual([]);
  expect(await whoSees("parent")).toEqual([]);
});

it("keeps private details and unapproved words out", async () => {
  const userId = "tutor";
  await db
    .update(profiles)
    .set({ profileTitle: "Approved title" })
    .where(eq(profiles.userId, userId));
  await db
    .insert(profileTitleChanges)
    .values({ userId, profileTitle: "Secret title" });
  await db.insert(profileAbout).values({ userId, aboutYou: "Approved words" });
  await db
    .insert(profileAboutChanges)
    .values({ userId, aboutYou: "Secret words", aboutYouNote: "Secret note" });
  const monday = addDays(weekStart(ukToday()), 7);
  await db.insert(tutorAvailability).values({
    userId,
    startDate: monday,
    endDate: monday,
    startTime: "09:00",
    endTime: "12:00",
    bookingMode: "direct",
  });
  await db.insert(timeOff).values({
    userId,
    startsAt: `${monday} 10:00`,
    endsAt: `${monday} 13:00`,
    note: "Secret illness",
  });
  for (const [name, approvedAt] of [
    ["Approved degree", new Date()],
    ["Secret degree", null],
  ] as const) {
    const [{ id }] = await db
      .insert(qualifications)
      .values({
        userId,
        name,
        institute: "Leeds",
        level: "Degree",
        year: 2020,
        fileId: randomUUID(),
        fileType: "image/jpeg",
        approvedAt,
      })
      .returning({ id: qualifications.id });
    await db.insert(qualificationSubjects).values({
      qualificationId: id,
      position: 0,
      subject: "Maths",
      grade: "First",
    });
  }

  const profile = await getPublicProfile(null, userId);
  const teaching = await getPublicTeaching(userId, monday);
  expect(profile).toMatchObject({
    title: "Approved title",
    about: { aboutYou: "Approved words", experience: "", methods: "" },
  });
  expect(teaching.qualifications.map(({ name }) => name)).toEqual([
    "Approved degree",
  ]);
  expect(
    teaching.week[0].windows.map(({ startTime, isAway }) => [
      startTime,
      isAway,
    ]),
  ).toEqual([
    ["09:00", false],
    ["10:00", true],
  ]);
  const everything = JSON.stringify({ profile, teaching });
  for (const secret of [/secret/i, /M20/, /0161/, /@/, /certificate/]) {
    expect(everything).not.toMatch(secret);
  }
});

it("only opens the photo someone has chosen to show, except for admins", async () => {
  const add = async (userId: string, isActive: boolean) => {
    const id = randomUUID();
    await db.insert(profileMedia).values({
      id,
      userId,
      kind: "photo",
      contentType: "image/jpeg",
      approvedAt: new Date(),
      isActive,
    });
    return id;
  };
  const shown = await add("tutor", true);
  const spare = await add("tutor", false);
  const family = await add("parent", true);
  const canOpen = async (id: string) => {
    const found = [];
    for (const viewer of viewers) {
      if (await findVisibleMedia(viewer, id)) {
        found.push(viewer?.role ?? "anyone");
      }
    }
    return found;
  };
  expect(await canOpen(shown)).toEqual(["anyone", ...roles]);
  expect(await canOpen(spare)).toEqual(["admin"]);
  expect(await canOpen(family)).toEqual(["tutor", "admin"]);
  expect(
    await findVisibleMedia({ id: "tutor", role: "tutor" }, spare),
  ).not.toBeNull();
  expect((await getPublicProfile(null, "tutor"))?.photoUrl).toBe(
    `/api/media/${shown}`,
  );

  await db.update(user).set({ banned: true }).where(eq(user.id, "tutor"));
  expect(await canOpen(shown)).toEqual(["admin"]);
});

it("saves when someone was last online, every five minutes", async () => {
  const read = async () => {
    const [row] = await db
      .select({ seen: profiles.lastOnlineAt, updated: profiles.updatedAt })
      .from(profiles)
      .where(eq(profiles.userId, "tutor"));
    return row;
  };
  const set = (ago: string) =>
    db.execute(
      sql`UPDATE profiles SET last_online_at = now() - ${ago}::interval WHERE user_id = 'tutor'`,
    );
  const before = await read();
  expect(before.seen).toBeNull();
  // Until then it says when they joined.
  const profile = await getPublicProfile(null, "tutor");
  expect(profile?.lastOnlineAt).toEqual(profile?.createdAt);

  await recordOnline("tutor");
  const first = await read();
  expect(first.seen).not.toBeNull();
  expect(first.updated).toEqual(before.updated);

  await set("4 minutes");
  const recent = await read();
  await recordOnline("tutor");
  expect(await read()).toEqual(recent);

  await set("6 minutes");
  const old = await read();
  await recordOnline("tutor");
  expect((await read()).seen!.getTime()).toBeGreaterThan(old.seen!.getTime());
});
