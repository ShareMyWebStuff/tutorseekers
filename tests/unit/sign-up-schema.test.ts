import { describe, expect, it } from "vitest";
import { signUpSchema, stepSchemas } from "@/lib/sign-up/schema";
import { parentInput, studentInput, tutorInput } from "../sign-up-fixture";

const accepts = (value: unknown) => signUpSchema.safeParse(value).success;

describe("sign-up rules", () => {
  it("accepts a parent, student and tutor, and tidies what they typed", () => {
    const parent = signUpSchema.parse({
      ...parentInput,
      preferredName: " Sam ",
      postcode: "m202rn",
      email: " Sam@Example.com ",
    });
    expect(parent).toMatchObject({
      preferredName: "Sam",
      postcode: "M20 2RN",
      email: "sam@example.com",
    });
    expect(accepts(studentInput)).toBe(true);
    expect(accepts(tutorInput)).toBe(true);
  });

  it("refuses admin accounts and anything extra", () => {
    expect(accepts({ ...parentInput, accountType: "admin" })).toBe(false);
    expect(accepts({ ...parentInput, role: "admin" })).toBe(false);
    expect(accepts({ ...tutorInput, emailVerified: true })).toBe(false);
  });

  it.each([
    ["a one-letter name", { preferredName: "S" }],
    ["a 51-letter name", { preferredName: "S".repeat(51) }],
    ["a partial postcode", { postcode: "M20" }],
    ["no town", { town: "" }],
    ["an unread safeguarding policy", { safeguarding: false }],
    ["someone under 18", { over18: false }],
    ["a second account", { onlyAccount: false }],
    ["terms not agreed", { terms: false }],
    ["a short password", { password: "1234567", repeatPassword: "1234567" }],
    ["passwords that differ", { repeatPassword: "correct house" }],
    ["a bad email", { email: "sam@" }],
  ])("refuses %s", (_, change) => {
    expect(accepts({ ...parentInput, ...change })).toBe(false);
    expect(accepts({ ...tutorInput, ...change })).toBe(false);
  });

  it.each([
    ["no title", { title: "" }],
    ["no last name", { lastName: "" }],
    ["no address", { addressLine1: " " }],
    ["no county", { county: "" }],
    ["another country", { countryCode: "FR" }],
    ["no right to work", { rightToWork: false }],
    [
      "a phone number, which is no longer asked for",
      { phone: "0161 496 0000" },
    ],
  ])("refuses a tutor with %s", (_, change) => {
    expect(accepts({ ...tutorInput, ...change })).toBe(false);
  });

  it("checks the same rules step by step", () => {
    for (const input of [parentInput, studentInput, tutorInput]) {
      for (const step of stepSchemas[input.accountType]) {
        expect(step.safeParse(input).success).toBe(true);
      }
    }
  });
});
