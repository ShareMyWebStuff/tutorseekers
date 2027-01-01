import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  availabilitySchema,
  isDate,
  overlaps,
  timeOffSchema,
  ukNow,
  weekOf,
  weekStart,
  type AvailabilityInput,
} from "@/lib/availability";

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-07-01T08:30:00Z") });
});
afterEach(() => {
  vi.useRealTimers();
});

/** Mondays from 9 to 12, for ever. 5 July 2027 is a Monday. */
const mondays: AvailabilityInput = {
  startDate: "2027-07-05",
  endDate: null,
  weekdays: [1],
  startTime: "09:00",
  endTime: "12:00",
  bookingMode: "direct",
};

const problems = (values: object) =>
  availabilitySchema
    .safeParse({ ...mondays, ...values })
    .error?.issues.map(({ path }) => path[0]);

it("tells the time in the UK, in summer too", () => {
  expect(ukNow()).toBe("2027-07-01 09:30");
  expect(weekStart("2027-07-04")).toBe("2027-06-28");
  expect(weekStart("2027-07-05")).toBe("2027-07-05");
  for (const wrong of ["2027-02-30", "9999-12-31", "soon"]) {
    expect(isDate(wrong)).toBe(false);
  }
});

describe("what can be saved", () => {
  it("accepts sensible availability", () => {
    expect(problems({})).toBeUndefined();
    expect(problems({ weekdays: null, endDate: "2027-07-09" })).toBeUndefined();
    // Something that began long ago can still be changed.
    expect(
      problems({
        id: "0d5a1a7e-6c1f-4c6a-9c6e-0a4c7a1f1b11",
        startDate: "2026-01-01",
      }),
    ).toBeUndefined();
  });
  it.each([
    [{ startDate: "2027-06-30" }, "startDate"],
    [{ startDate: "" }, "startDate"],
    [{ endDate: "2027-07-01" }, "endDate"],
    [{ weekdays: null }, "endDate"],
    [{ endTime: "09:00" }, "endTime"],
    [{ endTime: "09:59" }, "endTime"],
    [{ endTime: "25:00" }, "endTime"],
    [{ weekdays: [] }, "weekdays"],
    [{ weekdays: [7] }, "weekdays"],
    [{ weekdays: [2], endDate: "2027-07-05" }, "weekdays"],
  ])("refuses %j", (values, field) => {
    expect(problems(values)).toContain(field);
  });

  it("checks time off", () => {
    const off = {
      startDate: "2027-07-01",
      startTime: "09:00",
      endDate: "2027-07-14",
      endTime: "17:00",
      note: "",
    };
    const isFine = (values: object) =>
      timeOffSchema.safeParse({ ...off, ...values }).success;
    expect(isFine({})).toBe(true);
    expect(isFine({ endDate: "2027-07-01", endTime: "09:31" })).toBe(true);
    expect(isFine({ endDate: "2027-07-01", endTime: "09:30" })).toBe(false);
    expect(isFine({ endDate: "2027-07-01", endTime: "08:00" })).toBe(false);
    expect(isFine({ note: "x".repeat(201) })).toBe(false);
  });
});

it.each([
  [{}, true],
  [{ startTime: "12:00", endTime: "13:00" }, false],
  [{ startTime: "11:00", endTime: "13:00" }, true],
  [{ weekdays: [2, 3] }, false],
  [{ weekdays: [3, 1], startDate: "2030-01-01" }, true],
  [{ weekdays: null, endDate: "2027-07-05" }, true],
  [{ weekdays: null, startDate: "2027-07-06", endDate: "2027-07-11" }, false],
  [{ weekdays: null, startDate: "2027-07-06", endDate: "2027-07-12" }, true],
  [{ startDate: "2027-06-01", endDate: "2027-07-04" }, false],
])("knows whether Mondays overlap %j", (values, expected) => {
  const other = { ...mondays, ...values };
  expect(overlaps(mondays, other)).toBe(expected);
  expect(overlaps(other, mondays)).toBe(expected);
});

it("shows a week, with time off marked", () => {
  const add = (id: string, values: object) => ({ ...mondays, ...values, id });
  const week = weekOf(
    "2027-07-05",
    [
      add("afternoon", { startTime: "12:00", endTime: "14:00" }),
      add("morning", { weekdays: [1, 3] }),
      add("once", {
        weekdays: null,
        startDate: "2027-07-10",
        endDate: "2027-07-10",
        bookingMode: "message",
      }),
    ],
    [
      {
        startDate: "2027-07-05",
        startTime: "10:00",
        endDate: "2027-07-05",
        endTime: "11:00",
      },
      {
        startDate: "2027-07-09",
        startTime: "18:00",
        endDate: "2027-07-20",
        endTime: "10:00",
      },
    ],
  );
  const shown = week.map(({ windows }) =>
    windows.map(
      ({ startTime, endTime, isAway }) =>
        `${startTime}-${endTime}${isAway ? " away" : ""}`,
    ),
  );
  expect(week[0].date).toBe("2027-07-05");
  expect(shown).toEqual([
    ["09:00-10:00", "10:00-11:00 away", "11:00-14:00"],
    [],
    ["09:00-12:00"],
    [],
    [],
    ["09:00-12:00 away"],
    [],
  ]);
  expect(week[5].windows[0].bookingMode).toBe("message");
});
