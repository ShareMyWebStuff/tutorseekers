"use client";

import { useState } from "react";
import { FormMessage } from "@/components/form/form-message";
import { StepTextField } from "@/components/sign-up/step-fields";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";
import { authMessage } from "@/lib/messages";

/** Sends the signed-in person a link to choose a new password. */
export function ResetLinkForm({ email }: { email: string }) {
  const [state, setState] = useState<"ready" | "sending" | "sent">("ready");
  const [problem, setProblem] = useState<string>();

  async function send() {
    setProblem(undefined);
    setState("sending");
    const { error } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/reset-password",
    });
    if (error) setProblem(authMessage(error));
    setState(error ? "ready" : "sent");
  }

  return (
    <div className="space-y-6">
      <StepTextField
        id="email"
        type="email"
        label="Current email"
        hint="This email can't be changed here."
        value={email}
        readOnly
      />
      {state === "sent" ? (
        <FormMessage kind="success">
          We have sent a reset link to {email}. Please check your inbox and spam
          folder. The link works for one hour.
        </FormMessage>
      ) : null}
      {problem ? <FormMessage kind="error">{problem}</FormMessage> : null}
      <Button disabled={state === "sending"} onClick={send}>
        {state === "sending" ? "Sending…" : "Send password reset link"}
      </Button>
    </div>
  );
}
