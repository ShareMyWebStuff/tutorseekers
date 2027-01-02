import "server-only";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { profileVisits, user } from "@/db/schema";
import { readPage } from "@/lib/paging";
import { getPeople, isShown, type Viewer } from "./public";

/** Keeps the last time someone looked at a tutor. Their own page is ignored. */
export async function recordVisit(
  viewer: Viewer,
  owner: { id: string; role: string },
): Promise<void> {
  if (!viewer || viewer.id === owner.id || owner.role !== "tutor") return;
  await db
    .insert(profileVisits)
    .values({ visitorId: viewer.id, tutorId: owner.id })
    .onConflictDoUpdate({
      target: [profileVisits.visitorId, profileVisits.tutorId],
      set: { visitedAt: sql`now()` },
    });
}

export type VisitsView = "viewed-you" | "visited";

const daysAgo = (days: number) => sql`now() - make_interval(days => ${days})`;

const isInView = {
  // Admins are left out by `isShown`.
  "viewed-you": (userId: string) =>
    and(eq(profileVisits.tutorId, userId), isShown),
  visited: (userId: string) =>
    and(eq(profileVisits.visitorId, userId), eq(user.role, "tutor"), isShown),
};

/** The other person in each visit. */
const other = (view: VisitsView) =>
  eq(
    user.id,
    view === "visited" ? profileVisits.tutorId : profileVisits.visitorId,
  );

async function countVisits(userId: string, view: VisitsView, days: number) {
  const [row] = await db
    .select({ total: count() })
    .from(profileVisits)
    .innerJoin(user, other(view))
    .where(
      and(isInView[view](userId), gte(profileVisits.visitedAt, daysAgo(days))),
    );
  return row.total;
}

/**
 * The last 30 days of visits, the latest first. Only tutors can see who looked
 * at them. Everyone else sees the tutors they looked at.
 */
export async function getVisits(
  viewer: NonNullable<Viewer>,
  wanted: { view?: unknown; page?: unknown },
) {
  const isTutor = viewer.role === "tutor";
  const [viewedYou, visited, thisWeek] = await Promise.all([
    isTutor ? countVisits(viewer.id, "viewed-you", 30) : 0,
    countVisits(viewer.id, "visited", 30),
    isTutor ? countVisits(viewer.id, "viewed-you", 7) : 0,
  ]);
  const view: VisitsView =
    !isTutor || (wanted.view === "visited" && visited > 0)
      ? "visited"
      : "viewed-you";
  const { items, ...rest } = await readPage(
    wanted.page,
    view === "visited" ? visited : viewedYou,
    (limit, offset) =>
      db
        .select({ id: user.id, visitedAt: profileVisits.visitedAt })
        .from(profileVisits)
        .innerJoin(user, other(view))
        .where(
          and(
            isInView[view](viewer.id),
            gte(profileVisits.visitedAt, daysAgo(30)),
          ),
        )
        .orderBy(desc(profileVisits.visitedAt), desc(user.id))
        .limit(limit)
        .offset(offset),
  );
  const people = await getPeople(items.map(({ id }) => id));
  return {
    ...rest,
    view,
    counts: { viewedYou, visited, thisWeek },
    items: items.flatMap(({ id, visitedAt }) => {
      const person = people.get(id);
      return person ? [{ person, visitedAt }] : [];
    }),
  };
}
export type Visits = Awaited<ReturnType<typeof getVisits>>;
