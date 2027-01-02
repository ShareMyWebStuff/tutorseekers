import "server-only";
import { and, count, desc, eq, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { favourites, user } from "@/db/schema";
import { readPage } from "@/lib/paging";
import type { Role } from "@/lib/roles";
import { getPeople, isShown, type Viewer } from "./public";
import type { FavouriteInput } from "./schema";

/** Tutors see who saved them instead, so they cannot save anyone. */
export const favouriteRoles: readonly Role[] = ["parent", "student", "admin"];

export const canFavourite = (viewer: Viewer): boolean =>
  viewer !== null && favouriteRoles.includes(viewer.role);

/** Answers with a message if there is no such tutor to save. */
export async function setFavourite(
  userId: string,
  { tutorId, isFavourite }: FavouriteInput,
): Promise<string | void> {
  if (!isFavourite) {
    await db
      .delete(favourites)
      .where(
        and(eq(favourites.userId, userId), eq(favourites.tutorId, tutorId)),
      );
    return;
  }
  const [tutor] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, tutorId), eq(user.role, "tutor"), isShown));
  if (!tutor) return "This tutor is no longer here.";
  await db.insert(favourites).values({ userId, tutorId }).onConflictDoNothing();
}

/** Which of these tutors someone has saved. */
export async function findFavourites(
  userId: string,
  tutorIds: string[],
): Promise<Set<string>> {
  if (tutorIds.length === 0) return new Set();
  const rows = await db
    .select({ tutorId: favourites.tutorId })
    .from(favourites)
    .where(
      and(eq(favourites.userId, userId), inArray(favourites.tutorId, tutorIds)),
    );
  return new Set(rows.map(({ tutorId }) => tutorId));
}

/** The tutors someone has saved, the latest first. */
export const getSavedTutors = (userId: string, page: unknown) =>
  list(
    favourites.tutorId,
    and(eq(favourites.userId, userId), eq(user.role, "tutor")),
    page,
  );

/** The parents and students who have saved a tutor, the latest first. */
export const getSavedBy = (tutorId: string, page: unknown) =>
  list(
    favourites.userId,
    and(
      eq(favourites.tutorId, tutorId),
      inArray(user.role, ["parent", "student"]),
    ),
    page,
  );

async function list(
  who: typeof favourites.tutorId | typeof favourites.userId,
  whose: SQL | undefined,
  page: unknown,
) {
  const where = and(whose, isShown);
  const [{ total }] = await db
    .select({ total: count() })
    .from(favourites)
    .innerJoin(user, eq(user.id, who))
    .where(where);
  const { items, ...rest } = await readPage(page, total, (limit, offset) =>
    db
      .select({ id: user.id, savedAt: favourites.createdAt })
      .from(favourites)
      .innerJoin(user, eq(user.id, who))
      .where(where)
      .orderBy(desc(favourites.createdAt), desc(user.id))
      .limit(limit)
      .offset(offset),
  );
  const people = await getPeople(items.map(({ id }) => id));
  return {
    ...rest,
    items: items.flatMap(({ id, savedAt }) => {
      const person = people.get(id);
      return person ? [{ person, savedAt }] : [];
    }),
  };
}
export type Favourites = Awaited<ReturnType<typeof list>>;
