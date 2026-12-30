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

const schema = z.object({ email: emailField });

const requests = {
  "reset-password": {
    button: "Send me a reset link",
    done: "If that address has an account, we have sent it a reset link. Please check your inbox and spam folder.",
    send: (email: string) =>
      authClient.requestPasswordReset({ email, redirectTo: "/reset-password" }),
  },
  "verify-email": {
    button: "Send a new verification email",
    done: "If that address has an account waiting to be verified, we have sent it a new link. Please check your inbox and spam folder.",
    send: (email: string) =>
      authClient.sendVerificationEmail({
        email,
        callbackURL: "/verify-email?status=verified",
      }),
  },
};

/** Asks for an address and sends it a link, without saying if it has an account. */
export function EmailRequestForm({
  request,
  email = "",
}: {
  request: keyof typeof requests;
  /** Already known after sign-up, so only the button is shown. */
  email?: string;
}) {
  const { button, done, send } = requests[request];
  const [result, setResult] = useState<{
    kind: "error" | "success";
    text: string;
  }>();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email },
  });

  const submit = handleSubmit(async (values) => {
    setResult(undefined);
    const { error } = await send(values.email);
    setResult(
      error
        ? { kind: "error", text: authMessage(error) }
        : { kind: "success", text: done },
    );
  });

  return (
    <form method="post" onSubmit={submit} noValidate className="grid gap-5">
      {email ? null : (
        <TextField
          id="email"
          type="email"
          label="Email address"
          autoComplete="email"
          error={formState.errors.email?.message}
          {...register("email")}
        />
      )}
      {result ? (
        <FormMessage kind={result.kind}>{result.text}</FormMessage>
      ) : null}
      <Button
        type="submit"
        variant={email ? "outline" : "default"}
        disabled={formState.isSubmitting}
      >
        {formState.isSubmitting ? "Sending…" : button}
      </Button>
    </form>
  );
}
