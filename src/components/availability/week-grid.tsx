import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/profile/cards";
import { buttonVariants } from "@/components/ui/button";
import { addDays, showDate, type AvailabilityDay } from "@/lib/availability";
import { cn } from "@/lib/utils";

const HOUR_HEIGHT = 48;
/** More hours than this scroll. */
const VISIBLE_HOURS = 5;
const columns = "grid grid-cols-[44px_repeat(7,minmax(76px,1fr))] gap-2";

const hoursOf = (time: string) =>
  Number(time.slice(0, 2)) + Number(time.slice(3)) / 60;

/** A week of someone's availability, like a page of a diary. */
export function WeekGrid({
  days,
  previousHref,
  nextHref,
}: {
  days: AvailabilityDay[];
  /** Left out on the first week people may see. */
  previousHref?: string;
  nextHref: string;
}) {
  const windows = days.flatMap((day) => day.windows);
  const first = Math.floor(
    Math.min(...windows.map(({ startTime }) => hoursOf(startTime))),
  );
  const last = Math.ceil(
    Math.max(...windows.map(({ endTime }) => hoursOf(endTime))),
  );
  const monday = days[0].date;
  const arrow = cn(
    buttonVariants({ variant: "outline", size: "icon" }),
    "border-border text-brand-ink",
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="font-semibold">
          {showDate(monday, { day: "numeric", month: "short" })} -{" "}
          {showDate(addDays(monday, 6))}
        </p>
        <div className="flex gap-2">
          {previousHref ? (
            <Link
              href={previousHref}
              scroll={false}
              aria-label="Show previous week"
              className={arrow}
            >
              <ChevronLeft aria-hidden="true" />
            </Link>
          ) : null}
          <Link
            href={nextHref}
            scroll={false}
            aria-label="Show next week"
            className={arrow}
          >
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>
      </div>

      {windows.some(({ isAway }) => isAway) ? (
        <p className="text-sm text-brand-slate">
          Red times are unavailable because of holidays or illness.
        </p>
      ) : null}

      {windows.length === 0 ? (
        <EmptyState>
          No tutoring availability has been set up for this week.
        </EmptyState>
      ) : (
        <div
          role="region"
          aria-label="Availability this week"
          tabIndex={0}
          className="overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-ring"
          style={{ maxHeight: VISIBLE_HOURS * HOUR_HEIGHT + 68 }}
        >
          <div className="min-w-[650px]">
            <div
              aria-hidden="true"
              className={cn(columns, "sticky top-0 z-10 bg-card pb-3")}
            >
              <span />
              {days.map(({ date }) => (
                <span
                  key={date}
                  className="rounded-xl bg-[#f3f5f7] px-2 py-3 text-center text-sm font-medium"
                >
                  {showDate(date, { weekday: "short", day: "numeric" })}
                </span>
              ))}
            </div>
            <div
              className={columns}
              style={{ height: (last - first) * HOUR_HEIGHT }}
            >
              <div aria-hidden="true" className="text-xs">
                {Array.from({ length: last - first }, (_, index) => (
                  <div key={index} style={{ height: HOUR_HEIGHT }}>
                    {String(first + index).padStart(2, "0")}:00
                  </div>
                ))}
              </div>
              {days.map(({ date, windows }) => (
                <ul
                  key={date}
                  aria-label={showDate(date, {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                  })}
                  className="relative"
                  style={{
                    backgroundImage:
                      "linear-gradient(to bottom, #edf2f7 1px, transparent 0)",
                    backgroundSize: `100% ${HOUR_HEIGHT}px`,
                  }}
                >
                  {windows.map((window) => (
                    <li
                      key={window.startTime}
                      className={cn(
                        "absolute inset-x-0.5 overflow-hidden rounded-lg px-1 py-1 text-center text-xs leading-4 font-medium text-white shadow-sm",
                        window.isAway ? "bg-[#b93246]" : "bg-brand-teal-dark",
                      )}
                      style={{
                        top: (hoursOf(window.startTime) - first) * HOUR_HEIGHT,
                        height: Math.max(
                          (hoursOf(window.endTime) -
                            hoursOf(window.startTime)) *
                            HOUR_HEIGHT,
                          12,
                        ),
                      }}
                    >
                      {window.startTime} - {window.endTime}
                      {window.isAway ? (
                        <span className="sr-only"> unavailable</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
