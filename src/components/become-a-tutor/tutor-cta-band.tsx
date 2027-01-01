import Link from "next/link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { compactPrimaryCtaClass } from "@/lib/landing/cta-styles";
import { tutorSignUpHref } from "@/lib/landing/tutor-copy";
import { cn } from "@/lib/utils";

type TutorCtaBandProps = {
  title: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
};

export function TutorCtaBand({
  title,
  description,
  primaryCta,
  secondaryCta,
}: TutorCtaBandProps) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
      <Card className="bg-primary text-primary-foreground shadow-[0_10px_30px_rgba(0,0,0,0.05)]">
        <CardContent className="flex flex-col gap-6 p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <h2 className="text-3xl font-semibold text-balance">{title}</h2>
            <p className="mt-3 text-base leading-7 text-primary-foreground/85">
              {description}
            </p>
          </div>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <Link
              href={tutorSignUpHref}
              className={cn(
                buttonVariants(),
                "min-w-[10rem]",
                compactPrimaryCtaClass,
              )}
            >
              {primaryCta}
            </Link>
            <PlaceholderLink
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-w-[10rem] bg-transparent hover:bg-brand-teal/12",
              )}
            >
              {secondaryCta}
            </PlaceholderLink>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
