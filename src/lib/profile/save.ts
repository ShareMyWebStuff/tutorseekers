import "server-only";
import { eq } from "drizzle-orm";
import { db, type Database } from "@/db";
import {
  profileAbout,
  profileAboutChanges,
  profiles,
  profileTitleChanges,
  user,
} from "@/db/schema";
import { resolvePlace } from "@/lib/geography/resolve-place";
import type { CurrentUser } from "@/lib/session";
import {
  needsReview,
  type AboutText,
  type PersonalInfo,
  type PlainOverview,
  type TutorOverview,
} from "./schema";

type Member = Pick<CurrentUser, "id" | "role">;
type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * Publishes the words, or holds them for an admin. Removing everything, or
 * going back to what is already approved, needs no check. Parts that are not
 * given stay as they are.
 */
export async function saveAbout(
  { id, role }: Member,
  input: Partial<AboutText>,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [approved] = await tx
      .select({
        aboutYou: profileAbout.aboutYou,
        experience: profileAbout.experience,
        methods: profileAbout.methods,
      })
      .from(profileAbout)
      .where(eq(profileAbout.userId, id));
    const before = approved ?? { aboutYou: "", experience: "", methods: "" };
    const words: AboutText = { ...before, ...input };

    const isBlank = !words.aboutYou && !words.experience && !words.methods;
    const isApproved =
      words.aboutYou === before.aboutYou &&
      words.experience === before.experience &&
      words.methods === before.methods;
    if (needsReview(role) && !isBlank && !isApproved) {
      const change = {
        ...words,
        aboutYouNote: null,
        experienceNote: null,
        methodsNote: null,
        submittedAt: new Date(),
      };
      await tx
        .insert(profileAboutChanges)
        .values({ userId: id, ...change })
        .onConflictDoUpdate({
          target: profileAboutChanges.userId,
          set: change,
        });
      return;
    }
    await tx
      .insert(profileAbout)
      .values({ userId: id, ...words })
      .onConflictDoUpdate({ target: profileAbout.userId, set: words });
    await tx
      .delete(profileAboutChanges)
      .where(eq(profileAboutChanges.userId, id));
  });
}

export async function saveTutorOverview(
  member: Member,
  { profileTitle, ...preferences }: TutorOverview,
): Promise<void> {
  await db.transaction(async (tx) => {
    await saveTitle(tx, member, profileTitle);
    await tx
      .update(profiles)
      .set(preferences)
      .where(eq(profiles.userId, member.id));
  });
}

/** Throws PlaceNotOfferedError if the town is not near the postcode. */
export async function savePlainOverview(
  member: Member,
  input: PlainOverview,
): Promise<void> {
  const { profileTitle, preferredName, postcode, countryCode } = input;
  const place = await placeIfMoved(member.id, input);
  await db.transaction(async (tx) => {
    await saveTitle(tx, member, profileTitle);
    await saveDetails(tx, member.id, {
      preferredName,
      postcode,
      countryCode,
      ...place,
    });
  });
}

/** Throws PlaceNotOfferedError if the town is not near the postcode. */
export async function savePersonalInfo(
  userId: string,
  { placeId, town, ...details }: PersonalInfo,
): Promise<void> {
  const { postcode } = details;
  const place = await placeIfMoved(userId, { postcode, placeId, town });
  await db.transaction((tx) =>
    saveDetails(tx, userId, {
      ...details,
      addressLine2: details.addressLine2 || null,
      phone: details.phone || null,
      mobile: details.mobile || null,
      ...place,
    }),
  );
}

/** An old town may have left our list, so only a new choice is checked. */
async function placeIfMoved(
  userId: string,
  input: Pick<PlainOverview, "postcode" | "placeId" | "town">,
) {
  const { postcode, placeId, town } = input;
  const [before] = await db
    .select({
      postcode: profiles.postcode,
      placeId: profiles.placeId,
      town: profiles.town,
    })
    .from(profiles)
    .where(eq(profiles.userId, userId));
  const hasMoved =
    postcode !== before?.postcode ||
    placeId !== before.placeId ||
    (placeId === null && town !== before.town);
  return hasMoved ? resolvePlace(input) : {};
}

async function saveDetails(
  tx: Transaction,
  userId: string,
  details: Partial<typeof profiles.$inferInsert> & { preferredName: string },
): Promise<void> {
  await tx.update(profiles).set(details).where(eq(profiles.userId, userId));
  // Better Auth keeps its own copy, which emails and the dashboard use.
  await tx
    .update(user)
    .set({ name: details.preferredName })
    .where(eq(user.id, userId));
}

/** The same rules as `saveAbout`. */
async function saveTitle(
  tx: Transaction,
  { id, role }: Member,
  profileTitle: string,
): Promise<void> {
  const [approved] = await tx
    .select({ profileTitle: profiles.profileTitle })
    .from(profiles)
    .where(eq(profiles.userId, id));
  const isApproved = profileTitle === (approved?.profileTitle ?? "");
  if (needsReview(role) && profileTitle && !isApproved) {
    // Saving the same title again, to change something else, keeps any note.
    const [waiting] = await tx
      .select({ profileTitle: profileTitleChanges.profileTitle })
      .from(profileTitleChanges)
      .where(eq(profileTitleChanges.userId, id));
    if (waiting?.profileTitle === profileTitle) return;
    const change = { profileTitle, note: null, submittedAt: new Date() };
    await tx
      .insert(profileTitleChanges)
      .values({ userId: id, ...change })
      .onConflictDoUpdate({ target: profileTitleChanges.userId, set: change });
    return;
  }
  await tx
    .update(profiles)
    .set({ profileTitle: profileTitle || null })
    .where(eq(profiles.userId, id));
  await tx
    .delete(profileTitleChanges)
    .where(eq(profileTitleChanges.userId, id));
}
