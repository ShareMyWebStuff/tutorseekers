import { lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { requestLimits } from "@/db/schema";

/**
 * Counts a request and says whether it is allowed. Kept in the database, so
 * limits survive restarts and are shared by every copy of the server.
 */
export async function allowRequest(
  key: string,
  { max, seconds }: { max: number; seconds: number },
): Promise<boolean> {
  const expired = sql`${requestLimits.windowStart} <= now() - make_interval(secs => ${seconds})`;
  const [row] = await db
    .insert(requestLimits)
    .values({ key, windowStart: sql`now()`, count: 1 })
    .onConflictDoUpdate({
      target: requestLimits.key,
      set: {
        count: sql`CASE WHEN ${expired} THEN 1 ELSE ${requestLimits.count} + 1 END`,
        windowStart: sql`CASE WHEN ${expired} THEN now() ELSE ${requestLimits.windowStart} END`,
      },
    })
    .returning({ count: requestLimits.count });

  // Keys can hold an internet address, so do not keep them for long.
  if (Math.random() < 0.01) {
    await db
      .delete(requestLimits)
      .where(lt(requestLimits.windowStart, sql`now() - interval '1 day'`));
  }
  return row.count <= max;
}
