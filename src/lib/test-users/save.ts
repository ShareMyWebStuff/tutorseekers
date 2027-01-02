import "server-only";
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { eq, inArray, sql } from "drizzle-orm";
import sharp from "sharp";
import { db } from "@/db";
import {
  account,
  dbsCertificates,
  languageLevels,
  languages,
  profileAbout,
  profileLanguages,
  profileMedia,
  profiles,
  profileSubjects,
  subjectLevels,
  subjects,
  tutorAvailability,
  user,
} from "@/db/schema";
import { addDays, ukToday } from "@/lib/availability";
import { preparePhoto } from "@/lib/files/photo";
import { fileStore } from "@/lib/files/store";
import { findPostcode, findTown } from "@/lib/geography/nearby";
import { addDbs, findDbsVerified } from "@/lib/profile/dbs";
import { fileKey } from "@/lib/profile/media";
import {
  testPerson,
  testRoles,
  testTutor,
  USERS_PER_ROLE,
  type TestPerson,
} from "./people";

/** Known to anyone who reads this, so these people never go on production. */
export const TEST_PASSWORD = "RollandRat01!";

const DAY = 86_400_000;

/**
 * Adds the made-up people, or puts them back as they were. Keeps any messages,
 * visits and favourites they have collected. Nobody else is touched.
 */
export async function saveTestUsers({
  perRole = USERS_PER_ROLE,
}: { perRole?: number } = {}) {
  const people = testRoles.flatMap((role) =>
    Array.from({ length: perRole }, (_, index) => testPerson(role, index + 1)),
  );
  const tutors = people
    .filter(({ role }) => role === "tutor")
    .map((person) => ({ ...person, ...testTutor(person) }));

  const { placed, hasPlaces } = await place(people);
  const lists = await readLists();
  // One password, so it only needs scrambling once.
  const password = await hashPassword(TEST_PASSWORD);
  await db.transaction(async (tx) => {
    const now = Date.now();
    // Joined and last seen at different times, as real people would be.
    await tx
      .insert(user)
      .values(
        people.map(({ id, email, role, preferredName, number }) => ({
          id,
          email,
          role,
          name: preferredName,
          emailVerified: true,
          createdAt: new Date(now - number * 3 * DAY),
        })),
      )
      .onConflictDoUpdate({
        target: user.id,
        set: {
          name: sql`excluded.name`,
          email: sql`excluded.email`,
          role: sql`excluded.role`,
          emailVerified: true,
          banned: false,
        },
      });
    await tx
      .insert(account)
      .values(
        people.map(({ id }) => ({
          id,
          accountId: id,
          userId: id,
          providerId: "credential",
          password,
          updatedAt: new Date(now),
        })),
      )
      .onConflictDoUpdate({ target: account.id, set: { password } });

    const shared = placed.map((person) => profileOf(person, now));
    const kept = ["userId", "createdAt", "lastOnlineAt"];
    const columns = Object.keys(shared[0]).filter(
      (name) => !kept.includes(name),
    ) as (keyof (typeof shared)[number])[];
    await tx
      .insert(profiles)
      .values(shared)
      .onConflictDoUpdate({
        target: profiles.userId,
        set: Object.fromEntries(
          columns.map((name) => [
            name,
            sql.raw(`excluded."${profiles[name].name}"`),
          ]),
        ),
      });

    const ids = tutors.map(({ id }) => id);
    await tx
      .insert(profileAbout)
      .values(tutors.map(({ id, about }) => ({ userId: id, ...about })))
      .onConflictDoUpdate({
        target: profileAbout.userId,
        set: {
          aboutYou: sql`excluded.about_you`,
          experience: sql`excluded.experience`,
          methods: sql`excluded.methods`,
        },
      });

    await tx
      .delete(profileSubjects)
      .where(inArray(profileSubjects.userId, ids));
    await tx.insert(profileSubjects).values(
      tutors.flatMap(({ id, taught }) =>
        taught.map(({ subject, level, ...rates }) => ({
          userId: id,
          subjectId: lists.subject(subject),
          ...lists.level(level),
          ...rates,
        })),
      ),
    );

    await tx
      .delete(profileLanguages)
      .where(inArray(profileLanguages.userId, ids));
    const known = tutors.flatMap(({ id, languages }) =>
      languages.map(({ name, spoken, written, isNative }) => ({
        userId: id,
        languageId: lists.language(name),
        spokenLevelId: lists.languageLevel(spoken),
        writtenLevelId: lists.languageLevel(written),
        isNative,
      })),
    );
    if (known.length > 0) await tx.insert(profileLanguages).values(known);

    await tx
      .delete(tutorAvailability)
      .where(inArray(tutorAvailability.userId, ids));
    await tx.insert(tutorAvailability).values(
      tutors.flatMap(({ id, availability }) =>
        availability.map((entry) => ({
          userId: id,
          startDate: ukToday(),
          endDate: null,
          ...entry,
        })),
      ),
    );
  });

  const hasFiles = await addFiles(people, tutors);
  return { total: people.length, hasPlaces, hasFiles };
}

/** Finds each town. Without the place data people still get their town's name. */
async function place(people: TestPerson[]) {
  const towns = new Map<string, Awaited<ReturnType<typeof findTown>>>();
  const postcodes = new Map<string, Awaited<ReturnType<typeof findPostcode>>>();
  for (const { town, postcode } of people) {
    if (!towns.has(town)) towns.set(town, await findTown(town));
    if (!postcodes.has(postcode)) {
      postcodes.set(postcode, await findPostcode(postcode));
    }
  }
  return {
    hasPlaces: [...towns.values()].every((town) => town !== null),
    placed: people.map((person) => {
      const found = postcodes.get(person.postcode);
      return {
        ...person,
        placeId: towns.get(person.town)?.geonameId ?? null,
        location: found?.status === "found" ? found.location : null,
      };
    }),
  };
}

function profileOf(
  person: Awaited<ReturnType<typeof place>>["placed"][number],
  now: number,
) {
  const { id, role, number, preferredName, town, postcode } = person;
  const agreed = new Date(now);
  const tutor = role === "tutor" ? testTutor(person) : null;
  return {
    userId: id,
    preferredName,
    firstName: tutor ? preferredName : null,
    lastName: tutor ? `Synthetic${number}` : null,
    title: tutor?.title ?? null,
    gender: tutor?.gender ?? null,
    addressLine1: tutor ? `${number} Example Test Street` : null,
    town,
    county: tutor ? "Testshire" : null,
    postcode,
    countryCode: "GB",
    placeId: person.placeId,
    location: person.location,
    profileTitle: tutor?.profileTitle ?? `Made-up ${role} in ${town}.`,
    teachesAtHome: tutor?.teachesAtHome ?? false,
    travelMiles: tutor?.travelMiles ?? 0,
    teachesOnline: tutor !== null,
    qualifiedTeacher: tutor?.qualifiedTeacher ?? false,
    inEducation: tutor?.inEducation ?? false,
    hasDegree: tutor?.hasDegree ?? false,
    safeguardingConfirmedAt: agreed,
    over18ConfirmedAt: agreed,
    onlyAccountConfirmedAt: agreed,
    termsConfirmedAt: agreed,
    rightToWorkConfirmedAt: tutor ? agreed : null,
    lastOnlineAt: new Date(now - ((number * 37) % 100) * 3_600_000),
    createdAt: new Date(now - number * 3 * DAY),
  };
}

/** The IDs of what `seed` loads. */
async function readLists() {
  const [allSubjects, levels, allLanguages, known] = await Promise.all([
    db.select().from(subjects),
    db
      .select()
      .from(subjectLevels)
      .where(eq(subjectLevels.groupCode, "ACADEMIC")),
    db.select().from(languages),
    db.select().from(languageLevels),
  ]);
  const find = <T extends { name: string }>(rows: T[], name: string): T => {
    const row = rows.find((row) => row.name === name);
    if (!row) throw new Error(`"${name}" is missing. Run: npm run db:seed`);
    return row;
  };
  return {
    subject: (name: string) => find(allSubjects, name).id,
    level: (name: string) => {
      const { groupCode, position } = find(levels, name);
      return { groupCode, position };
    },
    language: (name: string) => find(allLanguages, name).id,
    languageLevel: (name: string) => find(known, name).id,
  };
}

/** Which of data/test-users/photos suit whom. */
const photosFor: Record<string, number[]> = {
  Female: [2, 4, 5, 7, 9, 10],
  Male: [1, 3, 6, 8],
  any: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
};

/** Photos, and DBS certificates for some tutors. False if files are off. */
async function addFiles(
  people: TestPerson[],
  tutors: (TestPerson & ReturnType<typeof testTutor>)[],
): Promise<boolean> {
  const store = fileStore();
  if (!store) return false;

  const genders = new Map(tutors.map(({ id, gender }) => [id, gender]));
  const photos = new Map<number, Blob>();
  for (const number of photosFor.any) {
    const name = `${String(number).padStart(2, "0")}.png`;
    const photo = await preparePhoto(`data/test-users/photos/${name}`);
    if (!photo)
      throw new Error(`data/test-users/photos/${name} cannot be used`);
    photos.set(number, photo);
  }
  const ids = people.map(({ id }) => id);
  const rows = await db
    .select({ userId: profileMedia.userId })
    .from(profileMedia)
    .where(
      sql`${inArray(profileMedia.userId, ids)} AND ${profileMedia.kind} = 'photo'`,
    );
  const havePhoto = new Set(rows.map(({ userId }) => userId));
  for (const { id: userId, number, hasPhoto } of people) {
    if (!hasPhoto || havePhoto.has(userId)) continue;
    const choices = photosFor[genders.get(userId) ?? "any"] ?? photosFor.any;
    const photo = photos.get(choices[number % choices.length])!;
    const media = { id: randomUUID(), userId, kind: "photo" as const };
    await store.put(fileKey(media), photo);
    await db.insert(profileMedia).values({
      ...media,
      contentType: photo.type,
      approvedAt: new Date(),
      isActive: true,
    });
  }

  const verified = await findDbsVerified(tutors.map(({ id }) => id));
  const blank = new Blob(
    [
      new Uint8Array(
        await sharp({
          create: { width: 600, height: 800, channels: 3, background: "white" },
        })
          .jpeg()
          .toBuffer(),
      ),
    ],
    { type: "image/jpeg" },
  );
  for (const { id, number, isDbsVerified } of tutors) {
    if (!isDbsVerified || verified.has(id)) continue;
    // Only out-of-date ones are left, so they make room for a new one.
    await db.delete(dbsCertificates).where(eq(dbsCertificates.userId, id));
    await addDbs(
      id,
      {
        number: String(number).padStart(12, "0"),
        issuedOn: addDays(ukToday(), -30),
      },
      [blank],
    );
    await db
      .update(dbsCertificates)
      .set({ approvedAt: new Date() })
      .where(eq(dbsCertificates.userId, id));
  }
  return true;
}
