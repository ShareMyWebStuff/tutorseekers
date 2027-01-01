import { z } from "zod";
import type { RealtimeConnection } from "@/lib/realtime/settings";

/** One for each icon in the header. */
export const notificationKinds = ["message", "booking"] as const;
export type NotificationKind = (typeof notificationKinds)[number];

export type NotificationItem = {
  id: number;
  title: string;
  body: string | null;
  href: string | null;
};

export type NotificationList = {
  unread: number;
  /** The newest few. */
  items: NotificationItem[];
};

export type NotificationsResponse = Record<
  NotificationKind,
  NotificationList
> & { live: RealtimeConnection | null };

const id = z.int().positive().max(2_147_483_647);

/** One notification, or everything of a kind up to the newest one shown. */
export const markReadSchema = z.union([
  z.strictObject({ id }),
  z.strictObject({ kind: z.enum(notificationKinds), upTo: id }),
]);
export type MarkRead = z.infer<typeof markReadSchema>;
