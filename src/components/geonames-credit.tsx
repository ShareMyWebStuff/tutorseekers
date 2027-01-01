import { cn } from "@/lib/utils";

const link = "underline underline-offset-4";

/** The GeoNames licence asks for this. Left off sign-up at Dave's request. */
export function GeonamesCredit({ className }: { className?: string }) {
  return (
    <p className={cn("text-sm text-muted-foreground", className)}>
      Place and postcode data from{" "}
      <a href="https://www.geonames.org/" className={link}>
        GeoNames
      </a>
      , used under the{" "}
      <a href="https://creativecommons.org/licenses/by/4.0/" className={link}>
        Creative Commons Attribution 4.0 licence
      </a>
      .
    </p>
  );
}
