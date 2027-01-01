import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AboutCard } from "@/components/profile/about-card";
import { FamilyProfile } from "@/components/profile/family-profile";
import {
  HeaderCard,
  type MediaSummary,
} from "@/components/profile/header-card";
import {
  TutorProfile,
  type MediaProgress,
} from "@/components/profile/tutor-profile";
import { buttonVariants } from "@/components/ui/button";
import type { MediaKind } from "@/lib/files/rules";
import { getOwnMedia, mediaUrl } from "@/lib/profile/media";
import { getOwnQualifications } from "@/lib/profile/qualifications";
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
  const files = await getOwnMedia(id);
  const photosHref = profilePath(id, "photos");
  const videosHref = profilePath(id, "videos");
  const ofKind = (kind: MediaKind) =>
    files.filter((file) => file.kind === kind);
  const progress = (kind: MediaKind): MediaProgress => {
    const statuses = ofKind(kind).map(({ status }) => status);
    if (statuses.includes("verified")) return "approved";
    return statuses.includes("pending") ? "waiting" : "none";
  };
  const activePhoto = ofKind("photo").find(({ isActive }) => isActive);
  const media: MediaSummary = {
    photoUrl: activePhoto ? mediaUrl(activePhoto.id) : null,
    photosHref,
    videosHref: role === "tutor" ? videosHref : undefined,
    // Only the newest of each, as on the original.
    notes: [
      { kind: "photo", label: "Profile photo", href: photosHref } as const,
      { kind: "video", label: "Profile video", href: videosHref } as const,
    ].flatMap(({ kind, label, href }) => {
      const note = ofKind(kind).findLast(({ note }) => note)?.note;
      return note ? [{ label, note, href }] : [];
    }),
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
          media={media}
          photo={progress("photo")}
          video={progress("video")}
          subjects={await getTaughtSubjects(id)}
          languages={await getKnownLanguages(id)}
          qualifications={await getOwnQualifications(id)}
          links={{
            about: links.aboutHref,
            overview: links.overviewHref,
            subjects: profilePath(id, "subjects"),
            languages: profilePath(id, "languages"),
            photos: photosHref,
            qualifications: profilePath(id, "qualifications"),
            videos: videosHref,
          }}
        />
      ) : null}
      {role === "parent" || role === "student" ? (
        <FamilyProfile
          profile={profile}
          media={media}
          accountType={role === "parent" ? "Parent" : "Student"}
          {...links}
        />
      ) : null}
      {role === "admin" ? (
        <>
          <HeaderCard
            profile={profile}
            media={media}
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
