import {
  Atom,
  BookOpenText,
  Calculator,
  FlaskConical,
  LaptopMinimal,
  Microscope,
} from "lucide-react";
import Link from "next/link";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { SectionHeading } from "@/components/landing/section-heading";
import { buttonVariants } from "@/components/ui/button";
import { featuredSearchesCopy } from "@/lib/landing/copy";
import { primaryCtaClass, pillClass } from "@/lib/landing/cta-styles";
import { TUTOR_SEARCH_PATH } from "@/lib/search/criteria";
import { cn } from "@/lib/utils";

const featuredSearchIcons = [
  Calculator,
  BookOpenText,
  Microscope,
  FlaskConical,
  Atom,
  LaptopMinimal,
] as const;

export function FeaturedSearchesSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={featuredSearchesCopy.eyebrow}
          title={
            <>
              <span className="text-brand-teal">Start with a search</span>{" "}
              parents and students make every day
            </>
          }
          description={featuredSearchesCopy.description}
        />
        <FeatureGrid
          items={featuredSearchesCopy.items.map((item, index) => ({
            ...item,
            icon: featuredSearchIcons[index],
            ctaLabel: "View tutors",
          }))}
          columns={3}
          className="gap-6"
        />

        <div className="mt-10 flex justify-center">
          <Link
            href={TUTOR_SEARCH_PATH}
            className={cn(
              buttonVariants({ size: "lg" }),
              `min-w-[13.5rem] ${primaryCtaClass}`,
            )}
          >
            Find tutors
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {featuredSearchesCopy.quickLinks.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              className={cn(
                buttonVariants({ variant: "secondary" }),
                pillClass,
              )}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
