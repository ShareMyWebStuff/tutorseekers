import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { addDays, ukToday } from "@/lib/availability";
import { parseCsv } from "@/lib/csv";
import { featuredSearchesCopy } from "@/lib/landing/copy";
import {
  anyTutor,
  parseTutorSearch,
  searchLocation,
  sortOf,
  subjectSlug,
  tutorSearchHref,
  tutorSearchQuery,
  wantedWeek,
  type TutorSearch,
} from "@/lib/search/criteria";

const read = (query: string) =>
  parseTutorSearch(Object.fromEntries(new URLSearchParams(query)));

describe("a tutor search in an address", () => {
  it("is empty until something is chosen", () => {
    expect(tutorSearchHref()).toBe("/tutor-search");
    expect(read("")).toEqual(anyTutor);
  });

  it("reads back what it wrote", () => {
    const search: TutorSearch = {
      subject: "maths",
      level: "ACADEMIC:3",
      isOnline: false,
      location: "M20 2",
      starting: addDays(ukToday(), 3),
      days: [1, 0],
      times: ["after-4"],
      minPrice: 20,
      maxPrice: 60,
      gender: "female",
      base: "uk",
      experience: ["teacher", "degree"],
      sort: "price-low",
      page: 3,
    };
    expect(read(tutorSearchQuery(search))).toEqual(search);
  });

  it("leaves out anything that makes no sense", () => {
    expect(
      read(
        "location=&lessonStarting=2020-01-01&availabilityDays=9&availabilityTimes=x&minPrice=-4&maxPrice=abc&gender=x&international=x&experience=x&sort=x&page=-1",
      ),
    ).toEqual(anyTutor);
    expect(read("minPrice=90&maxPrice=20")).toMatchObject({
      minPrice: 20,
      maxPrice: 90,
    });
    expect(read("maxPrice=9999").maxPrice).toBe(150);
    expect(parseTutorSearch({ page: ["2", "3"] }).page).toBe(2);
  });

  it.each([
    ["M20 2RN", "M20 2"],
    ["m202rn", "M20 2"],
    ["M20 2R", "M20 2"],
    ["SW1A 1AA", "SW1A 1"],
    ["m20", "m20"],
    ["  West   Byfleet ", "West Byfleet"],
  ])("writes %j as %j, never a full postcode", (typed, kept) => {
    expect(searchLocation(typed)).toBe(kept);
    expect(
      new URLSearchParams(tutorSearchQuery({ location: typed })).get(
        "location",
      ),
    ).toBe(kept);
    expect(read(`location=${typed}`).location).toBe(kept);
  });

  it("puts the nearest first only when there is a place", () => {
    expect(sortOf(anyTutor)).toBe("recent");
    expect(sortOf({ ...anyTutor, location: "Woking" })).toBe("distance");
    expect(sortOf({ ...anyTutor, sort: "distance" })).toBe("recent");
  });

  it("needs a week only when a day, time or date is chosen", () => {
    expect(wantedWeek(anyTutor)).toBeNull();
    expect(wantedWeek({ ...anyTutor, days: [1] })?.[0]).toBe(ukToday());
    const starting = addDays(ukToday(), 10);
    const week = wantedWeek({ ...anyTutor, starting });
    expect(week).toHaveLength(7);
    expect(week?.[0]).toBe(starting);
  });
});

it("gives every subject its own address, and the home page uses real ones", () => {
  const names = parseCsv(
    readFileSync("data/subjects/subjects.csv", "utf8"),
  ).map(({ name }) => name);
  const slugs = names.map(subjectSlug);
  expect(slugs.every(Boolean)).toBe(true);
  expect(new Set(slugs).size).toBe(names.length);

  const { items, quickLinks } = featuredSearchesCopy;
  for (const { href } of [...items, ...quickLinks]) {
    const { subject } = read(href.split("?")[1] ?? "");
    expect(subject === null || slugs.includes(subject), href).toBe(true);
  }
});
