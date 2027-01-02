import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Paged } from "@/lib/paging";
import { cn } from "@/lib/utils";

const box =
  "inline-flex h-9 min-w-9 items-center justify-center rounded-md border bg-card px-2 text-sm font-medium text-brand-ink";

/** The first, last and nearby pages, with a gap wherever some are left out. */
function nearbyPages(page: number, pages: number): number[] {
  return Array.from({ length: pages }, (_, index) => index + 1).filter(
    (number) =>
      number === 1 || number === pages || Math.abs(number - page) <= 1,
  );
}

/** Nothing when it all fits on one page. */
export function Pagination({
  label,
  paged: { page, pages },
  path,
  query,
}: {
  label: string;
  paged: Pick<Paged<unknown>, "page" | "pages">;
  path: string;
  /** What else the address says. */
  query?: Record<string, string>;
}) {
  if (pages <= 1) return null;
  const to = (number: number) =>
    `${path}?${new URLSearchParams({ ...query, page: String(number) })}`;
  const shown = nearbyPages(page, pages);
  return (
    <nav
      aria-label={label}
      className="flex flex-wrap items-center justify-center gap-2"
    >
      {page > 1 ? (
        <Link
          href={to(page - 1)}
          aria-label="Previous page"
          className={cn(box, "hover:bg-muted")}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
      {shown.map((number, index) => (
        <span key={number} className="contents">
          {index > 0 && number - shown[index - 1] > 1 ? (
            <span aria-hidden="true">...</span>
          ) : null}
          <Link
            href={to(number)}
            aria-label={`Page ${number}`}
            aria-current={number === page ? "page" : undefined}
            className={cn(
              box,
              number === page
                ? "border-brand-teal-dark bg-brand-teal-dark text-white"
                : "hover:bg-muted",
            )}
          >
            {number}
          </Link>
        </span>
      ))}
      {page < pages ? (
        <Link
          href={to(page + 1)}
          aria-label="Next page"
          className={cn(box, "hover:bg-muted")}
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : null}
    </nav>
  );
}
