export type LevelGroup = {
  code: string;
  name: string;
  levels: { position: number; name: string }[];
};

export type Subject = { id: number; name: string; groupCodes: string[] };

export type SubjectCatalogue = {
  subjects: Subject[];
  levelGroups: LevelGroup[];
};

/** Subjects containing the text, with those that start with it first. */
export function matchSubjects(subjects: Subject[], text: string): Subject[] {
  const query = text.trim().toLowerCase();
  if (query.length < 2) return [];
  const position = ({ name }: Subject) => name.toLowerCase().indexOf(query);
  return subjects
    .filter((subject) => position(subject) >= 0)
    .sort(
      (a, b) =>
        Number(position(a) > 0) - Number(position(b) > 0) ||
        a.name.localeCompare(b.name, "en-GB"),
    )
    .slice(0, 20);
}
