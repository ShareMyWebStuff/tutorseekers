import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { chosenWeek, weekLinks } from "@/lib/availability";
import { joinedLabel, lastOnlineLabel } from "@/lib/profile/labels";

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
