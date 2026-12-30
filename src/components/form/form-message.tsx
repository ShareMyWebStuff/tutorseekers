import type { ReactNode } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";

/** Read out by screen readers as soon as it appears. */
export function FormMessage({
  kind,
  children,
}: {
  kind: "error" | "success";
  children: ReactNode;
}) {
  return (
    <Alert
      role={kind === "error" ? "alert" : "status"}
      className={
        kind === "error"
          ? "border-destructive text-destructive"
          : "border-navy bg-sky-light"
      }
    >
      <AlertDescription className="text-current">{children}</AlertDescription>
    </Alert>
  );
}
