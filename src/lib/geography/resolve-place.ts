import { findOfferedPlace, findPostcode } from "./nearby";

/** The chosen town is not one we offered for that postcode. */
export class PlaceNotOfferedError extends Error {}

/** Works the position out again here: the browser is never trusted with it. */
export async function resolvePlace(input: {
  postcode: string;
  placeId: number | null;
  town: string;
}) {
  const typed = { town: input.town, placeId: null };
  let found;
  try {
    found = await findPostcode(input.postcode);
  } catch {
    // The lookup being down must not stop someone who typed their town.
    if (input.placeId === null) return { ...typed, location: null };
    throw new Error("The postcode lookup failed");
  }
  const location = found.status === "found" ? found.location : null;
  if (input.placeId === null) return { ...typed, location };

  const place = location && (await findOfferedPlace(input.placeId, location));
  if (!place) throw new PlaceNotOfferedError();
  return { town: place.name, placeId: place.geonameId, location };
}
