import {
  showDate,
  weekdays,
  type Availability,
  type AvailabilityInput,
} from "@/lib/availability";

type Shown = Omit<Availability, "id">;

export const bookingModeWords: Record<
  AvailabilityInput["bookingMode"],
  { label: string; help: string; badge: string; line: string }
> = {
  direct: {
    label: "Request bookings directly",
    help: "Show learners a booking option for this availability.",
    badge: "Booking requests allowed",
    line: "Students can request a booking for this time",
  },
  message: {
    label: "Message for availability",
    help: "Ask learners to message you before you confirm the time.",
    badge: "Message me first",
    line: "Students must message you before arranging this time",
  },
};

export const dayNames = (chosen: number[]) =>
  weekdays
    .filter(({ value }) => chosen.includes(value))
    .map(({ label }) => label)
    .join(", ");

/** Such as "1 Jan 2027 - 5 Jan 2027". */
export function dateRange({ startDate, endDate }: Shown): string {
  if (startDate === endDate) return showDate(startDate);
  return `${showDate(startDate)} - ${endDate ? showDate(endDate) : "No end date"}`;
}

/** Which one a button is about, for screen readers. */
export const describe = (item: Shown) =>
  `${item.weekdays ? dayNames(item.weekdays) : dateRange(item)}, ${item.startTime} - ${item.endTime}`;
