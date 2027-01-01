import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CtaBandSection } from "@/components/landing/cta-band";
import { FeaturedSearchesSection } from "@/components/landing/featured-searches";
import { HeroSection } from "@/components/landing/hero-section";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { LatestBlogsSection } from "@/components/landing/latest-blogs";
import { PlatformBenefitsSection } from "@/components/landing/platform-benefits";
import { SupportingServicesSection } from "@/components/landing/supporting-services";
import { TrustStripSection } from "@/components/landing/trust-strip";
import { TutorVerificationSection } from "@/components/landing/tutor-verification";
import { WhyFamiliesChooseSection } from "@/components/landing/why-families-choose";
import { subjectCatalogue } from "@/db/subjects";
import { activityCenterPath, currentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Find tutors by real availability",
};

export default async function HomePage() {
  const user = await currentUser();
  if (user) redirect(activityCenterPath(user.id));
  return (
    <>
      <HeroSection catalogue={await subjectCatalogue()} />
      <TutorVerificationSection />
      <TrustStripSection />
      <WhyFamiliesChooseSection />
      <HowItWorksSection />
      <PlatformBenefitsSection />
      <SupportingServicesSection />
      <LatestBlogsSection />
      <FeaturedSearchesSection />
      <CtaBandSection />
    </>
  );
}
