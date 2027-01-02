import {
  CalendarDays,
  ChevronRight,
  Heart,
  PencilLine,
  Star,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { panelStyle } from "@/components/profile/cards";
import { buttonVariants } from "@/components/ui/button";
import type { Favourites } from "@/lib/profile/favourites";
import { dayLabel, isNew } from "@/lib/profile/labels";
import { favouritesPath, profilePath, publicProfilePath } from "@/lib/session";
import { cn } from "@/lib/utils";
import { EmptyList, ListPage } from "./list-page";
import { Pagination } from "./pagination";
import { NewBadge, personRow, PersonPhoto, roleNames } from "./person";

const tips = [
  {
    icon: UserRound,
    title: "Add a profile photo",
    text: "Families like to see who they could be learning with.",
  },
  {
    icon: PencilLine,
    title: "Write a strong bio",
    text: "Tell students what makes your teaching unique.",
  },
  {
    icon: CalendarDays,
    title: "Keep your availability up to date",
    text: "Students can only book when you're available.",
  },
];

/** The parents and students who have saved a tutor. */
export function SavedBy({
  tutorId,
  saved,
}: {
  tutorId: string;
  saved: Favourites;
}) {
  return (
    <ListPage
      userId={tutorId}
      title="Favourites"
      intro="Students who favourite you are more likely to book lessons. Reach out to them to get started."
      aside={
        <p className="flex items-center gap-4 rounded-xl border bg-card p-4 pr-8 text-sm text-brand-slate shadow-sm">
          <Heart className="size-10 text-[#ec4c7a]" aria-hidden="true" />
          <span>
            <span className="block text-2xl font-semibold text-brand-ink">
              {saved.total}
            </span>{" "}
            Total favourites
          </span>
        </p>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        {saved.total === 0 ? (
          <EmptyList
            icon={Heart}
            title="You don't have any favourites yet"
            text="Get your profile in front of more students and start building meaningful connections."
            ideas={[
              {
                icon: UserRound,
                title: "Complete your profile",
                text: "Add a photo, bio and your subjects.",
              },
              {
                icon: CalendarDays,
                title: "Set your availability",
                text: "Let students know when you're available.",
              },
              {
                icon: Star,
                title: "Highlight your strengths",
                text: "Showcase your experience and results.",
              },
            ]}
          >
            <Link href={profilePath(tutorId)} className={buttonVariants()}>
              Edit Profile
            </Link>
          </EmptyList>
        ) : (
          <section className="min-w-0 overflow-hidden rounded-xl border bg-card shadow-sm">
            <header className="border-b px-5 py-4">
              <h2 className="text-lg font-semibold">
                {saved.total} {saved.total === 1 ? "person has" : "people have"}{" "}
                favourited your tutor profile
              </h2>
              <p className="mt-1 text-sm text-brand-slate">
                Parents and students who are interested in your tutoring.
              </p>
            </header>
            <ul className="divide-y">
              {saved.items.map(({ person, savedAt }) => (
                <li
                  key={person.id}
                  className={cn(
                    personRow,
                    "md:grid-cols-[minmax(0,1fr)_140px_auto] md:items-center",
                  )}
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <PersonPhoto person={person} />
                    <div className="min-w-0 text-sm text-brand-slate">
                      <h3 className="flex flex-wrap items-center gap-2 text-base font-semibold wrap-anywhere text-brand-ink">
                        {person.preferredName}
                        {isNew(savedAt) ? <NewBadge /> : null}
                      </h3>
                      <p className="mt-1 font-medium">
                        {roleNames[person.role]}
                      </p>
                      <p className="mt-1">{person.town}</p>
                    </div>
                  </div>
                  <p className="text-sm text-brand-slate">
                    <span className="block font-semibold">Favourited on</span>{" "}
                    {dayLabel(savedAt)}
                  </p>
                  <Link
                    href={`${publicProfilePath(person.id)}?from=favourites`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-teal-dark hover:underline"
                  >
                    View profile
                    <span className="sr-only"> of {person.preferredName}</span>
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
            {saved.pages > 1 ? (
              <div className="border-t px-5 py-4">
                <Pagination
                  label="Favourites pages"
                  paged={saved}
                  path={favouritesPath(tutorId)}
                />
              </div>
            ) : null}
          </section>
        )}
        <aside className={panelStyle} aria-labelledby="favourite-tips">
          <h2 id="favourite-tips" className="text-lg font-semibold">
            Tips to get more favourites
          </h2>
          <ul className="mt-6 space-y-6">
            {tips.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <Icon
                  className="mt-1 size-8 shrink-0 text-brand-teal-dark"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  <p className="mt-1 text-sm leading-5 text-brand-slate">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <Link
            href={publicProfilePath(tutorId)}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-7 w-full text-brand-teal-dark",
            )}
          >
            View My Public Profile
          </Link>
        </aside>
      </div>
    </ListPage>
  );
}
