import { z } from "zod";
import { mediaKinds } from "@/lib/files/rules";
import type { Role } from "@/lib/roles";
import {
  locationStep,
  nameStep,
  text,
  tutorLocationStep,
} from "@/lib/sign-up/schema";

/** The profile rules, used by both the browser and the server. */

export const ABOUT_MAX = 5000;
export const TUTOR_TITLE_MAX = 200;
export const FAMILY_TITLE_MAX = 80;

export const travelOptions = [
  { miles: 0, label: "No travel" },
  { miles: 1, label: "1 Mile" },
  { miles: 3, label: "3 Miles" },
  { miles: 5, label: "5 Miles" },
  { miles: 7, label: "7 Miles" },
  { miles: 10, label: "10 Miles" },
  { miles: 99, label: "10 Miles +" },
];

/**
 * Tutors' words are checked by an admin before others see them. Everyone
 * else's are saved at once, as on the original site.
 */
export const needsReview = (role: Role) => role === "tutor";

const aboutText = z
  .string()
  .trim()
  .max(
    ABOUT_MAX,
    `Use ${ABOUT_MAX.toLocaleString("en-GB")} characters or fewer.`,
  );

export const tutorAboutSchema = z.strictObject({
  aboutYou: aboutText,
  experience: aboutText,
  methods: aboutText,
});
export type AboutText = z.output<typeof tutorAboutSchema>;
export type AboutField = keyof AboutText;

/** For parents, students and admins. */
export const plainAboutSchema = tutorAboutSchema.pick({ aboutYou: true });

export const tutorOverviewSchema = z.strictObject({
  profileTitle: text("Profile Title", 0, TUTOR_TITLE_MAX),
  teachesAtHome: z.boolean(),
  travelMiles: z
    .number()
    .refine((value) => travelOptions.some(({ miles }) => miles === value), {
      message: "Please select how far you travel.",
    }),
  teachesOnline: z.boolean(),
  qualifiedTeacher: z.boolean(),
  inEducation: z.boolean(),
  hasDegree: z.boolean(),
});
export type TutorOverview = z.output<typeof tutorOverviewSchema>;

/** For parents, students and admins. */
export const plainOverviewSchema = z.strictObject({
  profileTitle: text("Short summary", 0, FAMILY_TITLE_MAX),
  ...nameStep,
  ...locationStep,
  countryCode: tutorLocationStep.countryCode,
});
export type PlainOverview = z.output<typeof plainOverviewSchema>;

export const MAX_RATE = 999.99;

/** An hourly rate in pounds. Blank means they do not teach that way. */
const rate = z
  .string()
  .trim()
  .regex(/^(\d{1,6}(\.\d{1,2})?)?$/, "Enter a rate in pounds, such as 25.50.")
  .refine((value) => Number(value) <= MAX_RATE, {
    message: `Rate must be ${MAX_RATE} or less.`,
  });

const levelKeys = z.array(z.string().regex(/^\w{1,40}:\d{1,4}$/)).max(50);

export const subjectSchema = z
  .strictObject({
    subjectId: z
      .number("Please select a subject.")
      .int()
      .positive("Please select a subject."),
    levels: levelKeys.min(1, "Please select at least one level."),
    inPersonRate: rate,
    onlineRate: rate,
    /** When editing, the levels as they were, so unticked ones are removed. */
    replaces: levelKeys,
  })
  .refine(
    ({ inPersonRate, onlineRate }) =>
      Number(inPersonRate) > 0 || Number(onlineRate) > 0,
    {
      path: ["inPersonRate"],
      message: "Enter an in-person and/or online rate greater than 0.",
    },
  );
export type SubjectInput = z.output<typeof subjectSchema>;

export const removeSubjectSchema = z.strictObject({
  subjectId: z.number().int().positive(),
  levels: levelKeys.min(1),
});

const choice = (name: string) =>
  z.number(`${name} must be selected.`).int().positive();

export const languageSchema = z.strictObject({
  languageId: choice("Language"),
  isNative: z.boolean(),
  spokenLevelId: choice("Spoken proficiency"),
  writtenLevelId: choice("Written proficiency"),
});
export type LanguageInput = z.output<typeof languageSchema>;

export const removeLanguageSchema = languageSchema.pick({ languageId: true });

export const activeMediaSchema = z.object({
  kind: z.enum(mediaKinds),
  /** Null shows none of them. */
  id: z.uuid().nullable(),
});
export const removeMediaSchema = z.object({ id: z.uuid() });
