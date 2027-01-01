import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { POST as verifyRoute } from "@/app/api/admin/verify/route";
import { db, pool } from "@/db";
import {
  adminChecks,
  dbsCertificates,
  dbsFiles,
  notifications,
  profileMedia,
  profiles,
  user,
} from "@/db/schema";
import { addDays, ukToday } from "@/lib/availability";
import { checkNames, type CheckName } from "@/lib/admin/check-types";
import { getCheckCounts, getWaiting } from "@/lib/admin/checks";
import { getPublicProfile, getPublicTeaching } from "@/lib/profile/public";
import { saveQualification } from "@/lib/profile/qualifications";
import { getOwnProfile } from "@/lib/profile/read";
import { saveAbout, saveTutorOverview } from "@/lib/profile/save";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", async (original) => ({
  ...(await original<typeof import("@/lib/session")>()),
  currentUser: async () => signedIn.user,
}));
vi.mock("@/lib/files/store", () => ({
  fileStore: () => ({ put: async () => {}, remove: async () => {} }),
}));

const tutor = { id: "checked-tutor", role: "tutor" } as const;
const admin = { id: "checking-admin", role: "admin" } as const;

beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  const now = new Date();
  for (const { id, role } of [tutor, admin]) {
    await db.insert(user).values({
      id,
      name: "Sam",
      email: `${id}@example.com`,
      emailVerified: true,
      role,
    });
    await db.insert(profiles).values({
      userId: id,
      preferredName: "Sam",
      firstName: "Samira",
      lastName: "Tester",
      town: "Didsbury",
      postcode: "M20 2RN",
      countryCode: "GB",
      safeguardingConfirmedAt: now,
      over18ConfirmedAt: now,
      onlyAccountConfirmedAt: now,
      termsConfirmedAt: now,
    });
  }
  signedIn.user = admin;
});
afterAll(() => pool.end());

const words = { aboutYou: "About", experience: "Ten years", methods: "" };
const addTitle = (profileTitle: string) =>
  saveTutorOverview(tutor, {
    profileTitle,
    teachesAtHome: true,
    travelMiles: 0,
    teachesOnline: true,
    qualifiedTeacher: false,
    inEducation: false,
    hasDegree: false,
  });
const addMedia = async (kind: "photo" | "video") => {
  const id = randomUUID();
  await db
    .insert(profileMedia)
    .values({ id, userId: tutor.id, kind, contentType: "image/jpeg" });
  return id;
};
const addDbs = async () => {
  const [{ id }] = await db
    .insert(dbsCertificates)
    .values({
      userId: tutor.id,
      number: "001234567890",
      issuedOn: addDays(ukToday(), -10),
    })
    .returning();
  await db.insert(dbsFiles).values(
    [1, 0].map((position) => ({
      id: randomUUID(),
      certificateId: id,
      position,
      contentType: position === 0 ? "image/jpeg" : "application/pdf",
    })),
  );
};
const addQualification = () =>
  saveQualification(
    tutor.id,
    {
      name: "",
      institute: "AQA",
      level: "Degree",
      year: 2010,
      subjects: [
        { subject: "Maths", grade: "2:1" },
        { subject: "Art", grade: "Pass" },
      ],
    },
    new Blob(["x"], { type: "application/pdf" }),
  );
async function addEverything() {
  await addMedia("photo");
  await addMedia("video");
  await addTitle("Friendly maths tutor");
  await saveAbout(tutor, words);
  await addQualification();
  await addDbs();
}

const send = async (body: object) =>
  (
    await verifyRoute(
      new Request("http://localhost:3000/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    )
  ).status;
/** Decides on the one that has waited the longest. */
async function decide(check: CheckName, notes: object = {}) {
  const [{ id, version }] = await getWaiting(check);
  const isApproved = Object.keys(notes).length === 0;
  return send({ check, id, version, isApproved, notes });
}
const noteFor = (check: CheckName) =>
  check === "about" ? { experience: "Say more" } : { note: "Too blurred" };

it("approves each thing, which other people then see", async () => {
  await addEverything();
  const everyOne = Object.fromEntries(checkNames.map((name) => [name, 1]));
  expect(await getCheckCounts()).toEqual(everyOne);
  expect(await getPublicProfile(null, tutor.id)).toMatchObject({
    title: null,
    photoUrl: null,
  });

  for (const check of checkNames) expect(await decide(check)).toBe(200);

  const profile = await getPublicProfile(null, tutor.id);
  expect(profile).toMatchObject({
    title: "Friendly maths tutor",
    about: words,
    photoUrl: expect.stringContaining("/api/media/"),
    videoUrl: expect.stringContaining("/api/media/"),
  });
  const teaching = await getPublicTeaching(tutor.id, "2026-01-05");
  expect(teaching.qualifications).toHaveLength(1);
  expect(teaching.isDbsVerified).toBe(true);
  for (const check of checkNames) expect(await getWaiting(check)).toEqual([]);

  const told = await db.select().from(notifications).orderBy(notifications.id);
  expect(told.map(({ title }) => title)).toEqual([
    "Your profile photo was approved",
    "Your profile video was approved",
    "Your profile title was approved",
    "Your About section was approved",
    "Your qualification was approved",
    "Your DBS certificate was approved",
  ]);
  expect(told.every(({ userId }) => userId === tutor.id)).toBe(true);
  const recorded = await db.select().from(adminChecks);
  expect(recorded).toHaveLength(checkNames.length);
  expect(recorded[0]).toMatchObject({ adminId: admin.id, isApproved: true });
});

it("sends each thing back with a note, which only its owner sees", async () => {
  await addEverything();
  for (const check of checkNames) {
    expect(await decide(check, noteFor(check))).toBe(200);
    expect(await getWaiting(check)).toEqual([]);
  }
  const own = await getOwnProfile(tutor.id);
  expect(own.title).toMatchObject({ status: "rejected", note: "Too blurred" });
  expect(own.about.status).toBe("rejected");
  expect(own.about.notes).toEqual({
    aboutYou: null,
    experience: "Say more",
    methods: null,
  });
  expect(await getPublicProfile(null, tutor.id)).toMatchObject({
    title: null,
    photoUrl: null,
    videoUrl: null,
  });
  expect(await getPublicTeaching(tutor.id, "2026-01-05")).toMatchObject({
    qualifications: [],
    isDbsVerified: false,
  });
  const told = await db.select().from(notifications);
  expect(told).toHaveLength(checkNames.length);
  expect(JSON.stringify(told)).not.toMatch(/blurred|Say more/);

  // Changing it puts it back in the list.
  await addTitle("Patient maths tutor");
  expect((await getCheckCounts()).title).toBe(1);
});

it("shows admins what they need", async () => {
  await addTitle("First");
  await decide("title");
  await addTitle("Second");
  await addQualification();
  await addDbs();
  const [title] = await getWaiting("title");
  expect(title.person).toEqual({
    preferredName: "Sam",
    fullName: "Samira Tester",
    href: `/members/${tutor.id}`,
  });
  expect(title.words[0]).toMatchObject({ text: "Second", before: "First" });
  const [qualification] = await getWaiting("qualification");
  expect(qualification.facts).toContainEqual({
    label: "Results",
    value: "Maths: 2:1, Art: Pass",
  });
  const [dbs] = await getWaiting("dbs");
  expect(dbs.files.map(({ type }) => type)).toEqual(["picture", "document"]);
});

it("never approves something the admin has not seen", async () => {
  await addTitle("Seen");
  const [seen] = await getWaiting("title");
  await new Promise((resolve) => setTimeout(resolve, 5));
  await addTitle("Changed since");
  const answer = (isApproved: boolean) =>
    send({
      check: "title",
      id: seen.id,
      version: seen.version,
      isApproved,
      notes: isApproved ? {} : { note: "No" },
    });
  expect(await answer(true)).toBe(409);
  expect(await answer(false)).toBe(409);
  expect((await getPublicProfile(null, tutor.id))?.title).toBeNull();

  // Two admins at once: only the first counts.
  const [latest] = await getWaiting("title");
  const approve = () =>
    send({
      check: "title",
      id: latest.id,
      version: latest.version,
      isApproved: true,
      notes: {},
    });
  expect((await Promise.all([approve(), approve()])).sort()).toEqual([
    200, 409,
  ]);
  expect(await db.$count(notifications)).toBe(1);
});

it("keeps showing the photo someone chose", async () => {
  const first = await addMedia("photo");
  await decide("photo");
  const second = await addMedia("photo");
  await decide("photo");
  const active = await db
    .select({ id: profileMedia.id })
    .from(profileMedia)
    .where(eq(profileMedia.isActive, true));
  expect(active).toEqual([{ id: first }]);
  expect(second).not.toBe(first);
});

it("is only for admins, and checks what they send", async () => {
  await addEverything();
  const [{ id, version }] = await getWaiting("title");
  const good = { check: "title", id, version, isApproved: true, notes: {} };
  for (const role of ["tutor", "parent", "student"]) {
    signedIn.user = { id: tutor.id, role };
    expect(await send(good)).toBe(403);
  }
  signedIn.user = null;
  expect(await send(good)).toBe(401);
  signedIn.user = admin;
  for (const wrong of [
    { check: "passport" },
    { isApproved: false },
    { isApproved: false, notes: { note: "  " } },
    { isApproved: false, notes: { aboutYou: "Wrong box" } },
    { notes: { note: "Approved with a note" } },
    { version: "yesterday" },
  ]) {
    expect(await send({ ...good, ...wrong })).toBe(400);
  }
  expect(await send({ ...good, id: "nobody" })).toBe(409);
  expect((await getCheckCounts()).title).toBe(1);
});
