import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SavedBy } from "@/components/people/saved-by";
import { SavedTutors } from "@/components/people/saved-tutors";
import { getSavedBy, getSavedTutors } from "@/lib/profile/favourites";
import { favouritesPath, requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Favourites" };

export default async function FavouritesPage({
  params,
  searchParams,
}: PageProps<"/member/[userId]/favourites">) {
  const { id, role } = await requireUser("/member");
  // People only ever see their own.
  if ((await params).userId !== id) redirect(favouritesPath(id));
  const { page } = await searchParams;
  return role === "tutor" ? (
    <SavedBy tutorId={id} saved={await getSavedBy(id, page)} />
  ) : (
    <SavedTutors userId={id} saved={await getSavedTutors(id, page)} />
  );
}
