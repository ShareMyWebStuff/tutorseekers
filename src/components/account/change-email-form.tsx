"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { FormMessage } from "@/components/form/form-message";
import { StepTextField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authMessage } from "@/lib/messages";
import { emailField } from "@/lib/sign-up/schema";

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [result, setResult] = useState<{
    kind: "error" | "success";
    text: string;
  }>();
  const schema = z.object({
    newEmail: emailField.refine(
      (value) => value !== currentEmail,
      "This is already your email address",
    ),
  });
  const { register, handleSubmit, formState, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { newEmail: "" },
  });

  const submit = handleSubmit(async ({ newEmail }) => {
    setResult(undefined);
    const { error } = await authClient.changeEmail({
      newEmail,
      callbackURL: "/verify-email?status=email-change",
    });
    if (error) return setResult({ kind: "error", text: authMessage(error) });
    // The same whether or not the new address has an account.
    setResult({
      kind: "success",
      text: `We have sent a confirmation link to ${currentEmail}. Once you open it, we will send another link to ${newEmail} to finish the change.`,
    });
    reset();
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <StepTextField
        id="newEmail"
        type="email"
        label="New email address"
        placeholder="name@example.com"
        autoComplete="email"
        error={formState.errors.newEmail?.message}
        {...register("newEmail")}
      />
      {result ? (
        <FormMessage kind={result.kind}>{result.text}</FormMessage>
      ) : null}
      <Button
        type="submit"
        disabled={formState.isSubmitting}
        className="justify-self-start"
      >
        {formState.isSubmitting ? "Sending…" : "Change email"}
      </Button>
    </form>
  );
}
