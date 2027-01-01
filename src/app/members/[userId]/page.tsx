import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BackLink } from "@/components/profile/back-link";
import { PublicFamily } from "@/components/public-profile/public-family";
import { PublicTutor } from "@/components/public-profile/public-tutor";
import { chosenWeek, weekLinks } from "@/lib/availability";
import { getPublicProfile, getPublicTeaching } from "@/lib/profile/public";
import { currentUser, profilePath, publicProfilePath } from "@/lib/session";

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
  const monday = chosenWeek((await searchParams).week);

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      {isOwn ? (
        <BackLink label="Back to My Profile" href={profilePath(id)} />
      ) : (
        <BackLink label="Back to Search" />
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
          weekLinks={weekLinks(publicProfilePath(id), monday)}
          contact={isOwn ? "own" : viewer ? "ready" : "hidden"}
        />
      ) : (
        <PublicFamily profile={profile} />
      )}
    </div>
  );
}
