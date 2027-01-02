import {
  ChevronRight,
  Eye,
  Lightbulb,
  Mail,
  MapPin,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { EmptyState, RoundIcon } from "@/components/profile/cards";
import { buttonVariants } from "@/components/ui/button";
import { PAGE_SIZE } from "@/lib/paging";
import { isNew, visitLabel } from "@/lib/profile/labels";
import type { Visits, VisitsView } from "@/lib/profile/visits";
import {
  profilePath,
  profileVisitsPath,
  publicProfilePath,
} from "@/lib/session";
import { cn } from "@/lib/utils";
import { ListPage, TipBand } from "./list-page";
import { Pagination } from "./pagination";
import {
  LastActive,
  NewBadge,
  personRow,
  PersonPhoto,
  roleNames,
} from "./person";

const words = {
  "viewed-you": {
    title: "Recently viewed you",
    intro: "People who have viewed you in the last 30 days.",
    visit: "Viewed your profile",
  },
  visited: {
    title: "Recently viewed tutors",
    intro: "Tutors you've looked at in the last 30 days.",
    visit: "You viewed this profile",
  },
};

/** Who has looked at a tutor, and the other tutors they have looked at. */
export function TutorVisits({
  tutorId,
  visits,
}: {
  tutorId: string;
  visits: Visits;
}) {
  const { view, counts, items, page, total } = visits;
  const path = profileVisitsPath(tutorId);
  const tabs = [
    {
      view: "viewed-you",
      label: "Recently viewed you",
      count: counts.viewedYou,
      icon: UsersRound,
      href: path,
    },
    {
      view: "visited",
      label: "Tutors you've viewed",
      count: counts.visited,
      icon: Eye,
      href: `${path}?view=visited`,
    },
  ] satisfies { view: VisitsView; [key: string]: unknown }[];
  const first = (page - 1) * PAGE_SIZE + 1;
  return (
    <ListPage
      userId={tutorId}
      title="Profile Visits"
      intro="See who has viewed your tutor profile recently."
      aside={
        <section className="flex items-center gap-4 rounded-xl border border-brand-teal-line bg-brand-teal-soft p-4 pr-8 shadow-sm">
          <RoundIcon icon={UsersRound} className="size-14" />
          <div>
            <h2 className="text-sm font-semibold">
              Profile activity this week
            </h2>
            <p className="text-sm text-brand-slate">
              <span className="block text-3xl font-semibold text-brand-ink">
                {counts.thisWeek}
              </span>{" "}
              {counts.thisWeek === 1 ? "person" : "people"} viewed your profile
            </p>
          </div>
        </section>
      }
    >
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        {counts.visited > 0 ? (
          <nav
            aria-label="Profile visits sections"
            className="grid md:grid-cols-2"
          >
            {tabs.map(({ view: tab, label, count, icon: Icon, href }) => (
              <Link
                key={tab}
                href={href}
                aria-current={tab === view ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 border-t-2 px-5 py-4 text-sm font-semibold -outline-offset-2",
                  tab === view
                    ? "border-brand-teal-dark text-brand-teal-dark"
                    : "border-transparent bg-muted text-brand-slate hover:bg-card",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
                {label} ({count})
              </Link>
            ))}
          </nav>
        ) : null}
        <header className="flex flex-col gap-3 border-b bg-brand-teal-soft px-5 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-semibold">{words[view].title}</h2>
            <p className="mt-1 text-sm text-brand-slate">{words[view].intro}</p>
          </div>
          {view === "viewed-you" ? (
            <Link
              href={profilePath(tutorId, "tips")}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "text-brand-teal-dark",
              )}
            >
              <Lightbulb aria-hidden="true" />
              View profile tips
            </Link>
          ) : null}
        </header>
        {total === 0 ? (
          <div className="p-5">
            <EmptyState>
              Nobody has viewed your profile in the last 30 days.
            </EmptyState>
          </div>
        ) : (
          <>
            <ul className="divide-y">
              {items.map(({ person, visitedAt }) => (
                <li
                  key={person.id}
                  className={cn(
                    personRow,
                    "lg:grid-cols-[minmax(0,1.5fr)_minmax(0,0.8fr)_minmax(0,0.6fr)_auto]",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <PersonPhoto person={person} />
                    <div className="min-w-0 text-sm text-brand-slate">
                      <h3 className="flex flex-wrap items-center gap-2 text-lg font-semibold wrap-anywhere text-brand-ink">
                        {person.preferredName}
                        {isNew(visitedAt) ? <NewBadge /> : null}
                      </h3>
                      <p className="mt-1 font-medium">
                        {roleNames[person.role]}
                      </p>
                      <p className="mt-1">
                        {words[view].visit} {visitLabel(visitedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-3 text-sm">
                    <MapPin
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <p>
                      <span className="block font-semibold">Location</span>{" "}
                      {person.town}
                    </p>
                  </div>
                  <div className="text-sm">
                    <p className="font-semibold">Last active</p>
                    <LastActive date={person.lastOnlineAt} />
                  </div>
                  <Link
                    href={`${publicProfilePath(person.id)}?from=profile-visits`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-teal-dark hover:underline"
                  >
                    View profile
                    <span className="sr-only"> of {person.preferredName}</span>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-col gap-3 border-t px-5 py-4 md:flex-row md:items-center md:justify-between">
              <p className="text-sm text-brand-slate">
                Showing {first}-{first + items.length - 1} of {total}
              </p>
              <Pagination
                label="Profile visits pages"
                paged={visits}
                path={path}
                query={view === "visited" ? { view } : undefined}
              />
            </div>
          </>
        )}
      </section>
      <TipBand
        icon={Mail}
        title="Want more profile views?"
        text="Complete your profile and add more details to increase your chances of getting noticed."
      >
        <Link href={profilePath(tutorId)} className={buttonVariants()}>
          Improve my profile
        </Link>
      </TipBand>
    </ListPage>
  );
}
