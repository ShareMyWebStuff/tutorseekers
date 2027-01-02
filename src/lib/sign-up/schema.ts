import { z } from "zod";
import { formatFullPostcode } from "@/lib/geography/postcode";

/** The sign-up rules, used by both the browser and the server. */

export const accountTypes = {
  parent: "Parent / Guardian",
  student: "Student",
  tutor: "Tutor",
};
export const titles = ["Miss", "Mrs", "Ms", "Mr", "Mx", "Dr", "Prof"] as const;
export const genders = ["Female", "Male", "Prefer not to say"] as const;
export const countries = { GB: "United Kingdom" };

export type AccountType = keyof typeof accountTypes;

export const isAccountType = (value: unknown): value is AccountType =>
  typeof value === "string" && Object.hasOwn(accountTypes, value);

export const text = (name: string, min: number, max: number) => {
  const message = `${name} must be between ${min} and ${max} characters.`;
  return z.string(message).trim().min(min, message).max(max, message);
};

const mustAgree = (message: string) => z.literal(true, message);

export const emailField = z
  .string("Enter your email address")
  .trim()
  .toLowerCase()
  .max(254, "Use 254 characters or fewer")
  .pipe(z.email("Enter a valid email address."));

export const passwordField = z
  .string("Enter a password")
  .min(8, "Password must be at least 8 characters.")
  .max(128, "Use 128 characters or fewer");

export const postcodeField = z
  .string("Enter your postcode")
  .transform((value, context) => {
    const postcode = formatFullPostcode(value);
    if (postcode) return postcode;
    context.addIssue({
      code: "custom",
      message: "Enter your full postcode, such as M20 2RN",
    });
    return z.NEVER;
  });

const accountStep = {
  accountType: z.enum(
    ["parent", "student", "tutor"],
    "Choose the type of account",
  ),
};

export const nameStep = {
  preferredName: text("Preferred Name", 2, 50),
};
export const tutorNameStep = {
  title: z.enum(titles, "Title is required for tutors."),
  gender: z.enum(genders, "Gender is required for tutors."),
  firstName: text("Firstname", 1, 50),
  lastName: text("Last name", 1, 50),
  ...nameStep,
};

export const locationStep = {
  postcode: postcodeField,
  /** The GeoNames ID of the chosen town, or null if it was typed in. */
  placeId: z.int().positive().nullable(),
  town: text("Town", 1, 80),
};
export const tutorLocationStep = {
  addressLine1: text("Address Line 1", 1, 80),
  addressLine2: text("Address Line 2", 0, 80),
  ...locationStep,
  county: text("County", 1, 80),
  countryCode: z.enum(["GB"], "Country is required for tutors."),
};

const checksStep = {
  safeguarding: mustAgree("Please read and agree to our safeguarding policy"),
  over18: mustAgree("You need to be 18 or over to use this site"),
  onlyAccount: mustAgree("You can only have one account with us"),
  terms: mustAgree("Please read and agree to our terms"),
};
const tutorChecksStep = {
  ...checksStep,
  rightToWork: mustAgree("You need the right to work in the UK"),
};

const loginStep = {
  email: emailField,
  password: passwordField,
  repeatPassword: z
    .string()
    .min(8, "Repeat password must be at least 8 characters."),
};

const passwordsMatch = (value: { password: string; repeatPassword: string }) =>
  value.password === value.repeatPassword;
const mismatch = {
  path: ["repeatPassword"],
  message: "Passwords do not match.",
};

const login = z.object(loginStep).refine(passwordsMatch, mismatch);

const familySteps = [accountStep, nameStep, locationStep, checksStep]
  .map((step): z.ZodType => z.object(step))
  .concat(login);
/** One schema for each step, in order. */
export const stepSchemas = {
  parent: familySteps,
  student: familySteps,
  tutor: [accountStep, tutorNameStep, tutorLocationStep, tutorChecksStep]
    .map((step): z.ZodType => z.object(step))
    .concat(login),
};

/** Parents and students give the same details. */
const familyDetails = <T extends "parent" | "student">(accountType: T) => ({
  accountType: z.literal(accountType),
  ...nameStep,
  ...locationStep,
  ...checksStep,
});
const tutorDetails = {
  accountType: z.literal("tutor"),
  ...tutorNameStep,
  ...tutorLocationStep,
  ...tutorChecksStep,
};

const withLogin = <T extends z.ZodRawShape>(details: T) =>
  z
    .strictObject({ ...details, ...loginStep })
    .refine(
      (value) =>
        passwordsMatch(value as { password: string; repeatPassword: string }),
      mismatch,
    );

/** Strict: a request with anything extra, such as a role, is refused. */
export const signUpSchema = z.discriminatedUnion("accountType", [
  withLogin(familyDetails("parent")),
  withLogin(familyDetails("student")),
  withLogin(tutorDetails),
]);

/** Everything but the login, for people who use Google instead. */
export const signUpDetailsSchema = z.discriminatedUnion("accountType", [
  z.strictObject(familyDetails("parent")),
  z.strictObject(familyDetails("student")),
  z.strictObject(tutorDetails),
]);

export type SignUpDetails = z.output<typeof signUpDetailsSchema>;
export type SignUpInput = z.output<typeof signUpSchema>;
