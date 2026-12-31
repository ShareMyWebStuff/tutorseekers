import { BookOpen, CircleHelp, GraduationCap, PlayCircle } from "lucide-react";
import { FeatureGrid } from "@/components/landing/feature-grid";
import { SectionHeading } from "@/components/landing/section-heading";
import { supportingServicesCopy } from "@/lib/landing/copy";

const serviceIcons = [GraduationCap, BookOpen, PlayCircle, CircleHelp] as const;

export function SupportingServicesSection() {
  return (
    <section className="bg-primary py-16 sm:py-20">
      <div className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={supportingServicesCopy.eyebrow}
          title={
            <>
              <span className="text-brand-teal">Extra support</span> when
              tutoring is not the whole answer
            </>
          }
          description={supportingServicesCopy.description}
          tone="dark"
        />
        <FeatureGrid
          items={supportingServicesCopy.items.map((item, index) => ({
            ...item,
            icon: serviceIcons[index],
            ctaLabel: item.cta,
          }))}
          columns={4}
        />
      </div>
    </section>
  );
}
