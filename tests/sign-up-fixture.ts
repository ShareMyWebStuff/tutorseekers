import type { SignUpInput } from "@/lib/sign-up/schema";

/** Made-up people only. */
type Input<T extends SignUpInput["accountType"]> = Extract<
  SignUpInput,
  { accountType: T }
>;

const shared = {
  preferredName: "Sam",
  postcode: "M20 2RN",
  placeId: null,
  town: "Didsbury",
  safeguarding: true,
  over18: true,
  onlyAccount: true,
  terms: true,
  email: "sam@example.com",
  password: "correct horse",
  repeatPassword: "correct horse",
} as const;

export const parentInput: Input<"parent"> = {
  accountType: "parent",
  ...shared,
};

export const studentInput: Input<"student"> = {
  ...parentInput,
  accountType: "student",
  email: "student@example.com",
};

export const tutorInput: Input<"tutor"> = {
  accountType: "tutor",
  ...shared,
  title: "Dr",
  gender: "Prefer not to say",
  firstName: "Samira",
  lastName: "Example",
  addressLine1: "1 Test Street",
  addressLine2: "",
  county: "Greater Manchester",
  countryCode: "GB",
  rightToWork: true,
  email: "tutor@example.com",
};
