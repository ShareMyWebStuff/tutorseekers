import Link from "next/link";
import type { ReactNode } from "react";
import { useWatch, type FieldPathByValue } from "react-hook-form";
import { CheckField, SelectField, TextField } from "@/components/form/fields";
import { linkStyle } from "@/components/form/form-card";
import { legalPath } from "@/lib/legal-docs";
import { accountTypes, genders, titles } from "@/lib/sign-up/schema";
import type { FormValues, StepProps } from "./form-values";

export function AccountStep({ form }: StepProps) {
  return (
    <SelectField
      id="accountType"
      label="I am a"
      error={form.formState.errors.accountType?.message}
      {...form.register("accountType")}
    >
      <option value="">Please choose</option>
      {Object.entries(accountTypes).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </SelectField>
  );
}

export function NameStep({ form, isTutor }: StepProps) {
  const { register } = form;
  const { errors } = form.formState;
  const preferredName = (
    <TextField
      id="preferredName"
      label="Preferred name"
      hint="The name other people will see"
      autoComplete="nickname"
      error={errors.preferredName?.message}
      {...register("preferredName")}
    />
  );
  if (!isTutor) return preferredName;

  return (
    <>
      <SelectField
        id="title"
        label="Title"
        autoComplete="honorific-prefix"
        error={errors.title?.message}
        {...register("title")}
      >
        <Options values={titles} />
      </SelectField>
      <SelectField
        id="gender"
        label="Gender"
        error={errors.gender?.message}
        {...register("gender")}
      >
        <Options values={genders} />
      </SelectField>
      <TextField
        id="firstName"
        label="First name"
        autoComplete="given-name"
        error={errors.firstName?.message}
        {...register("firstName")}
      />
      <TextField
        id="lastName"
        label="Last name"
        autoComplete="family-name"
        error={errors.lastName?.message}
        {...register("lastName")}
      />
      {preferredName}
      <TextField
        id="phone"
        type="tel"
        label="Phone"
        optional
        autoComplete="home tel"
        error={errors.phone?.message}
        {...register("phone")}
      />
      <TextField
        id="mobile"
        type="tel"
        label="Mobile"
        optional
        autoComplete="mobile tel"
        error={errors.mobile?.message}
        {...register("mobile")}
      />
    </>
  );
}

function Options({ values }: { values: readonly string[] }) {
  return (
    <>
      <option value="">Please choose</option>
      {values.map((value) => (
        <option key={value}>{value}</option>
      ))}
    </>
  );
}

/** Opens in a new tab, so the half-filled form is not lost. */
function PolicyLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" className={linkStyle}>
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}

export function ChecksStep({ form, isTutor }: StepProps) {
  const values = useWatch({ control: form.control });
  const check = (
    name: FieldPathByValue<FormValues, boolean>,
    label: ReactNode,
  ) => (
    <CheckField
      id={name}
      label={label}
      checked={Boolean(values[name])}
      onChange={(checked) => {
        form.setValue(name, checked);
        if (checked) form.clearErrors(name);
      }}
      error={form.formState.errors[name]?.message}
    />
  );
  return (
    <div className="grid gap-1">
      {check(
        "safeguarding",
        <>
          I have read and understood the{" "}
          <PolicyLink href={legalPath("safeguarding")}>
            safeguarding policy
          </PolicyLink>
        </>,
      )}
      {check("over18", "I am 18 years old or over")}
      {isTutor
        ? check("rightToWork", "I have the right to work in the UK")
        : null}
      {check("onlyAccount", "I have no other accounts with TutorSeekers")}
      {check(
        "terms",
        <>
          I agree to the{" "}
          <PolicyLink href={legalPath("terms")}>terms</PolicyLink>
        </>,
      )}
    </div>
  );
}

export function LoginStep({ form }: StepProps) {
  const { register } = form;
  const { errors } = form.formState;
  return (
    <>
      <TextField
        id="email"
        type="email"
        label="Email address"
        hint="We will send you a link to check it is yours"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        id="password"
        type="password"
        label="Password"
        hint="At least 8 characters"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <TextField
        id="repeatPassword"
        type="password"
        label="Repeat password"
        autoComplete="new-password"
        error={errors.repeatPassword?.message}
        {...register("repeatPassword")}
      />
      <p className="text-sm text-muted-foreground">
        Our <PolicyLink href={legalPath("privacy")}>privacy policy</PolicyLink>{" "}
        explains how we use your details.
      </p>
    </>
  );
}
