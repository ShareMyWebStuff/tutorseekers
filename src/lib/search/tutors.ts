import "server-only";
import { and, count, desc, eq, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { places, profiles, profileSubjects, user } from "@/db/schema";
import { subjectCatalogue } from "@/db/subjects";
import { ukNow, weekdayOf } from "@/lib/availability";
import {
  findPostcode,
  findTown,
  isNear,
  metresFrom,
} from "@/lib/geography/nearby";
import { readPage } from "@/lib/paging";
import { getWeeks } from "@/lib/profile/availability";
import { getPeople, isShown } from "@/lib/profile/public";
import { levelKey, type SubjectCatalogue } from "@/lib/subjects";
import {
  genderNames,
  hasAnyPrice,
  priceRange,
  sortOf,
  subjectSlug,
  timesOfDay,
  wantedWeek,
  type Sort,
  type TutorSearch,
} from "./criteria";

const PAGE_SIZE = 20;

/** Finds tutors. Anyone may search, so it only answers with public details. */
export async function searchTutors(wanted: TutorSearch) {
  const catalogue = await subjectCatalogue();
  const { subject, level } = findTaught(catalogue, wanted);
  const near = wanted.location ? await locate(wanted.location) : null;
  const search: TutorSearch = {
    ...wanted,
    subject: subject ? wanted.subject : null,
    level: level ? wanted.level : null,
  };

  const rates = ratesFor(search, subject?.id, level);
  const where = and(
    isShown,
    eq(user.role, "tutor"),
    search.gender ? eq(profiles.gender, genderNames[search.gender]) : undefined,
    search.base === "uk" ? eq(profiles.countryCode, "GB") : undefined,
    search.base === "international"
      ? sql`${profiles.countryCode} <> 'GB'`
      : undefined,
    search.experience.includes("teacher")
      ? profiles.qualifiedTeacher
      : undefined,
    search.experience.includes("student") ? profiles.inEducation : undefined,
    search.experience.includes("degree") ? profiles.hasDegree : undefined,
    canTeachThere(search, near, rates),
  );
  const matching = () =>
    db
      .select({
        id: user.id,
        inPersonFrom: rates.inPersonFrom,
        inPersonTo: rates.inPersonTo,
        onlineFrom: rates.onlineFrom,
        onlineTo: rates.onlineTo,
      })
      .from(rates)
      .innerJoin(user, eq(user.id, rates.userId))
      .innerJoin(profiles, eq(profiles.userId, rates.userId))
      .leftJoin(places, eq(places.geonameId, profiles.placeId))
      .where(where)
      .orderBy(...orderFor(search, near, rates));

  const page = String(search.page);
  const week = wantedWeek(search);
  const found = week
    ? await keepFree(await matching(), search, week[0]).then((free) =>
        readPage(
          page,
          free.length,
          async (limit, offset) => free.slice(offset, offset + limit),
          PAGE_SIZE,
        ),
      )
    : await readPage(
        page,
        await db
          .select({ total: count() })
          .from(rates)
          .innerJoin(user, eq(user.id, rates.userId))
          .innerJoin(profiles, eq(profiles.userId, rates.userId))
          .leftJoin(places, eq(places.geonameId, profiles.placeId))
          .where(where)
          .then(([{ total }]) => total),
        (limit, offset) => matching().limit(limit).offset(offset),
        PAGE_SIZE,
      );

  const people = await getPeople(found.items.map(({ id }) => id));
  return {
    search: { ...search, page: found.page },
    catalogue,
    subject,
    levelName: level?.name ?? null,
    near,
    total: found.total,
    page: found.page,
    pages: found.pages,
    items: found.items.flatMap(({ id, ...rates }) => {
      const person = people.get(id);
      return person ? [{ ...person, ...rates }] : [];
    }),
  };
}
export type TutorResults = Awaited<ReturnType<typeof searchTutors>>;
export type FoundTutor = TutorResults["items"][number];

/** The subject and level in an address, if we have them. */
function findTaught(
  { subjects, levelGroups }: SubjectCatalogue,
  wanted: TutorSearch,
) {
  const subject =
    subjects.find(({ name }) => subjectSlug(name) === wanted.subject) ?? null;
  const level =
    levelGroups
      .filter(({ code }) => !subject || subject.groupCodes.includes(code))
      .flatMap(({ code, levels }) =>
        levels.map((level) => ({ groupCode: code, ...level })),
      )
      .find(
        ({ groupCode, position }) =>
          levelKey(groupCode, position) === wanted.level,
      ) ?? null;
  return { subject, level };
}

/** Where someone typed. No position if we do not know it. */
async function locate(text: string) {
  const postcode = await findPostcode(text);
  if (postcode.status === "found") {
    return { label: postcode.matched, location: postcode.location };
  }
  const town = await findTown(text);
  return town ?? { label: text, location: null };
}
type Near = Awaited<ReturnType<typeof locate>> | null;

/** What each tutor charges for the subject and level, or for anything. */
function ratesFor(
  search: TutorSearch,
  subjectId: number | undefined,
  level: { groupCode: string; position: number } | null,
) {
  const { inPersonPence, onlinePence } = profileSubjects;
  const isPriced = (rate: typeof inPersonPence | typeof onlinePence) => {
    const from = sql`${rate} >= ${search.minPrice * 100}`;
    return search.maxPrice < priceRange.max
      ? sql`(${from} AND ${rate} <= ${search.maxPrice * 100})`
      : from;
  };
  const from = (rate: typeof inPersonPence | typeof onlinePence) =>
    sql<number | null>`min(nullif(${rate}, 0))`;
  const to = (rate: typeof inPersonPence | typeof onlinePence) =>
    sql<number | null>`max(nullif(${rate}, 0))`;
  return db
    .select({
      userId: profileSubjects.userId,
      inPersonFrom: from(inPersonPence).as("in_person_from"),
      inPersonTo: to(inPersonPence).as("in_person_to"),
      onlineFrom: from(onlinePence).as("online_from"),
      onlineTo: to(onlinePence).as("online_to"),
    })
    .from(profileSubjects)
    .where(
      and(
        subjectId ? eq(profileSubjects.subjectId, subjectId) : undefined,
        level ? eq(profileSubjects.groupCode, level.groupCode) : undefined,
        level ? eq(profileSubjects.position, level.position) : undefined,
      ),
    )
    .groupBy(profileSubjects.userId)
    .having(
      hasAnyPrice(search)
        ? undefined
        : search.isOnline
          ? sql`bool_or(${isPriced(onlinePence)})`
          : sql`bool_or(${isPriced(onlinePence)} OR ${isPriced(inPersonPence)})`,
    )
    .as("rates");
}
type Rates = ReturnType<typeof ratesFor>;

/**
 * Nearby tutors who teach in person, and everyone who teaches online. Always
 * measured from the tutor's town: measuring from their postcode would let
 * someone work out where they live by searching from several places.
 */
function canTeachThere(
  { isOnline }: TutorSearch,
  near: Near,
  rates: Rates,
): SQL | undefined {
  const teachesOnline = sql`${rates.onlineFrom} IS NOT NULL`;
  if (isOnline) return teachesOnline;
  if (!near) return undefined;
  if (!near.location) return teachesOnline;
  return sql`(${teachesOnline} OR ${isNear(near.location, places.location)})`;
}

function orderFor(search: TutorSearch, near: Near, rates: Rates): SQL[] {
  const lowest = search.isOnline
    ? sql`${rates.onlineFrom}`
    : sql`least(${rates.inPersonFrom}, ${rates.onlineFrom})`;
  const recent = sql`coalesce(${profiles.lastOnlineAt}, ${profiles.createdAt}) DESC`;
  const first: Record<Sort, SQL[]> = {
    recent: [],
    distance: near?.location
      ? [sql`${metresFrom(near.location)} ASC NULLS LAST`]
      : [],
    "price-low": [sql`${lowest} ASC`],
    "price-high": [sql`${lowest} DESC`],
  };
  // The ID settles ties, so nobody is on two pages.
  return [...first[sortOf(search)], recent, desc(user.id)];
}

/** Leaves out tutors who are not free at a wanted time in those seven days. */
async function keepFree<T extends { id: string }>(
  tutors: T[],
  { days, times }: TutorSearch,
  first: string,
): Promise<T[]> {
  const weeks = await getWeeks(
    tutors.map(({ id }) => id),
    first,
  );
  const wanted = timesOfDay.filter(({ value }) => times.includes(value));
  const now = ukNow();
  return tutors.filter(({ id }) =>
    weeks
      .get(id)
      ?.some(
        ({ date, windows }) =>
          days.includes(weekdayOf(date)) &&
          windows.some(
            ({ startTime, endTime, isAway }) =>
              !isAway &&
              `${date} ${endTime}` > now &&
              wanted.some(
                ({ start, end }) => startTime < end && endTime > start,
              ),
          ),
      ),
  );
}
