import type { LucideIcon } from "lucide-react";
import { MaybeLink } from "@/components/maybe-link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { tertiaryLinkClass } from "@/lib/landing/cta-styles";
import { cn } from "@/lib/utils";

type FeatureGridProps = {
  items: {
    title: string;
    description: string;
    icon: LucideIcon;
    ctaLabel?: string;
    /** Left out when the page is not built yet. */
    href?: string;
  }[];
  columns: 3 | 4;
  className?: string;
};

export function FeatureGrid({ items, columns, className }: FeatureGridProps) {
  return (
    <div
      className={cn(
        "mt-10 grid gap-5 md:grid-cols-2",
        columns === 3 ? "xl:grid-cols-3" : "xl:grid-cols-4",
        className,
      )}
    >
      {items.map(({ title, description, icon: Icon, ctaLabel, href }) => (
        <Card
          key={title}
          className="h-full shadow-[0_10px_30px_rgba(0,0,0,0.05)]"
        >
          <CardHeader className="space-y-4">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-teal/10 text-brand-teal">
              <Icon className="size-7" aria-hidden="true" />
            </span>
            <CardTitle className="leading-8">{title}</CardTitle>
          </CardHeader>
          <CardContent className="flex h-full flex-col">
            <p className="text-sm leading-7 text-muted-foreground">
              {description}
            </p>
            {ctaLabel ? (
              <MaybeLink
                href={href}
                className={cn("mt-8 w-fit", tertiaryLinkClass)}
              >
                {ctaLabel}
              </MaybeLink>
            ) : null}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
