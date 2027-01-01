import { z } from "zod";

/** What admins check before other people see it. Shared with the browser. */

export const checkNames = [
  "photo",
  "video",
  "title",
  "about",
  "qualification",
  "dbs",
] as const;
export type CheckName = (typeof checkNames)[number];

/** Where each is checked, and what the page is called. */
export const checkTitles: Record<CheckName, string> = {
  photo: "Profile Photos",
  video: "Profile Videos",
  title: "Profile Titles",
  about: "About Sections",
  qualification: "Qualifications",
  dbs: "DBS Certificates",
};

export const checkPath = (check: CheckName) => `/admin/verify/${check}`;

export type CheckCounts = Record<CheckName, number>;

/** The three parts of an About section each have their own note. */
export const noteFields = [
  "note",
  "aboutYou",
  "experience",
  "methods",
] as const;
export type NoteField = (typeof noteFields)[number];

export const NOTE_MAX = 1000;

export const decisionSchema = z
  .strictObject({
    check: z.enum(checkNames),
    id: z.string().min(1).max(100),
    /** When it was submitted, so nothing newer is approved unseen. */
    version: z.iso.datetime(),
    isApproved: z.boolean(),
    /** What needs changing. */
    notes: z.partialRecord(z.enum(noteFields), z.string().trim().max(NOTE_MAX)),
  })
  .refine(({ check, isApproved, notes }) => {
    const given = noteFields.filter((field) => notes[field]);
    if (isApproved) return given.length === 0;
    return (
      given.length > 0 &&
      given.every((field) => (field === "note") !== (check === "about"))
    );
  });
export type Decision = z.output<typeof decisionSchema>;

/** One thing waiting to be checked. */
export type CheckItem = Pick<Decision, "id" | "version"> & {
  person: {
    preferredName: string;
    /** Null if they never gave it. */
    fullName: string | null;
    href: string;
  };
  facts: { label: string; value: string }[];
  words: {
    field: NoteField;
    label: string;
    text: string;
    /** What others see now. */
    before: string;
  }[];
  files: { url: string; type: "picture" | "video" | "document" }[];
};
