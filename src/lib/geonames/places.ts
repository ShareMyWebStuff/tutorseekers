import type { Report } from "./report";
import { parsePosition } from "./read";

/** A populated place from the main GeoNames file, before labelling. */
export type SourcePlace = {
  geonameId: number;
  name: string;
  asciiName: string;
  latitude: number;
  longitude: number;
  featureCode: string;
  countryCode: string;
  /** Codes for ADM1 to ADM4. Empty when unknown. */
  admin: [string, string, string, string];
  population: number;
  modified: string;
};

export type LabelledPlace = SourcePlace & {
  label: string;
  admin1Name: string | null;
  admin2Name: string | null;
};

/** Whether we already have a place: active ones win over inactive ones. */
export type KnownPlaces = ReadonlyMap<number, { active: boolean }>;

/** Historical, abandoned and destroyed places. */
const GONE = new Set(["PPLH", "PPLCH", "PPLQ", "PPLW"]);
const DUPLICATE_KM = 2;

/** Region names keyed by their codes, one map for each of ADM1 to ADM4. */
type Regions = [
  Map<string, string>,
  Map<string, string>,
  Map<string, string>,
  Map<string, string>,
];

export async function readPlacesFile(
  lines: AsyncIterable<string>,
  countryCode: string,
  report: Report,
): Promise<{ places: SourcePlace[]; regions: Regions }> {
  const places: SourcePlace[] = [];
  const regions: Regions = [new Map(), new Map(), new Map(), new Map()];

  for await (const line of lines) {
    const f = line.split("\t");
    if (f.length < 19) {
      report.add("incomplete place rows skipped", f.slice(0, 2).join(" "));
      continue;
    }
    const [id, name, asciiName] = [f[0], f[1].trim(), f[2].trim()];
    const [featureClass, featureCode, country] = [f[6], f[7], f[8]];
    const admin: SourcePlace["admin"] = [f[10], f[11], f[12], f[13]];

    const level = featureClass === "A" ? regionLevel(featureCode) : 0;
    if (level) {
      if (name) regions[level - 1].set(regionKey(admin, level), name);
      continue;
    }
    if (featureClass !== "P" || GONE.has(featureCode)) continue;

    const position = parsePosition(f[4], f[5]);
    const geonameId = Number(id);
    if (
      !name ||
      !position ||
      !Number.isSafeInteger(geonameId) ||
      geonameId <= 0 ||
      country !== countryCode
    ) {
      report.add(
        "places without a name, position or country skipped",
        `${id} ${name}`,
      );
      continue;
    }
    places.push({
      geonameId,
      name,
      asciiName: asciiName || name,
      ...position,
      featureCode,
      countryCode: country,
      admin,
      population: Math.max(0, Number(f[14]) || 0),
      modified: f[18].trim(),
    });
  }
  return { places, regions };
}

function regionLevel(featureCode: string): number {
  return Number(/^ADM([1-4])$/.exec(featureCode)?.[1] ?? 0);
}

function regionKey(admin: readonly string[], level: number): string {
  return admin.slice(0, level).join("|");
}

/**
 * Drops true duplicates: the same name in the same area, within 2 km. The one
 * already in our table stays, so users' saved places keep working.
 */
export function removeDuplicates(
  places: SourcePlace[],
  known: KnownPlaces,
  report: Report,
): SourcePlace[] {
  const rank = (place: SourcePlace) => {
    const row = known.get(place.geonameId);
    return row ? (row.active ? 2 : 1) : 0;
  };
  const kept: SourcePlace[] = [];
  for (const group of groupBy(places, (p) => [p.name, ...p.admin].join("|"))) {
    const best = [...group].sort(
      (a, b) =>
        rank(b) - rank(a) ||
        b.population - a.population ||
        b.modified.localeCompare(a.modified) ||
        b.geonameId - a.geonameId,
    );
    const winners: SourcePlace[] = [];
    for (const place of best) {
      const twin = winners.find((w) => distanceKm(w, place) <= DUPLICATE_KM);
      if (twin) {
        report.add(
          "duplicate places left out",
          `${place.name} ${place.geonameId} (kept ${twin.geonameId})`,
        );
      } else winners.push(place);
    }
    kept.push(...winners);
  }
  return kept;
}

/**
 * Gives places that share a name a region, such as "Newport ( Wales )", using
 * the first region that makes it unique. No place is ever dropped for having
 * the same label as another: both stay, showing their county.
 */
export function labelPlaces(
  places: SourcePlace[],
  regions: Regions,
  report: Report,
): LabelledPlace[] {
  const regionName = (place: SourcePlace, level: number) =>
    place.admin[level - 1]
      ? (regions[level - 1].get(regionKey(place.admin, level)) ?? null)
      : null;

  const both = (place: SourcePlace) => {
    const [one, two] = [regionName(place, 1), regionName(place, 2)];
    return one && two ? `${one}, ${two}` : null;
  };
  const regionChoices: ((place: SourcePlace) => string | null)[] = [
    (place) => regionName(place, 1),
    (place) => regionName(place, 2),
    (place) => regionName(place, 3),
    (place) => regionName(place, 4),
    both,
  ];

  for (const place of places) {
    for (const level of [1, 2, 3, 4]) {
      if (place.admin[level - 1] && !regionName(place, level)) {
        report.add(
          `places pointing to an unknown ADM${level} region`,
          `${place.name} (${regionKey(place.admin, level)})`,
        );
      }
    }
  }

  const labels = new Map<SourcePlace, string>();
  for (const group of groupBy(places, (place) => place.name)) {
    let waiting = group;
    if (group.length === 1) {
      labels.set(group[0], group[0].name);
      continue;
    }
    const taken = new Set<string>();
    for (const choose of regionChoices) {
      const candidates = waiting.map((place) => {
        const region = choose(place);
        return { place, label: region && withRegion(place, region) };
      });
      const uses = new Map<string, number>();
      for (const { label } of candidates) {
        if (label) uses.set(label, (uses.get(label) ?? 0) + 1);
      }
      const next: SourcePlace[] = [];
      for (const { place, label } of candidates) {
        if (label && uses.get(label) === 1 && !taken.has(label)) {
          labels.set(place, label);
        } else next.push(place);
      }
      for (const place of waiting) {
        const label = labels.get(place);
        if (label) taken.add(label);
      }
      waiting = next;
    }
    for (const place of waiting) {
      const region = regionName(place, 2) ?? regionName(place, 1);
      labels.set(place, region ? withRegion(place, region) : place.name);
      report.add(
        "places kept with a label that is not unique",
        `${labels.get(place)} ${place.geonameId}`,
      );
    }
  }

  return places.map((place) => ({
    ...place,
    label: labels.get(place)!,
    admin1Name: regionName(place, 1),
    admin2Name: regionName(place, 2),
  }));
}

const withRegion = (place: SourcePlace, region: string) =>
  `${place.name} ( ${region} )`;

function groupBy<T>(items: T[], key: (item: T) => string): T[][] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(key(item));
    if (group) group.push(item);
    else groups.set(key(item), [item]);
  }
  return [...groups.values()];
}

type Position = { latitude: number; longitude: number };

export function distanceKm(a: Position, b: Position): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const h =
    Math.sin(radians(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(radians(a.latitude)) *
      Math.cos(radians(b.latitude)) *
      Math.sin(radians(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
