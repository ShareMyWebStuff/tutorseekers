import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { TutorVisits } from "@/components/people/tutor-visits";
import { ViewedTutors } from "@/components/people/viewed-tutors";
import { findFavourites } from "@/lib/profile/favourites";
import { getVisits } from "@/lib/profile/visits";
import { profileVisitsPath, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Profile Visits" };

export default async function ProfileVisitsPage({
  params,
  searchParams,
}: PageProps<"/member/[userId]/profile-visits">) {
  const user = await requireUser("/member");
  // People only ever see their own.
  if ((await params).userId !== user.id) redirect(profileVisitsPath(user.id));
  const visits = await getVisits(user, await searchParams);
  if (user.role === "tutor") {
    return <TutorVisits tutorId={user.id} visits={visits} />;
  }
  const tutorIds = visits.items.map(({ person }) => person.id);
  return (
    <ViewedTutors
      userId={user.id}
      visits={visits}
      favourites={await findFavourites(user.id, tutorIds)}
    />
  );
}
