import { and, count, desc, eq, isNull, lte } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { announce } from "@/lib/realtime/server";
import type {
  MarkRead,
  NotificationKind,
  NotificationList,
} from "./notification-types";

const SHOWN = 5;

/**
 * Saves a notification and shows it at once on any page the person has open.
 * Call it after your own changes are saved, never inside a transaction.
 * Keep private details, such as a postcode or address, out of the words.
 */
export async function notify(notification: {
  userId: string;
  kind: NotificationKind;
  title: string;
  body?: string;
  /** A page on this site. */
  href?: `/${string}`;
}): Promise<void> {
  await db.insert(notifications).values(notification);
  await announce(notification.userId);
}

const unread = (userId: string, kind: NotificationKind) =>
  and(
    eq(notifications.userId, userId),
    eq(notifications.kind, kind),
    isNull(notifications.readAt),
  );

export async function unreadNotifications(
  userId: string,
  kind: NotificationKind,
): Promise<NotificationList> {
  const [[total], items] = await Promise.all([
    db
      .select({ unread: count() })
      .from(notifications)
      .where(unread(userId, kind)),
    db
      .select({
        id: notifications.id,
        title: notifications.title,
        body: notifications.body,
        href: notifications.href,
      })
      .from(notifications)
      .where(unread(userId, kind))
      .orderBy(desc(notifications.id))
      .limit(SHOWN),
  ]);
  return { unread: total.unread, items };
}

/** Only ever changes the person's own. Their other open pages update too. */
export async function markRead(userId: string, what: MarkRead): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(
      "id" in what
        ? and(
            eq(notifications.userId, userId),
            eq(notifications.id, what.id),
            isNull(notifications.readAt),
          )
        : and(unread(userId, what.kind), lte(notifications.id, what.upTo)),
    );
  await announce(userId);
}

/** Deletes what someone was told about a page, once they have seen to it. */
export async function clearNotifications(
  userId: string,
  href: `/${string}`,
): Promise<void> {
  const cleared = await db
    .delete(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.href, href)))
    .returning({ id: notifications.id });
  if (cleared.length > 0) await announce(userId);
}
