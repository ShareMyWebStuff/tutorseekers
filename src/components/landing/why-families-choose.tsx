import {
  ArrowRightCircle,
  CalendarClock,
  FileText,
  SlidersHorizontal,
} from "lucide-react";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { SectionHeading } from "@/components/landing/section-heading";
import { whyFamiliesChooseCopy } from "@/lib/landing/copy";

const whyFamiliesIcons = [
  FileText,
  CalendarClock,
  SlidersHorizontal,
  ArrowRightCircle,
] as const;

export function WhyFamiliesChooseSection() {
  return (
    <section className="bg-primary py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="MAKE THE RIGHT CHOICE"
          title={
            <>
              Finding the <span className="text-brand-teal">right tutor</span>{" "}
              shouldn’t feel overwhelming
            </>
          }
          description="TutorSeekers is designed to make comparing tutors clearer, calmer, and easier to trust—so you can choose with confidence."
          tone="dark"
        />

        <FeatureGrid
          items={whyFamiliesChooseCopy.items.map((item, index) => ({
            ...item,
            icon: whyFamiliesIcons[index],
          }))}
          columns={4}
          className="gap-6"
        />
      </div>
    </section>
  );
}
