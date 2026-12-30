"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { TextField } from "@/components/form/fields";
import { linkStyle } from "@/components/form/form-card";
import { FormMessage } from "@/components/form/form-message";
import { Button, buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authMessage } from "@/lib/messages";
import { passwordField } from "@/lib/sign-up/schema";

const schema = z
  .object({ password: passwordField, repeatPassword: z.string() })
  .refine((value) => value.password === value.repeatPassword, {
    path: ["repeatPassword"],
    message: "The passwords do not match",
  });

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState<string>();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { password: "", repeatPassword: "" },
  });
  const { errors, isSubmitting } = formState;

  const submit = handleSubmit(async ({ password }) => {
    setProblem(undefined);
    const { error } = await authClient.resetPassword({
      newPassword: password,
      token,
    });
    if (error) setProblem(authMessage(error));
    else setDone(true);
  });

  if (done) {
    return (
      <div className="grid gap-5">
        <FormMessage kind="success">
          Your password has been changed. Please sign in with the new one.
        </FormMessage>
        <Link href="/sign-in" className={buttonVariants()}>
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <TextField
        id="password"
        type="password"
        label="New password"
        hint="At least 8 characters"
        autoComplete="new-password"
        error={errors.password?.message}
        {...register("password")}
      />
      <TextField
        id="repeatPassword"
        type="password"
        label="Repeat new password"
        autoComplete="new-password"
        error={errors.repeatPassword?.message}
        {...register("repeatPassword")}
      />
      {problem ? (
        <FormMessage kind="error">
          {problem}{" "}
          <Link href="/forgot-password" className={linkStyle}>
            Get a new link
          </Link>
        </FormMessage>
      ) : null}
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Saving…" : "Change my password"}
      </Button>
    </form>
  );
}
