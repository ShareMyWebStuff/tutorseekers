"use client";

import { useEffect, useState } from "react";
import { GoogleLogo } from "@/components/auth/google-logo";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

export function GoogleButton({
  label,
  busyLabel,
  onContinue,
}: {
  label: string;
  busyLabel: string;
  /** Answers true when the browser is leaving for another page. */
  onContinue: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);

  // The browser's back button can bring this page back just as it was left.
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  return (
    <Button
      type="button"
      variant="outline"
      className="w-full border-border"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        if (!(await onContinue())) setBusy(false);
      }}
    >
      <GoogleLogo />
      {busy ? busyLabel : label}
    </Button>
  );
}

/** Between the Google button and the email form. */
export function OrDivider() {
  return (
    <div className="flex items-center gap-3">
      <Separator className="h-px flex-1" />
      <span className="text-xs text-muted-foreground">OR</span>
      <Separator className="h-px flex-1" />
    </div>
  );
}
