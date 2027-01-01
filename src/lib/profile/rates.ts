/** Hourly rates are kept in pence, and null when not offered. */

export const formatRate = (pence: number | null) =>
  pence ? `£${(pence / 100).toFixed(2)}` : "-";

/** Such as £25-£32.50, leaving out the pence when there are none. */
export function formatRateRange(rates: (number | null)[]): string {
  const offered = rates.filter((rate) => rate !== null);
  if (offered.length === 0) return "-";
  const short = (pence: number) => formatRate(pence).replace(/\.00$/, "");
  const lowest = short(Math.min(...offered));
  const highest = short(Math.max(...offered));
  return lowest === highest ? lowest : `${lowest}-${highest}`;
}
