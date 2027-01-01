"use client";

import { LockKeyholeIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { stepSchemas, type AccountType } from "@/lib/sign-up/schema";
import { CheckYourInbox } from "./check-your-inbox";
import { emptyForm, type FormValues } from "./form-values";
import { findTowns, LocationStep, type TownSearch } from "./location-step";
import { SignUpError } from "./sign-up-error";
import {
  AccountStep,
  allChecked,
  ChecksStep,
  LoginStep,
  NameStep,
} from "./simple-steps";

const steps = [
  {
    name: "Account",
    title: "Account type",
    text: "Select the type of account you're looking for.",
  },
  {
    name: "Name",
    title: "Account name",
    text: "Tell us the name you would like to be known as.",
    tutorText: "Tell us a bit about you so we can personalise your account.",
  },
  {
    name: "Location",
    title: "Account address",
    text: "Please enter your location so we can connect you with people near you.",
  },
  {
    name: "Checks",
    title: "Account checks",
    text: "For everyone's safety, please confirm the following before continuing.",
  },
  {
    name: "Create",
    title: "Thank you for entering your account information",
    text: "Please choose how you want to sign up.",
  },
];
const LOCATION = 2;
const CHECKS = 3;
const LAST = steps.length - 1;

/**
 * The whole form lives in this component's memory. Nothing is written to
 * browser storage or the URL, and no account exists until the last step.
 */
export function SignUpForm({
  accountType,
  intro,
}: {
  accountType?: AccountType;
  /** Shown beside the form until the account is made. */
  intro: ReactNode;
}) {
  const form = useForm<FormValues>({
    defaultValues: { ...emptyForm, accountType: accountType ?? "" },
    // Each step is checked with its own schema below.
    shouldFocusError: false,
  });
  const [step, setStep] = useState(0);
  const [search, setSearch] = useState<TownSearch>(null);
  const [problem, setProblem] = useState<string>();
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string>();
  const heading = useRef<HTMLHeadingElement>(null);
  const values = useWatch({ control: form.control });
  const isTutor = values.accountType === "tutor";
  const ready =
    step === 0
      ? Boolean(values.accountType)
      : step !== CHECKS || allChecked(values, isTutor);

  // Tell keyboard and screen reader users that a new step has started.
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "center" });
  }, [step]);

  // The browser's own back button moves between steps too, as leaving the page
  // would lose the form.
  useEffect(() => {
    const move = (event: PopStateEvent) =>
      setStep(Number(event.state?.signUpStep) || 0);
    window.addEventListener("popstate", move);
    return () => window.removeEventListener("popstate", move);
  }, []);

  function goForward() {
    window.history.pushState({ signUpStep: step + 1 }, "");
    setStep(step + 1);
  }

  /** Returns to an earlier step, keeping the browser's history in line. */
  const goBackTo = (index: number) => window.history.go(index - step);

  /** Shows any errors on a step, and moves to the first one. */
  function check(index: number): boolean {
    form.clearErrors();
    const values = form.getValues();
    const schemas = stepSchemas[values.accountType || "parent"];
    const result = schemas[index].safeParse(values);
    if (result.success) return true;
    const names = new Set<keyof FormValues>();
    for (const issue of result.error.issues) {
      const name = issue.path[0] as keyof FormValues;
      if (!names.has(name)) form.setError(name, { message: issue.message });
      names.add(name);
    }
    // In the order they appear on the page.
    const fields = document.querySelectorAll<HTMLElement>("form [id]");
    [...fields].find((f) => names.has(f.id as keyof FormValues))?.focus();
    return false;
  }

  async function next(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready || sending || search === "searching") return;
    setProblem(undefined);
    if (step === LOCATION && search === null) {
      return findTowns({ form, onSearch: setSearch });
    }
    if (!check(step)) return;
    if (step < LAST) goForward();
    else await createAccount();
  }

  async function createAccount() {
    const values = form.getValues();
    // An earlier step may have been changed since it was checked.
    const results = stepSchemas[values.accountType || "parent"].map((schema) =>
      schema.safeParse(values),
    );
    const wrong = results.findIndex((result) => !result.success);
    if (wrong >= 0) {
      setProblem("Please complete this step again.");
      return goBackTo(wrong);
    }
    // Each step keeps only the fields this type of account needs.
    const details: Record<string, unknown> = Object.assign(
      {},
      ...results.map((result) => result.data),
    );
    setSending(true);
    try {
      const response = await fetch("/api/sign-up", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(details),
      });
      if (response.ok) {
        setSentTo(String(details.email));
        form.reset(emptyForm);
      } else {
        setProblem((await response.json()).message);
        if (response.status === 422) goBackTo(LOCATION);
      }
    } catch {
      setProblem("We could not reach the server. Please try again.");
    } finally {
      setSending(false);
    }
  }

  /** An error goes once its field is changed. */
  function clearError(event: React.ChangeEvent<HTMLFormElement>) {
    const { id } = event.target as HTMLElement;
    if (id in emptyForm) form.clearErrors(id as keyof FormValues);
  }

  if (sentTo) return <CheckYourInbox email={sentTo} />;

  const shared = { form, isTutor };
  const { name, title, text, tutorText } = steps[step];
  return (
    <div className="mx-auto grid max-w-[1280px] gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_minmax(380px,0.72fr)] lg:items-center lg:px-8">
      {intro}
      <Card className="mx-auto w-full max-w-lg overflow-hidden shadow-[0_16px_48px_rgba(8,24,35,0.12)]">
        {/* "post" keeps details out of the URL if the script has not loaded. */}
        <form method="post" onSubmit={next} onChange={clearError} noValidate>
          <CardContent className="p-6 sm:p-7">
            <div className="mb-6">
              <p className="text-sm font-semibold tracking-[0.18em] text-brand-teal uppercase">
                Create account
              </p>
              <h2 className="mt-2 text-3xl font-semibold">Sign up</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Step {step + 1} of {steps.length}: {name}
              </p>
              <div className="mt-4 grid grid-cols-5 gap-2" aria-hidden="true">
                {steps.map((item, index) => (
                  <span
                    key={item.name}
                    className={`h-1.5 rounded-full ${index <= step ? "bg-brand-teal" : "bg-[#d9e2ec]"}`}
                  />
                ))}
              </div>
            </div>

            <CardHeader className="p-0 pb-6">
              <CardTitle
                ref={heading}
                tabIndex={-1}
                className="leading-8 outline-none"
              >
                {title}
              </CardTitle>
              <CardDescription className="mt-2 leading-6">
                {(isTutor && tutorText) || text}
              </CardDescription>
            </CardHeader>

            {step === 0 ? <AccountStep {...shared} /> : null}
            {step === 1 ? <NameStep {...shared} /> : null}
            {step === LOCATION ? (
              <LocationStep {...shared} search={search} onSearch={setSearch} />
            ) : null}
            {step === CHECKS ? <ChecksStep {...shared} /> : null}
            {step === LAST ? <LoginStep {...shared} /> : null}
            {problem ? (
              <SignUpError title="Signup error" className="mt-6">
                {problem}
              </SignUpError>
            ) : null}
          </CardContent>

          <CardFooter className="justify-between gap-3 border-t p-6 sm:p-7">
            {step > 0 ? (
              <Button
                type="button"
                variant="outline"
                className="border-border"
                disabled={sending}
                onClick={() => {
                  form.clearErrors();
                  setProblem(undefined);
                  goBackTo(step - 1);
                }}
              >
                Back
              </Button>
            ) : (
              <span />
            )}
            <Button
              type="submit"
              disabled={!ready || sending}
              className="border-border shadow-[0_10px_22px_rgba(240,90,40,0.22)] disabled:bg-brand-orange/50"
            >
              {step < LAST
                ? "Continue"
                : sending
                  ? "Creating Account..."
                  : "Create Account"}
            </Button>
          </CardFooter>
        </form>
        <div className="flex items-center gap-3 border-t px-6 py-4 text-sm text-muted-foreground sm:px-7">
          <LockKeyholeIcon
            className="size-5 shrink-0 text-primary"
            aria-hidden="true"
          />
          <span>
            <span className="font-semibold text-foreground">
              Secure signup.
            </span>{" "}
            Your data is protected.
          </span>
        </div>
      </Card>
    </div>
  );
}
