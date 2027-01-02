import { z } from "zod";

/**
 * When tutors can teach. Shared by the browser and the server. Dates are like
 * "2027-01-31" and times like "09:30", as on a clock in the UK, so they compare
 * correctly as text and never need changing between time zones.
 */

export const bookingModes = ["direct", "message"] as const;

/** From Monday. Numbered as in JavaScript, where Sunday is 0. */
export const weekdays = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 0, label: "Sunday" },
];

/** The shortest lesson, so anything shorter could never be booked. */
const MIN_MINUTES = 60;
export const MAX_AVAILABILITY = 50;
export const MAX_TIME_OFF = 100;
export const TIME_OFF_NOTE_MAX = 200;

const inUk = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/London",
  dateStyle: "short",
  timeStyle: "short",
});
/** Such as "2027-01-31 09:30". */
export const ukNow = () => inUk.format(new Date());
export const ukToday = () => ukNow().slice(0, 10);

export function addDays(date: string, days: number): string {
  const moved = new Date(`${date}T00:00:00Z`);
  moved.setUTCDate(moved.getUTCDate() + days);
  return moved.toISOString().slice(0, 10);
}

export const weekdayOf = (date: string) =>
  new Date(`${date}T00:00:00Z`).getUTCDay();

/** The Monday on or before a date. */
export const weekStart = (date: string) =>
  addDays(date, -((weekdayOf(date) + 6) % 7));

/** Such as "1 Jan 2027", or with other parts. */
export const showDate = (
  date: string,
  parts: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    year: "numeric",
  },
) =>
  new Intl.DateTimeFormat("en-GB", { ...parts, timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );

const minutesOf = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// These abort, as the checks between fields cannot work with a broken date.
const date = (message: string) =>
  z.iso
    .date({ error: message, abort: true })
    .refine((value) => value > "2000" && value < "2100", {
      message,
      abort: true,
    });
export const isDate = (value: string) => date("").safeParse(value).success;
const time = (message: string) =>
  z.iso.time({ precision: -1, error: message, abort: true });

/** The week in an address, or this week if it has passed or makes no sense. */
export function chosenWeek(value: unknown): string {
  const thisMonday = weekStart(ukToday());
  return typeof value === "string" && isDate(value) && value > thisMonday
    ? weekStart(value)
    : thisMonday;
}

/** Where a page's buttons for other weeks lead. None before this week. */
export function weekLinks(
  path: string,
  monday: string,
  /** What else the address says. */
  query?: Record<string, string>,
) {
  const to = (date: string) =>
    `${path}?${new URLSearchParams({ week: date, ...query })}`;
  return {
    previousHref:
      monday > weekStart(ukToday()) ? to(addDays(monday, -7)) : undefined,
    nextHref: to(addDays(monday, 7)),
  };
}

export const availabilitySchema = z
  .strictObject({
    /** The one to change. Left out when adding one. */
    id: z.uuid().optional(),
    startDate: date("Choose a start date."),
    /** Null carries on for ever. */
    endDate: date("Choose an end date.").nullable(),
    /** Null is every day from the first date to the last. */
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .max(7)
      .transform((days) => [...new Set(days)])
      .nullable(),
    startTime: time("Choose a start time."),
    endTime: time("Choose an end time."),
    /** Whether families can ask to book, or must send a message first. */
    bookingMode: z.enum(bookingModes),
  })
  .superRefine((input, context) => {
    const wrong = (path: string, message: string) =>
      context.addIssue({ code: "custom", path: [path], message });
    if (!input.id && input.startDate < ukToday()) {
      wrong("startDate", "Choose a date that has not passed.");
    }
    if (!input.endDate && !input.weekdays) {
      wrong("endDate", "Choose an end date.");
    }
    if (input.endDate && input.endDate < input.startDate) {
      wrong("endDate", "The end date must be on or after the start date.");
    }
    if (input.endTime <= input.startTime) {
      wrong("endTime", "The end time must be after the start time.");
    } else if (
      minutesOf(input.endTime) - minutesOf(input.startTime) <
      MIN_MINUTES
    ) {
      wrong(
        "endTime",
        "Allow at least an hour, so there is time for a lesson.",
      );
    }
    if (input.weekdays?.length === 0) {
      wrong("weekdays", "Choose at least one day.");
    } else if (datesOf(input, input.startDate, 7).length === 0) {
      wrong("weekdays", "None of these days fall between your dates.");
    }
  });
export type AvailabilityInput = z.output<typeof availabilitySchema>;
export type Availability = AvailabilityInput & { id: string };

export const timeOffSchema = z
  .strictObject({
    startDate: date("Choose the first day."),
    startTime: time("Choose a start time."),
    endDate: date("Choose the last day."),
    endTime: time("Choose an end time."),
    note: z
      .string()
      .trim()
      .max(TIME_OFF_NOTE_MAX, `Use ${TIME_OFF_NOTE_MAX} characters or fewer.`),
  })
  .superRefine(({ startDate, startTime, endDate, endTime }, context) => {
    const end = `${endDate} ${endTime}`;
    const message =
      end <= `${startDate} ${startTime}`
        ? "The end must be after the start."
        : end <= ukNow()
          ? "Choose a time that has not passed."
          : null;
    if (message) {
      context.addIssue({ code: "custom", path: ["endDate"], message });
    }
  });
export type TimeOffInput = z.output<typeof timeOffSchema>;
export type TimeOff = TimeOffInput & { id: string };

export const removeByIdSchema = z.strictObject({ id: z.uuid() });

type Pattern = Pick<AvailabilityInput, "startDate" | "endDate" | "weekdays">;

/** Which of the `count` days from `first` it covers. */
function datesOf(pattern: Pattern, first: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) =>
    addDays(first, index),
  ).filter(
    (day) =>
      day >= pattern.startDate &&
      (!pattern.endDate || day <= pattern.endDate) &&
      (!pattern.weekdays || pattern.weekdays.includes(weekdayOf(day))),
  );
}

/** Whether two would ever cover the same moment. */
export function overlaps(a: AvailabilityInput, b: AvailabilityInput): boolean {
  if (a.startTime >= b.endTime || b.startTime >= a.endTime) return false;
  // From where both have begun they repeat each week, so one week is enough.
  const first = a.startDate > b.startDate ? a.startDate : b.startDate;
  const days = datesOf(b, first, 7);
  return datesOf(a, first, 7).some((day) => days.includes(day));
}

export type AvailabilityWindow = {
  startTime: string;
  endTime: string;
  bookingMode: AvailabilityInput["bookingMode"];
  /** They are on holiday or ill. Never say which to anyone else. */
  isAway: boolean;
};
export type AvailabilityDay = { date: string; windows: AvailabilityWindow[] };

/** What someone's week looks like, from a Monday. */
export function weekOf(
  monday: string,
  availability: Availability[],
  timeOff: Omit<TimeOffInput, "note">[],
): AvailabilityDay[] {
  const away = timeOff.map((off) => ({
    start: `${off.startDate} ${off.startTime}`,
    end: `${off.endDate} ${off.endTime}`,
  }));
  return Array.from({ length: 7 }, (_, index) => {
    const day = addDays(monday, index);
    const windows = availability
      .filter((each) => datesOf(each, day, 1).length > 0)
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .flatMap(({ startTime, endTime, bookingMode }) => {
        const start = `${day} ${startTime}`;
        const end = `${day} ${endTime}`;
        // Split wherever time off begins or ends.
        const edges = [
          start,
          end,
          ...away.flatMap((off) => [off.start, off.end]),
        ]
          .filter((edge) => edge >= start && edge <= end)
          .sort();
        return [...new Set(edges)].slice(0, -1).map((from, part, all) => ({
          startTime: from.slice(11),
          endTime: (all[part + 1] ?? end).slice(11),
          bookingMode,
          isAway: away.some((off) => off.start <= from && from < off.end),
        }));
      });
    return { date: day, windows: joinTouching(windows) };
  });
}

function joinTouching(windows: AvailabilityWindow[]): AvailabilityWindow[] {
  const joined: AvailabilityWindow[] = [];
  for (const next of windows) {
    const last = joined.at(-1);
    if (
      last?.endTime === next.startTime &&
      last.bookingMode === next.bookingMode &&
      last.isAway === next.isAway
    ) {
      last.endTime = next.endTime;
    } else {
      joined.push({ ...next });
    }
  }
  return joined;
}
