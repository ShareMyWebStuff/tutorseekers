import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chosenWeek, weekLinks } from "@/lib/availability";
import { joinedLabel, lastOnlineLabel, visitLabel } from "@/lib/profile/labels";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-07-07T12:00:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

it.each([
  [0, "Now"],
  [9, "Now"],
  [10, "10 mins ago"],
  [59, "59 mins ago"],
  [60, "1 hour ago"],
  [23 * 60, "23 hours ago"],
  [24 * 60, "1 day ago"],
  [72 * 60, "3 days ago"],
])("says when someone was online %i minutes ago", (minutes, label) => {
  expect(lastOnlineLabel(new Date(Date.now() - minutes * 60_000))).toBe(label);
});

it("says when someone joined, in UK time", () => {
  expect(joinedLabel(new Date("2027-06-30T23:30:00Z"))).toBe("Jul 2027");
});

it("only shows this week and later ones", () => {
  const thisWeek = "2027-07-05";
  for (const value of [undefined, "", "soon", "2027-07-01", ["2027-08-01"]]) {
    expect(chosenWeek(value)).toBe(thisWeek);
  }
  expect(chosenWeek("2027-07-14")).toBe("2027-07-12");
  expect(weekLinks("/x", thisWeek)).toEqual({
    previousHref: undefined,
    nextHref: "/x?week=2027-07-12",
  });
  expect(weekLinks("/x", "2027-07-12").previousHref).toBe("/x?week=2027-07-05");
});

it("says when someone visited, on a UK clock", () => {
  // Half past midnight on 2 July in the UK, but still 1 July in UTC.
  vi.useFakeTimers({ now: new Date("2027-07-01T23:30:00Z") });
  const label = (date: string) => visitLabel(new Date(date));
  expect(label("2027-07-01T23:05:00Z")).toBe("today at 00:05");
  expect(label("2027-07-01T22:55:00Z")).toBe("yesterday at 23:55");
  expect(label("2027-06-30T12:00:00Z")).toBe("on 30 Jun 2027");
  vi.useRealTimers();
});
