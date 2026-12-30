import type { PlacesResponse } from "./nearby";

export type SearchResult =
  | Extract<PlacesResponse, { status: "found" }>
  | { status: "problem"; message: string }
  /** The search itself did not work, so trying again may help. */
  | { status: "failed"; message: string };

const problems = {
  "too-short":
    "Please enter more of the postcode. For example, M20 rather than M.",
  invalid:
    "That does not look like a UK postcode. Try a full one, such as M20 2RN, or the first part, such as M20.",
  "not-found": "We could not find that postcode. Please check it.",
};

/** Asks one of our own endpoints for places near a postcode. */
export async function requestPlaces(
  endpoint: "/api/places" | "/api/sign-up/places",
  postcode: string,
): Promise<SearchResult> {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ postcode }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = await response.json();
    if (!response.ok) return { status: "failed", message: body.message };
    const result = body as PlacesResponse;
    return result.status === "found"
      ? result
      : { status: "problem", message: problems[result.status] };
  } catch {
    return {
      status: "failed",
      message: "The search is not working at the moment. Please try again.",
    };
  }
}
