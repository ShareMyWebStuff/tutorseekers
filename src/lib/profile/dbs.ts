import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { db } from "@/db";
import { dbsCertificates, dbsFiles, profiles } from "@/db/schema";
import { ukToday } from "@/lib/availability";
import { dbsRules } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import type { CurrentUser } from "@/lib/session";
import { dbsValidUntil, type DbsInput } from "./schema";

/**
 * DBS certificates are criminal record checks. Only show one to its tutor or an
 * admin. Everyone else may only know what `hasValidDbs` says.
 */

const fileKey = (userId: string, fileId: string) => `dbs/${userId}/${fileId}`;

export const dbsFileUrl = (fileId: string) => `/api/dbs/${fileId}`;

export type DbsStatus = "pending" | "rejected" | "verified" | "expired";

export type OwnDbs = {
  id: string;
  number: string;
  issuedOn: string;
  validUntil: string;
  status: DbsStatus;
  /** Why an admin turned it down. */
  note: string | null;
  files: { url: string; isPicture: boolean }[];
};

/** A tutor's own certificates, the latest first. */
export async function getOwnDbs(userId: string): Promise<OwnDbs[]> {
  const rows = await db
    .select({ certificate: dbsCertificates, file: dbsFiles })
    .from(dbsCertificates)
    .innerJoin(dbsFiles, eq(dbsFiles.certificateId, dbsCertificates.id))
    .where(eq(dbsCertificates.userId, userId))
    .orderBy(
      desc(dbsCertificates.issuedOn),
      desc(dbsCertificates.submittedAt),
      asc(dbsCertificates.id),
      asc(dbsFiles.position),
    );
  const found = new Map<string, OwnDbs>();
  for (const { certificate, file } of rows) {
    const { id, number, issuedOn, approvedAt, note } = certificate;
    const validUntil = dbsValidUntil(issuedOn);
    const entry = found.get(id) ?? {
      id,
      number,
      issuedOn,
      validUntil,
      status: note
        ? "rejected"
        : validUntil < ukToday()
          ? "expired"
          : approvedAt
            ? "verified"
            : "pending",
      note,
      files: [],
    };
    entry.files.push({
      url: dbsFileUrl(file.id),
      isPicture: file.contentType.startsWith("image/"),
    });
    found.set(id, entry);
  }
  return [...found.values()];
}

/** Whether an admin has approved one that is still in date. */
export const hasValidDbs = (certificates: Pick<OwnDbs, "status">[]) =>
  certificates.some(({ status }) => status === "verified");

/** Which of these tutors `hasValidDbs` is true for. */
export async function findDbsVerified(userIds: string[]): Promise<Set<string>> {
  const rows = await db
    .select({
      userId: dbsCertificates.userId,
      issuedOn: dbsCertificates.issuedOn,
    })
    .from(dbsCertificates)
    .where(
      and(
        inArray(dbsCertificates.userId, userIds),
        isNotNull(dbsCertificates.approvedAt),
        isNull(dbsCertificates.note),
      ),
    );
  const today = ukToday();
  return new Set(
    rows
      .filter(({ issuedOn }) => dbsValidUntil(issuedOn) >= today)
      .map(({ userId }) => userId),
  );
}

/** One page of a certificate, for its tutor or an admin. */
export async function findDbsFile(
  viewer: Pick<CurrentUser, "id" | "role">,
  fileId: string,
) {
  const [row] = await db
    .select({
      userId: dbsCertificates.userId,
      contentType: dbsFiles.contentType,
    })
    .from(dbsFiles)
    .innerJoin(dbsCertificates, eq(dbsCertificates.id, dbsFiles.certificateId))
    .where(eq(dbsFiles.id, fileId));
  if (!row) return null;
  if (viewer.id !== row.userId && viewer.role !== "admin") return null;
  return {
    key: fileKey(row.userId, fileId),
    contentType: row.contentType,
  };
}

/** Answers false if they already have as many as they may. */
export async function addDbs(
  userId: string,
  input: DbsInput,
  pages: Blob[],
): Promise<boolean> {
  const store = fileStore();
  if (!store) throw new Error("File storage is not set up");
  const files = pages.map((page) => ({ id: randomUUID(), page }));
  let isSaved = false;
  try {
    for (const { id, page } of files)
      await store.put(fileKey(userId, id), page);
    isSaved = await db.transaction(async (tx) => {
      // One at a time for each person, so the limit holds.
      await tx
        .select({ id: profiles.userId })
        .from(profiles)
        .where(eq(profiles.userId, userId))
        .for("update");
      const count = await tx.$count(
        dbsCertificates,
        eq(dbsCertificates.userId, userId),
      );
      if (count >= dbsRules.limit) return false;
      const [certificate] = await tx
        .insert(dbsCertificates)
        .values({ userId, ...input, submittedAt: new Date() })
        .returning({ id: dbsCertificates.id });
      await tx.insert(dbsFiles).values(
        files.map(({ id, page }, position) => ({
          id,
          certificateId: certificate.id,
          position,
          contentType: page.type,
        })),
      );
      return true;
    });
    return isSaved;
  } finally {
    if (!isSaved) {
      await Promise.allSettled(
        files.map(({ id }) => store.remove(fileKey(userId, id))),
      );
    }
  }
}

export async function removeDbs(
  userId: string,
  { id }: { id: string },
): Promise<void> {
  const own = and(
    eq(dbsCertificates.id, id),
    eq(dbsCertificates.userId, userId),
  );
  const files = await db
    .select({ id: dbsFiles.id })
    .from(dbsFiles)
    .innerJoin(dbsCertificates, eq(dbsCertificates.id, dbsFiles.certificateId))
    .where(own);
  if (files.length === 0) return;
  const store = fileStore();
  if (!store) throw new Error("File storage is not set up");
  // The files go first. If that fails, it stays listed and can be tried again.
  for (const file of files) await store.remove(fileKey(userId, file.id));
  await db.delete(dbsCertificates).where(own);
}
