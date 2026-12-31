import {
  BookOpenCheck,
  FolderKanban,
  MonitorPlay,
  Smartphone,
} from "lucide-react";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { SectionHeading } from "@/components/landing/section-heading";
import { homePlatformBenefitsCopy } from "@/lib/landing/copy";

const benefitIcons = [
  BookOpenCheck,
  FolderKanban,
  MonitorPlay,
  Smartphone,
] as const;

export function PlatformBenefitsSection() {
  return (
    <section className="bg-background py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={homePlatformBenefitsCopy.eyebrow}
          title={
            <>
              Keep the{" "}
              <span className="text-brand-teal">
                tutoring journey organised
              </span>
            </>
          }
          description={homePlatformBenefitsCopy.description}
        />
        <FeatureGrid
          items={homePlatformBenefitsCopy.items.map((item, index) => ({
            ...item,
            icon: benefitIcons[index],
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
