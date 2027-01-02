import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  isNull,
  lte,
  not,
  notExists,
  or,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages, profiles, user } from "@/db/schema";
import { clearNotifications, notify } from "@/lib/notifications";
import { getPublicProfile } from "@/lib/profile/public";
import { announce } from "@/lib/realtime/server";
import type { CurrentUser } from "@/lib/session";
import { shortTimeLabel, timeLabel } from "./labels";

/**
 * Conversations between two people. Each has their own copy of every message:
 * deleting a conversation only removes it for them, and it is gone for good
 * once both have. Only pick details here that the other person may know: a
 * preferred name and town, never an email address or full name.
 */

const PREVIEW_MAX = 140;

export const conversationPath = (id: string) =>
  `/member/messages?thread=${id}` as const;

/** Messages this person sent or received and has not deleted. */
const visibleTo = (userId: string) =>
  or(
    and(eq(messages.senderId, userId), not(messages.deletedBySender)),
    and(eq(messages.recipientId, userId), not(messages.deletedByRecipient)),
  );

const unreadBy = (userId: string) =>
  and(
    eq(messages.recipientId, userId),
    isNull(messages.readAt),
    not(messages.deletedByRecipient),
  );

const isMember = (userId: string) =>
  or(
    eq(conversations.starterId, userId),
    eq(conversations.recipientId, userId),
  );

const otherId = (userId: string) =>
  sql<string>`CASE WHEN ${conversations.starterId} = ${userId} THEN ${conversations.recipientId} ELSE ${conversations.starterId} END`;

const nameOf = sql<string>`coalesce(${profiles.preferredName}, 'TutorSeekers member')`;

/** Someone's conversations, the one with the latest message first. */
export async function getInbox(userId: string) {
  const latest = db
    .selectDistinctOn([messages.conversationId], {
      conversationId: messages.conversationId,
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .where(visibleTo(userId))
    .orderBy(messages.conversationId, desc(messages.id))
    .as("latest");
  const unread = db
    .select({
      conversationId: messages.conversationId,
      total: count().as("total"),
    })
    .from(messages)
    .where(unreadBy(userId))
    .groupBy(messages.conversationId)
    .as("unread");

  const rows = await db
    .select({
      id: conversations.id,
      name: nameOf,
      latestMessage: latest.body,
      latestAt: latest.createdAt,
      unread: sql<number>`coalesce(${unread.total}, 0)`.mapWith(Number),
    })
    .from(conversations)
    .innerJoin(latest, eq(latest.conversationId, conversations.id))
    .leftJoin(unread, eq(unread.conversationId, conversations.id))
    .leftJoin(profiles, eq(profiles.userId, otherId(userId)))
    .where(isMember(userId))
    .orderBy(desc(latest.id));
  return rows.map(({ latestAt, ...row }) => ({
    ...row,
    latestAtLabel: shortTimeLabel(latestAt),
  }));
}
export type InboxItem = Awaited<ReturnType<typeof getInbox>>[number];

/** Null unless this person is part of it and has not deleted it. */
export async function getConversation(userId: string, id: string) {
  const [found] = await db
    .select({
      id: conversations.id,
      name: nameOf,
      // Admins' towns are not shown anywhere else either.
      town: sql<
        string | null
      >`CASE WHEN ${user.role} = 'admin' THEN NULL ELSE ${profiles.town} END`,
    })
    .from(conversations)
    .innerJoin(user, eq(user.id, otherId(userId)))
    .leftJoin(profiles, eq(profiles.userId, user.id))
    .where(and(eq(conversations.id, id), isMember(userId)));
  if (!found) return null;
  const rows = await db
    .select({
      id: messages.id,
      body: messages.body,
      createdAt: messages.createdAt,
      isMine: sql<boolean>`${messages.senderId} = ${userId}`,
      readAt: messages.readAt,
    })
    .from(messages)
    .where(and(eq(messages.conversationId, id), visibleTo(userId)))
    .orderBy(asc(messages.id));
  if (rows.length === 0) return null;
  return {
    ...found,
    messages: rows.map(({ createdAt, readAt, ...message }) => ({
      ...message,
      sentAtLabel: timeLabel(createdAt),
      isRead: readAt !== null,
    })),
  };
}
export type Conversation = NonNullable<
  Awaited<ReturnType<typeof getConversation>>
>;

type Sent = { conversationId: string } | { problem: string };
type Sender = Pick<CurrentUser, "id" | "role">;

const NOT_FOUND = "This conversation could not be found.";
const NOT_ACCEPTING = "This account is not currently accepting messages.";

/** Starts a new conversation with a tutor whose profile the sender can see. */
export async function startConversation(
  sender: Sender,
  tutorId: string,
  message: string,
): Promise<Sent> {
  if (sender.id === tutorId) {
    return { problem: "You cannot message your own tutor profile." };
  }
  const tutor = await getPublicProfile(sender, tutorId);
  if (tutor?.role !== "tutor") return { problem: NOT_ACCEPTING };

  const conversationId = await db.transaction(async (tx) => {
    const [{ id }] = await tx
      .insert(conversations)
      .values({ starterId: sender.id, recipientId: tutorId })
      .returning({ id: conversations.id });
    await tx.insert(messages).values({
      conversationId: id,
      senderId: sender.id,
      recipientId: tutorId,
      body: message,
    });
    return id;
  });
  await tell(tutorId, sender.id, conversationId, message);
  return { conversationId };
}

/** Adds to a conversation the sender can see. */
export async function reply(
  senderId: string,
  conversationId: string,
  message: string,
): Promise<Sent> {
  const outcome = await db.transaction(async (tx) => {
    // Held until the message is saved, so it cannot be deleted meanwhile.
    const [conversation] = await tx
      .select({ recipientId: otherId(senderId) })
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), isMember(senderId)))
      .for("update");
    if (!conversation) return { problem: NOT_FOUND };
    const { recipientId } = conversation;
    const [seen] = await tx
      .select({ id: messages.id })
      .from(messages)
      .where(
        and(eq(messages.conversationId, conversationId), visibleTo(senderId)),
      )
      .limit(1);
    if (!seen) return { problem: NOT_FOUND };
    const [recipient] = await tx
      .select({ banned: user.banned })
      .from(user)
      .where(eq(user.id, recipientId));
    if (!recipient || recipient.banned) return { problem: NOT_ACCEPTING };
    await tx
      .insert(messages)
      .values({ conversationId, senderId, recipientId, body: message });
    return { recipientId };
  });
  if (outcome.problem !== undefined) return { problem: outcome.problem };
  await tell(outcome.recipientId, senderId, conversationId, message);
  return { conversationId };
}

/** Shows the message under the recipient's message icon. */
async function tell(
  recipientId: string,
  senderId: string,
  conversationId: string,
  message: string,
): Promise<void> {
  const [sender] = await db
    .select({ name: nameOf })
    .from(user)
    .leftJoin(profiles, eq(profiles.userId, user.id))
    .where(eq(user.id, senderId));
  await notify({
    userId: recipientId,
    kind: "message",
    title: sender.name,
    body:
      message.length > PREVIEW_MAX
        ? `${message.slice(0, PREVIEW_MAX).trimEnd()}…`
        : message,
    href: conversationPath(conversationId),
  });
}

/** Call once the messages are on the reader's screen. The sender sees "Seen". */
export async function markConversationRead(
  userId: string,
  { conversationId, upTo }: { conversationId: string; upTo: number },
): Promise<void> {
  const read = await db
    .update(messages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(messages.conversationId, conversationId),
        lte(messages.id, upTo),
        unreadBy(userId),
      ),
    )
    .returning({ senderId: messages.senderId });
  await clearNotifications(userId, conversationPath(conversationId));
  if (read.length > 0) await announce(read[0].senderId);
}

/** Removes it for one person. The other keeps theirs until they delete it. */
export async function removeConversation(
  userId: string,
  conversationId: string,
): Promise<boolean> {
  const isFound = await db.transaction(async (tx) => {
    const [conversation] = await tx
      .select({ id: conversations.id })
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), isMember(userId)))
      .for("update");
    if (!conversation) return false;
    const isHere = eq(messages.conversationId, conversationId);
    await tx
      .update(messages)
      .set({ deletedBySender: true })
      .where(and(isHere, eq(messages.senderId, userId)));
    await tx
      .update(messages)
      .set({ deletedByRecipient: true })
      .where(and(isHere, eq(messages.recipientId, userId)));
    await tx
      .delete(messages)
      .where(
        and(isHere, messages.deletedBySender, messages.deletedByRecipient),
      );
    await tx
      .delete(conversations)
      .where(
        and(
          eq(conversations.id, conversationId),
          notExists(
            tx.select({ id: messages.id }).from(messages).where(isHere),
          ),
        ),
      );
    return true;
  });
  // The notifications hold the start of each message.
  if (isFound)
    await clearNotifications(userId, conversationPath(conversationId));
  return isFound;
}
