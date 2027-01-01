import { expect, it } from "vitest";
import { matchSubjects, subjectFamily } from "@/lib/subjects";

const subjects = [
  "Physics",
  "Applied Maths",
  "Maths",
  "Astrophysics",
  "Further Maths",
].map((name, id) => ({ id, name, groupCodes: [] }));
const names = (text: string) =>
  matchSubjects(subjects, text).map((s) => s.name);

it("puts subjects that start with the text first, then sorts by name", () => {
  expect(names(" MATHS ")).toEqual(["Maths", "Applied Maths", "Further Maths"]);
  expect(names("ph")).toEqual(["Physics", "Astrophysics"]);
});

it("waits for two letters, and copes with no matches", () => {
  expect(names("m")).toEqual([]);
  expect(names("zz")).toEqual([]);
});

it.each([
  ["Further Maths", "maths"],
  ["Computer Science", "computing"],
  ["Combined Science", "science"],
  ["Martial Arts", "art"],
  ["Cartography", "other"],
])("gives %s the picture for %s", (subject, family) => {
  expect(subjectFamily(subject)).toBe(family);
});
