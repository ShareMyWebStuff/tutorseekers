"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { EmailRequestForm } from "@/components/auth/email-request-form";
import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import { stepSchemas, type AccountType } from "@/lib/sign-up/schema";
import { emptyForm, type FormValues } from "./form-values";
import { findTowns, LocationStep, type TownSearch } from "./location-step";
import { AccountStep, ChecksStep, LoginStep, NameStep } from "./simple-steps";

const steps = [
  "Account type",
  "Your name",
  "Your location",
  "Checks",
  "Create your account",
];
const LOCATION = 2;
const LAST = steps.length - 1;

/**
 * The whole form lives in this component's memory. Nothing is written to
 * browser storage or the URL, and no account exists until the last step.
 */
export function SignUpForm({ accountType }: { accountType?: AccountType }) {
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
  const isTutor =
    useWatch({ control: form.control, name: "accountType" }) === "tutor";

  // Tell keyboard and screen reader users that a new step has started.
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step && !sentTo) return;
    shown.current = step;
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "center" });
  }, [step, sentTo]);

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
    if (sending || search === "searching") return;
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

  if (sentTo) {
    return (
      <div className="grid gap-5">
        <h2
          ref={heading}
          tabIndex={-1}
          className="text-xl font-bold outline-none"
        >
          Check your email
        </h2>
        <p>
          We have sent a link to <strong className="break-all">{sentTo}</strong>
          . Open it to verify your address, then sign in.
        </p>
        <p>
          If nothing arrives, check your spam folder. You may already have an
          account with this address: try signing in, or reset your password.
        </p>
        <EmailRequestForm request="verify-email" email={sentTo} />
      </div>
    );
  }

  const shared = { form, isTutor };
  return (
    // "post" keeps details out of the URL if the page's script has not loaded.
    <form method="post" onSubmit={next} noValidate>
      <p className="text-sm text-muted-foreground">
        Step {step + 1} of {steps.length}
      </p>
      <div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden="true">
        {steps.map((name, index) => (
          <span
            key={name}
            className={`h-1.5 rounded-full ${index <= step ? "bg-brand-accent" : "bg-border"}`}
          />
        ))}
      </div>
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-6 mb-5 text-xl font-bold outline-none"
      >
        {steps[step]}
      </h2>

      <div className="grid gap-5">
        {step === 0 ? <AccountStep {...shared} /> : null}
        {step === 1 ? <NameStep {...shared} /> : null}
        {step === LOCATION ? (
          <LocationStep {...shared} search={search} onSearch={setSearch} />
        ) : null}
        {step === 3 ? <ChecksStep {...shared} /> : null}
        {step === LAST ? <LoginStep {...shared} /> : null}
        {problem ? <FormMessage kind="error">{problem}</FormMessage> : null}
      </div>

      <div className="mt-8 flex justify-between gap-3">
        {step > 0 ? (
          <Button
            type="button"
            variant="outline"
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
        <Button type="submit" disabled={sending}>
          {step < LAST
            ? "Continue"
            : sending
              ? "Creating account…"
              : "Create account"}
        </Button>
      </div>
    </form>
  );
}
