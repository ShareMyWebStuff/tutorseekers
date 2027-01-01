"use client";

import {
  CheckIcon,
  ClipboardListIcon,
  ClockIcon,
  InfoIcon,
  MailCheckIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PlaceholderLink } from "@/components/placeholder-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { authMessage } from "@/lib/messages";
import { SignUpError } from "./sign-up-error";

const WAIT_SECONDS = 60;

const nextSteps = [
  "Open your email inbox.",
  "Find the email from TutorSeekers.",
  "Click the verification link.",
];

/**
 * Shown once the account is made. The original site put the address in the URL
 * and browser storage to get here; ours stays in memory.
 */
export function CheckYourInbox({ email }: { email: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [secondsLeft, setSecondsLeft] = useState(WAIT_SECONDS);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string>();
  const waiting = secondsLeft > 0;

  useEffect(() => {
    window.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!waiting) return;
    const end = Date.now() + WAIT_SECONDS * 1000;
    const timer = setInterval(
      () => setSecondsLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))),
      1000,
    );
    return () => clearInterval(timer);
  }, [waiting]);

  async function resend() {
    setSending(true);
    setProblem(undefined);
    const { error } = await authClient.sendVerificationEmail({
      email,
      callbackURL: "/verify-email?status=verified",
    });
    setSending(false);
    if (error) setProblem(authMessage(error));
    else setSecondsLeft(WAIT_SECONDS);
  }

  return (
    <div className="px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Card className="mx-auto max-w-[560px] p-6 text-[#31465a] shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
        <div className="flex gap-6">
          <span className="relative hidden size-16 shrink-0 items-center justify-center rounded-full bg-[#e4f6f1] text-[#00866e] sm:flex">
            <MailCheckIcon className="size-9" aria-hidden="true" />
            <span className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full border-4 bg-[#00866e] text-white">
              <CheckIcon className="size-4" aria-hidden="true" />
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold tracking-[0.28em] text-brand-teal uppercase">
              Email verification
            </p>
            <h1
              ref={heading}
              tabIndex={-1}
              className="mt-3 text-3xl font-semibold text-[#102f45] outline-none"
            >
              Check your inbox
            </h1>
            <p className="mt-4 leading-6">
              We&apos;ve sent a verification link to{" "}
              <span className="font-semibold break-words text-[#102f45]">
                {email}
              </span>
              .
            </p>
            <p className="mt-5 leading-6">
              Please open the email from TutorSeekers and click the verification
              link to complete your account setup.
            </p>
          </div>
        </div>

        <div className="mt-7 flex gap-6 border-t pt-6 text-sm text-[#102f45]">
          <span className="hidden size-14 shrink-0 items-center justify-center rounded-full bg-[#e4f6f1] text-[#00866e] sm:flex">
            <ClipboardListIcon className="size-7" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">What to do next:</h2>
            <ol className="mt-4 space-y-3">
              {nextSteps.map((step, index) => (
                <li key={step} className="flex items-center gap-3">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[#00866e] text-xs font-semibold text-white">
                    {index + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>

        {problem ? (
          <SignUpError title="Error" className="mt-6">
            {problem}
          </SignUpError>
        ) : null}

        <div className="mt-7 border-t pt-5 text-sm leading-5">
          <div className="flex gap-4 rounded-xl border bg-[#f0f8ff] p-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#dff1ff] text-[#1685d9]">
              <InfoIcon className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-semibold text-[#102f45]">
                Can&apos;t find it?
              </h2>
              <p className="mt-1">
                Check your spam or junk folder. The email may take a minute to
                arrive.
              </p>
              {/* We never say whether an address already has an account. */}
              <p className="mt-1">
                If you already have an account,{" "}
                <Link href="/sign-in" className="underline">
                  sign in
                </Link>{" "}
                instead.
              </p>
            </div>
          </div>

          <div className="mt-4 flex gap-4 rounded-xl border p-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fff0e8] text-brand-orange">
              <ClockIcon className="size-6" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              {waiting ? (
                <>
                  <h2 className="font-semibold text-[#102f45]">
                    Resend email available in{" "}
                    <span className="text-brand-orange">{secondsLeft}s</span>
                  </h2>
                  <p className="mt-1">
                    For security, you can request another verification email
                    once the cooldown ends.
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-semibold text-[#102f45]">
                    Need another email?
                  </h2>
                  <p className="mt-1 break-words">
                    Request a fresh verification link for {email}.
                  </p>
                  <Button
                    type="button"
                    className="mt-3 h-9 rounded-lg border-border px-4"
                    disabled={sending}
                    onClick={resend}
                  >
                    {sending ? "Sending..." : "Resend verification email"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        <p className="mt-5 border-t pt-4 text-sm text-muted-foreground">
          Still having trouble?{" "}
          <PlaceholderLink className="font-semibold text-[#1685d9] hover:underline">
            Contact our support team.
          </PlaceholderLink>
        </p>
      </Card>
    </div>
  );
}
