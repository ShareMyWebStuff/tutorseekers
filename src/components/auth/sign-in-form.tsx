"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyholeIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { GoogleButton, OrDivider } from "@/components/auth/google-button";
import { SignUpError } from "@/components/sign-up/sign-up-error";
import {
  StepPasswordField,
  StepTextField,
} from "@/components/sign-up/step-fields";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { continueWithGoogle } from "@/lib/google/client";
import { googleNotices, type GoogleNotice } from "@/lib/google/notices";
import { authMessage } from "@/lib/messages";
import { emailField } from "@/lib/sign-up/schema";

const schema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password"),
});

const linkStyle = "font-medium text-brand-teal hover:underline";

export function SignInForm({
  returnTo,
  notice,
}: {
  returnTo: string;
  /** What happened at Google. */
  notice?: GoogleNotice;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState<
    "unverified" | { title?: string; text: string } | undefined
  >(notice && googleNotices[notice]);
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async (values) => {
    setProblem(undefined);
    const { error } = await authClient.signIn.email(values);
    if (!error) {
      router.push(returnTo);
      router.refresh();
    } else if (error.code === "EMAIL_NOT_VERIFIED") setProblem("unverified");
    else setProblem({ text: authMessage(error) });
  });

  async function openGoogle() {
    setProblem(undefined);
    const failure = await continueWithGoogle("start", { next: returnTo });
    if (failure) setProblem({ text: failure.message });
    return !failure;
  }

  return (
    <Card className="mx-auto block w-full max-w-lg p-6 shadow-[0_16px_48px_rgba(8,24,35,0.12)] sm:p-7">
      <h2 className="text-3xl font-semibold">Sign in</h2>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        Access your TutorSeekers account.
      </p>

      {problem ? (
        <SignUpError
          title={
            (problem !== "unverified" && problem.title) || "Sign in failed"
          }
          className="mt-4"
        >
          {problem === "unverified" ? (
            <>
              <p>Please verify your email address first.</p>
              <Link
                href="/verify-email"
                className={buttonVariants({
                  variant: "outline",
                  className:
                    "h-9 rounded-lg border-destructive/25 bg-background px-3 text-foreground no-underline! hover:bg-background/90",
                })}
              >
                Resend verification email
              </Link>
            </>
          ) : (
            problem.text
          )}
        </SignUpError>
      ) : null}

      <div className="mt-5 grid gap-3">
        <GoogleButton
          label="Continue with Google"
          busyLabel="Redirecting to Google..."
          onContinue={openGoogle}
        />
        <OrDivider />
        {/* "post" keeps passwords out of the URL if the script has not loaded. */}
        <form method="post" onSubmit={submit} noValidate className="grid gap-3">
          <StepTextField
            id="email"
            type="email"
            label="Email"
            labelInside
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />
          <StepPasswordField
            id="password"
            label="Password"
            labelInside
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />
          <div className="flex justify-end">
            <Link href="/forgot-password" className={`text-sm ${linkStyle}`}>
              Forgot password?
            </Link>
          </div>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="w-full border-border shadow-[0_10px_22px_rgba(240,90,40,0.22)]"
          >
            {isSubmitting ? "Signing in..." : "Sign In"}
          </Button>
        </form>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          Don&apos;t have an account?
        </span>
        <Link href="/sign-up" className={linkStyle}>
          Create account
        </Link>
      </div>

      <div className="mt-5 flex items-center gap-3 border-t pt-5 text-sm text-muted-foreground">
        <LockKeyholeIcon
          className="size-5 shrink-0 text-primary"
          aria-hidden="true"
        />
        <span>
          <span className="font-semibold text-foreground">Secure login.</span>{" "}
          Your data is protected.
        </span>
      </div>
    </Card>
  );
}
