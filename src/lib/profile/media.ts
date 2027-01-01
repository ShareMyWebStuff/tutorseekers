import "server-only";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { profileMedia, profiles } from "@/db/schema";
import { mediaRules, type MediaKind } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import type { ReviewStatus } from "./read";

/** Where the file is kept. */
export const fileKey = (media: { id: string; kind: string; userId: string }) =>
  `${media.kind}/${media.userId}/${media.id}`;

export const mediaUrl = (id: string) => `/api/media/${id}`;

export type OwnMedia = {
  id: string;
  kind: MediaKind;
  status: ReviewStatus;
  /** Why an admin turned it down. */
  note: string | null;
  isActive: boolean;
};

/** Someone's own photos and videos, oldest first, checked or not. */
export async function getOwnMedia(userId: string): Promise<OwnMedia[]> {
  const rows = await db
    .select()
    .from(profileMedia)
    .where(eq(profileMedia.userId, userId))
    .orderBy(asc(profileMedia.submittedAt), asc(profileMedia.id));
  return rows.map(({ id, kind, approvedAt, note, isActive }) => ({
    id,
    kind,
    status: approvedAt ? "verified" : note ? "rejected" : "pending",
    note,
    isActive,
  }));
}

/** One of someone's own, by its ID. */
export async function findOwnMedia(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(profileMedia)
    .where(and(eq(profileMedia.id, id), eq(profileMedia.userId, userId)));
  return row ?? null;
}

export async function hasRoom(userId: string, kind: MediaKind) {
  const count = await db.$count(
    profileMedia,
    and(eq(profileMedia.userId, userId), eq(profileMedia.kind, kind)),
  );
  return count < mediaRules[kind].limit;
}

/** Answers false if they already have as many as they may. */
export async function addMedia(
  media: Pick<
    typeof profileMedia.$inferInsert,
    "userId" | "kind" | "contentType"
  > & { id: string },
): Promise<boolean> {
  const { userId, kind } = media;
  return db.transaction(async (tx) => {
    // One at a time for each person, so two uploads cannot both take the last place.
    await tx
      .select({ id: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .for("update");
    const count = await tx.$count(
      profileMedia,
      and(eq(profileMedia.userId, userId), eq(profileMedia.kind, kind)),
    );
    if (count >= mediaRules[kind].limit) return false;
    await tx.insert(profileMedia).values(media);
    return true;
  });
}

/** Chooses the one others see, or none. Only approved ones can be chosen. */
export async function setActiveMedia(
  userId: string,
  { kind, id }: { kind: MediaKind; id: string | null },
): Promise<boolean> {
  return db.transaction(async (tx) => {
    const own = and(
      eq(profileMedia.userId, userId),
      eq(profileMedia.kind, kind),
    );
    if (id) {
      const [chosen] = await tx
        .select({ id: profileMedia.id })
        .from(profileMedia)
        .where(
          and(own, eq(profileMedia.id, id), isNotNull(profileMedia.approvedAt)),
        )
        .for("update");
      if (!chosen) return false;
    }
    await tx
      .update(profileMedia)
      .set({ isActive: false })
      .where(and(own, eq(profileMedia.isActive, true)));
    if (id) {
      await tx
        .update(profileMedia)
        .set({ isActive: true })
        .where(and(own, eq(profileMedia.id, id)));
    }
    return true;
  });
}

export async function removeMedia(
  userId: string,
  { id }: { id: string },
): Promise<void> {
  const media = await findOwnMedia(userId, id);
  if (!media) return;
  const store = fileStore();
  if (!store) throw new Error("File storage is not set up");
  // The file goes first. If that fails, it stays listed and can be tried again.
  await store.remove(fileKey(media));
  await db.delete(profileMedia).where(eq(profileMedia.id, media.id));
}
