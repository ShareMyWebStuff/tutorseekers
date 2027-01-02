import { addDays, ukToday } from "@/lib/availability";

/** Such as "Jan 2027". */
export const joinedLabel = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });

/** Such as "3 hours ago". The time is only saved every five minutes. */
export function lastOnlineLabel(date: Date): string {
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 10) return "Now";
  if (minutes < 60) return `${minutes} mins ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours === 1 ? "1 hour ago" : `${hours} hours ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

const ukDay = (date: Date) =>
  date.toLocaleDateString("en-CA", { timeZone: "Europe/London" });

/** Such as "2 Jan 2027". */
export const dayLabel = (date: Date) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Europe/London",
  });

/** Such as "today at 14:05", or "on 2 Jan 2027" when longer ago. */
export function visitLabel(date: Date): string {
  const day = ukDay(date);
  const today = ukToday();
  const time = date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  });
  if (day === today) return `today at ${time}`;
  if (day === addDays(today, -1)) return `yesterday at ${time}`;
  return `on ${dayLabel(date)}`;
}

/** Whether something happened in the last day. */
export const isNew = (date: Date) => Date.now() - date.getTime() < 86_400_000;
