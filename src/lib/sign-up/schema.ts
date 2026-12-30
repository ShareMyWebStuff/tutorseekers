import { z } from "zod";
import { formatFullPostcode } from "@/lib/geography/postcode";

/** The sign-up rules, used by both the browser and the server. */

export const accountTypes = { parent: "Parent / Guardian", tutor: "Tutor" };
export const titles = ["Miss", "Mrs", "Ms", "Mr", "Mx", "Dr", "Prof"] as const;
export const genders = ["Female", "Male", "Prefer not to say"] as const;
export const countries = { GB: "United Kingdom" };

export type AccountType = keyof typeof accountTypes;

const text = (min: number, max: number, message: string) =>
  z
    .string(message)
    .trim()
    .min(min, message)
    .max(max, `Use ${max} characters or fewer`);

const optionalText = (max: number) =>
  z.string().trim().max(max, `Use ${max} characters or fewer`);

const optionalPhone = z
  .string()
  .trim()
  .refine(
    (value) => value === "" || /^\+?[0-9][0-9 ()-]{4,18}$/.test(value),
    "Enter a phone number, such as 0161 496 0000, or leave this blank",
  );

const mustAgree = (message: string) => z.literal(true, message);

export const emailField = z
  .string("Enter your email address")
  .trim()
  .toLowerCase()
  .max(254, "Use 254 characters or fewer")
  .pipe(z.email("Enter an email address, such as name@example.com"));

export const passwordField = z
  .string("Enter a password")
  .min(8, "Use at least 8 characters")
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
  accountType: z.enum(["parent", "tutor"], "Choose the type of account"),
};

const nameStep = {
  preferredName: text(2, 50, "Enter a name with at least 2 characters"),
};
const tutorNameStep = {
  title: z.enum(titles, "Choose your title"),
  gender: z.enum(genders, "Choose an option"),
  firstName: text(1, 50, "Enter your first name"),
  lastName: text(1, 50, "Enter your last name"),
  ...nameStep,
  phone: optionalPhone,
  mobile: optionalPhone,
};

const locationStep = {
  postcode: postcodeField,
  /** The GeoNames ID of the chosen town, or null if it was typed in. */
  placeId: z.int().positive().nullable(),
  town: text(2, 80, "Choose or enter your town"),
};
const tutorLocationStep = {
  addressLine1: text(1, 80, "Enter the first line of your address"),
  addressLine2: optionalText(80),
  ...locationStep,
  county: text(1, 80, "Enter your county"),
  countryCode: z.enum(["GB"], "Choose your country"),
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
  repeatPassword: z.string("Enter the password again"),
};

const passwordsMatch = (value: { password: string; repeatPassword: string }) =>
  value.password === value.repeatPassword;
const mismatch = {
  path: ["repeatPassword"],
  message: "The passwords do not match",
};

const login = z.object(loginStep).refine(passwordsMatch, mismatch);

/** One schema for each step, in order. */
export const stepSchemas = {
  parent: [accountStep, nameStep, locationStep, checksStep]
    .map((step): z.ZodType => z.object(step))
    .concat(login),
  tutor: [accountStep, tutorNameStep, tutorLocationStep, tutorChecksStep]
    .map((step): z.ZodType => z.object(step))
    .concat(login),
};

/** Strict: a request with anything extra, such as a role, is refused. */
export const signUpSchema = z.discriminatedUnion("accountType", [
  z
    .strictObject({
      accountType: z.literal("parent"),
      ...nameStep,
      ...locationStep,
      ...checksStep,
      ...loginStep,
    })
    .refine(passwordsMatch, mismatch),
  z
    .strictObject({
      accountType: z.literal("tutor"),
      ...tutorNameStep,
      ...tutorLocationStep,
      ...tutorChecksStep,
      ...loginStep,
    })
    .refine(passwordsMatch, mismatch),
]);

export type SignUpInput = z.output<typeof signUpSchema>;
