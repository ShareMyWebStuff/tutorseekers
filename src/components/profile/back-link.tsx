import { ArrowLeft } from "lucide-react";
import { MaybeLink } from "@/components/maybe-link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The button above a page. No `href` if that page is not built yet. */
export function BackLink({ label, href }: { label: string; href?: string }) {
  return (
    <MaybeLink
      href={href}
      className={cn(
        buttonVariants({ variant: "outline" }),
        "border-border text-brand-ink",
      )}
    >
      <ArrowLeft aria-hidden="true" />
      {label}
    </MaybeLink>
  );
}
