import { Check, MapPin, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { FaUserCircle } from "react-icons/fa";
import { FavouriteButton } from "@/components/people/favourite-button";
import { buttonVariants } from "@/components/ui/button";
import { formatRateRange } from "@/lib/profile/rates";
import type { FoundTutor } from "@/lib/search/tutors";
import { publicProfilePath } from "@/lib/session";
import { cn } from "@/lib/utils";

/** How long someone counts as new, as on the original site. */
const NEW_DAYS = 30;

const isNew = (joined: Date) =>
  Date.now() - joined.getTime() < NEW_DAYS * 86_400_000;

/** One tutor in the search results. */
export function TutorCard({
  tutor,
  query,
  isFavourite,
}: {
  tutor: FoundTutor;
  /** The search, so their page can lead back to it. */
  query: string;
  /** Null for people who cannot save tutors. */
  isFavourite: boolean | null;
}) {
  const { preferredName } = tutor;
  const offers = [
    ["Home", tutor.teachesAtHome],
    ["Online", tutor.onlineFrom !== null],
    ["Travel", tutor.travelMiles > 0],
    ["Teacher", tutor.qualifiedTeacher],
    ["Student", tutor.inEducation],
    ["Degree", tutor.hasDegree],
    ["DBS", tutor.isDbsVerified],
  ] as const;
  const back = new URLSearchParams({ from: "search", search: query });
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border bg-card text-brand-ink shadow-[0_10px_30px_rgba(8,24,35,0.06)]">
      <div className="relative aspect-[5/4] bg-[#eef4fa]">
        {tutor.photoUrl ? (
          <Image
            src={tutor.photoUrl}
            // Their name is just below.
            alt=""
            fill
            unoptimized
            className="object-cover"
          />
        ) : (
          <span className="flex h-full items-center justify-center">
            <FaUserCircle
              className="size-20 text-[#86a4bd]"
              aria-hidden="true"
            />
          </span>
        )}
        {isNew(tutor.createdAt) ? (
          <span className="absolute top-3 left-3 rounded-full bg-[#f6c763] px-2.5 py-1 text-xs font-semibold text-[#5e4400]">
            New
          </span>
        ) : null}
        {isFavourite !== null ? (
          <FavouriteButton
            // A new one once the page knows better, such as after going back.
            key={String(isFavourite)}
            tutorId={tutor.id}
            name={preferredName}
            isFavourite={isFavourite}
            className="absolute top-3 right-3"
          />
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-xl font-semibold">{preferredName}</h2>
            <p className="mt-1 flex items-center gap-1 text-sm text-brand-slate">
              <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tutor.town}</span>
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs font-semibold text-brand-slate">
              Lesson rate
            </p>
            <p className="mt-1 text-lg font-semibold">
              {formatRateRange([
                tutor.inPersonFrom,
                tutor.inPersonTo,
                tutor.onlineFrom,
                tutor.onlineTo,
              ])}
            </p>
          </div>
        </div>
        <p className="line-clamp-2 text-sm leading-5 wrap-anywhere text-brand-slate">
          {tutor.title || `${tutor.teaching?.subjects[0] ?? "Private"} tutor`}
        </p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[13px]">
          {offers.map(([label, hasIt]) => {
            const Icon = hasIt ? Check : X;
            return (
              <div
                key={label}
                className="flex items-center justify-between gap-2"
              >
                <dt>{label}</dt>
                <dd>
                  <Icon
                    className={cn("size-4", !hasIt && "text-[#7a8a99]")}
                    aria-hidden="true"
                  />
                  <span className="sr-only">{hasIt ? "Yes" : "No"}</span>
                </dd>
              </div>
            );
          })}
        </dl>
        <Link
          href={`${publicProfilePath(tutor.id)}?${back}`}
          className={cn(
            buttonVariants({ variant: "outline" }),
            "mt-auto w-full text-brand-teal-dark",
          )}
        >
          View Profile
          <span className="sr-only"> of {preferredName}</span>
        </Link>
      </div>
    </li>
  );
}
