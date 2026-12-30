/** Works out what someone means by a full or partial UK postcode. */

export type PostcodeQuery =
  /** M20 2RN */
  | { kind: "full"; code: string; district: string }
  /** M20, or SW1, which only exists as SW1A, SW1E and so on */
  | { kind: "district"; code: string }
  /** M20 2 or M20 2R */
  | { kind: "partial"; code: string; district: string }
  /** M */
  | { kind: "too-short" }
  | { kind: "invalid" };

const DISTRICT = "[A-Z]{1,2}[0-9][A-Z0-9]?";
const full = new RegExp(`^(${DISTRICT})[0-9][A-Z]{2}$`);
const district = new RegExp(`^${DISTRICT}$`);
const partial = new RegExp(`^(${DISTRICT})[0-9][A-Z]?$`);
const spacedPartial = new RegExp(`^(${DISTRICT}) [0-9][A-Z]?$`);

export function parsePostcode(input: string): PostcodeQuery {
  const text = input.trim().toUpperCase().replace(/\s+/g, " ");
  const code = text.replaceAll(" ", "");

  if (/^[A-Z]{1,2}$/.test(code)) return { kind: "too-short" };

  const fullMatch = full.exec(code);
  if (fullMatch) return { kind: "full", code, district: fullMatch[1] };

  // A space settles where the district ends: "M2 1" is not the district M21.
  const spaced = spacedPartial.exec(text);
  if (spaced) return { kind: "partial", code, district: spaced[1] };

  if (district.test(code)) return { kind: "district", code };

  // No space, so take the longest district: "M202" is M20 2, because no
  // postcode has two digits straight after the space.
  const unspaced = partial.exec(code);
  if (unspaced) return { kind: "partial", code, district: unspaced[1] };

  return { kind: "invalid" };
}

/** "m202rn" becomes "M20 2RN". Null if it is not a full UK postcode. */
export function formatFullPostcode(input: string): string | null {
  const query = parsePostcode(input);
  if (query.kind !== "full") return null;
  return `${query.district} ${query.code.slice(query.district.length)}`;
}
