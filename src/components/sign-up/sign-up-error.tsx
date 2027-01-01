import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

export function SignUpError({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Alert
      variant="destructive"
      className={cn(
        "bg-destructive/10 p-4 *:data-[slot=alert-description]:text-destructive",
        className,
      )}
    >
      <AlertTitle className="leading-none tracking-tight">{title}</AlertTitle>
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  );
}
