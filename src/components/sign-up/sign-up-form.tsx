"use client";

import { LockKeyholeIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { continueWithGoogle } from "@/lib/google/client";
import { googleNotices, type GoogleNotice } from "@/lib/google/notices";
import {
  stepSchemas,
  type AccountType,
  type SignUpDetails,
} from "@/lib/sign-up/schema";
import { CheckYourInbox } from "./check-your-inbox";
import { emptyForm, type FormValues, type GoogleAccount } from "./form-values";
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
 * browser storage or the URL, and no account exists until the last step. While
 * someone is away at Google, our server keeps it and gives it back as `saved`.
 */
export function SignUpForm({
  accountType,
  google,
  saved,
  notice,
  intro,
}: {
  accountType?: AccountType;
  google?: GoogleAccount;
  saved?: SignUpDetails;
  /** What happened at Google. */
  notice?: GoogleNotice;
  /** Shown beside the form until the account is made. */
  intro: ReactNode;
}) {
  const form = useForm<FormValues>({
    defaultValues: {
      ...emptyForm,
      accountType: accountType ?? "",
      ...(google && {
        preferredName: google.firstName,
        firstName: google.firstName,
        lastName: google.lastName,
      }),
      ...saved,
    },
    // Each step is checked with its own schema below.
    shouldFocusError: false,
  });
  const firstStep = !saved ? 0 : notice === "town" ? LOCATION : LAST;
  const [step, setStep] = useState(firstStep);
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

  // Starting part way through needs the earlier steps in the history too.
  useEffect(() => {
    // Next.js may not have added its own state to ours yet, and reloads the
    // page on the way back to an entry without it.
    const state = window.history.state;
    const at = Number(state?.signUpStep) || 0;
    for (let index = at + 1; index <= firstStep; index++) {
      window.history.pushState({ ...state, signUpStep: index }, "");
    }
  }, [firstStep]);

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

  /** Everything in the first `count` steps, or null if one needs changing. */
  function collect(count: number): Record<string, unknown> | null {
    const values = form.getValues();
    // An earlier step may have been changed since it was checked.
    const results = stepSchemas[values.accountType || "parent"]
      .slice(0, count)
      .map((schema) => schema.safeParse(values));
    const wrong = results.findIndex((result) => !result.success);
    if (wrong >= 0) {
      setProblem("Please complete this step again.");
      goBackTo(wrong);
      return null;
    }
    // Each step keeps only the fields this type of account needs.
    return Object.assign({}, ...results.map((result) => result.data));
  }

  async function sendToGoogle(): Promise<boolean> {
    form.clearErrors();
    setProblem(undefined);
    const details = collect(LAST);
    if (!details) return false;
    const failure = await continueWithGoogle(google ? "finish" : "start", {
      details,
    });
    if (!failure) return true;
    setProblem(failure.message);
    if (failure.status === 422) goBackTo(LOCATION);
    return false;
  }

  async function createAccount() {
    const details = collect(steps.length);
    if (!details) return;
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

            {notice ? (
              <SignUpError title={googleNotices[notice].title} className="mb-6">
                {googleNotices[notice].text}
              </SignUpError>
            ) : google ? (
              <Alert className="mb-6 border-[#d39a2f] bg-[#f3cd72] p-4 text-[#1c4966]">
                <TriangleAlertIcon aria-hidden="true" />
                <AlertTitle>
                  Complete registration to continue with Google
                </AlertTitle>
                <AlertDescription className="min-w-0 break-words text-[#1c4966]">
                  No TutorSeekers account was found for{" "}
                  <span className="font-medium text-foreground">
                    {google.email}
                  </span>
                  . Fill in the required steps below, then finish registration
                  with Google on the final step.
                </AlertDescription>
              </Alert>
            ) : null}

            <CardHeader className="p-0 pb-6">
              <CardTitle
                ref={heading}
                tabIndex={-1}
                className="leading-8 outline-none"
              >
                {title}
              </CardTitle>
              <CardDescription className="mt-2 leading-6">
                {step === LAST && google
                  ? "Finish creating your account with the verified Google account you used to start registration."
                  : (isTutor && tutorText) || text}
              </CardDescription>
            </CardHeader>

            {step === 0 ? <AccountStep {...shared} /> : null}
            {step === 1 ? <NameStep {...shared} /> : null}
            {step === LOCATION ? (
              <LocationStep {...shared} search={search} onSearch={setSearch} />
            ) : null}
            {step === CHECKS ? <ChecksStep {...shared} /> : null}
            {step === LAST ? (
              <LoginStep form={form} google={google} onGoogle={sendToGoogle} />
            ) : null}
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
            {step === LAST && google ? null : (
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
            )}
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
