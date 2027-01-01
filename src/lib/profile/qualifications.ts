import "server-only";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles, qualifications, qualificationSubjects } from "@/db/schema";
import { certificateRules } from "@/lib/files/rules";
import { fileStore } from "@/lib/files/store";
import type { CurrentUser } from "@/lib/session";
import type { ReviewStatus } from "./read";
import type { QualificationInput } from "./schema";

const certificateKey = (userId: string, fileId: string) =>
  `certificate/${userId}/${fileId}`;

export const certificateUrl = (fileId: string) => `/api/certificates/${fileId}`;

export type OwnQualification = {
  id: string;
  name: string;
  institute: string;
  level: string;
  year: number;
  subjects: { subject: string; grade: string }[];
  certificate: { url: string; isPicture: boolean };
  status: ReviewStatus;
  /** Why an admin turned it down. */
  note: string | null;
};

/** A tutor's own qualifications, newest first, checked or not. */
export async function getOwnQualifications(
  userId: string,
): Promise<OwnQualification[]> {
  const rows = await db
    .select({
      qualification: qualifications,
      subject: qualificationSubjects.subject,
      grade: qualificationSubjects.grade,
    })
    .from(qualifications)
    .innerJoin(
      qualificationSubjects,
      eq(qualificationSubjects.qualificationId, qualifications.id),
    )
    .where(eq(qualifications.userId, userId))
    .orderBy(
      desc(qualifications.year),
      desc(qualifications.createdAt),
      asc(qualifications.id),
      asc(qualificationSubjects.position),
    );
  const found = new Map<string, OwnQualification>();
  for (const { qualification, subject, grade } of rows) {
    const { id, name, institute, level, year, note } = qualification;
    const entry = found.get(id) ?? {
      id,
      name,
      institute,
      level,
      year,
      subjects: [],
      certificate: {
        url: certificateUrl(qualification.fileId),
        isPicture: qualification.fileType.startsWith("image/"),
      },
      status: qualification.approvedAt
        ? "verified"
        : note
          ? "rejected"
          : "pending",
      note,
    };
    entry.subjects.push({ subject, grade });
    found.set(id, entry);
  }
  return [...found.values()];
}

/** The proof of a qualification, for its tutor or an admin. */
export async function findCertificate(
  viewer: Pick<CurrentUser, "id" | "role">,
  fileId: string,
) {
  const [row] = await db
    .select({
      userId: qualifications.userId,
      contentType: qualifications.fileType,
    })
    .from(qualifications)
    .where(eq(qualifications.fileId, fileId));
  if (!row) return null;
  if (viewer.id !== row.userId && viewer.role !== "admin") return null;
  return {
    key: certificateKey(row.userId, fileId),
    contentType: row.contentType,
  };
}

export type SaveOutcome = "saved" | "missing" | "full" | "no certificate";

/**
 * Adds a qualification, or changes the one with `input.id`. A certificate is
 * only optional when changing one. Either way an admin has to check it again.
 */
export async function saveQualification(
  userId: string,
  input: QualificationInput,
  certificate: Blob | null,
): Promise<SaveOutcome> {
  if (!certificate) {
    return input.id
      ? (await saveRows(userId, input, null)).outcome
      : "no certificate";
  }
  const store = fileStore();
  if (!store) throw new Error("File storage is not set up");
  const file = { id: randomUUID(), type: certificate.type };
  await store.put(certificateKey(userId, file.id), certificate);
  let unused: string | null = file.id;
  try {
    const { outcome, replaced } = await saveRows(userId, input, file);
    if (outcome === "saved") unused = replaced;
    return outcome;
  } finally {
    if (unused) await removeUnused(certificateKey(userId, unused));
  }
}

/** `replaced` is the file that the new one takes the place of. */
async function saveRows(
  userId: string,
  { id, subjects, ...details }: QualificationInput,
  file: { id: string; type: string } | null,
): Promise<{ outcome: SaveOutcome; replaced: string | null }> {
  return db.transaction(async (tx) => {
    // One at a time for each person, so the limit holds.
    await tx
      .select({ id: profiles.userId })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .for("update");
    const existing = await tx
      .select({
        id: qualifications.id,
        fileId: qualifications.fileId,
        fileType: qualifications.fileType,
      })
      .from(qualifications)
      .where(eq(qualifications.userId, userId))
      .for("update");
    const before = existing.find((each) => each.id === id);
    if (id && !before) return { outcome: "missing", replaced: null };
    if (!id && existing.length >= certificateRules.limit) {
      return { outcome: "full", replaced: null };
    }
    const fileId = file?.id ?? before?.fileId;
    const fileType = file?.type ?? before?.fileType;
    if (!fileId || !fileType) {
      return { outcome: "no certificate", replaced: null };
    }
    const values = {
      ...details,
      userId,
      fileId,
      fileType,
      approvedAt: null,
      note: null,
      submittedAt: new Date(),
    };
    const [saved] = before
      ? await tx
          .update(qualifications)
          .set(values)
          .where(eq(qualifications.id, before.id))
          .returning({ id: qualifications.id })
      : await tx
          .insert(qualifications)
          .values(values)
          .returning({ id: qualifications.id });
    await tx
      .delete(qualificationSubjects)
      .where(eq(qualificationSubjects.qualificationId, saved.id));
    await tx.insert(qualificationSubjects).values(
      subjects.map((subject, position) => ({
        qualificationId: saved.id,
        position,
        ...subject,
      })),
    );
    return { outcome: "saved", replaced: (file && before?.fileId) ?? null };
  });
}

/** The change itself has been saved or refused by now, so this only reports. */
async function removeUnused(key: string) {
  try {
    await fileStore()?.remove(key);
  } catch (error) {
    console.error(
      "An unused certificate was not deleted:",
      error instanceof Error ? error.message : error,
    );
  }
}

export async function removeQualification(
  userId: string,
  { id }: { id: string },
): Promise<void> {
  await db.transaction(async (tx) => {
    const own = and(
      eq(qualifications.id, id),
      eq(qualifications.userId, userId),
    );
    const [row] = await tx
      .select({ fileId: qualifications.fileId })
      .from(qualifications)
      .where(own)
      .for("update");
    if (!row) return;
    const store = fileStore();
    if (!store) throw new Error("File storage is not set up");
    // If the file cannot be deleted, the row stays and can be tried again.
    await store.remove(certificateKey(userId, row.fileId));
    await tx.delete(qualifications).where(own);
  });
}
