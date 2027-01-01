import type { Metadata } from "next";
import { PlainOverviewForm } from "@/components/profile/plain-overview-form";
import { TutorOverviewForm } from "@/components/profile/tutor-overview-form";
import { getOwnProfile } from "@/lib/profile/read";
import { profilePath, requireProfileOwner } from "@/lib/session";

export const metadata: Metadata = { title: "Profile Details" };

export default async function EditOverviewPage({
  params,
}: PageProps<"/member/[userId]/profile/overview">) {
  const { id, role } = await requireProfileOwner(
    (await params).userId,
    "overview",
  );
  const profile = await getOwnProfile(id);
  const profileHref = profilePath(id);
  if (role === "tutor") {
    return (
      <TutorOverviewForm
        values={{
          profileTitle: profile.title.text,
          teachesAtHome: profile.teachesAtHome,
          travelMiles: profile.travelMiles,
          teachesOnline: profile.teachesOnline,
          qualifiedTeacher: profile.qualifiedTeacher,
          inEducation: profile.inEducation,
          hasDegree: profile.hasDegree,
        }}
        titleNote={profile.title.note}
        profileHref={profileHref}
      />
    );
  }
  return (
    <PlainOverviewForm
      values={{
        profileTitle: profile.title.text,
        preferredName: profile.preferredName,
        postcode: profile.postcode,
        placeId: profile.placeId,
        town: profile.town,
        countryCode: "GB",
      }}
      profileHref={profileHref}
    />
  );
}
