"use client";

import { useState } from "react";
import { GoogleLogo } from "@/components/auth/google-logo";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

/** Google login is not built yet, so the button says so. */
export function GoogleOption({
  label,
  unavailable,
}: {
  label: string;
  /** Shown once the button is pressed. */
  unavailable: string;
}) {
  const [asked, setAsked] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="w-full border-border"
        onClick={() => setAsked(true)}
      >
        <GoogleLogo />
        {label}
      </Button>
      <p role="status" className="text-sm text-muted-foreground empty:sr-only">
        {asked ? unavailable : null}
      </p>
      <div className="flex items-center gap-3">
        <Separator className="h-px flex-1" />
        <span className="text-xs text-muted-foreground">OR</span>
        <Separator className="h-px flex-1" />
      </div>
    </>
  );
}
