import type { SubjectCatalogue } from "@/lib/subjects";
import { db } from ".";
import { subjectLevelGroups, subjectLevels, subjects } from "./schema";

/** Every subject, and the levels it can be taught at. */
export async function subjectCatalogue(): Promise<SubjectCatalogue> {
  const [subjectRows, levelRows, linkRows] = await Promise.all([
    db.select().from(subjects),
    db
      .select()
      .from(subjectLevels)
      .orderBy(subjectLevels.groupCode, subjectLevels.position),
    db.select().from(subjectLevelGroups),
  ]);

  const levelGroups = new Map<
    string,
    SubjectCatalogue["levelGroups"][number]
  >();
  for (const { groupCode: code, groupName: name, ...row } of levelRows) {
    const group = levelGroups.get(code) ?? { code, name, levels: [] };
    group.levels.push({ position: row.position, name: row.name });
    levelGroups.set(code, group);
  }

  const groupCodes = Map.groupBy(linkRows, (link) => link.subjectId);
  return {
    subjects: subjectRows.map((subject) => ({
      ...subject,
      groupCodes: (groupCodes.get(subject.id) ?? []).map((l) => l.groupCode),
    })),
    levelGroups: [...levelGroups.values()],
  };
}
