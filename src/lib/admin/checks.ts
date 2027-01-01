import "server-only";
import { and, asc, eq, isNull, sql, type SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { db, type Database } from "@/db";
import {
  adminChecks,
  dbsCertificates,
  dbsFiles,
  profileAbout,
  profileAboutChanges,
  profileMedia,
  profiles,
  profileTitleChanges,
  qualifications,
  qualificationSubjects,
} from "@/db/schema";
import { showDate } from "@/lib/availability";
import { notify } from "@/lib/notifications";
import { dbsFileUrl } from "@/lib/profile/dbs";
import { mediaUrl } from "@/lib/profile/media";
import { certificateUrl } from "@/lib/profile/qualifications";
import { dbsValidUntil } from "@/lib/profile/schema";
import {
  profilePath,
  publicProfilePath,
  verificationPath,
} from "@/lib/session";
import type {
  CheckCounts,
  CheckItem,
  CheckName,
  Decision,
} from "./check-types";

type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/** The most shown at once. More appear as these are dealt with. */
const SHOWN = 50;

/** Photos and videos, qualifications and DBS certificates share these columns. */
const waiting = (table: { approvedAt: PgColumn; note: PgColumn }) =>
  and(isNull(table.approvedAt), isNull(table.note));

const isWaiting: Record<CheckName, SQL | undefined> = {
  photo: and(eq(profileMedia.kind, "photo"), waiting(profileMedia)),
  video: and(eq(profileMedia.kind, "video"), waiting(profileMedia)),
  title: isNull(profileTitleChanges.note),
  about: and(
    isNull(profileAboutChanges.aboutYouNote),
    isNull(profileAboutChanges.experienceNote),
    isNull(profileAboutChanges.methodsNote),
  ),
  qualification: waiting(qualifications),
  dbs: waiting(dbsCertificates),
};

/** How many of each are waiting. */
export async function getCheckCounts(): Promise<CheckCounts> {
  const [photo, video, title, about, qualification, dbs] = await Promise.all([
    db.$count(profileMedia, isWaiting.photo),
    db.$count(profileMedia, isWaiting.video),
    db.$count(profileTitleChanges, isWaiting.title),
    db.$count(profileAboutChanges, isWaiting.about),
    db.$count(qualifications, isWaiting.qualification),
    db.$count(dbsCertificates, isWaiting.dbs),
  ]);
  return { photo, video, title, about, qualification, dbs };
}

const person = {
  userId: profiles.userId,
  preferredName: profiles.preferredName,
  firstName: profiles.firstName,
  lastName: profiles.lastName,
};
type Person = {
  userId: string;
  preferredName: string;
  firstName: string | null;
  lastName: string | null;
};
const item = (
  id: string,
  submittedAt: Date,
  { userId, preferredName, firstName, lastName }: Person,
  rest: Partial<Pick<CheckItem, "facts" | "words" | "files">>,
): CheckItem => ({
  id,
  version: submittedAt.toISOString(),
  person: {
    preferredName,
    fullName: [firstName, lastName].filter(Boolean).join(" ") || null,
    href: publicProfilePath(userId),
  },
  facts: [],
  words: [],
  files: [],
  ...rest,
});

/** What is waiting, the longest wait first. */
export async function getWaiting(check: CheckName): Promise<CheckItem[]> {
  switch (check) {
    case "photo":
    case "video": {
      const rows = await db
        .select({ media: profileMedia, person })
        .from(profileMedia)
        .innerJoin(profiles, eq(profiles.userId, profileMedia.userId))
        .where(isWaiting[check])
        .orderBy(asc(profileMedia.submittedAt), asc(profileMedia.id))
        .limit(SHOWN);
      return rows.map(({ media, person }) =>
        item(media.id, media.submittedAt, person, {
          files: [
            {
              url: mediaUrl(media.id),
              type: check === "photo" ? "picture" : "video",
            },
          ],
        }),
      );
    }
    case "title": {
      const rows = await db
        .select({
          change: profileTitleChanges,
          before: profiles.profileTitle,
          person,
        })
        .from(profileTitleChanges)
        .innerJoin(profiles, eq(profiles.userId, profileTitleChanges.userId))
        .where(isWaiting.title)
        .orderBy(
          asc(profileTitleChanges.submittedAt),
          asc(profileTitleChanges.userId),
        )
        .limit(SHOWN);
      return rows.map(({ change, before, person }) =>
        item(change.userId, change.submittedAt, person, {
          words: [
            {
              field: "note",
              label: "Profile title",
              text: change.profileTitle,
              before: before ?? "",
            },
          ],
        }),
      );
    }
    case "about": {
      const rows = await db
        .select({ change: profileAboutChanges, before: profileAbout, person })
        .from(profileAboutChanges)
        .innerJoin(profiles, eq(profiles.userId, profileAboutChanges.userId))
        .leftJoin(
          profileAbout,
          eq(profileAbout.userId, profileAboutChanges.userId),
        )
        .where(isWaiting.about)
        .orderBy(
          asc(profileAboutChanges.submittedAt),
          asc(profileAboutChanges.userId),
        )
        .limit(SHOWN);
      const parts = [
        { field: "aboutYou", label: "About you" },
        { field: "experience", label: "Experience" },
        { field: "methods", label: "Methods" },
      ] as const;
      return rows.map(({ change, before, person }) =>
        item(change.userId, change.submittedAt, person, {
          words: parts.map(({ field, label }) => ({
            field,
            label,
            text: change[field],
            before: before?.[field] ?? "",
          })),
        }),
      );
    }
    case "qualification": {
      const rows = await db
        .select({
          qualification: qualifications,
          person,
          results: sql<string[]>`(
            SELECT array_agg(s.subject || ': ' || s.grade ORDER BY s.position)
            FROM ${qualificationSubjects} s
            WHERE s.qualification_id = ${qualifications.id}
          )`,
        })
        .from(qualifications)
        .innerJoin(profiles, eq(profiles.userId, qualifications.userId))
        .where(isWaiting.qualification)
        .orderBy(asc(qualifications.submittedAt), asc(qualifications.id))
        .limit(SHOWN);
      return rows.map(({ qualification, person, results }) => {
        const { id, submittedAt, name, institute, level, year } = qualification;
        return item(id, submittedAt, person, {
          facts: [
            { label: "Qualification", value: name || "Not given" },
            { label: "Institute", value: institute },
            { label: "Level", value: level },
            { label: "Year", value: String(year) },
            { label: "Results", value: results.join(", ") },
          ],
          files: [
            {
              url: certificateUrl(qualification.fileId),
              type: fileType(qualification.fileType),
            },
          ],
        });
      });
    }
    case "dbs": {
      const rows = await db
        .select({
          certificate: dbsCertificates,
          person,
          files: sql<{ id: string; type: string }[]>`(
            SELECT json_agg(json_build_object('id', f.id, 'type', f.content_type) ORDER BY f.position)
            FROM ${dbsFiles} f
            WHERE f.certificate_id = ${dbsCertificates.id}
          )`,
        })
        .from(dbsCertificates)
        .innerJoin(profiles, eq(profiles.userId, dbsCertificates.userId))
        .where(isWaiting.dbs)
        .orderBy(asc(dbsCertificates.submittedAt), asc(dbsCertificates.id))
        .limit(SHOWN);
      return rows.map(({ certificate, person, files }) =>
        item(certificate.id, certificate.submittedAt, person, {
          facts: [
            { label: "DBS number", value: certificate.number },
            { label: "Issued", value: showDate(certificate.issuedOn) },
            {
              label: "Valid until",
              value: showDate(dbsValidUntil(certificate.issuedOn)),
            },
          ],
          files: files.map(({ id, type }) => ({
            url: dbsFileUrl(id),
            type: fileType(type),
          })),
        }),
      );
    }
  }
}

const fileType = (contentType: string) =>
  contentType.startsWith("image/") ? "picture" : "document";

/**
 * Approves something or sends it back, and tells its owner. Answers false if it
 * is no longer waiting, or has changed since the admin saw it.
 */
export async function decide(
  adminId: string,
  decision: Decision,
): Promise<boolean> {
  const { check, isApproved } = decision;
  const ownerId = await db.transaction(async (tx) => {
    const userId = await settle(tx, decision);
    if (!userId) return null;
    await tx
      .insert(adminChecks)
      .values({ userId, adminId, subject: check, isApproved });
    return userId;
  });
  if (!ownerId) return false;
  const { name, href } = owned[check](ownerId);
  await notify({
    userId: ownerId,
    kind: "message",
    title: `Your ${name} ${isApproved ? "was approved" : "needs changes"}`,
    body: isApproved ? undefined : "Open this to see what to change.",
    href,
  });
  return true;
}

/** What to call each thing when telling its owner, and where they see it. */
const owned: Record<
  CheckName,
  (userId: string) => { name: string; href: `/${string}` }
> = {
  photo: (id) => ({ name: "profile photo", href: profilePath(id, "photos") }),
  video: (id) => ({ name: "profile video", href: profilePath(id, "videos") }),
  title: (id) => ({ name: "profile title", href: profilePath(id, "overview") }),
  about: (id) => ({ name: "About section", href: profilePath(id, "about") }),
  qualification: (id) => ({ name: "qualification", href: profilePath(id) }),
  dbs: (id) => ({
    name: "DBS certificate",
    href: verificationPath(id, "dbs"),
  }),
};

/** Makes the change. Answers with whose it was, or null if it was not there. */
async function settle(
  tx: Transaction,
  { check, id, version, isApproved, notes }: Decision,
): Promise<string | null> {
  /** Still waiting, and just as the admin saw it. */
  const seen = (idColumn: PgColumn, submittedAt: PgColumn) =>
    and(
      eq(sql`${idColumn}::text`, id),
      // The browser only knows the time to a thousandth of a second.
      sql`date_trunc('milliseconds', ${submittedAt}) = ${version}::timestamptz`,
      isWaiting[check],
    );
  const note = notes.note || null;
  const outcome = isApproved ? { approvedAt: new Date() } : { note };

  switch (check) {
    case "photo":
    case "video": {
      const [row] = await tx
        .update(profileMedia)
        .set(outcome)
        .where(seen(profileMedia.id, profileMedia.submittedAt))
        .returning({ userId: profileMedia.userId });
      if (row && isApproved) {
        // Shown at once, unless they already show another.
        const active = and(
          eq(profileMedia.userId, row.userId),
          eq(profileMedia.kind, check),
          profileMedia.isActive,
        );
        if ((await tx.$count(profileMedia, active)) === 0) {
          await tx
            .update(profileMedia)
            .set({ isActive: true })
            .where(eq(profileMedia.id, id));
        }
      }
      return row?.userId ?? null;
    }
    case "qualification": {
      const [row] = await tx
        .update(qualifications)
        .set(outcome)
        .where(seen(qualifications.id, qualifications.submittedAt))
        .returning({ userId: qualifications.userId });
      return row?.userId ?? null;
    }
    case "dbs": {
      const [row] = await tx
        .update(dbsCertificates)
        .set(outcome)
        .where(seen(dbsCertificates.id, dbsCertificates.submittedAt))
        .returning({ userId: dbsCertificates.userId });
      return row?.userId ?? null;
    }
    case "title": {
      const change = seen(
        profileTitleChanges.userId,
        profileTitleChanges.submittedAt,
      );
      if (!isApproved) {
        const [row] = await tx
          .update(profileTitleChanges)
          .set({ note })
          .where(change)
          .returning({ userId: profileTitleChanges.userId });
        return row?.userId ?? null;
      }
      const [row] = await tx
        .delete(profileTitleChanges)
        .where(change)
        .returning();
      if (!row) return null;
      await tx
        .update(profiles)
        .set({ profileTitle: row.profileTitle })
        .where(eq(profiles.userId, row.userId));
      return row.userId;
    }
    case "about": {
      const change = seen(
        profileAboutChanges.userId,
        profileAboutChanges.submittedAt,
      );
      if (!isApproved) {
        const [row] = await tx
          .update(profileAboutChanges)
          .set({
            aboutYouNote: notes.aboutYou || null,
            experienceNote: notes.experience || null,
            methodsNote: notes.methods || null,
          })
          .where(change)
          .returning({ userId: profileAboutChanges.userId });
        return row?.userId ?? null;
      }
      const [row] = await tx
        .delete(profileAboutChanges)
        .where(change)
        .returning();
      if (!row) return null;
      const { userId, aboutYou, experience, methods } = row;
      const words = { aboutYou, experience, methods };
      await tx
        .insert(profileAbout)
        .values({ userId, ...words })
        .onConflictDoUpdate({ target: profileAbout.userId, set: words });
      return userId;
    }
  }
}
