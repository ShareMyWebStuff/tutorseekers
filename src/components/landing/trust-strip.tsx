import { MessageSquareText, SearchCheck, Star } from "lucide-react";
import { SectionHeading } from "@/components/landing/section-heading";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { homeConfidenceSectionCopy } from "@/lib/landing/copy";
import { primaryCtaClass } from "@/lib/landing/cta-styles";
import { TUTOR_SEARCH_PATH } from "@/lib/search/criteria";
import { cn } from "@/lib/utils";

const confidenceIcons = [SearchCheck, Star, MessageSquareText] as const;
const confidenceAccentClasses = [
  "bg-brand-teal/10 text-brand-teal",
  "bg-brand-accent/18 text-[#A97A00]",
  "bg-primary/8 text-primary",
] as const;

export function TrustStripSection() {
  return (
    <section className="border-y bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={homeConfidenceSectionCopy.eyebrow}
          title={
            <>
              <span className="text-brand-teal">Shortlist tutors</span> in
              minutes
            </>
          }
          description={homeConfidenceSectionCopy.description}
        />

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {homeConfidenceSectionCopy.items.map((item, index) => {
            const Icon = confidenceIcons[index];

            return (
              <Card
                key={item.title}
                className="h-full bg-white shadow-[0_10px_30px_rgba(0,0,0,0.05)]"
              >
                <CardHeader className="space-y-4">
                  <span
                    className={`flex size-14 items-center justify-center rounded-2xl ${confidenceAccentClasses[index]}`}
                  >
                    <Icon className="size-7" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-2xl leading-8 text-foreground">
                    {item.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="pt-0">
                  <p className="text-sm leading-7 text-muted-foreground">
                    {item.description}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href={TUTOR_SEARCH_PATH}
            title={homeConfidenceSectionCopy.primaryCta.title}
            aria-label={homeConfidenceSectionCopy.primaryCta.ariaLabel}
            className={cn(
              buttonVariants({ size: "lg" }),
              `min-w-[15rem] ${primaryCtaClass}`,
            )}
          >
            {homeConfidenceSectionCopy.primaryCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
