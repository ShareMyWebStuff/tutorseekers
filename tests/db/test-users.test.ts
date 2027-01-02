import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { db, pool } from "@/db";
import {
  account,
  favourites,
  profileMedia,
  profiles,
  profileSubjects,
  tutorAvailability,
  user,
} from "@/db/schema";
import { seed } from "@/db/seed";
import { verifyPassword } from "better-auth/crypto";
import { anyTutor } from "@/lib/search/criteria";
import { searchTutors } from "@/lib/search/tutors";
import { saveTestUsers, TEST_PASSWORD } from "@/lib/test-users/save";

const files = vi.hoisted(() => new Map<string, Blob>());
vi.mock("@/lib/files/store", () => ({
  fileStore: () => ({
    put: async (key: string, file: Blob) => void files.set(key, file),
    remove: async (key: string) => void files.delete(key),
  }),
}));
vi.mock("@/lib/session", () => ({}));

beforeAll(async () => {
  await db.execute(sql`TRUNCATE "user", places, postcodes CASCADE`);
  await seed(db);
});
afterAll(() => pool.end());

const counts = async () => ({
  people: await db.$count(user),
  profiles: await db.$count(profiles),
  logins: await db.$count(account),
  subjects: await db.$count(profileSubjects),
  availability: await db.$count(tutorAvailability),
  photos: await db.$count(profileMedia),
  files: files.size,
});

it("adds people who can sign in and be found, and can be run again", async () => {
  const perRole = 12;
  const result = await saveTestUsers({ perRole });
  // There is no place data here, which it should say.
  expect(result).toEqual({ total: 36, hasPlaces: false, hasFiles: true });
  const before = await counts();
  // Two in every twelve have no photo, and two tutors have a DBS certificate.
  expect(before).toMatchObject({ people: 36, profiles: 36, photos: 30 });
  expect(before.files).toBe(32);

  const [login] = await db
    .select({ hash: account.password, email: user.email })
    .from(account)
    .innerJoin(user, eq(user.id, account.userId))
    .where(eq(user.id, "test-tutor-1"));
  expect(login.email).toBe("tutor1@example.com");
  expect(
    await verifyPassword({ hash: login.hash!, password: TEST_PASSWORD }),
  ).toBe(true);

  const { items, total } = await searchTutors(anyTutor);
  expect(total).toBe(perRole);
  expect(items.filter(({ isDbsVerified }) => isDbsVerified)).toHaveLength(2);

  await db
    .insert(favourites)
    .values({ userId: "test-parent-1", tutorId: "test-tutor-1" });
  await db
    .update(profiles)
    .set({ preferredName: "Changed" })
    .where(eq(profiles.userId, "test-tutor-1"));
  await saveTestUsers({ perRole });
  expect(await counts()).toEqual(before);
  expect(await db.$count(favourites)).toBe(1);
  expect(
    await db.$count(profiles, eq(profiles.preferredName, "Tutor001")),
  ).toBe(1);
});
