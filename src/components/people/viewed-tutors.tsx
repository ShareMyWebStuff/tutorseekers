import { Clock, Lightbulb, MapPin } from "lucide-react";
import Link from "next/link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { EmptyState, RoundIcon } from "@/components/profile/cards";
import { buttonVariants } from "@/components/ui/button";
import { isNew, visitLabel } from "@/lib/profile/labels";
import { formatRateRange } from "@/lib/profile/rates";
import type { Visits } from "@/lib/profile/visits";
import {
  profilePath,
  profileVisitsPath,
  publicProfilePath,
} from "@/lib/session";
import { cn } from "@/lib/utils";
import { FavouriteButton } from "./favourite-button";
import { ListPage, TipBand } from "./list-page";
import { Pagination } from "./pagination";
import { LastActive, NewBadge, personRow, PersonPhoto } from "./person";

/** The tutors a parent or student has looked at. */
export function ViewedTutors({
  userId,
  visits,
  favourites,
}: {
  userId: string;
  visits: Visits;
  favourites: Set<string>;
}) {
  return (
    <ListPage
      userId={userId}
      title="My Tutors"
      intro="Keep track of the tutors you've viewed."
    >
      <section className="rounded-xl border bg-card shadow-sm">
        <header className="flex gap-4 border-b p-5">
          <RoundIcon icon={Clock} />
          <div>
            <h2 className="text-lg font-semibold">Recently viewed tutors</h2>
            <p className="mt-1 text-sm text-brand-slate">
              Tutors you&apos;ve looked at in the past 30 days.
            </p>
          </div>
        </header>
        {visits.total === 0 ? (
          <div className="p-5">
            <EmptyState>
              You have not viewed any tutor profiles in the last 30 days.
            </EmptyState>
          </div>
        ) : (
          <ul className="divide-y">
            {visits.items.map(({ person: tutor, visitedAt }) => (
              <li
                key={tutor.id}
                className={cn(
                  personRow,
                  "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)_auto]",
                )}
              >
                <div className="flex min-w-0 items-center gap-4">
                  <PersonPhoto person={tutor} />
                  <div className="min-w-0 space-y-1 text-sm text-brand-slate">
                    <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold wrap-anywhere text-brand-ink">
                      {tutor.preferredName}
                      {isNew(visitedAt) ? <NewBadge /> : null}
                    </h3>
                    {tutor.teaching ? (
                      <>
                        <p>
                          {tutor.teaching.subjects.join(", ")} ·{" "}
                          {tutor.teaching.levels.join(", ")}
                        </p>
                        <p>
                          From{" "}
                          <span className="font-semibold text-brand-ink">
                            {formatRateRange([tutor.teaching.fromPence])}
                          </span>{" "}
                          / hour
                        </p>
                      </>
                    ) : null}
                    <p>You viewed this profile {visitLabel(visitedAt)}</p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  <p className="flex items-center gap-2 font-semibold">
                    <MapPin className="size-4 shrink-0" aria-hidden="true" />
                    {tutor.town}
                  </p>
                  <div className="flex gap-1.5 text-brand-slate">
                    Last active: <LastActive date={tutor.lastOnlineAt} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href={`${publicProfilePath(tutor.id)}?from=profile-visits`}
                    className={cn(
                      buttonVariants({ variant: "outline" }),
                      "border-border text-brand-teal-dark",
                    )}
                  >
                    View profile
                    <span className="sr-only"> of {tutor.preferredName}</span>
                  </Link>
                  {/* Messages are not built yet. */}
                  <PlaceholderLink className={buttonVariants()}>
                    Message
                    <span className="sr-only"> {tutor.preferredName}</span>
                  </PlaceholderLink>
                  <FavouriteButton
                    tutorId={tutor.id}
                    name={tutor.preferredName}
                    isFavourite={favourites.has(tutor.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <Pagination
        label="My Tutors pages"
        paged={visits}
        path={profileVisitsPath(userId)}
      />
      <TipBand
        icon={Lightbulb}
        title="Need help choosing?"
        text="Use our quick guide to compare tutors and find the right fit for your goals."
      >
        <Link href={profilePath(userId, "guide")} className={buttonVariants()}>
          View tutor guide
        </Link>
      </TipBand>
    </ListPage>
  );
}
