import { readFile } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { parseCsv } from "@/lib/csv";
import type { Database } from ".";
import {
  languageLevels,
  languages,
  subjectLevelGroups,
  subjectLevels,
  subjects,
} from "./schema";

const name = z.string().min(1);
const namedRow = z.object({ id: z.coerce.number().int().positive(), name });
const levelRow = z.object({
  group_code: name,
  group_name: name,
  position: z.coerce.number().int().positive(),
  name,
});
const linkRow = z.object({ subject: name, group_code: name });

const read = async (file: string) =>
  parseCsv(await readFile(`data/${file}`, "utf8"));

/**
 * Loads the fixed lists. Runs on every deploy, so it only inserts and updates.
 * Returns how many rows changed.
 */
export async function seed(db: Database): Promise<number> {
  const subjectRows = z
    .array(namedRow)
    .parse(await read("subjects/subjects.csv"));
  const levelRows = z
    .array(levelRow)
    .parse(await read("subjects/subject_levels.csv"))
    .map((row) => ({
      groupCode: row.group_code,
      groupName: row.group_name,
      position: row.position,
      name: row.name,
    }));

  const languageRows = z
    .array(namedRow)
    .parse(await read("languages/languages.csv"));
  const languageLevelRows = z
    .array(namedRow)
    .parse(await read("languages/language_levels.csv"));

  const subjectIds = new Map(subjectRows.map(({ id, name }) => [name, id]));
  const groupCodes = new Set(levelRows.map((row) => row.groupCode));
  const linkRows = z
    .array(linkRow)
    .parse(await read("subjects/subject_level_groups.csv"))
    .map(({ subject, group_code: groupCode }) => {
      const subjectId = subjectIds.get(subject);
      if (!subjectId || !groupCodes.has(groupCode)) {
        throw new Error(`Unknown subject or level: ${subject}, ${groupCode}`);
      }
      return { subjectId, groupCode };
    });

  return db.transaction(async (tx) => {
    const upsertNames = (
      table: typeof subjects | typeof languages | typeof languageLevels,
      rows: z.output<typeof namedRow>[],
    ) =>
      tx
        .insert(table)
        .values(rows)
        .onConflictDoUpdate({
          target: table.id,
          set: { name: sql`excluded.name` },
          setWhere: sql`${table.name} <> excluded.name`,
        });
    const changedNames = [
      await upsertNames(subjects, subjectRows),
      await upsertNames(languages, languageRows),
      await upsertNames(languageLevels, languageLevelRows),
    ];
    const changedLevels = await tx
      .insert(subjectLevels)
      .values(levelRows)
      .onConflictDoUpdate({
        target: [subjectLevels.groupCode, subjectLevels.position],
        set: {
          groupName: sql`excluded.group_name`,
          name: sql`excluded.name`,
        },
        setWhere: sql`(${subjectLevels.groupName}, ${subjectLevels.name}) IS DISTINCT FROM (excluded.group_name, excluded.name)`,
      });
    const newLinks = await tx
      .insert(subjectLevelGroups)
      .values(linkRows)
      .onConflictDoNothing();
    return [...changedNames, changedLevels, newLinks].reduce(
      (total, { rowCount }) => total + (rowCount ?? 0),
      0,
    );
  });
}
