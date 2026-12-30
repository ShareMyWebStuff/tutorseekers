import { expect, it } from "vitest";
import { formatFullPostcode, parsePostcode } from "@/lib/geography/postcode";

it.each([
  ["M20 2RN", { kind: "full", code: "M202RN", district: "M20" }],
  [" m202rn ", { kind: "full", code: "M202RN", district: "M20" }],
  ["M1 1AA", { kind: "full", code: "M11AA", district: "M1" }],
  ["SW1A1AA", { kind: "full", code: "SW1A1AA", district: "SW1A" }],
  ["M20", { kind: "district", code: "M20" }],
  ["M2", { kind: "district", code: "M2" }],
  ["SW1", { kind: "district", code: "SW1" }],
  ["M20 2", { kind: "partial", code: "M202", district: "M20" }],
  ["M202", { kind: "partial", code: "M202", district: "M20" }],
  ["M20 2R", { kind: "partial", code: "M202R", district: "M20" }],
  ["M2 1", { kind: "partial", code: "M21", district: "M2" }],
  ["M", { kind: "too-short" }],
  ["SW", { kind: "too-short" }],
  ["", { kind: "invalid" }],
  ["12345", { kind: "invalid" }],
  ["Didsbury", { kind: "invalid" }],
  ["M20 2RNX", { kind: "invalid" }],
  ["M20%", { kind: "invalid" }],
])("understands %j", (input, expected) => {
  expect(parsePostcode(input)).toEqual(expected);
});

it("writes a full postcode the usual way", () => {
  expect(formatFullPostcode("m202rn")).toBe("M20 2RN");
  expect(formatFullPostcode("M20")).toBeNull();
});
