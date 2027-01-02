const inUk = (date: Date, options: Intl.DateTimeFormatOptions) =>
  date.toLocaleString("en-GB", { timeZone: "Europe/London", ...options });

/** Such as "2 Jan 2027, 14:05". */
export const timeLabel = (date: Date) =>
  inUk(date, { dateStyle: "medium", timeStyle: "short" });

/** The time if it was today, or else the date. */
export function shortTimeLabel(date: Date, now = new Date()): string {
  const day = (value: Date) => inUk(value, { dateStyle: "short" });
  return day(date) === day(now)
    ? inUk(date, { timeStyle: "short" })
    : inUk(date, { dateStyle: "medium" });
}

export type MessagePart = { text: string; href?: string };

/** Splits out web addresses, leaving any full stop or bracket after them. */
export function splitLinks(message: string): MessagePart[] {
  const parts: MessagePart[] = [];
  let end = 0;
  for (const match of message.matchAll(
    /\bhttps?:\/\/[^\s<>"]*[^\s<>".,;:!?'()]/gi,
  )) {
    const [address] = match;
    if (!URL.canParse(address)) continue;
    if (match.index > end)
      parts.push({ text: message.slice(end, match.index) });
    parts.push({ text: address, href: address });
    end = match.index + address.length;
  }
  if (end < message.length) parts.push({ text: message.slice(end) });
  return parts;
}
