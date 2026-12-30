import { readFile } from "node:fs/promises";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { parseCsv } from "@/lib/csv";
import type { Database } from ".";
import { subjectLevels, subjects } from "./schema";

const name = z.string().min(1);
const subjectRow = z.object({ id: z.coerce.number().int().positive(), name });
const levelRow = z.object({
  group_code: name,
  group_name: name,
  position: z.coerce.number().int().positive(),
  name,
});

const read = async (file: string) =>
  parseCsv(await readFile(`data/subjects/${file}`, "utf8"));

/**
 * Loads the fixed lists. Runs on every deploy, so it only inserts and updates.
 * Returns how many rows changed.
 */
export async function seed(db: Database): Promise<number> {
  const subjectRows = z.array(subjectRow).parse(await read("subjects.csv"));
  const levelRows = z
    .array(levelRow)
    .parse(await read("subject_levels.csv"))
    .map((row) => ({
      groupCode: row.group_code,
      groupName: row.group_name,
      position: row.position,
      name: row.name,
    }));

  return db.transaction(async (tx) => {
    const changedSubjects = await tx
      .insert(subjects)
      .values(subjectRows)
      .onConflictDoUpdate({
        target: subjects.id,
        set: { name: sql`excluded.name` },
        setWhere: sql`${subjects.name} <> excluded.name`,
      });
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
    return (changedSubjects.rowCount ?? 0) + (changedLevels.rowCount ?? 0);
  });
}
