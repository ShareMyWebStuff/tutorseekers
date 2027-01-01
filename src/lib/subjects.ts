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

/** One of a subject's levels, as a single value for forms and lists. */
export const levelKey = (groupCode: string, position: number) =>
  `${groupCode}:${position}`;

/** Which picture to show for a subject. The first with a matching word wins. */
const families = {
  computing: "computer|computing|coding|programming|ict|information technology",
  maths: "math|algebra|calculus|statistics|numeracy",
  english: "english|literacy|literature|grammar|writing",
  biology: "biology|botany|zoology|anatomy|physiology",
  chemistry: "chemistry",
  physics: "physics|mechanics|astronomy|astrophysics",
  science: "science",
  languages:
    "language|french|spanish|german|italian|latin|greek|mandarin|chinese|japanese|arabic|urdu|hindi|portuguese|russian|welsh|esol|efl",
  humanities:
    "history|geography|politics|sociology|psychology|philosophy|religious|law",
  business: "business|economics|accounting|finance|marketing|management",
  music: "music|piano|guitar|singing|violin|drum",
  art: "art|design|drama|theatre|photography|media",
};
export type SubjectFamily = keyof typeof families | "other";

export const subjectFamily = (subject: string): SubjectFamily =>
  (Object.keys(families) as (keyof typeof families)[]).find((family) =>
    new RegExp(`\\b(${families[family]})`, "i").test(subject),
  ) ?? "other";
