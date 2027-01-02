import {
  Bookmark,
  Heart,
  MapPin,
  Scale,
  Search,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { PlaceholderLink } from "@/components/placeholder-link";
import { buttonVariants } from "@/components/ui/button";
import type { Favourites } from "@/lib/profile/favourites";
import type { Person } from "@/lib/profile/public";
import { formatRateRange } from "@/lib/profile/rates";
import { favouritesPath, publicProfilePath } from "@/lib/session";
import { cn } from "@/lib/utils";
import { RemoveFavourite } from "./favourite-button";
import { EmptyList, ListPage, TipBand } from "./list-page";
import { Pagination } from "./pagination";
import { PersonPhoto } from "./person";

/** The tutors a parent or student has saved. */
export function SavedTutors({
  userId,
  saved,
}: {
  userId: string;
  saved: Favourites;
}) {
  return (
    <ListPage
      userId={userId}
      title="Favourites"
      intro="Review the tutors you have saved, then jump back into their profiles when you are ready."
    >
      {saved.total === 0 ? (
        <EmptyList
          icon={Heart}
          title="No favourites yet"
          text="You haven't saved any tutors yet. When you find tutors you like, click the heart on their profile to add them here."
          ideas={[
            {
              icon: Bookmark,
              title: "Save tutors",
              text: "Shortlist tutors you like for later.",
            },
            {
              icon: Scale,
              title: "Compare easily",
              text: "Compare tutors side by side to find the best match.",
            },
            {
              icon: Heart,
              title: "Find the right fit",
              text: "Choose the perfect tutor for your learning goals.",
            },
          ]}
        >
          <FindTutor label="Find a Tutor" className={buttonVariants()} />
        </EmptyList>
      ) : (
        <>
          <section className="space-y-5 rounded-xl border bg-card p-5 shadow-sm md:p-6">
            <h2 className="font-semibold">
              {saved.total} {saved.total === 1 ? "tutor" : "tutors"} saved
            </h2>
            <ul className="space-y-5">
              {saved.items.map(({ person }) => (
                <SavedTutor key={person.id} tutor={person} />
              ))}
            </ul>
            <Pagination
              label="Favourites pages"
              paged={saved}
              path={favouritesPath(userId)}
            />
          </section>
          <TipBand
            icon={Heart}
            title="Tip: Shortlist your favourites"
            text="Save tutors you like to compare them easily and find the best match for your learning goals."
          >
            <FindTutor
              label="Find more tutors"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "text-brand-teal-dark",
              )}
            />
          </TipBand>
        </>
      )}
    </ListPage>
  );
}

/** Tutor search is not built yet. */
function FindTutor({ label, className }: { label: string; className: string }) {
  return (
    <PlaceholderLink className={className}>
      <Search aria-hidden="true" />
      {label}
    </PlaceholderLink>
  );
}

function SavedTutor({ tutor }: { tutor: Person }) {
  const { preferredName, teaching } = tutor;
  const offers = [
    tutor.teachesAtHome ? "In person" : null,
    tutor.teachesOnline ? "Online" : null,
    tutor.qualifiedTeacher ? "Teacher" : null,
    tutor.travelMiles > 0 ? "Will travel" : null,
  ].filter((offer) => offer !== null);
  const tag =
    "inline-flex items-center gap-1.5 rounded-md bg-brand-teal-soft px-3 py-1.5 text-xs font-semibold text-brand-teal-dark";
  return (
    <li className="grid gap-6 rounded-xl border p-5 shadow-sm lg:grid-cols-[minmax(0,1fr)_200px]">
      <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
        <PersonPhoto person={tutor} />
        <div className="min-w-0">
          <h3 className="text-2xl font-semibold wrap-anywhere">
            {preferredName}
          </h3>
          {teaching ? (
            <p className="mt-2 text-sm text-brand-slate">
              {teaching.subjects.join(", ")} · {teaching.levels.join(", ")}
            </p>
          ) : null}
          <p className="mt-3 max-w-2xl text-sm leading-6 wrap-anywhere text-brand-slate">
            {tutor.title ||
              "View this tutor's profile to learn more about their teaching style, subjects and availability."}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {tutor.isDbsVerified ? (
              <li className={tag}>
                <ShieldCheck className="size-4" aria-hidden="true" />
                DBS Verified
              </li>
            ) : null}
            {offers.map((offer) => (
              <li key={offer} className={tag}>
                {offer}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="lg:text-right">
          {teaching ? (
            <p className="text-sm text-brand-slate">
              From{" "}
              <span className="text-2xl font-semibold text-brand-ink">
                {formatRateRange([teaching.fromPence])}
              </span>{" "}
              /hr
            </p>
          ) : null}
          <p className="mt-2 flex items-center gap-1.5 text-sm text-brand-slate lg:justify-end">
            <MapPin className="size-4 shrink-0" aria-hidden="true" />
            {tutor.town}
          </p>
        </div>
        <Link
          href={`${publicProfilePath(tutor.id)}?from=favourites`}
          className={buttonVariants()}
        >
          View profile
          <span className="sr-only"> of {preferredName}</span>
        </Link>
        <RemoveFavourite tutorId={tutor.id} name={preferredName} />
      </div>
    </li>
  );
}
