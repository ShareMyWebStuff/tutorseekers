import "server-only";
import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";

/** Saved at most every five minutes, to spare the database. */
export async function recordOnline(userId: string): Promise<void> {
  await db
    .update(profiles)
    .set({
      lastOnlineAt: sql`now()`,
      // They have not changed anything.
      updatedAt: sql`${profiles.updatedAt}`,
    })
    .where(
      and(
        eq(profiles.userId, userId),
        or(
          isNull(profiles.lastOnlineAt),
          lt(profiles.lastOnlineAt, sql`now() - interval '5 minutes'`),
        ),
      ),
    );
}
