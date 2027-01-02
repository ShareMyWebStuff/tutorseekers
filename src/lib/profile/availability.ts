import "server-only";
import { and, asc, eq, gt, inArray, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { profiles, tutorAvailability, timeOff } from "@/db/schema";
import {
  MAX_AVAILABILITY,
  MAX_TIME_OFF,
  overlaps,
  ukNow,
  weekOf,
  type Availability,
  type AvailabilityDay,
  type AvailabilityInput,
  type TimeOff,
  type TimeOffInput,
} from "@/lib/availability";

type Connection = Pick<typeof db, "select">;

/** Everything a tutor has entered, by start date. */
export async function getAvailability(
  userId: string,
  from: Connection = db,
): Promise<Availability[]> {
  const rows = await readAvailability(
    eq(tutorAvailability.userId, userId),
    from,
  );
  return rows.map(({ entry }) => entry);
}

async function readAvailability(whose: SQL, from: Connection = db) {
  const rows = await from
    .select({
      userId: tutorAvailability.userId,
      id: tutorAvailability.id,
      startDate: tutorAvailability.startDate,
      endDate: tutorAvailability.endDate,
      weekdays: tutorAvailability.weekdays,
      startTime: tutorAvailability.startTime,
      endTime: tutorAvailability.endTime,
      bookingMode: tutorAvailability.bookingMode,
    })
    .from(tutorAvailability)
    .where(whose)
    .orderBy(
      asc(tutorAvailability.startDate),
      asc(tutorAvailability.startTime),
      asc(tutorAvailability.id),
    );
  return rows.map(({ userId, ...row }) => ({
    userId,
    entry: {
      ...row,
      // The database adds seconds.
      startTime: row.startTime.slice(0, 5),
      endTime: row.endTime.slice(0, 5),
    },
  }));
}

/** The seven days from a date, for each tutor who has any availability. */
export async function getWeeks(
  userIds: string[],
  first: string,
): Promise<Map<string, AvailabilityDay[]>> {
  if (userIds.length === 0) return new Map();
  const [available, away] = await Promise.all([
    readAvailability(inArray(tutorAvailability.userId, userIds)),
    readTimeOff(inArray(timeOff.userId, userIds)),
  ]);
  const awayOf = Map.groupBy(away, ({ userId }) => userId);
  return new Map(
    [...Map.groupBy(available, ({ userId }) => userId)].map(
      ([userId, rows]) => [
        userId,
        weekOf(
          first,
          rows.map(({ entry }) => entry),
          (awayOf.get(userId) ?? []).map(({ entry }) => entry),
        ),
      ],
    ),
  );
}

/** Answers with a message if it cannot be saved. */
export async function saveAvailability(
  userId: string,
  { id, ...values }: AvailabilityInput,
): Promise<string | void> {
  return db.transaction(async (tx) => {
    await lock(tx, userId);
    const existing = await getAvailability(userId, tx);
    if (id && !existing.some((each) => each.id === id)) {
      return "That availability has been deleted.";
    }
    if (!id && existing.length >= MAX_AVAILABILITY) {
      return `You can have up to ${MAX_AVAILABILITY}. Please delete one first.`;
    }
    if (existing.some((each) => each.id !== id && overlaps(each, values))) {
      return "This overlaps availability you already have. Please change the days or times.";
    }
    if (id) {
      await tx
        .update(tutorAvailability)
        .set(values)
        .where(eq(tutorAvailability.id, id));
    } else {
      await tx.insert(tutorAvailability).values({ ...values, userId });
    }
  });
}

export async function removeAvailability(
  userId: string,
  { id }: { id: string },
): Promise<void> {
  await db
    .delete(tutorAvailability)
    .where(
      and(eq(tutorAvailability.id, id), eq(tutorAvailability.userId, userId)),
    );
}

/**
 * Someone's own holidays and illness that have not ended. The notes can be
 * about their health, so only ever show them to that person.
 */
export async function getTimeOff(
  userId: string,
  from: Connection = db,
): Promise<TimeOff[]> {
  const rows = await readTimeOff(eq(timeOff.userId, userId), from);
  return rows.map(({ entry }) => entry);
}

/** Includes the notes, so never pass these rows on. */
async function readTimeOff(whose: SQL, from: Connection = db) {
  const rows = await from
    .select({
      userId: timeOff.userId,
      id: timeOff.id,
      startsAt: timeOff.startsAt,
      endsAt: timeOff.endsAt,
      note: timeOff.note,
    })
    .from(timeOff)
    .where(and(whose, gt(timeOff.endsAt, ukNow())))
    .orderBy(asc(timeOff.startsAt), asc(timeOff.id));
  return rows.map(({ userId, startsAt, endsAt, ...row }) => ({
    userId,
    entry: {
      ...row,
      startDate: startsAt.slice(0, 10),
      startTime: startsAt.slice(11, 16),
      endDate: endsAt.slice(0, 10),
      endTime: endsAt.slice(11, 16),
    },
  }));
}

/** Answers with a message if it cannot be saved. */
export async function addTimeOff(
  userId: string,
  { startDate, startTime, endDate, endTime, note }: TimeOffInput,
): Promise<string | void> {
  return db.transaction(async (tx) => {
    await lock(tx, userId);
    if ((await getTimeOff(userId, tx)).length >= MAX_TIME_OFF) {
      return `You can have up to ${MAX_TIME_OFF}. Please delete one first.`;
    }
    await tx.insert(timeOff).values({
      userId,
      startsAt: `${startDate} ${startTime}`,
      endsAt: `${endDate} ${endTime}`,
      note,
    });
  });
}

export async function removeTimeOff(
  userId: string,
  { id }: { id: string },
): Promise<void> {
  await db
    .delete(timeOff)
    .where(and(eq(timeOff.id, id), eq(timeOff.userId, userId)));
}

/** One change at a time for each person, so nothing slips past the checks. */
const lock = (tx: Connection, userId: string) =>
  tx
    .select({ id: profiles.userId })
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .for("update");
