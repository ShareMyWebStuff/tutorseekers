import type { Metadata } from "next";
import { TutorBusinessPlatformSection } from "@/components/become-a-tutor/tutor-business-platform";
import { TutorCtaBand } from "@/components/become-a-tutor/tutor-cta-band";
import { TutorEarnBeyondSection } from "@/components/become-a-tutor/tutor-earn-beyond";
import { TutorFaqSection } from "@/components/become-a-tutor/tutor-faq";
import {
  TutorAdminFeaturesSection,
  TutorMonetisationSection,
  TutorOnlineFeaturesSection,
} from "@/components/become-a-tutor/tutor-feature-sections";
import { TutorFreePlatformSection } from "@/components/become-a-tutor/tutor-free-platform";
import { TutorHeroSection } from "@/components/become-a-tutor/tutor-hero";
import { TutorNoCommissionSection } from "@/components/become-a-tutor/tutor-no-commission";
import { tutorCtaBands } from "@/lib/landing/tutor-copy";

export const metadata: Metadata = {
  title: "Become a Tutor",
  description:
    "Grow your tutoring business and manage it in one place. Share real availability, manage lessons and homework, choose Stripe Connect or private payments, and grow income with courses, video and resources.",
};

export default function BecomeATutorPage() {
  return (
    <>
      <TutorHeroSection />
      <TutorNoCommissionSection />
      <TutorFreePlatformSection />
      <TutorEarnBeyondSection />
      <TutorBusinessPlatformSection />
      <section className="border-b bg-background pb-16">
        <TutorCtaBand {...tutorCtaBands.mid} />
      </section>
      <TutorMonetisationSection />
      <TutorAdminFeaturesSection />
      <TutorOnlineFeaturesSection />
      <TutorFaqSection />
      <section className="bg-white pb-16 sm:pb-20">
        <TutorCtaBand {...tutorCtaBands.final} />
      </section>
    </>
  );
}
