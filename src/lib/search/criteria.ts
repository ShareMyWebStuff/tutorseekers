import { addDays, isDate, ukToday, weekdays } from "@/lib/availability";
import { parsePostcode } from "@/lib/geography/postcode";
import type { genders } from "@/lib/sign-up/schema";

/**
 * What a tutor search asks for, and how that is written in the page's address.
 * Shared by the browser and the server.
 */

export const TUTOR_SEARCH_PATH = "/tutor-search";

/** Pounds an hour. The highest means "or more". */
export const priceRange = { min: 5, max: 150, step: 5 };

export const timesOfDay = [
  { value: "before-12", label: "Before 12", start: "00:00", end: "12:00" },
  { value: "12-4", label: "12 - 4", start: "12:00", end: "16:00" },
  { value: "after-4", label: "After 4pm", start: "16:00", end: "24:00" },
] as const;
export type TimeOfDay = (typeof timesOfDay)[number]["value"];

export const experiences = [
  {
    value: "teacher",
    label: "Only teachers",
    summary: "Teacher",
    hint: "Tutors who say they are qualified teachers.",
  },
  {
    value: "student",
    label: "Only students",
    summary: "Student",
    hint: "Tutors who are studying.",
  },
  {
    value: "degree",
    label: "Only degree",
    summary: "Degree",
    hint: "Tutors who say they have a degree.",
  },
] as const;
export type Experience = (typeof experiences)[number]["value"];

export const sorts = [
  { value: "recent", label: "Recently online" },
  { value: "distance", label: "Distance: near to far" },
  { value: "price-low", label: "Price: low to high" },
  { value: "price-high", label: "Price: high to low" },
] as const;
export type Sort = (typeof sorts)[number]["value"];

const genderValues = ["female", "male"] as const;
export type Gender = (typeof genderValues)[number];
/** As it is kept in profiles. */
export const genderNames: Record<Gender, (typeof genders)[number]> = {
  female: "Female",
  male: "Male",
};

const bases = ["uk", "international"] as const;
export type Base = (typeof bases)[number];

export type TutorSearch = {
  /** From `subjectSlug()`. */
  subject: string | null;
  /** From `levelKey()`. */
  level: string | null;
  /** Only tutors who teach online, wherever they are. */
  isOnline: boolean;
  /** A town or part of a postcode. Empty for anywhere. */
  location: string;
  /** Free in the week from this date. Empty for any time. */
  starting: string;
  /** Every day, and every time, unless some were left out. */
  days: number[];
  times: TimeOfDay[];
  minPrice: number;
  maxPrice: number;
  gender: Gender | null;
  /** Where the tutor lives. */
  base: Base | null;
  experience: Experience[];
  /** Null puts the nearest first, or the most recently online. */
  sort: Sort | null;
  page: number;
};

const allDays = weekdays.map(({ value }) => value);
const allTimes = timesOfDay.map(({ value }) => value);

export const anyTutor: TutorSearch = {
  subject: null,
  level: null,
  isOnline: false,
  location: "",
  starting: "",
  days: allDays,
  times: allTimes,
  minPrice: priceRange.min,
  maxPrice: priceRange.max,
  gender: null,
  base: null,
  experience: [],
  sort: null,
  page: 1,
};

export const hasAllTimes = ({
  days,
  times,
}: Pick<TutorSearch, "days" | "times">) =>
  days.length === allDays.length && times.length === allTimes.length;

export const hasAnyPrice = ({
  minPrice,
  maxPrice,
}: Pick<TutorSearch, "minPrice" | "maxPrice">) =>
  minPrice === priceRange.min && maxPrice === priceRange.max;

/** How the results are ordered when nobody has chosen. */
export const sortOf = ({ sort, location }: TutorSearch): Sort =>
  // Without a place there is nothing to measure from.
  sort === "distance" && !location
    ? "recent"
    : (sort ?? (location ? "distance" : "recent"));

/** Such as "religious-studies", and different for C, C# and C++. */
export const subjectSlug = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .replaceAll("+", " plus ")
    .replaceAll("#", " sharp ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * A full postcode can point at a single home, so it must never reach the
 * address. "M20 2RN" becomes "M20 2", which is still right to within a mile.
 */
export function searchLocation(text: string): string {
  const query = parsePostcode(text);
  if (query.kind === "full" || query.kind === "partial") {
    return `${query.district} ${query.code.charAt(query.district.length)}`;
  }
  return text.trim().replace(/\s+/g, " ").slice(0, 60);
}

type Params = Record<string, string | string[] | undefined>;

/** Reads an address. Anything that makes no sense is left out. */
export function parseTutorSearch(params: Params): TutorSearch {
  const get = (name: string) => {
    const value = params[name];
    return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  };
  const oneOf = <T extends string>(name: string, known: readonly T[]) =>
    known.find((value) => value === get(name)) ?? null;
  const someOf = <T>(name: string, known: readonly T[]) => {
    const wanted = get(name).split(",");
    return known.filter((value) => wanted.includes(String(value)));
  };
  const allUnless = <T>(name: string, known: T[]) => {
    const some = someOf(name, known);
    return some.length > 0 ? some : known;
  };
  const price = (name: string, fallback: number) => {
    const pounds = get(name);
    return /^\d{1,4}$/.test(pounds)
      ? Math.min(Math.max(Number(pounds), priceRange.min), priceRange.max)
      : fallback;
  };
  const prices = [
    price("minPrice", priceRange.min),
    price("maxPrice", priceRange.max),
  ];
  const isOnline = get("locationMode") === "online";
  const starting = get("lessonStarting");
  const page = get("page");
  return {
    subject: subjectSlug(get("subject")) || null,
    level: get("level") || null,
    isOnline,
    location: isOnline ? "" : searchLocation(get("location")),
    starting: isDate(starting) && starting >= ukToday() ? starting : "",
    days: allUnless("availabilityDays", allDays),
    times: allUnless("availabilityTimes", allTimes),
    minPrice: Math.min(...prices),
    maxPrice: Math.max(...prices),
    gender: oneOf("gender", genderValues),
    base: oneOf("international", bases),
    experience: someOf(
      "experience",
      experiences.map(({ value }) => value),
    ),
    sort: oneOf(
      "sort",
      sorts.map(({ value }) => value),
    ),
    page: /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
  };
}

/** The same search as an address, leaving out whatever was not chosen. */
export function tutorSearchQuery(wanted: Partial<TutorSearch>) {
  const search = { ...anyTutor, ...wanted };
  const entries: [string, string | false | null][] = [
    ["subject", search.subject],
    ["level", search.level],
    ["locationMode", search.isOnline && "online"],
    ["location", !search.isOnline && searchLocation(search.location)],
    ["lessonStarting", search.starting],
    [
      "availabilityDays",
      search.days.length < allDays.length && search.days.join(","),
    ],
    [
      "availabilityTimes",
      search.times.length < allTimes.length && search.times.join(","),
    ],
    ["minPrice", search.minPrice > priceRange.min && String(search.minPrice)],
    ["maxPrice", search.maxPrice < priceRange.max && String(search.maxPrice)],
    ["gender", search.gender],
    ["international", search.base],
    ["experience", search.experience.join(",")],
    ["sort", search.sort],
    ["page", search.page > 1 && String(search.page)],
  ];
  return new URLSearchParams(
    entries.flatMap(([name, value]) => (value ? [[name, value]] : [])),
  ).toString();
}

export function tutorSearchHref(wanted: Partial<TutorSearch> = {}) {
  const query = tutorSearchQuery(wanted);
  return `${TUTOR_SEARCH_PATH}${query ? `?${query}` : ""}` as const;
}

/** The week a search needs tutors to be free in. Null if it does not matter. */
export function wantedWeek(search: TutorSearch): string[] | null {
  if (!search.starting && hasAllTimes(search)) return null;
  const first = search.starting || ukToday();
  return Array.from({ length: 7 }, (_, index) => addDays(first, index));
}
