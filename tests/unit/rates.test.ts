import { expect, it } from "vitest";
import { formatRate, formatRateRange } from "@/lib/profile/rates";

it("shows a rate in pounds, or a dash when not offered", () => {
  expect(formatRate(2550)).toBe("£25.50");
  expect(formatRate(null)).toBe("-");
});

it("shows a range, ignoring levels not taught that way", () => {
  expect(formatRateRange([3000, null, 2550])).toBe("£25.50-£30");
  expect(formatRateRange([3000, 3000])).toBe("£30");
  expect(formatRateRange([null])).toBe("-");
});
