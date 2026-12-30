"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { TextField } from "@/components/form/fields";
import { linkStyle } from "@/components/form/form-card";
import { FormMessage } from "@/components/form/form-message";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authMessage } from "@/lib/messages";
import { emailField } from "@/lib/sign-up/schema";

const schema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password"),
});

export function SignInForm({ returnTo }: { returnTo: string }) {
  const router = useRouter();
  const [problem, setProblem] = useState<"unverified" | { text: string }>();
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

  return (
    // "post" keeps passwords out of the URL if the page's script has not loaded.
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <TextField
        id="email"
        type="email"
        label="Email address"
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
      />
      <TextField
        id="password"
        type="password"
        label="Password"
        autoComplete="current-password"
        error={errors.password?.message}
        {...register("password")}
      />
      {problem === "unverified" ? (
        <FormMessage kind="error">
          Please verify your email address first. You can{" "}
          <Link href="/verify-email" className="underline">
            ask for a new link
          </Link>
          .
        </FormMessage>
      ) : problem ? (
        <FormMessage kind="error">{problem.text}</FormMessage>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Signing in…" : "Sign in"}
      </Button>
      <p className="flex flex-wrap gap-x-6 gap-y-3">
        <Link href="/forgot-password" className={linkStyle}>
          Forgot your password?
        </Link>
        <Link href="/sign-up" className={linkStyle}>
          Create an account
        </Link>
      </p>
    </form>
  );
}
