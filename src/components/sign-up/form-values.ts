import type { UseFormReturn } from "react-hook-form";
import type { AccountType } from "@/lib/sign-up/schema";

/** What the form holds while it is being filled in. Kept in memory only. */
export type FormValues = {
  accountType: AccountType | "";
  title: string;
  gender: string;
  preferredName: string;
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2: string;
  postcode: string;
  placeId: number | null;
  town: string;
  county: string;
  countryCode: string;
  safeguarding: boolean;
  over18: boolean;
  onlyAccount: boolean;
  terms: boolean;
  rightToWork: boolean;
  email: string;
  password: string;
  repeatPassword: string;
};

export const emptyForm: FormValues = {
  accountType: "",
  title: "",
  gender: "",
  preferredName: "",
  firstName: "",
  lastName: "",
  addressLine1: "",
  addressLine2: "",
  postcode: "",
  placeId: null,
  town: "",
  county: "",
  countryCode: "GB",
  safeguarding: false,
  over18: false,
  onlyAccount: false,
  terms: false,
  rightToWork: false,
  email: "",
  password: "",
  repeatPassword: "",
};

/** The Google account someone with no TutorSeekers account has chosen. */
export type GoogleAccount = {
  email: string;
  firstName: string;
  lastName: string;
};

export type StepProps = { form: UseFormReturn<FormValues>; isTutor: boolean };
