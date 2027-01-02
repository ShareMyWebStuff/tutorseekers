import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { BackLink } from "@/components/profile/back-link";
import { PublicFamily } from "@/components/public-profile/public-family";
import { PublicTutor } from "@/components/public-profile/public-tutor";
import { chosenWeek, weekLinks } from "@/lib/availability";
import { canFavourite, findFavourites } from "@/lib/profile/favourites";
import { getPublicProfile, getPublicTeaching } from "@/lib/profile/public";
import { recordVisit } from "@/lib/profile/visits";
import {
  parseTutorSearch,
  tutorSearchHref,
  tutorSearchQuery,
} from "@/lib/search/criteria";
import {
  currentUser,
  favouritesPath,
  profilePath,
  profileVisitsPath,
  publicProfilePath,
  type CurrentUser,
} from "@/lib/session";

export const metadata: Metadata = { title: "Profile" };

/** What other people see. Tutors' pages are open to visitors, as they advertise. */
export default async function PublicProfilePage({
  params,
  searchParams,
}: PageProps<"/members/[userId]">) {
  const viewer = await currentUser();
  const profile = await getPublicProfile(viewer, (await params).userId);
  if (!profile) notFound();
  const { id, role } = profile;
  const isOwn = viewer?.id === id;
  const { week, from, search } = await searchParams;
  const monday = chosenWeek(week);
  const cameFrom =
    (viewer && listPage(viewer, from)) ?? searchPage(from, search);
  const isFavourite =
    viewer && canFavourite(viewer)
      ? (await findFavourites(viewer.id, [id])).has(id)
      : null;
  after(() => recordVisit(viewer, profile));

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      {isOwn ? (
        <BackLink label="Back to My Profile" href={profilePath(id)} />
      ) : (
        <BackLink label={cameFrom.label} href={cameFrom.href} />
      )}
      {isOwn ? (
        <p className="flex items-start gap-3 rounded-xl border border-brand-teal-line bg-brand-teal-soft px-4 py-3 text-sm font-medium">
          <Info
            className="mt-0.5 size-5 shrink-0 text-brand-teal-dark"
            aria-hidden="true"
          />
          {role === "tutor"
            ? "This is how other people see your profile. Anything still waiting to be checked is left out."
            : "This is how tutors see your profile. Photos still waiting to be checked are left out."}
        </p>
      ) : null}
      {role === "tutor" ? (
        <PublicTutor
          profile={profile}
          teaching={await getPublicTeaching(id, monday)}
          weekLinks={weekLinks(publicProfilePath(id), monday, cameFrom.query)}
          contact={isOwn ? "own" : viewer ? "ready" : "hidden"}
          isFavourite={isFavourite}
        />
      ) : (
        <PublicFamily profile={profile} />
      )}
    </div>
  );
}

/** The list someone opened this page from, to lead back to it. */
function listPage({ id, role }: CurrentUser, from: unknown) {
  if (from === "favourites") {
    return {
      query: { from },
      label: "Back to Favourites",
      href: favouritesPath(id),
    };
  }
  if (from === "profile-visits") {
    const label =
      role === "tutor" ? "Back to Profile Visits" : "Back to My Tutors";
    return { query: { from }, label, href: profileVisitsPath(id) };
  }
}

/** Read and written again, so a link can only ever lead to our own search. */
function searchPage(from: unknown, search: unknown) {
  const isKnown = from === "search" && typeof search === "string";
  const wanted = parseTutorSearch(
    Object.fromEntries(new URLSearchParams(isKnown ? search : "")),
  );
  return {
    query: isKnown ? { from, search: tutorSearchQuery(wanted) } : undefined,
    label: "Back to Search",
    href: tutorSearchHref(wanted),
  };
}
