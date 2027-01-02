import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { db } from "@/db";
import {
  languageLevels,
  languages,
  profileLanguages,
  profileSubjects,
  subjectLevelGroups,
  subjectLevels,
  subjects,
} from "@/db/schema";
import { levelKey } from "@/lib/subjects";
import type { LanguageInput, SubjectInput } from "./schema";

/** What a tutor teaches and speaks. Nothing here is private. */

export type TaughtLevel = {
  key: string;
  name: string;
  /** Null when they do not teach that way. */
  inPersonPence: number | null;
  onlinePence: number | null;
};
export type TaughtSubject = { id: number; name: string; levels: TaughtLevel[] };

/** In order of name, each with its levels from lowest to highest. */
export async function getTaughtSubjects(
  userId: string,
): Promise<TaughtSubject[]> {
  const rows = await db
    .select({
      subjectId: subjects.id,
      subject: subjects.name,
      groupCode: subjectLevels.groupCode,
      position: subjectLevels.position,
      name: subjectLevels.name,
      inPersonPence: profileSubjects.inPersonPence,
      onlinePence: profileSubjects.onlinePence,
    })
    .from(profileSubjects)
    .innerJoin(subjects, eq(subjects.id, profileSubjects.subjectId))
    .innerJoin(
      subjectLevels,
      and(
        eq(subjectLevels.groupCode, profileSubjects.groupCode),
        eq(subjectLevels.position, profileSubjects.position),
      ),
    )
    .where(eq(profileSubjects.userId, userId))
    .orderBy(subjects.name, subjectLevels.groupCode, subjectLevels.position);

  const found = new Map<number, TaughtSubject>();
  for (const { subjectId, subject, groupCode, position, ...level } of rows) {
    const taught = found.get(subjectId) ?? {
      id: subjectId,
      name: subject,
      levels: [],
    };
    taught.levels.push({ key: levelKey(groupCode, position), ...level });
    found.set(subjectId, taught);
  }
  return [...found.values()];
}

export type TeachingSummary = {
  subjects: string[];
  levels: string[];
  /** Their lowest hourly rate. */
  fromPence: number;
};

/** The short version for lists, for each tutor who teaches something. */
export async function getTeachingSummaries(
  userIds: string[],
): Promise<Map<string, TeachingSummary>> {
  const rows = await db
    .select({
      userId: profileSubjects.userId,
      subject: subjects.name,
      level: subjectLevels.name,
      // Skips whichever is null. They always have one.
      pence: sql<number>`least(${profileSubjects.inPersonPence}, ${profileSubjects.onlinePence})`,
    })
    .from(profileSubjects)
    .innerJoin(subjects, eq(subjects.id, profileSubjects.subjectId))
    .innerJoin(
      subjectLevels,
      and(
        eq(subjectLevels.groupCode, profileSubjects.groupCode),
        eq(subjectLevels.position, profileSubjects.position),
      ),
    )
    .where(inArray(profileSubjects.userId, userIds))
    .orderBy(subjectLevels.groupCode, subjectLevels.position, subjects.name);
  return new Map(
    userIds.flatMap((userId) => {
      const own = rows.filter((row) => row.userId === userId);
      if (own.length === 0) return [];
      const summary = {
        subjects: [...new Set(own.map(({ subject }) => subject))].sort(),
        levels: [...new Set(own.map(({ level }) => level))],
        fromPence: Math.min(...own.map(({ pence }) => pence)),
      };
      return [[userId, summary] as const];
    }),
  );
}

/**
 * Adds levels of a subject, or changes their rates if already there. False if
 * we do not offer those levels for that subject.
 */
export async function saveSubject(
  userId: string,
  { subjectId, levels, replaces, ...rates }: SubjectInput,
): Promise<boolean> {
  const offered = await db
    .select({
      groupCode: subjectLevels.groupCode,
      position: subjectLevels.position,
    })
    .from(subjectLevelGroups)
    .innerJoin(
      subjectLevels,
      eq(subjectLevels.groupCode, subjectLevelGroups.groupCode),
    )
    .where(eq(subjectLevelGroups.subjectId, subjectId));
  const wanted = new Set(levels);
  const chosen = offered.filter(({ groupCode, position }) =>
    wanted.has(levelKey(groupCode, position)),
  );
  if (chosen.length !== wanted.size) return false;

  const inPersonPence = toPence(rates.inPersonRate);
  const onlinePence = toPence(rates.onlineRate);
  await db.transaction(async (tx) => {
    if (replaces.length > 0) {
      await tx
        .delete(profileSubjects)
        .where(isTaught(userId, subjectId, replaces));
    }
    await tx
      .insert(profileSubjects)
      .values(
        chosen.map((level) => ({
          userId,
          subjectId,
          ...level,
          inPersonPence,
          onlinePence,
        })),
      )
      .onConflictDoUpdate({
        target: [
          profileSubjects.userId,
          profileSubjects.subjectId,
          profileSubjects.groupCode,
          profileSubjects.position,
        ],
        set: { inPersonPence, onlinePence },
      });
  });
  return true;
}

export async function removeSubject(
  userId: string,
  subjectId: number,
  levels: string[],
): Promise<void> {
  await db.delete(profileSubjects).where(isTaught(userId, subjectId, levels));
}

/** Matches some levels of a subject. The same shape as `levelKey()`. */
const isTaught = (userId: string, subjectId: number, levels: string[]) =>
  and(
    eq(profileSubjects.userId, userId),
    eq(profileSubjects.subjectId, subjectId),
    inArray(
      sql<string>`${profileSubjects.groupCode} || ':' || ${profileSubjects.position}`,
      levels,
    ),
  );

const toPence = (rate: string) => Math.round(Number(rate) * 100) || null;

const spokenLevels = alias(languageLevels, "spoken_levels");
const writtenLevels = alias(languageLevels, "written_levels");

/** In order of name. */
export async function getKnownLanguages(userId: string) {
  return db
    .select({
      id: languages.id,
      name: languages.name,
      isNative: profileLanguages.isNative,
      spokenLevelId: spokenLevels.id,
      spokenLevel: spokenLevels.name,
      writtenLevelId: writtenLevels.id,
      writtenLevel: writtenLevels.name,
    })
    .from(profileLanguages)
    .innerJoin(languages, eq(languages.id, profileLanguages.languageId))
    .innerJoin(
      spokenLevels,
      eq(spokenLevels.id, profileLanguages.spokenLevelId),
    )
    .innerJoin(
      writtenLevels,
      eq(writtenLevels.id, profileLanguages.writtenLevelId),
    )
    .where(eq(profileLanguages.userId, userId))
    .orderBy(languages.name);
}
export type KnownLanguage = Awaited<
  ReturnType<typeof getKnownLanguages>
>[number];

/** Every language, and every level from least to most. */
export async function languageChoices() {
  const [allLanguages, levels] = await Promise.all([
    db.select().from(languages).orderBy(languages.name),
    db.select().from(languageLevels).orderBy(languageLevels.id),
  ]);
  return { languages: allLanguages, levels };
}

/** Adds a language, or changes it if already there. False if it is unknown. */
export async function saveLanguage(
  userId: string,
  { languageId, ...details }: LanguageInput,
): Promise<boolean> {
  const { languages: known, levels } = await languageChoices();
  const isLevel = (id: number) => levels.some((level) => level.id === id);
  if (
    !known.some(({ id }) => id === languageId) ||
    !isLevel(details.spokenLevelId) ||
    !isLevel(details.writtenLevelId)
  ) {
    return false;
  }
  await db
    .insert(profileLanguages)
    .values({ userId, languageId, ...details })
    .onConflictDoUpdate({
      target: [profileLanguages.userId, profileLanguages.languageId],
      set: details,
    });
  return true;
}

export async function removeLanguage(
  userId: string,
  languageId: number,
): Promise<void> {
  await db
    .delete(profileLanguages)
    .where(
      and(
        eq(profileLanguages.userId, userId),
        eq(profileLanguages.languageId, languageId),
      ),
    );
}
