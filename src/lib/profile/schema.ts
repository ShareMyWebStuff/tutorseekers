import { z } from "zod";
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
