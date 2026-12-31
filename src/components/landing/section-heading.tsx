import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  eyebrow: string;
  title: ReactNode;
  description: string;
  tone?: "light" | "dark";
};

export function SectionHeading({
  eyebrow,
  title,
  description,
  tone = "light",
}: SectionHeadingProps) {
  const isDark = tone === "dark";
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-sm font-semibold tracking-[0.2em] text-brand-teal uppercase">
        {eyebrow}
      </p>
      <h2
        className={cn(
          "mt-3 text-3xl font-semibold text-balance sm:text-4xl",
          isDark && "text-primary-foreground",
        )}
      >
        {title}
      </h2>
      <p
        className={cn(
          "mt-4 text-base leading-7 sm:text-lg",
          isDark ? "text-primary-foreground/85" : "text-muted-foreground",
        )}
      >
        {description}
      </p>
    </div>
  );
}
