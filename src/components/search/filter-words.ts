import { weekdays } from "@/lib/availability";
import {
  experiences,
  genderNames,
  hasAllTimes,
  hasAnyPrice,
  priceRange,
  timesOfDay,
  type TutorSearch,
} from "@/lib/search/criteria";

/** What each filter is set to, in a few words. */

export const showPrice = (pounds: number) =>
  `£${pounds}${pounds >= priceRange.max ? "+" : ""}`;

const shorten = (labels: string[], most: number) =>
  labels.slice(0, most).join(", ") +
  (labels.length > most ? ` +${labels.length - most}` : "");

export const filterWords = {
  availability(search: TutorSearch) {
    if (hasAllTimes(search)) return "All";
    const days =
      search.days.length === weekdays.length
        ? "Every day"
        : shorten(
            weekdays
              .filter(({ value }) => search.days.includes(value))
              .map(({ label }) => label.slice(0, 3)),
            3,
          );
    const times =
      search.times.length === timesOfDay.length
        ? "any time"
        : timesOfDay
            .filter(({ value }) => search.times.includes(value))
            .map(({ label }) => label)
            .join(", ");
    return `${days}, ${times}`;
  },
  price(search: TutorSearch) {
    if (hasAnyPrice(search)) return "All";
    const { minPrice, maxPrice } = search;
    return minPrice === maxPrice
      ? showPrice(minPrice)
      : `${showPrice(minPrice)} - ${showPrice(maxPrice)}`;
  },
  gender: ({ gender }: TutorSearch) => (gender ? genderNames[gender] : "All"),
  experience: ({ experience }: TutorSearch) =>
    experiences
      .filter(({ value }) => experience.includes(value))
      .map(({ summary }) => summary)
      .join(", ") || "All",
  base: ({ base }: TutorSearch) =>
    base === "uk" ? "UK" : base === "international" ? "International" : "All",
};

const filters: {
  name: keyof typeof filterWords;
  title: string;
  fields: (keyof TutorSearch)[];
}[] = [
  { name: "availability", title: "Availability", fields: ["days", "times"] },
  { name: "price", title: "Price", fields: ["minPrice", "maxPrice"] },
  { name: "gender", title: "Gender", fields: ["gender"] },
  { name: "experience", title: "Experience", fields: ["experience"] },
  { name: "base", title: "International", fields: ["base"] },
];

/** The ones that leave somebody out. */
export const activeFilters = (search: TutorSearch) =>
  filters.flatMap(({ name, title, fields }) => {
    const words = filterWords[name](search);
    return words === "All" ? [] : [{ label: `${title}: ${words}`, fields }];
  });
