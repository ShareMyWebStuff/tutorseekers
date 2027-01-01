import { sql } from "drizzle-orm";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { POST as removeRoute } from "@/app/api/profile/availability/remove/route";
import { POST as saveRoute } from "@/app/api/profile/availability/route";
import { POST as removeOffRoute } from "@/app/api/profile/time-off/remove/route";
import { POST as addOffRoute } from "@/app/api/profile/time-off/route";
import { db, pool } from "@/db";
import { profiles, timeOff, tutorAvailability, user } from "@/db/schema";
import { addDays, MAX_AVAILABILITY, ukToday } from "@/lib/availability";
import { getAvailability, getTimeOff } from "@/lib/profile/availability";

const signedIn = vi.hoisted(() => ({
  user: null as { id: string; role: string } | null,
}));
vi.mock("@/lib/session", () => ({ currentUser: async () => signedIn.user }));

const people = ["free-ann", "free-bob"];
const [ann, bob] = people;

beforeEach(async () => {
  await db.execute(sql`TRUNCATE "user" CASCADE`);
  const now = new Date();
  for (const id of people) {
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
  signedIn.user = { id: ann, role: "tutor" };
});
afterAll(() => pool.end());

const send = async (
  route: (request: Request) => Promise<Response>,
  body: object,
) =>
  (
    await route(
      new Request("http://localhost:3000/", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    )
  ).status;

const weekly = {
  startDate: addDays(ukToday(), 1),
  endDate: null,
  weekdays: [1, 0],
  startTime: "09:00",
  endTime: "12:30",
  bookingMode: "direct",
};
const off = {
  startDate: ukToday(),
  startTime: "00:00",
  endDate: addDays(ukToday(), 14),
  endTime: "17:00",
  note: "A rest",
};

it("saves, changes and deletes a tutor's availability", async () => {
  expect(await send(saveRoute, weekly)).toBe(200);
  const [{ id, ...saved }] = await getAvailability(ann);
  expect(saved).toEqual(weekly);

  // It does not overlap itself.
  const once = { ...weekly, id, weekdays: null, endDate: weekly.startDate };
  expect(await send(saveRoute, once)).toBe(200);
  expect(await getAvailability(ann)).toEqual([once]);
  signedIn.user = { id: bob, role: "tutor" };
  expect(await send(saveRoute, once)).toBe(409);
  expect(await send(removeRoute, { id })).toBe(200);
  expect(await getAvailability(ann)).toEqual([once]);

  signedIn.user = { id: ann, role: "tutor" };
  expect(await send(removeRoute, { id })).toBe(200);
  expect(await getAvailability(ann)).toEqual([]);
});

it("refuses overlaps, even when two arrive together", async () => {
  const results = await Promise.all([
    send(saveRoute, weekly),
    send(saveRoute, { ...weekly, startTime: "11:00", weekdays: [1] }),
  ]);
  expect(results.sort()).toEqual([200, 409]);
  expect(await getAvailability(ann)).toHaveLength(1);
});

it("keeps to the limit", async () => {
  await db.insert(tutorAvailability).values(
    Array.from({ length: MAX_AVAILABILITY }, () => ({
      userId: ann,
      startDate: "2020-01-01",
      endDate: "2020-01-01",
      startTime: "09:00",
      endTime: "10:00",
      bookingMode: "direct" as const,
    })),
  );
  expect(await send(saveRoute, weekly)).toBe(409);
});

it("keeps time off for everyone who has lessons", async () => {
  await db.insert(timeOff).values({
    userId: ann,
    startsAt: "2020-01-01 09:00",
    endsAt: "2020-01-02 09:00",
    note: "Long over",
  });
  for (const role of ["tutor", "parent", "student"]) {
    signedIn.user = { id: ann, role };
    expect(await send(addOffRoute, off)).toBe(200);
    const [{ id, ...saved }, ...others] = await getTimeOff(ann);
    expect(saved).toEqual(off);
    expect(others).toEqual([]);

    signedIn.user = { id: bob, role };
    expect(await send(removeOffRoute, { id })).toBe(200);
    expect(await getTimeOff(ann)).toHaveLength(1);
    signedIn.user = { id: ann, role };
    expect(await send(removeOffRoute, { id })).toBe(200);
    expect(await getTimeOff(ann)).toEqual([]);
  }
});

it("refuses the wrong people and anything unexpected", async () => {
  expect(await send(saveRoute, { ...weekly, userId: bob })).toBe(400);
  expect(await send(saveRoute, { ...weekly, endTime: "09:30" })).toBe(400);
  expect(await send(addOffRoute, { ...off, endDate: "2020-01-01" })).toBe(400);
  signedIn.user = { id: ann, role: "parent" };
  expect(await send(saveRoute, weekly)).toBe(403);
  signedIn.user = { id: ann, role: "admin" };
  expect(await send(addOffRoute, off)).toBe(403);
  signedIn.user = null;
  expect(await send(saveRoute, weekly)).toBe(401);
  expect(await send(addOffRoute, off)).toBe(401);
  expect(await db.$count(tutorAvailability)).toBe(0);
  expect(await db.$count(timeOff)).toBe(0);
});
