import "server-only";
import { and, asc, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { profiles, tutorAvailability, timeOff } from "@/db/schema";
import {
  MAX_AVAILABILITY,
  MAX_TIME_OFF,
  overlaps,
  ukNow,
  type Availability,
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
  const rows = await from
    .select({
      id: tutorAvailability.id,
      startDate: tutorAvailability.startDate,
      endDate: tutorAvailability.endDate,
      weekdays: tutorAvailability.weekdays,
      startTime: tutorAvailability.startTime,
      endTime: tutorAvailability.endTime,
      bookingMode: tutorAvailability.bookingMode,
    })
    .from(tutorAvailability)
    .where(eq(tutorAvailability.userId, userId))
    .orderBy(
      asc(tutorAvailability.startDate),
      asc(tutorAvailability.startTime),
      asc(tutorAvailability.id),
    );
  return rows.map((row) => ({
    ...row,
    // The database adds seconds.
    startTime: row.startTime.slice(0, 5),
    endTime: row.endTime.slice(0, 5),
  }));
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
  const rows = await from
    .select({
      id: timeOff.id,
      startsAt: timeOff.startsAt,
      endsAt: timeOff.endsAt,
      note: timeOff.note,
    })
    .from(timeOff)
    .where(and(eq(timeOff.userId, userId), gt(timeOff.endsAt, ukNow())))
    .orderBy(asc(timeOff.startsAt), asc(timeOff.id));
  return rows.map(({ startsAt, endsAt, ...row }) => ({
    ...row,
    startDate: startsAt.slice(0, 10),
    startTime: startsAt.slice(11, 16),
    endDate: endsAt.slice(0, 10),
    endTime: endsAt.slice(11, 16),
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
