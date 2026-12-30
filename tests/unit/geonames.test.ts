import { describe, expect, it } from "vitest";
import {
  labelPlaces,
  readPlacesFile,
  removeDuplicates,
  type KnownPlaces,
} from "@/lib/geonames/places";
import { cleanPostcodes } from "@/lib/geonames/postcodes";
import { Report } from "@/lib/geonames/report";
import { placeLine, postcodeLine, regions } from "../geonames-fixture";

async function* stream(lines: string[]) {
  yield* lines;
}

async function clean(lines: string[], known: KnownPlaces = new Map()) {
  const report = new Report();
  const file = await readPlacesFile(
    stream([...regions, ...lines]),
    "GB",
    report,
  );
  const places = labelPlaces(
    removeDuplicates(file.places, known, report),
    file.regions,
    report,
  );
  const labels = Object.fromEntries(places.map((p) => [p.geonameId, p.label]));
  return { places, labels, report, ids: places.map((p) => p.geonameId).sort() };
}

describe("reading places", () => {
  it("keeps only populated places that still exist", async () => {
    const { ids } = await clean([
      placeLine({ id: 10, name: "Town" }),
      placeLine({ id: 11, name: "Hill", featureClass: "T", code: "HLL" }),
      ...["PPLH", "PPLCH", "PPLQ", "PPLW"].map((code, i) =>
        placeLine({ id: 20 + i, name: `Gone ${i}`, code }),
      ),
    ]);
    expect(ids).toEqual([10]);
  });

  it("trims names and skips rows without a name or valid position", async () => {
    const { places, report } = await clean([
      placeLine({ id: 10, name: "  Trimmed " }),
      placeLine({ id: 11, name: "  " }),
      placeLine({ id: 12, name: "Nowhere", at: ["", ""] }),
      placeLine({ id: 13, name: "Off the map", at: [95, 0] }),
      placeLine({ id: 14, name: "Not a number", at: ["north", -1] }),
      "15\tShort row",
    ]);
    expect(places.map((p) => p.name)).toEqual(["Trimmed"]);
    expect(
      report.count("places without a name, position or country skipped"),
    ).toBe(4);
    expect(report.count("incomplete place rows skipped")).toBe(1);
  });

  it("reports places that point to an unknown region but keeps them", async () => {
    const { ids, report } = await clean([
      placeLine({ id: 10, name: "Lost", admin: ["XXX"] }),
    ]);
    expect(ids).toEqual([10]);
    expect(report.count("places pointing to an unknown ADM1 region")).toBe(1);
  });
});

describe("duplicates", () => {
  const near = { name: "Newton", admin: ["ENG", "E4"] };

  it("keeps two Newtons 40 km apart in the same area", async () => {
    const { ids, labels } = await clean([
      placeLine({ id: 10, ...near, at: [51.8, 0.5] }),
      placeLine({ id: 11, ...near, at: [52.16, 0.5] }),
    ]);
    expect(ids).toEqual([10, 11]);
    expect(labels).toEqual({
      10: "Newton ( Essex )",
      11: "Newton ( Essex )",
    });
  });

  it("keeps same-named neighbours in different areas", async () => {
    const { ids } = await clean([
      placeLine({ id: 10, name: "Newton", admin: ["ENG", "E4"] }),
      placeLine({ id: 11, name: "Newton", admin: ["ENG", "N6"] }),
    ]);
    expect(ids).toEqual([10, 11]);
  });

  it.each([
    ["larger population", { population: 5 }, { population: 9 }],
    [
      "most recent edit",
      { modified: "2020-01-01" },
      { modified: "2021-01-01" },
    ],
    ["higher ID", {}, {}],
  ])("within 2 km keeps the one with the %s", async (_, worse, better) => {
    const { ids } = await clean([
      placeLine({ id: 10, ...near, at: [51.8, 0.5], ...worse }),
      placeLine({ id: 11, ...near, at: [51.81, 0.5], ...better }),
    ]);
    expect(ids).toEqual([11]);
  });

  it("prefers the one already in our table, then an active one", async () => {
    const lines = [
      placeLine({ id: 10, ...near, population: 1 }),
      placeLine({ id: 11, ...near, population: 500 }),
    ];
    const known = new Map([[10, { active: true }]]);
    expect((await clean(lines, known)).ids).toEqual([10]);
    known.set(11, { active: false });
    expect((await clean(lines, known)).ids).toEqual([10]);
  });
});

describe("labels", () => {
  it("keeps a unique name plain", async () => {
    const { labels } = await clean([
      placeLine({ id: 10, name: "Didsbury", admin: ["ENG"] }),
    ]);
    expect(labels[10]).toBe("Didsbury");
  });

  it("uses the first region that makes each Newport unique", async () => {
    const { labels } = await clean([
      placeLine({ id: 10, name: "Newport", admin: ["WLS", "Z6"] }),
      placeLine({ id: 11, name: "Newport", admin: ["ENG", "E4"] }),
      placeLine({ id: 12, name: "Newport", admin: ["ENG", "N6"] }),
    ]);
    expect(labels).toEqual({
      10: "Newport ( Wales )",
      11: "Newport ( Essex )",
      12: "Newport ( Shropshire )",
    });
  });

  it("never loses the Welsh Newport when others stay tied", async () => {
    const { ids, labels, report } = await clean([
      placeLine({ id: 10, name: "Newport", admin: ["WLS", "Z6"] }),
      placeLine({
        id: 11,
        name: "Newport",
        admin: ["ENG", "E4"],
        at: [51.8, 0.5],
      }),
      placeLine({
        id: 12,
        name: "Newport",
        admin: ["ENG", "E4"],
        at: [52.1, 0.5],
      }),
    ]);
    expect(ids).toEqual([10, 11, 12]);
    expect(labels[10]).toBe("Newport ( Wales )");
    expect(labels[11]).toBe("Newport ( Essex )");
    expect(labels[12]).toBe("Newport ( Essex )");
    expect(report.count("places kept with a label that is not unique")).toBe(2);
  });

  it("goes down to ADM3 when the county is the same", async () => {
    const { labels } = await clean([
      placeLine({ id: 10, name: "Newport", admin: ["ENG", "E4", "22UQ"] }),
      placeLine({ id: 11, name: "Newport", admin: ["ENG", "E4", "22UC"] }),
    ]);
    expect(labels).toEqual({
      10: "Newport ( Uttlesford )",
      11: "Newport ( Braintree )",
    });
  });
});

it("cleans postcodes and counts those without a position", async () => {
  const report = new Report();
  const rows = [];
  for await (const row of cleanPostcodes(
    stream([
      postcodeLine(" m20 2rn", "Didsbury", 53.4, -2.2),
      postcodeLine("M20 2RP", "Didsbury", "", ""),
      postcodeLine("", "Nothing", 53.4, -2.2),
    ]),
    "GB",
    "postcodes",
    report,
  )) {
    rows.push(row);
  }
  expect(rows).toEqual([["M202RN", "M20 2RN", "Didsbury", 53.4, -2.2]]);
  expect(report.count("postcodes skipped without a valid position")).toBe(1);
});
