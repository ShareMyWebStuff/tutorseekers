import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GeonamesCredit } from "@/components/geonames-credit";
import { Pagination } from "@/components/people/pagination";
import { TutorCard } from "@/components/search/tutor-card";
import { TutorSearchForm } from "@/components/search/tutor-search-form";
import { buttonVariants } from "@/components/ui/button";
import { SEARCH_MILES } from "@/lib/geography/nearby";
import { legalPath } from "@/lib/legal-docs";
import { canFavourite, findFavourites } from "@/lib/profile/favourites";
import {
  parseTutorSearch,
  TUTOR_SEARCH_PATH,
  tutorSearchQuery,
} from "@/lib/search/criteria";
import { searchTutors, type TutorResults } from "@/lib/search/tutors";
import { currentUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tutor Search" };

/** Open to visitors, as tutors' own pages are. */
export default async function TutorSearchPage({
  searchParams,
}: PageProps<"/tutor-search">) {
  const wanted = parseTutorSearch(await searchParams);
  const [viewer, results] = await Promise.all([
    currentUser(),
    searchTutors(wanted),
  ]);
  const { search, catalogue, subject, levelName, near, total, items } = results;
  const saved =
    viewer && canFavourite(viewer)
      ? await findFavourites(
          viewer.id,
          items.map(({ id }) => id),
        )
      : null;
  const query = tutorSearchQuery(search);
  const taught = [subject?.name, levelName].filter(Boolean).join(" ");
  const pages = (label: string) => (
    <Pagination
      label={label}
      paged={results}
      path={TUTOR_SEARCH_PATH}
      query={Object.fromEntries(new URLSearchParams(query))}
    />
  );

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-6 px-4 py-8 text-brand-ink md:px-6 md:py-10">
      <header className="space-y-2">
        <p className="text-sm font-semibold tracking-widest text-brand-teal uppercase">
          Tutor search
        </p>
        <h1 className="text-3xl font-semibold">
          {taught ? `${taught} Tutors` : "Find a Tutor"}
        </h1>
        <p className="max-w-3xl text-sm text-brand-slate">
          Search by subject, level, location and lesson start date, then refine
          the results with filters and weekly availability.
        </p>
      </header>

      <TutorSearchForm
        search={search}
        catalogue={catalogue}
        locationProblem={
          near && !near.location
            ? "We could not find that town or postcode."
            : undefined
        }
      />

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div role="status">
          <p className="text-lg font-semibold">
            {total} {total === 1 ? "tutor" : "tutors"} found
          </p>
          <p className="text-sm text-brand-slate">{scope(results)}</p>
        </div>
        {pages("Tutor search pages")}
      </div>

      {total === 0 ? (
        <div className="rounded-2xl border border-dashed bg-card p-8 text-center">
          <h2 className="text-xl font-semibold">
            No tutors matched this search
          </h2>
          <p className="mt-2 text-sm text-brand-slate">
            Try another level or location, or removing some of the filters.
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((tutor) => (
            <TutorCard
              key={tutor.id}
              tutor={tutor}
              query={query}
              isFavourite={saved && saved.has(tutor.id)}
            />
          ))}
        </ul>
      )}
      {pages("More tutor search pages")}

      <section className="flex flex-col gap-4 rounded-lg border border-brand-teal-line bg-brand-teal-soft px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-brand-teal-dark">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Look for the DBS tick</h2>
            <p className="mt-1 text-sm text-brand-slate">
              It means we have checked a DBS certificate from the last 12
              months. Tutors tell us themselves if they teach, study or have a
              degree.
            </p>
          </div>
        </div>
        <Link
          href={legalPath("safeguarding")}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "text-brand-teal-dark",
          )}
        >
          Learn more
          <span className="sr-only"> about safeguarding</span>
        </Link>
      </section>
      <GeonamesCredit />
    </div>
  );
}

/** Who the number of tutors covers. */
function scope({ search, near, page, pages }: TutorResults): string {
  const where = search.isOnline
    ? "Teaching online"
    : !near
      ? "Anywhere"
      : near.location
        ? `Within ${SEARCH_MILES} miles of ${near.label}, or teaching online`
        : "Teaching online only, as we do not know that place";
  return `${where} · Page ${page} of ${pages}`;
}
