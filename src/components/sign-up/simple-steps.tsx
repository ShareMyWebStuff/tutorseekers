import Link from "next/link";
import { useWatch, type FieldPathByValue } from "react-hook-form";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { legalPath, type LegalDoc } from "@/lib/legal-docs";
import {
  accountTypes,
  genders,
  titles,
  type AccountType,
} from "@/lib/sign-up/schema";
import { cn } from "@/lib/utils";
import type { FormValues, GoogleAccount, StepProps } from "./form-values";
import {
  StepPasswordField,
  StepSelectField,
  StepTextField,
} from "./step-fields";

const accountDescriptions: Record<AccountType, string> = {
  parent: "I'm a parent / guardian looking to find a tutor for my children.",
  student:
    "I'm a student looking to find a tutor or work with a tutor I have found.",
  tutor:
    "I'm a tutor looking to run my business, host courses, and/or connect with students.",
};

export function AccountStep({ form }: StepProps) {
  const chosen = useWatch({ control: form.control, name: "accountType" });
  return (
    <RadioGroup
      aria-label="Account type"
      value={chosen}
      onValueChange={(value) => form.setValue("accountType", value)}
      className="gap-5"
    >
      {(Object.keys(accountTypes) as AccountType[]).map((type) => (
        <label
          key={type}
          className={cn(
            "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors hover:bg-brand-teal-soft/60",
            chosen === type ? "bg-brand-teal-soft" : "bg-card",
          )}
        >
          <RadioGroupItem value={type} className="mt-1" />
          <span>
            <span className="block font-medium">{accountTypes[type]}</span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {accountDescriptions[type]}
            </span>
          </span>
        </label>
      ))}
    </RadioGroup>
  );
}

const asOptions = (values: readonly string[]) =>
  values.map((value) => ({ value, label: value }));

export function NameStep({ form, isTutor }: StepProps) {
  const { register } = form;
  const { errors } = form.formState;
  const [title, gender] = useWatch({
    control: form.control,
    name: ["title", "gender"],
  });
  const choose = (name: "title" | "gender") => (value: string) => {
    form.setValue(name, value);
    form.clearErrors(name);
  };
  return (
    <div className="grid gap-4">
      {isTutor ? (
        <>
          <StepSelectField
            id="title"
            label="Title"
            options={asOptions(titles)}
            value={title}
            onChange={choose("title")}
            error={errors.title?.message}
          />
          <StepSelectField
            id="gender"
            label="Gender"
            options={asOptions(genders)}
            value={gender}
            onChange={choose("gender")}
            error={errors.gender?.message}
          />
        </>
      ) : null}
      <StepTextField
        id="preferredName"
        label="Preferred Name"
        autoComplete="off"
        autoCapitalize="words"
        error={errors.preferredName?.message}
        {...register("preferredName")}
      />
      {isTutor ? (
        <>
          <StepTextField
            id="firstName"
            label="Firstname"
            autoComplete="given-name"
            autoCapitalize="words"
            error={errors.firstName?.message}
            {...register("firstName")}
          />
          <StepTextField
            id="lastName"
            label="Last name"
            autoComplete="family-name"
            autoCapitalize="words"
            error={errors.lastName?.message}
            {...register("lastName")}
          />
        </>
      ) : null}
    </div>
  );
}

type CheckName = FieldPathByValue<FormValues, boolean>;

const checks: { name: CheckName; label: string; tutorOnly?: boolean }[] = [
  {
    name: "safeguarding",
    label: "I have read and understood the safeguarding policy.",
  },
  { name: "over18", label: "I confirm I am 18 years old or over." },
  {
    name: "rightToWork",
    label: "I have the right to work in the UK.",
    tutorOnly: true,
  },
  {
    name: "onlyAccount",
    label: "I have no other accounts with TutorSeekers.",
  },
  { name: "terms", label: "I agree to TutorSeekers terms and conditions." },
];

const checksFor = (isTutor: boolean) =>
  checks.filter((check) => isTutor || !check.tutorOnly);

/** Continue stays switched off until every box is ticked. */
export const allChecked = (values: Partial<FormValues>, isTutor: boolean) =>
  checksFor(isTutor).every(({ name }) => values[name]);

export function ChecksStep({ form, isTutor }: StepProps) {
  const values = useWatch({ control: form.control });
  return (
    <div className="grid gap-3">
      {checksFor(isTutor).map(({ name, label }) => (
        <label
          key={name}
          htmlFor={name}
          className="flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-brand-teal-soft/60"
        >
          <Checkbox
            id={name}
            checked={Boolean(values[name])}
            onCheckedChange={(checked) => form.setValue(name, checked)}
            className="mt-1 size-4 rounded-sm shadow-none"
          />
          <span className="text-sm leading-snug font-medium">{label}</span>
        </label>
      ))}
    </div>
  );
}

/** Opens in a new tab, so the half-filled form is not lost. */
function PolicyLink({ doc, children }: { doc: LegalDoc; children: string }) {
  return (
    <Link
      href={legalPath(doc)}
      target="_blank"
      className="font-medium text-brand-teal hover:underline"
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}

export function LoginStep({
  form,
  google,
  onGoogle,
}: Pick<StepProps, "form"> & {
  /** Set once Google has said who they are, so nothing else is needed. */
  google?: GoogleAccount;
  onGoogle: () => Promise<boolean>;
}) {
  return (
    <div className="grid gap-4">
      {google ? (
        <>
          <GoogleButton
            label="Finish with Google"
            busyLabel="Finishing with Google..."
            onContinue={onGoogle}
          />
          <p className="text-sm break-words text-muted-foreground">
            Google account:{" "}
            <span className="font-medium text-foreground">{google.email}</span>
          </p>
        </>
      ) : (
        <>
          <GoogleButton
            label="Create account with Google"
            busyLabel="Redirecting to Google..."
            onContinue={onGoogle}
          />
          <OrDivider />
          <PasswordLogin form={form} />
        </>
      )}
      <p className="text-xs text-muted-foreground">
        By creating an account, you agree to our{" "}
        <PolicyLink doc="terms">Terms of Service</PolicyLink>,{" "}
        <PolicyLink doc="privacy">Privacy policy</PolicyLink>, and{" "}
        <PolicyLink doc="cookie">Cookie Use</PolicyLink>.
      </p>
    </div>
  );
}

function PasswordLogin({ form }: Pick<StepProps, "form">) {
  const { register } = form;
  const { errors } = form.formState;
  return (
    <>
      <StepTextField
        id="email"
        type="email"
        label="Email"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <StepPasswordField
        id="password"
        label="Password"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <StepPasswordField
        id="repeatPassword"
        label="Repeat password"
        autoComplete="new-password"
        error={errors.repeatPassword?.message}
        {...register("repeatPassword")}
      />
    </>
  );
}
