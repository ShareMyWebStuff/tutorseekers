import type { Metadata } from "next";
import { WeekGrid } from "@/components/availability/week-grid";
import { AboutCard } from "@/components/profile/about-card";
import { BackLink } from "@/components/profile/back-link";
import { FamilyProfile } from "@/components/profile/family-profile";
import {
  HeaderCard,
  type MediaSummary,
} from "@/components/profile/header-card";
import { TutorProfile } from "@/components/profile/tutor-profile";
import { chosenWeek, weekLinks, weekOf } from "@/lib/availability";
import type { MediaKind } from "@/lib/files/rules";
import { getTimeOff } from "@/lib/profile/availability";
import { getOwnMedia, mediaUrl } from "@/lib/profile/media";
import { getOwnProfile } from "@/lib/profile/read";
import { getTutorParts, tutorLinks } from "@/lib/profile/tutor";
import {
  activityCenterPath,
  profilePath,
  publicProfilePath,
  requireProfileOwner,
} from "@/lib/session";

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
  searchParams,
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
  const tutor = role === "tutor" ? await getTutorParts(id) : null;
  const monday = chosenWeek((await searchParams).week);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 px-4 py-8 md:px-6 md:py-10">
      <BackLink label="Back to Activity Center" href={activityCenterPath(id)} />
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold text-brand-ink md:text-4xl">
          My Profile
        </h1>
        {intros[role] ? (
          <p className="text-sm text-brand-slate">{intros[role]}</p>
        ) : null}
      </header>

      {tutor ? (
        <TutorProfile
          {...tutor}
          profile={profile}
          media={media}
          week={
            <WeekGrid
              days={weekOf(monday, tutor.availability, await getTimeOff(id))}
              {...weekLinks(profilePath(id), monday)}
            />
          }
          links={tutorLinks(id)}
          publicHref={publicProfilePath(id)}
        />
      ) : null}
      {role === "parent" || role === "student" ? (
        <FamilyProfile
          profile={profile}
          media={media}
          accountType={role === "parent" ? "Parent" : "Student"}
          publicHref={publicProfilePath(id)}
          guideHref={profilePath(id, "guide")}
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
