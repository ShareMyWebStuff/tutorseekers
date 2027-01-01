import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AboutCard } from "@/components/profile/about-card";
import { FamilyProfile } from "@/components/profile/family-profile";
import { HeaderCard } from "@/components/profile/header-card";
import { TutorProfile } from "@/components/profile/tutor-profile";
import { buttonVariants } from "@/components/ui/button";
import { getOwnProfile } from "@/lib/profile/read";
import { getKnownLanguages, getTaughtSubjects } from "@/lib/profile/teaching";
import {
  activityCenterPath,
  profilePath,
  requireProfileOwner,
} from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My Profile" };

const familyIntro =
  "Keep your profile up to date so tutors understand what support you need.";
const intros = {
  tutor: "Keep your profile up to date to attract more students and bookings.",
  parent: familyIntro,
  student: familyIntro,
  admin: null,
};

export default async function ProfilePage({
  params,
}: PageProps<"/member/[userId]/profile">) {
  const { id, role } = await requireProfileOwner((await params).userId);
  const profile = await getOwnProfile(id);
  const links = {
    aboutHref: profilePath(id, "about"),
    overviewHref: profilePath(id, "overview"),
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 md:px-6 md:py-10">
      <Link
        href={activityCenterPath(id)}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "border-border text-brand-ink",
        )}
      >
        <ArrowLeft aria-hidden="true" />
        Back to Activity Center
      </Link>
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-brand-ink md:text-4xl">
          My Profile
        </h1>
        {intros[role] ? (
          <p className="text-sm text-brand-slate">{intros[role]}</p>
        ) : null}
      </header>

      {role === "tutor" ? (
        <TutorProfile
          profile={profile}
          subjects={await getTaughtSubjects(id)}
          languages={await getKnownLanguages(id)}
          links={{
            about: links.aboutHref,
            overview: links.overviewHref,
            subjects: profilePath(id, "subjects"),
            languages: profilePath(id, "languages"),
          }}
        />
      ) : null}
      {role === "parent" || role === "student" ? (
        <FamilyProfile
          profile={profile}
          accountType={role === "parent" ? "Parent" : "Student"}
          {...links}
        />
      ) : null}
      {role === "admin" ? (
        <>
          <HeaderCard
            profile={profile}
            isTutor={false}
            editHref={links.overviewHref}
          />
          <AboutCard
            about={profile.about}
            isTutor={false}
            href={links.aboutHref}
          />
        </>
      ) : null}
    </div>
  );
}
