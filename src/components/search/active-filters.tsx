import { X } from "lucide-react";
import Link from "next/link";
import {
  anyTutor,
  tutorSearchHref,
  type TutorSearch,
} from "@/lib/search/criteria";
import { activeFilters } from "./filter-words";

/** The filters in use, each a link to the same search without it. */
export function ActiveFilters({ search }: { search: TutorSearch }) {
  const filters = activeFilters(search);
  if (filters.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Filters in use">
      {filters.map(({ label, fields }) => (
        <li key={label}>
          <Link
            href={tutorSearchHref({
              ...search,
              ...Object.fromEntries(
                fields.map((field) => [field, anyTutor[field]]),
              ),
              page: 1,
            })}
            aria-label={`Remove ${label} filter`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#e3e5ea] px-3 py-1.5 text-sm font-medium text-[#344050] transition-colors hover:bg-[#d7dae1]"
          >
            {label}
            <X
              className="size-5 rounded-full bg-[#c8ccd4] p-0.5"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
