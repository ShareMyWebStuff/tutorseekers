"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { TextField } from "@/components/form/fields";
import { FormMessage } from "@/components/form/form-message";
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
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { newEmail: "" },
  });

  const submit = handleSubmit(async ({ newEmail }) => {
    setResult(undefined);
    const { error } = await authClient.changeEmail({
      newEmail,
      callbackURL: "/verify-email?status=email-change",
    });
    setResult(
      error
        ? { kind: "error", text: authMessage(error) }
        : {
            kind: "success",
            text: "We have sent an email to your current address. Open the link in it to confirm the change.",
          },
    );
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      <TextField
        id="newEmail"
        type="email"
        label="New email address"
        autoComplete="email"
        error={formState.errors.newEmail?.message}
        {...register("newEmail")}
      />
      {result ? (
        <FormMessage kind={result.kind}>{result.text}</FormMessage>
      ) : null}
      <Button
        type="submit"
        variant="outline"
        disabled={formState.isSubmitting}
        className="justify-self-start"
      >
        {formState.isSubmitting ? "Sending…" : "Change email address"}
      </Button>
    </form>
  );
}
